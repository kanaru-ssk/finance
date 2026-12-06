import { Hono } from "hono";
import { today } from "../lib/date.ts";
import { parseForm, parseOrUndefined } from "../lib/validation.ts";
import {
  type MasterTable,
  createMaster,
  existsMasterName,
  findMaster,
  listMasters,
  renameMaster,
  setMasterDisabled,
} from "../repositories/masters.ts";
import { idSchema } from "../schemas/common.ts";
import { nameFormSchema } from "../schemas/master.ts";
import { balancesOn } from "../services/asset-trend.ts";
import type { AppEnv } from "../types.ts";
import { MastersPage } from "../views/pages/masters.tsx";
import type { FormState } from "../views/components/form.tsx";

const DUPLICATE = "同じ名前がすでに登録されています";

/** 口座 (/accounts) とカテゴリ (/categories) の一覧・追加・名前変更・無効化 */
export function masterRoutes(table: MasterTable) {
  const app = new Hono<AppEnv>();

  async function render(
    db: D1Database,
    userId: number,
    state: { create?: FormState; edit?: { id: number } & FormState } = {},
  ) {
    if (table === "accounts") {
      const { accounts, balances } = await balancesOn(db, userId, today());
      return <MastersPage table={table} items={accounts} balances={balances} {...state} />;
    }
    const items = await listMasters(db, table, userId);
    return <MastersPage table={table} items={items} {...state} />;
  }

  app.get("/", async (c) => c.html(await render(c.env.DB, c.var.user.id)));

  app.post("/", async (c) => {
    const userId = c.var.user.id;
    const form = await parseForm(c.req.raw, nameFormSchema);
    if (!form.success) {
      return c.html(await render(c.env.DB, userId, { create: form }), 422);
    }
    if (await existsMasterName(c.env.DB, table, userId, form.data.name)) {
      const create = { values: { name: form.data.name }, errors: { name: DUPLICATE } };
      return c.html(await render(c.env.DB, userId, { create }), 422);
    }
    await createMaster(c.env.DB, table, userId, form.data.name);
    return c.redirect(`/${table}`, 303);
  });

  app.post("/:id", async (c) => {
    const userId = c.var.user.id;
    const id = parseOrUndefined(idSchema, c.req.param("id"));
    if (id === undefined || !(await findMaster(c.env.DB, table, userId, id))) {
      return c.notFound();
    }
    const form = await parseForm(c.req.raw, nameFormSchema);
    if (!form.success) {
      return c.html(await render(c.env.DB, userId, { edit: { id, ...form } }), 422);
    }
    if (await existsMasterName(c.env.DB, table, userId, form.data.name, id)) {
      const edit = { id, values: { name: form.data.name }, errors: { name: DUPLICATE } };
      return c.html(await render(c.env.DB, userId, { edit }), 422);
    }
    await renameMaster(c.env.DB, table, userId, id, form.data.name);
    return c.redirect(`/${table}`, 303);
  });

  for (const action of ["disable", "enable"] as const) {
    app.post(`/:id/${action}`, async (c) => {
      const userId = c.var.user.id;
      const id = parseOrUndefined(idSchema, c.req.param("id"));
      if (id === undefined || !(await findMaster(c.env.DB, table, userId, id))) {
        return c.notFound();
      }
      await setMasterDisabled(c.env.DB, table, userId, id, action === "disable");
      return c.redirect(`/${table}`, 303);
    });
  }

  return app;
}
