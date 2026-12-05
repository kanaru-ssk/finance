# finance

個人の収支・資産管理用アプリケーション

| component      | service            |
| -------------- | ------------------ |
| database       | Cloudflare D1      |
| application    | Cloudflare Workers |
| authentication | Cloudflare Access  |

## development

Node.js 26 を使う。

```sh
npm ci
npm run db:migrate:local
npm run dev  # http://localhost:5173
```

`npm run check` で型生成・フォーマット・lint・型チェック、`npm test` でテストを実行する（`npm run fix` は自動修正付きの check）。

## database

スキーマは [db/schema.sql](db/schema.sql) で設計し、同じ変更を `npm run db:new <name>` で作ったマイグレーションに書く。両者の一致はテストで確認している。

デプロイはマイグレーションの適用後にコードを反映するため、その間は新しいスキーマで古いコードが動く。

- マイグレーションは古いコードのまま動く変更にする
- 列・テーブルの削除や名前の変更は 2 回のリリースに分ける（追加して切り替え → 削除）
- 適用済みのマイグレーションは編集しない

### 復元

D1 の Time Travel で過去の時点に戻せる（Free は 7 日、Paid は 30 日）。その時点以降の書き込みは失われ、Worker は戻らない。

```sh
npm run db:bookmark                          # 危険な操作の前に控えておく
npm run db:restore -- --bookmark <bookmark>
npm run db:restore -- --timestamp 2026-12-01T00:00:00+09:00
```

## authentication

Worker 単位の Cloudflare Access で保護する（Workers & Pages > finance > Access）。ローカルでは `cloudflare.config.ts` の `access.dev` が認証済みユーザーを再現する。

## deployment

- test: PR ごとに check、テスト、ビルド、デプロイの dry run を実行する
- deploy: リリースの公開で test、D1 マイグレーション、デプロイを実行する。リポジトリシークレット `CLOUDFLARE_API_TOKEN` が必要

```sh
gh release create <tag> --target main --generate-notes
```

## dependencies

- Dependabot が npm と GitHub Actions を毎日確認する。minor・patch は 1 つの PR にまとめて自動マージし、major は手動でマージする
  - リポジトリ設定の Allow auto-merge と、main のルールセットで `test` を必須チェックにしておく
- 公開から 3 日経っていないバージョンは使わない（`.npmrc` の `min-release-age`、Dependabot の `cooldown`）
- インストールスクリプトは実行しない。必要なものだけ `npm install-scripts approve` で許可する

### actions.lock

[actions.lock](.github/workflows/actions.lock) は Action のコミットを固定する。手で編集せず [gh-actions-lock](https://github.com/github/gh-actions-lock) で生成する。Action は `@v7.0.1` のように完全なタグで指定する。

```sh
gh actions-lock                # uses: を変更したら実行してコミットする
gh actions-lock --verify-local # 確認のみ
```
