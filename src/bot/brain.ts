import type { ReactNode } from 'react';
import { terms as glossary } from '../content/terms';
import { titles } from '../content/titles';
import { experiments, slipOf, type View } from '../lab/experiments';
import { labItems } from '../lab/items';
import { knowledge, search, terms, type Found } from './knowledge';
import { happening, sparkle } from './situations';
import { shorten } from './text';
import { words } from './words';

/*
 * ხუთკუნჭულას პასუხები. ყველაფერი ბრაუზერში ხდება და კითხვა არსად იგზავნება.
 * Source პასუხის წყაროა. ახლა ის ადგილობრივი ძებნაა (local). ენობრივი მოდელის დასამატებლად საკმარისია
 * ახალი Source და setSource: ის იღებს კითხვას, მაგიდის მდგომარეობასა და ნაპოვნ აბზაცებს, აბრუნებს კი Answer-ს.
 */
export interface Table extends View { passed: number; selected?: string; /** რამდენი წამის წინ იყო ნაპერწკალი. */ spark?: number }
export interface Offer { ask: string; /** მზა პასუხი; მის გარეშე კითხვა ჩვეულებრივ იძებნება. */ reply?: () => Answer }
export interface Answer { kind: 'answer' | 'hint' | 'maybe' | 'unknown' | 'chat'; body: ReactNode; /** სად წერია ეს: სტატია და სექცია. */ link?: { page: string; head?: string }; more?: { page: string; head?: string; text: string }[]; /** ჯერ მინიშნება, პასუხი კი მხოლოდ სურვილისამებრ. */ next?: { text: string; reply: () => Answer }; /** რომელ საგანს ეხება. */ at?: string }
export interface Question { text: string; table: Table; found: Found[] }
export interface Source { name: string; answer: (q: Question) => Answer | Promise<Answer> }

const experimentOf = (t: Table) => experiments.find((e) => e.id === t.project.experiment), itemOf = (t: Table) => t.project.items.find((q) => q.uuid === t.selected), titleOf = (id: string) => titles[id] ?? knowledge().pages.find((p) => p.id === id)?.title ?? id;
/** ახსნა, რომელსაც მოსწავლე ამ ცდაში ჯერ თავად უნდა მიხვდეს. */
const early = (t: Table) => (p: Found['p']) => !!p.step && p.step.id === t.project.experiment && p.step.n >= t.passed;

