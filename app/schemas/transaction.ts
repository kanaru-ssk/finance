import { z } from "zod";
import { dateSchema, memoSchema, positiveAmountSchema, selectIdSchema } from "./common.ts";

export const transactionFormSchema = z
  .object({
    kind: z.enum(["expense", "income"], { error: "収入か支出を選んでください" }),
    date: dateSchema,
    account_id: selectIdSchema("口座を選んでください"),
    category_id: selectIdSchema("カテゴリを選んでください"),
    amount: positiveAmountSchema,
    memo: memoSchema,
  })
  .transform(({ kind, amount, ...rest }) => ({
    ...rest,
    amount: kind === "expense" ? -amount : amount,
  }));

export type TransactionInput = z.output<typeof transactionFormSchema>;

export const transferFormSchema = z
  .object({
    date: dateSchema,
    from_account_id: selectIdSchema("振替元の口座を選んでください"),
    to_account_id: selectIdSchema("振替先の口座を選んでください"),
    amount: positiveAmountSchema,
    memo: memoSchema,
  })
  .refine((v) => v.from_account_id !== v.to_account_id, {
    message: "振替元と振替先には別の口座を選んでください",
    path: ["to_account_id"],
  });

export type TransferInput = z.output<typeof transferFormSchema>;
