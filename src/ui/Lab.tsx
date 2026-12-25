import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { experiments, open, type View } from '../lab/experiments';
import { beam, beamPath, dropCharge, dropSpeed, misfit } from '../lab/devices';
import { labGroups, labItems, labName, param, type LabParam } from '../lab/items';
import { bAt, isMagnetic, magnetics, mForce, nearestSource } from '../lab/magnet';
import { advance, isElectron, launch, newBits, PASS, pose, speedOf, still, topSpeed, type Motion } from '../lab/motion';
import { armReading, forceOn, freePlace, isCloth, isMetal, isRod, leafAngle, place, relax, restAngle, sense, settle, solve, spark, type Solved } from '../lab/physics';
import { kinds, valuesOf } from '../lab/records';
import { emptyLab, lab, parseLab, useLab } from '../lab/store';
import { TABLE, type LabDef, type LabItem, type LabProject, type Layers, type Row, type RowKind } from '../lab/types';
import { newId } from '../model/uuid';
import { labelHeight, LabScene, labThumbnails } from '../three/lab';
import { fit, LabChart } from './LabChart';
import { Learn } from './Learn';
import { Microscope } from './Microscope';

const signed = (v: number, d = 1) => { const s = Math.abs(v) < 0.5 * 10 ** -d ? '0' : Math.abs(v).toFixed(d).replace(/\.0+$/, ''); return s === '0' ? s : `${v > 0 ? '+' : '−'}${s}`; };
const tesla = (b: number) => (b >= 1e-3 ? `${(b * 1000).toFixed(1)} mT` : `${(b * 1e6).toFixed(0)} µT`);
const speedText = (v: number) => { if (v < 1) return '0'; const p = Math.floor(Math.log10(v)); return `${(v / 10 ** p).toFixed(1)}·10${[...String(p)].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join('')} m/s`; };
const plain = (v: number, d: number) => { const s = v.toFixed(d); return +s === 0 ? s.replace('-', '') : s.replace('-', '−'); };
type Flag = 'signs' | 'forces' | 'lines' | 'levels' | 'map' | 'blines' | 'filings';
const layerNames: [Flag, string][] = [['signs', 'მუხტები'], ['forces', 'ძალები'], ['lines', 'ველის წირები'], ['levels', 'ეკვიპოტენციალები'], ['map', 'პოტენციალის ფერი'], ['blines', 'მაგნიტური ველის წირები'], ['filings', 'რკინის ნაქლიბი']];
const MAGNETIC = new Set<Flag>(['blines', 'filings']);
const FORCED = new Set<LabDef>(['ball', 'pendulum', 'metal', 'plate', 'ebonite', 'glass', 'wool', 'silk', 'electroscope', 'cage']);
const PUSHED = new Set<LabDef>(['magnet', 'iron', 'wire']);
/** მაგნიტის გატარების სიჩქარეები, cm/s. */
const speeds = [10, 20, 40, 60];
const wideOpen = (k: string, v?: boolean) => { try { if (v === undefined) return localStorage.getItem(`gonieri.${k}`); localStorage.setItem(`gonieri.${k}`, v ? '1' : '0'); } catch { /* არ არის აუცილებელი */ } return null; };
/** რამდენი სანტიმეტრით უნდა დაშორდეს ბარათი საგნის ცენტრს. */
const reach: Partial<Record<LabDef, number>> = { balance: 17, plate: 10, metal: 10, ebonite: 5, glass: 5, electroscope: 7, bits: 7, sensor: 6, pendulum: 5, cage: 10, magnet: 8, compass: 5, hall: 6, wire: 4, coil: 8, beam: 12, millikan: 8, pipe: 5 };
/** შესრულებული ნაბიჯები; სხვა გვერდიდან დაბრუნებისას არ იკარგება. */
const progress = new Map<string, number>();
type Drag = { k: 'item'; id: string; height: number; dx: number; dz: number; from: LabProject; moved: boolean; x: number; y: number } | { k: 'new'; def: LabDef; x: number; y: number; moved: boolean };

