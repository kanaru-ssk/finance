# finance

個人の収支・資産管理用アプリケーション

## infrastructure

| component      | service            |
| -------------- | ------------------ |
| database       | Cloudflare D1      |
| application    | Cloudflare Workers |
| authentication | Cloudflare Access  |

## features

| path                       | 機能                                                                                         |
| -------------------------- | -------------------------------------------------------------------------------------------- |
| `/`                        | 純資産と口座別の残高・今月の収支・純資産の推移・年ごとの月別収支とカテゴリ別集計・最近の取引 |
| `/transactions`            | 月ごとの取引一覧 (口座・カテゴリで絞り込み)、収入・支出・振替の記録・編集・削除              |
| `/balances`                | 口座 × 日付の日末残高の表 (今日・昨日は計算)、昨日までの残高の記録 (スナップショット)・削除  |
| `/settings`                | 口座・カテゴリの追加・名前変更・無効化                                                       |
| `/export/assets.csv`       | 資産推移 (全期間の月末時点の口座別残高と合計) の CSV                                         |
| `/export/transactions.csv` | 収支 (振替を含む全取引) の CSV                                                               |

残高は「基準日以前で最新のスナップショット + それより後の取引の合計」で求める。

## application

UI は Hono の JSX を SSR するだけで、クライアントで動く JavaScript は無い。更新はすべて form の POST で行い、303 でリダイレクトする (PRG)。

ハンドラーは Hono の `defineHandler` で定義し、パス・クエリ・フォームを zod で検証する。検証済みの値は型付きでハンドラーの引数に渡る。不正なパス (`:id`) は 400、不正なクエリは指定がないものとして扱い、フォームの誤りは入力値とエラーを付けてページを 422 で再表示する。

```
app/
├── index.ts              # Worker のエントリーポイント
├── http/
│   ├── app.ts            # ミドルウェアと全エンドポイントの一覧
│   ├── factory.ts        # AppEnv の型が付いた defineHandler・defineMiddleware
│   ├── handlers/         # 1 エンドポイント 1 ファイル。画面とフォームは page/、CSV は export/ に置く。共通の処理は shared.tsx
│   ├── middleware/       # 認証 (Cloudflare Access)・レート制限
│   └── views/
│       ├── layout.tsx
│       ├── global.css    # デザイントークン・要素のスタイル・全 CSS の @import
│       ├── components/   # UI 部品 (Button・Input・Select など)・SVG のグラフなど
│       └── pages/        # ページ (props を受け取って表示するだけ)
├── models/<entity>/      # スキーマ・型・計算と、D1 へのクエリ (repository.ts)
├── lib/                  # 日付・金額・CSV・入力の検証などの共通の関数とスキーマ
└── testing/              # テスト用のヘルパー
```

スタイルは素の CSS で、コンポーネント・ページと同じ場所に `*.css` として置き、`@scope` でルートのクラスの中に閉じる。複数の場所で使うクラスは `components/ui.css` にまとめる。input・select・button は要素を直接書かず、`components/` の `Button`・`Input`・`TextInput`・`Select`・`Radio` を使う (高さは `--control-height` でそろえる)。`global.css` がすべての CSS を `@import` し、`layout.tsx` が `<link>` で読み込む。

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
