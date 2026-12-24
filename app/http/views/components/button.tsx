import type { Child } from "hono/jsx";

type Props = {
  children: Child;
  /** text: リンクの見た目 */
  variant?: "default" | "primary" | "danger" | "text";
  /** 指定すると <a> で描画する */
  href?: string;
  type?: "submit" | "button";
};

/** ボタン。href を付けるとボタンの見た目のリンクになる */
export function Button({ children, variant = "default", href, type = "submit" }: Props) {
  const data = variant === "default" ? undefined : variant;
  return href ? (
    <a class="button" data-variant={data} href={href}>
      {children}
    </a>
  ) : (
    <button type={type} class="button" data-variant={data}>
      {children}
    </button>
  );
}