/** დახმარება ახლანდელ ნაბიჯზე: ჯერ სად და რით, ახსნა კი მხოლოდ სურვილისამებრ. */
function stepHelp(t: Table): Answer | undefined {
  const e = experimentOf(t), s = e?.steps[t.passed]; if (!e || !s) return;
  const slip = slipOf(e, t.passed, t); if (slip) return { kind: 'hint', body: `${slip.text} დახურეთ ეს ფანჯარა და დააჭირეთ ღილაკს „${slip.button}“.` };
  const at = s.at ?? 0, item = typeof at === 'number' ? (t.project.items.find((q) => q.uuid === `${e.id}-${at}`) ?? t.project.items[0]) : undefined, info = item && labItems[item.def], knobs = info?.params?.map((p) => `„${p.name}“`) ?? [];
  const where = at === 'book' ? 'ამ ნაბიჯისთვის რვეული დაგჭირდებათ. ის მაგიდის ქვემოთ იხსნება.' : at === 'show' ? 'ამ ნაბიჯისთვის ბარათი „რა გამოჩნდეს“ დაგჭირდებათ. ის მაგიდის მარჯვენა კუთხეშია.' : `ყურადღება საგანს „${info?.name ?? ''}“ მიაქციეთ.${knobs.length ? ` მას დააჭირეთ და გაიხსნება ბარათი, სადაც ${knobs.length > 1 ? `${knobs.slice(0, -1).slice(0, 3).join(', ')} და ${knobs[knobs.length - 1]}` : knobs[0]} იცვლება.` : ' საგანი თითით ან მაუსით გადააადგილეთ, დაჭერისას კი მისი ბარათი გაიხსნება.'}`;
  return { kind: 'hint', at: item?.uuid ?? (typeof at === 'string' ? at : undefined), body: `${s.text} ${where} თუ მაგიდა აირია, ზედა ზოლში „ნაბიჯის თავიდან“ დააჭირეთ.`, next: { text: 'რა უნდა მოხდეს?', reply: () => ({ kind: 'hint', body: 'ჯერ თავად ივარაუდეთ, რას დაინახავთ. ცდა სწორედ ამისთვის არის საინტერესო. თუ მაინც გსურთ, ახსნას ახლავე გეტყვით.', next: { text: 'მაინც მითხარი', reply: () => ({ kind: 'answer', body: s.why, link: { page: e.article } }) } }) } };
}
/** მზა კითხვები, რომლებიც ახლანდელ მდგომარეობას შეესაბამება. */
export function offers(t: Table): Offer[] {
  const e = experimentOf(t), item = itemOf(t) ?? (t.project.items.length === 1 ? t.project.items[0] : undefined), list: Offer[] = [];
  if (t.spark !== undefined && t.spark < 40) list.push({ ask: sparkle.ask, reply: () => ({ kind: 'answer', body: sparkle.answer, link: { page: sparkle.page } }) });
  for (const s of happening(t)) list.push({ ask: s.ask, reply: () => ({ kind: 'answer', body: s.answer, link: { page: s.page }, at: s.item.uuid }) });
  if (e && t.passed < e.steps.length) list.push({ ask: 'როგორ შევასრულო ეს ნაბიჯი?', reply: () => stepHelp(t)! });
  if (item) { const d = labItems[item.def]; list.push({ ask: `როგორ მუშაობს „${d.name}“?`, reply: () => ({ kind: 'answer', body: `${d.about} ${d.how}`, link: { page: d.article }, at: item.uuid }) }); }
  // ტერმინები იმ ტექსტიდან, რომელსაც მოსწავლე ახლა კითხულობს
  if (e) { const seen = `${e.title} ${e.question} ${e.steps.slice(0, t.passed + 1).map((s, i) => `${s.text} ${i < t.passed ? s.why : ''}`).join(' ')}`; for (const [name] of glossary.filter(([, found]) => found.test(seen)).slice(-3).reverse()) list.push({ ask: `რა არის ${name}?` }); }
  if (!list.length) for (const ask of ['რა არის ელექტრული მუხტი?', 'რატომ იზიდავს მაგნიტი რკინას?', 'რა არის ველის წირი?']) list.push({ ask });
  return list.filter((o, i) => list.findIndex((q) => q.ask === o.ask) === i).slice(0, 4);
}

const TALK: [RegExp, string][] = [
  [/^(გამარჯობა|სალამი|ჰეი|hi|hello|gamarjoba|დილა მშვიდობისა|საღამო მშვიდობისა)[!. ]*$/, 'გამარჯობა! მკითხეთ, რაც გაინტერესებთ: რა ხდება მაგიდაზე ან რას ნიშნავს რომელიმე სიტყვა.'],
  [/ვინ ხარ|რა გქვია|შენი სახელი|vin xar/, 'მე ხუთკუნჭულა ვარ, ამ ლაბორატორიის პატარა რობოტი. ვიცი ის, რაც „გონიერის“ სტატიებშია დაწერილი. ახალი სტატია რომ ჩნდება, მეც ვჭკვიანდები.'],
  [/რა შეგიძლია|რით დამეხმარ|რა იცი/, 'შემიძლია ავხსნა, რა ხდება მაგიდაზე, გითხრათ, როგორ მუშაობს ხელსაწყო, და სტატიებში საჭირო ადგილი გიპოვოთ. ინტერნეტი არ მჭირდება და თქვენს კითხვებს არსად ვაგზავნი.'],
  [/^(დიდი )?(მადლობა|გმადლობ|madloba)/, 'არაფრის! კარგი კითხვა ჩემთვის საუკეთესო საწვავია.'],
  [/ნახვამდის|კარგად იყავი/, 'ნახვამდის! აქ დაგელოდებით.'],
];
/** კითხვის სიტყვების რა ნაწილი გვხვდება სხვა წინადადებაში. */
const alike = (a: string, b: string) => { const x = words(a), y = new Set(words(b)); return x.length ? x.filter((w) => y.has(w)).length / x.length : 0; };

