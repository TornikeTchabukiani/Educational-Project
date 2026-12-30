import { Fragment, isValidElement, type ReactNode } from 'react';
import type { Entry } from '../content/Article';
import { chapters } from '../content/chapters';
import { F } from '../content/Formula';
import { mathChapters } from '../content/mathematics';
import { Deep } from '../content/Text';
import { terms as glossary } from '../content/terms';
import { titles } from '../content/titles';
import { experiments } from '../lab/experiments';
import { labItems } from '../lab/items';
import { apart, fold, georgian, split, stem, words } from './words';

/*
 * ბოტის ცოდნა პირდაპირ საიტის ტექსტიდან იქმნება: ცალკე ჩაწერა არსად სჭირდება.
 * ახალი სტატია ან ხელსაწყო აქ თავისით ხვდება (tests/bot.test.ts ამოწმებს, რომ არც ერთი არ გამორჩა).
 * კითხვები და ამოხსნები განზრახ არ შედის: ბოტი დავალებებს მოსწავლის ნაცვლად არ ხსნის.
 */
export interface Passage { page: string; title: string; head: string; kind: 'brief' | 'body' | 'deep' | 'remember' | 'myth' | 'use' | 'tool' | 'lab' | 'term'; nodes: ReactNode[]; text: string; /** გამუქებული სიტყვები: აქ ცნება განიმარტება. */ bold: string; /** ცდის ახსნა: სანამ მოსწავლე იქამდე თავად არ მივა, ბოტი მას არ ამბობს. */ step?: { id: string; n: number } }
type El = { type: unknown; props: { children?: ReactNode; title?: string; block?: boolean } };
const el = (n: ReactNode): El | undefined => (isValidElement(n) ? (n as unknown as El) : undefined), kids = (n: ReactNode): ReactNode[] => (Array.isArray(n) ? n.flatMap(kids) : [n]);
/** ელემენტის ტექსტი; ფორმულები, ანიმაციები და ცდები ტექსტში არ ითვლება. */
export function plainText(n: ReactNode): string { if (typeof n === 'string' || typeof n === 'number') return String(n); if (Array.isArray(n)) return n.map(plainText).join(''); const e = el(n); return !e || e.type === F || e.type === 'table' || e.type === 'pre' ? '' : plainText(e.props.children); }
const bolds = (n: ReactNode): string => { if (Array.isArray(n)) return n.map(bolds).join(' '); const e = el(n); return !e ? '' : e.type === 'b' ? `${plainText(e.props.children)} ` : bolds(e.props.children); };

function passagesOf(e: Entry): Passage[] {
  const title = titles[e.id] ?? e.title, out: Passage[] = [], add = (kind: Passage['kind'], head: string, ...nodes: ReactNode[]) => { const text = plainText(nodes); if (text.trim().length > 20) out.push({ page: e.id, title, head, kind, nodes, text, bold: bolds(nodes) }); };
  add('brief', title, e.brief);
  const walk = (n: ReactNode, kind: 'body' | 'deep', head: { text: string }) => { for (const k of kids(n)) { const x = el(k); if (!x) continue; if (x.type === Fragment) walk(x.props.children, kind, head); else if (x.type === 'h2' || x.type === 'h3') head.text = plainText(x.props.children); else if (x.type === Deep) walk(x.props.children, 'deep', { text: x.props.title ?? '' }); else if (x.type === F && out.length) out[out.length - 1].nodes.push(k); else if (typeof x.type === 'string' || x.props.children) add(kind, head.text, k); } };
  walk(e.body, 'body', { text: title }); walk(e.after, 'body', { text: title }); for (const [t, x] of e.uses) add('use', t, x); for (const [w, r] of e.myths ?? []) add('myth', w, r); add('remember', title, e.remember); return out;
}

