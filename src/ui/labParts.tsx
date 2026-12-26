import { useRef } from 'react';
import type { LabParam } from '../lab/items';
import { param } from '../lab/items';
import { bAt, magnetics, mForce } from '../lab/magnet';
import { PASS, speedOf, type Motion } from '../lab/motion';
import { armReading, forceOn, leafAngle, place, restAngle, sense, settle, type Angles, type Solved } from '../lab/physics';
import { isRig, paramOf, rigs } from '../lab/rigs';
import type { LabDef, LabItem, LabProject } from '../lab/types';

/* ლაბორატორიისა და სტატიაში ჩასმული ცდის საერთო ნაწილი. */
export const signed = (v: number, d = 1) => { const s = Math.abs(v) < 0.5 * 10 ** -d ? '0' : Math.abs(v).toFixed(d).replace(/\.0+$/, ''); return s === '0' ? s : `${v > 0 ? '+' : '−'}${s}`; };
export const tesla = (b: number) => (b >= 1e-3 ? `${(b * 1000).toFixed(1)} mT` : `${(b * 1e6).toFixed(0)} µT`);
export const speedText = (v: number) => { if (v < 1) return '0'; const p = Math.floor(Math.log10(v)); return `${(v / 10 ** p).toFixed(1)}·10${[...String(p)].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join('')} m/s`; };
export const plain = (v: number, d: number) => { const s = v.toFixed(d); return +s === 0 ? s.replace('-', '') : s.replace('-', '−'); };
export type Flag = 'signs' | 'forces' | 'lines' | 'levels' | 'map' | 'blines' | 'filings';
export const layerNames: [Flag, string][] = [['signs', 'მუხტები'], ['forces', 'ძალები'], ['lines', 'ველის წირები'], ['levels', 'ეკვიპოტენციალები'], ['map', 'პოტენციალის ფერი'], ['blines', 'მაგნიტური ველის წირები'], ['filings', 'რკინის ნაქლიბი']];
export const MAGNETIC = new Set<Flag>(['blines', 'filings']);
export const FORCED = new Set<LabDef>(['ball', 'pendulum', 'metal', 'plate', 'ebonite', 'glass', 'wool', 'silk', 'electroscope', 'cage']);
export const PUSHED = new Set<LabDef>(['magnet', 'iron', 'wire']);
/** მაგნიტის გატარების სიჩქარეები, cm/s. */
export const speeds = [10, 20, 40, 60];
export const readArm = (q: LabItem, m: Motion) => armReading(q, m.arms[q.uuid]?.angle ?? restAngle);
/** ძალა ყოველ საგანზე. სადენი ისრების გამორთვის შემდეგაც იღუნება, ამიტომ მისი ძალა ყოველთვის გვჭირდება. */
export function forcesOf(p: LabProject, solved: Solved) {
  const field = p.items.some((q) => PUSHED.has(q.def)) ? magnetics(p.items) : undefined;
  return new Map(p.items.filter((q) => (p.layers.forces && FORCED.has(q.def)) || PUSHED.has(q.def)).map((q): [string, [number, number]] => { if (!PUSHED.has(q.def)) return [q.uuid, forceOn(solved.sources, q.uuid)]; const f = mForce(field!, q); return [q.uuid, [f.x, f.z]]; }));
}
/** საგანი მიზნამდე მცირე ნაბიჯებით მიდის, რომ სხვა საგანს არ გადაახტეს და ხახუნის გზაც სწორად დაითვალოს. */
export function carry(items: LabItem[], id: string, x: number, z: number, angles: Angles): LabItem[] {
  const q0 = items.find((o) => o.uuid === id); if (!q0) return items; const n = Math.max(1, Math.min(30, Math.ceil(Math.hypot(x - q0.x, z - q0.z) / 1.2)));
  for (let i = 0; i < n; i++) { const q = items.find((o) => o.uuid === id)!, k = 1 / (n - i), next = place({ ...q, x: q.x + (x - q.x) * k, z: q.z + (z - q.z) * k }, items.filter((o) => o !== q)); if (Math.hypot(next.x - q.x, next.z - q.z) < 1e-4) break; items = settle(items, items.map((o) => (o === q ? next : o)), angles); }
  return items;
}
/** მაგნიტი კოჭის ღერძზე დგება და მუდმივი სიჩქარით გადის მასში. */
export function passMagnet(items: LabItem[], coil: LabItem, magnet: LabItem, speed: number, m: Motion): LabItem[] {
  const a = (coil.rot * Math.PI) / 180; m.coils[coil.uuid] = { emf: 0, peak: 0, run: { id: magnet.uuid, at: -PASS, from: -PASS, speed, done: false } };
  return items.map((q) => (q.uuid === magnet.uuid ? { ...q, x: coil.x - PASS * Math.cos(a), z: coil.z - PASS * Math.sin(a), rot: coil.rot } : q));
}
/** საგნის ჩვენება მაგიდის თავზე. */
export function captionOf(q: LabItem, project: LabProject, solved: Solved, motion: Motion, forces: Map<string, [number, number]>): string | undefined {
  if (isRig(q.def)) { const r = rigs[q.def]; return r.caption?.(paramOf(r, q), motion.rigs[q.uuid] ?? r.init); }
  if (q.def === 'sensor') { const m = sense(project, solved.sources, q); return `E = ${plain(m.e, 1)} kV/m, V = ${plain(m.v, 2)} kV`; }
  if (q.def === 'electroscope') return `${leafAngle(solved.leaves.get(q.uuid) ?? 0).toFixed(0)}°`; if (q.def === 'balance') { const m = readArm(q, motion); return m.contact ? undefined : `r = ${m.r.toFixed(2)} cm, F = ${m.force.toFixed(2)} mN`; }
  if (q.def === 'particle') { const f = motion.flights[q.uuid]; return f ? `v = ${speedText(speedOf(q, f))}` : undefined; } if (q.def === 'bits' || q.def === 'compass' || q.def === 'beam' || q.def === 'millikan' || (q.def === 'coil' && param(q, 'mode') === 1)) return undefined;
  if (q.def === 'hall') { const [x, z] = bAt(magnetics(project.items), q.x / 100, q.z / 100); return `B = ${tesla(Math.hypot(x, z))}`; } if (q.def === 'coil') return `U = ${((motion.coils[q.uuid]?.emf ?? 0) * 1000).toFixed(0).replace(/^-0$/, '0')} mV`; if (q.def === 'pipe') { const t = motion.falls[q.uuid]; return t ? `t = ${t.t.toFixed(2)} s` : undefined; }
  if (PUSHED.has(q.def)) { const g = forces.get(q.uuid), n = g && project.layers.forces ? Math.hypot(...g) : 0, t = n >= 1e-5 ? `F = ${n < 0.01 ? `${(n * 1000).toFixed(2)} mN` : n < 0.1 ? `${(n * 1000).toFixed(0)} mN` : `${n.toFixed(1)} N`}` : ''; return q.def === 'wire' ? `I = ${signed(param(q, 'current'), 0)} A${t && `, ${t}`}` : n >= 0.002 ? t : undefined; }
  const f = forces.get(q.uuid), mn = f ? Math.hypot(...f) * 1000 : 0, parts = [project.layers.signs && Math.abs(q.q) >= 0.05 ? `${signed(q.q)} nC` : '', mn >= 0.005 ? `F = ${mn < 0.1 ? mn.toFixed(3) : mn.toFixed(2)} mN` : ''].filter(Boolean); return parts.length ? parts.join(', ') : undefined;
}

