import { raw } from "hono/html";
import type { Child } from "hono/jsx";

const NAV = [
  { href: "/", label: "ダッシュボード" },
  { href: "/transactions", label: "取引" },
  { href: "/balances", label: "残高" },
  { href: "/reports", label: "レポート" },
  { href: "/accounts", label: "口座" },
  { href: "/categories", label: "カテゴリ" },
] as const;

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
          <link rel="stylesheet" href="/style.css" />
        </head>
        <body>
          <header class="site">
            <div class="inner">
              <a class="brand" href="/">
                finance
              </a>
              <nav>
                {NAV.map((n) => (
                  <a href={n.href} aria-current={n === current ? "page" : undefined}>
                    {n.label}
                  </a>
                ))}
              </nav>
            </div>
          </header>
          <main>{children}</main>
        </body>
      </html>
    </>
  );
}
