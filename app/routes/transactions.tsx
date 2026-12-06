import { Hono } from "hono";
import { monthEnd, today, toMonth } from "../lib/date.ts";
import {
  type FieldErrors,
  type FormValues,
  parseForm,
  parseOrUndefined,
} from "../lib/validation.ts";
import { type Master, listMasters } from "../repositories/masters.ts";
import {
  type TransactionRow,
  createTransaction,
  createTransfer,
  deleteTransaction,
  findTransaction,
  listTransactions,
  updateTransaction,
  updateTransfer,
} from "../repositories/transactions.ts";
import { idSchema, monthSchema } from "../schemas/common.ts";
import { transactionFormSchema, transferFormSchema } from "../schemas/transaction.ts";
import type { AppEnv } from "../types.ts";
import { TransactionFormPage, TransferFormPage } from "../views/pages/transaction-form.tsx";
import { TransactionsPage } from "../views/pages/transactions.tsx";

export const transactionRoutes = new Hono<AppEnv>();

async function loadMasters(db: D1Database, userId: number) {
  const [accounts, categories] = await Promise.all([
    listMasters(db, "accounts", userId),
    listMasters(db, "categories", userId),
  ]);
  return { accounts, categories };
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

transactionRoutes.get("/transactions", async (c) => {
  const userId = c.var.user.id;
  const month = parseOrUndefined(monthSchema, c.req.query("month")) ?? toMonth(today());
  const accountId = parseOrUndefined(idSchema, c.req.query("account_id"));
  const categoryId = parseOrUndefined(idSchema, c.req.query("category_id"));
  const [{ accounts, categories }, rows] = await Promise.all([
    loadMasters(c.env.DB, userId),
    listTransactions(c.env.DB, userId, {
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
});

transactionRoutes.get("/transactions/new", async (c) => {
  const { accounts, categories } = await loadMasters(c.env.DB, c.var.user.id);
  return c.html(
    <TransactionFormPage
      action="/transactions"
      accounts={accounts}
      categories={categories}
      values={{ date: today() }}
      editing={false}
    />,
  );
});

transactionRoutes.post("/transactions", async (c) => {
  const userId = c.var.user.id;
  const { accounts, categories } = await loadMasters(c.env.DB, userId);
  const form = await parseForm(c.req.raw, transactionFormSchema);
  if (form.success) {
    const errors: FieldErrors = {};
    checkSelection(errors, "account_id", accounts, form.data.account_id);
    checkSelection(errors, "category_id", categories, form.data.category_id);
    if (Object.keys(errors).length === 0) {
      await createTransaction(c.env.DB, userId, form.data);
      return c.redirect(listUrl(form.data.date), 303);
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
  return c.html(
    <TransactionFormPage
      action="/transactions"
      accounts={accounts}
      categories={categories}
      {...form}
      editing={false}
    />,
    422,
  );
});

transactionRoutes.get("/transfers/new", async (c) => {
  const accounts = await listMasters(c.env.DB, "accounts", c.var.user.id);
  return c.html(
    <TransferFormPage
      action="/transfers"
      accounts={accounts}
      values={{ date: today() }}
      editing={false}
    />,
  );
});

transactionRoutes.post("/transfers", async (c) => {
  const userId = c.var.user.id;
  const accounts = await listMasters(c.env.DB, "accounts", userId);
  const form = await parseForm(c.req.raw, transferFormSchema);
  if (form.success) {
    const errors: FieldErrors = {};
    checkSelection(errors, "from_account_id", accounts, form.data.from_account_id);
    checkSelection(errors, "to_account_id", accounts, form.data.to_account_id);
    if (Object.keys(errors).length === 0) {
      await createTransfer(c.env.DB, userId, form.data);
      return c.redirect(listUrl(form.data.date), 303);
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
  return c.html(
    <TransferFormPage action="/transfers" accounts={accounts} {...form} editing={false} />,
    422,
  );
});

async function findOwned(db: D1Database, userId: number, rawId: string) {
  const id = parseOrUndefined(idSchema, rawId);
  return id === undefined ? null : findTransaction(db, userId, id);
}

transactionRoutes.get("/transactions/:id/edit", async (c) => {
  const userId = c.var.user.id;
  const row = await findOwned(c.env.DB, userId, c.req.param("id"));
  if (!row) return c.notFound();
  const { accounts, categories } = await loadMasters(c.env.DB, userId);
  const action = `/transactions/${row.id}`;
  if (row.transfer_id) {
    return c.html(
      <TransferFormPage action={action} accounts={accounts} values={transferValues(row)} editing />,
    );
  }
  return c.html(
    <TransactionFormPage
      action={action}
      accounts={accounts}
      categories={categories}
      values={transactionValues(row)}
      editing
    />,
  );
});

transactionRoutes.post("/transactions/:id", async (c) => {
  const userId = c.var.user.id;
  const row = await findOwned(c.env.DB, userId, c.req.param("id"));
  if (!row) return c.notFound();
  const { accounts, categories } = await loadMasters(c.env.DB, userId);
  const action = `/transactions/${row.id}`;

  if (row.transfer_id) {
    const current = transferValues(row);
    const form = await parseForm(c.req.raw, transferFormSchema);
    if (!form.success) {
      return c.html(
        <TransferFormPage action={action} accounts={accounts} {...form} editing />,
        422,
      );
    }
    const errors: FieldErrors = {};
    const currentIds = [Number(current.from_account_id), Number(current.to_account_id)];
    for (const field of ["from_account_id", "to_account_id"] as const) {
      const id = form.data[field];
      checkSelection(errors, field, accounts, id, currentIds.includes(id) ? id : null);
    }
    if (Object.keys(errors).length > 0) {
      return c.html(
        <TransferFormPage
          action={action}
          accounts={accounts}
          values={form.values}
          errors={errors}
          editing
        />,
        422,
      );
    }
    await updateTransfer(c.env.DB, userId, row.transfer_id, form.data);
    return c.redirect(listUrl(form.data.date), 303);
  }

  const form = await parseForm(c.req.raw, transactionFormSchema);
  if (!form.success) {
    return c.html(
      <TransactionFormPage
        action={action}
        accounts={accounts}
        categories={categories}
        {...form}
        editing
      />,
      422,
    );
  }
  const errors: FieldErrors = {};
  checkSelection(errors, "account_id", accounts, form.data.account_id, row.account_id);
  checkSelection(errors, "category_id", categories, form.data.category_id, row.category_id);
  if (Object.keys(errors).length > 0) {
    return c.html(
      <TransactionFormPage
        action={action}
        accounts={accounts}
        categories={categories}
        values={form.values}
        errors={errors}
        editing
      />,
      422,
    );
  }
  await updateTransaction(c.env.DB, userId, row.id, form.data);
  return c.redirect(listUrl(form.data.date), 303);
});

transactionRoutes.post("/transactions/:id/delete", async (c) => {
  const userId = c.var.user.id;
  const row = await findOwned(c.env.DB, userId, c.req.param("id"));
  if (!row) return c.notFound();
  await deleteTransaction(c.env.DB, userId, row);
  return c.redirect(listUrl(row.date), 303);
});
