import { newId } from '../model/uuid';
import { useSyncExternalStore } from 'react';
import { isHole } from '../model/board';
import { defaults, library } from '../model/library';
import type { Level, Project } from '../model/types';

const KEY = 'wredebi.project', LEVEL = 'wredebi.level';
const read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } };
const write = (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* შენახვა მიუწვდომელია; მუშაობა გრძელდება */ } };

export const emptyProject = (): Project => ({ format: 'electro-project', version: 1, uuid: newId(), title: 'ჩემი წრედი', source: 'board', parts: [], jumpers: [] });

/** ფაილის შემოწმება: უცნობ ან დაზიანებულ მონაცემს არ ვუშვებთ. */
export function parseProject(text: string): Project {
  const bad = (why: string) => new Error(`ფაილი ვერ გაიხსნა: ${why}`);
  let j: Partial<Project>;
  try { j = JSON.parse(text); } catch { throw bad('ეს პროექტის ფაილი არ არის.'); }
  if (j?.format !== 'electro-project' || !Array.isArray(j.parts) || !Array.isArray(j.jumpers)) throw bad('ეს პროექტის ფაილი არ არის.');
  if (j.version !== 1) throw bad('ის პროგრამის უფრო ახალ ვერსიაშია შექმნილი.');
  if (j.parts.length > 300 || j.jumpers.length > 400) throw bad('ძალიან ბევრი კომპონენტია.');
  const used = new Set<string>(), ids = new Set<string>();
  const id = (v: unknown) => { const s = String(v); if (typeof v !== 'string' || ids.has(s)) throw bad('კომპონენტების ნომრები დაზიანებულია.'); ids.add(s); return s; };
  const hole = (v: unknown) => { if (typeof v !== 'string' || !isHole(v) || used.has(v)) throw bad('კომპონენტების ადგილები დაზიანებულია.'); used.add(v); return v; };
  const parts = j.parts.map((p) => {
    const d = library.get(p?.def);
    if (!d) throw bad(`უცნობი კომპონენტი „${String(p?.def).slice(0, 40)}“.`);
    const params = defaults(d);
    for (const q of d.params) { const v = p.params?.[q.key]; if (v !== undefined) { if (typeof v !== 'number' || !(v >= q.min && v <= q.max)) throw bad(`${d.name}: დაუშვებელი მნიშვნელობა (${q.label}).`); params[q.key] = v; } }
    if (params.color !== undefined) params.color = Math.round(params.color);
    const board = Object.fromEntries(d.pins.map((pin) => { const h = p.board?.[pin.id]; if (!Array.isArray(h) || !h.length || h.length > 2) throw bad('კომპონენტების ადგილები დაზიანებულია.'); return [pin.id, h.map(hole)]; }));
    const control = d.control && typeof p.control === 'number' ? Math.min(d.control.max, Math.max(d.control.min, p.control)) : undefined;
    return { uuid: id(p.uuid), ref: String(p.ref).slice(0, 12), def: d.id, params, board, ...(control === undefined ? {} : { control }) };
  });
  if (parts.filter((p) => p.def === 'supply').length > 1) throw bad('დაფაზე მხოლოდ ერთი კვების მოდული ეტევა.');
  const jumpers = j.jumpers.map((w) => ({ uuid: id(w.uuid), from: hole(w.from), to: hole(w.to), color: /^#[0-9a-f]{6}$/i.test(w.color) ? w.color : '#22262b' }));
  const m = j.meter, meter = m && ['V', 'A', 'R'].includes(m.mode) ? { mode: m.mode, red: m.red && isHole(m.red) ? m.red : undefined, black: m.black && isHole(m.black) ? m.black : undefined } : undefined;
  return { format: 'electro-project', version: 1, uuid: String(j.uuid), title: String(j.title ?? 'წრედი').slice(0, 80), source: 'board', parts, jumpers, meter };
}

function initial(): Project { const s = read(KEY); try { return s ? parseProject(s) : emptyProject(); } catch { return emptyProject(); } }

interface State { project: Project; past: Project[]; future: Project[]; level: Level }
let state: State = { project: initial(), past: [], future: [], level: (['child', 'hobby', 'pro'] as const).find((l) => l === read(LEVEL)) ?? 'hobby' };
const listeners = new Set<() => void>();
function set(next: Partial<State>) { state = { ...state, ...next }; write(KEY, JSON.stringify(state.project)); listeners.forEach((f) => f()); }

export const store = {
  get: () => state,
  /** track=false: ცვლილება, რომელიც „უკან“ ღილაკში არ ხვდება (მაგ. ჩამრთველის გადართვა). */
  edit(project: Project, track = true) { if (project === state.project) return; set(track ? { project, past: [...state.past.slice(-99), state.project], future: [] } : { project }); },
  undo() { const p = state.past.at(-1); if (p) set({ project: p, past: state.past.slice(0, -1), future: [state.project, ...state.future] }); },
  redo() { const p = state.future[0]; if (p) set({ project: p, future: state.future.slice(1), past: [...state.past, state.project] }); },
  level(level: Level) { write(LEVEL, level); set({ level }); },
  /** წრედის ასლი სახელოსნოში; წინა წრედი „უკან“ ღილაკით ბრუნდება. */
  open(p: Project) { store.edit({ ...structuredClone(p), uuid: newId(), source: 'board', schematic: undefined }); },
};
export const useStore = () => useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, store.get);
