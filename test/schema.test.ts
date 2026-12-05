import { applyD1Migrations } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { expect, inject, it } from "vitest";

type SchemaObject = { type: string; name: string; sql: string };

// コメント・空白・引用符の違いは無視して比較する
async function dumpSchema(db: D1Database): Promise<SchemaObject[]> {
  const { results } = await db
    .prepare(
      `SELECT type, name, sql FROM sqlite_master
       WHERE sql IS NOT NULL
         AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\'
         AND name NOT LIKE '\\_cf\\_%' ESCAPE '\\'
         AND name <> 'd1_migrations'
       ORDER BY type, name`,
    )
    .all<SchemaObject>();
  return results.map((row) => ({ ...row, sql: normalize(row.sql) }));
}

function normalize(sql: string): string {
  return sql
    .replace(/--[^\n]*/g, "")
    .replace(/"/g, "")
    .replace(/\s+/g, " ")
    .replace(/\s*([(),])\s*/g, "$1")
    .trim();
}

it("db/migrations を全て適用した結果が db/schema.sql と一致する", async () => {
  await applyD1Migrations(env.SCHEMA_DB, inject("schema"));

  expect(await dumpSchema(env.DB)).toEqual(await dumpSchema(env.SCHEMA_DB));
});
