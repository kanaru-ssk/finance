import { idParam } from "../../../../lib/schemas.ts";
import type { FieldErrors } from "../../../../lib/validation.ts";
import { defineHandler } from "../../../factory.ts";
import {
  checkSelections,
  findOwned,
  hasErrors,
  listUrl,
  loadMasters,
  renderEdit,
  save,
  transactionForm,
} from "./shared.tsx";

/** POST /transactions/:id */
export const updateTransactionHandler = defineHandler({ param: idParam, form: transactionForm })(
  async (c, { param, form }) => {
    const row = await findOwned(c, param.id);
    if (!row) return c.notFound();
    const masters = await loadMasters(c);
    const errors: FieldErrors = form.success ? {} : form.errors;
    if (form.success) {
      if ((form.data.type === "transfer") !== Boolean(row.transfer_id)) {
        errors._form = "収入・支出と振替は相互に変更できません";
      } else {
        const accountIds = [row.account_id, row.counter_account_id].filter((id) => id !== null);
        checkSelections(errors, form.data, masters, { accountIds, categoryId: row.category_id });
      }
      if (!hasErrors(errors)) {
        await save(c, form.data, row);
        return c.redirect(listUrl(form.data.input.date), 303);
      }
    }
    c.status(422);
    return renderEdit(c, row, { values: form.values, errors });
  },
);
