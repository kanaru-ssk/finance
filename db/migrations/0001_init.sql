-- Migration number: 0001 	 2026-12-05T10:19:20.703Z

CREATE TABLE users (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  email      TEXT    NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT;

CREATE UNIQUE INDEX idx_users_email ON users(email);

CREATE TABLE accounts (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id),
  name        TEXT    NOT NULL,
  disabled_at INTEGER,
  created_at  INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at  INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT;

CREATE UNIQUE INDEX idx_accounts_user_id_name ON accounts(user_id, name);
CREATE UNIQUE INDEX idx_accounts_id_user_id   ON accounts(id, user_id);

CREATE TABLE categories (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id),
  name        TEXT    NOT NULL,
  disabled_at INTEGER,
  created_at  INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at  INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT;

CREATE UNIQUE INDEX idx_categories_user_id_name ON categories(user_id, name);
CREATE UNIQUE INDEX idx_categories_id_user_id   ON categories(id, user_id);

CREATE TABLE transactions (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id),
  account_id  INTEGER NOT NULL,
  category_id INTEGER,
  transfer_id TEXT,
  date        TEXT    NOT NULL CHECK (date(date) IS date),
  amount      INTEGER NOT NULL CHECK (amount <> 0),
  memo        TEXT,
  created_at  INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at  INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK ((category_id IS NULL) <> (transfer_id IS NULL)),
  FOREIGN KEY (account_id, user_id)  REFERENCES accounts(id, user_id),
  FOREIGN KEY (category_id, user_id) REFERENCES categories(id, user_id)
) STRICT;

CREATE INDEX idx_transactions_user_id_date     ON transactions(user_id, date);
CREATE INDEX idx_transactions_account_id_date  ON transactions(account_id, date);
CREATE INDEX idx_transactions_category_id_date ON transactions(category_id, date) WHERE category_id IS NOT NULL;
CREATE INDEX idx_transactions_transfer_id      ON transactions(transfer_id)       WHERE transfer_id IS NOT NULL;

CREATE TABLE balance_snapshots (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id INTEGER NOT NULL REFERENCES accounts(id),
  date       TEXT    NOT NULL CHECK (date(date) IS date),
  balance    INTEGER NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT;

CREATE UNIQUE INDEX idx_balance_snapshots_account_id_date ON balance_snapshots(account_id, date);
