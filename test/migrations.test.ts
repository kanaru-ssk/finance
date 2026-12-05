import { applyD1Migrations } from "cloudflare:test";
import { env } from "cloudflare:workers";
import { expect, inject, it } from "vitest";

// 既存データがあるデータベースに後続のマイグレーションを適用したときの移行結果を確かめる
it("0002: email を小文字に揃え、balance_snapshots に口座の user_id を入れる", async () => {
  const db = env.MIGRATION_DB;
  const [init, ...rest] = inject("migrations");
  await applyD1Migrations(db, [init!]);

  await db.batch([
    db.prepare(
      "INSERT INTO users (id, email) VALUES (1, 'Alice@Example.com'), (2, 'bob@example.com')",
    ),
    db.prepare("INSERT INTO accounts (id, user_id, name) VALUES (10, 1, 'cash'), (20, 2, 'cash')"),
    db.prepare(
      "INSERT INTO balance_snapshots (account_id, date, balance) VALUES (10, '2026-12-01', 1000), (20, '2026-12-01', 2000)",
    ),
  ]);

  await applyD1Migrations(db, rest);

  const users = await db.prepare("SELECT id, email FROM users ORDER BY id").all();
  expect(users.results).toEqual([
    { id: 1, email: "alice@example.com" },
    { id: 2, email: "bob@example.com" },
  ]);

  const snapshots = await db
    .prepare("SELECT user_id, account_id, balance FROM balance_snapshots ORDER BY account_id")
    .all();
  expect(snapshots.results).toEqual([
    { user_id: 1, account_id: 10, balance: 1000 },
    { user_id: 2, account_id: 20, balance: 2000 },
  ]);

  // 作り直したテーブルでも、別ユーザーの口座を参照できないこと
  await expect(
    db
      .prepare(
        "INSERT INTO balance_snapshots (user_id, account_id, date, balance) VALUES (2, 10, '2026-12-02', 0)",
      )
      .run(),
  ).rejects.toThrow(/FOREIGN KEY/);
});
