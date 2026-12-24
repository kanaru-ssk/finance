import { defineHandler } from "../../factory.ts";
import { csvResponse, toCsv } from "../../../lib/csv.ts";
import { today } from "../../../lib/date.ts";
import { assetTrend } from "../../../models/asset-trend/asset-trend.ts";

/** 資産推移: 全期間の月末 (当月は今日) 時点の口座別残高と合計 */
export const exportAssetsHandler = defineHandler(async (c) => {
  const trend = await assetTrend(c.env.DB, c.var.user.id);
  const header = ["月", "基準日", ...trend.accounts.map((a) => a.name), "合計"];
  const rows = trend.points.map((p) => [p.month, p.date, ...p.balances, p.total]);
  return csvResponse(`assets-${today()}.csv`, toCsv(header, rows));
});
