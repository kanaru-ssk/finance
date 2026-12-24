import { describe, expect, it } from "vite-plus/test";
import { balancesAt, balanceTable } from "./balance.ts";

describe("balancesAt", () => {
  const dates = ["2026-01-31", "2026-02-28", "2026-03-31"];

  it("スナップショットが無ければ取引を積み上げる", () => {
    const result = balancesAt(
      [1],
      [
        { account_id: 1, date: "2026-01-10", amount: 1000 },
        { account_id: 1, date: "2026-02-10", amount: -300 },
      ],
      [],
      dates,
    );
    expect(result.get(1)).toEqual([1000, 700, 700]);
  });

  it("スナップショットを起点に、それより後の取引だけを積み上げる", () => {
    const result = balancesAt(
      [1],
      [
        { account_id: 1, date: "2026-01-10", amount: 1000 },
        { account_id: 1, date: "2026-02-15", amount: -100 }, // スナップショットと同じ日: 反映済み
        { account_id: 1, date: "2026-03-01", amount: 50 },
      ],
      [{ account_id: 1, date: "2026-02-15", balance: 5000 }],
      dates,
    );
    expect(result.get(1)).toEqual([1000, 5000, 5050]);
  });

  it("取引もスナップショットも無い口座は 0", () => {
    expect(balancesAt([1, 2], [], [], dates).get(2)).toEqual([0, 0, 0]);
  });
});

describe("balanceTable", () => {
  const accounts = [
    { id: 1, disabled_at: null },
    { id: 2, disabled_at: null },
    { id: 3, disabled_at: 1 },
    { id: 4, disabled_at: 1 },
  ];
  const snapshots = [
    { id: 10, account_id: 1, date: "2026-01-31", balance: 100 },
    { id: 11, account_id: 1, date: "2026-03-31", balance: 300 },
    { id: 12, account_id: 3, date: "2026-02-28", balance: -50 },
  ];
  const computed = {
    dates: ["2026-04-05", "2026-04-06"],
    balances: new Map([
      [1, [310, 320]],
      [2, [0, 5]],
      [3, [-50, -50]],
    ]),
  };

  it("口座 × 日付 (古い順) の表にし、記録のない日付は直前の記録か計算した残高にする", () => {
    const result = balanceTable(accounts, snapshots, computed);
    expect(result.dates).toEqual([
      "2026-01-31",
      "2026-02-28",
      "2026-03-31",
      "2026-04-05",
      "2026-04-06",
    ]);
    expect(result.rows.map((r) => [r.account.id, r.cells])).toEqual([
      [
        1,
        [
          { balance: 100, kind: "recorded", id: 10 },
          { balance: 100, kind: "carried" },
          { balance: 300, kind: "recorded", id: 11 },
          { balance: 310, kind: "computed" },
          { balance: 320, kind: "computed" },
        ],
      ],
      // 記録のない有効な口座は、計算する日付だけ
      [2, [null, null, null, { balance: 0, kind: "computed" }, { balance: 5, kind: "computed" }]],
      [
        3,
        [
          null,
          { balance: -50, kind: "recorded", id: 12 },
          { balance: -50, kind: "carried" },
          { balance: -50, kind: "computed" },
          { balance: -50, kind: "computed" },
        ],
      ],
      // 記録のない無効な口座 (4) は行にしない
    ]);
  });

  it("計算する日付に記録があれば、記録として扱う", () => {
    const result = balanceTable(
      [{ id: 1, disabled_at: null }],
      [{ id: 20, account_id: 1, date: "2026-04-05", balance: 999 }],
      computed,
    );
    expect(result.rows[0]!.cells).toEqual([
      { balance: 999, kind: "recorded", id: 20 },
      { balance: 320, kind: "computed" },
    ]);
  });
});
