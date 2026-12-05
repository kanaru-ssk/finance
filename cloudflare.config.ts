import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./app/index.ts" with { type: "cf-worker" };

export default defineConfig({
  accountId: "203b3ccca6de8a44c87adb2f4db36c9a",
  worker: {
    name: "finance",
    compatibilityDate: "2026-12-05",
    entrypoint,
    domains: ["finance.kanaru.jp"],
    workersDev: false,
    access: {
      // cf dev で Access 認証済みのリクエストを再現する（本番には影響しない）
      dev: { aud: "finance-dev", identity: { email: "dev@example.com" } },
    },
    env: {
      DB: bindings.d1({ name: "finance", id: "c8ffd0f8-0b5c-450c-b413-5a5225dfca20" }),
    },
  },
});
