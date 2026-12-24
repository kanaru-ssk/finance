import { idParam } from "../../../../lib/schemas.ts";
import { form } from "../../../../lib/validation.ts";
import { type MasterTable, nameFormSchema } from "../../../../models/master/master.ts";
import {
  existsMasterName,
  findMaster,
  renameMaster,
} from "../../../../models/master/repository.ts";
import { defineHandler } from "../../../factory.ts";
import { DUPLICATE, renderSettings } from "./shared.tsx";

/** POST /accounts/:id, /categories/:id */
export const renameMasterHandler = (table: MasterTable) =>
  defineHandler({ param: idParam, form: form(nameFormSchema) })(
    async (c, { param: { id }, form }) => {
      const userId = c.var.user.id;
      if (!(await findMaster(c.env.DB, table, userId, id))) return c.notFound();
      if (!form.success) {
        c.status(422);
        return renderSettings(c, { table, edit: { id, ...form } });
      }
      if (await existsMasterName(c.env.DB, table, userId, form.data.name, id)) {
        c.status(422);
        return renderSettings(c, {
          table,
          edit: { id, values: { name: form.data.name }, errors: { name: DUPLICATE } },
        });
      }
      await renameMaster(c.env.DB, table, userId, id, form.data.name);
      return c.redirect(`/settings#${table}`, 303);
    },
  );
