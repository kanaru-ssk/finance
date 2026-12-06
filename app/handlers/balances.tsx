import { latestSnapshots, snapshotHistory } from "../lib/balance.ts";
import { today } from "../lib/date.ts";
import {
  type FieldErrors,
  type FormValues,
  parseForm,
  parseOrUndefined,
} from "../lib/validation.ts";
import {
  deleteSnapshot,
  listSnapshots,
  type SnapshotRow,
  upsertSnapshots,
} from "../repositories/balance-snapshots.ts";
import { snapshotFormSchema } from "../schemas/balance-snapshot.ts";
import { idSchema } from "../schemas/common.ts";
import { balancesOn } from "../services/asset-trend.ts";
import type { AppContext } from "../types.ts";
import type { FormState } from "../views/components/form.tsx";
import { BalancesPage } from "../views/pages/balances.tsx";

/** 日付は今日、各口座の残高は直前の記録 (記録のない口座は空欄) */
function initialValues(date: string, snapshots: SnapshotRow[]): FormValues {
  const values: FormValues = { date };
  for (const [accountId, balance] of latestSnapshots(snapshots, date)) {
    values[`balance_${accountId}`] = String(balance);
  }
  return values;
}

async function render(c: AppContext, form?: FormState) {
  const date = today();
  const [{ accounts, balances }, snapshots] = await Promise.all([
    balancesOn(c.env.DB, c.var.user.id, date),
    listSnapshots(c.env.DB, c.var.user.id),
  ]);
  return (
    <BalancesPage
      today={date}
      accounts={accounts}
      balances={balances}
      history={snapshotHistory(accounts, snapshots)}
      form={form ?? { values: initialValues(date, snapshots) }}
    />
  );
}

/** GET /balances */
export async function showBalances(c: AppContext) {
  return c.html(await render(c));
}

/** POST /balances */
export async function recordBalances(c: AppContext) {
  const userId = c.var.user.id;
  const form = await parseForm(c.req.raw, snapshotFormSchema);
  if (!form.success) {
    return c.html(await render(c, form), 422);
  }
  // 自分の有効な口座だけ記録できる
  const { accounts } = await balancesOn(c.env.DB, userId, form.data.date);
  const active = new Set(accounts.filter((a) => !a.disabled_at).map((a) => a.id));
  const errors: FieldErrors = {};
  for (const e of form.data.entries) {
    if (!active.has(e.account_id)) errors[`balance_${e.account_id}`] = "この口座には記録できません";
  }
  if (Object.keys(errors).length > 0) {
    errors._form = "記録できない口座が含まれています";
    return c.html(await render(c, { values: form.values, errors }), 422);
  }
  // 直前の記録と同じ残高は記録しない (変えた口座だけ記録する)
  const previous = latestSnapshots(await listSnapshots(c.env.DB, userId), form.data.date);
  const entries = form.data.entries.filter((e) => previous.get(e.account_id) !== e.balance);
  if (entries.length === 0) {
    const errors = { _form: "直前の記録から変わった残高がありません" };
    return c.html(await render(c, { values: form.values, errors }), 422);
  }
  await upsertSnapshots(c.env.DB, userId, { date: form.data.date, entries });
  return c.redirect("/balances", 303);
}

/** POST /balances/:id/delete */
export async function deleteBalance(c: AppContext) {
  const id = parseOrUndefined(idSchema, c.req.param("id"));
  if (id === undefined) return c.notFound();
  await deleteSnapshot(c.env.DB, c.var.user.id, id);
  return c.redirect("/balances", 303);
}
