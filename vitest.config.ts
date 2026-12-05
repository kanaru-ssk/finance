import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vite-plus";

export default defineConfig(async () => {
  const migrations = await readD1Migrations("db/migrations");
  const schema = await readD1Migrations({
    projectPath: ".",
    migrationsDir: "db",
    migrationsPattern: "db/schema.sql",
  });

  return {
    plugins: [
      cloudflareTest({
        // Worker の設定は cloudflare.config.ts から読む
        config: true,
        main: "./app/index.ts",
        // テストはローカルの D1 だけを使い、本番リソースには接続しない
        remoteBindings: false,
        miniflare: {
          // テスト専用の D1。SCHEMA_DB は db/schema.sql を流す比較用、MIGRATION_DB はマイグレーションの移行確認用
          d1Databases: { SCHEMA_DB: "schema", MIGRATION_DB: "migration" },
        },
      }),
    ],
    test: {
      setupFiles: ["./test/setup.ts"],
      provide: { migrations, schema },
    },
  };
});
