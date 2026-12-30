import { pairs, rigs, type RigDef, type RigState } from './rigs';
import { labParts } from './parts';
import type { Kit, LabDef, LabItem } from './types';

/*
 * დანადგარი ცალკეული ხელსაწყოებისგან შედგება. kit აღწერს, რა დგას მაგიდაზე, სად დგას და რომელი კლემები აკავშირებს სადენებს.
 * თუ kit არ არის, ყველაფერი თავის ადგილასაა და დანადგარი მზად არის.
 */
type P3 = [number, number, number];
export interface Term { /** რომელ ნაწილზეა. */ part: string; name: string; /** ადგილი აწყობილ დანადგარში, სმ. */ at: P3; /** მიმართულება, საითაც შტეკერი გამოდის. */ out: P3; /** შტეკერის ნაცვლად შედუღებული ბურთულა; სადენი ამ სიგრძეზე სწორად ადის, სმ. */ bead?: number; /** კლემა ნაწილთან ერთად მოძრაობს. */ rise?: (s: RigState) => number }
export type Color = 'red' | 'black' | 'blue' | 'grey' | 'hose';
export interface Link { a: string; b: string; color: Color; /** მავთულის ფერი, თუ მასალა იცვლება. */ tint?: (p: (k: string) => number) => string; /** გზა, რომელსაც სადენი აწყობილ დანადგარში გადის. */ via: P3[] }
export interface KitDef { terms: Record<string, Term>; links: Link[]; /** წყაროს კლემები: მათი გადანაცვლება პოლარობას ცვლის. */ source?: [string, string]; /** გახსნილ წრედსაც თავად ითვლის და მდგომარეობა არ იკარგება. */ raw?: boolean; /** შებრუნებულ პოლარობაზეც მუშაობს. */ both?: boolean; /** მავთულები ზუსტად ამ წყვილებს უნდა აერთებდეს. */ exact?: boolean; /** რამდენით ქვემოთ დგას ნახატი მაგიდაზე, სმ. */ floor?: number; /** რომელი ნაწილის თავზე ჩანს წარწერა. */ tag: string; /** რა უნდა გააკეთოს მოსწავლემ, ერთი წინადადებით. */ plan: string }