/** მცოცი: გადაადგილების დასაწყისი „უკან“ ღილაკში ერთ ნაბიჯად ხვდება. */
export function Slide({ name, unit, min, max, step, value, set, sign, digits = 0 }: { digits?: number; name: string; unit: string; min: number; max: number; step: number; value: number; set: (v: number, track: boolean) => void; sign?: boolean }) {
  const fresh = useRef(true);
  return <label className="field range"><span>{name} <b>{sign ? signed(value, Math.max(1, digits)) : value.toFixed(digits)}{unit}</b></span><input type="range" min={min} max={max} step={step} value={value} onPointerDown={() => { fresh.current = true; }} onKeyDown={() => { fresh.current = true; }} onChange={(e) => { set(+e.target.value, fresh.current); fresh.current = false; }} /></label>;
}
export function Param({ x, value, set }: { x: LabParam; value: number; set: (v: number, track: boolean) => void }) {
  if (x.options) return <div className="field"><span>{x.name}</span><div className="chips">{x.options.map(([v, t]) => <button key={v} aria-pressed={v === value} onClick={() => set(v, true)}>{t}</button>)}</div></div>;
  return <Slide name={x.name} unit={x.unit ?? ''} min={x.min} max={x.max} step={x.step} value={value} digits={x.digits} sign={x.sign} set={(v, track) => set(Number(v.toFixed(3)), track)} />;
}
