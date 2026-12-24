import { newId } from './uuid';
import type { ComponentDef, Jumper, Net, Part, Project } from './types';
import { defOf } from './library';

/**
 * 400-ხვრელიანი სამაკეტო დაფა, ზომები მილიმეტრებში.
 * ხვრელები: "a1".."j30", კვების ზოლები: "FP1".."FN25" (წინა +/−) და "BP1".."BN25" (უკანა +/−).
 */
export const PITCH = 2.54, COLS = 30, RAIL = 25;
const ROWS = 'abcdefghij';
const RAILS = ['FP', 'FN', 'BP', 'BN'] as const;
const railZ = { FP: 9 * PITCH + 1.2, FN: 8 * PITCH + 1.2, BP: -8 * PITCH - 1.2, BN: -9 * PITCH - 1.2 };

export interface Hole { id: string; x: number; z: number; strip: string }

export const holes: Hole[] = [];
for (const row of ROWS) for (let n = 1; n <= COLS; n++) {
  const k = ROWS.indexOf(row);
  holes.push({ id: `${row}${n}`, x: (n - 1 - (COLS - 1) / 2) * PITCH, z: (k < 5 ? 5.5 - k : -(k - 3.5)) * PITCH, strip: `${k < 5 ? 'front' : 'back'}${n}` });
}
for (const r of RAILS) for (let n = 1; n <= RAIL; n++) holes.push({ id: `${r}${n}`, x: (n - 1 + Math.floor((n - 1) / 5) - 14) * PITCH, z: railZ[r], strip: r });
const byId = new Map(holes.map((h) => [h.id, h]));
function group<T, K>(list: T[], key: (t: T) => K): Map<K, T[]> {
  const m = new Map<K, T[]>();
  for (const t of list) { const k = key(t), g = m.get(k); if (g) g.push(t); else m.set(k, [t]); }
  return m;
}
const byStrip = group(holes, (h) => h.strip);

export function holeOf(id: string): Hole {
  const h = byId.get(id);
  if (!h) throw new Error(`ასეთი ხვრელი არ არსებობს: ${id}`);
  return h;
}
export const isHole = (id: string) => byId.has(id);
export const stripOf = (id: string) => holeOf(id).strip;
export const stripHoles = (id: string) => byStrip.get(stripOf(id))!;

export function nearestHole(x: number, z: number, tolerance = 1.7): Hole | undefined {
  let best: Hole | undefined, d = tolerance * tolerance;
  for (const h of holes) { const q = (h.x - x) ** 2 + (h.z - z) ** 2; if (q < d) { d = q; best = h; } }
  return best;
}

/** კონტაქტების ხვრელები, თუ პირველი კონტაქტი anchor-ში ჩაჯდება. */
export function placeAt(def: ComponentDef, anchor: Hole, rot: number): Part['board'] | undefined {
  const pl = def.place;
  if (pl.kind === 'leads') return undefined;
  const turn = ([x, z]: [number, number]): [number, number] => { for (let r = 0; r < rot % 360; r += 90) [x, z] = [z, -x]; return [x, z]; };
  const pins = pl.kind === 'rigid' ? pl.pins : { [pl.pins[0]]: [[0, 0]], [pl.pins[1]]: [[pl.span, 0]] } as Record<string, [number, number][]>;
  const out: Part['board'] = {};
  for (const [pin, list] of Object.entries(pins)) {
    out[pin] = [];
    for (const o of list) {
      const [dx, dz] = turn(o);
      const h = nearestHole(anchor.x + dx, anchor.z + dz, pl.kind === 'rigid' ? 0.3 : 1.5);
      if (!h) return undefined;
      out[pin].push(h.id);
    }
  }
  return out;
}

/** კომპონენტის გადატანა ისე, რომ ფორმა შეინარჩუნოს. */
export function shift(def: ComponentDef, board: Part['board'], from: Hole, to: Hole): Part['board'] | undefined {
  if (def.place.kind === 'leads') return undefined;
  const out: Part['board'] = {};
  for (const [pin, list] of Object.entries(board)) {
    out[pin] = [];
    for (const id of list) {
      const h = holeOf(id);
      const q = nearestHole(h.x + to.x - from.x, h.z + to.z - from.z, def.place.kind === 'rigid' ? 0.3 : 1.5);
      if (!q) return undefined;
      out[pin].push(q.id);
    }
  }
  return out;
}

export function rotate(def: ComponentDef, board: Part['board']): Part['board'] | undefined {
  if (def.place.kind === 'leads') return undefined;
  const ids = Object.values(board).flat(), o = holeOf(ids[0]);
  const out: Part['board'] = {};
  for (const [pin, list] of Object.entries(board)) {
    out[pin] = [];
    for (const id of list) {
      const h = holeOf(id);
      const q = nearestHole(o.x + (h.z - o.z), o.z - (h.x - o.x), def.place.kind === 'rigid' ? 0.3 : 3.2);
      if (!q) return undefined;
      out[pin].push(q.id);
    }
  }
  return out;
}

