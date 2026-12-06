import { formatYen } from "../../lib/format.ts";
import styles from "./amount.module.css";

/** 金額。sign を付けると正負で色を変える */
export function Amount({ value, sign = false }: { value: number; sign?: boolean }) {
  const cls = sign ? (value > 0 ? styles.pos : value < 0 ? styles.neg : undefined) : undefined;
  return <span class={cls}>{formatYen(value)}</span>;
}
