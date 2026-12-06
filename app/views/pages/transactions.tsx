import { addMonths, monthEnd, today, toMonth } from "../../lib/date.ts";
import { parseOrUndefined } from "../../lib/validation.ts";
import { listMasters } from "../../repositories/masters.ts";
import {
  type TransactionRow,
  deleteTransaction as deleteTransactionRow,
  findTransaction,
  listTransactions,
} from "../../repositories/transactions.ts";
import { idSchema, monthSchema } from "../../schemas/common.ts";
import type { AppContext } from "../../types.ts";
import { Amount } from "../components/amount.tsx";
import { DeleteButton, Select } from "../components/form.tsx";
import { Layout } from "../layout.tsx";

export async function loadMasters(c: AppContext) {
  const [accounts, categories] = await Promise.all([
    listMasters(c.env.DB, "accounts", c.var.user.id),
    listMasters(c.env.DB, "categories", c.var.user.id),
  ]);
  return { accounts, categories };
}

/** パスの :id の取引が自分のものなら返す */
export async function findOwnedTransaction(c: AppContext) {
  const id = parseOrUndefined(idSchema, c.req.param("id"));
  return id === undefined ? null : findTransaction(c.env.DB, c.var.user.id, id);
}

/** その日付の月の取引一覧 */
export function listUrl(date: string): string {
  return `/transactions?month=${toMonth(date)}`;
}

function query(params: Record<string, string | number | undefined>): string {
  const q = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined) q.set(k, String(v));
  }
  return `?${q.toString()}`;
}

export async function TransactionsPage({ c }: { c: AppContext }) {
  const month = parseOrUndefined(monthSchema, c.req.query("month")) ?? toMonth(today());
  const accountId = parseOrUndefined(idSchema, c.req.query("account_id"));
  const categoryId = parseOrUndefined(idSchema, c.req.query("category_id"));
  const [{ accounts, categories }, rows] = await Promise.all([
    loadMasters(c),
    listTransactions(c.env.DB, c.var.user.id, {
      from: `${month}-01`,
      to: monthEnd(month),
      accountId,
      categoryId,
    }),
  ]);
  const flows = rows.filter((r) => r.category_id !== null);
  const income = flows.filter((r) => r.amount > 0).reduce((s, r) => s + r.amount, 0);
  const expense = flows.filter((r) => r.amount < 0).reduce((s, r) => s + r.amount, 0);
  const filters = { account_id: accountId, category_id: categoryId };

  return (
    <Layout title="取引" path="/transactions">
      <div class="spread">
        <h1>取引</h1>
        <div class="actions">
          <a class="button primary" href="/transactions/new">
            収入・支出を記録
          </a>
          <a class="button" href="/transfers/new">
            振替を記録
          </a>
          <a class="button" href="/export/transactions.csv">
            CSV ダウンロード
          </a>
        </div>
      </div>

      <section class="card">
        <div class="spread">
          <div class="pager">
            <a href={`/transactions${query({ month: addMonths(month, -1), ...filters })}`}>
              ← 前月
            </a>
            <strong>{month.replace("-", "年")}月</strong>
            <a href={`/transactions${query({ month: addMonths(month, 1), ...filters })}`}>翌月 →</a>
          </div>
          <form method="get" action="/transactions" class="row">
            <input type="hidden" name="month" value={month} />
            <Select
              label="口座"
              name="account_id"
              options={accounts}
              value={accountId}
              placeholder="すべて"
            />
            <Select
              label="カテゴリ"
              name="category_id"
              options={categories}
              value={categoryId}
              placeholder="すべて"
            />
            <button type="submit">絞り込み</button>
          </form>
        </div>
        <div class="stats">
          <div class="stat">
            <div class="label">収入</div>
            <div class="value">
              <Amount value={income} />
            </div>
          </div>
          <div class="stat">
            <div class="label">支出</div>
            <div class="value">
              <Amount value={-expense} />
            </div>
          </div>
          <div class="stat">
            <div class="label">収支</div>
            <div class="value">
              <Amount value={income + expense} sign />
            </div>
          </div>
        </div>
        <p class="muted small">収入・支出には振替を含みません。</p>
      </section>

      <section class="card">
        {rows.length === 0 ? (
          <p class="muted">この月の取引はありません。</p>
        ) : (
          <TransactionTable rows={rows} />
        )}
      </section>
    </Layout>
  );
}

export function TransactionTable({
  rows,
  actions = true,
}: {
  rows: TransactionRow[];
  actions?: boolean;
}) {
  return (
    <table>
      <thead>
        <tr>
          <th>日付</th>
          <th>口座</th>
          <th>カテゴリ / 振替</th>
          <th class="num">金額</th>
          <th>メモ</th>
          {actions && <th>操作</th>}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr>
            <td>{r.date}</td>
            <td>{r.account_name}</td>
            <td>
              {r.transfer_id
                ? `振替 ${r.amount < 0 ? "→" : "←"} ${r.counter_account_name ?? ""}`
                : r.category_name}
            </td>
            <td class="num">
              <Amount value={r.amount} sign />
            </td>
            <td class="wrap">{r.memo}</td>
            {actions && (
              <td>
                <div class="actions">
                  <a href={`/transactions/${r.id}/edit`}>編集</a>
                  <DeleteButton action={`/transactions/${r.id}/delete`}>
                    {r.transfer_id ? "振替の両方の行を削除しますか？" : undefined}
                  </DeleteButton>
                </div>
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** 取引の削除 (POST /transactions/:id/delete)。振替は両側を削除する */
export async function deleteTransaction(c: AppContext) {
  const row = await findOwnedTransaction(c);
  if (!row) return c.notFound();
  await deleteTransactionRow(c.env.DB, c.var.user.id, row);
  return c.redirect(listUrl(row.date), 303);
}
