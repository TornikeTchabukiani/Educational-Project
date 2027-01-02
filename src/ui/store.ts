import { readLabels, readProgram } from '../code/program';
import { newId } from '../model/uuid';
import { useSyncExternalStore } from 'react';
import { boards, HOME, isOn } from '../model/board';
import { isSpot } from '../model/connect';
import type { Placed, XY } from '../model/geometry';
import { defaults, isSource, library } from '../model/library';
import { measures } from '../model/types';
import { LEADS } from '../engine/scan';
import type { LogicScan, LogicLead, BoardSize, Analysis, Analyzer, Chance, Lcr, Channel, Conditions, Instrument, Level, Point, Project, SchematicView, SpiceSetup } from '../model/types';

const KEY = 'wredebi.project', LEVEL = 'wredebi.level', ORIGIN = 'wredebi.origin';
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* შენახვა მიუწვდომელია; მუშაობა გრძელდება */ } };

export const emptyProject = (): Project => ({ format: 'electro-project', version: 2, uuid: newId(), title: 'ჩემი წრედი', source: 'board', parts: [], jumpers: [], instruments: [] });

/** ვერსია 1: კვების მოდული პირდაპირ ოთხ ზოლში იჯდა და მულტიმეტრი ერთი იყო. */
function migrate(j: any): any {
  if (j?.version !== 1 || !Array.isArray(j.parts) || !Array.isArray(j.jumpers)) return j;
  const jumpers = [...j.jumpers], parts = j.parts.map((p: any) => {
    if (p?.def !== 'supply') return p;
    const all = new Set<string>([...j.parts.filter((q: any) => q !== p).flatMap((q: any) => Object.values(q?.board ?? {}).flat()), ...j.jumpers.flatMap((w: any) => [w?.from, w?.to])] as string[]);
    for (const [rail, color] of [['P', '#c62f2f'], ['N', '#22262b']]) {
      const free = (side: string) => Array.from({ length: 25 }, (_, i) => `${side}${rail}${25 - i}`).find((h) => !all.has(h)), a = free('F'), b = free('B');
      if (a && b) jumpers.push({ uuid: newId(), from: a, to: b, color });
    }
    return { ...p, params: { voltage: p.params?.voltage ?? 5, current: Math.min(3, p.params?.iMax ?? 0.5) }, board: { '+': ['FP1'], '-': ['FN1'] } };
  });
  return { ...j, version: 2, parts, jumpers, instruments: j.meter ? [{ ...j.meter, kind: 'meter', uuid: newId() }] : [] };
}

/** ოსცილოსკოპის ეკრანის სიგრძეები, წამი. */
export const spans = [1e-5, 2e-5, 5e-5, 1e-4, 2e-4, 5e-4, 1e-3, 2e-3, 5e-3, 0.01, 0.02, 0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10];

