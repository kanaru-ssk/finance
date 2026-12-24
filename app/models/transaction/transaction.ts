import { z } from "zod";
import { dateSchema, memoSchema, positiveAmountSchema, selectIdSchema } from "../../lib/schemas.ts";

/** 収入・支出 (支出は負の金額) */
export type TransactionInput = {
  date: string;
  account_id: number;
  category_id: number;
  amount: number;
  memo: string | null;
};

/** 振替 (金額は正) */
export type TransferInput = {
  date: string;
  from_account_id: number;
  to_account_id: number;
  amount: number;
  memo: string | null;
};

const flowSchema = <K extends "expense" | "income">(kind: K) =>
  z.object({
    kind: z.literal(kind),
    date: dateSchema,
    account_id: selectIdSchema("口座を選んでください"),
    category_id: selectIdSchema("カテゴリを選んでください"),
    amount: positiveAmountSchema,
    memo: memoSchema,
  });

/** 振替元は収入・支出の「口座」と同じ account_id で受け取る (種別を切り替えても値が残る) */
const transferSchema = z
  .object({
    kind: z.literal("transfer"),
    date: dateSchema,
    account_id: selectIdSchema("振替元の口座を選んでください"),
    to_account_id: selectIdSchema("振替先の口座を選んでください"),
    amount: positiveAmountSchema,
    memo: memoSchema,
  })
  .refine((v) => v.account_id !== v.to_account_id, {
    message: "振替元と振替先には別の口座を選んでください",
    path: ["to_account_id"],
  });

export type TransactionFormOutput =
  | { type: "flow"; input: TransactionInput }
  | { type: "transfer"; input: TransferInput };

/** 収入・支出・振替を 1 つのフォームで受け取る */
export const transactionFormSchema = z
  .discriminatedUnion("kind", [flowSchema("expense"), flowSchema("income"), transferSchema], {
    error: "支出・収入・振替のいずれかを選んでください",
  })
  .transform((v): TransactionFormOutput => {
    if (v.kind === "transfer") {
      const { account_id, to_account_id, date, amount, memo } = v;
      return {
        type: "transfer",
        input: { date, from_account_id: account_id, to_account_id, amount, memo },
      };
    }
    const { kind, amount, ...rest } = v;
    return { type: "flow", input: { ...rest, amount: kind === "expense" ? -amount : amount } };
  });

export type TransactionRow = {
  id: number;
  account_id: number;
  account_name: string;
  category_id: number | null;
  category_name: string | null;
  transfer_id: string | null;
  /** 振替の相手側の口座 */
  counter_account_id: number | null;
  counter_account_name: string | null;
  date: string;
  amount: number;
  memo: string | null;
};
