import { newId } from './uuid';
import type { BoardSize, ComponentDef, Jumper, Part, Point, Project } from './types';
import { defOf, isSource, library } from './library';

/**
 * სამაკეტო დაფა, ზომები მილიმეტრებში. სამი ზომა ერთსა და იმავე ბადეზე დევს: პირველი სვეტი ყოველთვის ერთ ადგილასაა,
 * დიდი დაფა კი მხოლოდ მარჯვნივ გრძელდება. ამიტომ ხვრელის კოორდინატი დაფის ზომაზე დამოკიდებული არ არის.
 * ხვრელები: "a1".."j63", კვების ზოლები: "FP1".."FN50" (წინა +/−) და "BP1".."BN50" (უკანა +/−).
 */
export const PITCH = 2.54;
export const boards: Record<BoardSize, { cols: number; rail: number; holes: number; name: string }> = { mini: { cols: 17, rail: 0, holes: 170, name: 'მცირე' }, half: { cols: 30, rail: 25, holes: 400, name: 'საშუალო' }, full: { cols: 63, rail: 50, holes: 830, name: 'დიდი' } };
/** დაფის მარცხენა და მარჯვენა კიდე. */
export const LEFT = -41.25, rightOf = (s: BoardSize = 'half') => LEFT + boards[s].cols * PITCH + 6.3;
const COLS = boards.full.cols, RAIL = boards.full.rail;
const ROWS = 'abcdefghij';
const RAILS = ['FP', 'FN', 'BP', 'BN'] as const;
/** წინა მხარეს მინუსი გარეთაა: მარცხნივ მდგომი წყაროს ორი სადენი ასე პარალელურად ჯდება. */
const railZ = { FP: 8 * PITCH + 1.2, FN: 9 * PITCH + 1.2, BP: -9 * PITCH - 1.2, BN: -8 * PITCH - 1.2 };

export interface Hole { id: string; x: number; z: number; strip: string }

export const holes: Hole[] = [];
for (const row of ROWS) for (let n = 1; n <= COLS; n++) {
  const k = ROWS.indexOf(row);
  holes.push({ id: `${row}${n}`, x: (n - 15.5) * PITCH, z: (k < 5 ? 5.5 - k : -(k - 3.5)) * PITCH, strip: `${k < 5 ? 'front' : 'back'}${n}` });
}
for (const r of RAILS) for (let n = 1; n <= RAIL; n++) holes.push({ id: `${r}${n}`, x: (n - 1 + Math.floor((n - 1) / 5) - 14) * PITCH, z: railZ[r], strip: r });
const sized = new Map<BoardSize, Hole[]>(), sets = new Map<BoardSize, Set<string>>();
/** ამ ზომის დაფის ხვრელები. */
export function holesOn(s: BoardSize = 'half'): Hole[] { let l = sized.get(s); if (!l) { const { cols, rail } = boards[s]; l = holes.filter((h) => (/^[FB]/.test(h.id) ? +h.id.slice(2) <= rail : +h.id.slice(1) <= cols)); sized.set(s, l); sets.set(s, new Set(l.map((h) => h.id))); } return l; }
export const isOn = (id: string, s: BoardSize = 'half') => { holesOn(s); return sets.get(s)!.has(id); };
const byId = new Map(holes.map((h) => [h.id, h]));
/** დაფის გარეთ დარჩენილი სადენის ბოლო: საკუთარი ზოლია, რომელსაც არაფერი უერთდება. პროექტების მაგიდას სჭირდება. */
export const LOOSE = 80; for (let i = 1; i <= LOOSE; i++) byId.set(`X${i}`, { id: `X${i}`, x: 0, z: 400 + i, strip: `X${i}` });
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
export const isHole = (id: string) => byId.has(id) && id[0] !== 'X';
export const stripOf = (id: string) => holeOf(id).strip;
export const stripHoles = (id: string) => byStrip.get(stripOf(id))!;

export function nearestHole(x: number, z: number, tolerance = 1.7, size: BoardSize = 'half'): Hole | undefined {
  let best: Hole | undefined, d = tolerance * tolerance;
  for (const h of holesOn(size)) { const q = (h.x - x) ** 2 + (h.z - z) ** 2; if (q < d) { d = q; best = h; } }
  return best;
}

