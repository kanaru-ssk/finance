import { applyD1Migrations } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { inject } from "vitest";

// D1 はテストファイルごとに空で始まる
await applyD1Migrations(env.DB, inject("migrations"));
