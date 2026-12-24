import { z } from "zod";
import { defineHandler } from "../../factory.ts";
import { monthEnd, monthRange, today as todayJst, toMonth } from "../../../lib/date.ts";
import { categoryMonthly, monthlyFlows } from "../../../models/report/repository.ts";
import { listTransactions } from "../../../models/transaction/repository.ts";
import { optionalQuery, yearSchema } from "../../../lib/schemas.ts";
import { assetTrend } from "../../../models/asset-trend/asset-trend.ts";
import { DashboardPage } from "../../views/pages/dashboard.tsx";

/** GET / (?year= で年ごとの収支・カテゴリ別集計の年を選ぶ) */
export const dashboardHandler = defineHandler({
  query: z.object({ year: optionalQuery(yearSchema) }),
})(async (c, { query }) => {
  const db = c.env.DB;
  const userId = c.var.user.id;
  const today = todayJst();
  const month = toMonth(today);
  const year = query.year ?? Number(today.slice(0, 4));
  const from = `${year}-01-01`;
  const to = `${year}-12-31`;
  const [trend, thisMonth, flows, categories, recent] = await Promise.all([
    assetTrend(db, userId, today),
    monthlyFlows(db, userId, `${month}-01`, monthEnd(month)),
    monthlyFlows(db, userId, from, to),
    categoryMonthly(db, userId, from, to),
    listTransactions(db, userId, { from: "0000-01-01", to: "9999-12-31", limit: 10 }),
  ]);
  return (
    <DashboardPage
      today={today}
      trend={trend}
      thisMonth={thisMonth[0] ?? { month, income: 0, expense: 0 }}
      year={year}
      months={monthRange(`${year}-01`, `${year}-12`)}
      flows={flows}
      categories={categories}
      recent={recent}
    />
  );
});
