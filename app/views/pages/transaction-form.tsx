import { HTTPException } from "hono/http-exception";
import { today } from "../../lib/date.ts";
import { type FieldErrors, type FormValues, parseForm } from "../../lib/validation.ts";
import type { Master } from "../../repositories/masters.ts";
import * as transactions from "../../repositories/transactions.ts";
import type { TransactionRow } from "../../repositories/transactions.ts";
import { transactionFormSchema, transferFormSchema } from "../../schemas/transaction.ts";
import type { AppContext } from "../../types.ts";
import { FieldError, FormAlert, type FormState, Input, Select } from "../components/form.tsx";
import { Layout } from "../layout.tsx";
import { findOwnedTransaction, listUrl, loadMasters } from "./transactions.tsx";

type Props = FormState & {
  action: string;
  accounts: Master[];
  categories: Master[];
  editing: boolean;
};

function TransactionForm({
  action,
  accounts,
  categories,
  values = {},
  errors = {},
  editing,
}: Props) {
  const kind = values.kind ?? "expense";
  const title = editing ? "収入・支出を編集" : "収入・支出を記録";
  return (
    <Layout title={title} path="/transactions">
      <h1>{title}</h1>
      <section class="card">
        {accounts.length === 0 || categories.length === 0 ? (
          <p>
            先に<a href="/accounts">口座</a>と<a href="/categories">カテゴリ</a>を登録してください。
          </p>
        ) : (
          <>
            <FormAlert errors={errors} />
            <form method="post" action={action} class="stacked">
              <fieldset>
                <label class="inline">
                  <input type="radio" name="kind" value="expense" checked={kind === "expense"} />
                  支出
                </label>
                <label class="inline">
                  <input type="radio" name="kind" value="income" checked={kind === "income"} />
                  収入
                </label>
              </fieldset>
              <FieldError message={errors.kind} />
              <Input
                label="日付"
                name="date"
                type="date"
                value={values.date}
                error={errors.date}
                required
              />
              <Input
                label="金額 (円)"
                name="amount"
                value={values.amount}
                error={errors.amount}
                inputmode="numeric"
                required
              />
              <Select
                label="口座"
                name="account_id"
                options={accounts}
                value={values.account_id}
                error={errors.account_id}
                placeholder="選択してください"
                required
              />
              <Select
                label="カテゴリ"
                name="category_id"
                options={categories}
                value={values.category_id}
                error={errors.category_id}
                placeholder="選択してください"
                required
              />
              <Input
                label="メモ"
                name="memo"
                value={values.memo}
                error={errors.memo}
                maxlength={200}
              />
              <div class="actions">
                <button type="submit" class="primary">
                  保存
                </button>
                <a href="/transactions">キャンセル</a>
              </div>
            </form>
          </>
        )}
      </section>
    </Layout>
  );
}

type TransferProps = FormState & { action: string; accounts: Master[]; editing: boolean };

