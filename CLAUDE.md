# CLAUDE.md

構成と設計方針は [README.md](README.md) を参照。

- 確認は `npm run check` と `npm test`。どちらも `.cloudflare/types` (`Env` 型) を再生成するので、バインディングの型は手で書かない。
- `npm run dev` は起動しない。動作は Hono CLI (`npx hono request` / `npx hono batch`) で確認する。
- `deploy`・`db:migrate:remote`・`db:restore` は本番に触れるので、頼まれない限り実行しない。
- `cf` CLI を使う。wrangler の設定ファイルは追加しない。
- スキーマを変えるときは `npm run db:new <name>` のマイグレーションと `db/schema.sql` の両方を更新する (`db/schema.test.ts` が一致を確認する)。適用済みのマイグレーションは変更しない。
- コメントには、コードから読み取れない理由や制約だけを書く。

## Hono CLI

- 先に `npm run db:migrate:local` でローカルの D1 を用意する。未適用だと 500 になる。
- `csrf()` があるので、POST には `sec-fetch-site: same-origin` ヘッダーが必要 (無いと 403)。batch では `"headers": {"sec-fetch-site": "same-origin"}`。
- 認証 (Cloudflare Access) はローカルでは `cloudflare.config.ts` の `access.dev` の ID で通る。
- `hono routes`・`hono diff` は CSS Modules を読めず失敗する。ルートは `app/http/app.ts` を読む。
