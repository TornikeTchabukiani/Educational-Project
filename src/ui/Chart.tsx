import { comma } from './comma';
import { useId, useState } from 'react';

export interface Series { name: string; x: number[]; y: number[]; color: string; dashed?: boolean }
export interface ChartProps { series: Series[]; xLabel: string; yLabel: string; yMax?: number; /** უარყოფითი მნიშვნელობებიც ჩანს. */ yMin?: number; /** ლოგარითმული x ღერძი; სერიებში x თავად მნიშვნელობაა. */ xLog?: boolean; format: (v: number) => string; xFormat: (v: number) => string; mark?: { y: number; text: string } }

function ticks(from: number, to: number, n: number) {
  const raw = (to - from) / n, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map((k) => k * p).find((k) => k >= raw * 0.999)!;
  const out: number[] = []; for (let v = Math.ceil(from / step - 1e-9) * step; v <= to + step * 1e-6; v += step) out.push(Math.abs(v) < step * 1e-6 ? 0 : Number(v.toPrecision(6))); return out;
}
const at = (s: Series, x: number) => {
  let lo = 0, hi = s.x.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (s.x[m] > x) hi = m; else lo = m; }
  const k = (x - s.x[lo]) / (s.x[hi] - s.x[lo] || 1);
  return s.y[lo] + (s.y[hi] - s.y[lo]) * Math.max(0, Math.min(1, k));
};

/** ცნობარის გრაფიკი: გამოთვლილი მრუდი ფორმულის გვერდით. */
export function Chart({ series: raw, xLabel, yLabel, yMax, yMin = 0, xLog, format, xFormat, mark }: ChartProps) {
  const [hover, setHover] = useState<number>(), clip = useId();
  const W = 640, H = 310, L = 58, R = 24, T = 30, B = 44;
  const series = xLog ? raw.map((s) => ({ ...s, x: s.x.map(Math.log10) })) : raw;
  const x0 = Math.min(...series.map((s) => s.x[0])), x1 = Math.max(...series.map((s) => s.x[s.x.length - 1])), top = yMax ?? (Math.max(...series.flatMap((s) => s.y)) * 1.08 || 1);
  const px = (x: number) => L + ((x - x0) / (x1 - x0)) * (W - L - R), py = (y: number) => H - B - ((y - yMin) / (top - yMin)) * (H - T - B);
  const xs = xLog ? Array.from({ length: Math.floor(x1 + 1e-9) - Math.ceil(x0 - 1e-9) + 1 }, (_, i) => Math.ceil(x0 - 1e-9) + i) : ticks(x0, x1, 6);
  return (
    <figure className="chart">
      <figcaption>{series.map((s) => <span key={s.name}><i style={{ background: s.dashed ? `repeating-linear-gradient(90deg,${s.color} 0 5px,transparent 5px 8px)` : s.color }} />{comma(s.name)}{hover !== undefined && <b> {comma(format(at(s, hover)))}</b>}</span>)}{hover !== undefined && <span className="at">{xLabel.split(',')[0]}: {comma(xFormat(xLog ? 10 ** hover : hover))}</span>}</figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${yLabel}; ${xLabel}. ${series.map((s) => s.name).join(', ')}`}
        onPointerMove={(e) => { const b = e.currentTarget.getBoundingClientRect(), k = (((e.clientX - b.left) / b.width) * W - L) / (W - L - R); setHover(x0 + Math.max(0, Math.min(1, k)) * (x1 - x0)); }} onPointerLeave={() => setHover(undefined)}>
        {ticks(yMin, top, 5).map((v) => <g key={v}><line className={yMin < 0 && v === 0 ? 'grid axis' : 'grid'} x1={L} x2={W - R} y1={py(v)} y2={py(v)} /><text x={L - 8} y={py(v) + 5} textAnchor="end">{comma(v)}</text></g>)}
        {xs.map((v) => <text key={v} x={px(v)} y={H - B + 20} textAnchor="middle">{xLog ? (v >= 6 ? `${10 ** (v - 6)}M` : v >= 3 ? `${10 ** (v - 3)}k` : comma(Number((10 ** v).toPrecision(3)))) : comma(v)}</text>)}
        <text x={2} y={15}>{yLabel}</text><text x={W - R} y={H - 5} textAnchor="end">{xLabel}</text>
        {mark && mark.y < top && <g><line className="limit" x1={L} x2={W - R} y1={py(mark.y)} y2={py(mark.y)} /><text x={W - R} y={py(mark.y) - 6} textAnchor="end">{comma(mark.text)}</text></g>}
        <clipPath id={clip}><rect x={L} y={T - 2} width={W - L - R} height={H - T - B + 4} /></clipPath>
        {series.map((s) => <path key={s.name} clipPath={`url(#${clip})`} d={`M${s.x.map((x, i) => `${px(x).toFixed(1)} ${py(s.y[i]).toFixed(1)}`).join('L')}`} fill="none" stroke={s.color} strokeWidth={s.dashed ? 2 : 3.2} strokeDasharray={s.dashed ? '7 6' : undefined} strokeLinejoin="round" />)}
        {hover !== undefined && <line className="cursor" x1={px(hover)} x2={px(hover)} y1={T} y2={H - B} />}
      </svg>
    </figure>
  );
}
