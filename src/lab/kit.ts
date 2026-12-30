import { rigs, type RigDef } from './rigs';
import { kits, type Color, type KitDef, type Link } from './kits';
import { labParts, type LabPart } from './parts';
import type { Kit, LabDef, LabItem } from './types';

/*
 * დანადგარი ცალკეული ხელსაწყოებისგან შედგება. kit აღწერს, რა დგას მაგიდაზე, სად დგას და რომელი კლემები აკავშირებს სადენებს.
 * თუ kit არ არის, ყველაფერი თავის ადგილასაა და დანადგარი მზად არის.
 */
export { kits, type Color, type Link };
const partsOf = (def: LabDef) => labParts[def] ?? {};
type Q = Pick<LabItem, 'def' | 'p'>;
/** იმ ხელსაწყოების საწყისი პარამეტრები, რომლებიც rigs.ts-ში არ არის; items.ts ავსებს. */
const base: Partial<Record<LabDef, Record<string, number>>> = {};
export const teach = (def: LabDef, p: Record<string, number>) => { base[def] = p; };
const value = (q: Q, key: string) => q.p?.[key] ?? rigs[q.def as RigDef]?.params.find((x) => x.key === key)?.def ?? base[q.def]?.[key] ?? 0, valuesOf = (q: Q) => (key: string) => value(q, key);
/** სადენები, რომლებიც ამ პარამეტრებზეა საჭირო. */
export const linksOf = (q: Q): Link[] => (kits[q.def]?.links ?? []).filter((l) => !l.when || l.when(valuesOf(q)));
/** ნაწილი თავის ადგილას დგას თუ გვერდზე ელოდება. */
const used = (q: Q, p: LabPart) => (p.slot ? value(q, p.slot.param) === p.slot.value : !p.when || p.when(valuesOf(q)));
/** მზა დანადგარი: ყოველი ნაწილი თავის ადგილასაა. */
export const fullKit = (q: Q): Kit => ({ at: Object.fromEntries(Object.entries(partsOf(q.def)).map(([k, p]) => [k, !used(q, p) && p.rest ? ([...p.rest] as [number, number]) : p.seat ? 1 : ([...p.home!] as [number, number])])), wires: linksOf(q).map((l): [string, string] => [l.a, l.b]) });
export const kitOf = (q: Pick<LabItem, 'def' | 'kit' | 'p'>): Kit => q.kit ?? fullKit(q);
/** პარამეტრი ბარათიდან შეიცვალა: ბუდეში შესაბამისი ნაწილი ჯდება და სადენებიც ახალ შეერთებას მიჰყვება. was: მდგომარეობა ცვლილებამდე. */
export function tidy(q: LabItem, was?: LabItem): LabItem {
  if (!q.kit) return q; const all = partsOf(q.def); let at = q.kit.at, wires = q.kit.wires;
  for (const [k, p] of Object.entries(all)) if (p.slot) { const want = used(q, p); if (want && at[k] !== 1 && (p.slot.none !== undefined || Object.entries(all).some(([o, x]) => x.slot?.param === p.slot!.param && at[o] === 1))) at = { ...at, [k]: 1 }; else if (!want && at[k] === 1) at = { ...at, [k]: [...p.rest!] as [number, number] }; }
  if (was && working(was) && linksOf(was).map((l) => l.a + l.b).join() !== linksOf(q).map((l) => l.a + l.b).join()) { wires = linksOf(q).map((l): [string, string] => [l.a, l.b]); for (const [k, p] of Object.entries(all)) if (p.when && used(q, p) && !used(was, p)) at = { ...at, [k]: p.seat ? 1 : ([...p.home!] as [number, number]) }; else if (p.when && p.rest && !used(q, p) && used(was, p)) at = { ...at, [k]: [...p.rest] as [number, number] }; }
  return at === q.kit.at && wires === q.kit.wires ? q : { ...q, kit: { at, wires } };
}
/** ხელით აწყობისას პარამეტრს თვითონ დანადგარი განსაზღვრავს: ცარიელი ბუდე ან სხვაგვარი შეერთება. */
export function sync(q: LabItem): LabItem {
  if (!q.kit) return q; let p = q.p; for (const x of Object.values(partsOf(q.def))) if (x.slot?.none !== undefined) { const on = Object.entries(partsOf(q.def)).find(([k, o]) => o.slot?.param === x.slot!.param && q.kit!.at[k] === 1), v = on ? on[1].slot!.value : x.slot.none; if (value(q, x.slot.param) !== v) p = { ...p, [x.slot.param]: v }; }
  let next = p === q.p ? q : { ...q, p }; const d = kits[q.def]; if (working(next)) return next; const said = d?.judge?.(nodes(q.kit.wires)); if (said) { const o = { ...next, p: { ...next.p, ...said.p } }; if (working(o)) return o; } for (const c of d?.auto?.(valuesOf(next)) ?? []) { const o = { ...next, p: { ...next.p, ...c } }; if (working(o)) return o; } return next;
}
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
export const onShelf = (q: Pick<LabItem, 'def' | 'kit' | 'p'>) => (q.kit ? Object.keys(partsOf(q.def)).filter((k) => !partsOf(q.def)[k].ghost && q.kit!.at[k] === undefined) : []);

