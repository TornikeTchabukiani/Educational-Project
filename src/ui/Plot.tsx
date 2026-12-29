import { useEffect, useMemo, useRef, useState } from 'react';
import { eng } from '../model/library';

export interface Line { name: string; color: string; dash?: boolean; x: number[]; y: number[]; unit: string; /** ფაზა მარჯვენა ღერძზე იხაზება. */ right?: boolean; /** წარწერის გარეშე: Monte Carlo-ს მრუდები. */ quiet?: boolean }
interface Props { lines: Line[]; xUnit: string; xName: string; xLog?: boolean }

function ticks(a: number, b: number, n: number): number[] {
  const raw = (b - a) / n; if (!(raw > 0)) return [a]; const p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map((k) => k * p).find((k) => k >= raw * 0.999)!, out: number[] = [];
  for (let v = Math.ceil(a / step - 1e-9) * step; v <= b + step * 1e-6; v += step) out.push(Math.abs(v) < step * 1e-6 ? 0 : Number(v.toPrecision(8))); return out;
}
const show = (v: number, unit: string) => (unit.startsWith('dB') || unit === '°' || unit === '' ? `${Number(v.toPrecision(4))}${unit && ` ${unit}`.replace(' °', '°')}` : eng(v, unit));
/** მნიშვნელობა x-ზე წრფივი ინტერპოლაციით. */
export function valueAt(l: Line, x: number): number | undefined {
  const { x: X, y } = l; if (!X.length || x < Math.min(X[0], X[X.length - 1]) || x > Math.max(X[0], X[X.length - 1])) return undefined;
  let lo = 0, hi = X.length - 1; const up = X[hi] >= X[lo]; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (X[m] > x === up) hi = m; else lo = m; }
  const k = (x - X[lo]) / (X[hi] - X[lo] || 1); return y[lo] + (y[hi] - y[lo]) * k;
}

