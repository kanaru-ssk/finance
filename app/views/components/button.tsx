import type { Child } from "hono/jsx";
import styles from "./button.module.css";

type Props = {
  children: Child;
  /** secondary: 枠付き / primary: 主要な操作 / danger: 削除 / text: リンクの見た目 */
  variant?: "secondary" | "primary" | "danger" | "text";
  /** 指定すると <a> で描画する */
  href?: string;
  type?: "submit" | "button";
};

/** ボタン。href を付けるとボタンの見た目のリンクになる */
export function Button({ children, variant = "secondary", href, type = "submit" }: Props) {
  const cls = variant === "secondary" ? styles.button : `${styles.button} ${styles[variant]}`;
  return href ? (
    <a class={cls} href={href}>
      {children}
    </a>
  ) : (
    <button type={type} class={cls}>
      {children}
    </button>
  );
}