export function occupied(p: Project, except?: string): Map<string, string> {
  const m = new Map<string, string>();
  for (const q of p.parts) if (q.uuid !== except) for (const h of Object.values(q.board).flat()) m.set(h, q.ref);
  for (const j of p.jumpers) if (j.uuid !== except) { m.set(j.from, 'სადენი'); m.set(j.to, 'სადენი'); }
  return m;
}

/** კვების ბლოკის სადენები თავიდან თავისუფალ კვების ზოლებში ჩაჯდება. */
export function defaultLeads(p: Project): Part['board'] | undefined {
  const used = occupied(p), free = (r: string) => holes.find((h) => h.strip === r && !used.has(h.id))?.id;
  const plus = free('FP') ?? free('BP'), minus = free('FN') ?? free('BN');
  return plus && minus ? { '+': [plus], '-': [minus] } : undefined;
}

/** ჯდება თუ არა კომპონენტი: ხვრელები თავისუფალია და ფეხები საკმარისად სწვდება. */
export function fits(p: Project, def: ComponentDef, board: Part['board'], except?: string): boolean {
  const ids = Object.values(board).flat(), used = occupied(p, except);
  if (new Set(ids).size !== ids.length || ids.some((h) => used.has(h))) return false;
  if (def.place.kind !== 'flex') return true;
  const [a, b] = def.place.pins.map((q) => holeOf(board[q][0]));
  const d = Math.hypot(a.x - b.x, a.z - b.z);
  return d >= def.place.min - 0.1 && d <= def.place.max + 0.1;
}

class Union {
  private parent = new Map<string, string>();
  find(x: string): string { const q = this.parent.get(x); if (q === undefined || q === x) return x; const r = this.find(q); this.parent.set(x, r); return r; }
  join(a: string, b: string) { this.parent.set(this.find(a), this.find(b)); }
}

export interface Connections { nets: Net[]; netOfPin(uuid: string, pin: string): string; netOfHole(hole: string): string }

/** შეერთებები დაფიდან: ხვრელების ზოლები და სადენები. კვების მინუსი GND-ია. */
export function connections(p: Project): Connections {
  const u = new Union();
  for (const j of p.jumpers) u.join(stripOf(j.from), stripOf(j.to));
  for (const q of p.parts) for (const list of Object.values(q.board)) for (const h of list.slice(1)) u.join(stripOf(h), stripOf(list[0]));
  const names = new Map<string, string>();
  const supply = p.parts.find((q) => q.def === 'supply');
  if (supply) { names.set(u.find(stripOf(supply.board['-'][0])), 'GND'); const plus = u.find(stripOf(supply.board['+'][0])); if (!names.has(plus)) names.set(plus, 'VCC'); }
  const nets = new Map<string, Net>();
  let n = 1;
  for (const q of p.parts) for (const pin of defOf(q.def).pins) {
    const root = u.find(stripOf(q.board[pin.id][0]));
    if (!names.has(root)) names.set(root, `N${n++}`);
    const name = names.get(root)!;
    if (!nets.has(name)) nets.set(name, { name, pins: [] });
    nets.get(name)!.pins.push({ part: q.ref, pin: pin.id });
  }
  const netOfHole = (h: string) => names.get(u.find(stripOf(h))) ?? `H${u.find(stripOf(h))}`;
  const map = new Map(p.parts.map((q) => [q.uuid, q]));
  return { nets: [...nets.values()], netOfHole, netOfPin: (id, pin) => netOfHole(map.get(id)!.board[pin][0]) };
}

export interface BoardIssue { kind: 'open' | 'short'; text: string }

/** ადარებს დაფას სქემას, როცა პროექტს ორივე აქვს. */
export function compareBoard(p: Project): BoardIssue[] {
  if (!p.schematic) return [];
  const board = new Map(connections(p).nets.flatMap((n) => n.pins.map((c) => [`${c.part}.${c.pin}`, n.name])));
  const issues: BoardIssue[] = [];
  const seen = new Map<string, string>();
  for (const net of p.schematic.nets) {
    const keys = net.pins.map((c) => `${c.part}.${c.pin}`);
    const groups = group(keys, (k) => board.get(k));
    if (groups.size > 1) {
      const lone = [...groups.values()].sort((a, b) => a.length - b.length)[0];
      issues.push({ kind: 'open', text: `კვანძი ${net.name} გაწყვეტილია: ${lone.map((k) => k.replace(/\.(.+)$/, ' ($1)')).join(', ')} დანარჩენებთან არ არის შეერთებული.` });
    }
    for (const g of groups.keys()) {
      const other = seen.get(g!);
      if (other && other !== net.name) issues.push({ kind: 'short', text: `დაფაზე ერთმანეთთან შეერთებულია სხვადასხვა კვანძი: ${other} და ${net.name}.` });
      seen.set(g!, net.name);
    }
  }
  return issues;
}

export const wireColors = ['#c62f2f', '#22262b', '#2463b5', '#2f8f45', '#e0a11b', '#e2711d', '#7a3f98', '#f2f2ee'];
export const newJumper = (from: string, to: string, color: string): Jumper => ({ uuid: newId(), from, to, color });
