# finance

個人の収支・資産管理用アプリケーション

## infrastructure

| component      | service            |
| -------------- | ------------------ |
| database       | Cloudflare D1      |
| application    | Cloudflare Workers |
| authentication | Cloudflare Access  |

## database

- [db/schema.sql](db/schema.sql): スキーマ設計（正）
- [db/migrations](db/migrations): DB への反映用マイグレーション

## authentication

Worker 単位の Cloudflare Access で保護する（ダッシュボード: Workers & Pages > finance > Access > All traffic）。

- Worker は `ctx.access` で認証済みかを判定し、無ければ 403 を返す（JWT はランタイムが検証済み）
- 認証済みメールアドレスで `users` を検索し、無ければ作成する
- ローカルでは `cloudflare.config.ts` の `access.dev` が認証済みユーザーを再現する

## deployment

GitHub Actions（[.github/workflows/ci.yml](.github/workflows/ci.yml)）で実行する。

- PR / main への push: `npm run check`、ビルド、デプロイの dry run
- main への push: 上記に続けて D1 マイグレーション（remote）、デプロイ
- リポジトリシークレット `CLOUDFLARE_API_TOKEN` が必要
