import { ready } from '../projects/names';
import { circuits } from '../content/circuits';
import { every, placeOf, type Place } from '../content/divisions';
import { terms } from '../content/terms';
import { titles } from '../content/titles';
import { BASIC, knowledge } from '../bot/knowledge';
import { apart, fold, georgian, stem, words } from '../bot/words';
import { experiments } from '../lab/experiments';
import { labItems } from '../lab/items';
import { defaults, offered } from '../model/library';

/*
 * საერთო ძებნა: სტატია, მზა წრედი, კომპონენტი, ცდა და ლაბორატორიის ხელსაწყო.
 * სია საიტის მონაცემებიდან თავად დგება, ამიტომ ახალი სტატია ან კომპონენტი აქ ავტომატურად ხვდება.
 */
export type Kind = 'project' | 'article' | 'circuit' | 'part' | 'lab' | 'tool';
export interface Hit { kind: Kind; id: string; title: string; /** სად მდებარეობს ან რას ეხება. */ note: string }
interface Item extends Hit { /** ველები წონის მიხედვით: სახელი, ცნებები, მოკლე აღწერა. */ fields: [weight: number, words: string[]][]; /** ტექსტის ფუძეები, რომლებიც სტატიაში გვხვდება. */ body?: Map<string, number> }

const cut = (s: string) => s.toLowerCase().match(/[ა-ჰ]+|[a-z0-9]+/g) ?? [];
const latin = (w: string) => /^[a-z]/.test(w);
/** რამდენად ემთხვევა აკრეფილი სიტყვა სიის სიტყვას, 0-დან 1-მდე. დაუმთავრებელი სიტყვაც ითვლება. */
function meets(q: string, w: string): number {
  if (w === q) return 1;
  if (w.startsWith(q)) return 0.9;
  if (/\d/.test(q)) return w.includes(q) ? 0.85 : 0;
  if (latin(q)) { if (latin(w)) return 0; const g = fold(georgian(q)), f = fold(w); return f === g ? 0.95 : near(g, f) * 0.95; }
  return latin(w) ? 0 : near(q, w);
}
function near(q: string, w: string): number {
  if (w.startsWith(q)) return 0.9;
  const a = stem(q), b = stem(w); if (a === b) return 0.88;
  if ((a.length >= 5 || q.length - a.length <= 1) && a.length >= 4 && b.startsWith(a)) return 0.75;
  if (a.length >= 5 && w.includes(a)) return 0.5;
  // მცირე შეცდომა: დაუმთავრებელ სიტყვას სიტყვის დასაწყისს ვადარებთ
  return a.length >= 5 && (apart(a, b, 1) <= 1 || apart(q, w.slice(0, q.length), 1) <= 1) ? 0.45 : 0;
}
/** აკრეფილი სიტყვა და მისი სინონიმი („led“ და „შუქდიოდი“). მოკლე დამხმარე სიტყვები გამოტოვებულია. */
const ask = (q: string): string[][] => { const list = cut(q).map((w) => [w, ...words(w).filter((x) => x !== stem(w) && x !== w)]), real = list.filter(([w]) => latin(w) || /\d/.test(w) || w.length < 2 || words(w).length > 0); return real.length ? real : list; };
const best = (forms: string[], list: string[]) => { let m = 0; for (const f of forms) for (const w of list) { const k = meets(f, w); if (k > m) m = k; } return m; };
/** ემთხვევა თუ არა ტექსტს ყველა აკრეფილი სიტყვა; ამით კომპონენტების პანელი იფილტრება. */
export const meetsAll = (q: string, text: string) => { const list = cut(text); return ask(q).every((f) => best(f, list) > 0); };

const where = (p?: Place) => (p ? (p.track.name === p.chapter.title ? p.division.name : p.track.name) + ` · ${p.chapter.title}` : '');
/** სტატია, რომელსაც მზა წრედი ეკუთვნის. სხვა შემთხვევაში წრედის სახელი სტატიის id-ს ემთხვევა. */
export const owners: Record<string, string> = { irrigation: 'oled', tower: 'sonar', arm: 'servo', runner: 'registers', potseries: 'series', emf: 'sources', twolamps: 'coil', opendrain: 'buffers', display: 'decoders', voting: 'multiplexer', adder2: 'adders', mod6: 'synccount', mono: 'timer555', crossing: 'digout', portcount: 'avr', buttonscan: 'buttonin', pwmrc: 'pwmout', running: 'array', stepled: 'func', lightalarm: 'lightsense', lampdrive: 'drive', relaydrive: 'drive', shiftleds: 'shiftout', tacho: 'timerint', lowvolt: 'adcnoise', sleepy: 'sleep', batmon: 'selfpower', spiloop: 'spi' };
export const ownerOf = (circuit: string) => owners[circuit] ?? circuit;