/** კონტაქტების ხვრელები, თუ პირველი კონტაქტი anchor-ში ჩაჯდება. */
export function placeAt(def: ComponentDef, anchor: Hole, rot: number, size: BoardSize = 'half'): Part['board'] | undefined {
  const pl = def.place;
  if (pl.kind === 'leads') return undefined;
  const turn = ([x, z]: [number, number]): [number, number] => { for (let r = 0; r < rot % 360; r += 90) [x, z] = [z, -x]; return [x, z]; };
  const pins = pl.kind === 'rigid' ? pl.pins : { [pl.pins[0]]: [[0, 0]], [pl.pins[1]]: [[pl.span, 0]] } as Record<string, [number, number][]>;
  const out: Part['board'] = {};
  for (const [pin, list] of Object.entries(pins)) {
    out[pin] = [];
    for (const o of list) {
      const [dx, dz] = turn(o);
      const h = nearestHole(anchor.x + dx, anchor.z + dz, pl.kind === 'rigid' ? 0.3 : 1.5, size);
      if (!h) return undefined;
      out[pin].push(h.id);
    }
  }
  return out;
}

/** ორი სხვადასხვა ფეხი ერთ ზოლში: დაფა მათ შიგნიდან აერთებს და კომპონენტი მოკლედ ირთვება. */
export function shorts(def: ComponentDef, board: Part['board']): boolean {
  if (def.place.kind !== 'rigid') return false; const own = new Map<string, string>(), pins = [...Object.entries(board).flatMap(([k, l]) => l.map((h) => [k, h])), ...idlePins(def, board).map((h) => [h, h])];
  return pins.some(([k, h]) => { const s = stripOf(h), was = own.get(s); own.set(s, k); return was !== undefined && was !== k; });
}
/** ფეხები ორ რიგად აქვს: მიკროსქემა, რელე, ჩამრთველი, ღილაკი. */
export const twoRow = (def: ComponentDef) => def.place.kind === 'rigid' && Object.values(def.place.pins).flat().some(([, z]) => z !== 0);
export function middle(board: Part['board']): Point { const l = Object.values(board).flat().map(holeOf), x = l.map((h) => h.x), z = l.map((h) => h.z); return [(Math.min(...x) + Math.max(...x)) / 2, (Math.min(...z) + Math.max(...z)) / 2]; }
/** კომპონენტის შემობრუნების კუთხე იმის მიხედვით, რომელ ხვრელებში დგას. */
export const turnOf = (def: ComponentDef, board: Part['board']) => { const key = Object.values(board).flat().join(), pin = def.place.kind === 'rigid' ? Object.keys(def.place.pins)[0] : ''; return [0, 90, 180, 270].find((r) => { const b = placeAt(def, holeOf(board[pin][0]), r, 'full'); return b && Object.keys(board).map((k) => b[k]).flat().join() === key; }) ?? 0; };
/**
 * ორრიგიანი კომპონენტის ადგილი: კორპუსის შუა წერტილი კურსორთან ყველაზე ახლოს დგება, ფეხები კი ისეთ
 * ხვრელებში, რომლებიც ერთმანეთთან შეერთებული არ არის. მიკროსქემა ამიტომ ყოველთვის დაფის შუა ღარზე ჯდება.
 */
export function seat(def: ComponentDef, at: Point, rot: number, far = 32, size: BoardSize = 'half'): Part['board'] | undefined {
  for (const r of [rot, rot + 90, rot + 180, rot + 270].map((v) => v % 360)) {
    let best: Part['board'] | undefined, d = far;
    for (const h of holesOn(size)) { if (Math.hypot(h.x - at[0], h.z - at[1]) > far + 25) continue; const b = placeAt(def, h, r, size); if (!b || shorts(def, b)) continue; const [x, z] = middle(b), k = Math.hypot(x - at[0], z - at[1]); if (k < d - 1e-6) { d = k; best = b; } }
    if (best) return best;
  }
  return undefined;
}

/** კომპონენტის გადატანა ისე, რომ ფორმა შეინარჩუნოს. */
export function shift(def: ComponentDef, board: Part['board'], from: Hole, to: Hole, size: BoardSize = 'half'): Part['board'] | undefined {
  if (def.place.kind === 'leads') return undefined;
  const out: Part['board'] = {};
  for (const [pin, list] of Object.entries(board)) {
    out[pin] = [];
    for (const id of list) {
      const h = holeOf(id);
      const q = nearestHole(h.x + to.x - from.x, h.z + to.z - from.z, def.place.kind === 'rigid' ? 0.3 : 1.5, size);
      if (!q) return undefined;
      out[pin].push(q.id);
    }
  }
  return out;
}