interface Doc { p: Passage; count: Map<string, number>; size: number }
export interface Index { docs: Doc[]; idf: Map<string, number>; near: Map<string, string[]>; folded: Map<string, string>; pages: { id: string; title: string }[] }
let made: Index | undefined;
/** ცოდნა პირველ კითხვაზე იქმნება და შემდეგ მეხსიერებაში რჩება. */
export function knowledge(): Index {
  if (made) return made;
  const pages = [...chapters, ...mathChapters].flatMap((c) => c.pages) as unknown as Entry[], list = pages.flatMap(passagesOf);
  for (const t of Object.values(labItems)) { const title = t.name; list.push({ page: t.article, title, head: title, kind: 'tool', nodes: [t.about, ' ', t.how], text: `${t.about} ${t.how}`, bold: title }); }
  for (const [name, page, text] of BASIC) list.push({ page, title: titles[page], head: name, kind: 'term', nodes: [text], text, bold: name });
  for (const e of experiments) [...e.steps.map((q) => q.why), e.result].forEach((text, n) => list.push({ page: e.article, title: e.title, head: e.title, kind: 'lab', nodes: [text], text, bold: '', step: { id: e.id, n } }));
  const docs = list.map((p): Doc => { const count = new Map<string, number>(), put = (s: string, k: number) => { for (const w of words(s)) count.set(w, (count.get(w) ?? 0) + k); }; put(p.text, 1); put(p.head, 2.5); if (p.head !== p.title) put(p.title, 1.2); put(p.bold, 1.5); return { p, count, size: [...count.values()].reduce((a, b) => a + b, 0) }; });
  const seen = new Map<string, number>(); for (const d of docs) for (const w of d.count.keys()) seen.set(w, (seen.get(w) ?? 0) + 1);
  const idf = new Map([...seen].map(([w, n]) => [w, Math.log(1 + (docs.length - n + 0.5) / (n + 0.5))])), near = new Map<string, string[]>(); for (const w of idf.keys()) if (w.length >= 4) near.set(w.slice(0, 4), [...(near.get(w.slice(0, 4)) ?? []), w]);
  return (made = { docs, idf, near, folded: new Map([...idf.keys()].map((w) => [fold(w), w])), pages: pages.map((e) => ({ id: e.id, title: titles[e.id] ?? e.title })) });
}

