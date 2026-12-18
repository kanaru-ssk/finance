import { defineHandler } from "../factory.ts";
import { form } from "../lib/validation.ts";
import * as masters from "../repositories/masters.ts";
import type { MasterTable } from "../repositories/masters.ts";
import { idParam } from "../schemas/common.ts";
import { nameFormSchema } from "../schemas/master.ts";
import type { AppContext } from "../factory.ts";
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

/** GET /settings */
export const settingsHandler = defineHandler((c) => render(c));

/** POST /accounts, /categories */
export const createMasterHandler = (table: MasterTable) =>
  defineHandler({ form: form(nameFormSchema) })(async (c, { form }) => {
    const userId = c.var.user.id;
    if (!form.success) {
      c.status(422);
      return render(c, { table, create: form });
    }
    if (await masters.existsMasterName(c.env.DB, table, userId, form.data.name)) {
      c.status(422);
      return render(c, {
        table,
        create: { values: { name: form.data.name }, errors: { name: DUPLICATE } },
      });
    }
    await masters.createMaster(c.env.DB, table, userId, form.data.name);
    return c.redirect(`/settings#${table}`, 303);
  });

/** POST /accounts/:id, /categories/:id */
export const renameMasterHandler = (table: MasterTable) =>
  defineHandler({ param: idParam, form: form(nameFormSchema) })(
    async (c, { param: { id }, form }) => {
      const userId = c.var.user.id;
      if (!(await masters.findMaster(c.env.DB, table, userId, id))) return c.notFound();
      if (!form.success) {
        c.status(422);
        return render(c, { table, edit: { id, ...form } });
      }
      if (await masters.existsMasterName(c.env.DB, table, userId, form.data.name, id)) {
        c.status(422);
        return render(c, {
          table,
          edit: { id, values: { name: form.data.name }, errors: { name: DUPLICATE } },
        });
      }
      await masters.renameMaster(c.env.DB, table, userId, id, form.data.name);
      return c.redirect(`/settings#${table}`, 303);
    },
  );

/** POST /accounts/:id/disable, /accounts/:id/enable, /categories/:id/disable, /categories/:id/enable */
export const setMasterDisabledHandler = (table: MasterTable, disabled: boolean) =>
  defineHandler({ param: idParam })(async (c, { param: { id } }) => {
    const userId = c.var.user.id;
    if (!(await masters.findMaster(c.env.DB, table, userId, id))) return c.notFound();
    await masters.setMasterDisabled(c.env.DB, table, userId, id, disabled);
    return c.redirect(`/settings#${table}`, 303);
  });
