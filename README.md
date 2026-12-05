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

GitHub Actions（[test.yaml](.github/workflows/test.yaml)、[deploy.yaml](.github/workflows/deploy.yaml)）で実行する。

- test: PR と deploy から実行。`npm run check`、ビルド、デプロイの dry run
- deploy: main への push で実行。test のビルド成果物を使い、D1 マイグレーション（remote）、デプロイ
- リポジトリシークレット `CLOUDFLARE_API_TOKEN` が必要