/** პასუხი სტატიებიდან: ენობრივი მოდელის გარეშე, მხოლოდ იმას ამბობს, რაც საიტზე წერია. */
export const local: Source = {
  name: 'სტატიები',
  answer({ text, found }) {
    const top = found[0], others = (min: number) => { const seen = new Set([top.p.page]); return found.filter((f) => f.score >= min * top.score && !seen.has(f.p.page) && seen.add(f.p.page)).slice(0, 2).map((f) => ({ page: f.p.page, head: f.p.kind === 'body' ? f.p.head : undefined, text: titleOf(f.p.page) })); };
    if (!top || top.cover < 0.5 || top.score < 3) return { kind: 'unknown', body: terms(text).length ? 'ეს ჯერ არ ვიცი: ჩვენს სტატიებში ამაზე არაფერი წერია. კითხვას დავიმახსოვრებ. სცადეთ სხვა სიტყვებით, ან რამე მკითხეთ ელექტრობასა და მაგნეტიზმზე.' : 'კითხვა ვერ გავიგე. დაასახელეთ საგანი ან მოვლენა, მაგალითად: „რატომ გაიშალა ფურცლები?“' };
    if (top.cover < 0.62 || top.score < 4) return { kind: 'maybe', body: 'ზუსტი პასუხი არ მაქვს. ყველაზე ახლოს ეს არის:', more: [{ page: top.p.page, head: top.p.kind === 'body' ? top.p.head : undefined, text: titleOf(top.p.page) }, ...others(0.6)] };
    return { kind: 'answer', body: shorten(top.p.nodes, 330), link: { page: top.p.page, head: ['body', 'deep', 'use', 'myth'].includes(top.p.kind) ? top.p.head : undefined }, more: others(0.75).slice(0, 1) };
  },
};
let source: Source = local;
export const setSource = (s: Source) => { source = s; };

export async function ask(text: string, t: Table): Promise<Answer> {
  const q = text.trim().toLowerCase(), talk = TALK.find(([r]) => r.test(q)); if (talk) return { kind: 'chat', body: talk[1] };
  const ready = offers(t).find((o) => o.reply && o.ask.toLowerCase() === q); if (ready) return ready.reply!();
  if (/^(დამეხმარე|მინიშნება|რა ვქნა|რა გავაკეთო|ვერ გავიგე|ვერ გამომდის|help)|(რა უნდა გავაკეთო|როგორ გავაგრძელო|შემდეგი ნაბიჯი)/.test(q)) { const h = stepHelp(t); if (h) return h; }
  // „რატომ გაჩერდა?“ მაგიდაზე მიმდინარე მოვლენას ეხება
  if (/რატომ|რამ|რის გამო|რა მოხდა|რა ხდება|ratom/.test(q)) { const now = happening(t), s = now.find((k) => k.found.test(q)); if (s) return { kind: 'answer', body: s.answer, link: { page: s.page }, at: s.item.uuid }; if (t.spark !== undefined && t.spark < 120 && sparkle.found.test(q)) return { kind: 'answer', body: sparkle.answer, link: { page: sparkle.page } }; }
  const e = experimentOf(t); if (e && t.passed < e.steps.length && words(q).length > 1 && alike(e.question, q) > 0.6) return { kind: 'hint', body: `ეს სწორედ ის კითხვაა, რომელსაც ეს ცდა პასუხობს. ${e.steps.length - t.passed > 1 ? `კიდევ ${e.steps.length - t.passed} ნაბიჯი დარჩა` : 'ერთი ნაბიჯიღა დარჩა'} და პასუხს თავად აღმოაჩენთ.`, next: { text: 'მაინც მითხარი', reply: () => ({ kind: 'answer', body: e.result, link: { page: e.article } }) } };
  const found = search(text, e?.article ?? itemArticle(t), early(t)), a = await source.answer({ text, table: t, found }); if (a.kind === 'unknown' && terms(text).length || a.kind === 'maybe') unknown.add(text.trim()); return a;
}
const itemArticle = (t: Table) => { const q = itemOf(t); return q && labItems[q.def].article; };

/** უპასუხოდ დარჩენილი კითხვები. მხოლოდ ამ ბრაუზერში ინახება და სტატიების შევსებაში გვეხმარება. */
const KEY = 'gonieri.bot.unknown';
export const unknown = {
  list(): string[] { try { const l: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(l) ? l.filter((x): x is string => typeof x === 'string') : []; } catch { return []; } },
  add(q: string) { const l = unknown.list().filter((x) => x !== q); try { localStorage.setItem(KEY, JSON.stringify([...l, q.slice(0, 200)].slice(-100))); } catch { /* არ არის აუცილებელი */ } },
  clear() { try { localStorage.removeItem(KEY); } catch { /* არ არის აუცილებელი */ } },
};
