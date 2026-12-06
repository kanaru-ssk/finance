import type { CategoryMonthly, MonthlyFlow } from "../../repositories/reports.ts";
import type { AssetTrend } from "../../services/asset-trend.ts";
import { Amount } from "../components/amount.tsx";
import { AssetTrendSection, FlowSection } from "../components/trend.tsx";
import { Layout } from "../layout.tsx";
import ui from "../components/ui.module.css";

type Props = {
  year: number;
  months: string[];
  flows: MonthlyFlow[];
  categories: CategoryMonthly[];
  trend: AssetTrend;
};

export function ReportsPage({ year, months, flows, categories, trend }: Props) {
  // カテゴリ × 月の表
  const byCategory = new Map<number, { name: string; amounts: Map<string, number> }>();
  for (const c of categories) {
    const entry = byCategory.get(c.category_id) ?? { name: c.category_name, amounts: new Map() };
    entry.amounts.set(c.month, c.amount);
    byCategory.set(c.category_id, entry);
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
            <td class={ui.num}>{r.amounts.has(m) ? <Amount value={r.amounts.get(m)!} /> : ""}</td>
          ))}
          <td class={ui.num}>
            <Amount value={r.total} sign />
          </td>
        </tr>
      ))}
    </>
  );

  return (
    <Layout title="レポート" path="/reports">
      <div class={ui.spread}>
        <h1>レポート</h1>
        <div class={ui.actions}>
          <a class={ui.button} href="/export/assets.csv">
            資産推移 CSV
          </a>
          <a class={ui.button} href="/export/transactions.csv">
            収支 CSV
          </a>
        </div>
      </div>

      <section class={ui.card}>
        <div class={ui.spread}>
          <div class={ui.pager}>
            <a href={`/reports?year=${year - 1}`}>← {year - 1}年</a>
            <strong>{year}年</strong>
            <a href={`/reports?year=${year + 1}`}>{year + 1}年 →</a>
          </div>
        </div>
        <div class={ui.stats}>
          <div>
            <div class={ui.statLabel}>年間の収入</div>
            <div class={ui.statValue}>
              <Amount value={yearIncome} />
            </div>
          </div>
          <div>
            <div class={ui.statLabel}>年間の支出</div>
            <div class={ui.statValue}>
              <Amount value={-yearExpense} />
            </div>
          </div>
          <div>
            <div class={ui.statLabel}>年間の収支</div>
            <div class={ui.statValue}>
              <Amount value={yearIncome + yearExpense} sign />
            </div>
          </div>
        </div>
      </section>

      <section class={ui.card}>
        <h2>月ごとの収支</h2>
        <FlowSection flows={filled} />
      </section>

      <section class={ui.card}>
        <h2>カテゴリ別</h2>
        {rows.length === 0 ? (
          <p class={ui.muted}>この年の収入・支出はありません。</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>カテゴリ</th>
                {months.map((m) => (
                  <th class={ui.num}>{Number(m.slice(5))}月</th>
                ))}
                <th class={ui.num}>合計</th>
              </tr>
            </thead>
            <tbody>
              <CategoryRows list={income} />
              <CategoryRows list={expense} />
            </tbody>
          </table>
        )}
      </section>

      <section class={ui.card}>
        <h2>純資産の推移 (全期間)</h2>
        <AssetTrendSection trend={trend} />
      </section>
    </Layout>
  );
}
