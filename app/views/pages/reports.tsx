import { monthRange, today } from "../../lib/date.ts";
import { parseOrUndefined } from "../../lib/validation.ts";
import { categoryMonthly, monthlyFlows } from "../../repositories/reports.ts";
import { yearSchema } from "../../schemas/common.ts";
import { assetTrend } from "../../services/asset-trend.ts";
import type { AppContext } from "../../types.ts";
import { Amount } from "../components/amount.tsx";
import { AssetTrendSection, FlowSection } from "../components/trend.tsx";
import { Layout } from "../layout.tsx";

export async function ReportsPage({ c }: { c: AppContext }) {
  const userId = c.var.user.id;
  const year = parseOrUndefined(yearSchema, c.req.query("year")) ?? Number(today().slice(0, 4));
  const from = `${year}-01-01`;
  const to = `${year}-12-31`;
  const months = monthRange(`${year}-01`, `${year}-12`);
  const [flows, categories, trend] = await Promise.all([
    monthlyFlows(c.env.DB, userId, from, to),
    categoryMonthly(c.env.DB, userId, from, to),
    assetTrend(c.env.DB, userId),
  ]);

  // カテゴリ × 月の表
  const byCategory = new Map<number, { name: string; amounts: Map<string, number> }>();
  for (const cat of categories) {
    const entry = byCategory.get(cat.category_id) ?? {
      name: cat.category_name,
      amounts: new Map(),
    };
    entry.amounts.set(cat.month, cat.amount);
    byCategory.set(cat.category_id, entry);
  }
  const rows = [...byCategory.values()].map((r) => ({
    ...r,
    total: [...r.amounts.values()].reduce((s, v) => s + v, 0),
  }));
  const income = rows.filter((r) => r.total > 0).toSorted((a, b) => b.total - a.total);
  const expense = rows.filter((r) => r.total <= 0).toSorted((a, b) => a.total - b.total);
  const yearIncome = flows.reduce((s, f) => s + f.income, 0);
  const yearExpense = flows.reduce((s, f) => s + f.expense, 0);
  const flowMap = new Map(flows.map((f) => [f.month, f]));
  const filled = months.map((m) => flowMap.get(m) ?? { month: m, income: 0, expense: 0 });

  const CategoryRows = ({ list }: { list: typeof rows }) => (
    <>
      {list.map((r) => (
        <tr>
          <td>{r.name}</td>
          {months.map((m) => (
            <td class="num">{r.amounts.has(m) ? <Amount value={r.amounts.get(m)!} /> : ""}</td>
          ))}
          <td class="num">
            <Amount value={r.total} sign />
          </td>
        </tr>
      ))}
    </>
  );

  return (
    <Layout title="レポート" path="/reports">
      <div class="spread">
        <h1>レポート</h1>
        <div class="actions">
          <a class="button" href="/export/assets.csv">
            資産推移 CSV
          </a>
          <a class="button" href="/export/transactions.csv">
            収支 CSV
          </a>
        </div>
      </div>

      <section class="card">
        <div class="spread">
          <div class="pager">
            <a href={`/reports?year=${year - 1}`}>← {year - 1}年</a>
            <strong>{year}年</strong>
            <a href={`/reports?year=${year + 1}`}>{year + 1}年 →</a>
          </div>
        </div>
        <div class="stats">
          <div class="stat">
            <div class="label">年間の収入</div>
            <div class="value">
              <Amount value={yearIncome} />
            </div>
          </div>
          <div class="stat">
            <div class="label">年間の支出</div>
            <div class="value">
              <Amount value={-yearExpense} />
            </div>
          </div>
          <div class="stat">
            <div class="label">年間の収支</div>
            <div class="value">
              <Amount value={yearIncome + yearExpense} sign />
            </div>
          </div>
        </div>
      </section>

      <section class="card">
        <h2>月ごとの収支</h2>
        <FlowSection flows={filled} />
      </section>

      <section class="card">
        <h2>カテゴリ別</h2>
        {rows.length === 0 ? (
          <p class="muted">この年の収入・支出はありません。</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>カテゴリ</th>
                {months.map((m) => (
                  <th class="num">{Number(m.slice(5))}月</th>
                ))}
                <th class="num">合計</th>
              </tr>
            </thead>
            <tbody>
              <CategoryRows list={income} />
              <CategoryRows list={expense} />
            </tbody>
          </table>
        )}
      </section>

      <section class="card">
        <h2>純資産の推移 (全期間)</h2>
        <AssetTrendSection trend={trend} />
      </section>
    </Layout>
  );
}
