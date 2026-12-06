const yen = new Intl.NumberFormat("ja-JP");

/** 1234567 → "1,234,567" */
export function formatAmount(amount: number): string {
  return yen.format(amount);
}

/** 1234567 → "¥1,234,567" / -500 → "-¥500" */
export function formatYen(amount: number): string {
  return `${amount < 0 ? "-" : ""}¥${yen.format(Math.abs(amount))}`;
}

/** グラフの軸用の短い表記 */
export function formatCompactYen(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  if (abs >= 100_000_000) return `${sign}${trim(abs / 100_000_000)}億`;
  if (abs >= 10_000) return `${sign}${trim(abs / 10_000)}万`;
  return `${sign}${yen.format(abs)}`;
}

function trim(n: number): string {
  return String(Math.round(n * 10) / 10);
}
