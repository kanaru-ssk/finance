import { applyD1Migrations, type D1Migration } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { expect, test } from "vite-plus/test";

/** vitest.config.ts で追加したバインディング */
const testEnv = env as typeof env & { SCHEMA_DB: D1Database; TEST_SCHEMA: D1Migration[] };

// 文字列リテラル | コメント | 引用符付き識別子 | 単語 | 記号
const SQL_TOKEN = /'(?:[^']|'')*'|--[^\n]*|\/\*[\s\S]*?\*\/|"\w+"|\w+|[^\s\w]/g;

/** ALTER TABLE で変わる空白や引用符と、コメントの違いを取り除く。 */
const normalizeSql = (sql: string) =>
  (sql.match(SQL_TOKEN) ?? [])
    .filter((token) => !token.startsWith("--") && !token.startsWith("/*"))
    .map((token) => token.replace(/^"(\w+)"$/, "$1"))
    .join(" ");

const dumpSchema = async (db: D1Database) => {
  const { results } = await db
    .prepare(
      `SELECT type, name, tbl_name, sql FROM sqlite_schema
       WHERE sql IS NOT NULL AND name <> 'd1_migrations'
         AND name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*'
       ORDER BY type, name`,
    )
    .all<{ type: string; name: string; tbl_name: string; sql: string }>();
  return results.map((row) => ({ ...row, sql: normalizeSql(row.sql) }));
};

test("schema.sql とすべてのマイグレーションの適用結果が一致する", async () => {
  await applyD1Migrations(testEnv.SCHEMA_DB, testEnv.TEST_SCHEMA);
  const expected = await dumpSchema(testEnv.SCHEMA_DB);

  expect(expected).not.toEqual([]);
  expect(await dumpSchema(env.DB)).toEqual(expected);
});