export const kits: Partial<Record<LabDef, KitDef>> = {
  accu: {
    raw: true, floor: 1.3, tag: 'cell', source: ['psu+', 'psu-'], plan: 'მაგიდაზე ოთხი ხელსაწყო დადგით და სადენებით ორი წრედი შექმენით: ერთში დამტენი აკუმულატორს ამუხტავს, მეორეში აკუმულატორი ნათურას კვებავს. მათ გადამრთველი ცვლის.',
    terms: {
      'psu+': { part: 'psu', name: 'დამტენის პლიუსი', at: [16.06, 3.05, 0.75], out: [0, 0, 1] }, 'psu-': { part: 'psu', name: 'დამტენის მინუსი', at: [12.66, 3.05, 0.75], out: [0, 0, 1] },
      'cell+': { part: 'cell', name: 'აკუმულატორის პლიუსი', at: [-7, 12.9, 1.3], out: [0, 1, 0] }, 'cell-': { part: 'cell', name: 'აკუმულატორის მინუსი', at: [-12.2, 12.9, -2.5], out: [0, 1, 0] },
      mid: { part: 'key', name: 'გადამრთველის შუა კლემა', at: [1.1, 2.5, 4], out: [-1, 0, 0] }, charge: { part: 'key', name: 'გადამრთველის დამტენის კლემა', at: [1.7, 2.5, 2], out: [1, 0, 0] }, use: { part: 'key', name: 'გადამრთველის ნათურის კლემა', at: [1.7, 2.5, 6], out: [1, 0, 0] },
      left: { part: 'lamp', name: 'ვაზნის მარცხენა კლემა', at: [4.95, 2.5, 4.6], out: [-1, 0, 0] }, right: { part: 'lamp', name: 'ვაზნის მარჯვენა კლემა', at: [8.25, 2.5, 4.6], out: [1, 0, 0] },
    },
    links: [
      { a: 'cell+', b: 'mid', color: 'red', via: [[-5, 13.4, 2.4], [-3.2, 8, 3.4], [-2, 3, 4]] }, { a: 'psu+', b: 'charge', color: 'red', via: [[16, 1.8, 3.6], [14.6, 1.54, 7.4], [6, 1.54, 7.8], [3.9, 1.6, 4.6], [3.4, 1.9, 2.6]] }, { a: 'use', b: 'left', color: 'red', via: [[3.6, 1.9, 5.2]] },
      { a: 'psu-', b: 'cell-', color: 'black', via: [[12.2, 1.7, 3], [10, 1.54, 2.4], [8, 1.54, -4], [-2, 1.54, -6.4], [-14.4, 1.6, -6.4], [-15.8, 5, -4.8], [-14.6, 13, -3.2]] }, { a: 'psu-', b: 'right', color: 'black', via: [[12.6, 1.8, 3.4], [11.4, 1.6, 4.6]] },
    ],
  },
  filament: {
    raw: true, both: true, floor: 1.2, tag: 'socket', source: ['psu+', 'psu-'], plan: 'კვების ბლოკი და ვაზნა მაგიდაზე დადგით, ვაზნაში ნათურა ჩახრახნეთ და ორი სადენი შეაერთეთ.',
    terms: {
      'psu+': { part: 'psu', name: 'კვების ბლოკის პლიუსი', at: [8.2, 2.95, 1.55], out: [0, 0, 1] }, 'psu-': { part: 'psu', name: 'კვების ბლოკის მინუსი', at: [4.8, 2.95, 1.55], out: [0, 0, 1] },
      left: { part: 'socket', name: 'ვაზნის მარცხენა კლემა', at: [-8.6, 2.85, 0.6], out: [-1, 0, 0] }, right: { part: 'socket', name: 'ვაზნის მარჯვენა კლემა', at: [-3.4, 2.85, 0.6], out: [1, 0, 0] },
    },
    links: [{ a: 'psu+', b: 'left', color: 'red', via: [[8, 1.8, 4.4], [5, 1.44, 5.8], [-5, 1.44, 5.8], [-10, 1.5, 4.4], [-11, 2, 1.8]] }, { a: 'psu-', b: 'right', color: 'black', via: [[4.4, 1.8, 3.8], [2, 1.5, 3.4], [-0.6, 1.8, 1.6]] }],
  },
  tube: {
    floor: 1.5, tag: 'tube', source: ['psu+', 'psu-'], plan: 'კვების ბლოკი და ტუმბო მაგიდაზე დადგით, მილი მათ თავზე დააყენეთ, ტუმბო მილთან შლანგით შეაერთეთ, ელექტროდები კი კვების ბლოკთან მიიყვანეთ.',
    terms: {
      'psu+': { part: 'psu', name: 'კვების ბლოკის პლიუსი', at: [-4.64, 3.25, 1.95], out: [0, 0, 1] }, 'psu-': { part: 'psu', name: 'კვების ბლოკის მინუსი', at: [-8.04, 3.25, 1.95], out: [0, 0, 1] },
      left: { part: 'tube', name: 'მილის მარცხენა ელექტროდი', at: [-15.1, 11.2, 0], out: [-1, 0, 0] }, right: { part: 'tube', name: 'მილის მარჯვენა ელექტროდი', at: [15.1, 11.2, 0], out: [1, 0, 0] },
      neck: { part: 'tube', name: 'მილის ყელი', at: [6.4, 9, 0], out: [0, -1, 0] }, pump: { part: 'pump', name: 'ტუმბოს ყელი', at: [4.6, 3.7, 0], out: [1, 0, 0] },
    },
    links: [{ a: 'psu-', b: 'left', color: 'black', via: [[-9, 2, 4.4], [-14, 1.75, 4.6], [-17.6, 2.4, 3.4], [-18.3, 7, 1.2]] }, { a: 'psu+', b: 'right', color: 'red', via: [[-3.6, 1.9, 4.6], [6, 1.75, 5.4], [15, 1.75, 4.8], [17.9, 2.6, 3.4], [18.3, 7, 1.2]] }, { a: 'neck', b: 'pump', color: 'hose', via: [[6.8, 5.2, 0]] }],
  },
  valve: {
    raw: true, both: true, floor: 1.5, tag: 'valve', source: ['psu+', 'psu-'], plan: 'დიოდი და კვების ბლოკი მაგიდაზე დადგით. პლიუსი ანოდს მიუერთეთ, მინუსი კი კათოდს.',
    terms: {
      'psu+': { part: 'psu', name: 'კვების ბლოკის პლიუსი', at: [8.1, 3.25, 1.75], out: [0, 0, 1] }, 'psu-': { part: 'psu', name: 'კვების ბლოკის მინუსი', at: [4.7, 3.25, 1.75], out: [0, 0, 1] },
      anode: { part: 'valve', name: 'ანოდის კლემა', at: [-2.5, 2.4, 1.3], out: [1, 0, 0] }, cathode: { part: 'valve', name: 'კათოდის კლემა', at: [-2.5, 2.4, -1.3], out: [1, 0, 0] },
    },
    links: [{ a: 'psu+', b: 'anode', color: 'red', via: [[7.8, 1.9, 4.6], [4, 1.74, 5.2], [0.8, 1.9, 2.6]] }, { a: 'psu-', b: 'cathode', color: 'black', via: [[4.2, 1.9, 3.6], [1.8, 1.74, 2.2], [0.8, 1.9, -0.6]] }],
  },
  couple: {
    raw: true, both: true, exact: true, floor: 1.3, tag: 'meter', source: ['m+', 'm-'], plan: 'ჭურჭლები და ვოლტმეტრი მაგიდაზე დადგით, ერთი ჭურჭელი ქურაზე შემოდგით. შემდეგ მავთულებით ორი შენადუღი შექმენით: ერთი ცივ წყალში, მეორე ცხელში.',
    terms: {
      cold: { part: 'cold', name: 'ცივი შენადუღი', at: [-11, 4.6, 0], out: [0, 1, 0], bead: 6 }, hot: { part: 'hot', name: 'ცხელი შენადუღი', at: [11, 7.6, 0], out: [0, 1, 0], bead: 6 },
      'm-': { part: 'meter', name: 'ვოლტმეტრის მინუსი', at: [-3.1, 3, 2.8], out: [0, 0, 1] }, 'm+': { part: 'meter', name: 'ვოლტმეტრის პლიუსი', at: [3.1, 3, 2.8], out: [0, 0, 1] },
    },
    links: [
      { a: 'cold', b: 'hot', color: 'grey', tint: () => '#c9ccc8', via: [[-9.6, 14, 0], [-6, 15.4, -0.4], [0, 15.8, -0.6], [6, 16, -0.4], [9.6, 15.6, 0]] },
      { a: 'cold', b: 'm-', color: 'blue', tint: (p) => pairs[p('k')].color, via: [[-9.8, 12, 0.8], [-7, 11, 2.2], [-5.6, 6, 4.6], [-4.4, 2.2, 5.6]] }, { a: 'hot', b: 'm+', color: 'blue', tint: (p) => pairs[p('k')].color, via: [[9.8, 14.6, 0.8], [7, 13, 2.2], [5.6, 7, 4.6], [4.4, 2.2, 5.6]] },
    ],
  },
  piezo: {
    raw: true, both: true, floor: 1.65, tag: 'press', source: ['m+', 'm-'], plan: 'წნეხი და ვოლტმეტრი მაგიდაზე დადგით, კრისტალი წნეხის ქვეშ მოათავსეთ და მისი ელექტროდები ვოლტმეტრს მიუერთეთ.',
    terms: {
      'm+': { part: 'meter', name: 'ვოლტმეტრის პლიუსი', at: [9.2, 3.7, 2.2], out: [0, 0, 1] }, 'm-': { part: 'meter', name: 'ვოლტმეტრის მინუსი', at: [5.2, 3.7, 2.2], out: [0, 0, 1] },
      top: { part: 'crystal', name: 'კრისტალის ზედა ელექტროდი', at: [-3, 8.05, 0.9], out: [1, 0, 0] }, low: { part: 'crystal', name: 'კრისტალის ქვედა ელექტროდი', at: [-3, 4.75, 0.9], out: [1, 0, 0] },
    },
    links: [{ a: 'm+', b: 'top', color: 'red', via: [[9, 2.2, 5], [4, 1.9, 5.8], [1.6, 3, 4.4], [0.4, 6.4, 2.4]] }, { a: 'm-', b: 'low', color: 'black', via: [[4.8, 2.2, 4.4], [2.2, 1.9, 3.8], [0.4, 2.8, 2]] }],
  },
  flame: {
    raw: true, both: true, tag: 'disks', source: ['top', 'base'], plan: 'დისკოები და ელექტრომეტრი მაგიდაზე დადგით, სანთელი დისკოებს შორის მოათავსეთ და დისკოები ელექტრომეტრს მიუერთეთ.',
    terms: {
      left: { part: 'disks', name: 'მარცხენა დისკოს კლემა', at: [-12.7, 12.6, 0], out: [-1, 0, 0] }, right: { part: 'disks', name: 'მარჯვენა დისკოს კლემა', at: [-2.1, 12.6, 0], out: [1, 0, 0] },
      top: { part: 'meter', name: 'ელექტრომეტრის ბურთულა', at: [12.6, 16, 0], out: [-1, 0, 0] }, base: { part: 'meter', name: 'ელექტრომეტრის კორპუსი', at: [13.4, 2.4, -0.5], out: [0, 0, -1] },
    },
    links: [{ a: 'right', b: 'top', color: 'black', via: [[3.4, 12.9, 0], [8, 14.8, 0]] }, { a: 'left', b: 'base', color: 'black', via: [[-15.4, 11, -1], [-15.6, 5, -2.8], [-14, 0.5, -4.6], [-8, 0.24, -5.6], [4, 0.24, -5.6], [11, 0.6, -4.6]] }],
  },
  cryo: {
    floor: 1.2, tag: 'dewar', plan: 'ჭურჭელი თხევადი აზოტით და საზომი ხელსაწყო მაგიდაზე დადგით, ნიმუშის ღერო ჭურჭლის თავზე ჩაკიდეთ და კაბელით ხელსაწყოს მიუერთეთ.',
    terms: { probe: { part: 'probe', name: 'ღეროს ბუდე', at: [-8, 24.1, 0], out: [0, 1, 0], rise: (s) => -2.6 + (((s.T ?? 295) - 77) / 218) * 6.6 }, meter: { part: 'meter', name: 'საზომი ხელსაწყოს ბუდე', at: [4.4, 10.5, -1.6], out: [0, 1, 0] } },
    links: [{ a: 'probe', b: 'meter', color: 'grey', via: [[-6, 25, -0.4], [-1.6, 20, -1], [1.6, 13.6, -1.5], [3, 12.6, -1.6]] }],
  },
  bath: {
    raw: true, both: true, tag: 'tank', source: ['psu+', 'psu-'], plan: 'ჭურჭელი და კვების ბლოკი მაგიდაზე დადგით, ფირფიტები ჭურჭელში ჩაკიდეთ, ხსნარი ჩაასხით და სადენები შეაერთეთ.',
    terms: {
      'psu+': { part: 'psu', name: 'კვების ბლოკის პლიუსი', at: [10.2, 1.75, 0.95], out: [0, 0, 1] }, 'psu-': { part: 'psu', name: 'კვების ბლოკის მინუსი', at: [6.8, 1.75, 0.95], out: [0, 0, 1] },
      left: { part: 'left', name: 'მარცხენა ფირფიტის კლემა', at: [-11.8, 10.1, 0], out: [0, 1, 0] }, right: { part: 'right', name: 'მარჯვენა ფირფიტის კლემა', at: [-3.4, 10.1, 0], out: [0, 1, 0] },
    },
    links: [
      { a: 'psu+', b: 'left', color: 'red', via: [[10.3, 0.7, 4], [3, 0.24, 6.6], [-9, 0.24, 6.6], [-15.2, 0.5, 5.6], [-15.8, 5, 3.2], [-14.6, 11.2, 1]] },
      { a: 'psu-', b: 'right', color: 'black', via: [[6.6, 0.8, 3.4], [2.6, 0.5, 4.4], [1.3, 4.4, 2.8], [-0.6, 11, 1]] },
    ],
  },
};

