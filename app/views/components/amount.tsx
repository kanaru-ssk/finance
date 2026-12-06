import { formatYen } from "../../lib/format.ts";

/** 金額。sign を付けると正負で色を変える */
export function Amount({ value, sign = false }: { value: number; sign?: boolean }) {
  const cls = sign ? (value > 0 ? "pos" : value < 0 ? "neg" : undefined) : undefined;
  return <span class={cls}>{formatYen(value)}</span>;
}
