import { describe, expect, it } from "vite-plus/test";
import { transactionFormSchema } from "./transaction.ts";

describe("transactionFormSchema", () => {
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
});