export function Lab() {
  const { project, past, future } = useLab(), host = useRef<HTMLDivElement>(null), scene = useRef<LabScene>(undefined), file = useRef<HTMLInputElement>(null), tags = useRef<HTMLDivElement>(null), card = useRef<HTMLDivElement>(null), panel = useRef<HTMLDivElement>(null);
  const [selected, select] = useState<string>(), [view, setView] = useState<'top' | 'angle'>('angle'), [message, setMessage] = useState(''), [broken, setBroken] = useState(false), [pics, setPics] = useState<Record<string, string>>({}), [axis, setAxis] = useState<string>('r'), [kind, setKind] = useState<RowKind>('balance'), [quantity, setQuantity] = useState(0), [grain, setGrain] = useState(2.4), [speed, setSpeed] = useState(20), [group, setGroup] = useState<string>(labGroups[0]), [passed, setPassed] = useState(() => progress.get(lab.get().project.uuid) ?? 0), [, tick] = useState(0), [carrying, setCarrying] = useState(false), [show, setShow] = useState(() => wideOpen('show') !== '0' && innerWidth > 720), [book, setBook] = useState(false), [list, setList] = useState(false);
  const motion = useRef<Motion>(still()), forces = useRef(new Map<string, [number, number]>()), solved = useRef<Solved>(undefined), drag = useRef<Drag>(undefined), dirty = useRef(true), chosen = useRef(selected); chosen.current = selected;
  const angles = () => pose(motion.current);
  if (!solved.current) solved.current = solve(project.items);
  const experiment = experiments.find((e) => e.id === project.experiment), item = project.items.find((q) => q.uuid === selected);

  /** ყველა ცვლილება აქ გადის: ხახუნი, შეხება და გამტარების წონასწორობა ერთდროულად ითვლება. from: „უკან“ ღილაკის მდგომარეობა. */
  const change = useCallback((items: LabItem[], from?: LabProject, more: Partial<LabProject> = {}) => { const p = lab.get().project; lab.edit({ ...p, ...more, items: settle(p.items, items, angles()) }, from); }, []);
  const edit = useCallback((id: string, c: Partial<LabItem>, track = true) => { const p = lab.get().project; change(p.items.map((q) => (q.uuid === id ? { ...q, ...c } : q)), track ? p : undefined); }, [change]);
  const patch = (c: Partial<LabProject>, track = true) => { const p = lab.get().project; lab.edit({ ...p, ...c }, track ? p : undefined); };

  const logged = useRef(new Set<string>()), log = useCallback((r: Row) => { const p = lab.get().project; setKind(r.kind); setQuantity(0);
    // რვეული მიკროსკოპს ადგილს წაართმევდა, ამიტომ წვეთების ცდაში ის საკმარისი გაზომვების შემდეგ იხსნება
    if (r.kind !== 'millikan' || p.rows.filter((q) => q.kind === 'millikan').length >= 5) setBook(true); lab.edit({ ...p, rows: [...p.rows, r].slice(-200) }, p); }, []);
  useEffect(() => {
    setPics(labThumbnails()); let s: LabScene; try { s = scene.current = new LabScene(host.current!); } catch { setBroken(true); return; }
    let shown = 0, cool = 0; const spot = { id: '', n: 0 };
    s.onFrame = (dt) => {
      const m = motion.current, p = lab.get().project, r = advance(p.items, m, dt, dirty.current, drag.current?.k === 'item' && drag.current.moved ? drag.current.id : undefined); cool -= dt;
      if (r.items !== p.items) { lab.edit({ ...p, items: r.items }); dirty.current = true; }
      // შეხებისას ტოლი ბურთულები მუხტს შუაზე იყოფს
      const b = r.contact ? r.items.find((q) => q.uuid === r.contact) : undefined; if (b && Math.abs(b.q - (b.q2 ?? 0)) > 0.01) { const half = (b.q + (b.q2 ?? 0)) / 2; change(lab.get().project.items.map((o) => (o === b ? { ...o, q: half, q2: half } : o))); setMessage('ბურთულები ერთმანეთს შეეხო და მათი მუხტი გათანაბრდა.'); }
      if (r.moving || dirty.current) {
        let now = lab.get().project; const at = angles(); dirty.current = false; solved.current = solve(now.items, at);
        const pair = cool <= 0 ? spark(now.items, solved.current, at) : undefined;
        if (pair) { cool = 0.35; const [a, c] = pair.map((id) => solved.current!.sources.filter((q) => q.owner === id)); let best = Infinity, ends: [[number, number], [number, number]] = [[0, 0], [0, 0]]; for (const x of a) for (const y of c) { const d = Math.hypot(x.x - y.x, x.z - y.z); if (d < best) { best = d; const u = (y.x - x.x) / d, v = (y.z - x.z) / d; ends = [[(x.x + u * (x.r ?? 0.003)) * 100, (x.z + v * (x.r ?? 0.003)) * 100], [(y.x - u * (y.r ?? 0.003)) * 100, (y.z - v * (y.r ?? 0.003)) * 100]]; } } s.flash(...ends); lab.edit({ ...now, items: relax(now.items, at, [pair]) }); now = lab.get().project; solved.current = solve(now.items, at); setMessage('ნაპერწკალი! ველი 3 MV/m-ს გასცდა, ჰაერი გაირღვა და მუხტი ერთი გამტარიდან მეორეზე გადავიდა.'); }
        // სადენი ისრების გამორთვის შემდეგაც იღუნება, ამიტომ მისი ძალა ყოველთვის გვჭირდება
        const field = now.items.some((q) => PUSHED.has(q.def)) ? magnetics(now.items) : undefined; forces.current = new Map(now.items.filter((q) => (now.layers.forces && FORCED.has(q.def)) || PUSHED.has(q.def)).map((q): [string, [number, number]] => { if (!PUSHED.has(q.def)) return [q.uuid, forceOn(solved.current!.sources, q.uuid)]; const f = mForce(field!, q); return [q.uuid, [f.x, f.z]]; }));
        s.set(now, solved.current, m, forces.current); if (performance.now() - shown > 90 || !r.moving) { shown = performance.now(); tick((k) => k + 1); }
      }
      // ავტომატური ცდების შედეგი რვეულში თავისით იწერება
      for (const q of lab.get().project.items) {
        const c = m.coils[q.uuid], f = m.falls[q.uuid]; if (c?.run?.done) { const v = c.run.speed; c.run = undefined; log({ kind: 'coil', values: [v, Math.round(Math.abs(c.peak) * 1000), param(q, 'turns')] }); }
        if (f?.done && !logged.current.has(q.uuid)) { logged.current.add(q.uuid); log({ kind: 'pipe', values: [param(q, 'wall'), Number(f.t.toFixed(2)), param(q, 'stuff') + (param(q, 'slit') && param(q, 'stuff') !== 3 ? 10 : 0)] }); }
      }
      // ახლოს მდგომი საგნების წარწერები ერთმანეთის თავზე ლაგდება და არ იფარება
      const taken: [number, number, number][] = [];
      for (const el of tags.current?.children ?? []) { const q = lab.get().project.items.find((o) => o.uuid === (el as HTMLElement).dataset.id); if (!q) continue; const w = m.swings[q.uuid], [x, y] = s.screen(q.x + (w?.x ?? 0), labelHeight[q.def], q.z + (w?.z ?? 0)); const half = (el as HTMLElement).offsetWidth / 2; let up = y - (s.top && q.def !== 'balance' ? 24 : 0); for (let i = 0; i < 6 && taken.some(([a, b, c]) => Math.abs(a - x) < half + c + 3 && Math.abs(b - up) < 23); i++) up -= 24; taken.push([x, up, half]); (el as HTMLElement).style.transform = `translate(${x.toFixed(1)}px,${up.toFixed(1)}px) translate(-50%,0px) translateY(-100%)`; }
      // ბარათი საგნის გვერდით დგას და მას არ ფარავს
      const c = card.current, q = c && lab.get().project.items.find((o) => o.uuid === chosen.current), el = host.current!;
      if (c && q) {
        const R = reach[q.def] ?? 4, [x0, y0] = s.screen(q.x, TABLE.y - 3, q.z), [x1] = s.screen(q.x + R, TABLE.y - 3, q.z), g = Math.abs(x1 - x0) + 16, w = c.offsetWidth, h = Math.min(c.offsetHeight, el.clientHeight - 24), W = el.clientWidth - (panel.current ? panel.current.offsetWidth + 24 : 12), H = el.clientHeight - 12;
        const fit = (x: number, y: number): [number, number] => [Math.max(12, Math.min(W - w, x)), Math.max(12, Math.min(H - h, y))], spots = [fit(x0 + g, y0 - h / 2), fit(x0 - g - w, y0 - h / 2), fit(x0 - w / 2, y0 + g), fit(x0 - w / 2, y0 - g - h), fit(12, H), fit(W, H), fit(12, 12)];
        // იმ ადგილს ვირჩევთ, სადაც ბარათი ყველაზე ნაკლებ საგანს დაფარავს
        const seen = lab.get().project.items.flatMap((o) => { const a = (o.rot * Math.PI) / 180, long = isRod(o) ? [0, -7, -14, -20] : o.def === 'particle' ? [0, 8, 16, 24] : [0]; return long.flatMap((k) => [TABLE.y, 4].map((y) => ({ p: s.screen(o.x + k * Math.cos(a), y, o.z + k * Math.sin(a)), cost: o === q ? 3 : 1 }))); });
        if (q.def === 'sensor' || q.def === 'balance') { const [lx, ly] = s.screen(q.x, labelHeight[q.def], q.z); for (const k of [-80, 0, 80]) seen.push({ p: [lx + k, ly - (s.top ? 36 : 12)], cost: 1 }); }
        const cost = spots.map(([x, y], n) => n * 0.1 + seen.reduce((a, { p: [px, py], cost: v }) => a + (px > x - 14 && px < x + w + 14 && py > y - 14 && py < y + h + 14 ? v : 0), 0)), best = cost.indexOf(Math.min(...cost)); if (spot.id !== q.uuid || cost[spot.n] > cost[best] + 0.9) { spot.id = q.uuid; spot.n = best; }
        const [x, y] = spots[spot.n]; c.style.transform = `translate(${Math.round(x)}px,${Math.round(y + el.offsetTop)}px)`; c.style.maxHeight = innerWidth > 720 ? `${el.clientHeight - 24}px` : '';
      }
    };
    return () => { s.dispose(); scene.current = undefined; };
  }, [change]);
  const busy = !!project.items.length; useEffect(() => { scene.current?.inset(busy && show && innerWidth > 720 ? 258 : 0); }, [busy, show]);
  useEffect(() => { dirty.current = true; }, [project]);
  useEffect(() => { scene.current?.select(selected); }, [selected, project]);
  useEffect(() => { if (!message) return; const t = setTimeout(() => setMessage(''), 5200); return () => clearTimeout(t); }, [message]);

  const now: View = { project, solved: solved.current, motion: motion.current, axis, grain };
  useEffect(() => { if (experiment && passed < experiment.steps.length && !dirty.current && experiment.steps[passed].done(now)) { progress.set(project.uuid, passed + 1); setPassed(passed + 1); } });
  const start = (p: LabProject) => { const old = lab.get().project; motion.current = still(); setList(false); setBook(!!p.rows.length); select(p.items.length === 1 ? p.items[0].uuid : undefined); logged.current.clear(); setAxis('r'); setGrain(2.4); setQuantity(0); setKind(p.rows[0]?.kind ?? 'sensor'); setPassed(0); lab.edit({ ...p, uuid: newId() }, old); setView('angle'); requestAnimationFrame(() => requestAnimationFrame(() => scene.current?.view('angle'))); };

  const add = (def: LabDef, at?: [number, number]) => {
    const p = lab.get().project; if (p.items.length >= 40) return setMessage('მაგიდაზე მეტი საგანი აღარ ეტევა.');
    const base: LabItem = { uuid: newId(), def, x: at?.[0] ?? 0, z: at?.[1] ?? 0, rot: 0, q: def === 'ball' || def === 'balance' ? 20 : def === 'plate' ? 40 : def === 'particle' ? -1 : 0, ...(def === 'balance' ? { q2: 20, head: 0 } : {}), ...(def === 'cage' ? { lift: true } : {}) }, q = freePlace(base, p.items);
    if (!q) return setMessage('ამ საგნისთვის თავისუფალი ადგილი ვერ მოიძებნა. მაგიდიდან რამე აიღეთ.'); change([...p.items, q], p); select(q.uuid);
  };
  const remove = useCallback((id: string) => { const p = lab.get().project; change(p.items.filter((q) => q.uuid !== id), p); select(undefined); }, [change]);
  const turn = useCallback((id: string, by: number) => { const p = lab.get().project, q = p.items.find((o) => o.uuid === id); if (!q) return; const others = p.items.filter((o) => o !== q), next = place({ ...q, rot: (((q.rot + by) % 360) + 360) % 360 }, others); change(p.items.map((o) => (o === q ? next : o)), p); }, [change]);
  /** საგანი მიზნამდე მცირე ნაბიჯებით მიდის, რომ სხვა საგანს არ გადაახტეს და ხახუნის გზაც სწორად დაითვალოს. */
  const moveTo = useCallback((id: string, x: number, z: number) => {
    const p = lab.get().project; let items = p.items; const q0 = items.find((o) => o.uuid === id); if (!q0) return; const n = Math.max(1, Math.min(30, Math.ceil(Math.hypot(x - q0.x, z - q0.z) / 1.2)));
    for (let i = 0; i < n; i++) { const q = items.find((o) => o.uuid === id)!, k = 1 / (n - i), next = place({ ...q, x: q.x + (x - q.x) * k, z: q.z + (z - q.z) * k }, items.filter((o) => o !== q)); if (Math.hypot(next.x - q.x, next.z - q.z) < 1e-4) break; items = settle(items, items.map((o) => (o === q ? next : o)), angles()); }
    if (items !== p.items) lab.edit({ ...p, items });
  }, []);

  useEffect(() => {
    const el = host.current!, down = (e: PointerEvent) => {
      const s = scene.current; if (!s || e.target !== s.canvas || e.button !== 0) return; const h = s.hit(e.clientX, e.clientY); s.controls.enabled = !h; if (!h) { drag.current = undefined; select(undefined); return; }
      const p = lab.get().project, q = p.items.find((o) => o.uuid === h.id)!, at = s.pointAt(e.clientX, e.clientY, h.height); select(h.id); if (at) drag.current = { k: 'item', id: h.id, height: h.height, dx: q.x - at[0], dz: q.z - at[1], from: p, moved: false, x: e.clientX, y: e.clientY };
    };
    const move = (e: PointerEvent) => {
      const s = scene.current, d = drag.current; if (!s) return; if (!d) { if (e.target === s.canvas && e.pointerType === 'mouse' && !e.buttons) s.canvas.style.cursor = s.hit(e.clientX, e.clientY) ? 'grab' : ''; return; }
      if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4) return; if (!d.moved && d.k === 'item') setCarrying(true); d.moved = true;
      if (d.k === 'item') { const at = s.pointAt(e.clientX, e.clientY, d.height); if (at) moveTo(d.id, at[0] + d.dx, at[1] + d.dz); s.canvas.style.cursor = 'grabbing'; }
      else { const at = s.inside(e.clientX, e.clientY) ? s.pointAt(e.clientX, e.clientY, 0) : undefined, on = at && Math.abs(at[0]) < TABLE.w && Math.abs(at[1]) < TABLE.d; s.ghost(at && { uuid: 'ghost', def: d.def, x: at[0], z: at[1], rot: 0, q: 0 }, !!on); }
    };
    const up = (e: PointerEvent) => {
      const s = scene.current, d = drag.current; drag.current = undefined; if (s) { s.controls.enabled = true; s.ghost(); s.canvas.style.cursor = ''; } setCarrying(false); if (!d) return;
      if (d.k === 'item') { if (d.moved && lab.get().project !== d.from) lab.edit(lab.get().project, d.from); }
      else if (e.type === 'pointerup') { if (!d.moved) return; const at = s?.inside(e.clientX, e.clientY) ? s.pointAt(e.clientX, e.clientY, 0) : undefined; if (at && Math.abs(at[0]) < TABLE.w && Math.abs(at[1]) < TABLE.d) add(d.def, at); }
    };
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('input:not([type=range]),select,textarea')) return; const id = chosen.current;
      if ((e.ctrlKey || e.metaKey) && ['KeyZ', 'KeyY'].includes(e.code)) { e.preventDefault(); if (e.code === 'KeyY' || e.shiftKey) lab.redo(); else lab.undo(); return; } if (!id || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'Delete' || e.code === 'Backspace') { e.preventDefault(); remove(id); } else if (e.code === 'KeyR') turn(id, e.shiftKey ? -15 : 15); else if (e.code === 'Escape') select(undefined);
      else if (e.code.startsWith('Arrow') && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); const q = lab.get().project.items.find((o) => o.uuid === id), from = lab.get().project; if (q) { moveTo(id, q.x + (e.code === 'ArrowRight' ? 1 : e.code === 'ArrowLeft' ? -1 : 0), q.z + (e.code === 'ArrowDown' ? 1 : e.code === 'ArrowUp' ? -1 : 0)); if (lab.get().project !== from) lab.edit(lab.get().project, from); } }
    };
    el.addEventListener('pointerdown', down, true); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('keydown', key);
    return () => { el.removeEventListener('pointerdown', down, true); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('keydown', key); };
  }, [moveTo, remove, turn]);

  const record = log;
  const save = () => { const url = URL.createObjectURL(new Blob([JSON.stringify(project, null, 1)], { type: 'application/json' })); Object.assign(document.createElement('a'), { href: url, download: `${project.title.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'ცდა'}.lab.json` }).click(); setTimeout(() => URL.revokeObjectURL(url), 10000); };
  const load = async (f?: File) => { if (!f) return; try { start(parseLab(await f.text())); } catch (e) { setMessage((e as Error).message); } };
  const read = (q: LabItem) => armReading(q, motion.current.arms[q.uuid]?.angle ?? restAngle), step = useMemo(() => scene.current?.step(), [project, passed, solved.current]);
  const caption = (q: LabItem): string | undefined => {
    if (q.def === 'sensor') { const m = sense(project, solved.current!.sources, q); return `E = ${plain(m.e, 1)} kV/m, V = ${plain(m.v, 2)} kV`; }
    if (q.def === 'electroscope') return `${leafAngle(solved.current!.leaves.get(q.uuid) ?? 0).toFixed(0)}°`; if (q.def === 'balance') { const m = read(q); return m.contact ? undefined : `r = ${m.r.toFixed(2)} cm, F = ${m.force.toFixed(2)} mN`; }
    if (q.def === 'particle') { const f = motion.current.flights[q.uuid]; return f ? `v = ${speedText(speedOf(q, f))}` : undefined; } if (q.def === 'bits' || q.def === 'compass' || q.def === 'beam' || q.def === 'millikan' || (q.def === 'coil' && param(q, 'mode') === 1)) return undefined;
    if (q.def === 'hall') { const [x, z] = bAt(magnetics(project.items), q.x / 100, q.z / 100); return `B = ${tesla(Math.hypot(x, z))}`; } if (q.def === 'coil') return `U = ${((motion.current.coils[q.uuid]?.emf ?? 0) * 1000).toFixed(0).replace(/^-0$/, '0')} mV`; if (q.def === 'pipe') { const t = motion.current.falls[q.uuid]; return t ? `t = ${t.t.toFixed(2)} s` : undefined; }
    if (PUSHED.has(q.def)) { const g = forces.current.get(q.uuid), n = g && project.layers.forces ? Math.hypot(...g) : 0, t = n >= 1e-5 ? `F = ${n < 0.01 ? `${(n * 1000).toFixed(2)} mN` : n < 0.1 ? `${(n * 1000).toFixed(0)} mN` : `${n.toFixed(1)} N`}` : ''; return q.def === 'wire' ? `I = ${signed(param(q, 'current'), 0)} A${t && `, ${t}`}` : n >= 0.002 ? t : undefined; }
    const f = forces.current.get(q.uuid), mn = f ? Math.hypot(...f) * 1000 : 0, parts = [project.layers.signs && Math.abs(q.q) >= 0.05 ? `${signed(q.q)} nC` : '', mn >= 0.005 ? `F = ${mn < 0.1 ? mn.toFixed(3) : mn.toFixed(2)} mN` : ''].filter(Boolean); return parts.length ? parts.join(', ') : undefined;
  };

  return (
    <div className="workshop lab">
      <div className="toolbar" role="toolbar" aria-label="ლაბორატორია">
        <span><button onClick={lab.undo} disabled={!past.length}>უკან</button><button onClick={lab.redo} disabled={!future.length}>წინ</button></span>
        <span className="segmented" role="group" aria-label="ხედი">{([['angle', '3D'], ['top', 'ზემოდან']] as const).map(([k, t]) => <button key={k} aria-pressed={view === k} onClick={() => { setView(k); scene.current?.view(k); }}>{t}</button>)}</span>
        <span className="files edit"><input className="title" aria-label="ცდის სახელი" value={project.title} maxLength={80} onChange={(e) => patch({ title: e.target.value }, false)} /><button onClick={() => start(emptyLab())}>ახალი</button><button onClick={() => file.current!.click()}>გახსნა</button><button onClick={save} disabled={!project.items.length}>შენახვა</button><input ref={file} type="file" accept=".json" hidden onChange={(e) => { void load(e.target.files?.[0]); e.target.value = ''; }} /></span>
      </div>
      <div className="palette">
        {labGroups.map((g) => <section key={g}><h2><button aria-expanded={group === g} onClick={() => setGroup(group === g ? '' : g)}><i aria-hidden="true">{group === g ? '▾' : '▸'}</i>{g}<small>{Object.values(labItems).filter((d) => d.group === g).length}</small></button></h2><div hidden={group !== g}>{Object.values(labItems).filter((d) => d.group === g).map((d) => <button key={d.id} title={d.about} onPointerDown={(e) => { if (e.button === 0) { drag.current = { k: 'new', def: d.id, x: e.clientX, y: e.clientY, moved: false }; (e.target as HTMLElement).releasePointerCapture?.(e.pointerId); } }} onClick={() => { add(d.id); }}>{pics[d.id] && <img src={pics[d.id]} alt="" draggable={false} />}{d.name}</button>)}</div></section>)}
      </div>
      <div className="center">
        <StepBar e={experiment} passed={passed} list={list} setList={setList} skip={() => { progress.set(project.uuid, passed + 1); setPassed(passed + 1); }} leave={() => { setList(true); patch({ experiment: undefined }, false); }} restart={() => experiment && start(open(experiment))} choose={(id) => start(open(experiments.find((e) => e.id === id)!))} />
        <div className="stage" ref={host}>
          <div className="labtags" ref={tags}>{project.items.map((q) => { const t = caption(q); return t && <span key={q.uuid} data-id={q.uuid} className={FORCED.has(q.def) && q.def !== 'electroscope' && Math.abs(q.q) >= 0.05 ? (q.q > 0 ? 'pos' : 'neg') : ''}>{t}</span>; })}</div>
          {broken && <p className="notice empty">ბრაუზერი 3D გრაფიკას ვერ ხსნის. სცადეთ სხვა ბრაუზერი ან ჩართეთ აპარატული აჩქარება.</p>}
          {!broken && !project.items.length && <div className="labempty"><p>მაგიდა ცარიელია. საგნები პანელიდან გადმოიტანეთ ან მზა ცდა აირჩიეთ.</p><Menu choose={(id) => start(open(experiments.find((e) => e.id === id)!))} /></div>}
          {message && <p className="notice" role="status">{message}</p>}
          {!!project.items.length && <Show layers={project.layers} step={step} open={show} setOpen={(v) => { wideOpen('show', v); setShow(v); }} set={(c) => patch({ layers: { ...lab.get().project.layers, ...c } }, false)} box={panel} items={project.items} />}
        </div>
        {item && <div className="labobj" data-wide={item.def === 'millikan' || undefined} ref={card} data-away={carrying || undefined}><ItemPanel key={item.uuid} q={item} edit={edit} turn={turn} remove={remove} close={() => select(undefined)}>
          {item.def === 'balance' && (() => { const m = read(item), calm = Math.abs(motion.current.arms[item.uuid]?.speed ?? 0) < 0.004; return <>
            <dl><div><dt>მანძილი r</dt><dd>{m.r.toFixed(2)} cm</dd></div><div><dt>ძაფის გრეხა</dt><dd>{m.contact ? '–' : `${m.twist.toFixed(1)}°`}</dd></div><div><dt>ძალა F</dt><dd>{m.contact ? '–' : `${m.force.toFixed(2)} mN`}</dd></div></dl>
            <button className="primary wide" disabled={!calm || m.contact} onClick={() => record({ kind: 'balance', values: [Number(m.r.toFixed(2)), Number(m.force.toFixed(3)), Math.round(Math.abs(item.q * (item.q2 ?? 0)))] })}>{m.contact ? 'ბურთულები ერთმანეთს ეხება' : calm ? 'გაზომვის ჩაწერა' : 'ღერო ჯერ მოძრაობს'}</button>
            <Slide name="თავის შემობრუნება" unit="°" min={0} max={540} step={5} value={item.head ?? 0} set={(head, track) => edit(item.uuid, { head }, track)} />
            <Slide name="უძრავი ბურთულის მუხტი" unit=" nC" min={-20} max={20} step={1} value={item.q} sign set={(q, track) => edit(item.uuid, { q }, track)} />
            <Slide name="მოძრავი ბურთულის მუხტი" unit=" nC" min={-20} max={20} step={1} value={item.q2 ?? 0} sign set={(q2, track) => edit(item.uuid, { q2 }, track)} />
            <button className="wide" disabled={Math.abs(item.q) < 0.1} title="უძრავ ბურთულას ისეთივე ნეიტრალური ბურთულა შეეხება და მუხტის ნახევარს წაიღებს" onClick={() => edit(item.uuid, { q: item.q / 2 })}>უძრავის მუხტის განახევრება</button></>; })()}
          {item.def === 'sensor' && (() => { const m = sense(project, solved.current!.sources, item); return <>
            <dl><div><dt>დაძაბულობა E</dt><dd>{plain(m.e, 1)} kV/m</dd></div><div><dt>პოტენციალი V</dt><dd>{plain(m.v, 2)} kV</dd></div><div><dt>უახლოეს ბურთულამდე</dt><dd>{m.r === undefined ? '–' : `${m.r.toFixed(1)} cm`}</dd></div></dl>
            <button className="primary wide" disabled={m.r === undefined} onClick={() => record({ kind: 'sensor', values: [Number(m.r!.toFixed(1)), Number(m.e.toFixed(1)), Number(Math.abs(m.v).toFixed(2))] })}>გაზომვის ჩაწერა</button>
            <button className="wide" onClick={() => { setBook(true); patch({ marks: [...project.marks, { x: item.x, z: item.z, v: Math.round(m.v * 100) / 100 }].slice(-60) }); }}>წერტილის მონიშვნა</button></>; })()}
          {item.def === 'electroscope' && <dl><div><dt>ფურცლების კუთხე</dt><dd>{leafAngle(solved.current.leaves.get(item.uuid) ?? 0).toFixed(0)}°</dd></div>{project.layers.signs && <><div><dt>საერთო მუხტი</dt><dd>{signed(item.q)} nC</dd></div><div><dt>აქედან ფურცლებზე</dt><dd>{signed(solved.current.leaves.get(item.uuid) ?? 0)} nC</dd></div></>}</dl>}
          {item.def === 'pendulum' && (() => { const w = motion.current.swings[item.uuid], d = w ? Math.hypot(w.x, w.z) : 0; return <dl><div><dt>ძაფის გადახრა</dt><dd>{((Math.asin(Math.min(1, d / 22)) * 180) / Math.PI).toFixed(1)}°</dd></div></dl>; })()}
          {item.def === 'particle' && (() => { const e = isElectron(item), top = topSpeed(item); return <>
            <div className="segmented" role="group" aria-label="ნაწილაკი">{([[-1, 'ელექტრონი'], [1, 'პროტონი']] as const).map(([v, t]) => <button key={v} aria-pressed={(item.q < 0) === (v < 0)} onClick={() => { delete motion.current.flights[item.uuid]; edit(item.uuid, { q: v, speed: 0 }); }}>{t}</button>)}</div>
            <Slide name="საწყისი სიჩქარე" unit="·10⁶ m/s" digits={e ? 0 : 2} min={0} max={top} step={e ? 1 : 0.02} value={Math.min(top, item.speed ?? 0)} set={(speed, track) => edit(item.uuid, { speed }, track)} />
            <button className="primary wide" onClick={() => { motion.current.flights[item.uuid] = launch(item); dirty.current = true; }}>გაშვება</button>{motion.current.flights[item.uuid] && <button className="wide" onClick={() => { delete motion.current.flights[item.uuid]; dirty.current = true; tick((k) => k + 1); }}>კვალის წაშლა</button>}</>; })()}
          {labItems[item.def].params?.filter((x) => !x.when || x.when((k) => param(item, k))).map((x) => <Param key={x.key} x={x} value={param(item, x.key)} set={(v, track) => { if (item.def === 'pipe') { delete motion.current.falls[item.uuid]; logged.current.delete(item.uuid); } edit(item.uuid, { p: { ...item.p, [x.key]: v } }, track); }} />)}
          {item.def === 'hall' && (() => { const [x, z] = bAt(magnetics(project.items), item.x / 100, item.z / 100), b = Math.hypot(x, z), near = nearestSource(item, project.items); return <>
            <dl><div><dt>ინდუქცია B</dt><dd>{tesla(b)}</dd></div><div><dt>{near ? (near.item.def === 'wire' ? 'სადენამდე' : near.item.def === 'magnet' ? 'მაგნიტის შუამდე' : 'კოჭის შუამდე') : 'წყარომდე'}</dt><dd>{near ? `${near.r.toFixed(1)} cm` : '–'}</dd></div></dl>
            <button className="primary wide" disabled={!near} onClick={() => record({ kind: 'hall', values: [Number(near!.r.toFixed(1)), Number((b * 1e6).toPrecision(3)), near!.item.def === 'wire' ? 1 : 0] })}>გაზომვის ჩაწერა</button></>; })()}
          {item.def === 'coil' && param(item, 'mode') === 0 && (() => { const c = motion.current.coils[item.uuid], magnet = project.items.filter((q) => q.def === 'magnet').sort((a, b) => Math.hypot(a.x - item.x, a.z - item.z) - Math.hypot(b.x - item.x, b.z - item.z))[0]; return <>
            <dl><div><dt>ძაბვა ახლა</dt><dd>{((c?.emf ?? 0) * 1000).toFixed(0)} mV</dd></div><div><dt>ბოლო უდიდესი ძაბვა</dt><dd>{(Math.abs(c?.peak ?? 0) * 1000).toFixed(0)} mV</dd></div></dl>
            <p className="fine">მაგნიტის სიჩქარე, cm/s</p><div className="chips">{speeds.map((v) => <button key={v} aria-pressed={v === speed} onClick={() => setSpeed(v)}>{v}</button>)}</div>
            <button className="primary wide" disabled={!magnet || !!c?.run} onClick={() => { const p = lab.get().project, a = (item.rot * Math.PI) / 180; change(p.items.map((q) => (q === magnet ? { ...q, x: item.x - PASS * Math.cos(a), z: item.z - PASS * Math.sin(a), rot: item.rot } : q)), p); motion.current.coils[item.uuid] = { emf: 0, peak: 0, run: { id: magnet.uuid, at: -PASS, from: -PASS, speed, done: false } }; dirty.current = true; }}>{magnet ? 'მაგნიტის გატარება' : 'ჯერ მაგნიტი დაამატეთ'}</button></>; })()}
          {item.def === 'beam' && (() => { const b = beam(item), closed = beamPath(item).closed, r = Number(b.r.toFixed(1)); return <>
            <dl><div><dt>ინდუქცია B</dt><dd>{(b.b * 1000).toFixed(2)} mT</dd></div><div><dt>სიჩქარე</dt><dd>{speedText(b.v)}</dd></div><div><dt>წრის რადიუსი</dt><dd>{closed ? `${r.toFixed(1)} cm` : '–'}</dd></div></dl>
            <button className="primary wide" disabled={!closed} onClick={() => record({ kind: 'beam', values: [b.u, Number((b.b * 1000).toFixed(3)), r] })}>{closed ? 'გაზომვის ჩაწერა' : 'კონა წრედ არ იკეტება'}</button></>; })()}
          {item.def === 'pipe' && (() => { const f = motion.current.falls[item.uuid], busy = !!f && !f.done; return <button className="primary wide" disabled={busy} onClick={() => { logged.current.delete(item.uuid); motion.current.falls[item.uuid] = { t: 0, done: false }; dirty.current = true; }}>{busy ? `ვარდება: ${f.t.toFixed(1)} s` : 'მაგნიტის ჩაგდება'}</button>; })()}
          {item.def === 'millikan' && (() => { const o = motion.current.oil[item.uuid], d = o?.drops.find((k) => k.id === o.chosen), u = param(item, 'volt'), v0 = d ? -dropSpeed(d, 0) : 0, v = d ? dropSpeed(d, u) : 0, calm = !!d && u > 0 && Math.abs(v) < 0.025 * v0, bump = (k: number) => edit(item.uuid, { p: { ...item.p, volt: Math.max(0, Math.min(600, u + k)) } }); return <>
            <Microscope motion={motion} id={item.uuid} volt={u} pick={(n) => { motion.current.oil[item.uuid].chosen = n; tick((k) => k + 1); }} />
            <div className="chips">{[-20, -5, -1, 1, 5, 20].map((k) => <button key={k} onClick={() => bump(k)}>{signed(k, 0)} V</button>)}</div>
            <p className="fine" role="status">{!d ? `${project.rows.some((r) => r.kind === 'millikan') ? `რვეულში ჩაწერილია ${project.rows.filter((r) => r.kind === 'millikan').length} წვეთი. ` : ''}აირჩიეთ წვეთი: დააჭირეთ მას.` : calm ? 'წვეთი გაჩერდა.' : v > 0 ? 'წვეთი ადის, ძაბვა ზედმეტია.' : 'წვეთი ეშვება, ძაბვა არ ჰყოფნის.'}</p>
            <button className="primary wide" disabled={!calm} onClick={() => { const seen = v0 * (1 + (Math.random() - 0.5) * 0.015), { q } = dropCharge(seen * 1, u); record({ kind: 'millikan', values: [u, Number((seen * 1e6).toFixed(1)), Number((q * 1e19).toFixed(2))] }); const n = o.drops.findIndex((k) => k.id === o.chosen); if (n >= 0) o.drops.splice(n, 1, { ...o.drops[n], y: 5 }); o.chosen = undefined; edit(item.uuid, { p: { ...item.p, volt: 0 } }, false); }}>ჩაწერა</button></>; })()}
          {item.def === 'magnet' && <button className="wide" onClick={() => turn(item.uuid, 180)}>პოლუსების გაცვლა</button>}
          {item.def === 'cage' && <button className="primary wide" onClick={() => { const p = lab.get().project, others = p.items.filter((q) => q !== item), next = item.lift ? place({ ...item, lift: undefined }, others) : { ...item, lift: true, ground: undefined }; change(p.items.map((q) => (q === item ? next : q)), p); }}>{item.lift ? 'დაშვება' : 'აწევა'}</button>}
          {item.def === 'bits' && <button className="wide" onClick={() => { motion.current.bits[item.uuid] = newBits(item); dirty.current = true; }}>ნაგლეჯების შეგროვება</button>}
        </ItemPanel></div>}
        <section className="labbook" data-open={book || undefined}>
          <button className="labbookhead" aria-expanded={book} onClick={() => setBook(!book)}><b>ლაბორატორიული რვეული</b><span>{project.rows.length || project.marks.length ? `გაზომვა: ${project.rows.length}, მონიშნული წერტილი: ${project.marks.length}` : 'აქ თქვენი გაზომვები და გრაფიკი გამოჩნდება'}</span><i aria-hidden="true">{book ? '▾' : '▴'}</i></button>
          {book && <Rows rows={project.rows} marks={project.marks} clearMarks={() => patch({ marks: [] })} kind={kind} setKind={setKind} axis={axis} setAxis={setAxis} quantity={quantity} setQuantity={setQuantity} grain={grain} setGrain={setGrain} clear={(k) => patch({ rows: project.rows.filter((r) => r.kind !== k) })} drop={(r) => patch({ rows: project.rows.filter((q) => q !== r) })} />}
        </section>
      </div>
    </div>
  );
}

