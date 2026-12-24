import { idParam } from "../../../../lib/schemas.ts";
import type { MasterTable } from "../../../../models/master/master.ts";
import { findMaster, setMasterDisabled } from "../../../../models/master/repository.ts";
import { defineHandler } from "../../../factory.ts";

/** POST /accounts/:id/disable, /accounts/:id/enable, /categories/:id/disable, /categories/:id/enable */
export const setMasterDisabledHandler = (table: MasterTable, disabled: boolean) =>
  defineHandler({ param: idParam })(async (c, { param: { id } }) => {
    const userId = c.var.user.id;
    if (!(await findMaster(c.env.DB, table, userId, id))) return c.notFound();
    await setMasterDisabled(c.env.DB, table, userId, id, disabled);
    return c.redirect(`/settings#${table}`, 303);
  });
