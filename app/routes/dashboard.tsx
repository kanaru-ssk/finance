import { Hono } from "hono";
import { addMonths, monthEnd, monthRange, today as todayJst, toMonth } from "../lib/date.ts";
import { monthlyFlows } from "../repositories/reports.ts";
import { listTransactions } from "../repositories/transactions.ts";
import { assetTrend } from "../services/asset-trend.ts";
import type { AppEnv } from "../types.ts";
import { DashboardPage } from "../views/pages/dashboard.tsx";

export const dashboardRoutes = new Hono<AppEnv>();

dashboardRoutes.get("/", async (c) => {
  const userId = c.var.user.id;
  const today = todayJst();
  const month = toMonth(today);
  const from = addMonths(month, -11);
  const [trend, flows, recent] = await Promise.all([
    assetTrend(c.env.DB, userId, today),
    monthlyFlows(c.env.DB, userId, `${from}-01`, monthEnd(month)),
    listTransactions(c.env.DB, userId, { from: "0000-01-01", to: "9999-12-31", limit: 10 }),
  ]);
  const byMonth = new Map(flows.map((f) => [f.month, f]));
  const filled = monthRange(from, month).map(
    (m) => byMonth.get(m) ?? { month: m, income: 0, expense: 0 },
  );
  return c.html(
    <DashboardPage
      today={today}
      trend={trend}
      flows={filled}
      thisMonth={filled.at(-1)!}
      recent={recent}
    />,
  );
});