/** მზა ცდების სია ორ ჯგუფად. */
function Menu({ choose }: { choose: (id: string) => void }) {
  return <div className="labmenu">{([['ელექტრული ველი', false], ['მაგნიტური ველი', true]] as const).map(([t, m]) => <section key={t}><h3>{t}</h3><div>{experiments.filter((e) => !!e.magnetic === m).map((e) => <button key={e.id} className="labcard" onClick={() => choose(e.id)}><b>{e.title}</b><span>{e.summary}</span></button>)}</div></section>)}</div>;
}
/** მიმდინარე ნაბიჯი მაგიდის თავზე; სრული სია ღილაკით იშლება. */
function StepBar({ e, passed, list, setList, skip, leave, restart, choose }: { e?: (typeof experiments)[number]; passed: number; list: boolean; setList: (v: boolean) => void; skip: () => void; leave: () => void; restart: () => void; choose: (id: string) => void }) {
  if (!e) return <div className="labbar"><div className="labnow"><b>თავისუფალი მაგიდა</b></div><div className="labrow"><button className="primary" aria-expanded={list} onClick={() => setList(!list)}>მზა ცდები ({experiments.length})</button></div>{list && <div className="labsteps wide"><Menu choose={choose} /></div>}</div>;
  const over = passed >= e.steps.length;
  return (
    <div className="labbar">
      <div className="labnow" aria-live="polite">
        {passed > 0 && !over && <p className="why"><i>✓</i>{e.steps[passed - 1].why}</p>}
        {passed === 0 && <p className="ask"><b>{e.title}.</b> {e.question}</p>}
        {over ? <p className="end"><b>დასკვნა.</b> {e.result}</p> : <p className="step"><i>{passed + 1}/{e.steps.length}</i>{e.steps[passed].text}</p>}
      </div>
      <div className="labrow">{!over && <button onClick={skip}>გამოტოვება</button>}<button aria-expanded={list} onClick={() => setList(!list)}>ყველა ნაბიჯი</button><button onClick={restart}>თავიდან</button><button onClick={leave}>სხვა ცდა</button></div>
      {list && <div className="labsteps"><p className="ask"><b>დაფიქრდით.</b> {e.question}</p><ol>{e.steps.slice(0, passed + 1).map((s, i) => <li key={i} className={i < passed ? 'done' : 'now'} data-n={i + 1}><p>{s.text}</p>{i < passed && <p className="why">{s.why}</p>}</li>)}</ol>{!over && passed + 1 < e.steps.length && <p className="fine">დანარჩენი ნაბიჯები თანდათან გამოჩნდება.</p>}<div className="labrow"><Learn id={e.article} text="სტატია ამ თემაზე" /><button onClick={() => setList(false)}>დახურვა</button></div></div>}
    </div>
  );
}
const icons: Record<Flag, React.ReactNode> = {
  signs: <><circle cx="8" cy="12" r="6" fill="#d8261c" /><path d="M5 12h6M8 9v6" stroke="#fff" strokeWidth="1.8" /><circle cx="21" cy="12" r="6" fill="#2463b5" /><path d="M18 12h6" stroke="#fff" strokeWidth="1.8" /></>,
  forces: <path d="M3 12h17M20 12l-6-4.5v9z" stroke="#7a3f98" strokeWidth="3" fill="#7a3f98" />,
  lines: <path d="M2 6C10 1 18 1 26 6M2 12h24M2 18c8 5 16 5 24 0M12 9.5l5 2.5-5 2.5z" stroke="#17231f" strokeWidth="1.5" fill="none" />,
  levels: <><circle cx="14" cy="12" r="4" fill="none" stroke="#b3231f" strokeWidth="1.8" /><circle cx="14" cy="12" r="9" fill="none" stroke="#b3231f" strokeWidth="1.8" /></>,
  blines: <><path d="M9 12C2 1 26 1 19 12M9 12c-7 11 17 11 10 0" stroke="#0b6b4f" strokeWidth="1.6" fill="none" /><rect x="9" y="9.5" width="5" height="5" fill="#2463b5" /><rect x="14" y="9.5" width="5" height="5" fill="#cf2a20" /></>,
  filings: <path d="M3 8l5-3M11 5l5-1M20 5l5 3M3 13l5 0M20 13l5 0M4 17l5 2M12 20l5 0M20 19l5-3M11 12l6 0" stroke="#2a2f33" strokeWidth="1.7" />,
  map: <><rect x="1" y="5" width="9" height="14" fill="#d8261c" /><rect x="10" y="5" width="8" height="14" fill="#eef1f0" /><rect x="18" y="5" width="9" height="14" fill="#2463b5" /></>,
};
/** ბარათი მაგიდის კუთხეში: რა გამოჩნდეს და რას ნიშნავს ფერები. */
function Show({ layers, step, open, setOpen, set, box, items }: { items: LabItem[]; layers: Layers; step?: number; open: boolean; setOpen: (v: boolean) => void; set: (c: Partial<Layers>) => void; box: React.RefObject<HTMLDivElement | null> }) {
  const magnetic = items.some(isMagnetic), electric = items.some((q) => FORCED.has(q.def) || q.def === 'sensor' || q.def === 'particle' || q.def === 'balance'), rows = layerNames.filter(([k]) => (k === 'forces' ? magnetic || electric : MAGNETIC.has(k) ? magnetic : electric)); if (!rows.length) return null;
  return (
    <div className="labshow" ref={box}>
      <button className="labshowhead" aria-expanded={open} onClick={() => setOpen(!open)}><b>რა გამოჩნდეს</b><i aria-hidden="true">{open ? '▴' : '▾'}</i></button>
      {open && <>
        {rows.map(([k, t]) => <label key={k}><input type="checkbox" checked={layers[k]} onChange={(e) => set({ [k]: e.target.checked })} /><svg viewBox="0 0 28 24" aria-hidden="true">{icons[k]}</svg>{t}</label>)}
        {((layers.lines && electric) || (layers.blines && magnetic)) && <label className="tune"><span>წირების სიხშირე</span><input type="range" min={6} max={32} step={2} value={layers.density} onChange={(e) => set({ density: +e.target.value })} /></label>}
        {layers.map && electric && <label className="tune"><span>ფერის სიმკვეთრე</span><input type="range" min={0.2} max={1} step={0.05} value={layers.strength} onChange={(e) => set({ strength: +e.target.value })} /></label>}
        {electric && (layers.map || layers.levels) && <p className="fine">წითელი დადებითი პოტენციალია, ლურჯი უარყოფითი.{layers.levels && step !== undefined && ` მეზობელ წირებს შორის ${step >= 1000 ? `${step / 1000} kV` : `${step} V`} სხვაობაა.`}</p>}
      </>}
    </div>
  );
}

