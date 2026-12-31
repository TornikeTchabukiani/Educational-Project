import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { piece, type SerialLog } from '../code/serial';
import type { PlotLabels } from '../model/types';

export const signalColors = ['#5ff0a8', '#ffb84d', '#7cc4ff', '#ff8fa3', '#d7b3ff', '#fff07a', '#7ff0ef', '#ffa8e8'];
/** ლამაზი ბიჯი ღერძზე: 1, 2 ან 5 გამრავლებული ათის ხარისხზე. */
const stepOf = (span: number, most: number) => { const p = 10 ** Math.floor(Math.log10(span / most)); return [1, 2, 5, 10].map((k) => k * p).find((k) => span / k <= most) ?? p * 10; };
const ticks = (a: number, b: number, most: number) => { const s = stepOf(b - a || 1, most), out: number[] = []; for (let v = Math.ceil(a / s - 1e-9) * s; v <= b + s * 1e-9; v += s) out.push(+v.toPrecision(12)); return out; };
const short = (v: number) => (Math.abs(v) >= 1e5 || (v && Math.abs(v) < 1e-3) ? v.toExponential(1) : String(+v.toPrecision(5)));
/** ბოლო რამდენი წამი ჩანს; 0 მთელ ჩანაწერს ნიშნავს. */
const windows: [number, string][] = [[0, 'სრული ჩანაწერი'], [5, 'ბოლო 5 წამი'], [20, 'ბოლო 20 წამი'], [60, 'ბოლო წუთი']];

