import { readPages, tooEarly } from '../content/order';
import { compose, parts, plain, same, type Edit, type Index, type Place, type Token, type Unit } from './units';

/** ერთი შესწორება. ერთნაირი ტექსტი კოდში რამდენჯერმე შეიძლება ეწეროს, ამიტომ მისამართი რამდენიმეა. */
export interface Change { id: string; edits: Edit[]; from: Token[]; to: Token[]; tex?: boolean; where: string }
export interface Saved { drafts: Change[]; past: Change[] }
const KEY = 'gonieri.edit', TOKEN = 'gonieri.edit.key';
export const load = (): Saved => { try { const s = JSON.parse(localStorage[KEY] ?? '') as Saved; return { drafts: s.drafts ?? [], past: s.past ?? [] }; } catch { return { drafts: [], past: [] }; } };
/** true, თუ ბრაუზერმა შეინახა. */
export const store = (s: Saved) => { try { localStorage[KEY] = JSON.stringify(s); return true; } catch { return false; } };
export const getKey = (): string => { try { return localStorage[TOKEN] ?? ''; } catch { return ''; } };
export const setKey = (k: string) => { try { if (k) localStorage[TOKEN] = k; else localStorage.removeItem(TOKEN); } catch { /* გასაღები მხოლოდ ამ გახსნაზე იმუშავებს */ } };

const FILE = 'texts.js';
let loading: Promise<Index> | undefined;
/** ტექსტების სია ცალკე ფაილია და მხოლოდ რედაქტირებისას იტვირთება. */
export const loadIndex = () => (loading ??= new Promise((done, fail) => {
  const s = document.createElement('script'); s.src = `${FILE}?${__TEXTS__}`;
  s.onload = () => done((window as unknown as { gonieriTexts: Index }).gonieriTexts);
  s.onerror = () => { loading = undefined; s.remove(); fail(new Error('ტექსტების სია ვერ ჩაიტვირთა. რედაქტირება გამოქვეყნებულ საიტზე მუშაობს. ინტერნეტთან კავშირი შეამოწმეთ და თავიდან სცადეთ.')); };
  document.head.append(s);
}));

const keyOf = (p: { f: string; s: number }) => `${p.f}:${p.s}`;
export const placesOf = (units: Unit[], index: Index): { places: Place[]; linked: boolean } => {
  const only = units[0]?.t.length === 1 && units[0].kind !== 'jsx' && !units[0].tex ? units[0].t[0] : undefined, l = typeof only === 'string' && Object.hasOwn(index.linked, only) ? index.linked[only] : undefined;
  return l ? { places: l, linked: true } : { places: units, linked: false };
};
export const has = (s: Saved, u: Unit) => s.drafts.find((c) => c.edits.some((e) => keyOf(e) === keyOf(u)));
export const published = (s: Saved, u: Unit) => s.past.find((c) => c.edits.some((e) => keyOf(e) === keyOf(u)));
export function make(s: Saved, places: Place[], from: Token[], to: Token[], where: string, tex?: boolean): Change {
  const past = s.past.flatMap((c) => c.edits);
  return { id: keyOf(places[0]), from, to, where, ...(tex && { tex }), edits: places.map(({ f, s: at0, src, pre, kind }) => { const old = past.find((p) => keyOf(p) === `${f}:${at0}`); return { f, s: at0, src, pre, kind, t: to, ...(old && { at: compose(old, past) }) }; }) };
}
/** საიტის განახლების შემდეგ ტექსტების მისამართები იცვლება: შენახულ შესწორებებს ახალ მისამართებს ვუძებნით. */
export function rebind(s: Saved, index: Index): Saved {
  const by = new Map<string, (Unit | Place)[]>(); for (const u of [...index.units, ...Object.values(index.linked).flat()]) { const k = `${u.f}\n${u.src}`; by.set(k, [...(by.get(k) ?? []), u]); }
  const look = (e: Edit, src: string) => { const l = by.get(`${e.f}\n${src}`) ?? []; return l.find((u) => u.s === e.s && u.pre === e.pre) ?? l.find((u) => u.pre === e.pre) ?? (src.length > 30 ? l[0] : undefined); };
  const move = (c: Change): Change | null => { const edits = c.edits.map((e) => { const u = look(e, e.src); return u && { ...e, s: u.s, pre: u.pre }; }); return edits.every((e) => !!e) ? { ...c, id: keyOf(edits[0]), edits } : null; };
  const past = s.past.flatMap((c) => move(c) ?? []);
  const drafts = s.drafts.map((c) => {
    const m = move(c); if (m && (past.some((p) => p.id === m.id) || !m.edits.some((e) => e.at))) return m;
    // გამოქვეყნებული ტექსტი, რომელიც გამოქვეყნების შემდეგ კიდევ შეიცვალა: დაცული ნაწილების გარეშე ის ახალ ადგილზე პირდაპირ გადადის
    const edits = c.edits.map((e) => { const u = e.at && look(e, e.at) as Unit | undefined; return u && plainOnly(c.to) ? { f: u.f, s: u.s, src: u.src, pre: u.pre, kind: u.kind, t: c.to } : undefined; });
    return edits.every((e) => !!e) ? { ...c, id: keyOf(edits[0]!), edits: edits as Edit[] } : { ...c, edits: c.edits.map((e) => ({ ...e, pre: '\0' })) };
  });
  return { drafts, past };
}
const plainOnly = (t: Token[]): boolean => t.every((x) => typeof x === 'string');

