import { Hono } from "hono";
import { monthRange, today } from "../lib/date.ts";
import { parseOrUndefined } from "../lib/validation.ts";
import { categoryMonthly, monthlyFlows } from "../repositories/reports.ts";
import { yearSchema } from "../schemas/common.ts";
import { assetTrend } from "../services/asset-trend.ts";
import type { AppEnv } from "../types.ts";
import { ReportsPage } from "../views/pages/reports.tsx";

export const reportRoutes = new Hono<AppEnv>();

reportRoutes.get("/", async (c) => {
  const userId = c.var.user.id;
  const year = parseOrUndefined(yearSchema, c.req.query("year")) ?? Number(today().slice(0, 4));
  const from = `${year}-01-01`;
  const to = `${year}-12-31`;
  const [flows, categories, trend] = await Promise.all([
    monthlyFlows(c.env.DB, userId, from, to),
    categoryMonthly(c.env.DB, userId, from, to),
    assetTrend(c.env.DB, userId),
  ]);
  return c.html(
    <ReportsPage
      year={year}
      months={monthRange(`${year}-01`, `${year}-12`)}
      flows={flows}
      categories={categories}
      trend={trend}
    />,
  );
});
