import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { BEFORE, bitAt, bitsOf, edge, follow, wired, words, written } from '../engine/scan';
import type { Trace } from '../engine/simulation';
import { connections } from '../model/connect';
import { defOf, eng } from '../model/library';
import type { LogicScan, LogicLead, Project } from '../model/types';
import { leadColors } from '../three/pod';
import { spans } from './store';
import type { Snapshot } from './useSimulation';

const levels: [number, string][] = [[0.9, '0.9 V (კვება 1.8 V)'], [1.4, '1.4 V (კვება 3.3 V)'], [2.5, '2.5 V (კვება 5 V)']];
/** მუქ ეკრანზე ზოგი სადენის ფერი უფრო ღიად იხატება, რომ ხაზი კარგად ჩანდეს. */
const inks = ['#ffffff', '#d09a62', '#ff6b62', '#ff9a52', '#ffd34d', '#5fe08f', '#6fb0ff', '#c58be6'];
const TOP = 20, ROW = 36, LABEL = 92;

/** არხის სახელი: თუ მომხმარებელმა არ დაარქვა, მიკროსქემის იმ ფეხისაა, რომელზეც კაუჭია ჩაბმული. */
export function leadNames(p: Project, list: LogicLead[]): string[] {
  const con = connections(p);
  return list.map((c, i) => {
    if (c.name) return c.name; if (!c.red) return `D${i}`;
    const pins = con.nets.find((n) => n.name === con.netOfHole(c.red!))?.pins ?? [], ids = pins.flatMap((q) => { const part = p.parts.find((x) => x.ref === q.part); return part && defOf(part.def).box ? [q.pin] : []; });
    return ids.find((q) => /^\d?[QY]/.test(q)) ?? ids[0] ?? (c.red.startsWith('@') ? `D${i}` : c.red);
  });
}

interface Held { trace: Trace; /** გაშვების მომენტი: ეკრანზე მისი ადგილი უცვლელია. */ at: number; hit: boolean }
const copy = (t: Trace): Trace => ({ t: t.t.slice(), y: new Map([...t.y].map(([k, v]) => [k, v.slice()])) });