const partsOf = (def: LabDef) => labParts[def] ?? {};
const value = (q: Pick<LabItem, 'def' | 'p'>, key: string) => q.p?.[key] ?? rigs[q.def as RigDef]?.params.find((x) => x.key === key)?.def ?? 0;
/** მზა დანადგარი: ყოველი ნაწილი თავის ადგილასაა. */
export const fullKit = (q: Pick<LabItem, 'def' | 'p'>, def = q.def): Kit => ({ at: Object.fromEntries(Object.entries(partsOf(def)).map(([k, p]) => [k, p.slot && value(q, p.slot.param) !== p.slot.value ? ([...p.rest!] as [number, number]) : p.seat ? 1 : ([...p.home!] as [number, number])])), wires: (kits[def]?.links ?? []).map((l): [string, string] => [l.a, l.b]) });
export const kitOf = (q: Pick<LabItem, 'def' | 'kit' | 'p'>): Kit => q.kit ?? fullKit(q);
/** პარამეტრი ბარათიდან შეიცვალა: ბუდეშიც შესაბამისი ნაწილი ჯდება. */
export function tidy(q: LabItem): LabItem { if (!q.kit) return q; const all = partsOf(q.def); let at = q.kit.at; for (const [k, p] of Object.entries(all)) if (p.slot) { const want = value(q, p.slot.param) === p.slot.value; if (want && at[k] !== 1 && Object.entries(all).some(([o, x]) => x.slot?.param === p.slot!.param && at[o] === 1)) at = { ...at, [k]: 1 }; else if (!want && at[k] === 1) at = { ...at, [k]: [...p.rest!] as [number, number] }; } return at === q.kit.at ? q : { ...q, kit: { ...q.kit, at } }; }
/** ნაწილი ბუდეში ჯდება; თუ იქ სხვა იდგა, ის მაგიდაზე გადადის. */
export function seatIn(q: LabItem, id: string): LabItem { const k = kitOf(q), p = partsOf(q.def)[id], at: Kit['at'] = { ...k.at, [id]: 1 }; if (!p.slot) return { ...q, kit: { ...k, at } }; for (const [o, x] of Object.entries(partsOf(q.def))) if (o !== id && x.slot?.param === p.slot.param && at[o] === 1) at[o] = [...x.rest!] as [number, number]; return { ...q, p: { ...q.p, [p.slot.param]: p.slot.value }, kit: { ...k, at } }; }
/** რამდენად არის ნაწილი თავისი ადგილიდან გადაწეული; undefined ნიშნავს, რომ მაგიდაზე არ დგას. */
export function shift(def: LabDef, kit: Kit, id: string): [number, number] | undefined {
  const p = partsOf(def)[id], at = kit.at[id]; if (!p) return undefined; if (p.ghost && p.seat && !p.fluid) return shift(def, kit, p.seat); if (at === undefined) return undefined;
  if (at === 1) return p.seat ? shift(def, kit, p.seat) : [0, 0]; return [at[0] - p.home![0], at[1] - p.home![1]];
}
/** ნაწილი თავის ბუდეშია: ჭურჭელში ჩაკიდებული ფირფიტა, ვაზნაში ჩახრახნილი ნათურა. */
export const seated = (def: LabDef, kit: Kit, id: string) => kit.at[id] === 1 && !!shift(def, kit, id);
/** ნაწილები, რომლებიც თაროზე დევს. */
export const onShelf = (q: Pick<LabItem, 'def' | 'kit'>) => (q.kit ? Object.keys(partsOf(q.def)).filter((k) => !partsOf(q.def)[k].ghost && q.kit!.at[k] === undefined) : []);

