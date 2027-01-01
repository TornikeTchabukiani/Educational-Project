import { stripOf } from '../model/board';
import type { Part } from '../model/types';
import { base, idOf, medium, onTheBoard, partOf, plant, plug, taken, wiring, world, type Bench } from './bench';

/*
 * აწყობის ნაბიჯები. ყოველი დავალება შეერთებას ამოწმებს და არა ხვრელის ნომერს, ამიტომ მოსწავლეს წრედის
 * დალაგება თავისებურადაც შეუძლია. მინიშნება კი ერთ შესაძლო ადგილს აჩვენებს.
 */
type Net = ReturnType<typeof wiring>;
export interface Look { b: Bench; w: Net; /** პროგრამები, რომლებიც ამ დაფაში უკვე ჩაიწერა. */ coded: ReadonlySet<string> }
export interface Task { text: string; why?: string; done(v: Look): boolean; /** ერთი შესაძლო გზა: რომელი დეტალი, სადენი ან ბოლო სად მიდის. */ part?: string; wire?: number; lead?: [ref: string, pin: string]; go?(b: Bench): Bench | undefined; /** ნივთი, რომელსაც დავალება ეხება. */ at?: string; /** სად უნდა დადგეს. */ to?: string; /** კოდი უნდა ჩაიწეროს. */ code?: string }
export interface Stage { title: string; intro: string; tasks: Task[] }

const A1 = idOf('A1'), link = (v: Look, a: [string, string], b: [string, string]) => { const x = v.w.net(...a), y = v.w.net(...b); return !!x && x === y; };
const nano = (v: Look) => v.b.parts.find((q) => q.def === 'nano' && onTheBoard(q))?.uuid ?? A1;
const gnd = (v: Look, id: string, pin: string) => link(v, [id, pin], [nano(v), 'GND']) || link(v, [id, pin], [nano(v), 'GND2']);
const any = (v: Look, def: string, f: (q: Part) => boolean) => v.w.all(def).some(f);
/** ორფეხიანი დეტალი ორ წერტილს შორის, ნებისმიერი მხრიდან. */
const between = (v: Look, q: Part, a: [string, string], b: [string, string]) => (link(v, [q.uuid, '1'], a) && link(v, [q.uuid, '2'], b)) || (link(v, [q.uuid, '2'], a) && link(v, [q.uuid, '1'], b));
const rails = (v: Look) => { const n = nano(v), q = partOf(v.b, n); return q && onTheBoard(q) ? q : undefined; };
const railTo = (v: Look, pin: string, re: RegExp) => { const q = rails(v); if (!q) return false; const s = stripOf(q.board[pin][0]); return v.b.jumpers.some((j) => (stripOf(j.from) === s && re.test(j.to)) || (stripOf(j.to) === s && re.test(j.from))); };
const fet = (v: Look) => v.w.all('nmos')[0], pumpOf = (v: Look) => v.b.parts.find((q) => q.def === 'pump' && world(v.b, q.uuid)), cell = (v: Look) => v.b.parts.find((q) => ['cell-liion', 'supply', 'cell-aa'].includes(q.def) && world(v.b, q.uuid));
const putAt = (id: string, s: Bench['at'][string]) => (b: Bench): Bench => ({ ...b, at: { ...b.at, [id]: s } });
const B1 = idOf('B1'), S1 = idOf('S1'), M1 = idOf('M1'), DS1 = idOf('DS1'), BT1 = idOf('BT1');

