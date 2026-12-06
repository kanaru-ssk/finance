import { parseForm, parseOrUndefined } from "../lib/validation.ts";
import * as masters from "../repositories/masters.ts";
import type { MasterTable } from "../repositories/masters.ts";
import { idSchema } from "../schemas/common.ts";
import { nameFormSchema } from "../schemas/master.ts";
import type { AppContext } from "../types.ts";
import { type MasterFormState, SettingsPage } from "../views/pages/settings.tsx";

// 設定 (/settings) と、口座 (/accounts)・カテゴリ (/categories) の追加・名前変更・無効化

const DUPLICATE = "同じ名前がすでに登録されています";

async function render(c: AppContext, form?: MasterFormState) {
  const userId = c.var.user.id;
  const [accounts, categories] = await Promise.all([
    masters.listMasters(c.env.DB, "accounts", userId),
    masters.listMasters(c.env.DB, "categories", userId),
  ]);
  return <SettingsPage accounts={accounts} categories={categories} form={form} />;
}

/** パスの :id が自分の口座・カテゴリなら ID を返す */
async function findOwnedId(c: AppContext, table: MasterTable) {
  const id = parseOrUndefined(idSchema, c.req.param("id"));
  if (id === undefined) return undefined;
  return (await masters.findMaster(c.env.DB, table, c.var.user.id, id)) ? id : undefined;
}

/** GET /settings */
export async function showSettings(c: AppContext) {
  return c.html(await render(c));
}

/** POST /accounts, /categories */
export async function createMaster(c: AppContext, table: MasterTable) {
  const userId = c.var.user.id;
  const form = await parseForm(c.req.raw, nameFormSchema);
  if (!form.success) {
    return c.html(await render(c, { table, create: form }), 422);
  }
  if (await masters.existsMasterName(c.env.DB, table, userId, form.data.name)) {
    const create = { values: { name: form.data.name }, errors: { name: DUPLICATE } };
    return c.html(await render(c, { table, create }), 422);
  }
  await masters.createMaster(c.env.DB, table, userId, form.data.name);
  return c.redirect(`/settings#${table}`, 303);
}

/** POST /accounts/:id, /categories/:id */
export async function renameMaster(c: AppContext, table: MasterTable) {
  const userId = c.var.user.id;
  const id = await findOwnedId(c, table);
  if (id === undefined) return c.notFound();
  const form = await parseForm(c.req.raw, nameFormSchema);
  if (!form.success) {
    return c.html(await render(c, { table, edit: { id, ...form } }), 422);
  }
  if (await masters.existsMasterName(c.env.DB, table, userId, form.data.name, id)) {
    const edit = { id, values: { name: form.data.name }, errors: { name: DUPLICATE } };
    return c.html(await render(c, { table, edit }), 422);
  }
  await masters.renameMaster(c.env.DB, table, userId, id, form.data.name);
  return c.redirect(`/settings#${table}`, 303);
}

/** POST /accounts/:id/disable, /accounts/:id/enable, /categories/:id/disable, /categories/:id/enable */
export async function setMasterDisabled(c: AppContext, table: MasterTable, disabled: boolean) {
  const id = await findOwnedId(c, table);
  if (id === undefined) return c.notFound();
  await masters.setMasterDisabled(c.env.DB, table, c.var.user.id, id, disabled);
  return c.redirect(`/settings#${table}`, 303);
}