/** steps: რამდენი მართი კუთხით; ფეხებიანი კომპონენტი პირველი ფეხის გარშემო ტრიალდება. */
export function rotate(def: ComponentDef, board: Part['board'], steps = 1, size: BoardSize = 'half'): Part['board'] | undefined {
  if (def.place.kind === 'leads') return undefined;
  // მყარი კორპუსი შუა წერტილის გარშემო ტრიალდება და ადგილზე რჩება
  if (def.place.kind === 'rigid') return seat(def, middle(board), (turnOf(def, board) + 90) % 360, 6, size);
  const ids = Object.values(board).flat(), o = holeOf(ids[0]);
  const out: Part['board'] = {};
  for (const [pin, list] of Object.entries(board)) {
    out[pin] = [];
    for (const id of list) {
      const h = holeOf(id);
      let [x, z] = [h.x - o.x, h.z - o.z]; for (let i = 0; i < steps; i++) [x, z] = [z, -x]; const q = nearestHole(o.x + x, o.z + z, 3.2, size);
      if (!q) return undefined;
      out[pin].push(q.id);
    }
  }
  return out;
}

/** DIP კორპუსის გამოუყენებელი ფეხები: ისინიც ხვრელებში დგას, თუმცა წრედში არ მონაწილეობს. */
export function idlePins(def: ComponentDef, board: Part['board']): string[] {
  if (def.place.kind !== 'rigid' || !def.place.chip || !board['IN-']) return [];
  const a = holeOf(board.OUT[0]), b = holeOf(board['V+'][0]);
  return ['IN-', 'IN+', 'V-'].flatMap((pin) => { const h = holeOf(board[pin][0]), q = nearestHole(h.x + b.x - a.x, h.z + b.z - a.z, 0.3, 'full'); return q ? [q.id] : []; });
}

/** ხვრელები, რომლებსაც მიკროკონტროლერის პლატა ფარავს: იქ ვერც სხვა კომპონენტი ჩაჯდება და ვერც სადენი. */
/** ხვრელები, რომლებსაც კორპუსი ფარავს: იქ სადენი ვერ ჩადგება. მილიმეტრებში, პირველი ფეხიდან: მეორე ფეხის გასწვრივ და მის მართობულად (უკან დადებითია). */
const COVER: Record<string, [from: string, to: string, number, number, number, number]> = { potentiometer: ['1', 'W', -2.2, 7.3, 1, 11.7], oled: ['GND', 'VCC', -9, 16.6, -26.5, 1], microphone: ['+', '-', -3, 5.6, -3, 3], digit4: ['e', 'd', -8.2, 21, -1, 11.4] };
/** მრგვალი კორპუსი ფეხებს შორის შუა წერტილის გარშემო. */
const ROUND: Record<string, number> = { lamp: 6.2, speaker: 10.4 };
const coverOf = (def: ComponentDef, board: Part['board'], size: BoardSize): string[] => {
  const c = COVER[def.id], r = ROUND[def.id], pins = c ? [c[0], c[1]] : r ? ['1', '2'] : []; if (!pins.length || pins.some((q) => !board[q]?.length)) return []; const [a, b] = pins.map((q) => holeOf(board[q][0])), l = Math.hypot(b.x - a.x, b.z - a.z), ux = (b.x - a.x) / l, uz = (b.z - a.z) / l, own = Object.values(board).flat();
  return holesOn(size).filter((h) => { if (own.includes(h.id)) return false; if (r) return Math.hypot(h.x - (a.x + b.x) / 2, h.z - (a.z + b.z) / 2) < r; const x = h.x - a.x, z = h.z - a.z, u = x * ux + z * uz, v = x * uz - z * ux; return u > c[2] && u < c[3] && v > c[4] && v < c[5]; }).map((h) => h.id);
};
export function covered(def: ComponentDef, board: Part['board'], size: BoardSize = 'half'): string[] {
  if (def.id !== 'nano' || !board.TX) return coverOf(def, board, size); const own = Object.values(board).flat(), at = own.map(holeOf), x = at.map((h) => h.x), z = at.map((h) => h.z), wide = Math.max(...x) - Math.min(...x) > Math.max(...z) - Math.min(...z), dx = wide ? 3 : 1, dz = wide ? 1 : 3;
  return holesOn(size).filter((h) => h.x > Math.min(...x) - dx && h.x < Math.max(...x) + dx && h.z > Math.min(...z) - dz && h.z < Math.max(...z) + dz && !own.includes(h.id)).map((h) => h.id);
}

export function occupied(p: Project, except?: string): Map<string, string> {
  const m = new Map<string, string>();
  for (const q of p.parts) if (q.uuid !== except) for (const h of [...Object.values(q.board).flat(), ...idlePins(library.get(q.def)!, q.board), ...covered(library.get(q.def)!, q.board, p.size)]) m.set(h, q.ref);
  for (const j of p.jumpers) if (j.uuid !== except) { m.set(j.from, 'სადენი'); m.set(j.to, 'სადენი'); }
  return m;
}

