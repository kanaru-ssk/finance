import { Hono } from "hono";
import { csrf } from "hono/csrf";
import { HTTPException } from "hono/http-exception";
import { secureHeaders } from "hono/secure-headers";
import { trimTrailingSlash } from "hono/trailing-slash";
import {
  deleteBalanceHandler,
  editBalanceHandler,
  recordBalanceHandler,
  balancesHandler,
} from "./handlers/balances.tsx";
import { errorHandler } from "./handlers/errors.tsx";
import { dashboardHandler } from "./handlers/dashboard.tsx";
import { exportAssetsHandler, exportTransactionsHandler } from "./handlers/exports.ts";
import {
  createMasterHandler,
  renameMasterHandler,
  setMasterDisabledHandler,
  settingsHandler,
} from "./handlers/settings.tsx";
import {
  createTransactionHandler,
  deleteTransactionHandler,
  editTransactionHandler,
  transactionsHandler,
  newTransactionHandler,
  updateTransactionHandler,
} from "./handlers/transactions.tsx";
import { auth } from "./middleware/auth.ts";
import type { AppEnv } from "./factory.ts";

const app = new Hono<AppEnv>();

app.use(
  secureHeaders({
    contentSecurityPolicy: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'none'"],
      styleSrc: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'none'"],
    },
  }),
);
app.use(csrf());
app.use(async (c, next) => {
  const ip = c.req.header("CF-Connecting-IP");
  if (ip) {
    const { success } = await c.env.RATE_LIMITER.limit({ key: ip });
    if (!success) {
      throw new HTTPException(429);
    }
  }
  await next();
});
app.use(trimTrailingSlash({ alwaysRedirect: true }));
app.use(auth);

// ダッシュボード (?year= で年ごとの収支)
app.get("/", dashboardHandler);

// 取引 (収入・支出・振替を同じフォームで記録する)
app.get("/transactions", transactionsHandler);
app.get("/transactions/new", newTransactionHandler);
app.post("/transactions", createTransactionHandler);
app.get("/transactions/:id/edit", editTransactionHandler);
app.post("/transactions/:id", updateTransactionHandler);
app.post("/transactions/:id/delete", deleteTransactionHandler);

// 残高
app.get("/balances", balancesHandler);
app.get("/balances/edit", editBalanceHandler);
app.post("/balances", recordBalanceHandler);
app.post("/balances/:id/delete", deleteBalanceHandler);

// 設定 (口座・カテゴリ)
app.get("/settings", settingsHandler);

// 口座
app.post("/accounts", createMasterHandler("accounts"));
app.post("/accounts/:id", renameMasterHandler("accounts"));
app.post("/accounts/:id/disable", setMasterDisabledHandler("accounts", true));
app.post("/accounts/:id/enable", setMasterDisabledHandler("accounts", false));

// カテゴリ
app.post("/categories", createMasterHandler("categories"));
app.post("/categories/:id", renameMasterHandler("categories"));
app.post("/categories/:id/disable", setMasterDisabledHandler("categories", true));
app.post("/categories/:id/enable", setMasterDisabledHandler("categories", false));

// CSV エクスポート
app.get("/export/assets.csv", exportAssetsHandler);
app.get("/export/transactions.csv", exportTransactionsHandler);

app.notFound(() => {
  throw new HTTPException(404);
});
app.onError(errorHandler);

export default app;