/** კვანძები: სადენით შეერთებული კლემები ერთ ჯგუფშია. */
function nodes(wires: [string, string][], flip?: [string, string]) {
  const up = new Map<string, string>(), root = (x: string): string => { const y = up.get(x); return !y || y === x ? x : root(y); }, name = (x: string) => (flip && x === flip[0] ? flip[1] : flip && x === flip[1] ? flip[0] : x);
  for (const [a, b] of wires) { const x = root(name(a)), y = root(name(b)); if (x !== y) up.set(x, y); } return root;
}
const pair = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
const same = (def: LabDef, wires: [string, string][], flip?: [string, string]) => { const d = kits[def]!; if (d.exact) { const f = (x: string) => (flip && x === flip[0] ? flip[1] : flip && x === flip[1] ? flip[0] : x), l = wires.map(([x, y]) => pair(f(x), f(y))).sort().join(), m = d.links.map((o) => pair(o.a, o.b)).sort().join(); return l === m; } const a = nodes(wires, flip), b = nodes(d.links.map((l) => [l.a, l.b])), t = Object.keys(d.terms); return t.every((x, i) => t.slice(i + 1).every((y) => (a(x) === a(y)) === (b(x) === b(y)))); };
export interface Setup { /** 1: სწორად არის აწყობილი, −1: პოლარობა შებრუნებულია, 0: წრედი არ არის. */ sign: 1 | -1 | 0; missing: string[]; loose: string[]; dry: boolean; short: boolean; /** სადენი, რომელიც ჯერ აკლია. */ next?: Link; extra: boolean }
export function setupOf(q: Pick<LabItem, 'def' | 'kit'>): Setup {
  const d = kits[q.def]; if (!d || !q.kit) return { sign: 1, missing: [], loose: [], dry: false, short: false, extra: false };
  const kit = q.kit, all = partsOf(q.def), stand = (k: string) => { const p = all[k].slot!.param, l = Object.keys(all).filter((o) => all[o].slot?.param === p); return !l.some((o) => kit.at[o] === 1) && k === (l.find((o) => kit.at[o] !== undefined) ?? l[0]); }, need = Object.keys(all).filter((k) => !all[k].spare && !all[k].ghost && (!all[k].slot || stand(k))), missing = need.filter((k) => kit.at[k] === undefined), loose = need.filter((k) => all[k].seat && kit.at[k] !== undefined && !seated(q.def, kit, k)), dry = Object.keys(all).some((k) => all[k].fluid && kit.at[k] === undefined);
  const n = nodes(kit.wires), short = !d.exact && !!d.source && n(d.source[0]) === n(d.source[1]), ready = !missing.length && !loose.length && !dry, right = same(q.def, kit.wires), back = !right && !!d.source && same(q.def, kit.wires, d.source);
  const next = d.links.find((l) => (d.exact ? !kit.wires.some(([x, y]) => pair(x, y) === pair(l.a, l.b)) : n(l.a) !== n(l.b))); return { sign: !ready ? 0 : right ? 1 : back ? -1 : 0, missing, loose, dry, short, next, extra: ready && !right && !back && !next };
}
/** დანადგარი მუშაობს თუ არა. */
export const working = (q: Pick<LabItem, 'def' | 'kit'>) => { const s = setupOf(q); return s.sign === 1 || (s.sign === -1 && !!kits[q.def]?.both); };
const lower = (t: string) => `„${t}“`;
/** შემდეგი ნაბიჯი აწყობისას. */
export function hintOf(q: Pick<LabItem, 'def' | 'kit'>): string {
  const s = setupOf(q), all = partsOf(q.def), d = kits[q.def]!; if (s.short) return 'კვების ბლოკის პლიუსი და მინუსი პირდაპირ არის შეერთებული. ეს მოკლე შერთვაა: დენი ხელსაწყოს გვერდს უვლის. ზედმეტი სადენი გამოაძრეთ.';
  const roots = s.missing.filter((k) => !all[k].seat), rest = s.missing.filter((k) => all[k].seat);
  if (roots.length) return `მარცხენა პანელიდან მაგიდაზე გადმოიტანეთ: ${lower(all[roots[0]].name)}.`;
  const k = s.loose[0] ?? rest[0]; if (k) return `${lower(all[k].name)} ხელით აიღეთ და თავის ადგილას ჩადგით: ${lower(all[all[k].seat!].name)}.`;
  if (s.dry) return 'ბოთლი ხელით აიღეთ და ჭურჭელზე მიიტანეთ, რომ ხსნარი ჩაისხას.';
  if (s.next) return `კლემები სადენით შეაერთეთ: ${lower(d.terms[s.next.a].name)} და ${lower(d.terms[s.next.b].name)}. ჯერ ერთ კლემას დააჭირეთ, შემდეგ კი მეორეს.`;
  if (s.sign === -1) return 'წყაროს პლიუსი და მინუსი შენაცვლებულია. სადენები გაცვალეთ.'; return 'სადენებიდან ერთ-ერთი ზედმეტია. დააჭირეთ და გამოაძრეთ.';
}

