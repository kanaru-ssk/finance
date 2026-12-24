import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./app/index.ts" with { type: "cf-worker" };
import pkg from "./package.json" with { type: "json" };

export default defineConfig({
  accountId: "203b3ccca6de8a44c87adb2f4db36c9a",
  worker: {
    name: "finance",
    compatibilityDate: "2026-12-10",
    entrypoint,
    domains: ["finance.kanaru.jp"],
    workersDev: false,
    previewUrls: false,
    access: {
      dev: { aud: "finance-dev", identity: { email: "dev@example.com" } },
    },
    env: {
      DB: bindings.d1({ name: "finance", id: pkg.config.d1DatabaseId }),
      // namespace は、同じアカウントのほかの Worker と重複させない。period は 10 か 60 のみ。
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
