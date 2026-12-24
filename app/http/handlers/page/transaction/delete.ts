import { idParam } from "../../../../lib/schemas.ts";
import { deleteTransaction } from "../../../../models/transaction/repository.ts";
import { defineHandler } from "../../../factory.ts";
import { findOwned, listUrl } from "./shared.tsx";

/** POST /transactions/:id/delete (振替は両側を削除する) */
export const deleteTransactionHandler = defineHandler({ param: idParam })(async (c, { param }) => {
  const row = await findOwned(c, param.id);
  if (!row) return c.notFound();
  await deleteTransaction(c.env.DB, c.var.user.id, row);
  return c.redirect(listUrl(row.date), 303);
});
