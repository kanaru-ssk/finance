/// <reference types="@cloudflare/vitest-plugin/types" />
import type { D1Migration } from "cloudflare:test";

declare module "vitest" {
  interface ProvidedContext {
    migrations: D1Migration[];
    schema: D1Migration[];
  }
}

declare global {
  namespace Cloudflare {
    interface Env {
      SCHEMA_DB: D1Database;
      MIGRATION_DB: D1Database;
    }
  }
}
