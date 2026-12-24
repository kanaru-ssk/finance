import { raw } from "hono/html";
import type { Child } from "hono/jsx";
import globalHref from "./global.css?url";

/** ダッシュボードへはロゴから移動する */
const NAV = [
  { href: "/transactions", label: "取引" },
  { href: "/balances", label: "残高" },
  { href: "/settings", label: "設定" },
] as const;

type Props = { title: string; path: string; children: Child };

export function Layout({ title, path, children }: Props) {
  const current = NAV.find((n) => path.startsWith(n.href));
  return (
    <>
      {raw("<!DOCTYPE html>")}
      <html lang="ja">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>{`${title} | finance`}</title>
          <link rel="stylesheet" href={globalHref} />
        </head>
        <body class="layout">
          <header class="header">
            <div class="inner">
              <a class="brand" href="/">
                finance
              </a>
              <nav class="nav">
                {NAV.map((n) => (
                  <a href={n.href} aria-current={n === current ? "page" : undefined}>
                    {n.label}
                  </a>
                ))}
              </nav>
            </div>
          </header>
          <main class="main">{children}</main>
        </body>
      </html>
    </>
  );
}
