-- スキーマ設計の正。設計の意図はここに書く。
--
-- * 金額は日本円の整数で、残高が増えるなら＋、減るなら−。負債の口座は残高がマイナスになる。
-- * 口座の種類やカテゴリの収入／支出は持たず、正負で判断する。
-- * updated_at は自動更新されないので、アプリが UPDATE 時に unixepoch() を設定する。
-- * disabled_at が NULL なら有効。無効にしても過去の取引・集計には残る。
-- * インデックスはテーブルの直下に置き、idx_<テーブル名>_<列名>... と命名する。

-- email は Cloudflare Access のメールアドレスを小文字にしたもの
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
CREATE UNIQUE INDEX idx_accounts_id_user_id   ON accounts(id, user_id);  -- 複合外部キーの参照先

CREATE TABLE categories (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id),
  name        TEXT    NOT NULL,
  disabled_at INTEGER,
  created_at  INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at  INTEGER NOT NULL DEFAULT (unixepoch())
) STRICT;

CREATE UNIQUE INDEX idx_categories_user_id_name ON categories(user_id, name);
CREATE UNIQUE INDEX idx_categories_id_user_id   ON categories(id, user_id);  -- 複合外部キーの参照先

-- 通常取引は category_id、振替は transfer_id を持つ。
-- 振替は同じ transfer_id の 2 行（合計 0）で、アプリが batch() で同時に書き込む。
CREATE TABLE transactions (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id     INTEGER NOT NULL REFERENCES users(id),
  account_id  INTEGER NOT NULL,
  category_id INTEGER,
  transfer_id TEXT,  -- UUID
  date        TEXT    NOT NULL CHECK (date(date) IS date),
  amount      INTEGER NOT NULL CHECK (amount <> 0),
  memo        TEXT,
  created_at  INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at  INTEGER NOT NULL DEFAULT (unixepoch()),
  CHECK ((category_id IS NULL) <> (transfer_id IS NULL)),
  -- 口座・カテゴリが同じユーザーのものであることを保証する
  FOREIGN KEY (account_id, user_id)  REFERENCES accounts(id, user_id),
  FOREIGN KEY (category_id, user_id) REFERENCES categories(id, user_id)
) STRICT;

CREATE INDEX idx_transactions_user_id_date     ON transactions(user_id, date);
CREATE INDEX idx_transactions_account_id_date  ON transactions(account_id, date);
CREATE INDEX idx_transactions_category_id_date ON transactions(category_id, date) WHERE category_id IS NOT NULL;
CREATE INDEX idx_transactions_transfer_id      ON transactions(transfer_id)       WHERE transfer_id IS NOT NULL;

-- その日の取引を反映した日末の残高。取引の積み上げと食い違う場合はこちらを正とする。
CREATE TABLE balance_snapshots (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id),
  account_id INTEGER NOT NULL,
  date       TEXT    NOT NULL CHECK (date(date) IS date),
  balance    INTEGER NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch()),
  -- 口座が同じユーザーのものであることを保証する
  FOREIGN KEY (account_id, user_id) REFERENCES accounts(id, user_id)
) STRICT;

CREATE UNIQUE INDEX idx_balance_snapshots_account_id_date ON balance_snapshots(account_id, date);
