import { useEffect, useRef, useState } from 'react';
import type { Trace } from '../engine/simulation';
import { eng } from '../model/library';
import type { Channel, Scope as ScopeModel } from '../model/types';
import { channelColors } from '../three/scene';

const DIV = 6;
interface Axis { lo: number; step: number }
function nice(x: number) { const p = 10 ** Math.floor(Math.log10(x)); return ([1, 2, 5, 10].find((k) => k * p >= x * 0.999) ?? 10) * p; }
/** ღერძი ექვს დანაყოფად: ყველა მნიშვნელობა ეტევა და ნული ბადის ხაზზეა. */
function axis(values: number[][], floor: number): Axis {
  let lo = 0, hi = 0;
  for (const a of values) for (const v of a) { if (v < lo) lo = v; if (v > hi) hi = v; }
  for (let step = nice(Math.max(hi - lo, floor) / DIV); ; step = nice(step * 1.5)) { const from = Math.floor(lo / step + 1e-6) * step; if (from + DIV * step >= hi - step * 1e-6) return { lo: from, step }; }
}
const label = (v: number, a: Axis, unit: string) => eng(Math.abs(v) < a.step / 1000 ? 0 : v, unit);

export interface Stats { min: number; max: number; mean: number; freq?: number }
export function stats(t: number[], y: number[]): Stats | undefined {
  if (y.length < 2 || Number.isNaN(y[y.length - 1])) return undefined;
  let min = Infinity, max = -Infinity, sum = 0; for (const v of y) { if (v < min) min = v; if (v > max) max = v; sum += v; }
  const mean = sum / y.length, mid = (min + max) / 2, gap = (max - min) * 0.1, ups: number[] = []; let low = false;
  if (max - min > 1e-3 * Math.max(Math.abs(max), Math.abs(min), 1e-6)) for (let i = 0; i < y.length; i++) { if (y[i] < mid - gap) low = true; else if (low && y[i] > mid + gap) { ups.push(t[i]); low = false; } }
  return { min, max, mean, freq: ups.length > 2 ? (ups.length - 1) / (ups[ups.length - 1] - ups[0]) : undefined };
}

/** ბოლო span წამის ამონარიდი. */
export function cut(trace: Trace, span: number, channels: Channel[]) {
  const end = trace.t[trace.t.length - 1] ?? 0; let from = 0, hi = trace.t.length;
  while (from < hi) { const m = (from + hi) >> 1; if (trace.t[m] < end - span) from = m + 1; else hi = m; }
  return { t: trace.t.slice(from), y: channels.map((c) => trace.y.get(c.id)?.slice(from) ?? []), start: Math.max(0, end - span) };
}

/** მეორდება თუ არა სიგნალი: მაშინ სურათი პირველი არხის ზრდის მომენტიდან იწყება და ეკრანზე გაჩერებული ჩანს. */
function steady(trace: Trace, span: number, channels: Channel[]) {
  const long = cut(trace, span * 2.2, channels), q = stats(long.t, long.y[0] ?? []);
  if (!q?.freq || q.freq * span < 1.5) return cut(trace, span, channels);
  const y = long.y[0], end = long.t[long.t.length - 1], mid = (q.min + q.max) / 2, gap = (q.max - q.min) * 0.1; let from = -1, low = false;
  for (let i = 0; i < y.length && long.t[i] <= end - span; i++) { if (y[i] < mid - gap) low = true; else if (low && y[i] >= mid) { from = i; low = false; } }
  if (from < 1) return cut(trace, span, channels);
  const k = (mid - y[from - 1]) / (y[from] - y[from - 1]), start = long.t[from - 1] + k * (long.t[from] - long.t[from - 1]); let to = from; while (to < long.t.length && long.t[to] <= start + span) to++;
  return { t: long.t.slice(from - 1, to + 1), y: long.y.map((v) => v.slice(from - 1, to + 1)), start };
}