/** წყაროს სადენები მოწყობილობასთან ყველაზე ახლო თავისუფალ ზოლებში ჯდება. ორი წყარო ერთ ზოლზე თავისით არ ერთდება. */
export function defaultLeads(p: Project, at: Point = HOME): Part['board'] | undefined {
  const used = occupied(p), fed = new Set(p.parts.filter((q) => isSource(q.def)).flatMap((q) => Object.values(q.board).flat().map(stripOf))), busy = new Set([...used.keys()].map(stripOf));
  const near = (list: Hole[]) => list.sort((a, b) => Math.abs(a.x - at[0]) - Math.abs(b.x - at[0]) || a.x - b.x);
  const rail = (r: string) => (fed.has(r) ? undefined : near(holesOn(p.size).filter((h) => h.strip === r && !used.has(h.id)))[0]?.id), back = at[1] < 0;
  const row = (r: string) => near(holesOn(p.size).filter((h) => h.id[0] === r && !busy.has(h.strip))).slice(0, 2).sort((a, b) => b.x - a.x).map((h) => h.id);
  const pairs = [[rail('FP'), rail('FN')], [rail('BP'), rail('BN')]]; if (back) pairs.reverse();
  for (const [a, b] of [...pairs, row(back ? 'j' : 'a'), row(back ? 'a' : 'j')]) if (a && b) return { '+': [a], '-': [b] };
  return undefined;
}
/** დაფის გარშემო ადგილები მოწყობილობებისთვის; პირველი ყოველთვის დაფის მარცხნივაა. */
const places: Point[] = [[-67, 0], [69, 0], [-22, 68], [28, 68], [-22, -68], [28, -68], [-67, 68], [69, 68], [-67, -68], [69, -68]];
export const HOME = places[0];
/** დაფის მარჯვნივ მდგომი მოწყობილობა კიდესთან ერთად გადაიწევს. */
const beyond = (s?: BoardSize) => rightOf(s) - rightOf('half');
const spotsOf = (s?: BoardSize) => places.map(([x, z]): Point => [x > 45 ? x + beyond(s) : x, z]);
export function freeSpot(p: Project): Point {
  const spots = spotsOf(p.size);
  const taken = p.parts.filter((q) => isSource(q.def) && Object.keys(q.board).length).map((q) => q.at ?? HOME), far = p.parts.filter((q) => defOf(q.def).remote && Object.keys(q.board).length).flatMap((q) => covers(q.def, remoteSpot(q, p.size)));
  return spots.find(([x, z]) => taken.every(([a, b]) => Math.hypot(a - x, b - z) > 40) && far.every(([a, b]) => Math.hypot(a - x, b - z) > 62)) ?? [-67 - 45 * (taken.length - spots.length + 1), 0];
}

/** დაფის უკან მდგომი ნივთის ადგილი მაგიდაზე: ქოთანი ან წყლიანი ჭიქა. */
export const remoteSpot = (p: Pick<Part, 'at' | 'board'> & { def?: string }, s?: BoardSize): Point => p.at ?? (p.def === 'sonar' ? [LEFT + 12, -72] : [Math.max(LEFT + 30, Math.min(rightOf(s) - 30, holeOf(Object.values(p.board)[0][0]).x)), -74]);
/** ულტრაბგერითი სენსორი გრძელ სახაზავთან ერთად დგას, ამიტომ მის ადგილს რამდენიმე წერტილი აღწერს. */
const covers = (def: string, [x, z]: Point): Point[] => (def === 'sonar' ? [0, 50, 100, 150, 200].map((k) => [x + k, z]) : [[x, z]]);
/** ახალი ნივთის ადგილი, თუ სადენების უკან სხვა ნივთი უკვე დგას. */
export function remoteFree(p: Project, board: Part['board'], except?: string, def?: string): Point | undefined {
  const [x, z] = remoteSpot({ board, def }, p.size), taken = p.parts.filter((q) => q.uuid !== except && Object.keys(q.board).length).flatMap((q): [Point, number][] => (isSource(q.def) ? [[q.at ?? HOME, 62]] : defOf(q.def).remote ? covers(q.def, remoteSpot(q, p.size)).map((c): [Point, number] => [c, 82]) : []));
  const ok = (x0: number, z0: number) => covers(def ?? '', [x0, z0]).every(([a, b]) => taken.every(([[c, d], r]) => Math.hypot(a - c, b - d) >= r)); if (ok(x, z)) return undefined;
  for (const b of [z, z - 84, z - 168]) for (let k = def === 'sonar' ? 0 : 1; k < 14; k++) for (const s of [1, -1]) if (ok(x + 15 * k * s, b)) return [Math.round(x + 15 * k * s), b];
  return undefined;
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
  const ids = [...Object.values(board).flat(), ...idlePins(def, board), ...covered(def, board, p.size)], used = occupied(p, except);
  if (new Set(ids).size !== ids.length || ids.some((h) => used.has(h) || !isOn(h, p.size))) return false;
  if (def.place.kind !== 'flex') return !shorts(def, board);
  const [a, b] = def.place.pins.map((q) => holeOf(board[q][0]));
  const d = Math.hypot(a.x - b.x, a.z - b.z);
  return d >= def.place.min - 0.1 && d <= def.place.max + 0.1;
}