/* ---------- ცვლილებები ---------- */
const drop = (def: LabDef, kit: Kit, id: string): Kit => { const all = partsOf(def), gone = new Set([id, ...Object.keys(all).filter((k) => all[k].seat === id && kit.at[k] === 1)]), t = kits[def]!.terms; return { at: Object.fromEntries(Object.entries(kit.at).filter(([k]) => !gone.has(k))), wires: kit.wires.filter((w) => w.every((e) => !gone.has(t[e].part))) }; };
/** ნაწილი თაროზე ბრუნდება; მასზე ჩადგმული ნაწილები და სადენებიც მიჰყვება. */
export const shelve = (q: LabItem, id: string): LabItem => ({ ...q, kit: drop(q.def, kitOf(q), id) });
export const wireKey = (w: [string, string]) => `w:${w[0]}|${w[1]}`;
export const unplug = (q: LabItem, w: [string, string]): LabItem => { const k = kitOf(q); return { ...q, kit: { ...k, wires: k.wires.filter((o) => wireKey(o) !== wireKey(w)) } }; };
export function plug(q: LabItem, a: string, b: string): LabItem { const k = kitOf(q); return a === b || k.wires.some(([x, y]) => (x === a && y === b) || (x === b && y === a)) ? q : { ...q, kit: { ...k, wires: [...k.wires, [a, b]] } }; }
/** სითხის ჩასხმა: ბოთლი თავის ადგილას რჩება, ჭურჭელში კი ახალი ხსნარია. */
export function pour(q: LabItem, id: string): LabItem { const b = partsOf(q.def)[id]?.pour; if (!b) return q; const fluid = Object.keys(partsOf(q.def)).find((k) => partsOf(q.def)[k].fluid), k = kitOf(q); if (k.at[b.into] === undefined) return q; return { ...q, p: { ...q.p, [b.param]: b.value }, ...(q.kit && fluid ? { kit: { ...k, at: { ...k.at, [fluid]: 1 as const } } } : {}) }; }
/** სადენის ფერი: პლიუსი წითელია, მინუსი შავი. */
export const colorOf = (def: LabDef, [a, b]: [string, string]): Color => { const d = kits[def]!, l = d.links.find((o) => (o.a === a && o.b === b) || (o.a === b && o.b === a)); if (l) return l.color; const s = d.source; return s && (a === s[0] || b === s[0]) ? 'red' : s && (a === s[1] || b === s[1]) ? 'black' : 'blue'; };

