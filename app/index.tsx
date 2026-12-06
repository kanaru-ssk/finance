import { Hono } from "hono";
import { csrf } from "hono/csrf";
import { secureHeaders } from "hono/secure-headers";
import { auth } from "./middleware/auth.ts";
import type { AppEnv } from "./types.ts";
import { BalancesPage, deleteBalance, recordBalances } from "./views/pages/balances.tsx";
import { DashboardPage } from "./views/pages/dashboard.tsx";
import { exportAssets, exportTransactions } from "./views/pages/exports.ts";
import {
  MastersPage,
  createMaster,
  renameMaster,
  setMasterDisabled,
} from "./views/pages/masters.tsx";
import { ReportsPage } from "./views/pages/reports.tsx";
import {
  EditTransactionPage,
  NewTransactionPage,
  NewTransferPage,
  createTransaction,
  createTransfer,
  updateTransaction,
} from "./views/pages/transaction-form.tsx";
import { TransactionsPage, deleteTransaction } from "./views/pages/transactions.tsx";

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
app.get("/", (c) => c.html(<DashboardPage c={c} />));

// 取引 (収入・支出・振替)
app.get("/transactions", (c) => c.html(<TransactionsPage c={c} />));
app.get("/transactions/new", (c) => c.html(<NewTransactionPage c={c} />));
app.post("/transactions", (c) => createTransaction(c));
app.get("/transfers/new", (c) => c.html(<NewTransferPage c={c} />));
app.post("/transfers", (c) => createTransfer(c));
app.get("/transactions/:id/edit", (c) => c.html(<EditTransactionPage c={c} />));
app.post("/transactions/:id", (c) => updateTransaction(c));
app.post("/transactions/:id/delete", (c) => deleteTransaction(c));

// 残高
app.get("/balances", (c) => c.html(<BalancesPage c={c} />));
app.post("/balances", (c) => recordBalances(c));
app.post("/balances/:id/delete", (c) => deleteBalance(c));

// レポート
app.get("/reports", (c) => c.html(<ReportsPage c={c} />));

// 口座
app.get("/accounts", (c) => c.html(<MastersPage c={c} table="accounts" />));
app.post("/accounts", (c) => createMaster(c, "accounts"));
app.post("/accounts/:id", (c) => renameMaster(c, "accounts"));
app.post("/accounts/:id/disable", (c) => setMasterDisabled(c, "accounts", true));
app.post("/accounts/:id/enable", (c) => setMasterDisabled(c, "accounts", false));

// カテゴリ
app.get("/categories", (c) => c.html(<MastersPage c={c} table="categories" />));
app.post("/categories", (c) => createMaster(c, "categories"));
app.post("/categories/:id", (c) => renameMaster(c, "categories"));
app.post("/categories/:id/disable", (c) => setMasterDisabled(c, "categories", true));
app.post("/categories/:id/enable", (c) => setMasterDisabled(c, "categories", false));

// CSV エクスポート
app.get("/export/assets.csv", (c) => exportAssets(c));
app.get("/export/transactions.csv", (c) => exportTransactions(c));

export default app;
