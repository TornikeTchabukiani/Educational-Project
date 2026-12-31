import { useSyncExternalStore } from 'react';
import { newId } from '../model/uuid';
import { labItems } from './items';
import { kits } from './kit';
import { labParts } from './parts';
import { isKind } from './records';
import { TABLE, type Kit, type LabDef, type LabItem, type LabProject, type Layers } from './types';

const KEY = 'gonieri.lab';
export const noLayers: Layers = { signs: true, forces: true, lines: false, levels: false, map: false, blines: false, filings: false, density: 16, strength: 0.7 };
export const emptyLab = (): LabProject => ({ format: 'gonieri-lab', version: 1, uuid: newId(), title: 'ჩემი ცდა', items: [], marks: [], rows: [], layers: noLayers });

const readKit = (def: LabDef, k: any, num: (v: unknown, a: number, b: number) => number): Kit => { const t = kits[def]!.terms, all = labParts[def]!; return { at: Object.fromEntries(Object.keys(all).filter((id) => k?.at?.[id] !== undefined).map((id): [string, [number, number] | 1] => [id, k.at[id] === 1 && all[id].seat ? 1 : [num(k.at[id]?.[0], -120, 120), num(k.at[id]?.[1], -70, 70)]])), wires: (Array.isArray(k?.wires) ? k.wires.slice(0, 40) : []).filter((w: any) => Array.isArray(w) && w.length === 2 && w[0] !== w[1] && w.every((e: unknown) => Object.hasOwn(t, String(e)))).map((w: any): [string, string] => [String(w[0]), String(w[1])]) }; };
/** ფაილის შემოწმება: უცნობ ან დაზიანებულ მონაცემს არ ვუშვებთ. */
export function parseLab(text: string): LabProject {
  const bad = (why: string) => new Error(`ფაილი ვერ გაიხსნა: ${why}`); let j: any; try { j = JSON.parse(text); } catch { throw bad('ეს ლაბორატორიის ფაილი არ არის.'); }
  if (j?.format === 'electro-project') throw bad('ეს წრედის ფაილია. ის ელექტრული წრედების სახელოსნოში უნდა გახსნათ.');
  if (j?.format !== 'gonieri-lab' || !Array.isArray(j.items)) throw bad('ეს ლაბორატორიის ფაილი არ არის.'); if (j.version !== 1) throw bad('ფაილი პროგრამის უფრო ახალ ვერსიაშია შექმნილი.'); if (j.items.length > 40) throw bad('მაგიდაზე ძალიან ბევრი საგანია.');
  const num = (v: unknown, a: number, b: number) => { if (typeof v !== 'number' || !Number.isFinite(v)) throw bad('მონაცემები დაზიანებულია.'); return Math.max(a, Math.min(b, v)); }, ids = new Set<string>();
  const items = j.items.map((q: any): LabItem => {
    if (!Object.hasOwn(labItems, String(q?.def))) throw bad(`უცნობი საგანი „${String(q?.def).slice(0, 40)}“.`); const uuid = String(q.uuid).slice(0, 60); if (ids.has(uuid)) throw bad('მონაცემები დაზიანებულია.'); ids.add(uuid);
    return { uuid, def: q.def, x: num(q.x, -TABLE.w, TABLE.w), z: num(q.z, -TABLE.d, TABLE.d), rot: num(q.rot ?? 0, -360, 360), q: num(q.q ?? 0, -130, 130), ...(q.ground === true ? { ground: true } : {}), ...(q.def === 'cage' && q.lift === true ? { lift: true } : {}), ...(q.p && labItems[q.def as LabItem['def']].params ? { p: Object.fromEntries(labItems[q.def as LabItem['def']].params!.filter((x) => q.p[x.key] !== undefined).map((x) => [x.key, num(q.p[x.key], x.min, x.max)])) } : {}), ...(q.kit && kits[q.def as LabItem['def']] ? { kit: readKit(q.def, q.kit, num) } : {}), ...(q.def === 'particle' ? { speed: num(q.speed ?? 0, 0, 30) } : {}), ...(q.def === 'balance' ? { q2: num(q.q2 ?? 0, -20, 20), head: num(q.head ?? 0, 0, 720) } : {}) };
  });
  const series = (v: unknown) => { const run = Math.floor(num(v ?? 0, 0, 1000)); return run ? { run } : {}; };
  const list = (v: unknown) => (Array.isArray(v) ? v.slice(0, 200) : []), flag = (v: unknown) => v === true, l = j.layers ?? {};
  return { format: 'gonieri-lab', version: 1, uuid: String(j.uuid).slice(0, 60), title: String(j.title ?? 'ცდა').slice(0, 80), ...(typeof j.experiment === 'string' ? { experiment: j.experiment.slice(0, 40) } : {}), items,
    marks: list(j.marks).map((m: any) => ({ x: num(m?.x, -TABLE.w, TABLE.w), z: num(m?.z, -TABLE.d, TABLE.d), v: num(m?.v, -1e4, 1e4) })),
    rows: list(j.rows).filter((r: any) => isKind(r?.kind) && Array.isArray(r.values) && r.values.length === 3).map((r: any) => ({ kind: r.kind, values: r.values.map((v: unknown) => num(v, -1e6, 1e6)), ...series(r.run) })), ...series(j.run),
    layers: { signs: l.signs !== false, forces: l.forces !== false, lines: flag(l.lines), levels: flag(l.levels), map: flag(l.map), blines: flag(l.blines), filings: flag(l.filings), density: num(l.density ?? 16, 6, 32), strength: num(l.strength ?? 0.7, 0.2, 1) } };
}
const read = (): LabProject => { try { const s = localStorage.getItem(KEY); return s ? parseLab(s) : emptyLab(); } catch { return emptyLab(); } };

interface State { /** სტატია, საიდანაც ცდა გაიხსნა. */ origin?: string; project: LabProject; past: LabProject[]; future: LabProject[] }
let state: State | undefined; const listeners = new Set<() => void>(), ORIGIN = 'gonieri.lab.origin', from = () => { try { return localStorage.getItem(ORIGIN) || undefined; } catch { return undefined; } }, get = () => (state ??= { origin: from(), project: read(), past: [], future: [] });
const set = (s: State) => { state = s; try { localStorage.setItem(KEY, JSON.stringify(s.project)); } catch { /* შენახვა მიუწვდომელია; მუშაობა გრძელდება */ } listeners.forEach((f) => f()); };
export const lab = {
  get,
  /** from: მდგომარეობა, რომელსაც „უკან“ ღილაკი დააბრუნებს. მის გარეშე ცვლილება ისტორიაში არ ხვდება. */
  edit(project: LabProject, from?: LabProject) { const s = get(); if (project === s.project && !from) return; set(from && from !== project ? { ...s, project, past: [...s.past.slice(-99), from], future: [] } : { ...s, project }); },
  origin(id?: string) { try { localStorage.setItem(ORIGIN, id ?? ''); } catch { /* არ არის აუცილებელი */ } set({ ...get(), origin: id }); },
  /** მზა ცდა სტატიიდან იხსნება; წინა მაგიდას „უკან“ ღილაკი აბრუნებს. */
  open(project: LabProject, article: string) { lab.origin(article); lab.edit({ ...project, uuid: newId() }, get().project); },
  undo() { const s = get(), p = s.past.at(-1); if (p) set({ ...s, project: p, past: s.past.slice(0, -1), future: [s.project, ...s.future] }); },
  redo() { const s = get(), p = s.future[0]; if (p) set({ ...s, project: p, future: s.future.slice(1), past: [...s.past, s.project] }); },
};
export const useLab = () => useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, get);
