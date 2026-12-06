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
import {
  type TransactionFormOutput,
  transactionFormSchema,
  transactionKindSchema,
} from "../schemas/transaction.ts";
import type { AppContext } from "../types.ts";
import type { FormState } from "../views/components/form.tsx";
import { TransactionFormPage } from "../views/pages/transaction-form.tsx";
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
function checkSelections(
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

async function save(c: AppContext, form: TransactionFormOutput, row?: TransactionRow) {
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

/** GET /transactions/new (?kind=expense|income|transfer で初期の種別を選べる) */
export async function newTransaction(c: AppContext) {
  const masters = await loadMasters(c);
  const kind = parseOrUndefined(transactionKindSchema, c.req.query("kind")) ?? "expense";
  return c.html(
    <TransactionFormPage action="/transactions" {...masters} values={{ kind, date: today() }} />,
  );
}

/** POST /transactions (収入・支出・振替) */
export async function createTransaction(c: AppContext) {
  const masters = await loadMasters(c);
  const form = await parseForm(c.req.raw, transactionFormSchema);
  const errors: FieldErrors = form.success ? {} : form.errors;
  if (form.success) {
    checkSelections(errors, form.data, masters);
    if (!hasErrors(errors)) {
      await save(c, form.data);
      return c.redirect(listUrl(form.data.input.date), 303);
    }
  }
  return c.html(
    <TransactionFormPage
      action="/transactions"
      {...masters}
      values={form.values}
      errors={errors}
    />,
    422,
  );
}

/** GET /transfers/new (旧 URL) */
export function newTransfer(c: AppContext) {
  return c.redirect("/transactions/new?kind=transfer", 301);
}

/** 編集フォーム。種別 (収入・支出か振替か) は変えられない */
async function renderEdit(c: AppContext, row: TransactionRow, form?: FormState) {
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

/** GET /transactions/:id/edit */
export async function editTransaction(c: AppContext) {
  const row = await findOwned(c);
  if (!row) return c.notFound();
  return c.html(await renderEdit(c, row));
}

/** POST /transactions/:id */
export async function updateTransaction(c: AppContext) {
  const row = await findOwned(c);
  if (!row) return c.notFound();
  const masters = await loadMasters(c);
  const form = await parseForm(c.req.raw, transactionFormSchema);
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
  return c.html(await renderEdit(c, row, { values: form.values, errors }), 422);
}

/** POST /transactions/:id/delete (振替は両側を削除する) */
export async function deleteTransaction(c: AppContext) {
  const row = await findOwned(c);
  if (!row) return c.notFound();
  await transactions.deleteTransaction(c.env.DB, c.var.user.id, row);
  return c.redirect(listUrl(row.date), 303);
}
