import { idParam } from "../../../../lib/schemas.ts";
import { defineHandler } from "../../../factory.ts";
import { findOwned, renderEdit } from "./shared.tsx";

/** GET /transactions/:id/edit */
export const editTransactionHandler = defineHandler({ param: idParam })(async (c, { param }) => {
  const row = await findOwned(c, param.id);
  if (!row) return c.notFound();
  return renderEdit(c, row);
});
