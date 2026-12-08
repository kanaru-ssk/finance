# AGENTS.md

個人の収支・資産管理アプリ。Cloudflare Workers + D1 で動く [Hono](https://hono.dev) アプリで、UI は Hono の JSX の SSR のみ (クライアントの JavaScript は無い)。構成と設計方針は [README.md](README.md) を参照。

- アプリは `app/index.ts` (default export)。`cloudflare.config.ts` が Worker のエントリーポイントとして宣言し、Vite (`@cloudflare/vite-plugin`) がビルドする。
- DB のスキーマの正は `db/schema.sql`。変更するときは `npm run db:new <name>` でマイグレーションを作り、`db/schema.sql` にも同じ変更を反映する (一致しているかは `test/schema.test.ts` が確認する)。

## Run

- `npm ci`
- `npm run check` で整形・lint・型チェック、`npm test` でテスト。変更したら両方を通す。`npm run fix` で自動修正できる。
- `npm run dev` (`cf dev`) は人が使うもの。作業の確認のために起動しない。動作は Hono CLI で確認する (下記)。
- `npm run deploy` や `db:migrate:remote`・`db:restore` は本番に触れるので、頼まれない限り実行しない。

## Cloudflare

- `cf` CLI を使う。wrangler の設定ファイルは追加しない。
- `cf` はベータ版。まず `npx cf --help` を実行する (`cf cli search` でコマンドを探せる)。
- バインディングは `cloudflare.config.ts` で `cf/config` の `bindings` を使って宣言する。変更したら `npm run check` (`.cloudflare/types` を再生成する) を実行し、生成された `Env` 型を使う。バインディングの型を手で書かない。
- Cloudflare のリソース (D1 など) の作成や ID の設定は、頼まれない限りしない。
- 認証は Cloudflare Access。ローカルでは `cloudflare.config.ts` の `access.dev` の ID でログインした扱いになる。

## Hono CLI

まず `npx hono --help` を実行する。開発サーバーの代わりに Hono CLI で動作を確認する。

- 初回は `npm run db:migrate:local` (必要なら `npm run db:seed:local`) でローカルの D1 を用意する。
- `npx hono request <path>` や `npx hono batch -` は Vite を通してアプリを動かすので、`c.env` にローカルのバインディングが入る。
- `csrf()` を使っているので、フォームの POST にはブラウザと同じ `sec-fetch-site: same-origin` ヘッダーを付ける (`hono request -H 'sec-fetch-site: same-origin'`、batch では `"headers": {"sec-fetch-site": "same-origin"}`)。
- `hono routes`・`hono diff` などアプリのファイルを直接ビルドするコマンドは、CSS Modules を読み込めないため使えない。ルートの一覧は `app/index.ts` を読む。

## Docs

https://hono.dev/llms.txt でページを探し、`Accept: text/markdown` ヘッダーを付けて取得する (例: `curl -H "Accept: text/markdown" https://hono.dev/docs/guides/best-practices`)。

Cloudflare (バインディング、`cf` CLI、Workers の API) は https://developers.cloudflare.com/llms.txt から始める。こちらのページも `Accept: text/markdown` で Markdown を返す。