/** კვანძები: სადენით შეერთებული კლემები ერთ ჯგუფშია. flips: წყვილები, რომელთა ადგილებიც გაცვლილია. */
function nodes(wires: [string, string][], flips: [string, string][] = []) {
  const up = new Map<string, string>(), root = (x: string): string => { const y = up.get(x); return !y || y === x ? x : root(y); }, name = (x: string) => flips.reduce((o, [a, b]) => (o === a ? b : o === b ? a : o), x);
  for (const [a, b] of wires) { const x = root(name(a)), y = root(name(b)); if (x !== y) up.set(x, y); } return root;
}
const pair = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`), subsets = <T,>(l: T[]): T[][] => l.reduce<T[][]>((a, x) => [...a, ...a.map((s) => [...s, x])], [[]]);
const same = (d: KitDef, links: Link[], wires: [string, string][], flips: [string, string][]) => {
  if (d.exact) { const f = (x: string) => flips.reduce((o, [a, b]) => (o === a ? b : o === b ? a : o), x), l = wires.map(([x, y]) => pair(f(x), f(y))).sort().join(), m = links.map((o) => pair(o.a, o.b)).sort().join(); return l === m; }
  const pass = d.series ?? [], a = nodes([...wires, ...pass], flips), b = nodes([...links.map((l): [string, string] => [l.a, l.b]), ...pass]), inner = new Set(pass.flat()), t = Object.keys(d.terms).filter((x) => !inner.has(x)); if (!t.every((x, i) => t.slice(i + 1).every((y) => (a(x) === a(y)) === (b(x) === b(y))))) return false;
  // მიმდევრობით ჩართული ელემენტი გვერდავლილი არ უნდა იყოს და მის გარეშე წრედი უნდა წყდებოდეს
  return pass.every((o, i) => { const n = nodes([...wires, ...pass.filter((_, k) => k !== i)], flips); return n(o[0]) !== n(o[1]) && t.some((x, k) => t.slice(k + 1).some((y) => (n(x) === n(y)) !== (b(x) === b(y)))); });
};
const roots = new WeakMap<Kit, (x: string) => string>();
/** ეს ორი კლემა სადენით არის დაკავშირებული. */
export const joined = (q: Pick<LabItem, 'def' | 'kit' | 'p'>, a: string, b: string) => { if (!q.kit) return linksOf(q).some((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a)); let n = roots.get(q.kit); if (!n) roots.set(q.kit, (n = nodes(q.kit.wires))); return n(a) === n(b); };
export interface Setup { /** 1: სწორად არის აწყობილი, −1: პოლარობა შებრუნებულია, 0: წრედი არ არის. */ sign: 1 | -1 | 0; missing: string[]; loose: string[]; dry: boolean; short: boolean; /** სადენი, რომელიც ჯერ აკლია. */ next?: Link; extra: boolean; /** მკაცრი წყვილის პოლუსები შენაცვლებულია. */ turned?: boolean }
const memo = new WeakMap<Kit, Map<string, Setup>>();
export function setupOf(q: Pick<LabItem, 'def' | 'kit' | 'p'>): Setup {
  const d = kits[q.def]; if (!d || !q.kit) return { sign: 1, missing: [], loose: [], dry: false, short: false, extra: false }; const key = JSON.stringify(q.p ?? 0), seen = memo.get(q.kit) ?? new Map<string, Setup>(), old = seen.get(key); if (old) return old; memo.set(q.kit, seen);
  const kit = q.kit, all = partsOf(q.def), stand = (k: string) => { const p = all[k].slot!.param, l = Object.keys(all).filter((o) => all[o].slot?.param === p); return !l.some((o) => kit.at[o] === 1) && k === (l.find((o) => kit.at[o] !== undefined) ?? l[0]); }, need = Object.keys(all).filter((k) => !all[k].spare && !all[k].ghost && (!all[k].when || all[k].when!(valuesOf(q))) && (!all[k].slot || (all[k].slot!.none === undefined && stand(k)))), missing = need.filter((k) => kit.at[k] === undefined), loose = need.filter((k) => all[k].seat && kit.at[k] !== undefined && !seated(q.def, kit, k)), dry = Object.keys(all).some((k) => all[k].fluid && kit.at[k] === undefined);
  const links = linksOf(q), n = nodes(kit.wires), short = !d.exact && !!d.source && n(d.source[0]) === n(d.source[1]), ready = !missing.length && !loose.length && !dry, polar = [...(d.source ? [d.source] : []), ...(d.polar ?? [])], free = subsets(d.free ?? []); let sign: 1 | -1 | 0 = 0;
  if (ready && d.judge) { const said = d.judge(n); if (said && Object.entries(said.p).every(([k, v]) => value(q, k) === v)) sign = said.sign; }
  else if (ready) for (const s of subsets(polar)) { if (sign === 1) break; if (free.some((f) => same(d, links, kit.wires, [...s, ...f]))) sign = s.length % 2 ? -1 : 1; }
  const next = links.find((l) => (d.exact ? !kit.wires.some(([x, y]) => pair(x, y) === pair(l.a, l.b)) : n(l.a) !== n(l.b))), out: Setup = { sign, missing, loose, dry, short, next, extra: ready && !sign && !next, turned: ready && !sign && !!d.strict && subsets(polar).some((s) => free.some((f) => same(d, links, kit.wires, [...s, ...f, d.strict!]))) }; seen.set(key, out); return out;
}
/** დანადგარი მუშაობს თუ არა. */
export const working = (q: Pick<LabItem, 'def' | 'kit' | 'p'>) => { const s = setupOf(q); return s.sign === 1 || (s.sign === -1 && !!kits[q.def]?.both); };
const lower = (t: string) => `„${t}“`;
/** შემდეგი ნაბიჯი აწყობისას. */
export function hintOf(q: Pick<LabItem, 'def' | 'kit' | 'p'>): string {
  const s = setupOf(q), all = partsOf(q.def), d = kits[q.def]!; if (s.short) return `${lower(d.terms[d.source![0]].name)} და ${lower(d.terms[d.source![1]].name)} პირდაპირ არის შეერთებული. ეს მოკლე შერთვაა: დენი სხვა ხელსაწყოებს გვერდს უვლის. ზედმეტი სადენი გამოაძრეთ.`;
  const roots = s.missing.filter((k) => !all[k].seat), rest = s.missing.filter((k) => all[k].seat);
  if (roots.length) return `მარცხენა პანელიდან მაგიდაზე გადმოიტანეთ: ${lower(all[roots[0]].name)}.`;
  const k = s.loose[0] ?? rest[0]; if (k) return `${lower(all[k].name)} ხელით აიღეთ და თავის ადგილას ჩადგით: ${lower(all[all[k].seat!].name)}.`;
  if (s.dry) return 'ბოთლი ხელით აიღეთ და ჭურჭელზე მიიტანეთ, რომ ხსნარი ჩაისხას.';
  if (s.turned) return `${lower(d.terms[d.strict![0]].name)} და ${lower(d.terms[d.strict![1]].name)} შენაცვლებულია. ამ ორი სადენის ბოლოები გაცვალეთ.`;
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
