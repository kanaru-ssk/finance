-- ローカル開発用のサンプルデータ。npm run db:seed:local で投入する。
-- 開発時の Access のユーザー (cloudflare.config.ts の access.dev) のデータを作り直す。
-- 日付は実行日からの相対で、直近 12 か月分を作る。

INSERT INTO users (email) VALUES ('dev@example.com') ON CONFLICT (email) DO NOTHING;

DELETE FROM transactions      WHERE user_id = (SELECT id FROM users WHERE email = 'dev@example.com');
DELETE FROM balance_snapshots WHERE user_id = (SELECT id FROM users WHERE email = 'dev@example.com');
DELETE FROM accounts          WHERE user_id = (SELECT id FROM users WHERE email = 'dev@example.com');
DELETE FROM categories        WHERE user_id = (SELECT id FROM users WHERE email = 'dev@example.com');

INSERT INTO accounts (user_id, name, disabled_at)
SELECT u.id, a.name, a.disabled_at
FROM users u, (
  SELECT 'メインバンク' AS name, NULL AS disabled_at UNION ALL
  SELECT 'ネット銀行', NULL UNION ALL
  SELECT 'クレジットカード', NULL UNION ALL
  SELECT '証券口座', NULL UNION ALL
  SELECT '財布', NULL UNION ALL
  SELECT '旧口座', unixepoch()
) a
WHERE u.email = 'dev@example.com';

INSERT INTO categories (user_id, name, disabled_at)
SELECT u.id, c.name, c.disabled_at
FROM users u, (
  SELECT '給与' AS name, NULL AS disabled_at UNION ALL
  SELECT '賞与', NULL UNION ALL
  SELECT '副収入', NULL UNION ALL
  SELECT '住居費', NULL UNION ALL
  SELECT '水道光熱費', NULL UNION ALL
  SELECT '通信費', NULL UNION ALL
  SELECT '食費', NULL UNION ALL
  SELECT '日用品', NULL UNION ALL
  SELECT '交通費', NULL UNION ALL
  SELECT '交際費', NULL UNION ALL
  SELECT '趣味', NULL UNION ALL
  SELECT '医療費', NULL UNION ALL
  SELECT '旧カテゴリ', unixepoch()
) c
WHERE u.email = 'dev@example.com';

-- 12 か月前の月初の前日の残高を起点にする
INSERT INTO balance_snapshots (user_id, account_id, date, balance)
SELECT u.id, a.id, date('now', 'start of month', '-12 months', '-1 day'), s.balance
FROM users u
JOIN accounts a ON a.user_id = u.id
JOIN (
  SELECT 'メインバンク' AS name, 1200000 AS balance UNION ALL
  SELECT 'ネット銀行', 500000 UNION ALL
  SELECT 'クレジットカード', -80000 UNION ALL
  SELECT '証券口座', 2000000 UNION ALL
  SELECT '財布', 20000 UNION ALL
  SELECT '旧口座', 0
) s ON s.name = a.name
WHERE u.email = 'dev@example.com';

-- 通常の取引: months は 12 か月前 (n = 12) から今月 (n = 0) まで。今日より後の日付は作らない
INSERT INTO transactions (user_id, account_id, category_id, date, amount, memo)
WITH RECURSIVE
  months(n) AS (SELECT 12 UNION ALL SELECT n - 1 FROM months WHERE n > 0),
  base AS (
    SELECT n, date('now', 'start of month', '-' || n || ' months') AS first_day FROM months
  ),
  -- day は月初からの日数 (0 始まり)。amount は正なら収入、負なら支出
  plan(account, category, day, amount, memo) AS (
    SELECT 'メインバンク',     '給与',       24, 320000, NULL UNION ALL
    SELECT 'メインバンク',     '住居費',     26, -95000, '家賃' UNION ALL
    SELECT 'クレジットカード', '水道光熱費', 14, -12000, '電気・ガス' UNION ALL
    SELECT 'クレジットカード', '通信費',     19, -6500,  'スマホ' UNION ALL
    SELECT 'クレジットカード', '食費',       2,  -18000, 'スーパー' UNION ALL
    SELECT 'クレジットカード', '食費',       12, -16000, 'スーパー' UNION ALL
    SELECT 'クレジットカード', '食費',       22, -17000, 'スーパー' UNION ALL
    SELECT '財布',             '食費',       7,  -4500,  '外食' UNION ALL
    SELECT 'クレジットカード', '日用品',     9,  -5000,  'ドラッグストア' UNION ALL
    SELECT 'クレジットカード', '交通費',     0,  -10000, '定期券' UNION ALL
    SELECT 'クレジットカード', '交際費',     17, -8000,  '飲み会' UNION ALL
    SELECT 'クレジットカード', '趣味',       20, -7000,  '本・映画'
  )