/** კითხვის სიტყვები და მათი შესატყვისები: იგივე ფუძე, მონათესავე სიტყვა ან სავარაუდო შეცდომა. */
export function terms(q: string): { word: string; forms: Map<string, number> }[] {
  const { idf, near, folded } = knowledge(), raw = split(q), latin = raw.length > 0 && raw.every((w) => /^[a-z]/.test(w));
  const list = latin ? raw.flatMap((w) => (idf.has(w) ? [w] : words(georgian(w)).map((s) => folded.get(fold(s)) ?? s))) : words(q);
  return [...new Set(list)].map((asked) => {
    let word = asked;
    const forms = new Map<string, number>(); if (idf.has(word)) forms.set(word, 1);
    if (word.length >= 4) for (const w of near.get(word.slice(0, 4)) ?? []) if (w !== word) { let k = 4; while (k < w.length && w[k] === word[k]) k++; if (k >= Math.min(w.length, word.length) - 1 && k >= Math.max(w.length, word.length) - (word.length > 4 ? 4 : 1)) forms.set(w, forms.has(word) ? 0.45 : 0.75); }
    if (!forms.size && word.length >= 5) for (const w of idf.keys()) if (w.length >= 4 && apart(w, word, 1) <= 1) forms.set(w, 0.8);
    if (word === asked && !idf.has(word) && forms.size === 1 && word.length >= 6 && [...forms.values()][0] === 0.8) word = [...forms.keys()][0];
    return { word, forms };
  });
}
export interface Found { p: Passage; score: number; /** კითხვის რა ნაწილია ამ აბზაცში, 0-დან 1-მდე. */ cover: number }
const DEFINE = /(^|\s)(რა\s+არის|რა\s+არიან|რას\s+ნიშნავს|რას\s+ეწოდება|რა\s+ჰქვია|როგორ\s+მუშაობს|როგორ\s+არის\s+აგებული|ra\s+aris|rogor\s+mushaobs|ras\s+nishnavs)|^\s*[ა-ჰa-z]+\s*\??\s*$/;
/** ძირითადი ცნებების მოკლე განმარტებები: სტატიებში ისინი სხვადასხვა აბზაცშია გაბნეული. */
export const BASIC: [name: string, page: string, text: string][] = [
  ['დენი', 'current', 'ელექტრული დენი მუხტების მიმართული მოძრაობაა. დენის ძალა გვიჩვენებს, რამდენი კულონი მუხტი გადის სადენის განივკვეთში ერთ წამში, და ამპერებში (A) იზომება.'],
  ['ელექტრული დენი', 'current', 'ელექტრული დენი მუხტების მიმართული მოძრაობაა. ლითონში ელექტრონები მოძრაობს, ხსნარში კი იონები. დენის ძალა ამპერებში (A) იზომება.'],
  ['ელექტრონი', 'charge', 'ელექტრონი უარყოფითად დამუხტული ძალიან მსუბუქი ნაწილაკია, რომელიც ატომის ბირთვის გარშემო მდებარეობს. ლითონში ელექტრონების ნაწილი თავისუფალია და დენს სწორედ მათი მოძრაობა ქმნის.'],
  ['პროტონი', 'charge', 'პროტონი ატომის ბირთვში მდებარე დადებითად დამუხტული ნაწილაკია. მისი მუხტი სიდიდით ელექტრონის მუხტის ტოლია, ნიშნით კი საპირისპირო. მასით ის ელექტრონს დაახლოებით 1836-ჯერ აღემატება.'],
  ['ატომი', 'charge', 'ატომი ნივთიერების ძალიან პატარა ნაწილაკია. მის ცენტრში დადებითად დამუხტული ბირთვია, რომელსაც უარყოფითი ელექტრონები აკრავს. ჩვეულებრივ ატომში დადებითი და უარყოფითი მუხტი ტოლია, ამიტომ ის ნეიტრალურია.'],
  ['ძალწირი', 'field', 'ძალწირი ველის დასახატად გამოყენებული წარმოსახვითი წირია. ის ყოველ წერტილში ველის მიმართულებას გვიჩვენებს. სადაც წირები უფრო ხშირია, იქ ველი უფრო ძლიერია.'],
  ['ველის წირი', 'field', 'ველის წირს ძალწირსაც უწოდებენ. ის ველის დასახატად გამოყენებული წარმოსახვითი წირია და ყოველ წერტილში ველის მიმართულებას გვიჩვენებს.'],
  ['ელექტროსკოპი', 'charge', 'ელექტროსკოპი მუხტის აღმოსაჩენი ხელსაწყოა. დამუხტვისას მისი ორი ფურცელი ერთნაირი ნიშნის მუხტს იღებს, ერთმანეთს განიზიდავს და იშლება.'],
  ['გალვანომეტრი', 'force', 'გალვანომეტრი სუსტი დენის საზომი ხელსაწყოა. მაგნიტის პოლუსებს შორის მოთავსებულ კოჭას დენი აბრუნებს, ზამბარა კი უკან ეწევა, ამიტომ ისრის გადახრა დენის პროპორციულია.'],
  ['რეზისტორი', 'resistance', 'რეზისტორი კომპონენტია, რომელსაც განსაზღვრული წინაღობა აქვს. ის დენს ზღუდავს და ელექტრულ ენერგიას სითბოდ გარდაქმნის. წინაღობა ომებში (Ω) იზომება.'],
  ['ბატარეა', 'sources', 'ბატარეა ერთმანეთთან შეერთებული ელემენტებისგან შედგება. ქიმიური რეაქცია მის ერთ პოლუსზე ელექტრონების სიჭარბეს ქმნის, მეორეზე კი ნაკლებობას. ამის გამო პოლუსებს შორის ძაბვა ჩნდება.'],
  ['გამტარი', 'materials', 'გამტარი ისეთი ნივთიერებაა, რომელშიც მუხტები თავისუფლად გადაადგილდება. ლითონში ასეთი მუხტები თავისუფალი ელექტრონებია, ამიტომ სპილენძი და ალუმინი დენს კარგად ატარებს.'],
  ['იზოლატორი', 'materials', 'იზოლატორში ელექტრონები ატომებთან მტკიცედ არის დაკავშირებული და თავისუფლად ვერ გადაადგილდება. ამიტომ მინა, რეზინა და პლასტმასა დენს პრაქტიკულად არ ატარებს.'],
  ['გულარი', 'ferro', 'გულარი კოჭის შიგნით მოთავსებული რკინის ან ფერიტის სხეულია. კოჭის ველი გულარს ამაგნიტებს და მაგნიტური ველი მრავალჯერ ძლიერდება.'],
  ['კოლექტორი', 'force', 'ამ სიტყვას ორი მნიშვნელობა აქვს. ძრავაში კოლექტორი მბრუნავი კონტაქტია, რომელიც ყოველ ნახევარ ბრუნზე ჩარჩოში დენის მიმართულებას ცვლის. ტრანზისტორში კი კოლექტორი ერთ-ერთ გამომყვანს ჰქვია, რომელშიც ძირითადი დენი გადის.'],
  ['გრიგალური დენი', 'ferro', 'როცა ლითონში მაგნიტური ნაკადი იცვლება, მასში წრიული დენები ჩნდება. მათ გრიგალური დენები ეწოდება. ასეთი დენები ლითონს ათბობს და ნაკადის ცვლილებას ეწინააღმდეგება.'],
  ['ინდუქცია', 'induction', 'ელექტრომაგნიტური ინდუქცია მოვლენაა, რომლის დროსაც მაგნიტური ნაკადის ცვლილება კონტურში ძაბვას აჩენს. რაც უფრო სწრაფად იცვლება ნაკადი, მით მეტია ძაბვა. ასე მუშაობს გენერატორი და ტრანსფორმატორი.'],
  ['გენერატორი', 'ac', 'ელექტროგენერატორი მოძრაობის ენერგიას ელექტრულ ენერგიად გარდაქმნის. მასში კოჭა მაგნიტური ველის მიმართ ბრუნავს, ნაკადი იცვლება და ძაბვა ჩნდება. სიგნალის გენერატორი სხვა ხელსაწყოა, რომელიც სასურველი ფორმისა და სიხშირის ძაბვას ელექტრონული სქემით ქმნის.'],
  ['ძრავა', 'force', 'ელექტროძრავა ელექტრულ ენერგიას მოძრაობად გარდაქმნის. მაგნიტურ ველში მოთავსებულ დენიან ჩარჩოზე ძალა მოქმედებს და მას აბრუნებს. კოლექტორი დენის მიმართულებას დროულად ცვლის, რომ ბრუნვა არ შეწყდეს.'],
  ['ელვა', 'field', 'ელვა გიგანტური ელექტრული ნაპერწკალია, რომელიც ღრუბელსა და მიწას ან ორ ღრუბელს შორის ჩნდება. ღრუბელში მუხტები გადანაწილდება, ველი ძალიან ძლიერდება, ჰაერი გამტარი ხდება და მუხტი წამის მცირე ნაწილში გადაედინება.'],
];
/** ცნებები, რომელთა განმარტება სტატიის დასაწყისშივეა. */
const HOME: [name: string, page: string][] = [['მუხტი', 'charge'], ['ელექტრული ველი', 'field'], ['ელემენტი', 'sources'], ['ნახევარგამტარი', 'semi'], ['მაგნიტი', 'magnet'], ['ელექტრომაგნიტი', 'relay'], ['ზეგამტარი', 'ferro']];
const same = (name: string, list: ReturnType<typeof terms>) => { const l = words(name); return l.length === list.length && l.every((w) => list.some((t) => t.word === w)); };
/** აბზაცი, რომელიც წინა აბზაცის ან ნახატის გარეშე ცუდად გაიგება. */
const LEANS = /^\s*(როგორც ვხედავთ|ახლა|აქედან|სადაც|ასეთ|ამი|ამ |ამა|ეს |ის |მაგრამ|თუმცა|ანალოგიურად|დავუშვათ|დაფაზე|ნახატ|გრაფიკ|მაგალითი\.)/;
/** ყველაზე შესაფერისი აბზაცები. here: სტატია, რომელსაც ახლანდელი ცდა ეკუთვნის; hide: ახსნა, რომლის დრო ჯერ არ დამდგარა. */
export function search(q: string, here?: string, hide?: (p: Passage) => boolean, count = 8): Found[] {
  const { docs, idf } = knowledge(), list = terms(q); if (!list.length) return []; const define = DEFINE.test(q.toLowerCase()), rare = Math.log(1 + docs.length), mean = docs.reduce((a, d) => a + d.size, 0) / docs.length, weigh = list.map((t) => Math.max(0, ...[...t.forms.keys()].map((w) => idf.get(w)!)) || rare), all = weigh.reduce((a, b) => a + b, 0), firsts = new Set<string>();
  // „რა არის ძაბვა?“ უპირველესად იმ სტატიას ეხება, სადაც ძაბვა პირველად იხსნება
  const home = new Set(define ? [...glossary.map(([name, , page]) => [name, page] as const), ...HOME].filter(([name]) => same(name, list)).map((g) => g[1]) : []), named = (p: Passage) => { const tail = p.title.split('?')[1]; if (tail && same(tail, list)) return true; const l = words(p.title.split('?')[0].replace(/ და .*/, '')); return l.length <= list.length + 1 && list.every((t) => l.some((w) => t.word === w || (t.forms.get(w) ?? 0) >= 0.7)); };
  return docs.filter((d) => !hide?.(d.p)).map((d): Found => {
    const key = `${d.p.page}|${d.p.head}|${d.p.kind}`, first = !firsts.has(key); firsts.add(key);
    let score = 0, cover = 0; list.forEach((t, i) => { let best = 0; for (const [w, k] of t.forms) { const n = d.count.get(w); if (n) best = Math.max(best, (k * (n * 2.2)) / (n + 1.2 * (0.35 + (0.65 * d.size) / mean))); } if (best) { score += best * weigh[i]; cover += weigh[i] * Math.min(1, Math.max(...[...t.forms].filter(([w]) => d.count.has(w)).map(([, k]) => k)) + 0.15); } });
    const has = (s: string) => { const l = new Set(split(s).map(stem)); return list.every((t) => [...t.forms.keys()].some((w) => l.has(w))); }; let k = (0.35 + (0.65 * cover) / all) ** 2; if (d.p.kind === 'term') k *= define && same(d.p.head, list) ? 12 : 0.6;
    if (score) { if (has(d.p.head)) k *= 1.35; if (define) k *= (has(d.p.bold) ? 1.35 : 1) * (d.p.kind === 'brief' && has(d.p.title) ? 1.6 : 1); if (d.p.page === here) k *= 1.18; if (home.size && !(define && d.p.kind === 'brief' && named(d.p))) k *= home.has(d.p.page) ? (d.p.kind === 'brief' || (first && has(d.p.bold)) ? 4 : 1.7) : 1; else if (define && d.p.kind === 'brief' && named(d.p)) k *= home.size ? 4 : 2.2; if (first && d.p.kind === 'body') k *= 1.12; if (LEANS.test(d.p.text)) k *= 0.72; if (d.p.kind === 'deep') k *= 0.7; if (['use', 'myth', 'lab'].includes(d.p.kind)) k *= 0.8; }
    return { p: d.p, score: score * k, cover: Math.min(1, cover / all) };
  }).filter((f) => f.score > 0).sort((a, b) => b.score - a.score).slice(0, count);
}