export const stages: Stage[] = [
  { title: 'დაფა და ეკრანი', intro: 'ჯერ დაფას ჩავრთავთ და ეკრანს შევაერთებთ. ეკრანი შემდეგ ნაბიჯებზე გვაჩვენებს, რას ხედავს პროგრამა.', tasks: [
    { text: 'Arduino Nano სამაკეტო დაფის მარცხენა ბოლოში ჩადგით.', why: 'ფეხების ორი რიგი შუა ღარის ორ მხარეს უნდა მოხვდეს, თორემ მოპირდაპირე ფეხები ერთმანეთს შეუერთდება.', part: 'A1', at: A1, done: (v) => !!rails(v) },
    { text: '5V ფეხი წითელ ზოლს შეუერთეთ.', why: 'წითელი ზოლი მთელ სიგრძეზე შეერთებულია, ამიტომ 5 V ყველა ნაწილისთვის ახლოს იქნება.', wire: 0, at: 'wires', done: (v) => railTo(v, '5V', /^[FB]P/) },
    { text: 'GND ფეხი ლურჯ ზოლს შეუერთეთ.', why: 'ყველა ძაბვა GND-ის მიმართ იზომება, ამიტომ ის საერთო უნდა იყოს.', wire: 1, at: 'wires', done: (v) => railTo(v, 'GND2', /^[FB]N/) || railTo(v, 'GND', /^[FB]N/) },
    { text: 'OLED ეკრანი დაფის წინა ნახევარში ჩადგით.', part: 'DS1', at: DS1, done: (v) => any(v, 'oled', () => true) },
    { text: 'ეკრანის SCL ფეხი A5-ს შეუერთეთ.', why: 'I²C კავშირში SCL სადენი ტაქტს აძლევს და Nano-ზე მისთვის A5 ფეხია განკუთვნილი.', wire: 13, at: 'wires', done: (v) => any(v, 'oled', (q) => link(v, [q.uuid, 'SCL'], [nano(v), 'A5'])) },
    { text: 'ეკრანის SDA ფეხი A4-ს შეუერთეთ.', why: 'SDA სადენით თვითონ მონაცემები გადადის.', wire: 14, at: 'wires', done: (v) => any(v, 'oled', (q) => link(v, [q.uuid, 'SDA'], [nano(v), 'A4'])) },
    { text: 'ეკრანის GND ლურჯ ზოლს შეუერთეთ.', wire: 15, at: 'wires', done: (v) => any(v, 'oled', (q) => gnd(v, q.uuid, 'GND')) },
    { text: 'ეკრანის VCC წითელ ზოლს შეუერთეთ.', wire: 16, at: 'wires', done: (v) => any(v, 'oled', (q) => link(v, [q.uuid, 'VCC'], [nano(v), '5V'])) },
    { text: 'USB კაბელი Nano-ს ბუდეში შეაერთეთ.', why: 'ჯერ წრედი უნდა შემოწმდეს და მხოლოდ შემდეგ ჩაირთოს კვება.', at: 'bank', go: (b) => (partOf(b, A1) && onTheBoard(partOf(b, A1)!) ? { ...b, usb: A1 } : undefined), done: (v) => !!v.b.usb && v.b.usb === nano(v) },
    { text: 'დაფაში ეკრანის საცდელი პროგრამა ჩაწერეთ.', why: 'ეკრანზე ორი სტრიქონი გამოჩნდა. ესე იგი, კვება და I²C კავშირი სწორია.', code: 'irscreen', at: 'code', done: (v) => v.coded.has('irscreen') || v.coded.has('irrigation') },
  ] },
  { title: 'ნიადაგის სენსორი', intro: 'სენსორი მიწის ტენიანობას ძაბვად გარდაქმნის. ამ ძაბვას დაფა A0 ფეხით კითხულობს.', tasks: [
    { text: 'სენსორი ყუთის მიწაში ჩაარჭვეთ.', why: 'თეთრ ხაზამდე უნდა ჩავიდეს. ზემოთ ელექტრონიკაა და ის არ უნდა დასველდეს.', at: B1, to: 'bed', go: putAt(B1, { in: 'bed', x: 30, z: 26 }), done: (v) => v.b.parts.some((q) => q.def === 'soil' && medium(v.b, q.uuid) === 'soil') },
    { text: 'სენსორის ყვითელი სადენი, AOUT, A0 ფეხს მიუერთეთ.', why: 'რაც უფრო სველია მიწა, მით უფრო დაბალია ძაბვა ამ სადენზე.', lead: ['B1', 'AOUT'], at: `${B1}|AOUT`, go: (b) => bridge(b, 'B1', 'AOUT', [3, 4]), done: (v) => any(v, 'soil', (q) => link(v, [q.uuid, 'AOUT'], [nano(v), 'A0'])) },
    { text: 'სენსორის წითელი სადენი 5 V-ს მიუერთეთ.', lead: ['B1', 'VCC'], at: `${B1}|VCC`, go: (b) => bridge(b, 'B1', 'VCC', [5, 6]), done: (v) => any(v, 'soil', (q) => link(v, [q.uuid, 'VCC'], [nano(v), '5V'])) },
    { text: 'სენსორის შავი სადენი GND-ს მიუერთეთ.', why: 'დაფის ორი ლურჯი ზოლი ერთმანეთთან შეერთებული არ არის. მათ შავი სადენი აკავშირებს.', lead: ['B1', 'GND'], at: `${B1}|GND`, go: (b) => bridge(b, 'B1', 'GND', [7, 2]), done: (v) => any(v, 'soil', (q) => gnd(v, q.uuid, 'GND')) },
    { text: 'სენსორის საცდელი პროგრამა ჩაწერეთ.', why: 'ეკრანზე ტენიანობის პროცენტი ჩანს. სენსორი მიწიდან ამოიღეთ და რიცხვი ნულამდე ჩამოვა.', code: 'irsoil', at: 'code', done: (v) => v.coded.has('irsoil') || v.coded.has('irrigation') },
  ] },
  { title: 'ტივტივა', intro: 'ტივტივა ჩვეულებრივი ჩამრთველია. როცა წყალი მას სწევს, კონტაქტი იკვრება.', tasks: [
    { text: 'ტივტივა ავზის წინა კიდეზე დაამაგრეთ.', at: S1, to: 'tank', go: putAt(S1, { in: 'tank', x: -46, z: 28, y: 5 }), done: (v) => v.b.parts.some((q) => q.def === 'float' && medium(v.b, q.uuid) === 'water') },
    { text: 'ტივტივას ერთი სადენი D2 ფეხს მიუერთეთ.', why: 'გარე რეზისტორი საჭირო არ არის, რადგან პროგრამა დაფის შიდა ამწევ რეზისტორს რთავს.', lead: ['S1', '1'], at: `${S1}|1`, go: (b) => bridge(b, 'S1', '1', [8]), done: (v) => any(v, 'float', (q) => ['1', '2'].some((p) => link(v, [q.uuid, p], [nano(v), 'D2']))) },
    { text: 'მეორე სადენი GND-ს მიუერთეთ.', why: 'თუ სადენი გაწყდა, D2 ფეხზე ისეთივე სიგნალია, როგორიც ცარიელი ავზისას. ამიტომ შეცდომისას ტუმბო არ ირთვება.', lead: ['S1', '2'], at: `${S1}|2`, go: (b) => bridge(b, 'S1', '2', [9, 2]), done: (v) => any(v, 'float', (q) => (link(v, [q.uuid, '1'], [nano(v), 'D2']) && gnd(v, q.uuid, '2')) || (link(v, [q.uuid, '2'], [nano(v), 'D2']) && gnd(v, q.uuid, '1'))) },
    { text: 'ტივტივას საცდელი პროგრამა ჩაწერეთ.', why: 'ავზიდან წყალი ამოიღეთ ან ტივტივა მაღლა აწიეთ: ეკრანზე ტექსტი შეიცვლება.', code: 'irfloat', at: 'code', done: (v) => v.coded.has('irfloat') || v.coded.has('irrigation') },
  ] },
  { title: 'ტუმბო და ტრანზისტორი', intro: 'ტუმბოს 170 mA სჭირდება, დაფის ფეხი კი მხოლოდ 20 mA-ს იძლევა. ამიტომ ტუმბოს ტრანზისტორი რთავს და საკუთარი აკუმულატორი კვებავს.', tasks: [
    { text: 'ტრანზისტორი თაროდან აიღეთ და დაფის უკანა ნახევარში ჩადგით.', part: 'Q1', at: idOf('Q1'), done: (v) => !!fet(v) },
    { text: 'ტრანზისტორის წყარო, S ფეხი, GND-ს შეუერთეთ.', wire: 12, at: 'wires', done: (v) => { const q = fet(v); return !!q && gnd(v, q.uuid, 'S'); } },
    { text: '220 Ω რეზისტორი D3 ფეხსა და ტრანზისტორის ჩამკეტს, G ფეხს შორის ჩართეთ.', why: 'ჩამკეტი პატარა კონდენსატორს ჰგავს. რეზისტორი მისი დამუხტვის დენს ზღუდავს.', part: 'R1', at: idOf('R1'), go: (b) => several(b, ['R1'], [10, 11]), done: (v) => { const q = fet(v); return !!q && any(v, 'resistor', (r) => r.params.resistance <= 2200 && between(v, r, [nano(v), 'D3'], [q.uuid, 'G'])); } },
    { text: '10 kΩ რეზისტორი ჩამკეტსა და GND-ს შორის ჩართეთ.', why: 'სანამ პროგრამა დაიწყება, ფეხი თავისუფალია. ეს რეზისტორი ტრანზისტორს მანამდე დაკეტილს ტოვებს.', part: 'R2', at: idOf('R2'), go: (b) => several(b, ['R2'], [2]), done: (v) => { const q = fet(v); return !!q && any(v, 'resistor', (r) => r.params.resistance >= 4700 && (between(v, r, [q.uuid, 'G'], [nano(v), 'GND']) || between(v, r, [q.uuid, 'G'], [nano(v), 'GND2']))); } },
    { text: 'ტუმბო ავზის ფსკერზე დადეთ.', why: 'წყალი ტუმბოს აგრილებს. ჰაერში ის მალე გადახურდება.', at: M1, to: 'tank', go: putAt(M1, { in: 'tank', x: 0, z: -4, rot: 180 }), done: (v) => v.b.parts.some((q) => q.def === 'pump' && medium(v.b, q.uuid) === 'water') },
    { text: 'ტუმბოს შავი სადენი ტრანზისტორის ჩამდენს, D ფეხს მიუერთეთ.', lead: ['M1', '-'], at: `${M1}|-`, go: (b) => bridge(b, 'M1', '-', [17]), done: (v) => { const q = fet(v); return !!q && any(v, 'pump', (m) => link(v, [m.uuid, '-'], [q.uuid, 'D'])); } },
    { text: 'ტუმბოს წითელი სადენი დაფის თავისუფალ სვეტში ჩადგით.', why: 'ეს სვეტი აკუმულატორის პლიუსისთვისაა. ის დაფის 5 V-ს არ უნდა შეუერთდეს.', lead: ['M1', '+'], at: `${M1}|+`, go: (b) => bridge(b, 'M1', '+', []), done: (v) => any(v, 'pump', (m) => !!partOf(v.b, m.uuid)?.board['+'] && !link(v, [m.uuid, '+'], [nano(v), '5V']) && !link(v, [m.uuid, '+'], [m.uuid, '-'])) },
    { text: 'დიოდი ტუმბოს პარალელურად ჩართეთ. ზოლიანი ბოლო პლიუსთან უნდა იყოს.', why: 'გათიშვისას ტუმბოს კოჭაში დენი წამიერად გრძელდება. დიოდი მას გზას აძლევს და ტრანზისტორს იცავს.', part: 'D1', at: idOf('D1'), go: (b) => several(b, ['D1'], [18]), done: (v) => any(v, 'pump', (m) => any(v, 'diode', (d) => link(v, [d.uuid, 'K'], [m.uuid, '+']) && link(v, [d.uuid, 'A'], [m.uuid, '-']))) },
    { text: 'აკუმულატორის შავი სადენი GND-ს მიუერთეთ.', why: 'ორ კვებას საერთო GND სჭირდება, თორემ ტრანზისტორი D3 ფეხის ძაბვას ვერ შეამჩნევს.', lead: ['BT1', '-'], at: `${BT1}|-`, go: (b) => bridge(b, 'BT1', '-', []), done: (v) => { const q = cell(v); return !!q && gnd(v, q.uuid, '-'); } },
    { text: 'აკუმულატორის წითელი სადენი ტუმბოს პლიუსს მიუერთეთ.', lead: ['BT1', '+'], at: `${BT1}|+`, go: (b) => bridge(b, 'BT1', '+', [18]), done: (v) => { const q = cell(v); return !!q && any(v, 'pump', (m) => link(v, [m.uuid, '+'], [q.uuid, '+'])); } },
    { text: 'ტუმბოს საცდელი პროგრამა ჩაწერეთ.', why: 'ტუმბო ერთი წამით ირთვება და სამი წამით ითიშება.', code: 'irpump', at: 'code', done: (v) => v.coded.has('irpump') || v.coded.has('irrigation') },
  ] },
  { title: 'წყალი და სრული პროგრამა', intro: 'დარჩა წყლის გზა ავზიდან მიწამდე და ის პროგრამა, რომელიც ყველა ნაწილს ერთად მართავს.', tasks: [
    { text: 'წვეთოვანი მილი ყუთზე დადეთ.', at: 'line', to: 'bed', go: putAt('line', { in: 'bed', x: 0, z: 14 }), done: (v) => v.b.at.line?.in === 'bed' },
    { text: 'სილიკონის მილის ერთი ბოლო ტუმბოს წამოაცვით.', at: 'hose|a', to: M1, go: (b) => ({ ...b, at: { ...b.at, hose: b.at.hose ?? { x: 40, z: -40 } }, hose: { ...b.hose, from: M1 } }), done: (v) => !!v.b.hose.from && v.b.hose.from === pumpOf(v)?.uuid },
    { text: 'მეორე ბოლო წვეთოვან მილს შეუერთეთ.', at: 'hose|b', to: 'line', go: (b) => ({ ...b, at: { ...b.at, hose: b.at.hose ?? { x: 40, z: -40 } }, hose: { ...b.hose, to: true } }), done: (v) => !!v.b.hose.to },
    { text: 'სრული პროგრამა ჩაწერეთ.', why: 'სისტემა მზადაა. ახლა ის მიწას თვითონ აკვირდება და საჭირო დროს რწყავს. სცადეთ მისი მოტყუება: სენსორი ამოიღეთ, მილი გადაკეცეთ ან ავზი დაცალეთ.', code: 'irrigation', at: 'code', done: (v) => v.coded.has('irrigation') },
  ] },
];

