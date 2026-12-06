import { monthEnd, monthRange, today as todayJst, toMonth } from "../lib/date.ts";
import { parseOrUndefined } from "../lib/validation.ts";
import { categoryMonthly, monthlyFlows } from "../repositories/reports.ts";
import { listTransactions } from "../repositories/transactions.ts";
import { yearSchema } from "../schemas/common.ts";
import { assetTrend } from "../services/asset-trend.ts";
import type { AppContext } from "../types.ts";
import { DashboardPage } from "../views/pages/dashboard.tsx";

/** GET / (?year= で年ごとの収支・カテゴリ別集計の年を選ぶ) */
export async function showDashboard(c: AppContext) {
  const db = c.env.DB;
  const userId = c.var.user.id;
  const today = todayJst();
  const month = toMonth(today);
  const year = parseOrUndefined(yearSchema, c.req.query("year")) ?? Number(today.slice(0, 4));
  const from = `${year}-01-01`;
  const to = `${year}-12-31`;
  const [trend, thisMonth, flows, categories, recent] = await Promise.all([
    assetTrend(db, userId, today),
    monthlyFlows(db, userId, `${month}-01`, monthEnd(month)),
    monthlyFlows(db, userId, from, to),
    categoryMonthly(db, userId, from, to),
    listTransactions(db, userId, { from: "0000-01-01", to: "9999-12-31", limit: 10 }),
  ]);
  return c.html(
    <DashboardPage
      today={today}
      trend={trend}
      thisMonth={thisMonth[0] ?? { month, income: 0, expense: 0 }}
      year={year}
      months={monthRange(`${year}-01`, `${year}-12`)}
      flows={flows}
      categories={categories}
      recent={recent}
    />,
  );
}
