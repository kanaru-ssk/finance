import { Hono } from "hono";
import { today } from "../lib/date.ts";
import { type FieldErrors, parseForm, parseOrUndefined } from "../lib/validation.ts";
import {
  deleteSnapshot,
  listSnapshots,
  upsertSnapshots,
} from "../repositories/balance-snapshots.ts";
import { snapshotFormSchema } from "../schemas/balance-snapshot.ts";
import { idSchema } from "../schemas/common.ts";
import { balancesOn } from "../services/asset-trend.ts";
import type { AppEnv } from "../types.ts";
import type { FormState } from "../views/components/form.tsx";
import { BalancesPage } from "../views/pages/balances.tsx";

export const balanceRoutes = new Hono<AppEnv>();

async function render(db: D1Database, userId: number, accountId?: number, form?: FormState) {
  const date = today();
  const [{ accounts, balances }, snapshots] = await Promise.all([
    balancesOn(db, userId, date),
    listSnapshots(db, userId, accountId),
  ]);
  return (
    <BalancesPage
      today={date}
      accounts={accounts}
      balances={balances}
      snapshots={snapshots}
      accountId={accountId}
      form={form}
    />
  );
}

balanceRoutes.get("/", async (c) => {
  const accountId = parseOrUndefined(idSchema, c.req.query("account_id"));
  return c.html(await render(c.env.DB, c.var.user.id, accountId));
});

balanceRoutes.post("/", async (c) => {
  const userId = c.var.user.id;
  const form = await parseForm(c.req.raw, snapshotFormSchema);
  if (!form.success) {
    return c.html(await render(c.env.DB, userId, undefined, form), 422);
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
    return c.html(await render(c.env.DB, userId, undefined, { values: form.values, errors }), 422);
  }
  await upsertSnapshots(c.env.DB, userId, form.data);
  return c.redirect("/balances", 303);
});

balanceRoutes.post("/:id/delete", async (c) => {
  const id = parseOrUndefined(idSchema, c.req.param("id"));
  if (id === undefined) return c.notFound();
  await deleteSnapshot(c.env.DB, c.var.user.id, id);
  return c.redirect("/balances", 303);
});
