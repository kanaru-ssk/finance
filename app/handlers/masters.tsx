import { today } from "../lib/date.ts";
import { parseForm, parseOrUndefined } from "../lib/validation.ts";
import * as masters from "../repositories/masters.ts";
import type { MasterTable } from "../repositories/masters.ts";
import { idSchema } from "../schemas/common.ts";
import { nameFormSchema } from "../schemas/master.ts";
import { balancesOn } from "../services/asset-trend.ts";
import type { AppContext } from "../types.ts";
import type { FormState } from "../views/components/form.tsx";
import { MastersPage } from "../views/pages/masters.tsx";

// 口座 (/accounts) とカテゴリ (/categories) の一覧・追加・名前変更・無効化

const DUPLICATE = "同じ名前がすでに登録されています";

async function render(
  c: AppContext,
  table: MasterTable,
  state: { create?: FormState; edit?: { id: number } & FormState } = {},
) {
  const userId = c.var.user.id;
  if (table === "accounts") {
    // 口座は現在の残高も表示する
    const { accounts, balances } = await balancesOn(c.env.DB, userId, today());
    return <MastersPage table={table} items={accounts} balances={balances} {...state} />;
  }
  const items = await masters.listMasters(c.env.DB, table, userId);
  return <MastersPage table={table} items={items} {...state} />;
}

/** パスの :id が自分の口座・カテゴリなら ID を返す */
async function findOwnedId(c: AppContext, table: MasterTable) {
  const id = parseOrUndefined(idSchema, c.req.param("id"));
  if (id === undefined) return undefined;
  return (await masters.findMaster(c.env.DB, table, c.var.user.id, id)) ? id : undefined;
}

/** GET /accounts, /categories */
export async function showMasters(c: AppContext, table: MasterTable) {
  return c.html(await render(c, table));
}

/** POST /accounts, /categories */
export async function createMaster(c: AppContext, table: MasterTable) {
  const userId = c.var.user.id;
  const form = await parseForm(c.req.raw, nameFormSchema);
  if (!form.success) {
    return c.html(await render(c, table, { create: form }), 422);
  }
  if (await masters.existsMasterName(c.env.DB, table, userId, form.data.name)) {
    const create = { values: { name: form.data.name }, errors: { name: DUPLICATE } };
    return c.html(await render(c, table, { create }), 422);
  }
  await masters.createMaster(c.env.DB, table, userId, form.data.name);
  return c.redirect(`/${table}`, 303);
}

/** POST /accounts/:id, /categories/:id */
export async function renameMaster(c: AppContext, table: MasterTable) {
  const userId = c.var.user.id;
  const id = await findOwnedId(c, table);
  if (id === undefined) return c.notFound();
  const form = await parseForm(c.req.raw, nameFormSchema);
  if (!form.success) {
    return c.html(await render(c, table, { edit: { id, ...form } }), 422);
  }
  if (await masters.existsMasterName(c.env.DB, table, userId, form.data.name, id)) {
    const edit = { id, values: { name: form.data.name }, errors: { name: DUPLICATE } };
    return c.html(await render(c, table, { edit }), 422);
  }
  await masters.renameMaster(c.env.DB, table, userId, id, form.data.name);
  return c.redirect(`/${table}`, 303);
}

/** POST /accounts/:id/disable, /accounts/:id/enable, /categories/:id/disable, /categories/:id/enable */
export async function setMasterDisabled(c: AppContext, table: MasterTable, disabled: boolean) {
  const id = await findOwnedId(c, table);
  if (id === undefined) return c.notFound();
  await masters.setMasterDisabled(c.env.DB, table, c.var.user.id, id, disabled);
  return c.redirect(`/${table}`, 303);
}
