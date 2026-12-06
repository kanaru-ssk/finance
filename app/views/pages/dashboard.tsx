import type { MonthlyFlow } from "../../repositories/reports.ts";
import type { TransactionRow } from "../../repositories/transactions.ts";
import type { AssetTrend } from "../../services/asset-trend.ts";
import { Amount } from "../components/amount.tsx";
import { AssetTrendSection, FlowSection } from "../components/trend.tsx";
import { Layout } from "../layout.tsx";
import { TransactionTable } from "./transactions.tsx";
import ui from "../components/ui.module.css";
import styles from "./dashboard.module.css";

type Props = {
  today: string;
  trend: AssetTrend;
  flows: MonthlyFlow[];
  thisMonth: MonthlyFlow;
  recent: TransactionRow[];
};

export function DashboardPage({ today, trend, flows, thisMonth, recent }: Props) {
  const latest = trend.points.at(-1);
  const previous = trend.points.at(-2);
  const netWorth = latest?.total ?? 0;
  const change = previous ? netWorth - previous.total : undefined;

  return (
    <Layout title="ダッシュボード" path="/">
      <div class={ui.spread}>
        <h1>ダッシュボード</h1>
        <div class={ui.actions}>
          <a class={`${ui.button} ${ui.primary}`} href="/transactions/new">
            収入・支出を記録
          </a>
          <a class={ui.button} href="/transfers/new">
            振替を記録
          </a>
          <a class={ui.button} href="/balances">
            残高を記録
          </a>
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
        </section>
        <section class={ui.card}>
          <div class={`${ui.muted} ${ui.small}`}>今月の収支</div>
          <div class={ui.stats}>
            <div>
              <div class={ui.statLabel}>収入</div>
              <div class={ui.statValue}>
                <Amount value={thisMonth.income} />
              </div>
            </div>
            <div>
              <div class={ui.statLabel}>支出</div>
              <div class={ui.statValue}>
                <Amount value={-thisMonth.expense} />
              </div>
            </div>
            <div>
              <div class={ui.statLabel}>収支</div>
              <div class={ui.statValue}>
                <Amount value={thisMonth.income + thisMonth.expense} sign />
              </div>
            </div>
          </div>
        </section>
      </div>

      <div class={ui.stack} style="margin-top: 16px">
        <section class={ui.card}>
          <div class={ui.spread}>
            <h2>純資産の推移 (月末)</h2>
            <a href="/export/assets.csv">CSV ダウンロード</a>
          </div>
          <AssetTrendSection trend={trend} />
        </section>
        <section class={ui.card}>
          <div class={ui.spread}>
            <h2>収支 (直近12か月)</h2>
            <a href="/export/transactions.csv">CSV ダウンロード</a>
          </div>
          <FlowSection flows={flows} />
        </section>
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
