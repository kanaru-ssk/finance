import { addMonths, monthEnd, monthRange, today as todayJst, toMonth } from "../../lib/date.ts";
import { monthlyFlows } from "../../repositories/reports.ts";
import { listTransactions } from "../../repositories/transactions.ts";
import { assetTrend } from "../../services/asset-trend.ts";
import type { AppContext } from "../../types.ts";
import { Amount } from "../components/amount.tsx";
import { AssetTrendSection, FlowSection } from "../components/trend.tsx";
import { Layout } from "../layout.tsx";
import { TransactionTable } from "./transactions.tsx";

export async function DashboardPage({ c }: { c: AppContext }) {
  const userId = c.var.user.id;
  const today = todayJst();
  const month = toMonth(today);
  const from = addMonths(month, -11);
  const [trend, monthly, recent] = await Promise.all([
    assetTrend(c.env.DB, userId, today),
    monthlyFlows(c.env.DB, userId, `${from}-01`, monthEnd(month)),
    listTransactions(c.env.DB, userId, { from: "0000-01-01", to: "9999-12-31", limit: 10 }),
  ]);
  const byMonth = new Map(monthly.map((f) => [f.month, f]));
  const flows = monthRange(from, month).map(
    (m) => byMonth.get(m) ?? { month: m, income: 0, expense: 0 },
  );
  const thisMonth = flows.at(-1)!;

  const latest = trend.points.at(-1);
  const previous = trend.points.at(-2);
  const netWorth = latest?.total ?? 0;
  const change = previous ? netWorth - previous.total : undefined;

  return (
    <Layout title="ダッシュボード" path="/">
      <div class="spread">
        <h1>ダッシュボード</h1>
        <div class="actions">
          <a class="button primary" href="/transactions/new">
            収入・支出を記録
          </a>
          <a class="button" href="/transfers/new">
            振替を記録
          </a>
          <a class="button" href="/balances">
            残高を記録
          </a>
        </div>
      </div>

      <div class="grid">
        <section class="card">
          <div class="muted small">純資産 ({today})</div>
          <div class="hero">
            <Amount value={netWorth} />
          </div>
          {change !== undefined && (
            <div class="small">
              前月末比 <Amount value={change} sign />
            </div>
          )}
        </section>
        <section class="card">
          <div class="muted small">今月の収支</div>
          <div class="stats">
            <div class="stat">
              <div class="label">収入</div>
              <div class="value">
                <Amount value={thisMonth.income} />
              </div>
            </div>
            <div class="stat">
              <div class="label">支出</div>
              <div class="value">
                <Amount value={-thisMonth.expense} />
              </div>
            </div>
            <div class="stat">
              <div class="label">収支</div>
              <div class="value">
                <Amount value={thisMonth.income + thisMonth.expense} sign />
              </div>
            </div>
          </div>
        </section>
      </div>

      <div class="stack" style="margin-top: 16px">
        <section class="card">
          <div class="spread">
            <h2>純資産の推移 (月末)</h2>
            <a href="/export/assets.csv">CSV ダウンロード</a>
          </div>
          <AssetTrendSection trend={trend} />
        </section>
        <section class="card">
          <div class="spread">
            <h2>収支 (直近12か月)</h2>
            <a href="/export/transactions.csv">CSV ダウンロード</a>
          </div>
          <FlowSection flows={flows} />
        </section>
        <section class="card">
          <div class="spread">
            <h2>最近の取引</h2>
            <a href="/transactions">すべて見る</a>
          </div>
          {recent.length === 0 ? (
            <p class="muted">取引はまだありません。</p>
          ) : (
            <TransactionTable rows={recent} actions={false} />
          )}
        </section>
      </div>
    </Layout>
  );
}
