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

スキーマを変更するときは `db/schema.sql` を編集し、同じ変更を `npm run db:new <name>` で作ったマイグレーションに書く。
マイグレーションを全て適用した結果が `db/schema.sql` と一致することはテスト（[test/schema.test.ts](test/schema.test.ts)）で確認している。

## authentication

Worker 単位の Cloudflare Access で保護する（ダッシュボード: Workers & Pages > finance > Access > All traffic）。

- Worker は `ctx.access` で認証済みかを判定し、無ければ 403 を返す（JWT はランタイムが検証済み）
- 認証済みメールアドレスで `users` を検索し、無ければ作成する
- ローカルでは `cloudflare.config.ts` の `access.dev` が認証済みユーザーを再現する

## development

Node.js 22.18 以上が必要（テストで `cloudflare.config.ts` を読み込むため）。

```sh
npm ci
npm run db:migrate:local  # ローカルの D1 にマイグレーションを適用
npm run dev               # http://localhost:5173
```

ローカルの D1 などの状態は `.cloudflare/state` に保存される。

| command         | 内容                                                |
| --------------- | --------------------------------------------------- |
| `npm run dev`   | 開発サーバーを起動                                  |
| `npm test`      | テストを watch モードで実行（`-- run` で 1 回だけ） |
| `npm run check` | 型生成、フォーマット・lint・型チェック              |
| `npm run fix`   | `check` に加えてフォーマット・lint を自動修正       |

## test

[Vitest](https://vitest.dev/) と [@cloudflare/vitest-plugin](https://developers.cloudflare.com/workers/testing/vitest-integration/) で、テストを Workers ランタイム上で実行する（設定は [vitest.config.ts](vitest.config.ts)）。

- Worker の設定は `cloudflare.config.ts` から読み込み、D1 はローカルのものを使う（本番には接続しない）
- 各テストファイルの開始時に `db/migrations` を適用する（[test/setup.ts](test/setup.ts)）
- Access の認証は `ctx.access` を差し込んで再現する（[test/auth.test.ts](test/auth.test.ts)）

## deployment

GitHub Actions（[test.yaml](.github/workflows/test.yaml)、[deploy.yaml](.github/workflows/deploy.yaml)）で実行する。

- test: PR と deploy から実行。`npm run check`、テスト、ビルド、デプロイの dry run
- deploy: main への push で実行。test が通ったら D1 マイグレーション（remote）、ビルドしてデプロイ
- リポジトリシークレット `CLOUDFLARE_API_TOKEN` が必要
