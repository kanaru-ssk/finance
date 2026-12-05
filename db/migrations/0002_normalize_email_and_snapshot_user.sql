-- Migration number: 0002 	 2026-12-05T17:19:59.772Z

-- users.email を小文字に揃える（以降はアプリが小文字にして書き込む）
UPDATE users SET email = lower(email) WHERE email <> lower(email);

-- balance_snapshots に user_id を追加する。
-- SQLite は既存のテーブルに NOT NULL の列や外部キーを追加できないため、テーブルを作り直す。
-- balance_snapshots は他のテーブルから参照されないので、外部キーを有効にしたまま DROP できる。

CREATE TABLE balance_snapshots_new (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id),
  account_id INTEGER NOT NULL,
  date       TEXT    NOT NULL CHECK (date(date) IS date),
  balance    INTEGER NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
  FOREIGN KEY (account_id, user_id) REFERENCES accounts(id, user_id)
) STRICT;

INSERT INTO balance_snapshots_new (id, user_id, account_id, date, balance, created_at, updated_at)
SELECT s.id, a.user_id, s.account_id, s.date, s.balance, s.created_at, s.updated_at
FROM balance_snapshots s
JOIN accounts a ON a.id = s.account_id;

DROP TABLE balance_snapshots;
ALTER TABLE balance_snapshots_new RENAME TO balance_snapshots;

CREATE UNIQUE INDEX idx_balance_snapshots_account_id_date ON balance_snapshots(account_id, date);
