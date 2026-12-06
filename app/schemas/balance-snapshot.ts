import { z } from "zod";
import { balanceSchema, dateSchema, idSchema } from "./common.ts";

/** balance_<口座ID> に残高を並べたフォーム。空欄の口座は記録しない */
export const snapshotFormSchema = z.looseObject({ date: dateSchema }).transform((form, ctx) => {
  const entries: { account_id: number; balance: number }[] = [];
  for (const [key, raw] of Object.entries(form)) {
    const match = /^balance_(\d+)$/.exec(key);
    if (!match || typeof raw !== "string" || raw.trim() === "") continue;
    const accountId = idSchema.safeParse(match[1]);
    const balance = balanceSchema.safeParse(raw);
    if (!accountId.success) continue;
    if (!balance.success) {
      ctx.addIssue({
        code: "custom",
        path: [key],
        message: balance.error.issues[0]?.message ?? "残高は整数で入力してください",
      });
      continue;
    }
    entries.push({ account_id: accountId.data, balance: balance.data });
  }
  if (entries.length === 0) {
    ctx.addIssue({ code: "custom", path: ["_form"], message: "残高を1つ以上入力してください" });
  }
  return { date: form.date, entries };
});

export type SnapshotInput = z.output<typeof snapshotFormSchema>;
