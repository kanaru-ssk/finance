import { type FieldErrors, type FormValues, form } from "../../../../lib/validation.ts";
import { toMonth } from "../../../../lib/date.ts";
import type { Master } from "../../../../models/master/master.ts";
import { listMasters } from "../../../../models/master/repository.ts";
import * as transactions from "../../../../models/transaction/repository.ts";
import {
  type TransactionFormOutput,
  type TransactionRow,
  transactionFormSchema,
} from "../../../../models/transaction/transaction.ts";
import type { AppContext } from "../../../factory.ts";
import type { FormState } from "../../../views/components/form.tsx";
import { TransactionFormPage } from "../../../views/pages/transaction-form.tsx";

export const transactionForm = form(transactionFormSchema);

export async function loadMasters(c: AppContext) {
  const [accounts, categories] = await Promise.all([
    listMasters(c.env.DB, "accounts", c.var.user.id),
    listMasters(c.env.DB, "categories", c.var.user.id),
  ]);
  return { accounts, categories };
}

/** :id の取引が自分のものなら返す */
export function findOwned(c: AppContext, id: number) {
  return transactions.findTransaction(c.env.DB, c.var.user.id, id);
}

/**
 * 選ばれた口座・カテゴリが自分のもので、有効 (編集時は元の値のままでも可) かを確かめる
 */
function checkSelection(
  errors: FieldErrors,
  field: string,
  options: Master[],
  id: number,
  current?: number | null,
) {
  const found = options.find((o) => o.id === id);
  if (!found || (found.disabled_at && id !== current)) {
    errors[field] = "選択肢から選んでください";
  }
}

export function hasErrors(errors: FieldErrors): boolean {
  return Object.keys(errors).length > 0;
}

export function listUrl(date: string): string {
  return `/transactions?month=${toMonth(date)}`;
}

function transactionValues(row: TransactionRow): FormValues {
  return {
    kind: row.amount < 0 ? "expense" : "income",
    date: row.date,
    amount: String(Math.abs(row.amount)),
    account_id: String(row.account_id),
    category_id: String(row.category_id ?? ""),
    memo: row.memo ?? "",
  };
}

/** 振替元は account_id、振替先は to_account_id (どちらの行から開いても同じ値になる) */
function transferValues(row: TransactionRow): FormValues {
  const out = row.amount < 0;
  return {
    kind: "transfer",
    date: row.date,
    amount: String(Math.abs(row.amount)),
    account_id: String(out ? row.account_id : row.counter_account_id),
    to_account_id: String(out ? row.counter_account_id : row.account_id),
    memo: row.memo ?? "",
  };
}

/**
 * 選ばれた口座・カテゴリを確かめる。編集時は元の値 (無効になっていても可) を current に渡す
 */
export function checkSelections(
  errors: FieldErrors,
  form: TransactionFormOutput,
  { accounts, categories }: { accounts: Master[]; categories: Master[] },
  current?: { accountIds: number[]; categoryId: number | null },
) {
  const currentOr = (id: number) => (current?.accountIds.includes(id) ? id : null);
  if (form.type === "transfer") {
    const { from_account_id, to_account_id } = form.input;
    checkSelection(errors, "account_id", accounts, from_account_id, currentOr(from_account_id));
    checkSelection(errors, "to_account_id", accounts, to_account_id, currentOr(to_account_id));
  } else {
    const { account_id, category_id } = form.input;
    checkSelection(errors, "account_id", accounts, account_id, currentOr(account_id));
    checkSelection(errors, "category_id", categories, category_id, current?.categoryId);
  }
}

export async function save(c: AppContext, form: TransactionFormOutput, row?: TransactionRow) {
  const db = c.env.DB;
  const userId = c.var.user.id;
  if (form.type === "transfer") {
    if (row?.transfer_id)
      await transactions.updateTransfer(db, userId, row.transfer_id, form.input);
    else await transactions.createTransfer(db, userId, form.input);
  } else if (row) {
    await transactions.updateTransaction(db, userId, row.id, form.input);
  } else {
    await transactions.createTransaction(db, userId, form.input);
  }
}

/** 編集フォーム。種別 (収入・支出か振替か) は変えられない */
export async function renderEdit(c: AppContext, row: TransactionRow, form?: FormState) {
  const masters = await loadMasters(c);
  const defaults = row.transfer_id ? transferValues(row) : transactionValues(row);
  return (
    <TransactionFormPage
      action={`/transactions/${row.id}`}
      {...masters}
      values={form?.values ?? defaults}
      errors={form?.errors}
      editing={row.transfer_id ? "transfer" : "flow"}
    />
  );
}
