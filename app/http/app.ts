import { Hono } from "hono";
import { csrf } from "hono/csrf";
import { HTTPException } from "hono/http-exception";
import { secureHeaders } from "hono/secure-headers";
import { trimTrailingSlash } from "hono/trailing-slash";
import type { AppEnv } from "./factory.ts";
import { errorHandler } from "./handlers/error-handler.tsx";
import { exportAssetsHandler } from "./handlers/export/assets.ts";
import { exportTransactionsHandler } from "./handlers/export/transactions.ts";
import { deleteBalanceHandler } from "./handlers/page/balance/delete.ts";
import { editBalanceHandler } from "./handlers/page/balance/edit.tsx";
import { balancesHandler } from "./handlers/page/balance/list.tsx";
import { recordBalanceHandler } from "./handlers/page/balance/record.tsx";
import { dashboardHandler } from "./handlers/page/dashboard.tsx";
import { createMasterHandler } from "./handlers/page/master/create.tsx";
import { renameMasterHandler } from "./handlers/page/master/rename.tsx";
import { setMasterDisabledHandler } from "./handlers/page/master/set-disabled.ts";
import { settingsHandler } from "./handlers/page/settings.tsx";
import { createTransactionHandler } from "./handlers/page/transaction/create.tsx";
import { deleteTransactionHandler } from "./handlers/page/transaction/delete.ts";
import { editTransactionHandler } from "./handlers/page/transaction/edit.tsx";
import { transactionsHandler } from "./handlers/page/transaction/list.tsx";
import { newTransactionHandler } from "./handlers/page/transaction/new.tsx";
import { updateTransactionHandler } from "./handlers/page/transaction/update.tsx";
import { auth } from "./middleware/auth.ts";
import { rateLimitMiddleware } from "./middleware/rate-limit.ts";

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
app.use(rateLimitMiddleware);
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
