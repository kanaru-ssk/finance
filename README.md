# finance

個人の収支・資産管理用アプリケーション

## infrastructure

| component      | service            |
| -------------- | ------------------ |
| database       | Cloudflare D1      |
| application    | Cloudflare Workers |
| authentication | Cloudflare Access  |

## database

[db/schema.sql](db/schema.sql)

## development

```sh
# ローカル起動
npm ci
npm run db:migrate:local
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
