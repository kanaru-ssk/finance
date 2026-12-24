// ローカルの D1 (npm run dev と同じ .cloudflare/state) に db/seeds/seed.sql を流し込む。
// cf d1 には SQL ファイルをローカルで実行するコマンドが無いので、D1 の実体の SQLite ファイルを直接開く。
import { readdir, readFile } from "node:fs/promises";
import { DatabaseSync } from "node:sqlite";

const dir = new URL("../.cloudflare/state/v3/d1/miniflare-D1DatabaseObject/", import.meta.url);

// D1 のデータベースは <ハッシュ>.sqlite。metadata.sqlite は Miniflare の管理用
const files = (await readdir(dir).catch(() => [])).filter(
  (f) => f.endsWith(".sqlite") && f !== "metadata.sqlite",
);
if (files.length !== 1) {
  console.error(
    files.length === 0
      ? "ローカルの D1 が見つかりません。先に npm run db:migrate:local を実行してください。"
      : `ローカルの D1 が複数あります: ${files.join(", ")}`,
  );
  process.exit(1);
}

const sql = await readFile(new URL("../db/seeds/seed.sql", import.meta.url), "utf8");
const db = new DatabaseSync(new URL(files[0]!, dir).pathname);
try {
  // D1 と同じく外部キー制約を有効にし、途中で失敗したら全て取り消す
  db.exec("PRAGMA foreign_keys = ON");
  db.exec("BEGIN");
  try {
    db.exec(sql);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }

  const counts = db
    .prepare(
      `SELECT
         (SELECT count(*) FROM accounts)          AS accounts,
         (SELECT count(*) FROM categories)        AS categories,
         (SELECT count(*) FROM transactions)      AS transactions,
         (SELECT count(*) FROM balance_snapshots) AS balance_snapshots`,
    )
    .get();
  console.log("seeded:", counts);
} finally {
  db.close();
}