export function LogicBody({ q, seen = q, view, snap, change, leads }: { q: LogicScan; /** იგივე ხელსაწყო იმ ხედში, რომელიც ჩართულია. */ seen?: LogicScan; view: Project; snap?: Snapshot; change(q: LogicScan): void; leads?: ReactNode }) {
  const [held, setHeld] = useState<Held>(), [armed, setArmed] = useState<number>(), [marks, setMarks] = useState<[number, number]>([0.35, 0.65]);
  const trace = snap?.trace, end = trace?.t.at(-1) ?? 0, list = wired(seen), names = useMemo(() => leadNames(view, seen.channels), [view, seen.channels]);
  const trig = seen.trigger < 0 ? undefined : list.find((c) => c === seen.channels[seen.trigger]);
  // ერთჯერადი ჩაწერა: ჯერ ფრონტს ელოდება, შემდეგ კი ეკრანის ბოლომდე იწერს და ჩერდება
  const hit = armed === undefined || !trace ? undefined : trig ? edge(trace.t, trace.y.get(trig.id) ?? [], seen.level, seen.edge === 'up', armed, end) : armed;
  const full = hit !== undefined && end >= hit + (trig ? 1 - BEFORE : 1) * q.span;
  useEffect(() => { if (full && trace && hit !== undefined) { setHeld({ trace: copy(trace), at: trig ? hit : hit + BEFORE * q.span, hit: !!trig }); setArmed(undefined); } }, [full]);
  useEffect(() => { if (!snap) setArmed(undefined); }, [!snap]);
  const live = !trace || trace.t.length < 2 ? undefined : armed === undefined ? follow(trace, seen) : hit === undefined ? { from: Math.max(0, end - q.span), hit: undefined } : { from: hit - (trig ? BEFORE * q.span : 0), hit: trig ? hit : undefined }, shown = held?.trace ?? trace, from = held ? held.at - BEFORE * q.span : live?.from ?? 0;
  const at = held ? (held.hit ? held.at : undefined) : live?.hit, to = from + q.span, k = spans.indexOf(q.span);
  const rows = shown && list.length ? list.map((c) => ({ c, i: seen.channels.indexOf(c), bits: bitsOf(shown.t, shown.y.get(c.id) ?? [], seen.level, from, Math.min(to, shown.t.at(-1) ?? 0)) })) : [];
  const bus = rows.filter((r) => r.c.bus), stop = Math.min(to, shown?.t.at(-1) ?? 0), start = Math.max(from, shown?.t[0] ?? 0);
  const value = (m: number) => { const x = from + m * q.span, l = bus.length > 1 ? bus : rows; return x < start || x > stop || !l.length ? '–' : bus.length > 1 ? written(l.reduce((s, r, n) => s | (bitAt(r.bits, x) << n), 0), l.length, seen.base) : l.map((r) => bitAt(r.bits, x)).join(' '); };
  const gap = Math.abs(marks[1] - marks[0]) * q.span;
  const freeze = () => { if (held) setHeld(undefined); else if (trace && live) setHeld({ trace: copy(trace), at: live.hit ?? live.from + BEFORE * q.span, hit: live.hit !== undefined }); setArmed(undefined); };
  return <div className="logic">
    <div className="scopebar">
      <button aria-pressed={!held && armed === undefined} disabled={!snap && !held} onClick={freeze}>{held ? 'ჩაწერა' : 'გაჩერება'}</button>
      <button aria-pressed={armed !== undefined} disabled={!snap || !list.length} title="ერთ ეკრანს ჩაწერს და გაჩერდება" onClick={() => { setHeld(undefined); setArmed(end); }}>ერთჯერადად</button>
      <label>გაშვების პირობა <select value={q.trigger} onChange={(e) => change({ ...q, trigger: +e.target.value })}><option value={-1}>არ აქვს</option>{seen.channels.map((c, i) => c.red && <option key={c.id} value={i}>{names[i]}</option>)}</select></label>
      {q.trigger >= 0 && <span className="segmented two">{([['up', 'აღმავალი', 'M2,12 H8 V3 H14'], ['down', 'დაღმავალი', 'M2,3 H8 V12 H14']] as const).map(([e, n, d]) => <button key={e} aria-pressed={q.edge === e} aria-label={n} title={`${n} ფრონტი`} onClick={() => change({ ...q, edge: e })}><svg viewBox="0 0 16 15" width="22" height="20" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="2" /></svg></button>)}</span>}
      <span className="scale"><button aria-label="მასშტაბის შემცირება" disabled={k <= 0} onClick={() => change({ ...q, span: spans[k - 1] })}>−</button><output title="ეკრანის ერთი დანაყოფი">{eng(q.span / 10, 's')}</output><button aria-label="მასშტაბის გაზრდა" disabled={k >= spans.length - 1} onClick={() => change({ ...q, span: spans[k + 1] })}>+</button></span>
    </div>
    {!rows.length ? <div className="screen off">{!seen.black ? 'ჯერ GND სადენი წრედის მინუსს მიუერთეთ' : !list.length ? 'სადენები საჭირო წერტილებს მიუერთეთ' : 'ჩართეთ წრედი'}</div>
      : <Screen rows={rows.map((r) => ({ name: names[r.i], no: r.i, bits: r.bits }))} bus={bus.length > 1 ? words(bus.map((r) => r.bits), start, stop).map((w) => ({ ...w, text: written(w.value, bus.length, seen.base) })) : undefined} from={from} start={start} stop={stop} span={q.span} at={at} marks={marks} setMarks={setMarks} pan={held ? (d) => setHeld({ ...held, at: held.at - d * q.span }) : undefined} />}
    {armed !== undefined && <p className="fine">{hit === undefined ? `ველოდებით: ${names[q.trigger]}, ${q.edge === 'up' ? 'აღმავალი' : 'დაღმავალი'} ფრონტი.` : 'იწერება…'}</p>}
    {rows.length > 0 && <dl className="stats"><div><dt>შუალედი</dt><dd>{eng(gap, 's')}</dd></div><div><dt>სიხშირე</dt><dd>{gap > 0 ? eng(1 / gap, 'Hz') : '–'}</dd></div><div><dt>1-ელ კურსორზე</dt><dd>{value(marks[0])}</dd></div><div><dt>მე-2 კურსორზე</dt><dd>{value(marks[1])}</dd></div></dl>}
    {leads}
    <div className="scopebar"><label>1-ის ზღვარი <select value={q.level} onChange={(e) => change({ ...q, level: +e.target.value })}>{levels.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></label>
      <label>რიცხვი <select value={q.base} onChange={(e) => change({ ...q, base: +e.target.value as LogicScan['base'] })}><option value={10}>ათობითი</option><option value={2}>ორობითი</option><option value={16}>თექვსმეტობითი</option></select></label></div>
  </div>;
}

type Row = { name: string; no: number; bits: { first: number; at: number[] } };
function Screen({ rows, bus, from, start, stop, span, at, marks, setMarks, pan }: { rows: Row[]; bus?: { from: number; to: number; text: string }[]; from: number; start: number; stop: number; span: number; at?: number; marks: [number, number]; setMarks(m: [number, number]): void; pan?(share: number): void }) {
  const box = useRef<HTMLDivElement>(null), [W, setW] = useState(420), drag = useRef<{ n: number; x: number }>(undefined);
  useEffect(() => { const el = box.current!, View = el.ownerDocument.defaultView as unknown as typeof globalThis, ro = new View.ResizeObserver(() => { if (el.clientWidth) setW(el.clientWidth); }); ro.observe(el); return () => ro.disconnect(); }, []);
  const w = Math.max(80, W - LABEL - 12), X = (t: number) => LABEL + ((t - from) / span) * w, body = TOP + rows.length * ROW, H = body + (bus ? ROW : 0) + 6, x0 = X(start), x1 = Math.max(x0, X(stop));
  const move = (e: React.PointerEvent) => { const d = drag.current; if (!d) return; if (d.n < 0) { pan?.((e.clientX - d.x) / w); d.x = e.clientX; return; } const r = e.currentTarget.getBoundingClientRect(), v = Math.min(1, Math.max(0, (e.clientX - r.left - LABEL) / w)); setMarks(d.n ? [marks[0], v] : [v, marks[1]]); };
  const grab = (e: React.PointerEvent<SVGSVGElement>) => { const x = (e.clientX - e.currentTarget.getBoundingClientRect().left - LABEL) / w, far = marks.map((m) => Math.abs(m - x) * w), n = far[0] < far[1] ? 0 : 1; if (far[n] > 14 && !pan) return; e.currentTarget.setPointerCapture(e.pointerId); drag.current = { n: far[n] > 14 ? -1 : n, x: e.clientX }; };
  return <div className="screen bits" ref={box} style={{ height: H }}><svg width={W} height={H} role="img" aria-label="არხების დროითი დიაგრამა" onPointerDown={grab} onPointerMove={move} onPointerUp={() => { drag.current = undefined; }} onPointerCancel={() => { drag.current = undefined; }}>
    {Array.from({ length: 11 }, (_, i) => <line key={i} x1={LABEL + (i * w) / 10} x2={LABEL + (i * w) / 10} y1={TOP - 4} y2={H - 4} />)}
    {rows.map((r, i) => { const base = TOP + i * ROW + 27, y = (b: number) => base - b * 19; let b = r.bits.first, d = `M${x0.toFixed(1)},${y(b)}`; for (const t of r.bits.at) { const x = X(t); if (x <= x0) { b = 1 - b; d = `M${x0.toFixed(1)},${y(b)}`; continue; } d += `H${x.toFixed(1)}V${y(1 - b)}`; b = 1 - b; } d += `H${x1.toFixed(1)}`;
      return <g key={r.no}><line x1={LABEL} x2={LABEL + w} y1={base + 4} y2={base + 4} /><circle cx={13} cy={base - 9} r={6} fill={leadColors[r.no]} stroke="#cfd8d4" /><text x={25} y={base - 4} className="nm">{r.name.length > 5 ? `${r.name.slice(0, 5)}…` : r.name}</text><text x={LABEL - 8} y={base - 4} textAnchor="end">D{r.no}</text><path d={d} style={{ stroke: inks[r.no] }} /></g>; })}
    {bus && <g><text x={7} y={body + 22} className="nm sum">რიცხვი</text>{bus.map((s, i) => { const a = X(s.from), b = X(s.to), n = Math.min(4, (b - a) / 2), m = body + 17; return b - a < 1.2 ? null : <g key={i}><path className="word" d={`M${a},${m}L${a + n},${m - 12}H${b - n}L${b},${m}L${b - n},${m + 12}H${a + n}Z`} />{b - a > s.text.length * 8 + 3 && <text x={(a + b) / 2} y={m + 5} textAnchor="middle" className="val">{s.text}</text>}</g>; })}</g>}
    {at !== undefined && at >= from && at <= from + span && <><path className="trg" d={`M${X(at) - 6},2h12l-6,10z`} /><line x1={X(at)} x2={X(at)} y1={12} y2={H - 4} className="trl" /></>}
    {marks.map((m, i) => { const x = LABEL + m * w; return <g key={i} className="mark" tabIndex={0} role="slider" aria-label={`კურსორი ${i + 1}`} aria-valuenow={Math.round(m * 100)} aria-valuemin={0} aria-valuemax={100} onKeyDown={(e) => { const d = e.key === 'ArrowRight' ? 0.01 : e.key === 'ArrowLeft' ? -0.01 : 0; if (!d) return; e.preventDefault(); e.stopPropagation(); const v = Math.min(1, Math.max(0, m + d)); setMarks(i ? [marks[0], v] : [v, marks[1]]); }}><line x1={x} x2={x} y1={4} y2={H - 4} /><rect x={x - 8} y={2} width={16} height={15} rx={4} /><text x={x} y={14} textAnchor="middle">{i + 1}</text></g>; })}
  </svg></div>;
}