SELECT u.id, a.id, c.id, date(b.first_day, '+' || p.day || ' days'),
       -- 月ごとに少し金額を揺らす (給与・家賃などの固定費は揺らさない)
       CASE WHEN p.category IN ('給与', '住居費', '通信費', '交通費') THEN p.amount
            ELSE p.amount + ((b.n * 7 + p.day * 3) % 11 - 5) * 500 END,
       p.memo
FROM base b
CROSS JOIN plan p
JOIN users u ON u.email = 'dev@example.com'
JOIN accounts a ON a.user_id = u.id AND a.name = p.account
JOIN categories c ON c.user_id = u.id AND c.name = p.category
WHERE date(b.first_day, '+' || p.day || ' days') <= date('now');

-- 不定期の取引
INSERT INTO transactions (user_id, account_id, category_id, date, amount, memo)
SELECT u.id, a.id, c.id, x.date, x.amount, x.memo
FROM users u
JOIN (
  SELECT 'メインバンク' AS account, '賞与' AS category, date('now', 'start of month', '-6 months', '+9 days') AS date, 600000 AS amount, '夏季賞与' AS memo UNION ALL
  SELECT 'メインバンク', '賞与', date('now', 'start of month', '-12 months', '+9 days'), 550000, '冬季賞与' UNION ALL
  SELECT 'ネット銀行', '副収入', date('now', 'start of month', '-3 months', '+14 days'), 45000, '原稿料' UNION ALL
  SELECT 'クレジットカード', '医療費', date('now', 'start of month', '-4 months', '+5 days'), -8200, '歯医者' UNION ALL
  SELECT 'クレジットカード', '趣味', date('now', 'start of month', '-2 months', '+10 days'), -120000, 'カメラ' UNION ALL
  SELECT '旧口座', '旧カテゴリ', date('now', 'start of month', '-11 months', '+3 days'), -3000, '解約前の取引'
) x
JOIN accounts a ON a.user_id = u.id AND a.name = x.account
JOIN categories c ON c.user_id = u.id AND c.name = x.category
WHERE u.email = 'dev@example.com' AND x.date <= date('now');

-- 振替: 同じ transfer_id の 2 行 (合計 0)
CREATE TEMP TABLE seed_transfers AS
WITH RECURSIVE
  months(n) AS (SELECT 12 UNION ALL SELECT n - 1 FROM months WHERE n > 0),
  plan(from_account, to_account, day, amount, memo) AS (
    SELECT 'メインバンク', 'クレジットカード', 26, 110000, 'カード引き落とし' UNION ALL
    SELECT 'メインバンク', '証券口座',         25, 50000,  '積立' UNION ALL
    SELECT 'メインバンク', '財布',             0,  20000,  'ATM 引き出し' UNION ALL
    SELECT 'メインバンク', 'ネット銀行',       25, 30000,  '貯金'
  )
SELECT lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' ||
             substr('89ab', 1 + abs(random()) % 4, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6))) AS transfer_id,
       p.from_account, p.to_account,
       date('now', 'start of month', '-' || m.n || ' months', '+' || p.day || ' days') AS date,
       p.amount, p.memo
FROM months m CROSS JOIN plan p
WHERE date('now', 'start of month', '-' || m.n || ' months', '+' || p.day || ' days') <= date('now');

INSERT INTO transactions (user_id, account_id, transfer_id, date, amount, memo)
SELECT u.id, a.id, t.transfer_id, t.date, -t.amount, t.memo
FROM seed_transfers t
JOIN users u ON u.email = 'dev@example.com'
JOIN accounts a ON a.user_id = u.id AND a.name = t.from_account
UNION ALL
SELECT u.id, a.id, t.transfer_id, t.date, t.amount, t.memo
FROM seed_transfers t
JOIN users u ON u.email = 'dev@example.com'
JOIN accounts a ON a.user_id = u.id AND a.name = t.to_account;

DROP TABLE seed_transfers;

-- 証券口座の評価額は取引と合わないので、四半期末ごとに残高を記録する
INSERT INTO balance_snapshots (user_id, account_id, date, balance)
SELECT u.id, a.id, date('now', 'start of month', '-' || q.n || ' months', '-1 day'), q.balance
FROM users u
JOIN accounts a ON a.user_id = u.id AND a.name = '証券口座'
JOIN (
  SELECT 9 AS n, 2230000 AS balance UNION ALL
  SELECT 6, 2310000 UNION ALL
  SELECT 3, 2520000
) q
WHERE u.email = 'dev@example.com';
