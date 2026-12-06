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
        config: true,
        main: "./app/index.ts",
        remoteBindings: false,
        miniflare: {
          d1Databases: { SCHEMA_DB: "schema" },
        },
      }),
    ],
    test: {
      setupFiles: ["./test/setup.ts"],
      // Vitest は既定で CSS を空文字に置き換えるため、?raw で読み込む CSS は処理対象にする
      css: { include: /\.css\?raw$/ },
      provide: { migrations, schema },
    },
  };
});