/** SPICE-ის გრაფიკი: გაწევით ნაწილი დიდდება, ორმაგი დაჭერით მთელი სურათი ბრუნდება. */
export function Plot({ lines, xUnit, xName, xLog }: Props) {
  const box = useRef<HTMLDivElement>(null), [[W, H], size] = useState([600, 240]), [zoom, setZoom] = useState<[number, number]>(), [hover, setHover] = useState<number>(), [grip, setGrip] = useState<number>();
  useEffect(() => { const el = box.current!, ro = new ResizeObserver(() => { if (el.clientWidth) size([el.clientWidth, Math.max(120, el.clientHeight)]); }); ro.observe(el); return () => ro.disconnect(); }, []);
  const f = xLog ? Math.log10 : (v: number) => v, inv = xLog ? (v: number) => 10 ** v : (v: number) => v;
  const span = useMemo((): [number, number] => { let a = Infinity, b = -Infinity; for (const l of lines) { const p = l.x[0], q = l.x[l.x.length - 1]; a = Math.min(a, p, q); b = Math.max(b, p, q); } return a < b ? [f(a), f(b)] : [0, 1]; }, [lines, xLog]);
  useEffect(() => setZoom(undefined), [span[0], span[1], xLog]);
  const [x0, x1] = zoom ?? span, right = lines.some((l) => l.right), units = [...new Set(lines.filter((l) => !l.right).map((l) => l.unit))], second = right ? undefined : units[1];
  const L = 62, R = right || second !== undefined ? 62 : 16, T = 10, B = 26, w = Math.max(50, W - L - R), h = H - T - B, px = (x: number) => L + ((f(x) - x0) / (x1 - x0)) * w;
  const side = (l: Line) => (l.right || (second !== undefined && l.unit !== units[0]) ? 1 : 0);
  const range = (k: 0 | 1): [number, number] => {
    let a = Infinity, b = -Infinity; const lo = inv(x0), hi = inv(x1);
    for (const l of lines) if (side(l) === k) for (let i = 0; i < l.y.length; i++) if (l.x[i] >= lo && l.x[i] <= hi && Number.isFinite(l.y[i])) { if (l.y[i] < a) a = l.y[i]; if (l.y[i] > b) b = l.y[i]; }
    if (a > b) return [0, 1]; const pad = Math.max((b - a) * 0.07, Math.abs(b) * 1e-3, 1e-12); return [a - pad, b + pad];
  };
  const ys = useMemo(() => [range(0), range(1)], [lines, x0, x1]), py = (y: number, k: 0 | 1) => T + h - ((y - ys[k][0]) / (ys[k][1] - ys[k][0])) * h;
  const paths = useMemo(() => lines.map((l) => {
    // ერთ პიქსელზე უდიდესი და უმცირესი რჩება, რომ მოკლე იმპულსი არ დაიკარგოს
    const k = side(l) as 0 | 1; let d = '', col = -1, lo = 0, hi = 0, pen = false; const flush = () => { if (col >= 0) d += lo === hi ? `L${col} ${lo.toFixed(1)}` : `L${col} ${lo.toFixed(1)}L${col} ${hi.toFixed(1)}`; };
    for (let i = 0; i < l.x.length; i++) {
      const X = px(l.x[i]), Y = py(l.y[i], k); if (!Number.isFinite(X) || !Number.isFinite(Y)) continue; if (X < L - w || X > L + 2 * w) continue;
      if (l.x.length < 2 * w) { d += `${pen ? 'L' : 'M'}${X.toFixed(1)} ${Y.toFixed(1)}`; pen = true; continue; }
      const c = Math.round(X); if (c !== col) { flush(); if (!pen) { d += `M${c} ${Y.toFixed(1)}`; pen = true; } col = c; lo = hi = Y; } else { lo = Math.min(lo, Y); hi = Math.max(hi, Y); }
    }
    flush(); return d;
  }), [lines, x0, x1, W, H, ys]);
  const xt = xLog && x1 - x0 > 1.2 ? Array.from({ length: Math.floor(x1 + 1e-9) - Math.ceil(x0 - 1e-9) + 1 }, (_, i) => 10 ** (Math.ceil(x0 - 1e-9) + i)) : xLog ? ticks(inv(x0), inv(x1), 5) : ticks(x0, x1, Math.max(3, Math.floor(w / 110)));
  const at = (e: React.PointerEvent) => { const b = box.current!.getBoundingClientRect(); return Math.max(x0, Math.min(x1, x0 + ((e.clientX - b.left - L) / w) * (x1 - x0))); };
  const cursor = hover === undefined ? undefined : inv(hover);
  return (
    <div className="plot">
      <div className="screen" ref={box} onPointerMove={(e) => setHover(at(e))} onPointerLeave={() => { setHover(undefined); setGrip(undefined); }} onPointerDown={(e) => { if (e.button === 0) setGrip(at(e)); }}
        onPointerUp={(e) => { const b = at(e); if (grip !== undefined && Math.abs(b - grip) > (x1 - x0) * 0.02) setZoom([Math.min(grip, b), Math.max(grip, b)]); setGrip(undefined); }} onDoubleClick={() => setZoom(undefined)}>
        <svg width={W} height={H} role="img" aria-label="SPICE-ის გრაფიკი">
          <defs><clipPath id="plotclip"><rect x={L} y={T} width={w} height={h} /></clipPath></defs>
          {xt.map((v) => <g key={v}><line x1={px(v)} x2={px(v)} y1={T} y2={T + h} /><text x={px(v)} y={H - 8} textAnchor="middle">{eng(v, xUnit)}</text></g>)}
          {([0, 1] as const).map((k) => (k === 0 || right || second !== undefined) && ticks(ys[k][0], ys[k][1], Math.max(2, Math.floor(h / 38))).map((v) => <g key={`${k}${v}`}>{k === 0 && <line x1={L} x2={L + w} y1={py(v, k)} y2={py(v, k)} className={v === 0 ? 'zero' : ''} />}<text x={k ? L + w + 6 : L - 6} y={py(v, k) + 4} textAnchor={k ? 'start' : 'end'}>{show(v, k ? (right ? '°' : second!) : units[0] ?? '')}</text></g>))}
          <g clipPath="url(#plotclip)">{lines.map((l, i) => <path key={i} d={paths[i]} stroke={l.color} strokeDasharray={l.dash ? '6 5' : undefined} opacity={l.quiet ? 0.35 : undefined} strokeWidth={l.quiet ? 1 : undefined} />)}
            {grip !== undefined && hover !== undefined && <rect x={L + ((Math.min(grip, hover) - x0) / (x1 - x0)) * w} y={T} width={(Math.abs(grip - hover) / (x1 - x0)) * w} height={h} className="zoomed" />}
            {cursor !== undefined && <line x1={px(cursor)} x2={px(cursor)} y1={T} y2={T + h} className="cursor" />}</g>
        </svg>
      </div>
      <p className="legend2"><span className="at">{cursor === undefined ? `${xName}` : `${xName}: ${eng(cursor, xUnit)}`}</span>{lines.map((l, i) => { if (l.quiet) return null; const y = cursor === undefined ? undefined : valueAt(l, cursor); return <span key={i}><i style={{ background: l.color, opacity: l.dash ? 0.6 : 1 }} />{l.name}{y !== undefined && <b> {show(y, l.unit)}</b>}</span>; })}{zoom && <button onClick={() => setZoom(undefined)}>მთელი გრაფიკი</button>}</p>
    </div>
  );
}
