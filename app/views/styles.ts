/** 外部ライブラリを使わず、/style.css として配信する */
export const css = `
:root {
  color-scheme: light dark;
  --bg: #f6f6f4;
  --surface: #ffffff;
  --text: #191919;
  --text-2: #666666;
  --border: #e2e2de;
  --grid: #ececea;
  --accent: #257de0;
  --accent-text: #ffffff;
  --positive: #008a17;
  --negative: #d03a3b;
  --error-bg: #fdeceb;
  --series-1: #257de0;
  --series-2: #f47230;
  --radius: 8px;
  font-family: system-ui, -apple-system, "Hiragino Sans", "Noto Sans JP", sans-serif;
  font-size: 15px;
  line-height: 1.6;
}
@media (prefers-color-scheme: dark) {
  :root {
    --bg: #111111;
    --surface: #191919;
    --text: #efefef;
    --text-2: #9c9c9c;
    --border: #333333;
    --grid: #2a2a2a;
    --accent: #338ced;
    --positive: #3cc054;
    --negative: #eb6263;
    --error-bg: #3a1d1d;
    --series-1: #338ced;
    --series-2: #e76624;
  }
}
* { box-sizing: border-box; }
body { margin: 0; background: var(--bg); color: var(--text); }
a { color: var(--accent); }
header.site { background: var(--surface); border-bottom: 1px solid var(--border); }
header.site .inner { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 20px; max-width: 1080px; margin: 0 auto; padding: 10px 16px; }
header.site .brand { font-weight: 700; color: var(--text); text-decoration: none; }
header.site nav { display: flex; flex-wrap: wrap; gap: 4px; }
header.site nav a { color: var(--text-2); text-decoration: none; padding: 4px 10px; border-radius: 6px; }
header.site nav a[aria-current="page"] { color: var(--text); background: var(--bg); font-weight: 600; }
main { max-width: 1080px; margin: 0 auto; padding: 20px 16px 48px; }
h1 { font-size: 1.4rem; margin: 0 0 16px; }
h2 { font-size: 1.1rem; margin: 0 0 12px; }
.card { background: var(--surface); border: 1px solid var(--border); border-radius: var(--radius); padding: 16px; margin-bottom: 16px; overflow-x: auto; }
.grid { display: grid; gap: 16px; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); }
.grid > .card { margin-bottom: 0; }
.stack { display: flex; flex-direction: column; gap: 16px; }
.row { display: flex; flex-wrap: wrap; align-items: end; gap: 8px 12px; }
.spread { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 12px; }
.spread h1, .spread h2 { margin: 0; }
.muted { color: var(--text-2); }
.small { font-size: 0.85rem; }
.hero { font-size: 2rem; font-weight: 700; font-variant-numeric: tabular-nums; }
.stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(140px, 1fr)); gap: 12px; }
.stat .label { color: var(--text-2); font-size: 0.85rem; }
.stat .value { font-size: 1.25rem; font-weight: 600; font-variant-numeric: tabular-nums; }
table { width: 100%; border-collapse: collapse; }
th, td { padding: 6px 8px; border-bottom: 1px solid var(--border); text-align: left; white-space: nowrap; }
th { color: var(--text-2); font-weight: 600; font-size: 0.85rem; }
td.wrap { white-space: normal; }
.num { text-align: right; font-variant-numeric: tabular-nums; }
.pos { color: var(--positive); }
.neg { color: var(--negative); }
tr.disabled td { color: var(--text-2); }
tfoot td { font-weight: 600; }
label { display: flex; flex-direction: column; gap: 2px; font-size: 0.85rem; color: var(--text-2); }
label.inline { flex-direction: row; align-items: center; gap: 6px; color: var(--text); font-size: 1rem; }
input, select, button { font: inherit; }
input:not([type="radio"]), select { padding: 6px 8px; border: 1px solid var(--border); border-radius: 6px; background: var(--surface); color: var(--text); min-width: 0; }
input[aria-invalid="true"], select[aria-invalid="true"] { border-color: var(--negative); }
fieldset { border: 0; padding: 0; margin: 0; display: flex; gap: 16px; }
form.stacked { display: flex; flex-direction: column; gap: 12px; max-width: 480px; }
button, .button { display: inline-block; padding: 6px 14px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text); cursor: pointer; text-decoration: none; }
button.primary, .button.primary { background: var(--accent); border-color: var(--accent); color: var(--accent-text); }
button.danger { color: var(--negative); }
button.link { border: 0; background: none; color: var(--accent); padding: 0; text-decoration: underline; }
.actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.actions form { display: inline; }
details.confirm { display: inline-block; }
details.confirm summary { cursor: pointer; color: var(--negative); list-style: none; }
details.confirm summary::-webkit-details-marker { display: none; }
details.confirm[open] form { display: flex; gap: 6px; align-items: center; margin-top: 4px; }
.error { color: var(--negative); font-size: 0.85rem; }
.alert { background: var(--error-bg); color: var(--negative); padding: 8px 12px; border-radius: 6px; margin-bottom: 12px; }
.badge { display: inline-block; font-size: 0.75rem; padding: 0 6px; border-radius: 4px; border: 1px solid var(--border); color: var(--text-2); margin-left: 6px; }
.pager { display: flex; align-items: center; gap: 12px; }
.chart { width: 100%; height: auto; display: block; }
.chart text { fill: var(--text-2); font-size: 11px; }
.chart .grid-line { stroke: var(--grid); stroke-width: 1; }
.chart .zero-line { stroke: var(--text-2); stroke-width: 1; }
.chart .hit { fill: transparent; }
.chart .hit:hover { fill: var(--text-2); fill-opacity: 0.08; }
.legend { display: flex; gap: 16px; font-size: 0.85rem; color: var(--text); margin-bottom: 8px; }
.legend span::before { content: ""; display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 6px; background: var(--swatch); }
details.table-view summary { cursor: pointer; color: var(--text-2); font-size: 0.85rem; margin-top: 8px; }
`;
