import { today } from "../../../../lib/date.ts";
import { defineHandler } from "../../../factory.ts";
import { TransactionFormPage } from "../../../views/pages/transaction-form.tsx";
import { loadMasters } from "./shared.tsx";

/** GET /transactions/new */
export const newTransactionHandler = defineHandler(async (c) => {
  const masters = await loadMasters(c);
  return <TransactionFormPage action="/transactions" {...masters} values={{ date: today() }} />;
});
