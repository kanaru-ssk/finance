import { formatCompactYen, formatYen } from "../../lib/format.ts";
import ui from "./ui.module.css";
import styles from "./charts.module.css";

const WIDTH = 720;
const HEIGHT = 240;
const PAD = { top: 12, right: 12, bottom: 28, left: 56 };
const PLOT_W = WIDTH - PAD.left - PAD.right;
const PLOT_H = HEIGHT - PAD.top - PAD.bottom;

/** 0 を含む、きりの良い目盛り */
function ticks(min: number, max: number, count = 5): number[] {
  const lo = Math.min(0, min);
  const hi = Math.max(0, max);
  const span = hi - lo || 1;
  const raw = span / count;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((s) => s >= raw)!;
  const result: number[] = [];
  for (let v = Math.floor(lo / step) * step; v <= hi + step * 1e-9; v += step) {
    result.push(Math.round(v));
  }
  if (result.at(-1)! < hi) result.push(result.at(-1)! + step);
  return result;
}

function scale(domain: number[]) {
  const lo = domain[0]!;
  const hi = domain.at(-1)!;
  return (v: number) => PAD.top + PLOT_H - ((v - lo) / (hi - lo || 1)) * PLOT_H;
}

/** x 軸のラベルは多すぎないよう間引く */
function labelEvery(n: number): number {
  return Math.max(1, Math.ceil(n / 12));
}

function YAxis({ values, y }: { values: number[]; y: (v: number) => number }) {
  return (
    <g>
      {values.map((v) => (
        <g>
          <line
            class={v === 0 ? styles.zeroLine : styles.gridLine}
            x1={PAD.left}
            x2={WIDTH - PAD.right}
            y1={y(v)}
            y2={y(v)}
          />
          <text x={PAD.left - 6} y={y(v) + 4} text-anchor="end">
            {formatCompactYen(v)}
          </text>
        </g>
      ))}
    </g>
  );
}

function shortMonth(month: string, i: number): string {
  // 年が変わる所と先頭だけ年を出す
  return i === 0 || month.endsWith("-01") ? month.replace("-", "/") : `${Number(month.slice(5))}月`;
}

type LinePoint = { label: string; value: number };

/** 1 系列の折れ線。各点の <title> がホバー時のツールチップになる */
export function LineChart({ points, title }: { points: LinePoint[]; title: string }) {
  if (points.length === 0) return <p class={ui.muted}>データがありません</p>;
  const values = points.map((p) => p.value);
  const yTicks = ticks(Math.min(...values), Math.max(...values));
  const y = scale(yTicks);
  const step = points.length > 1 ? PLOT_W / (points.length - 1) : 0;
  const x = (i: number) => PAD.left + (points.length > 1 ? i * step : PLOT_W / 2);
  const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${x(i)},${y(p.value)}`).join(" ");
  const every = labelEvery(points.length);
  const hitW = points.length > 1 ? step : PLOT_W;

  return (
    <svg class={styles.chart} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={title}>
      <YAxis values={yTicks} y={y} />
      <path
        d={path}
        fill="none"
        stroke="var(--series-1)"
        stroke-width="2"
        stroke-linejoin="round"
      />
      {points.map((p, i) => (
        <g>
          {(i % every === 0 || i === points.length - 1) && (
            <text x={x(i)} y={HEIGHT - 8} text-anchor="middle">
              {shortMonth(p.label, i)}
            </text>
          )}
          <circle
            cx={x(i)}
            cy={y(p.value)}
            r="4"
            fill="var(--series-1)"
            stroke="var(--surface)"
            stroke-width="2"
          />
          <rect class={styles.hit} x={x(i) - hitW / 2} y={PAD.top} width={hitW} height={PLOT_H}>
            <title>{`${p.label}: ${formatYen(p.value)}`}</title>
          </rect>
        </g>
      ))}
    </svg>
  );
}

type FlowPoint = { label: string; income: number; expense: number };

/** 月ごとの収入・支出を並べた棒グラフ (支出は絶対値で表示) */
export function IncomeExpenseChart({ points, title }: { points: FlowPoint[]; title: string }) {
  if (points.length === 0) return <p class={ui.muted}>データがありません</p>;
  const max = Math.max(...points.flatMap((p) => [p.income, -p.expense]));
  const yTicks = ticks(0, max);
  const y = scale(yTicks);
  const band = PLOT_W / points.length;
  const barW = Math.max(2, Math.min(24, (band - 8) / 2));
  const every = labelEvery(points.length);
  const bar = (x: number, v: number, color: string) => {
    const h = Math.max(0, y(0) - y(v));
    if (h === 0) return null;
    // データ側の端だけ角を丸める
    const r = Math.min(4, h, barW / 2);
    const top = y(v);
    const d = `M${x},${y(0)} V${top + r} Q${x},${top} ${x + r},${top} H${x + barW - r} Q${x + barW},${top} ${x + barW},${top + r} V${y(0)} Z`;
    return <path d={d} fill={color} />;
  };

  return (
    <>
      <div class={styles.legend}>
        <span style="--swatch: var(--series-1)">収入</span>
        <span style="--swatch: var(--series-2)">支出</span>
      </div>
      <svg class={styles.chart} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label={title}>
        <YAxis values={yTicks} y={y} />
        {points.map((p, i) => {
          const cx = PAD.left + band * i + band / 2;
          return (
            <g>
              {bar(cx - barW - 1, p.income, "var(--series-1)")}
              {bar(cx + 1, -p.expense, "var(--series-2)")}
              {(i % every === 0 || i === points.length - 1) && (
                <text x={cx} y={HEIGHT - 8} text-anchor="middle">
                  {shortMonth(p.label, i)}
                </text>
              )}
              <rect class={styles.hit} x={cx - band / 2} y={PAD.top} width={band} height={PLOT_H}>
                <title>
                  {`${p.label}\n収入: ${formatYen(p.income)}\n支出: ${formatYen(-p.expense)}\n収支: ${formatYen(p.income + p.expense)}`}
                </title>
              </rect>
            </g>
          );
        })}
      </svg>
    </>
  );
}
