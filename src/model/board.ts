import { newId } from './uuid';
import type { ComponentDef, Jumper, Part, Point, Project } from './types';
import { isSource, library } from './library';

/**
 * 400-ხვრელიანი სამაკეტო დაფა, ზომები მილიმეტრებში.
 * ხვრელები: "a1".."j30", კვების ზოლები: "FP1".."FN25" (წინა +/−) და "BP1".."BN25" (უკანა +/−).
 */
export const PITCH = 2.54, COLS = 30, RAIL = 25;
const ROWS = 'abcdefghij';
const RAILS = ['FP', 'FN', 'BP', 'BN'] as const;
/** წინა მხარეს მინუსი გარეთაა: მარცხნივ მდგომი წყაროს ორი სადენი ასე პარალელურად ჯდება. */
const railZ = { FP: 8 * PITCH + 1.2, FN: 9 * PITCH + 1.2, BP: -9 * PITCH - 1.2, BN: -8 * PITCH - 1.2 };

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

/** DIP კორპუსის გამოუყენებელი ფეხები: ისინიც ხვრელებში დგას, თუმცა წრედში არ მონაწილეობს. */
export function idlePins(def: ComponentDef, board: Part['board']): string[] {
  if (def.place.kind !== 'rigid' || !def.place.chip || !board.OUT) return [];
  const a = holeOf(board.OUT[0]), b = holeOf(board['V+'][0]);
  return ['IN-', 'IN+', 'V-'].flatMap((pin) => { const h = holeOf(board[pin][0]), q = nearestHole(h.x + b.x - a.x, h.z + b.z - a.z, 0.3); return q ? [q.id] : []; });
}

export function occupied(p: Project, except?: string): Map<string, string> {
  const m = new Map<string, string>();
  for (const q of p.parts) if (q.uuid !== except) for (const h of [...Object.values(q.board).flat(), ...idlePins(library.get(q.def)!, q.board)]) m.set(h, q.ref);
  for (const j of p.jumpers) if (j.uuid !== except) { m.set(j.from, 'სადენი'); m.set(j.to, 'სადენი'); }
  return m;
}

/** წყაროს სადენები მოწყობილობასთან ყველაზე ახლო თავისუფალ ზოლებში ჯდება. ორი წყარო ერთ ზოლზე თავისით არ ერთდება. */
export function defaultLeads(p: Project, at: Point = HOME): Part['board'] | undefined {
  const used = occupied(p), fed = new Set(p.parts.filter((q) => isSource(q.def)).flatMap((q) => Object.values(q.board).flat().map(stripOf))), busy = new Set([...used.keys()].map(stripOf));
  const near = (list: Hole[]) => list.sort((a, b) => Math.abs(a.x - at[0]) - Math.abs(b.x - at[0]) || a.x - b.x);
  const rail = (r: string) => (fed.has(r) ? undefined : near(holes.filter((h) => h.strip === r && !used.has(h.id)))[0]?.id), back = at[1] < 0;
  const row = (r: string) => near(holes.filter((h) => h.id[0] === r && !busy.has(h.strip))).slice(0, 2).sort((a, b) => b.x - a.x).map((h) => h.id);
  const pairs = [[rail('FP'), rail('FN')], [rail('BP'), rail('BN')]]; if (back) pairs.reverse();
  for (const [a, b] of [...pairs, row(back ? 'j' : 'a'), row(back ? 'a' : 'j')]) if (a && b) return { '+': [a], '-': [b] };
  return undefined;
}
/** დაფის გარშემო ადგილები მოწყობილობებისთვის; პირველი ყოველთვის დაფის მარცხნივაა. */
const spots: Point[] = [[-67, 0], [69, 0], [-22, 68], [28, 68], [-22, -68], [28, -68], [-67, 68], [69, 68], [-67, -68], [69, -68]];
export const HOME = spots[0];
export function freeSpot(p: Project): Point {
  const taken = p.parts.filter((q) => isSource(q.def) && Object.keys(q.board).length).map((q) => q.at ?? HOME);
  return spots.find(([x, z]) => taken.every(([a, b]) => Math.hypot(a - x, b - z) > 40)) ?? [-67 - 45 * (taken.length - spots.length + 1), 0];
}

/** მოღუნვის ახალი წერტილის ადგილი სიაში: იმ მონაკვეთში, რომელთანაც ყველაზე ახლოსაა. */
export function bendIndex(start: Point, via: Point[], end: Point, q: Point): number {
  const line = [start, ...via, end]; let best = 0, d = Infinity;
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], ux = b[0] - a[0], uz = b[1] - a[1], k = Math.max(0, Math.min(1, ((q[0] - a[0]) * ux + (q[1] - a[1]) * uz) / (ux * ux + uz * uz || 1))), e = Math.hypot(a[0] + k * ux - q[0], a[1] + k * uz - q[1]);
    if (e < d) { d = e; best = i; }
  }
  return best;
}
/** მეზობელ წერტილს თითქმის გასწვრივ დადებული წერტილი ზუსტად სწორდება, რომ სადენი მართი კუთხით გავიდეს. */
export function alignBend(q: Point, near: Point[]): Point {
  const snap = (v: number, k: 0 | 1) => near.map((n) => n[k]).find((n) => Math.abs(n - v) < 1.3) ?? v;
  return [Math.round(snap(q[0], 0) * 100) / 100, Math.round(snap(q[1], 1) * 100) / 100];
}

/** ჯდება თუ არა კომპონენტი: ხვრელები თავისუფალია და ფეხები საკმარისად სწვდება. */
export function fits(p: Project, def: ComponentDef, board: Part['board'], except?: string): boolean {
  const ids = [...Object.values(board).flat(), ...idlePins(def, board)], used = occupied(p, except);
  if (new Set(ids).size !== ids.length || ids.some((h) => used.has(h))) return false;
  if (def.place.kind !== 'flex') return true;
  const [a, b] = def.place.pins.map((q) => holeOf(board[q][0]));
  const d = Math.hypot(a.x - b.x, a.z - b.z);
  return d >= def.place.min - 0.1 && d <= def.place.max + 0.1;
}

export const wireColors = ['#c62f2f', '#22262b', '#2463b5', '#2f8f45', '#e0a11b', '#e2711d', '#7a3f98', '#f2f2ee'];
export const newJumper = (from: string, to: string, color: string, via: Point[] = []): Jumper => ({ uuid: newId(), from, to, color, ...(via.length ? { via } : {}) });
