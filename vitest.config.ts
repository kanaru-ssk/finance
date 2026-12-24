import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vite-plus";

export default defineConfig({
  plugins: [
    // テストは Workers 上で動き、ファイルを読めないため、SQL はバインディングで渡す。
    cloudflareTest(async () => ({
      config: true,
      miniflare: {
        d1Databases: ["SCHEMA_DB"],
        bindings: {
          TEST_SCHEMA: await readD1Migrations("db"), // db/schema.sql
          TEST_MIGRATIONS: await readD1Migrations("db/migrations"),
        },
      },
    })),
  ],
  test: {
    setupFiles: ["./app/testing/setup.ts"],
  },
});
