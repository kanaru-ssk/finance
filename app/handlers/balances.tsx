import { balancesAt, balanceTable } from "../lib/balance.ts";
import { addDays, today as todayJst } from "../lib/date.ts";
import { parseForm, parseOrUndefined } from "../lib/validation.ts";
import {
  deleteSnapshot,
  loadBalanceSources,
  upsertSnapshot,
} from "../repositories/balance-snapshots.ts";
import { listMasters } from "../repositories/masters.ts";
import { snapshotFormSchema } from "../schemas/balance-snapshot.ts";
import { dateSchema, idSchema } from "../schemas/common.ts";
import type { AppContext } from "../types.ts";
import type { FormState } from "../views/components/form.tsx";
import { BalancesPage, type BalanceEditor } from "../views/pages/balances.tsx";

type EditRequest = { accountId: number; date: string; form?: FormState };

/**
 * 残高の表。今日・昨日の列は記録と取引から計算する。
 * edit を渡すと、その口座・日付の編集フォームも表示する (今日以降は編集できない)
 */
async function render(c: AppContext, edit?: EditRequest) {
  const db = c.env.DB;
  const userId = c.var.user.id;
  const today = todayJst();
  const yesterday = addDays(today, -1);
  const [accounts, { dailyTotals, snapshots }] = await Promise.all([
    listMasters(db, "accounts", userId),
    loadBalanceSources(db, userId),
  ]);
  const computedDates = [yesterday, today];
  const table = balanceTable(accounts, snapshots, {
    dates: computedDates,
    balances: balancesAt(
      accounts.map((a) => a.id),
      dailyTotals,
      snapshots,
      computedDates,
    ),
  });

  let editor: BalanceEditor | undefined;
  const account = edit && accounts.find((a) => a.id === edit.accountId);
  if (edit && account && edit.date < today) {
    const record = snapshots.find((s) => s.account_id === account.id && s.date === edit.date);
    // その日の記録を除き、直前の記録と取引から計算した残高 (記録と見比べる目安)
    const others = snapshots.filter((s) => s !== record);
    const calculated = balancesAt([account.id], dailyTotals, others, [edit.date]).get(
      account.id,
    )![0]!;
    editor = {
      account,
      date: edit.date,
      record,
      calculated,
      form: edit.form ?? { values: { balance: String(record?.balance ?? calculated) } },
    };
  }

  return <BalancesPage today={today} table={table} editor={editor} />;
}

/** GET /balances (?account_id=&date= でその口座・日付の編集フォームを開く) */
export async function showBalances(c: AppContext) {
  const accountId = parseOrUndefined(idSchema, c.req.query("account_id"));
  const date = parseOrUndefined(dateSchema, c.req.query("date"));
  const edit = accountId !== undefined && date !== undefined ? { accountId, date } : undefined;
  return c.html(await render(c, edit));
}

/** POST /balances (1つの口座・日付の残高を記録する。同じ口座・日付は上書き) */
export async function recordBalance(c: AppContext) {
  const userId = c.var.user.id;
  const form = await parseForm(c.req.raw, snapshotFormSchema);
  const accountId = parseOrUndefined(idSchema, form.values.account_id);
  const date = parseOrUndefined(dateSchema, form.values.date);
  if (accountId === undefined || date === undefined) {
    return c.text("Bad Request", 400);
  }
  // フォームを出さない今日以降と、自分の有効な口座以外には記録できない
  const accounts = await listMasters(c.env.DB, "accounts", userId);
  const account = accounts.find((a) => a.id === accountId);
  if (!account) return c.notFound();
  if (account.disabled_at || date >= todayJst()) {
    return c.text("この口座・日付には記録できません", 400);
  }
  if (!form.success) {
    return c.html(await render(c, { accountId, date, form }), 422);
  }
  await upsertSnapshot(c.env.DB, userId, form.data);
  return c.redirect("/balances", 303);
}

/** POST /balances/:id/delete */
export async function deleteBalance(c: AppContext) {
  const id = parseOrUndefined(idSchema, c.req.param("id"));
  if (id === undefined) return c.notFound();
  await deleteSnapshot(c.env.DB, c.var.user.id, id);
  return c.redirect("/balances", 303);
}
