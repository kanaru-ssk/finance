# finance

個人の収支・資産管理用アプリケーション

## infrastructure

| component      | service            |
| -------------- | ------------------ |
| database       | Cloudflare D1      |
| application    | Cloudflare Workers |
| authentication | Cloudflare Access  |

## features

| path                       | 機能                                                                            |
| -------------------------- | ------------------------------------------------------------------------------- |
| `/`                        | 純資産・今月の収支・純資産の推移・直近12か月の収支・最近の取引                  |
| `/transactions`            | 月ごとの取引一覧 (口座・カテゴリで絞り込み)、収入・支出・振替の記録・編集・削除 |
| `/balances`                | 口座ごとの現在残高、日末残高の記録 (スナップショット)                           |
| `/reports`                 | 年ごとの月別収支・カテゴリ別集計、全期間の純資産の推移                          |
| `/accounts`                | 口座の追加・名前変更・無効化                                                    |
| `/categories`              | カテゴリの追加・名前変更・無効化                                                |
| `/export/assets.csv`       | 資産推移 (全期間の月末時点の口座別残高と合計) の CSV                            |
| `/export/transactions.csv` | 収支 (振替を含む全取引) の CSV                                                  |

残高は「基準日以前で最新のスナップショット + それより後の取引の合計」で求める。

## application

UI は Hono の JSX を SSR するだけで、クライアントで動く JavaScript は無い。更新はすべて form の POST で行い、303 でリダイレクトする (PRG)。入力の検証は zod。

```
app/
├── index.ts          # ルーティングとミドルウェア
├── middleware/       # 認証 (Cloudflare Access)
├── routes/           # リクエストの処理
├── schemas/          # zod スキーマ (フォームの検証)
├── repositories/     # D1 へのクエリ
├── services/         # 複数のリポジトリを組み合わせた計算 (資産推移)
├── lib/              # 日付・金額・CSV・残高計算などの純粋な関数
└── views/
    ├── layout.tsx
    ├── styles.ts     # CSS をまとめるクライアントビルドのエントリ
    ├── global.css    # デザイントークンと要素のスタイル
    ├── components/   # フォーム部品・SVG のグラフなど
    └── pages/        # ページ
```

スタイルは CSS Modules で、コンポーネントと同じ場所に `*.module.css` として置く。複数の場所で使うクラスは `components/ui.module.css` にまとめる。ビルドでは Vite のクライアント環境が `styles.ts` から全ての CSS を 1 つの `style.css` にまとめ、Workers Assets から `/style.css` として配信する。開発中は Vite が各 CSS ファイルをそのまま配信する。

## database

[db/schema.sql](db/schema.sql)

## development

```sh
# ローカル起動
npm ci
npm run db:migrate:local
npm run db:seed:local
npm run dev

# 静的解析
npm run check
npm run fix
npm run test

# マイグレーションファイル作成
npm run db:new <name>

# D1 の Time Travelを利用
npm run db:bookmark
npm run db:restore -- --bookmark <bookmark>
npm run db:restore -- --timestamp 2026-12-01T00:00:00+09:00
```