function TransferForm({ action, accounts, values = {}, errors = {}, editing }: TransferProps) {
  const title = editing ? "振替を編集" : "振替を記録";
  return (
    <Layout title={title} path="/transactions">
      <h1>{title}</h1>
      <section class="card">
        <p class="muted small">
          口座間の資金移動
          (引き出し・カードの引き落とし・投資口座への入金など)。収支には含まれません。
        </p>
        {accounts.filter((a) => !a.disabled_at).length < 2 && !editing ? (
          <p>
            振替には<a href="/accounts">口座</a>が2つ以上必要です。
          </p>
        ) : (
          <>
            <FormAlert errors={errors} />
            <form method="post" action={action} class="stacked">
              <Input
                label="日付"
                name="date"
                type="date"
                value={values.date}
                error={errors.date}
                required
              />
              <Input
                label="金額 (円)"
                name="amount"
                value={values.amount}
                error={errors.amount}
                inputmode="numeric"
                required
              />
              <Select
                label="振替元 (出金)"
                name="from_account_id"
                options={accounts}
                value={values.from_account_id}
                error={errors.from_account_id}
                placeholder="選択してください"
                required
              />
              <Select
                label="振替先 (入金)"
                name="to_account_id"
                options={accounts}
                value={values.to_account_id}
                error={errors.to_account_id}
                placeholder="選択してください"
                required
              />
              <Input
                label="メモ"
                name="memo"
                value={values.memo}
                error={errors.memo}
                maxlength={200}
              />
              <div class="actions">
                <button type="submit" class="primary">
                  保存
                </button>
                <a href="/transactions">キャンセル</a>
              </div>
            </form>
          </>
        )}
      </section>
    </Layout>
  );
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

type PageProps = { c: AppContext; form?: FormState };

/** 収入・支出の記録 */
export async function NewTransactionPage({ c, form }: PageProps) {
  const { accounts, categories } = await loadMasters(c);
  return (
    <TransactionForm
      action="/transactions"
      accounts={accounts}
      categories={categories}
      values={form?.values ?? { date: today() }}
      errors={form?.errors}
      editing={false}
    />
  );
}

/** 振替の記録 */
export async function NewTransferPage({ c, form }: PageProps) {
  const { accounts } = await loadMasters(c);
  return (
    <TransferForm
      action="/transfers"
      accounts={accounts}
      values={form?.values ?? { date: today() }}
      errors={form?.errors}
      editing={false}
    />
  );
}

/** 収入・支出または振替の編集 */
export async function EditTransactionPage({ c, form }: PageProps) {
  const row = await findOwnedTransaction(c);
  if (!row) throw new HTTPException(404, { message: "404 Not Found" });
  const { accounts, categories } = await loadMasters(c);
  const action = `/transactions/${row.id}`;
  if (row.transfer_id) {
    return (
      <TransferForm
        action={action}
        accounts={accounts}
        values={form?.values ?? transferValues(row)}
        errors={form?.errors}
        editing
      />
    );
  }
  return (
    <TransactionForm
      action={action}
      accounts={accounts}
      categories={categories}
      values={form?.values ?? transactionValues(row)}
      errors={form?.errors}
      editing
    />
  );
}

/** 収入・支出の記録 (POST /transactions) */
export async function createTransaction(c: AppContext) {
  const form = await parseForm(c.req.raw, transactionFormSchema);
  if (!form.success) {
    return c.html(<NewTransactionPage c={c} form={form} />, 422);
  }
  const { accounts, categories } = await loadMasters(c);
  const errors: FieldErrors = {};
  checkSelection(errors, "account_id", accounts, form.data.account_id);
  checkSelection(errors, "category_id", categories, form.data.category_id);
  if (Object.keys(errors).length > 0) {
    return c.html(<NewTransactionPage c={c} form={{ values: form.values, errors }} />, 422);
  }
  await transactions.createTransaction(c.env.DB, c.var.user.id, form.data);
  return c.redirect(listUrl(form.data.date), 303);
}

/** 振替の記録 (POST /transfers) */
export async function createTransfer(c: AppContext) {
  const form = await parseForm(c.req.raw, transferFormSchema);
  if (!form.success) {
    return c.html(<NewTransferPage c={c} form={form} />, 422);
  }
  const { accounts } = await loadMasters(c);
  const errors: FieldErrors = {};
  checkSelection(errors, "from_account_id", accounts, form.data.from_account_id);
  checkSelection(errors, "to_account_id", accounts, form.data.to_account_id);
  if (Object.keys(errors).length > 0) {
    return c.html(<NewTransferPage c={c} form={{ values: form.values, errors }} />, 422);
  }
  await transactions.createTransfer(c.env.DB, c.var.user.id, form.data);
  return c.redirect(listUrl(form.data.date), 303);
}

/** 収入・支出または振替の更新 (POST /transactions/:id) */
export async function updateTransaction(c: AppContext) {
  const userId = c.var.user.id;
  const row = await findOwnedTransaction(c);
  if (!row) return c.notFound();
  const { accounts, categories } = await loadMasters(c);
  const errors: FieldErrors = {};

  if (row.transfer_id) {
    const form = await parseForm(c.req.raw, transferFormSchema);
    if (!form.success) {
      return c.html(<EditTransactionPage c={c} form={form} />, 422);
    }
    const current = transferValues(row);
    const currentIds = [Number(current.from_account_id), Number(current.to_account_id)];
    for (const field of ["from_account_id", "to_account_id"] as const) {
      const id = form.data[field];
      checkSelection(errors, field, accounts, id, currentIds.includes(id) ? id : null);
    }
    if (Object.keys(errors).length > 0) {
      return c.html(<EditTransactionPage c={c} form={{ values: form.values, errors }} />, 422);
    }
    await transactions.updateTransfer(c.env.DB, userId, row.transfer_id, form.data);
    return c.redirect(listUrl(form.data.date), 303);
  }

  const form = await parseForm(c.req.raw, transactionFormSchema);
  if (!form.success) {
    return c.html(<EditTransactionPage c={c} form={form} />, 422);
  }
  checkSelection(errors, "account_id", accounts, form.data.account_id, row.account_id);
  checkSelection(errors, "category_id", categories, form.data.category_id, row.category_id);
  if (Object.keys(errors).length > 0) {
    return c.html(<EditTransactionPage c={c} form={{ values: form.values, errors }} />, 422);
  }
  await transactions.updateTransaction(c.env.DB, userId, row.id, form.data);
  return c.redirect(listUrl(form.data.date), 303);
}
