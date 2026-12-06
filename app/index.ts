import { Hono } from "hono";
import { csrf } from "hono/csrf";
import { secureHeaders } from "hono/secure-headers";
import { auth } from "./middleware/auth.ts";
import { balanceRoutes } from "./routes/balances.tsx";
import { dashboardRoutes } from "./routes/dashboard.tsx";
import { exportRoutes } from "./routes/exports.ts";
import { masterRoutes } from "./routes/masters.tsx";
import { reportRoutes } from "./routes/reports.tsx";
import { transactionRoutes } from "./routes/transactions.tsx";
import type { AppEnv } from "./types.ts";
import css from "./views/styles.css?raw";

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

app.get("/style.css", (c) => {
  c.header("Content-Type", "text/css; charset=utf-8");
  c.header("Cache-Control", "private, max-age=3600");
  return c.body(css);
});

app.route("/", dashboardRoutes);
app.route("/", transactionRoutes);
app.route("/accounts", masterRoutes("accounts"));
app.route("/categories", masterRoutes("categories"));
app.route("/balances", balanceRoutes);
app.route("/reports", reportRoutes);
app.route("/export", exportRoutes);

export default app;
