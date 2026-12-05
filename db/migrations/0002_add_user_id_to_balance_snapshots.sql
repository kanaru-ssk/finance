-- Migration number: 0002 	 2026-12-05T17:19:59.772Z

-- balance_snapshots に user_id を追加する。データがまだ無いので作り直す
DROP TABLE balance_snapshots;

CREATE TABLE balance_snapshots (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id),
  account_id INTEGER NOT NULL,
  date       TEXT    NOT NULL CHECK (date(date) IS date),
  balance    INTEGER NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
  FOREIGN KEY (account_id, user_id) REFERENCES accounts(id, user_id)
) STRICT;

CREATE UNIQUE INDEX idx_balance_snapshots_account_id_date ON balance_snapshots(account_id, date);
