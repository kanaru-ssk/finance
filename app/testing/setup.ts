import { applyD1Migrations, type D1Migration } from "cloudflare:test";
import { env } from "cloudflare:workers";

/** vitest.config.ts で追加したバインディング */
const testEnv = env as typeof env & { TEST_MIGRATIONS: D1Migration[] };

await applyD1Migrations(env.DB, testEnv.TEST_MIGRATIONS);
