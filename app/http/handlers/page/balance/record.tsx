import { today as todayJst } from "../../../../lib/date.ts";
import { dateSchema, idSchema } from "../../../../lib/schemas.ts";
import { form, parseOrUndefined } from "../../../../lib/validation.ts";
import { upsertSnapshot } from "../../../../models/balance/repository.ts";
import { snapshotFormSchema } from "../../../../models/balance/snapshot-form.ts";
import { listMasters } from "../../../../models/master/repository.ts";
import { defineHandler } from "../../../factory.ts";
import { renderEdit } from "./shared.tsx";

/** POST /balances (1つの口座・日付の残高を記録する。同じ口座・日付は上書き) */
export const recordBalanceHandler = defineHandler({ form: form(snapshotFormSchema) })(async (
  c,
  { form },
) => {
  // 残高が不正でも、口座・日付が正しければ編集ページを再表示する
  const accountId = parseOrUndefined(idSchema, form.values.account_id);
  const date = parseOrUndefined(dateSchema, form.values.date);
  if (accountId === undefined || date === undefined) return c.notFound();
  const accounts = await listMasters(c.env.DB, "accounts", c.var.user.id);
  const account = accounts.find((a) => a.id === accountId);
  if (!account) return c.notFound();
  // 今日以降と無効な口座には記録できない (編集ページもフォームを出さない)
  if (account.disabled_at || date >= todayJst()) {
    return c.text("この口座・日付には記録できません", 400);
  }
  if (!form.success) {
    c.status(422);
    return (await renderEdit(c, accountId, date, form))!;
  }
  await upsertSnapshot(c.env.DB, c.var.user.id, form.data);
  return c.redirect("/balances", 303);
});
