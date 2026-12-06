import { describe, expect, it } from "vitest";
import { balancesAt, latestSnapshots, snapshotHistory } from "../app/lib/balance.ts";
import { toCsv } from "../app/lib/csv.ts";
import { addMonths, monthEnd, monthRange, today } from "../app/lib/date.ts";
import { snapshotFormSchema } from "../app/schemas/balance-snapshot.ts";
import { transactionFormSchema } from "../app/schemas/transaction.ts";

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

describe("snapshotHistory", () => {
  it("口座 × 日付 (新しい順) の表にし、記録のない日付は直前の記録を引き継ぐ", () => {
    const accounts = [{ id: 1 }, { id: 2 }, { id: 3 }];
    const result = snapshotHistory(accounts, [
      { id: 10, account_id: 1, date: "2026-01-31", balance: 100 },
      { id: 11, account_id: 2, date: "2026-02-28", balance: -50 },
      { id: 12, account_id: 1, date: "2026-03-31", balance: 300 },
    ]);
    expect(result.dates).toEqual(["2026-03-31", "2026-02-28", "2026-01-31"]);
    expect(result.rows).toEqual([
      {
        account: { id: 1 },
        cells: [{ balance: 300, id: 12 }, { balance: 100 }, { balance: 100, id: 10 }],
      },
      { account: { id: 2 }, cells: [{ balance: -50 }, { balance: -50, id: 11 }, null] },
    ]);
  });

  it("記録がなければ空", () => {
    expect(snapshotHistory([{ id: 1 }], [])).toEqual({ dates: [], rows: [] });
  });
});

describe("latestSnapshots", () => {
  it("口座ごとに、基準日以前で最新の記録の残高を返す", () => {
    const snapshots = [
      { account_id: 1, date: "2026-03-31", balance: 300 },
      { account_id: 1, date: "2026-01-31", balance: 100 },
      { account_id: 2, date: "2026-04-30", balance: 400 },
    ];
    expect(latestSnapshots(snapshots, "2026-03-31")).toEqual(new Map([[1, 300]]));
    expect(latestSnapshots(snapshots, "2026-02-28")).toEqual(new Map([[1, 100]]));
  });
});

describe("date", () => {
  it("月の計算", () => {
    expect(monthEnd("2028-02")).toBe("2028-02-29");
    expect(monthEnd("2026-12")).toBe("2026-12-31");
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(addMonths("2026-01", -1)).toBe("2025-12");
    expect(monthRange("2026-11", "2027-02")).toEqual(["2026-11", "2026-12", "2027-01", "2027-02"]);
  });

  it("今日は日本時間", () => {
    expect(today(new Date("2026-12-31T15:00:00Z"))).toBe("2027-01-01");
    expect(today(new Date("2026-12-31T14:59:59Z"))).toBe("2026-12-31");
  });
});

describe("toCsv", () => {
  it("BOM・CRLF・エスケープ・数式の無害化", () => {
    const csv = toCsv(
      ["a", "b"],
      [
        ["x,y", 'say "hi"'],
        ["=SUM(A1)", -100],
        [null, "改行\nあり"],
      ],
    );
    expect(csv).toBe('﻿a,b\r\n"x,y","say ""hi"""\r\n\'=SUM(A1),-100\r\n,"改行\nあり"\r\n');
  });
});

describe("schemas", () => {
  it("支出は負、収入は正の金額になる。カンマ・全角数字も受け付ける", () => {
    const base = { date: "2026-12-01", account_id: "1", category_id: "2", memo: "" };
    expect(transactionFormSchema.parse({ ...base, kind: "expense", amount: "1,200" })).toEqual({
      type: "flow",
      input: { date: "2026-12-01", account_id: 1, category_id: 2, amount: -1200, memo: null },
    });
    expect(
      transactionFormSchema.parse({ ...base, kind: "income", amount: "３００" }).input.amount,
    ).toBe(300);
  });

  it("振替は口座を振替元、to_account_id を振替先とし、カテゴリは無視する", () => {
    expect(
      transactionFormSchema.parse({
        kind: "transfer",
        date: "2026-12-01",
        account_id: "1",
        to_account_id: "3",
        category_id: "",
        amount: "5,000",
        memo: "",
      }),
    ).toEqual({
      type: "transfer",
      input: { date: "2026-12-01", from_account_id: 1, to_account_id: 3, amount: 5000, memo: null },
    });
  });

  it("収入・支出にはカテゴリ、振替には振替先が必要", () => {
    const base = { date: "2026-12-01", account_id: "1", amount: "100" };
    expect(transactionFormSchema.safeParse({ ...base, kind: "expense" }).success).toBe(false);
    expect(transactionFormSchema.safeParse({ ...base, kind: "transfer" }).success).toBe(false);
    expect(transactionFormSchema.safeParse({ ...base, kind: "other" }).success).toBe(false);
  });

  it("金額は 1 以上の整数", () => {
    const base = { kind: "expense", date: "2026-12-01", account_id: "1", category_id: "2" };
    for (const amount of ["0", "-5", "1.5", "abc", ""]) {
      expect(transactionFormSchema.safeParse({ ...base, amount }).success).toBe(false);
    }
  });

  it("不正な日付は受け付けない", () => {
    const r = transactionFormSchema.safeParse({
      kind: "expense",
      date: "2026-02-30",
      account_id: "1",
      category_id: "2",
      amount: "100",
    });
    expect(r.success).toBe(false);
  });

  it("振替元と振替先は別の口座", () => {
    const r = transactionFormSchema.safeParse({
      kind: "transfer",
      date: "2026-12-01",
      account_id: "1",
      to_account_id: "1",
      amount: "100",
    });
    expect(r.success).toBe(false);
  });

  it("残高フォームは空欄を除き、マイナスも受け付ける", () => {
    expect(
      snapshotFormSchema.parse({
        date: "2026-12-01",
        balance_1: "-5,000",
        balance_2: "",
        balance_3: "0",
      }),
    ).toEqual({
      date: "2026-12-01",
      entries: [
        { account_id: 1, balance: -5000 },
        { account_id: 3, balance: 0 },
      ],
    });
    expect(snapshotFormSchema.safeParse({ date: "2026-12-01", balance_1: "" }).success).toBe(false);
    expect(snapshotFormSchema.safeParse({ date: "2026-12-01", balance_1: "1.5" }).success).toBe(
      false,
    );
  });
});
