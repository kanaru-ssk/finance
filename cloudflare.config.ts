import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./app/index.ts" with { type: "cf-worker" };
// D1 の ID は npm scripts からも使うため package.json の config にだけ書く
import pkg from "./package.json" with { type: "json" };

export default defineConfig({
  accountId: "203b3ccca6de8a44c87adb2f4db36c9a",
  worker: {
    name: "finance",
    compatibilityDate: "2026-12-05",
    entrypoint,
    domains: ["finance.kanaru.jp"],
    workersDev: false,
    access: {
      dev: { aud: "finance-dev", identity: { email: "dev@example.com" } },
    },
    env: {
      DB: bindings.d1({ name: "finance", id: pkg.config.d1DatabaseId }),
    },
  },
});
