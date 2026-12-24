import type { MonthlyFlow } from "../../../models/report/repository.ts";
import type { AssetTrend } from "../../../models/asset-trend/asset-trend.ts";
import { Amount } from "./amount.tsx";
import { IncomeExpenseChart, LineChart } from "./charts.tsx";

/** 純資産の推移グラフと、口座別の表 */
export function AssetTrendSection({ trend }: { trend: AssetTrend }) {
  const points = trend.points.map((p) => ({ label: p.month, value: p.total }));
  return (
    <>
      <LineChart points={points} title="純資産の推移" />
      <details class="table-view">
        <summary>表で見る</summary>
        <table>
          <thead>
            <tr>
              <th>月</th>
              {trend.accounts.map((a) => (
                <th class="num">{a.name}</th>
              ))}
              <th class="num">合計</th>
            </tr>
          </thead>
          <tbody>
            {trend.points.toReversed().map((p) => (
              <tr>
                <td>{p.month}</td>
                {p.balances.map((b) => (
                  <td class="num">
                    <Amount value={b} />
                  </td>
                ))}
                <td class="num">
                  <Amount value={p.total} sign />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}

/** 月ごとの収支グラフと表 */
export function FlowSection({ flows }: { flows: MonthlyFlow[] }) {
  const points = flows.map((f) => ({ label: f.month, income: f.income, expense: f.expense }));
  return (
    <>
      <IncomeExpenseChart points={points} title="月ごとの収入と支出" />
      <details class="table-view">
        <summary>表で見る</summary>
        <table>
          <thead>
            <tr>
              <th>月</th>
              <th class="num">収入</th>
              <th class="num">支出</th>
              <th class="num">収支</th>
            </tr>
          </thead>
          <tbody>
            {flows.toReversed().map((f) => (
              <tr>
                <td>{f.month}</td>
                <td class="num">
                  <Amount value={f.income} />
                </td>
                <td class="num">
                  <Amount value={-f.expense} />
                </td>
                <td class="num">
                  <Amount value={f.income + f.expense} sign />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  );
}
