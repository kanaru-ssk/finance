const yen = new Intl.NumberFormat("ja-JP");

/** 1234567 → "1,234,567" */
export function formatAmount(amount: number): string {
  return yen.format(amount);
}

/** 1234567 → "¥1,234,567" / -500 → "-¥500" */
export function formatYen(amount: number): string {
  return `${amount < 0 ? "-" : ""}¥${yen.format(Math.abs(amount))}`;
}

/** グラフの軸用の短い表記。丸めた結果で単位を選ぶので "10000万" にはならず "1億" になる */
export function formatCompactYen(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount < 0 ? "-" : "";
  const man = round1(abs / 10_000);
  if (man >= 10_000) return `${sign}${round1(abs / 100_000_000)}億`;
  if (abs >= 10_000) return `${sign}${man}万`;
  return `${sign}${yen.format(abs)}`;
}

/** 小数第 1 位に丸める */
function round1(n: number): number {
  return Math.round(n * 10) / 10;
}