/** მცოცი: გადაადგილების დასაწყისი „უკან“ ღილაკში ერთ ნაბიჯად ხვდება. */
function Slide({ name, unit, min, max, step, value, set, sign, digits = 0 }: { digits?: number; name: string; unit: string; min: number; max: number; step: number; value: number; set: (v: number, track: boolean) => void; sign?: boolean }) {
  const fresh = useRef(true);
  return <label className="field range"><span>{name} <b>{sign ? signed(value, Math.max(1, digits)) : value.toFixed(digits)}{unit}</b></span><input type="range" min={min} max={max} step={step} value={value} onPointerDown={() => { fresh.current = true; }} onKeyDown={() => { fresh.current = true; }} onChange={(e) => { set(+e.target.value, fresh.current); fresh.current = false; }} /></label>;
}
function Param({ x, value, set }: { x: LabParam; value: number; set: (v: number, track: boolean) => void }) {
  if (x.options) return <div className="field"><span>{x.name}</span><div className="chips">{x.options.map(([v, t]) => <button key={v} aria-pressed={v === value} onClick={() => set(v, true)}>{t}</button>)}</div></div>;
  return <Slide name={x.name} unit={x.unit ?? ''} min={x.min} max={x.max} step={x.step} value={value} digits={x.digits} sign={x.sign} set={(v, track) => set(Number(v.toFixed(3)), track)} />;
}
function ItemPanel({ q, edit, turn, remove, close, children }: { close: () => void; q: LabItem; edit: (id: string, c: Partial<LabItem>, track?: boolean) => void; turn: (id: string, by: number) => void; remove: (id: string) => void; children?: React.ReactNode }) {
  const d = labItems[q.def], metal = isMetal(q) && !q.lift, quick = d.charge! < 40 ? [-20, -10, 0, 10, 20] : [-40, -20, 0, 20, 40];
  return (
    <section>
      <div className="labhead"><h2>{labName(q)}</h2><button className="x" aria-label="ბარათის დახურვა" onClick={close}>×</button></div>{children}
      {d.charge && !q.ground && <><Slide name="მუხტი" unit=" nC" min={-d.charge} max={d.charge} step={1} value={q.q} sign set={(v, track) => edit(q.uuid, { q: v }, track)} /><div className="chips">{quick.map((v) => <button key={v} aria-pressed={Math.abs(q.q - v) < 0.01} onClick={() => edit(q.uuid, { q: v })}>{signed(v)}</button>)}</div></>}
      {(isRod(q) || isCloth(q)) && <dl><div><dt>მუხტი</dt><dd>{signed(q.q)} nC</dd></div></dl>}
      <div className="labrow">
        {metal && <button aria-pressed={!!q.ground} onClick={() => edit(q.uuid, { ground: q.ground ? undefined : true })}>{q.ground ? 'თითის მოცილება' : 'თითის შეხება'}</button>}
        {(isRod(q) || isCloth(q)) && <button disabled={Math.abs(q.q) < 0.01} onClick={() => edit(q.uuid, { q: 0 })}>განმუხტვა</button>}
        {!['ball', 'sensor', 'bits', 'cage', 'iron', 'compass', 'hall', 'wire', 'beam', 'millikan', 'pipe'].includes(q.def) && <><button aria-label="შემობრუნება საათის ისრის საპირისპიროდ" onClick={() => turn(q.uuid, -15)}>↺ 15°</button><button aria-label="შემობრუნება საათის ისრის მიმართულებით" onClick={() => turn(q.uuid, 15)}>↻ 15°</button></>}
        <button onClick={() => remove(q.uuid)}>წაშლა</button>
      </div>
      {q.ground && <p className="fine">გამტარი თქვენი სხეულით მიწასთან არის შეერთებული, ამიტომ მისი პოტენციალი ნულის ტოლია.</p>}
      <details><summary>მუშაობის პრინციპი</summary><p>{d.about} {d.how}</p><Learn id={d.article} text="სტატია ამ თემაზე" /></details>
    </section>
  );
}
function Rows({ rows, marks, clearMarks, kind, setKind, axis, setAxis, quantity, setQuantity, grain, setGrain, clear, drop }: { rows: Row[]; marks: LabProject['marks']; clearMarks: () => void; kind: RowKind; setKind: (k: RowKind) => void; axis: string; setAxis: (a: string) => void; quantity: number; setQuantity: (n: number) => void; grain: number; setGrain: (n: number) => void; clear: (k: RowKind) => void; drop: (r: Row) => void }) {
  const points = !!marks.length && <div className="labmarks"><b>მონიშნული წერტილები</b>{marks.map((m, i) => <span key={i}>{i + 1}. {plain(m.v, 2)} kV</span>)}<button onClick={clearMarks}>წაშლა</button></div>;
  if (!rows.length) return <div className="labpage">{points || <p className="fine">გაზომვა ჯერ არ ჩაგიწერიათ. გამზომ ხელსაწყოს დააჭირეთ და მის ბარათში ჩაწერის ღილაკი აირჩიეთ.</p>}</div>;
  const have = [...new Set(rows.map((r) => r.kind))], shown = have.includes(kind) ? kind : have[0], K = kinds[shown], list = rows.filter((r) => r.kind === shown), x = K.x.find((a) => a.name === axis) ?? K.x[0], y = K.y[Math.min(quantity, K.y.length - 1)], oil = shown === 'millikan';
  const dots = list.map((r, i) => ({ x: x ? x.f(r.values) : i + 1, y: y.f(r.values), group: K.group?.(r.values) ?? 0 })), groups = [...new Set(dots.map((d) => d.group))], main = groups.reduce((a, g) => (dots.filter((d) => d.group === g).length > dots.filter((d) => d.group === a).length ? g : a), groups[0]), line = x?.line ? fit(dots.filter((d) => d.group === main)) : undefined, good = !!line && line.off < 6, off = oil ? misfit(valuesOf(rows, 'millikan').map((v) => v[2]), grain) : 0;
  return (
    <div className="labpage">
      <div className="labtable"><table><thead><tr>{K.cols.map((c) => <th key={c}>{c}</th>)}<th /></tr></thead><tbody>{list.map((r, i) => <tr key={i}>{r.values.map((v, k) => <td key={k}>{K.cell ? K.cell(v, k) : v}</td>)}<td><button className="x" aria-label="სტრიქონის წაშლა" onClick={() => drop(r)}>×</button></td></tr>)}</tbody></table></div>
      <LabChart dots={dots} xName={x?.label ?? 'გაზომვის ნომერი'} yName={y.label} line={line?.slope} grain={oil ? grain : undefined} names={K.groupName ? Object.fromEntries(groups.map((g) => [g, K.groupName!(g)])) : undefined} />
      <div className="labside">
        {have.length > 1 && <div className="labrow">{have.map((k) => <button key={k} aria-pressed={k === shown} onClick={() => setKind(k)}>{kinds[k].name}</button>)}</div>}
        {K.x.length > 1 && <div className="labrow"><span className="fine">ჰორიზონტალური ღერძი</span>{K.x.map((a) => <button key={a.name} aria-pressed={x === a} onClick={() => setAxis(a.name)}>{a.name}</button>)}</div>}
        {K.y.length > 1 && <div className="labrow"><span className="fine">ვერტიკალური ღერძი</span>{K.y.map((a, i) => <button key={a.name} aria-pressed={y === a} onClick={() => setQuantity(i)}>{a.name}</button>)}</div>}
        {oil && <><label className="field range"><span>საფეხური:&nbsp;<b>{grain.toFixed(2)}·10⁻¹⁹ C</b></span><input type="range" min={1.2} max={3} step={0.02} value={grain} onChange={(e) => setGrain(+e.target.value)} /></label><p className="labfit">{list.length < 3 ? 'რამდენიმე წვეთი კიდევ გაზომეთ.' : off < 0.09 ? 'ყველა მუხტი ამ საფეხურის მთელი ჯერადია.' : 'წერტილები ხაზებს ჯერ არ ემთხვევა.'}</p></>}
        {line && <p className="labfit">{good ? 'წერტილები ნულზე გამავალ წრფეს კარგად ემთხვევა.' : 'წერტილები ნულზე გამავალ წრფეს არ ემთხვევა.'} უდიდესი გადახრა {line.off.toFixed(0)}%-ია.{good && K.meaning && ` ${K.meaning(line.slope, x!.name, main) ?? ''}`}</p>}
        <button onClick={() => clear(shown)}>ცხრილის გასუფთავება</button>{points}
      </div>
    </div>
  );
}
