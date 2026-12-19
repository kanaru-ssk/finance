import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./app/index.ts" with { type: "cf-worker" };
import pkg from "./package.json" with { type: "json" };

export default defineConfig({
  accountId: "203b3ccca6de8a44c87adb2f4db36c9a",
  worker: {
    name: "finance",
    compatibilityDate: "2026-12-08",
    entrypoint,
    domains: ["finance.kanaru.jp"],
    workersDev: false,
    access: {
      dev: { aud: "finance-dev", identity: { email: "dev@example.com" } },
    },
    env: {
      DB: bindings.d1({ name: "finance", id: pkg.config.d1DatabaseId }),
      // Limits requests per client IP. The period can only be 10 or 60 seconds.
      RATE_LIMITER: bindings.rateLimit({
        namespace: "1002",
        simple: { limit: 60, period: 60 },
      }),
    },
    observability: {
      enabled: true,
    },
  },
});
