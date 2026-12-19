import { describe, expect, it } from "vitest";
import { balancesAt, balanceTable } from "../app/lib/balance.ts";
import { toCsv } from "../app/lib/csv.ts";
import { addDays, addMonths, monthEnd, monthRange, today } from "../app/lib/date.ts";
import { formatCompactYen, formatYen } from "../app/lib/format.ts";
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

describe("date", () => {
  it("addDays は月・年をまたいで日付をずらす", () => {
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });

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

describe("format", () => {
  it("formatYen は符号を ¥ の前に付ける", () => {
    expect(formatYen(1234567)).toBe("¥1,234,567");
    expect(formatYen(-500)).toBe("-¥500");
    expect(formatYen(0)).toBe("¥0");
  });

  it("formatCompactYen は万・億で短くする", () => {
    expect(formatCompactYen(9_999)).toBe("9,999");
    expect(formatCompactYen(12_345)).toBe("1.2万");
    expect(formatCompactYen(-50_000)).toBe("-5万");
    expect(formatCompactYen(150_000_000)).toBe("1.5億");
  });

  it("formatCompactYen は丸めると 10000万 になる値は億で表す", () => {
    expect(formatCompactYen(99_999_500)).toBe("1億");
    expect(formatCompactYen(-99_999_500)).toBe("-1億");
    expect(formatCompactYen(99_994_999)).toBe("9999.5万");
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

  it("残高フォームはマイナスも受け付け、空欄や小数は受け付けない", () => {
    expect(
      snapshotFormSchema.parse({ account_id: "1", date: "2026-12-01", balance: "-5,000" }),
    ).toEqual({ account_id: 1, date: "2026-12-01", balance: -5000 });
    for (const balance of ["", "1.5"]) {
      expect(
        snapshotFormSchema.safeParse({ account_id: "1", date: "2026-12-01", balance }).success,
      ).toBe(false);
    }
  });
});