export interface Remark { id: string; text: string; stop?: boolean }
const dashes = (s: string) => (s.match(/[–—]|(?<=\s)-(?=\s)/g) ?? []).length;
const count = (t: Token[], tex?: boolean): number => t.reduce((n, x) => n + (typeof x === 'string' ? 0 : 'lock' in x ? (!tex || x.tex ? 1 : 0) : count(x.kids)), 0);
const links = (t: Token[], src: string): string[] => t.flatMap((x) => (typeof x === 'string' ? [] : 'lock' in x ? [...src.slice(...x.lock).matchAll(/<(?:Ref|Later) id="(\w+)"/g)].map((m) => m[1]) : [...(x.open ? [...src.slice(...x.open).matchAll(/<(?:Ref|Later) id="(\w+)"/g)].map((m) => m[1]) : []), ...links(x.kids, src)]));
const quote = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const pattern = (t: Token[]) => { const l = parts(t).filter((x): x is string => !!x?.trim()); return l.length ? new RegExp(l.map((x) => x.trim().split(/\s+/).map(quote).join('\\s+')).join('[\\s\\S]{0,300}?')) : undefined; };
/** შენიშვნა რჩევაა; `stop` გამოქვეყნებას აჩერებს, რადგან ასეთი ტექსტით საიტი მაინც არ განახლდება. */
export function check(list: Change[], index: Index): Remark[] {
  const out: Remark[] = [], pages = readPages(), owner = new Map<string, Set<string>>();
  for (const c of list) {
    const a = plain(c.from), b = plain(c.to), say = (text: string, stop?: boolean) => out.push({ id: c.id, text, stop });
    if (c.edits.some((e) => e.pre === '\0')) say('ეს ტექსტი საიტის ახალ ვერსიაში სხვანაირად წერია. შესწორება გააუქმეთ და თავიდან შეიტანეთ.', true);
    if (!b.trim()) say('ტექსტი ცარიელია.', true);
    if (c.tex) { if (/`|\$\{/.test(b)) say('ფორმულაში ` და ${ ნიშნები არ გამოიყენება.', true); continue; }
    if (dashes(b) > dashes(a)) say('ტექსტში ტირეა. თუ შესაძლებელია, ის მძიმით ან კავშირით შეცვალეთ.');
    if (count(c.to) < count(c.from)) say('ფორმულა ან გამოთვლილი მნიშვნელობა ტექსტიდან ამოღებულია.');
    const seen = c.edits.length > 1 ? [] : index.needles.filter(([t]) => a.includes(t) && !b.includes(t));
    if (seen.length) say(`„${seen[0][0]}“ კოდში ან ტესტში ზუსტად ამ სახითაა მოხსენიებული. თუ ტესტი ვერ გაივლის, საიტი ძველ ვერსიაზე დარჩება.`);
    const p = pattern(c.from), gone = links(c.from, c.edits[0].src), now = links(c.to, c.edits[0].src);
    if (p) for (const q of pages) if (p.test(q.text)) {
      q.text = q.text.replace(p, () => plain(c.to)); owner.set(q.id, (owner.get(q.id) ?? new Set()).add(c.id));
      for (const id of new Set(gone)) for (let n = gone.filter((x) => x === id).length - now.filter((x) => x === id).length; n > 0; n--) { const i = q.links.indexOf(id); if (i >= 0) q.links.splice(i, 1); }
    }
  }
  for (const t of tooEarly(pages)) {
    const ids = [...(owner.get(t.page) ?? [])], own = ids.filter((id) => { const c = list.find((x) => x.id === id)!; return plain(c.to).includes(t.near.trim().slice(0, 12)) || t.near.split(/\s+/).filter((w) => w.length > 3).some((w) => plain(c.to).includes(w)); });
    for (const id of own.length ? own : ids.length ? ids : list.slice(0, 1).map((c) => c.id)) out.push({ id, stop: true, text: `„${t.term}“ ჯერ ახსნილი არ არის, რადგან მისი სტატია უფრო გვიან მოდის. ეს სიტყვა შეცვალეთ ან მისი ბმული დააბრუნეთ, თორემ საიტი ვერ განახლდება.` });
  }
  return out;
}
export const changed = (c: Change) => !same(c.from, c.to);
