import { formatYen } from "../../../lib/format.ts";

/** 金額。sign を付けると正負で色を変える */
export function Amount({ value, sign = false }: { value: number; sign?: boolean }) {
  const data = sign ? (value > 0 ? "positive" : value < 0 ? "negative" : undefined) : undefined;
  return (
    <span class="amount" data-sign={data}>
      {formatYen(value)}
    </span>
  );
}
