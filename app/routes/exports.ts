import { Hono } from "hono";
import { csvResponse, toCsv } from "../lib/csv.ts";
import { today } from "../lib/date.ts";
import { listAllTransactions } from "../repositories/transactions.ts";
import { assetTrend } from "../services/asset-trend.ts";
import type { AppEnv } from "../types.ts";

export const exportRoutes = new Hono<AppEnv>();

/** 資産推移: 全期間の月末 (当月は今日) 時点の口座別残高と合計 */
exportRoutes.get("/assets.csv", async (c) => {
  const trend = await assetTrend(c.env.DB, c.var.user.id);
  const header = ["月", "基準日", ...trend.accounts.map((a) => a.name), "合計"];
  const rows = trend.points.map((p) => [p.month, p.date, ...p.balances, p.total]);
  return csvResponse(`assets-${today()}.csv`, toCsv(header, rows));
});

/** 収支: 全取引 (振替を含む) */
exportRoutes.get("/transactions.csv", async (c) => {
  const rows = await listAllTransactions(c.env.DB, c.var.user.id);
  const header = [
    "ID",
    "日付",
    "種別",
    "口座",
    "カテゴリ",
    "振替相手の口座",
    "振替ID",
    "金額",
    "メモ",
  ];
  const body = rows.map((r) => [
    r.id,
    r.date,
    r.transfer_id ? "振替" : r.amount > 0 ? "収入" : "支出",
    r.account_name,
    r.category_name,
    r.counter_account_name,
    r.transfer_id,
    r.amount,
    r.memo,
  ]);
  return csvResponse(`transactions-${today()}.csv`, toCsv(header, body));
});
