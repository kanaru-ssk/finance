import type { FieldErrors } from "../../../../lib/validation.ts";
import { defineHandler } from "../../../factory.ts";
import { TransactionFormPage } from "../../../views/pages/transaction-form.tsx";
import {
  checkSelections,
  hasErrors,
  listUrl,
  loadMasters,
  save,
  transactionForm,
} from "./shared.tsx";

/** POST /transactions (収入・支出・振替) */
export const createTransactionHandler = defineHandler({ form: transactionForm })(async (
  c,
  { form },
) => {
  const masters = await loadMasters(c);
  const errors: FieldErrors = form.success ? {} : form.errors;
  if (form.success) {
    checkSelections(errors, form.data, masters);
    if (!hasErrors(errors)) {
      await save(c, form.data);
      return c.redirect(listUrl(form.data.input.date), 303);
    }
  }
  c.status(422);
  return (
    <TransactionFormPage action="/transactions" {...masters} values={form.values} errors={errors} />
  );
});
