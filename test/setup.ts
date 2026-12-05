import { applyD1Migrations } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { inject } from "vitest";

// テストファイルごとに D1 は空の状態から始まるので、マイグレーションを適用しておく
await applyD1Migrations(env.DB, inject("migrations"));
