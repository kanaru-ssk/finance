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
- D1 の ID は `package.json` の `config.d1DatabaseId` にだけ書き、npm scripts と `cloudflare.config.ts` はそこから読む

スキーマを変更するときは `db/schema.sql` を編集し、同じ変更を `npm run db:new <name>` で作ったマイグレーションに書く。
マイグレーションを全て適用した結果が `db/schema.sql` と一致することはテスト（[test/schema.test.ts](test/schema.test.ts)）で確認している。
既存データを移し替えるマイグレーションは、移行結果をテスト（[test/migrations.test.ts](test/migrations.test.ts)）で確認する。

### マイグレーションの運用

デプロイはマイグレーション（remote）を適用してから新しいコードを反映するため、その間は新しいスキーマで古いコードが動く。

- マイグレーションは古いコードのまま動く変更（列・テーブル・インデックスの追加など）にする
- 列・テーブルの削除や名前の変更は 2 回のリリースに分ける
  1. 新しい列・テーブルを追加し、コードを新しい方だけを使うように切り替える
  2. 古いコードが動いていないことを確認してから、古い列・テーブルを削除する
- 適用済みのマイグレーションは編集しない。修正は新しいマイグレーションで行う

### D1 の復元

マイグレーションやデータ操作を誤った場合は、D1 の Time Travel で過去の時点に戻す（保持期間は Workers Free で 7 日、Paid で 30 日）。
復元するとその時点以降の書き込みは全て失われる。

```sh
# 危険な操作の前に、現在のブックマークを控えておく
npm run db:bookmark

# 控えたブックマーク、または時刻（ISO 8601）を指定して復元する
npm run db:restore -- --bookmark <bookmark>
npm run db:restore -- --timestamp 2026-12-01T00:00:00+09:00
```

復元はコードを戻さないため、必要ならダッシュボード（Workers & Pages > finance > Deployments）で Worker も以前のバージョンにロールバックする。

## authentication

Worker 単位の Cloudflare Access で保護する（ダッシュボード: Workers & Pages > finance > Access > All traffic）。

- Worker は `ctx.access` で認証済みかを判定し、無ければ 403 を返す（JWT はランタイムが検証済み）
- 認証済みメールアドレスで `users` を検索し、無ければ作成する
- ローカルでは `cloudflare.config.ts` の `access.dev` が認証済みユーザーを再現する

## development

Node.js 26（CI と同じ）を使う。

```sh
npm ci
npm run db:migrate:local  # ローカルの D1 にマイグレーションを適用
npm run dev               # http://localhost:5173
```

ローカルの D1 などの状態は `.cloudflare/state` に保存される。

| command         | 内容                                          |
| --------------- | --------------------------------------------- |
| `npm run dev`   | 開発サーバーを起動                            |
| `npm test`      | テストを実行                                  |
| `npm run check` | 型生成、フォーマット・lint・型チェック        |
| `npm run fix`   | `check` に加えてフォーマット・lint を自動修正 |

## test

[Vitest](https://vitest.dev/) と [@cloudflare/vitest-plugin](https://developers.cloudflare.com/workers/testing/vitest-integration/) で、テストを Workers ランタイム上で実行する（設定は [vitest.config.ts](vitest.config.ts)）。

- Worker の設定は `cloudflare.config.ts` から読み込み、D1 はローカルのものを使う（本番には接続しない）
- 各テストファイルの開始時に `db/migrations` を適用する（[test/setup.ts](test/setup.ts)）
- Access の認証は `ctx.access` を差し込んで再現する（[test/auth.test.ts](test/auth.test.ts)）

## dependencies

- バージョンは全て `^` で指定し、minor・patch は範囲内で更新できるようにする
- [Dependabot](.github/dependabot.yml) が npm と GitHub Actions を毎日確認する。minor・patch は 1 つの PR にまとめ、major は個別の PR になる
- minor・patch の PR は [dependabot-auto-merge.yaml](.github/workflows/dependabot-auto-merge.yaml) が自動マージを設定し、test が通ると main にマージされる。major は手動でマージする
  - リポジトリ設定 Settings > General > Allow auto-merge を有効にする
- サプライチェーン対策
  - 公開から 3 日経っていないバージョンは使わない（[.npmrc](.npmrc) の `min-release-age`、Dependabot の `cooldown`）
  - 依存パッケージのインストールスクリプトは実行しない（npm 11 の既定）。必要なものだけ `npm install-scripts approve` で `package.json` の `allowScripts` に追加する

## deployment

GitHub Actions（[test.yaml](.github/workflows/test.yaml)、[deploy.yaml](.github/workflows/deploy.yaml)）で実行する。

- test: PR と deploy から実行。`npm run check`、テスト、ビルド、デプロイの dry run
- deploy: リリースを公開したときに実行。test が通ったら D1 マイグレーション（remote）、ビルドしてデプロイ
  - GitHub の Releases で main を対象にタグを作成してリリースを公開する（例: `gh release create <tag> --target main --generate-notes`）
- リポジトリシークレット `CLOUDFLARE_API_TOKEN` が必要

### actions.lock

[.github/workflows/actions.lock](.github/workflows/actions.lock) はワークフローが使う Action のコミットを固定するロックファイル。記載の無い Action は実行できず、記載されたコミットが実行される。手で編集せず、[gh-actions-lock](https://github.com/github/gh-actions-lock) で生成する。

```sh
gh extension install github/gh-actions-lock  # 初回のみ

gh actions-lock                # ワークフローの追加・削除や uses: を変更したら実行してコミットする
gh actions-lock --verify-local # lockfile が全ての uses: を含むか確認する
```

- Action のバージョンは `actions/checkout@v7.0.1` のように完全なタグで指定する（`v7` のような動くタグにしない）
- Dependabot が Action を更新する PR では lockfile も一緒に更新される