/** კომპონენტის საძიებო ტექსტი: სახელი, მარკა და ჯგუფი. */
export const partText = (d: (typeof offered)[number]) => `${d.name} ${d.valueText(defaults(d))} ${d.group}`;
export const toolText = (d: (typeof labItems)[keyof typeof labItems]) => `${d.name} ${d.group}`;

let made: Item[] | undefined;
function items(): Item[] {
  if (made) return made;
  const body = new Map<string, Map<string, number>>(), heads = new Map<string, Set<string>>();
  for (const { p, count } of knowledge().docs) { if (p.kind === 'tool' || p.kind === 'lab') continue; const m = body.get(p.page) ?? new Map<string, number>(); body.set(p.page, m); for (const [w, n] of count) m.set(w, (m.get(w) ?? 0) + n); if (p.kind === 'body' || p.kind === 'deep') heads.set(p.page, (heads.get(p.page) ?? new Set()).add(p.head)); }
  const notions = (id: string) => [...terms.filter((t) => t[2] === id).map((t) => t[0]), ...BASIC.filter((t) => t[1] === id).map((t) => t[0])].join(' ');
  return (made = [
    ...ready.map((e): Item => ({ kind: 'project', id: e.id, title: e.title, note: e.about, fields: [[3.2, cut(e.title)], [1.4, cut(`${e.about} პროექტი`)]] })),
    ...every.map((e): Item => ({ kind: 'article', id: e.id, title: titles[e.id] ?? e.title, note: where(placeOf(e.id)), fields: [[3.2, cut(e.title)], [3, cut(titles[e.id] ?? '')], [2.6, cut(notions(e.id))], [1.4, cut(`${e.summary} ${[...(heads.get(e.id) ?? [])].join(' ')}`)]], body: body.get(e.id) })),
    ...Object.entries(circuits).map(([id, c]): Item => ({ kind: 'circuit', id, title: c.title, note: titles[ownerOf(id)] ?? '', fields: [[2.7, cut(c.title)], [1.2, cut(titles[ownerOf(id)] ?? '')]] })),
    ...offered.map((d): Item => ({ kind: 'part', id: d.id, title: d.name, note: d.group, fields: [[2.8, cut(`${d.name} ${d.valueText(defaults(d))}`)], [1, cut(d.group)]] })),
    ...experiments.map((e): Item => ({ kind: 'lab', id: e.id, title: e.title, note: e.summary, fields: [[2.8, cut(e.title)], [1.3, cut(`${e.summary} ${titles[e.article] ?? ''}`)]] })),
    ...Object.values(labItems).map((d): Item => ({ kind: 'tool', id: d.id, title: d.name, note: d.group, fields: [[2.6, cut(d.name)], [1, cut(d.group)]] })),
  ]);
}

/** შედეგები სახეობების მიხედვით, უკეთესი ჯერ. თუ ყველა სიტყვა ვერსად მოიძებნა, უმეტესობის დამთხვევაც საკმარისია. */
export function find(q: string, kinds: readonly Kind[]): Map<Kind, Hit[]> {
  const asked = cut(q).join('').length < 2 ? [] : ask(q), out = new Map<Kind, Hit[]>(); if (!asked.length) return out;
  const stems = asked.map((f) => f.flatMap((w) => (latin(w) ? [stem(georgian(w)), w] : [stem(w)])));
  const scored = items().filter((x) => kinds.includes(x.kind)).flatMap((x) => {
    let score = 0, met = 0;
    asked.forEach((forms, i) => { let k = 0; for (const [weight, list] of x.fields) k = Math.max(k, weight * best(forms, list)); if (!k && x.body) { const n = Math.max(0, ...stems[i].map((s) => (s.length > 2 ? x.body!.get(s) ?? 0 : 0))); if (n) k = Math.min(0.9, 0.25 + n * 0.05); } if (k) { met++; score += k; } });
    return met ? [{ x, met, score }] : [];
  });
  const need = Math.max(0, ...scored.map((s) => s.met)); if (need * 2 < asked.length) return out;
  // ტექსტში გაკვრით ნახსენები სიტყვა მხოლოდ მაშინ გამოდგება, როცა უკეთესი შედეგი ცოტაა
  const full = scored.filter((s) => s.met === need).sort((a, b) => b.score - a.score), strong = full.filter((s) => s.score / need >= 1);
  for (const { x } of strong.length >= 3 ? strong : full) out.set(x.kind, [...(out.get(x.kind) ?? []), { kind: x.kind, id: x.id, title: x.title, note: x.note }]);
  return out;
}
