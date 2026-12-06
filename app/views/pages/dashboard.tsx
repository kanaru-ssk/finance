import type { CategoryMonthly, MonthlyFlow } from "../../repositories/reports.ts";
import type { TransactionRow } from "../../repositories/transactions.ts";
import type { AssetTrend } from "../../services/asset-trend.ts";
import { Button } from "../components/button.tsx";
import { Amount } from "../components/amount.tsx";
import { AssetTrendSection, FlowSection } from "../components/trend.tsx";
import { Layout } from "../layout.tsx";
import { TransactionTable } from "./transactions.tsx";
import ui from "../components/ui.module.css";
import styles from "./dashboard.module.css";

type Props = {
  today: string;
  trend: AssetTrend;
  thisMonth: MonthlyFlow;
  year: number;
  /** year の 1〜12 月 */
  months: string[];
  /** year の月ごとの収支 (取引のない月は含まない) */
  flows: MonthlyFlow[];
  categories: CategoryMonthly[];
  recent: TransactionRow[];
};

export function DashboardPage({
  today,
  trend,
  thisMonth,
  year,
  months,
  flows,
  categories,
  recent,
}: Props) {
  const latest = trend.points.at(-1);
  const previous = trend.points.at(-2);
  const netWorth = latest?.total ?? 0;
  const change = previous ? netWorth - previous.total : undefined;

  return (
    <Layout title="ダッシュボード" path="/">
      <div class={ui.spread}>
        <h1>ダッシュボード</h1>
        <div class={ui.actions}>
          <Button variant="primary" href="/transactions/new">
            取引を記録
          </Button>
          <Button href="/balances">残高を記録</Button>
        </div>
      </div>

      <div class={ui.grid}>
        <section class={ui.card}>
          <div class={`${ui.muted} ${ui.small}`}>純資産 ({today})</div>
          <div class={styles.hero}>
            <Amount value={netWorth} />
          </div>
          {change !== undefined && (
            <div class={ui.small}>
              前月末比 <Amount value={change} sign />
            </div>
          )}
          {latest && trend.accounts.length > 0 && (
            <table class={styles.accounts}>
              <tbody>
                {trend.accounts.map((a, i) => (
                  <tr class={a.disabled_at ? ui.disabled : undefined}>
                    <td>
                      {a.name}
                      {a.disabled_at && <span class={ui.badge}>無効</span>}
                    </td>
                    <td class={ui.num}>
                      <Amount value={latest.balances[i]!} sign />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
        <section class={ui.card}>
          <div class={`${ui.muted} ${ui.small}`}>今月の収支</div>
          <FlowStats income={thisMonth.income} expense={thisMonth.expense} />
        </section>
      </div>

      <div class={ui.stack} style="margin-top: 16px">
        <section class={ui.card}>
          <div class={ui.spread}>
            <h2>純資産の推移 (全期間)</h2>
            <a href="/export/assets.csv">CSV ダウンロード</a>
          </div>
          <AssetTrendSection trend={trend} />
        </section>
        <YearSection year={year} months={months} flows={flows} categories={categories} />
        <section class={ui.card}>
          <div class={ui.spread}>
            <h2>最近の取引</h2>
            <a href="/transactions">すべて見る</a>
          </div>
          {recent.length === 0 ? (
            <p class={ui.muted}>取引はまだありません。</p>
          ) : (
            <TransactionTable rows={recent} actions={false} />
          )}
        </section>
      </div>
    </Layout>
  );
}

function FlowStats({ income, expense }: { income: number; expense: number }) {
  return (
    <div class={ui.stats}>
      <div>
        <div class={ui.statLabel}>収入</div>
        <div class={ui.statValue}>
          <Amount value={income} />
        </div>
      </div>
      <div>
        <div class={ui.statLabel}>支出</div>
        <div class={ui.statValue}>
          <Amount value={-expense} />
        </div>
      </div>
      <div>
        <div class={ui.statLabel}>収支</div>
        <div class={ui.statValue}>
          <Amount value={income + expense} sign />
        </div>
      </div>
    </div>
  );
}

/** 年ごとの収支と、カテゴリ × 月の集計 */
function YearSection({
  year,
  months,
  flows,
  categories,
}: Pick<Props, "year" | "months" | "flows" | "categories">) {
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
  const flowMap = new Map(flows.map((f) => [f.month, f]));
  const filled = months.map((m) => flowMap.get(m) ?? { month: m, income: 0, expense: 0 });

  return (
    <section class={ui.card} id="year">
      <div class={ui.spread}>
        <h2>{year}年の収支</h2>
        <div class={ui.actions}>
          <div class={ui.pager}>
            <a href={`/?year=${year - 1}#year`}>← {year - 1}年</a>
            <a href={`/?year=${year + 1}#year`}>{year + 1}年 →</a>
          </div>
          <a href="/export/transactions.csv">CSV ダウンロード</a>
        </div>
      </div>
      <FlowStats
        income={flows.reduce((s, f) => s + f.income, 0)}
        expense={flows.reduce((s, f) => s + f.expense, 0)}
      />
      <FlowSection flows={filled} />

      <h3>カテゴリ別</h3>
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
            {[...income, ...expense].map((r) => (
              <tr>
                <td>{r.name}</td>
                {months.map((m) => (
                  <td class={ui.num}>
                    {r.amounts.has(m) ? <Amount value={r.amounts.get(m)!} /> : ""}
                  </td>
                ))}
                <td class={ui.num}>
                  <Amount value={r.total} sign />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