/** სადენები, რომლებიც საწყის წრედშია და ორივე ხვრელი თავისუფალი აქვს. */
function wires(b: Bench, list: number[]): Bench | undefined { let c = b; for (const i of list) { const j = base.jumpers[i]; if (c.jumpers.some((q) => q.uuid === j.uuid)) continue; if (taken(c, j.from) || taken(c, j.to)) return undefined; c = { ...c, jumpers: [...c.jumpers, { ...j }] }; } return c; }
function bridge(b: Bench, ref: string, pin: string, list: number[]): Bench | undefined { const id = idOf(ref), hole = base.parts.find((q) => q.ref === ref)!.board[pin][0]; if (!partOf(b, id)) return undefined; const mine = partOf(b, id)!.board[pin]?.[0] === hole; if (!mine && taken(b, hole)) return undefined; return wires(mine ? b : plug(b, id, pin, hole), list); }
function several(b: Bench, refs: string[], list: number[]): Bench | undefined { let c: Bench | undefined = b; for (const r of refs) { const q = base.parts.find((p) => p.ref === r)!; if (c && partOf(c, q.uuid) && !(onTheBoard(partOf(c, q.uuid)!) && JSON.stringify(partOf(c, q.uuid)!.board) === JSON.stringify(q.board))) c = plant(c, q.uuid, q.board); } return c && wires(c, list); }
/** დავალების შესრულება მოსწავლის ნაცვლად. undefined: საჭირო ხვრელი უკვე დაკავებულია. */
export function perform(t: Task, b: Bench): Bench | undefined { if (t.go) return t.go(b); if (t.part) return several(b, [t.part], []); if (t.wire !== undefined) return wires(b, [t.wire]); if (t.lead) return bridge(b, ...t.lead, []); return undefined; }
/** რომელ ხვრელებს აჩვენებს მინიშნება. */
export function targets(t: Task, b: Bench): string[] {
  const free = (h: string) => !taken(b, h); if (t.lead) { const h = base.parts.find((q) => q.ref === t.lead![0])!.board[t.lead[1]][0], on = partOf(b, idOf(t.lead[0]))?.board[t.lead[1]]?.[0] === h; if (!on) return free(h) ? [h] : []; const next = ({ 'B1|AOUT': [3, 4], 'B1|VCC': [5, 6], 'B1|GND': [7, 2], 'S1|1': [8], 'S1|2': [9, 2], 'M1|-': [17], 'BT1|+': [18] } as Record<string, number[]>)[t.lead.join('|')] ?? []; return wireHoles(b, next); }
  if (t.part) { const q = base.parts.find((p) => p.ref === t.part)!, me = partOf(b, q.uuid); if (me && onTheBoard(me)) return wireHoles(b, ({ R1: [10, 11], R2: [2], D1: [18] } as Record<string, number[]>)[t.part] ?? []); const all = Object.values(q.board).flat(), show = all.length > 8 ? [q.board.TX[0], q.board.D12[0], q.board.VIN[0], q.board.D13[0]] : all; return all.every(free) ? show : []; }
  return t.wire !== undefined ? wireHoles(b, [t.wire]) : [];
}
const wireHoles = (b: Bench, list: number[]) => { const i = list.find((k) => !b.jumpers.some((q) => q.uuid === base.jumpers[k].uuid)); if (i === undefined) return []; const j = base.jumpers[i]; return [j.from, j.to].filter((h) => !taken(b, h)); };
/** პირველი შეუსრულებელი დავალება: [ნაბიჯი, დავალება]. */
export function next(v: Look): [number, number] | undefined { for (const [i, s] of stages.entries()) for (const [k, t] of s.tasks.entries()) if (!t.done(v)) return [i, k]; return undefined; }
export const checked = (v: Look): boolean[][] => stages.map((s) => s.tasks.map((t) => t.done(v)));
