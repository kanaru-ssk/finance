import { Hono } from "hono";
import { csrf } from "hono/csrf";
import { secureHeaders } from "hono/secure-headers";
import { deleteBalance, recordBalances, showBalances } from "./handlers/balances.tsx";
import { showDashboard } from "./handlers/dashboard.tsx";
import { exportAssets, exportTransactions } from "./handlers/exports.ts";
import { createMaster, renameMaster, setMasterDisabled, showMasters } from "./handlers/masters.tsx";
import { showReports } from "./handlers/reports.tsx";
import {
  createTransaction,
  createTransfer,
  deleteTransaction,
  editTransaction,
  listTransactions,
  newTransaction,
  newTransfer,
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

// ダッシュボード
app.get("/", showDashboard);

// 取引 (収入・支出・振替)
app.get("/transactions", listTransactions);
app.get("/transactions/new", newTransaction);
app.post("/transactions", createTransaction);
app.get("/transfers/new", newTransfer);
app.post("/transfers", createTransfer);
app.get("/transactions/:id/edit", editTransaction);
app.post("/transactions/:id", updateTransaction);
app.post("/transactions/:id/delete", deleteTransaction);

// 残高
app.get("/balances", showBalances);
app.post("/balances", recordBalances);
app.post("/balances/:id/delete", deleteBalance);

// レポート
app.get("/reports", showReports);

// 口座
app.get("/accounts", (c) => showMasters(c, "accounts"));
app.post("/accounts", (c) => createMaster(c, "accounts"));
app.post("/accounts/:id", (c) => renameMaster(c, "accounts"));
app.post("/accounts/:id/disable", (c) => setMasterDisabled(c, "accounts", true));
app.post("/accounts/:id/enable", (c) => setMasterDisabled(c, "accounts", false));

// カテゴリ
app.get("/categories", (c) => showMasters(c, "categories"));
app.post("/categories", (c) => createMaster(c, "categories"));
app.post("/categories/:id", (c) => renameMaster(c, "categories"));
app.post("/categories/:id/disable", (c) => setMasterDisabled(c, "categories", true));
app.post("/categories/:id/enable", (c) => setMasterDisabled(c, "categories", false));

// CSV エクスポート
app.get("/export/assets.csv", exportAssets);
app.get("/export/transactions.csv", exportTransactions);

export default app;
