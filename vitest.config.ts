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
        config: true, // cloudflare.config.ts
        main: "./app/index.ts",
        remoteBindings: false,
        miniflare: {
          // db/schema.sql との比較用
          d1Databases: { SCHEMA_DB: "schema" },
        },
      }),
    ],
    test: {
      setupFiles: ["./test/setup.ts"],
      provide: { migrations, schema },
    },
  };
});