/** ნაწილის ადგილი მაგიდაზე ისე, რომ სხვა ნაწილს არ დაეჯახოს. x, z დანადგარის ცენტრიდან ითვლება. */
export function fitPart(def: LabDef, kit: Kit, id: string, x: number, z: number, lim: [number, number, number, number]): [number, number] | undefined {
  const all = partsOf(def), me = all[id].half!, cx = Math.max(lim[0] + me[0], Math.min(lim[1] - me[0], x)), cz = Math.max(lim[2] + me[1], Math.min(lim[3] - me[1], z)), others = Object.keys(all).filter((k) => k !== id && !all[k].ghost && !all[k].high && Array.isArray(kit.at[k]));
  if (all[id].high) return [cx, cz]; const free = (u: number, v: number) => u >= lim[0] + me[0] - 1e-6 && u <= lim[1] - me[0] + 1e-6 && v >= lim[2] + me[1] - 1e-6 && v <= lim[3] - me[1] + 1e-6 && others.every((k) => { const [a, b] = kit.at[k] as [number, number], h = all[k].half!; return Math.abs(u - a) >= me[0] + h[0] + 0.3 - 1e-6 || Math.abs(v - b) >= me[1] + h[1] + 0.3 - 1e-6; });
  if (free(cx, cz)) return [cx, cz]; let best: [number, number] | undefined, far = Infinity;
  for (const k of others) { const [a, b] = kit.at[k] as [number, number], h = all[k].half!; for (const [u, v] of [[a - h[0] - me[0] - 0.3, cz], [a + h[0] + me[0] + 0.3, cz], [cx, b - h[1] - me[1] - 0.3], [cx, b + h[1] + me[1] + 0.3]] as [number, number][]) { const d = Math.hypot(u - cx, v - cz); if (d < far && free(u, v)) { far = d; best = [u, v]; } } }
  if (best) return best; for (let r = 2; r < 80; r += 2) for (let i = 0; i < 16; i++) { const u = cx + r * Math.cos((i * Math.PI) / 8), v = cz + r * Math.sin((i * Math.PI) / 8); if (free(u, v)) return [u, v]; } return undefined;
}
export type { RigDef };
