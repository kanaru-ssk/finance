import { Hono } from "hono";
import { csrf } from "hono/csrf";
import { secureHeaders } from "hono/secure-headers";
import { deleteBalance, editBalance, recordBalance, showBalances } from "./handlers/balances.tsx";
import { showDashboard } from "./handlers/dashboard.tsx";
import { exportAssets, exportTransactions } from "./handlers/exports.ts";
import {
  createMaster,
  renameMaster,
  setMasterDisabled,
  showSettings,
} from "./handlers/settings.tsx";
import {
  createTransaction,
  deleteTransaction,
  editTransaction,
  listTransactions,
  newTransaction,
  updateTransaction,
} from "./handlers/transactions.tsx";
import { auth } from "./middleware/auth.ts";
import type { AppEnv } from "./types.ts";

const app = new Hono<AppEnv>();

app.use(
  secureHeaders({
    contentSecurityPolicy: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'none'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
    },
  }),
);
app.use(csrf());
app.use(auth);

// ダッシュボード (?year= で年ごとの収支)
app.get("/", showDashboard);

// 取引 (収入・支出・振替を同じフォームで記録する)
app.get("/transactions", listTransactions);
app.get("/transactions/new", newTransaction);
app.post("/transactions", createTransaction);
app.get("/transactions/:id/edit", editTransaction);
app.post("/transactions/:id", updateTransaction);
app.post("/transactions/:id/delete", deleteTransaction);

// 残高
app.get("/balances", showBalances);
app.get("/balances/edit", editBalance);
app.post("/balances", recordBalance);
app.post("/balances/:id/delete", deleteBalance);

// 設定 (口座・カテゴリ)
app.get("/settings", showSettings);

// 口座
app.post("/accounts", createMaster("accounts"));
app.post("/accounts/:id", renameMaster("accounts"));
app.post("/accounts/:id/disable", setMasterDisabled("accounts", true));
app.post("/accounts/:id/enable", setMasterDisabled("accounts", false));

// カテゴリ
app.post("/categories", createMaster("categories"));
app.post("/categories/:id", renameMaster("categories"));
app.post("/categories/:id/disable", setMasterDisabled("categories", true));
app.post("/categories/:id/enable", setMasterDisabled("categories", false));

// CSV エクスポート
app.get("/export/assets.csv", exportAssets);
app.get("/export/transactions.csv", exportTransactions);

export default app;