/** რატომ არ ჯდება კომპონენტი არჩეულ ადგილას და რომელ ხვრელებშია მიზეზი. */
export function misfit(p: Project, def: ComponentDef, board: Part['board'], except?: string): { holes: string[]; text: string } | undefined {
  if (fits(p, def, board, except)) return undefined; const own = Object.values(board).flat(), ids = [...own, ...idlePins(def, board)], used = occupied(p, except), taken = [...new Set([...ids, ...covered(def, board, p.size)])].filter((h) => used.has(h)), off = ids.filter((h) => !isOn(h, p.size));
  if (taken.length === 1) return { holes: taken, text: `ხვრელი ${taken[0]} დაკავებულია, იქ უკვე ${used.get(taken[0])} დევს.` };
  if (taken.length) return { holes: taken, text: `ხვრელები დაკავებულია: ${taken.slice(0, 5).map((h) => `${h} (${used.get(h)})`).join(', ')}${taken.length > 5 ? ' და სხვა' : ''}.` };
  if (off.length) return { holes: ids.filter((h) => isOn(h, p.size)), text: 'ფეხების ნაწილი დაფის კიდეს სცდება.' };
  if (new Set(ids).size !== ids.length) return { holes: [...new Set(own)], text: 'ორი ფეხი ერთ ხვრელში ხვდება.' };
  if (def.place.kind !== 'flex') return { holes: own, text: 'ორი ფეხი ერთ ზოლში ხვდება, დაფა კი მათ შიგნიდან აერთებს. კომპონენტი შემოაბრუნეთ ან დაფის შუა ღარზე დადეთ.' };
  const [a, b] = def.place.pins.map((q) => holeOf(board[q][0])), d = Math.hypot(a.x - b.x, a.z - b.z), mm = (v: number) => `${v.toFixed(1).replace(/\.0$/, '')} mm`;
  return { holes: own, text: d < def.place.min ? `ხვრელები ერთმანეთთან ძალიან ახლოსაა. მათ შორის ${mm(d)}-ია, კომპონენტს კი სულ მცირე ${mm(def.place.min)} სჭირდება.` : `ფეხები აქამდე ვერ სწვდება. ხვრელებს შორის ${mm(d)}-ია, კომპონენტის ფეხები კი ${mm(def.place.max)}-ზე მეტად არ იშლება.` };
}

/** ხვრელები, რომლებიც დაკავებულია და ახალ დაფაზე აღარ იქნება. */
export const lostOn = (p: Project, size: BoardSize) => [...occupied(p).keys(), ...p.instruments.flatMap((q) => (q.kind === 'scope' ? q.channels.flatMap((c) => [c.red, c.black]) : q.kind === 'logic' ? [q.black, ...q.channels.map((c) => c.red)] : [q.red, q.black]))].filter((h): h is string => !!h && !isOn(h, size));
/** დაფის შეცვლა. წრედი ადგილზე რჩება, მარჯვნივ მდგომი მოწყობილობები კი ახალ კიდესთან მიდის. */
export function resize(p: Project, size: BoardSize): Project {
  const d = rightOf(size) - rightOf(p.size), { size: _, ...rest } = p;
  return { ...rest, ...(size === 'half' ? {} : { size }), parts: p.parts.map((q) => { if (!q.at || q.at[0] <= rightOf(p.size)) return q; const { via: __, ...bare } = q; return { ...bare, at: [q.at[0] + d, q.at[1]] as Point }; }) };
}

export const wireColors = ['#c62f2f', '#22262b', '#2463b5', '#2f8f45', '#e0a11b', '#e2711d', '#7a3f98', '#f2f2ee'];
export const newJumper = (from: string, to: string, color: string, via: Point[] = []): Jumper => ({ uuid: newId(), from, to, color, ...(via.length ? { via } : {}) });
