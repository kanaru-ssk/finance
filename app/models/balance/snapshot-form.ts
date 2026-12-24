import { z } from "zod";
import { balanceSchema, dateSchema, idSchema } from "../../lib/schemas.ts";

/** 1つの口座・日付の残高 */
export const snapshotFormSchema = z.object({
  account_id: idSchema,
  date: dateSchema,
  balance: balanceSchema,
});

export type SnapshotInput = z.output<typeof snapshotFormSchema>;