/** ფაილის შემოწმება: უცნობ ან დაზიანებულ მონაცემს არ ვუშვებთ. */
/** ახალი ლოგიკური ანალიზატორი მიუერთებელი სადენებით. */
export const newLogic = (): LogicScan => ({ kind: 'logic', uuid: newId(), channels: Array.from({ length: LEADS }, () => ({ id: newId() })), span: 2, trigger: -1, edge: 'up', level: 2.5, base: 10 });
export function parseProject(text: string): Project {
  const bad = (why: string) => new Error(`ფაილი ვერ გაიხსნა: ${why}`);
  let j: Partial<Project>;
  try { j = migrate(JSON.parse(text)); } catch { throw bad('ეს პროექტის ფაილი არ არის.'); }
  if (j?.format !== 'electro-project' || !Array.isArray(j.parts) || !Array.isArray(j.jumpers)) throw bad('ეს პროექტის ფაილი არ არის.');
  if (j.version !== 2) throw bad('ფაილი პროგრამის უფრო ახალ ვერსიაშია შექმნილი.');
  if (j.parts.length > 300 || j.jumpers.length > 400) throw bad('ძალიან ბევრი კომპონენტია.');
  const size = Object.keys(boards).find((k): k is BoardSize => k === j.size) ?? 'half', isHole = (v: string) => isOn(v, size);
  const used = new Set<string>(), ids = new Set<string>();
  const id = (v: unknown) => { const s = String(v); if (typeof v !== 'string' || ids.has(s)) throw bad('კომპონენტების ნომრები დაზიანებულია.'); ids.add(s); return s; };
  const hole = (v: unknown) => { if (typeof v !== 'string' || !isHole(v) || used.has(v)) throw bad('კომპონენტების ადგილები დაზიანებულია.'); used.add(v); return v; };
  const point = (v: unknown): v is Point => Array.isArray(v) && v.length === 2 && v.every((x) => typeof x === 'number' && Math.abs(x) <= 1000);
  const bends = (v: unknown): Point[] => (Array.isArray(v) ? v.filter(point).slice(0, 40) : []);
  const grid = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && Math.abs(v) < 2000;
  const placed = (v: any): Placed | undefined => (v && grid(v.x) && grid(v.y) && [0, 90, 180, 270].includes(v.rot) ? { x: v.x, y: v.y, rot: v.rot, ...(v.mirror === true ? { mirror: true } : {}) } : undefined);
  const parts = j.parts.map((p) => {
    const d = library.get(p?.def);
    if (!d) throw bad(`უცნობი კომპონენტი „${String(p?.def).slice(0, 40)}“.`);
    const params = defaults(d);
    for (const q of d.params) { const v = p.params?.[q.key]; if (v !== undefined) { if (typeof v !== 'number' || !(v >= q.min && v <= q.max)) throw bad(`${d.name}: დაუშვებელი მნიშვნელობა (${q.label}).`); params[q.key] = q.options ? q.options.reduce((a, o) => (Math.abs(o.value - v) < Math.abs(a - v) ? o.value : a), q.default) : v; } }
    const loose = !p.board || !Object.keys(p.board).length, board = loose ? {} : Object.fromEntries(d.pins.map((pin) => { const h = p.board?.[pin.id]; if (!Array.isArray(h) || !h.length || h.length > 2) throw bad('კომპონენტების ადგილები დაზიანებულია.'); return [pin.id, h.map(hole)]; }));
    const control = d.control && typeof p.control === 'number' ? Math.min(d.control.max, Math.max(d.control.min, p.control)) : undefined;
    const cords = isSource(d.id) ? Object.fromEntries(d.pins.map((pin) => [pin.id, bends(p.via?.[pin.id])] as const).filter(([, v]) => v.length)) : {};
    return { uuid: id(p.uuid), ref: String(p.ref).slice(0, 12), def: d.id, params, board, ...(control === undefined ? {} : { control }), ...((d.remote || (isSource(d.id) && p.at?.join() !== HOME.join())) && point(p.at) ? { at: p.at } : {}), ...(Object.keys(cords).length ? { via: cords } : {}), ...(placed(p.sch) ? { sch: placed(p.sch) } : {}), ...(typeof p.model === 'string' && /^[A-Za-z][\w-]{0,40}$/.test(p.model) ? { model: p.model } : {}), ...(d.id === 'nano' && readProgram(p.program) ? { program: readProgram(p.program) } : {}), ...(d.id === 'nano' && readLabels(p.plot) ? { plot: readLabels(p.plot) } : {}) };
  }).filter((p) => p.sch || Object.keys(p.board).length);
  const jumpers = j.jumpers.map((w) => ({ uuid: id(w.uuid), from: hole(w.from), to: hole(w.to), color: /^#[0-9a-f]{6}$/i.test(w.color) ? w.color : '#22262b', ...(bends(w.via).length ? { via: bends(w.via) } : {}) }));
  const spot = (v: unknown) => (typeof v === 'string' && isHole(v) ? v : undefined), own = new Set(parts.map((p) => p.uuid));
  const instruments = (Array.isArray(j.instruments) ? j.instruments : []).slice(0, 12).flatMap((q: Instrument): Instrument[] => {
    if (q?.kind === 'meter') return [{ kind: 'meter', uuid: id(q.uuid), mode: (['V', 'A', 'R', 'V~', 'A~'] as const).find((m) => m === q.mode) ?? 'V', red: spot(q.red), black: spot(q.black), ...(placed(q.sch) ? { sch: placed(q.sch) } : {}) }];
    const pair = (q: Analyzer | Lcr) => ({ ...(spot(q.red) ? { red: spot(q.red) } : {}), ...(spot(q.black) ? { black: spot(q.black) } : {}), ...(isSpot(q.sred) ? { sred: q.sred } : {}), ...(isSpot(q.sblack) ? { sblack: q.sblack } : {}) });
    if (q?.kind === 'spectrum') return [{ kind: 'spectrum', uuid: id(q.uuid), ...pair(q), to: typeof q.to === 'number' && q.to >= 100 && q.to <= 5e5 ? q.to : 5000, log: q.log === true, window: (['hann', 'rect', 'flat'] as const).find((w) => w === q.window) ?? 'hann', average: [1, 4, 16].includes(q.average) ? q.average : 1 }];
    if (q?.kind === 'lcr') return [{ kind: 'lcr', uuid: id(q.uuid), ...pair(q), f: [100, 1000, 10000, 100000].includes(q.f) ? q.f : 1000, as: (['auto', 'L', 'C'] as const).find((w) => w === q.as) ?? 'auto' }];
    if (q?.kind === 'logic' && Array.isArray(q.channels)) return [{ kind: 'logic', uuid: id(q.uuid), channels: Array.from({ length: LEADS }, (_, i): LogicLead => { const c = q.channels[i]; return { id: c ? id(c.id) : newId(), ...(typeof c?.name === 'string' && c.name.trim() ? { name: c.name.trim().slice(0, 8) } : {}), ...(c?.bus === true ? { bus: true } : {}), ...(spot(c?.red) ? { red: spot(c.red) } : {}), ...(isSpot(c?.sred) ? { sred: c.sred } : {}) }; }), ...(spot(q.black) ? { black: spot(q.black) } : {}), ...(isSpot(q.sblack) ? { sblack: q.sblack } : {}), span: spans.includes(q.span) ? q.span : 2, trigger: Number.isInteger(q.trigger) && q.trigger >= -1 && q.trigger < LEADS ? q.trigger : -1, edge: q.edge === 'down' ? 'down' : 'up', level: [0.9, 1.4, 2.5].includes(q.level) ? q.level : 2.5, base: ([2, 10, 16] as const).find((b) => b === q.base) ?? 10 }];
    if (q?.kind !== 'scope' || !Array.isArray(q.channels)) return [];
    const channels = q.channels.slice(0, 4).map((c): Channel => ({ id: id(c.id), source: c.source === 'A' ? 'A' : 'V', red: spot(c.red), black: spot(c.black), part: own.has(c.part!) ? c.part : undefined, ...(isSpot(c.sred) ? { sred: c.sred } : {}), ...(isSpot(c.sblack) ? { sblack: c.sblack } : {}) }));
    return [{ kind: 'scope', uuid: id(q.uuid), view: q.view === 'xy' || q.view === 'fft' ? q.view : 'yt', span: spans.includes(q.span) ? q.span : 2, channels }];
  });
  const xy = (v: unknown): v is XY => Array.isArray(v) && v.length === 2 && v.every(grid), raw = j.schematic as Partial<SchematicView> | undefined, list = <T,>(v: T[] | undefined): T[] => (Array.isArray(v) ? v.slice(0, 2000) : []);
  const schematic: SchematicView | undefined = raw && typeof raw === 'object' ? {
    wires: list(raw.wires).filter((w) => xy(w?.from) && xy(w.to) && (w.from[0] === w.to[0] || w.from[1] === w.to[1])).map((w) => ({ uuid: id(w.uuid), from: w.from, to: w.to })),
    grounds: list(raw.grounds).filter((g) => grid(g?.x) && grid(g.y)).map((g) => ({ uuid: id(g.uuid), x: g.x, y: g.y, ...([90, 180, 270].includes(g.rot!) ? { rot: g.rot } : {}) })),
    labels: list(raw.labels).filter((l) => grid(l?.x) && grid(l.y) && /^\w{1,20}$/.test(l.text)).map((l) => ({ uuid: id(l.uuid), x: l.x, y: l.y, text: l.text })),
  } : undefined, spice = setup(j.spice);
  return { format: 'electro-project', version: 2, uuid: String(j.uuid), title: String(j.title ?? 'წრედი').slice(0, 80), source: j.source === 'schematic' ? 'schematic' : 'board', ...(size === 'half' ? {} : { size }), parts, jumpers, instruments, ...(schematic ? { schematic } : {}), ...(spice ? { spice } : {}), ...(conditions(j.conditions) ? { conditions: conditions(j.conditions) } : {}) };
}

/** რეალური პირობები ფაილიდან. */
function conditions(v: any): Conditions | undefined {
  const n = (x: unknown, lo: number, hi: number, d: number) => (typeof x === 'number' && x >= lo && x <= hi ? x : d); if (!v || typeof v !== 'object') return undefined;
  return { temp: n(v.temp, -40, 125, 27), spread: v.spread === true, seed: Math.round(n(v.seed, 1, 9999, 1)), contact: n(v.contact, 0, 10, 0), drain: n(v.drain, 0, 36000, 0), ...(v.noise === true ? { noise: true } : {}) };
}

/** SPICE-ის პარამეტრები ფაილიდან; საეჭვო ჩანაწერი უბრალოდ იკარგება. */
function setup(v: any): SpiceSetup | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const a = v.analysis, num = (...k: string[]) => k.every((q) => typeof a[q] === 'number' && Number.isFinite(a[q])); let analysis: Analysis = { k: 'op' };
  if (a?.k === 'tran' && num('stop', 'step', 'start') && a.step > 0 && a.stop > 0) analysis = { k: 'tran', stop: a.stop, step: a.step, start: a.start, zero: a.zero === true };
  if (a?.k === 'ac' && num('from', 'to', 'points') && a.from > 0) analysis = { k: 'ac', from: a.from, to: a.to, points: a.points };
  if (a?.k === 'dc' && num('from', 'to', 'step') && a.step > 0) analysis = { k: 'dc', part: String(a.part), from: a.from, to: a.to, step: a.step };
  const s = v.sweep, m = v.chance, real = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : undefined), chance: Chance | undefined = m && typeof m === 'object' ? { runs: [20, 50, 100, 200, 500].includes(m.runs) ? m.runs : 50, spread: m.spread === 'flat' ? 'flat' : 'gauss', measure: measures.find((k) => k === m.measure) ?? 'max', ...(real(m.lo) === undefined ? {} : { lo: m.lo }), ...(real(m.hi) === undefined ? {} : { hi: m.hi }) } : undefined;
  return { analysis, directives: String(v.directives ?? '').slice(0, 20000), traces: (Array.isArray(v.traces) ? v.traces : []).filter((t: unknown) => typeof t === 'string' && t.length < 200).slice(0, 12), ...(s && typeof s.part === 'string' && typeof s.key === 'string' ? { sweep: { part: s.part, key: s.key, values: String(s.values ?? '').slice(0, 200) } } : {}), ...(chance ? { chance } : {}) };
}

function initial(): Project { const s = read(KEY); try { return s ? parseProject(s) : emptyProject(); } catch { return emptyProject(); } }

/** სტატია, საიდანაც წრედი სახელოსნოში გაიხსნა. */
export interface Origin { id: string; title: string; /** გვერდი, სადაც დაბრუნება უნდა: სტატია ცნობარშია, პროექტი კი თავის განყოფილებაში. */ page?: 'projects' | 'robotics' }
function origin(): Origin | undefined { try { const o = JSON.parse(read(ORIGIN) ?? 'null'); return typeof o?.id === 'string' && typeof o.title === 'string' ? o : undefined; } catch { return undefined; } }

interface State { origin?: Origin; project: Project; past: Project[]; future: Project[]; level: Level }
let state: State = { origin: origin(), project: initial(), past: [], future: [], level: (['child', 'hobby', 'pro'] as const).find((l) => l === read(LEVEL)) ?? 'hobby' };
const listeners = new Set<() => void>();
function set(next: Partial<State>) { state = { ...state, ...next }; write(KEY, JSON.stringify(state.project)); listeners.forEach((f) => f()); }

/** „უკან“ და „წინ“ წრედს აბრუნებს, კოდს კი არ ეხება: მას რედაქტორში საკუთარი „უკან“ აქვს. */
const keepCode = (p: Project): Project => {
  const now = new Map(state.project.parts.map((q) => [q.uuid, q])); if (p.parts.every((q) => !now.has(q.uuid) || (now.get(q.uuid)!.program === q.program && now.get(q.uuid)!.plot === q.plot))) return p;
  return { ...p, parts: p.parts.map((q) => { if (!now.has(q.uuid)) return q; const { program: _, plot: __, ...rest } = q, { program, plot } = now.get(q.uuid)!; return { ...rest, ...(program ? { program } : {}), ...(plot ? { plot } : {}) }; }) };
};

export const store = {
  get: () => state,
  /** track=false: ცვლილება, რომელიც „უკან“ ღილაკში არ ხვდება (მაგ. ჩამრთველის გადართვა). */
  edit(project: Project, track = true) { if (project === state.project) return; set(track ? { project, past: [...state.past.slice(-99), state.project], future: [] } : { project }); },
  /** სხვა წრედზე დაბრუნებისას სტატიის ბმული აღარ ეხება იმას, რაც დაფაზეა. */
  undo() { const p = state.past.at(-1); if (p && p.uuid !== state.project.uuid) store.origin(undefined); if (p) set({ project: keepCode(p), past: state.past.slice(0, -1), future: [state.project, ...state.future] }); },
  redo() { const p = state.future[0]; if (p) set({ project: keepCode(p), future: state.future.slice(1), past: [...state.past, state.project] }); },
  origin(o?: Origin) { write(ORIGIN, JSON.stringify(o ?? null)); set({ origin: o }); },
  level(level: Level) { write(LEVEL, level); set({ level }); },
  /** წრედის ასლი სახელოსნოში; წინა წრედი „უკან“ ღილაკით ბრუნდება. */
  open(p: Project, from?: Origin) { store.origin(from); store.edit({ ...structuredClone(p), uuid: newId(), source: state.project.source }); },
};
export const useStore = () => useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, store.get);
