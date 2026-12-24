import { useState } from 'react';

export interface Series { name: string; x: number[]; y: number[]; color: string; dashed?: boolean }
export interface ChartProps { series: Series[]; xLabel: string; yLabel: string; yMax?: number; format: (v: number) => string; xFormat: (v: number) => string; mark?: { y: number; text: string } }

function ticks(from: number, to: number, n: number) {
  const raw = (to - from) / n, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map((k) => k * p).find((k) => k >= raw * 0.999)!;
  const out: number[] = []; for (let v = Math.ceil(from / step - 1e-9) * step; v <= to * (1 + 1e-9); v += step) out.push(Number(v.toPrecision(6))); return out;
}
const at = (s: Series, x: number) => {
  let lo = 0, hi = s.x.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (s.x[m] > x) hi = m; else lo = m; }
  const k = (x - s.x[lo]) / (s.x[hi] - s.x[lo] || 1);
  return s.y[lo] + (s.y[hi] - s.y[lo]) * Math.max(0, Math.min(1, k));
};

/** ცნობარის გრაფიკი: გამოთვლილი მრუდი ფორმულის გვერდით. */
export function Chart({ series, xLabel, yLabel, yMax, format, xFormat, mark }: ChartProps) {
  const [hover, setHover] = useState<number>();
  const W = 640, H = 310, L = 58, R = 16, T = 30, B = 44;
  const x0 = Math.min(...series.map((s) => s.x[0])), x1 = Math.max(...series.map((s) => s.x[s.x.length - 1])), top = yMax ?? (Math.max(...series.flatMap((s) => s.y)) * 1.08 || 1);
  const px = (x: number) => L + ((x - x0) / (x1 - x0)) * (W - L - R), py = (y: number) => H - B - (Math.min(y, top) / top) * (H - T - B);
  return (
    <figure className="chart">
      <figcaption>{series.map((s) => <span key={s.name}><i style={{ background: s.dashed ? `repeating-linear-gradient(90deg,${s.color} 0 5px,transparent 5px 8px)` : s.color }} />{s.name}{hover !== undefined && <b> {format(at(s, hover))}</b>}</span>)}{hover !== undefined && <span className="at">{xLabel.split(',')[0]}: {xFormat(hover)}</span>}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${yLabel}; ${xLabel}. ${series.map((s) => s.name).join(', ')}`}
        onPointerMove={(e) => { const b = e.currentTarget.getBoundingClientRect(), k = (((e.clientX - b.left) / b.width) * W - L) / (W - L - R); setHover(x0 + Math.max(0, Math.min(1, k)) * (x1 - x0)); }} onPointerLeave={() => setHover(undefined)}>
        {ticks(0, top, 5).map((v) => <g key={v}><line className="grid" x1={L} x2={W - R} y1={py(v)} y2={py(v)} /><text x={L - 8} y={py(v) + 5} textAnchor="end">{v}</text></g>)}
        {ticks(x0, x1, 6).map((v) => <text key={v} x={px(v)} y={H - B + 20} textAnchor="middle">{v}</text>)}
        <text x={2} y={15}>{yLabel}</text><text x={W - R} y={H - 5} textAnchor="end">{xLabel}</text>
        {mark && mark.y < top && <g><line className="limit" x1={L} x2={W - R} y1={py(mark.y)} y2={py(mark.y)} /><text x={W - R} y={py(mark.y) - 6} textAnchor="end">{mark.text}</text></g>}
        {series.map((s) => <path key={s.name} d={`M${s.x.map((x, i) => `${px(x).toFixed(1)} ${py(s.y[i]).toFixed(1)}`).join('L')}`} fill="none" stroke={s.color} strokeWidth={s.dashed ? 2 : 3.2} strokeDasharray={s.dashed ? '7 6' : undefined} strokeLinejoin="round" />)}
        {hover !== undefined && <line className="cursor" x1={px(hover)} x2={px(hover)} y1={T} y2={H - B} />}
      </svg>
    </figure>
  );
}
