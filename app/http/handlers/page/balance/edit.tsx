import { z } from "zod";
import { dateSchema, idSchema } from "../../../../lib/schemas.ts";
import { defineHandler } from "../../../factory.ts";
import { renderEdit } from "./shared.tsx";

/** GET /balances/edit?account_id=&date= */
export const editBalanceHandler = defineHandler({
  query: z.object({ account_id: idSchema, date: dateSchema }),
})(async (c, { query }) => {
  const page = await renderEdit(c, query.account_id, query.date);
  return page ?? c.notFound();
});
