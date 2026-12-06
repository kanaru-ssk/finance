import { raw } from "hono/html";
import type { Child } from "hono/jsx";
import uiCss from "./components/ui.module.css?inline";
import globalCss from "./global.css?inline";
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
 * CSS はすべて <style> に埋め込む。?inline で読み込んだ CSS Modules も、
 * クラス名は通常の import と同じになる。global.css → ui.module.css → 他の順に並べる
 */
const CSS = [
  globalCss,
  uiCss,
  ...Object.entries(
    import.meta.glob<string>("./**/*.module.css", {
      query: "?inline",
      import: "default",
      eager: true,
    }),
  )
    .filter(([path]) => path !== "./components/ui.module.css")
    .map(([, css]) => css),
].join("");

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
          <style>{raw(CSS)}</style>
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
