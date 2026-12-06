import { monthEnd, today, toMonth } from "../lib/date.ts";
import {
  type FieldErrors,
  type FormValues,
  parseForm,
  parseOrUndefined,
} from "../lib/validation.ts";
import { type Master, listMasters } from "../repositories/masters.ts";
import * as transactions from "../repositories/transactions.ts";
import type { TransactionRow } from "../repositories/transactions.ts";
import { idSchema, monthSchema } from "../schemas/common.ts";
import { transactionFormSchema, transferFormSchema } from "../schemas/transaction.ts";
import type { AppContext } from "../types.ts";
import type { FormState } from "../views/components/form.tsx";
import { TransactionFormPage, TransferFormPage } from "../views/pages/transaction-form.tsx";
import { TransactionsPage } from "../views/pages/transactions.tsx";

async function loadMasters(c: AppContext) {
  const [accounts, categories] = await Promise.all([
    listMasters(c.env.DB, "accounts", c.var.user.id),
    listMasters(c.env.DB, "categories", c.var.user.id),
  ]);
  return { accounts, categories };
}

/** パスの :id の取引が自分のものなら返す */
async function findOwned(c: AppContext) {
  const id = parseOrUndefined(idSchema, c.req.param("id"));
  return id === undefined ? null : transactions.findTransaction(c.env.DB, c.var.user.id, id);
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

function hasErrors(errors: FieldErrors): boolean {
  return Object.keys(errors).length > 0;
}

function listUrl(date: string): string {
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

function transferValues(row: TransactionRow): FormValues {
  const out = row.amount < 0;
  return {
    date: row.date,
    amount: String(Math.abs(row.amount)),
    from_account_id: String(out ? row.account_id : row.counter_account_id),
    to_account_id: String(out ? row.counter_account_id : row.account_id),
    memo: row.memo ?? "",
  };
}

/** GET /transactions */
export async function listTransactions(c: AppContext) {
  const month = parseOrUndefined(monthSchema, c.req.query("month")) ?? toMonth(today());
  const accountId = parseOrUndefined(idSchema, c.req.query("account_id"));
  const categoryId = parseOrUndefined(idSchema, c.req.query("category_id"));
  const [{ accounts, categories }, rows] = await Promise.all([
    loadMasters(c),
    transactions.listTransactions(c.env.DB, c.var.user.id, {
      from: `${month}-01`,
      to: monthEnd(month),
      accountId,
      categoryId,
    }),
  ]);
  return c.html(
    <TransactionsPage
      month={month}
      rows={rows}
      accounts={accounts}
      categories={categories}
      accountId={accountId}
      categoryId={categoryId}
    />,
  );
}

/** GET /transactions/new */
export async function newTransaction(c: AppContext) {
  const { accounts, categories } = await loadMasters(c);
  return c.html(
    <TransactionFormPage
      action="/transactions"
      accounts={accounts}
      categories={categories}
      values={{ date: today() }}
      editing={false}
    />,
  );
}

/** POST /transactions */
export async function createTransaction(c: AppContext) {
  const { accounts, categories } = await loadMasters(c);
  const form = await parseForm(c.req.raw, transactionFormSchema);
  const errors: FieldErrors = form.success ? {} : form.errors;
  if (form.success) {
    checkSelection(errors, "account_id", accounts, form.data.account_id);
    checkSelection(errors, "category_id", categories, form.data.category_id);
    if (!hasErrors(errors)) {
      await transactions.createTransaction(c.env.DB, c.var.user.id, form.data);
      return c.redirect(listUrl(form.data.date), 303);
    }
  }
  return c.html(
    <TransactionFormPage
      action="/transactions"
      accounts={accounts}
      categories={categories}
      values={form.values}
      errors={errors}
      editing={false}
    />,
    422,
  );
}

/** GET /transfers/new */
export async function newTransfer(c: AppContext) {
  const accounts = await listMasters(c.env.DB, "accounts", c.var.user.id);
  return c.html(
    <TransferFormPage
      action="/transfers"
      accounts={accounts}
      values={{ date: today() }}
      editing={false}
    />,
  );
}

/** POST /transfers */
export async function createTransfer(c: AppContext) {
  const accounts = await listMasters(c.env.DB, "accounts", c.var.user.id);
  const form = await parseForm(c.req.raw, transferFormSchema);
  const errors: FieldErrors = form.success ? {} : form.errors;
  if (form.success) {
    checkSelection(errors, "from_account_id", accounts, form.data.from_account_id);
    checkSelection(errors, "to_account_id", accounts, form.data.to_account_id);
    if (!hasErrors(errors)) {
      await transactions.createTransfer(c.env.DB, c.var.user.id, form.data);
      return c.redirect(listUrl(form.data.date), 303);
    }
  }
  return c.html(
    <TransferFormPage
      action="/transfers"
      accounts={accounts}
      values={form.values}
      errors={errors}
      editing={false}
    />,
    422,
  );
}

/** 収入・支出または振替の編集フォーム */
async function renderEdit(c: AppContext, row: TransactionRow, form?: FormState) {
  const { accounts, categories } = await loadMasters(c);
  const action = `/transactions/${row.id}`;
  if (row.transfer_id) {
    return (
      <TransferFormPage
        action={action}
        accounts={accounts}
        values={form?.values ?? transferValues(row)}
        errors={form?.errors}
        editing
      />
    );
  }
  return (
    <TransactionFormPage
      action={action}
      accounts={accounts}
      categories={categories}
      values={form?.values ?? transactionValues(row)}
      errors={form?.errors}
      editing
    />
  );
}

/** GET /transactions/:id/edit */
export async function editTransaction(c: AppContext) {
  const row = await findOwned(c);
  if (!row) return c.notFound();
  return c.html(await renderEdit(c, row));
}

/** POST /transactions/:id */
export async function updateTransaction(c: AppContext) {
  const userId = c.var.user.id;
  const row = await findOwned(c);
  if (!row) return c.notFound();
  const { accounts, categories } = await loadMasters(c);

  if (row.transfer_id) {
    const form = await parseForm(c.req.raw, transferFormSchema);
    const errors: FieldErrors = form.success ? {} : form.errors;
    if (form.success) {
      const current = transferValues(row);
      const currentIds = [Number(current.from_account_id), Number(current.to_account_id)];
      for (const field of ["from_account_id", "to_account_id"] as const) {
        const id = form.data[field];
        checkSelection(errors, field, accounts, id, currentIds.includes(id) ? id : null);
      }
      if (!hasErrors(errors)) {
        await transactions.updateTransfer(c.env.DB, userId, row.transfer_id, form.data);
        return c.redirect(listUrl(form.data.date), 303);
      }
    }
    return c.html(await renderEdit(c, row, { values: form.values, errors }), 422);
  }

  const form = await parseForm(c.req.raw, transactionFormSchema);
  const errors: FieldErrors = form.success ? {} : form.errors;
  if (form.success) {
    checkSelection(errors, "account_id", accounts, form.data.account_id, row.account_id);
    checkSelection(errors, "category_id", categories, form.data.category_id, row.category_id);
    if (!hasErrors(errors)) {
      await transactions.updateTransaction(c.env.DB, userId, row.id, form.data);
      return c.redirect(listUrl(form.data.date), 303);
    }
  }
  return c.html(await renderEdit(c, row, { values: form.values, errors }), 422);
}

/** POST /transactions/:id/delete (振替は両側を削除する) */
export async function deleteTransaction(c: AppContext) {
  const row = await findOwned(c);
  if (!row) return c.notFound();
  await transactions.deleteTransaction(c.env.DB, c.var.user.id, row);
  return c.redirect(listUrl(row.date), 303);
}