export function ScopeScreen({ scope, trace, hold }: { scope: ScopeModel; trace: Trace; hold: boolean }) {
  const box = useRef<HTMLDivElement>(null), [[W, H], setSize] = useState([300, 190]);
  useEffect(() => {
    const el = box.current!, View = el.ownerDocument.defaultView!;
    const ro = new (View as unknown as typeof globalThis).ResizeObserver(() => { if (el.clientWidth) setSize([el.clientWidth, el.clientHeight]); });
    ro.observe(el); return () => ro.disconnect();
  }, []);
  const span = scope.span, { t, y, start } = hold ? cut(trace, span, scope.channels) : steady(trace, span, scope.channels), unit = (c?: Channel) => (c?.source === 'A' ? 'A' : 'V');
  const L = 6, T = 8, w = W - 12, h = H - 16, floor = (u: string) => (u === 'V' ? 0.1 : 1e-4), py = (v: number, a: Axis) => T + h - ((v - a.lo) / (DIV * a.step)) * h;
  const grid = Array.from({ length: DIV + 1 }, (_, i) => i);
  let content;
  if (scope.view === 'xy') {
    const [cx, cy] = scope.channels, [x, v] = y;
    if (!cx || !cy) content = <text x={W / 2} y={H / 2} textAnchor="middle">XY რეჟიმს ორი არხი სჭირდება</text>;
    else {
      const ax = axis([x], floor(unit(cx))), ay = axis([v], floor(unit(cy))), px = (q: number) => L + ((q - ax.lo) / (DIV * ax.step)) * w, n = Math.max(1, Math.floor(x.length / 1500));
      let d = ''; for (let i = 0; i < x.length; i += n) if (!Number.isNaN(x[i]) && !Number.isNaN(v[i])) d += `${d ? 'L' : 'M'}${px(x[i]).toFixed(1)} ${py(v[i], ay).toFixed(1)}`;
      const e = x.length - 1;
      content = <>
        {grid.map((i) => <g key={i}><line x1={L + (i / DIV) * w} x2={L + (i / DIV) * w} y1={T} y2={T + h} className={Math.abs(ax.lo + i * ax.step) < ax.step / 100 ? 'zero' : ''} /><line x1={L} x2={L + w} y1={py(ay.lo + i * ay.step, ay)} y2={py(ay.lo + i * ay.step, ay)} className={Math.abs(ay.lo + i * ay.step) < ay.step / 100 ? 'zero' : ''} />
          {i > 0 && i < DIV && <><text x={L + (i / DIV) * w + 3} y={T + h - 3} style={{ fill: channelColors[0] }}>{label(ax.lo + i * ax.step, ax, unit(cx))}</text><text x={L + 3} y={py(ay.lo + i * ay.step, ay) - 3} style={{ fill: channelColors[1] }}>{label(ay.lo + i * ay.step, ay, unit(cy))}</text></>}</g>)}
        <path d={d} stroke="#5ff0a8" />{e >= 0 && !Number.isNaN(x[e]) && !Number.isNaN(v[e]) && <circle cx={px(x[e])} cy={py(v[e], ay)} r="4" fill="#fff" />}
      </>;
    }
  } else {
    const used = (['V', 'A'] as const).filter((u) => scope.channels.some((c) => unit(c) === u)), axes = Object.fromEntries(used.map((u) => [u, axis(y.filter((_, i) => unit(scope.channels[i]) === u), floor(u))]));
    const px = (q: number) => L + ((q - start) / span) * w, n = Math.max(1, Math.floor(t.length / Math.max(100, w)));
    content = <>
      {grid.map((i) => <g key={i}><line x1={L + (i / DIV) * w} x2={L + (i / DIV) * w} y1={T} y2={T + h} /><line x1={L} x2={L + w} y1={T + (i / DIV) * h} y2={T + (i / DIV) * h} /></g>)}
      {used.map((u, k) => { const a = axes[u]; return <g key={u}>{a.lo <= 0 && a.lo + DIV * a.step >= 0 && <line x1={L} x2={L + w} y1={py(0, a)} y2={py(0, a)} className="zero" />}{grid.slice(1, -1).map((i) => <text key={i} x={k ? L + w - 3 : L + 3} y={py(a.lo + i * a.step, a) - 3} textAnchor={k ? 'end' : 'start'}>{label(a.lo + i * a.step, a, u)}</text>)}</g>; })}
      {scope.channels.map((c, k) => {
        // ერთ პიქსელზე უდიდესსა და უმცირესს ვტოვებთ, რომ მოკლე იმპულსი არ დაიკარგოს
        const a = axes[unit(c)], q = y[k]; let d = '', pen = false;
        for (let i = 0; i < q.length; i += n) { let lo = Infinity, hi = -Infinity; for (let j = i; j < Math.min(q.length, i + n); j++) { if (q[j] < lo) lo = q[j]; if (q[j] > hi) hi = q[j]; } if (lo === Infinity) { pen = false; continue; } for (const v of n > 1 ? [lo, hi] : [lo]) { d += `${pen ? 'L' : 'M'}${px(t[i]).toFixed(1)} ${py(v, a).toFixed(1)}`; pen = true; } }
        return <path key={c.id} d={d} stroke={channelColors[k]} />;
      })}
    </>;
  }
  return <div className="screen" ref={box}><svg width={W} height={H} role="img" aria-label="ოსცილოსკოპის ეკრანი">{content}</svg></div>;
}
