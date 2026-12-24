import { form } from "../../../../lib/validation.ts";
import { type MasterTable, nameFormSchema } from "../../../../models/master/master.ts";
import { createMaster, existsMasterName } from "../../../../models/master/repository.ts";
import { defineHandler } from "../../../factory.ts";
import { DUPLICATE, renderSettings } from "./shared.tsx";

/** POST /accounts, /categories */
export const createMasterHandler = (table: MasterTable) =>
  defineHandler({ form: form(nameFormSchema) })(async (c, { form }) => {
    const userId = c.var.user.id;
    if (!form.success) {
      c.status(422);
      return renderSettings(c, { table, create: form });
    }
    if (await existsMasterName(c.env.DB, table, userId, form.data.name)) {
      c.status(422);
      return renderSettings(c, {
        table,
        create: { values: { name: form.data.name }, errors: { name: DUPLICATE } },
      });
    }
    await createMaster(c.env.DB, table, userId, form.data.name);
    return c.redirect(`/settings#${table}`, 303);
  });