/** სერიალური პლოტერი: რამდენიმე სიგნალი, სრული ჩანაწერი, გადიდება, ნიშნულები და წარწერები. */
export function SerialPlot({ log, version, labels, setLabels, refresh }: { log: SerialLog; version: number; labels: PlotLabels; setLabels(l: PlotLabels): void; refresh(): void }) {
  const box = useRef<HTMLDivElement>(null), [size, setSize] = useState({ w: 480, h: 180 }), [span, setSpan] = useState(log.view.span), [zoom, setZoom] = useState(log.view.zoom), [off, setOff] = useState(log.view.off), [form, setForm] = useState(false), [pin, setPin] = useState(false), [edit, setEdit] = useState<number>(), [over, setOver] = useState<number>(), drag = useRef<{ x: number; v: [number, number]; moved: boolean }>(undefined);
  Object.assign(log.view, { span, zoom, off });
  useEffect(() => { const e = box.current!, see = () => setSize({ w: Math.max(200, e.clientWidth), h: Math.max(90, e.clientHeight) }); see(); const Watch = (e.ownerDocument.defaultView as unknown as typeof globalThis).ResizeObserver, o = new Watch(see); o.observe(e); return () => o.disconnect(); }, []);
  const names = [...log.series.keys()], shown = names.filter((n) => !off.has(n)), nameOf = (n: string) => labels.names?.[n] || (/^\d+$/.test(n) ? `სიგნალი ${n}` : n), color = (n: string) => signalColors[names.indexOf(n) % signalColors.length];
  const full: [number, number] = [log.start, Math.max(log.end, log.start + 0.5)], [a, b] = zoom ?? (span ? [Math.max(full[0], full[1] - span), Math.max(full[1], full[0] + span)] : full);
  const { w, h } = size, top = labels.title ? 26 : 12, left = labels.y ? 62 : 46, right = w - 12, bottom = h - (labels.x === '' ? 20 : 34);
  const data = useMemo(() => shown.map((n) => ({ n, p: piece(log.series.get(n)!, a, b, Math.max(50, Math.round(right - left))) })), [version, a, b, w, off, log]);
  let lo = Infinity, hi = -Infinity; for (const d of data) for (const [t, v] of d.p) if (t >= a - 1e-9 && t <= b + 1e-9) { if (v < lo) lo = v; if (v > hi) hi = v; } if (lo > hi) [lo, hi] = [0, 1]; const pad = (hi - lo || Math.abs(hi) * 0.1 || 1) * 0.07; lo -= pad; hi += pad;
  const X = (t: number) => left + ((t - a) / (b - a)) * (right - left), Y = (v: number) => bottom - ((v - lo) / (hi - lo)) * (bottom - top), T = (x: number) => a + ((x - left) / (right - left)) * (b - a);
  const xOf = (e: { clientX: number }) => e.clientX - box.current!.getBoundingClientRect().left, keep = (v: [number, number]): [number, number] | undefined => { const n = Math.min(full[1] - full[0], Math.max(0.005, v[1] - v[0])), s = Math.min(full[1] - n, Math.max(full[0], v[0])); return n >= (full[1] - full[0]) * 0.999 ? undefined : [s, s + n]; };
  useEffect(() => { const e = box.current!, wheel = (q: WheelEvent) => { q.preventDefault(); const at = T(Math.min(right, Math.max(left, xOf(q)))), k = Math.exp(q.deltaY * 0.0015); setZoom(keep([at - (at - a) * k, at + (b - at) * k])); }; e.addEventListener('wheel', wheel, { passive: false }); return () => e.removeEventListener('wheel', wheel); });
  const down = (e: PointerEvent) => { if ((e.target as Element).closest('input,button')) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = { x: xOf(e), v: [a, b], moved: false }; };
  const move = (e: PointerEvent) => { const x = xOf(e), d = drag.current; setOver(x >= left && x <= right ? x : undefined); if (!d || pin) return; if (Math.abs(x - d.x) > 4) d.moved = true; if (d.moved) { const s = ((d.x - x) / (right - left)) * (d.v[1] - d.v[0]); setZoom(keep([d.v[0] + s, d.v[1] + s])); } };
  const up = (e: PointerEvent) => { const d = drag.current; drag.current = undefined; if (!d || d.moved || !pin) return; const x = xOf(e); if (x < left || x > right) return; setEdit(log.mark(T(x), '')); setPin(false); refresh(); };
  const near = over === undefined || !names.length ? undefined : T(over), values = near === undefined ? [] : shown.flatMap((n) => { const s = log.series.get(n)!; let k = 0, z = s.t.length; while (k < z) { const m = (k + z) >> 1; if (s.t[m] <= near) k = m + 1; else z = m; } return k ? [{ n, v: s.v[k - 1] }] : []; });
  const set = (l: Partial<PlotLabels>) => setLabels({ ...labels, ...l }), text = (k: 'title' | 'x' | 'y', name: string, hint: string) => <label>{name}<input maxLength={60} value={labels[k] ?? ''} placeholder={hint} onChange={(e) => set({ [k]: e.target.value || undefined })} /></label>;
  return <div className="splot">
    <div className="pbar"><button className="rec" aria-pressed={log.on} title={log.on ? 'ჩანაწერი ეკრანზე დარჩება' : 'ახალი ჩანაწერი თავიდან დაიწყება'} onClick={() => { log.record(!log.on); setZoom(undefined); refresh(); }}>{log.on ? '■ გამორთვა' : '● ჩართვა'}</button>
      <select aria-label="რა მონაკვეთი ჩანს" value={zoom ? -1 : span} onChange={(e) => { setZoom(undefined); setSpan(+e.target.value); }}>{zoom && <option value={-1}>არჩეული მონაკვეთი</option>}{windows.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select>
      <button aria-pressed={pin} title="გრაფიკზე დააჭირეთ და ნიშნულს სახელი დაარქვით" onClick={() => setPin(!pin)}>+ ნიშნული</button><button aria-pressed={form} onClick={() => setForm(!form)}>წარწერები</button></div>
    {form && <div className="plabels">{text('title', 'სათაური', 'მაგ. კონდენსატორის დამუხტვა')}{text('x', 'X ღერძი', 'დრო, s')}{text('y', 'Y ღერძი', 'მაგ. ძაბვა, V')}{names.map((n) => <label key={n}><i style={{ background: color(n) }} />{/^\d+$/.test(n) ? `სიგნალი ${n}` : n}<input maxLength={30} value={labels.names?.[n] ?? ''} placeholder={nameOf(n)} onChange={(e) => { const { [n]: _, ...rest } = labels.names ?? {}; set({ names: e.target.value ? { ...rest, [n]: e.target.value } : rest }); }} /></label>)}</div>}
    <div className={`splotbox${pin ? ' pin' : ''}`} ref={box} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={() => setOver(undefined)} onDoubleClick={() => setZoom(undefined)}>
      <svg width={w} height={h} role="img" aria-label={labels.title || 'მიღებული რიცხვების გრაფიკი'}>
        {labels.title && <text className="ptitle" x={(left + right) / 2} y="17" textAnchor="middle">{labels.title}</text>}
        {ticks(lo, hi, Math.max(2, Math.floor((bottom - top) / 26))).map((v) => <g key={`y${v}`}><line x1={left} x2={right} y1={Y(v)} y2={Y(v)} /><text x={left - 6} y={Y(v) + 4} textAnchor="end">{short(v)}</text></g>)}
        {ticks(a, b, Math.max(2, Math.floor((right - left) / 70))).map((v) => <g key={`x${v}`}><line x1={X(v)} x2={X(v)} y1={top} y2={bottom} /><text x={X(v)} y={bottom + 14} textAnchor="middle">{short(v)}</text></g>)}
        <text className="axis" x={(left + right) / 2} y={h - 5} textAnchor="middle">{labels.x ?? 'დრო, s'}</text>
        {labels.y && <text className="axis" textAnchor="middle" transform={`translate(13 ${(top + bottom) / 2}) rotate(-90)`}>{labels.y}</text>}
        <clipPath id="serialclip"><rect x={left} y={top} width={right - left} height={bottom - top} /></clipPath>
        <g clipPath="url(#serialclip)">{data.map(({ n, p }) => <path key={n} stroke={color(n)} d={p.map(([t, v], i) => `${i ? 'L' : 'M'}${X(t).toFixed(1)} ${Y(v).toFixed(1)}`).join('')} />)}</g>
        {log.marks.filter((m) => m.t >= a && m.t <= b).map((m, i) => { const x = X(m.t), flip = x > right - 90; return <g key={m.id} className={m.sent ? 'mark sent' : 'mark'}><line x1={x} x2={x} y1={top} y2={bottom} />{m.id !== edit && <text x={x + (flip ? -5 : 5)} y={top + 11 + (i % 3) * 14} textAnchor={flip ? 'end' : 'start'} onPointerDown={(e) => e.stopPropagation()} onClick={() => setEdit(m.id)}>{m.sent ? `→ ${m.text}` : m.text || '…'}</text>}</g>; })}
        {over !== undefined && names.length > 0 && <line className="cross" x1={over} x2={over} y1={top} y2={bottom} />}
      </svg>
      {!names.length && <p className="none">{log.on ? 'გრაფიკი მაშინ გამოჩნდება, როცა პროგრამა რიცხვებს გამოგზავნის. ერთ ხაზზე რამდენიმე სიგნალი ასე იწერება: U:2.5,I:0.1' : 'პლოტერი გამორთულია.'}</p>}
      {near !== undefined && values.length > 0 && !drag.current?.moved && <div className="pvalues" style={over! > w / 2 ? { left: left + 6 } : { right: 18 }}><small>{near.toFixed(b - a < 1 ? 3 : 2)} s</small>{values.map((q) => <span key={q.n}><i style={{ background: color(q.n) }} />{nameOf(q.n)} <b>{short(q.v)}</b></span>)}</div>}
      {edit !== undefined && log.marks.some((m) => m.id === edit) && (() => { const m = log.marks.find((q) => q.id === edit)!, done = () => { if (!m.text.trim()) log.unmark(m.id); setEdit(undefined); refresh(); }; return <form className="markedit" style={{ left: Math.min(w - 230, Math.max(6, X(m.t) - 100)), top }} onSubmit={(e) => { e.preventDefault(); done(); }}><input autoFocus maxLength={40} aria-label="ნიშნულის წარწერა" placeholder="წარწერა" value={m.text} onChange={(e) => { log.rename(m.id, e.target.value); refresh(); }} onKeyDown={(e) => { if (e.key === 'Escape') done(); }} /><button>კარგი</button><button type="button" aria-label="ნიშნულის წაშლა" onClick={() => { log.unmark(m.id); setEdit(undefined); refresh(); }}>×</button></form>; })()}
    </div>
    {names.length > 0 && <div className="signals" role="group" aria-label="სიგნალები">{names.map((n) => <button key={n} aria-pressed={!off.has(n)} title={off.has(n) ? 'სიგნალის ჩვენება' : 'სიგნალის დამალვა'} onClick={() => { const s = new Set(off); if (s.has(n)) s.delete(n); else s.add(n); setOff(s); }}><i style={{ background: color(n) }} />{nameOf(n)} <b>{short(log.series.get(n)!.v.at(-1)!)}</b></button>)}</div>}
  </div>;
}
