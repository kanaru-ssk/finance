import { idParam } from "../../../../lib/schemas.ts";
import { deleteSnapshot } from "../../../../models/balance/repository.ts";
import { defineHandler } from "../../../factory.ts";

/** POST /balances/:id/delete */
export const deleteBalanceHandler = defineHandler({ param: idParam })(async (c, { param }) => {
  await deleteSnapshot(c.env.DB, c.var.user.id, param.id);
  return c.redirect("/balances", 303);
});
