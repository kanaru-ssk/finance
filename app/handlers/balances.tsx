import { z } from "zod";
import { defineHandler } from "../factory.ts";
import { balancesAt, balanceTable } from "../lib/balance.ts";
import { addDays, today as todayJst } from "../lib/date.ts";
import { form, parseOrUndefined } from "../lib/validation.ts";
import {
  deleteSnapshot,
  loadBalanceSources,
  upsertSnapshot,
} from "../repositories/balance-snapshots.ts";
import { listMasters } from "../repositories/masters.ts";
import { snapshotFormSchema } from "../schemas/balance-snapshot.ts";
import { dateSchema, idParam, idSchema } from "../schemas/common.ts";
import type { AppContext } from "../factory.ts";
import type { FormState } from "../views/components/form.tsx";
import { BalanceEditPage } from "../views/pages/balance-edit.tsx";
import { BalancesPage } from "../views/pages/balances.tsx";

/** GET /balances (口座 × 日付の残高の表。今日・昨日の列は記録と取引から計算する) */
export const balancesHandler = defineHandler(async (c) => {
  const db = c.env.DB;
  const userId = c.var.user.id;
  const today = todayJst();
  const [accounts, { dailyTotals, snapshots }] = await Promise.all([
    listMasters(db, "accounts", userId),
    loadBalanceSources(db, userId),
  ]);
  const dates = [addDays(today, -1), today];
  const balances = balancesAt(
    accounts.map((a) => a.id),
    dailyTotals,
    snapshots,
    dates,
  );
  return (
    <BalancesPage today={today} table={balanceTable(accounts, snapshots, { dates, balances })} />
  );
});

/**
 * 1つの口座・日付の残高の編集ページ。自分の口座でないか、今日以降なら null
 */
async function renderEdit(c: AppContext, accountId: number, date: string, form?: FormState) {
  if (date >= todayJst()) return null;
  const db = c.env.DB;
  const userId = c.var.user.id;
  const [accounts, { dailyTotals, snapshots }] = await Promise.all([
    listMasters(db, "accounts", userId),
    loadBalanceSources(db, userId),
  ]);
  const account = accounts.find((a) => a.id === accountId);
  if (!account) return null;
  const record = snapshots.find((s) => s.account_id === account.id && s.date === date);
  // その日の記録を除き、直前の記録と取引から計算した残高 (記録と見比べる目安)
  const others = snapshots.filter((s) => s !== record);
  const calculated = balancesAt([account.id], dailyTotals, others, [date]).get(account.id)![0]!;
  return (
    <BalanceEditPage
      account={account}
      date={date}
      record={record}
      calculated={calculated}
      form={form ?? { values: { balance: String(record?.balance ?? calculated) } }}
    />
  );
}

/** GET /balances/edit?account_id=&date= */
export const editBalanceHandler = defineHandler({
  query: z.object({ account_id: idSchema, date: dateSchema }),
})(async (c, { query }) => {
  const page = await renderEdit(c, query.account_id, query.date);
  return page ?? c.notFound();
});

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

/** POST /balances/:id/delete */
export const deleteBalanceHandler = defineHandler({ param: idParam })(async (c, { param }) => {
  await deleteSnapshot(c.env.DB, c.var.user.id, param.id);
  return c.redirect("/balances", 303);
});
