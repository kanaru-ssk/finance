import { raw } from "hono/html";
import type { Child } from "hono/jsx";
import styles from "./layout.module.css";

const NAV = [
  { href: "/", label: "ダッシュボード" },
  { href: "/transactions", label: "取引" },
  { href: "/balances", label: "残高" },
  { href: "/reports", label: "レポート" },
  { href: "/accounts", label: "口座" },
  { href: "/categories", label: "カテゴリ" },
] as const;

/**
 * ビルドでは styles.ts から読み込む CSS がまとめられ、Workers Assets の /style.css になる。
 * 開発中はまとめたファイルが無いので、Vite が配信する CSS を styles.ts と同じ順で読み込む
 */
const STYLESHEETS = import.meta.env.DEV
  ? [
      ...new Set([
        "./global.css",
        "./components/ui.module.css",
        ...Object.keys(import.meta.glob("./**/*.module.css")),
      ]),
    ].map((p) => `/app/views/${p.slice("./".length)}`)
  : ["/style.css"];

type Props = { title: string; path: string; children: Child };

export function Layout({ title, path, children }: Props) {
  const current = NAV.filter((n) => (n.href === "/" ? path === "/" : path.startsWith(n.href))).at(
    -1,
  );
  return (
    <>
      {raw("<!DOCTYPE html>")}
      <html lang="ja">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>{`${title} | finance`}</title>
          {STYLESHEETS.map((href) => (
            <link rel="stylesheet" href={href} />
          ))}
        </head>
        <body>
          <header class={styles.header}>
            <div class={styles.inner}>
              <a class={styles.brand} href="/">
                finance
              </a>
              <nav class={styles.nav}>
                {NAV.map((n) => (
                  <a href={n.href} aria-current={n === current ? "page" : undefined}>
                    {n.label}
                  </a>
                ))}
              </nav>
            </div>
          </header>
          <main class={styles.main}>{children}</main>
        </body>
      </html>
    </>
  );
}
