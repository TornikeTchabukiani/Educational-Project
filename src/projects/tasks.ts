import { stripOf } from '../model/board';
import type { Part } from '../model/types';
import { baseOf, idOf, medium, onTheBoard, partOf, plant, plug, taken, wiring, world, type Bench, type ProjectId } from './bench';

/*
 * აწყობის ნაბიჯები. ყოველი დავალება შეერთებას ამოწმებს და არა ხვრელის ნომერს, ამიტომ მოსწავლეს წრედის
 * დალაგება თავისებურადაც შეუძლია. მინიშნება კი ერთ შესაძლო ადგილს აჩვენებს.
 */
type Net = ReturnType<typeof wiring>;
export interface Look { b: Bench; w: Net; /** პროგრამები, რომლებიც ამ დაფაში უკვე ჩაიწერა. */ coded: ReadonlySet<string> }
export interface Task { text: string; why?: string; done(v: Look): boolean; /** ერთი შესაძლო გზა: რომელი დეტალი, სადენი ან ბოლო სად მიდის. */ part?: string; wire?: number; lead?: [ref: string, pin: string]; /** სადენები, რომლებიც ამ დეტალს ან ბოლოს ბოლომდე აერთებს. */ also?: number[]; go?(b: Bench): Bench | undefined; /** ნივთი, რომელსაც დავალება ეხება. */ at?: string; /** სად უნდა დადგეს. */ to?: string; /** კოდი უნდა ჩაიწეროს. */ code?: string }
export interface Stage { title: string; intro: string; tasks: Task[] }

const A1 = idOf('A1'), link = (v: Look, a: [string, string], b: [string, string]) => { const x = v.w.net(...a), y = v.w.net(...b); return !!x && x === y; };
const nano = (v: Look) => v.b.parts.find((q) => q.def === 'nano' && onTheBoard(q))?.uuid ?? idOf('A1', v.b.project);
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

/* ---------- წყლის ავზი და ტუმბო ---------- */
const t = (ref: string) => idOf(ref, 'tower'), TU = t('U1'), TS = t('S1'), TM = t('M1'), TB = t('BT1');
const sonarOf = (v: Look, pin: string, to: [string, string][]) => any(v, 'sonar', (q) => to.some((x) => link(v, [q.uuid, pin], x))), ledOf = (v: Look) => v.w.all('led')[0], lsOf = (v: Look) => v.w.all('speaker')[0];
/** პირველი ნაბიჯი ორივე პროექტში ერთია, მხოლოდ სადენების ნომრები განსხვავდება. */
const screen: Task[] = stages[0].tasks.map((q): Task => { const at = q.at === A1 ? t('A1') : q.at === DS1 ? t('DS1') : q.at; if (q.code) return { ...q, code: 'twscreen', done: (v) => v.coded.has('twscreen') || v.coded.has('tower') }; if (q.at === 'bank') return { ...q, go: (b) => { const n = partOf(b, t('A1')); return n && onTheBoard(n) ? { ...b, usb: t('A1') } : undefined; } }; return { ...q, at, ...(q.wire !== undefined ? { wire: ({ 0: 0, 1: 1, 13: 3, 14: 4, 15: 5, 16: 6 } as Record<number, number>)[q.wire] } : {}) }; });
const hosed = (b: Bench): Bench => ({ ...b, at: { ...b.at, hose: b.at.hose ?? { x: 190, z: -60 } } });
export const towerStages: Stage[] = [
  { title: 'დაფა და ეკრანი', intro: stages[0].intro, tasks: screen },
  { title: 'წყლის დონის სენსორი', intro: 'სენსორი ზედა ავზის თავზე დამაგრდება და წყლის ზედაპირამდე მანძილს ექოთი გაზომავს. წყალს ის არ შეეხება.', tasks: [
    { text: 'სენსორი ზედა ავზის თავზე დაამაგრეთ.', why: 'სენსორის პირიდან ავზის ფსკერამდე 13,6 სმ-ია. თუ ამ რიცხვს გაზომილ მანძილს გამოვაკლებთ, წყლის დონეს მივიღებთ.', at: TU, to: 'upper', go: putAt(TU, { in: 'upper', x: 18, z: -4 }), done: (v) => v.b.parts.some((q) => q.def === 'sonar' && world(v.b, q.uuid)?.in === 'upper') },
    { text: 'სენსორის წითელი სადენი, VCC, 5 V-ს მიუერთეთ.', lead: ['U1', 'VCC'], also: [7, 8], at: `${TU}|VCC`, done: (v) => sonarOf(v, 'VCC', [[nano(v), '5V']]) },
    { text: 'მწვანე სადენი, TRIG, D7 ფეხს მიუერთეთ.', why: 'ამ ფეხით დაფა სენსორს ატყობინებს, როდის დაიწყოს გაზომვა.', lead: ['U1', 'TRIG'], also: [9], at: `${TU}|TRIG`, done: (v) => sonarOf(v, 'TRIG', [[nano(v), 'D7']]) },
    { text: 'ყვითელი სადენი, ECHO, D8 ფეხს მიუერთეთ.', why: 'ამ ფეხზე იმპულსი იმდენ ხანს გრძელდება, რამდენ ხანსაც ბგერა წყლამდე და უკან მოძრაობს.', lead: ['U1', 'ECHO'], also: [10], at: `${TU}|ECHO`, done: (v) => sonarOf(v, 'ECHO', [[nano(v), 'D8']]) },
    { text: 'შავი სადენი GND-ს მიუერთეთ.', why: 'დაფის ორი ლურჯი ზოლი ერთმანეთთან შეერთებული არ არის. მათ შავი სადენი აკავშირებს.', lead: ['U1', 'GND'], also: [11, 2], at: `${TU}|GND`, done: (v) => sonarOf(v, 'GND', [[nano(v), 'GND'], [nano(v), 'GND2']]) },
    { text: 'სენსორის საცდელი პროგრამა ჩაწერეთ.', why: 'ეკრანზე ორი რიცხვია: მანძილი წყლამდე და წყლის დონე. ონკანი გახსენით და ნახავთ, რომ პირველი იზრდება, მეორე კი მცირდება.', code: 'twlevel', at: 'code', done: (v) => v.coded.has('twlevel') || v.coded.has('tower') },
  ] },
  { title: 'ჭის ტივტივა', intro: 'ტივტივა ჭაში წყლის არსებობას ამოწმებს. თუ ჭა დაცარიელდა, ტუმბო არ უნდა ჩაირთოს.', tasks: [
    { text: 'ტივტივა ჭის წინა კიდეზე დაამაგრეთ.', at: TS, to: 'tank', go: putAt(TS, { in: 'tank', x: -46, z: 28, y: 5 }), done: (v) => v.b.parts.some((q) => q.def === 'float' && medium(v.b, q.uuid) === 'water') },
    { text: 'ტივტივას ერთი სადენი D2 ფეხს მიუერთეთ.', why: 'გარე რეზისტორი საჭირო არ არის, რადგან პროგრამა დაფის შიდა ამწევ რეზისტორს რთავს.', lead: ['S1', '1'], also: [12], at: `${TS}|1`, done: stages[2].tasks[1].done },
    { text: 'მეორე სადენი GND-ს მიუერთეთ.', why: 'თუ სადენი გაწყდა, D2 ფეხზე ისეთივე სიგნალია, როგორიც ცარიელი ჭისას. ამიტომ დაზიანების შემთხვევაში ტუმბო არ ირთვება.', lead: ['S1', '2'], also: [13, 2], at: `${TS}|2`, done: stages[2].tasks[2].done },
    { text: 'ტივტივას საცდელი პროგრამა ჩაწერეთ.', why: 'ტივტივა ხელით აწიეთ და დაუშვით: ეკრანზე ტექსტი შეიცვლება.', code: 'twfloat', at: 'code', done: (v) => v.coded.has('twfloat') || v.coded.has('tower') },
  ] },
  { title: 'ტუმბო და მილები', intro: 'ტუმბოს ტრანზისტორი რთავს და აკუმულატორი კვებავს. წყალს ზედა ავზში სილიკონის მილი მიიტანს.', tasks: [
    { text: 'ტრანზისტორი თაროდან აიღეთ და დაფის უკანა ნახევარში ჩადგით.', part: 'Q1', at: t('Q1'), done: (v) => !!fet(v) },
    { text: 'ტრანზისტორის წყარო, S ფეხი, GND-ს შეუერთეთ.', wire: 16, at: 'wires', done: stages[3].tasks[1].done },
    { text: '220 Ω რეზისტორი D9 ფეხსა და ტრანზისტორის ჩამკეტს, G ფეხს შორის ჩართეთ.', why: 'D3 ფეხი აქ არ გამოგვადგება: მის ტაიმერს ხმის ბრძანება, tone, იყენებს.', part: 'R1', also: [14, 15], at: t('R1'), done: (v) => { const q = fet(v); return !!q && any(v, 'resistor', (r) => r.params.resistance <= 2200 && between(v, r, [nano(v), 'D9'], [q.uuid, 'G'])); } },
    { text: '10 kΩ რეზისტორი ჩამკეტსა და GND-ს შორის ჩართეთ.', why: 'სანამ პროგრამა დაიწყება, D9 ფეხი თავისუფალია. ეს რეზისტორი ტრანზისტორს მანამდე დაკეტილს ტოვებს.', part: 'R2', also: [2], at: t('R2'), done: stages[3].tasks[3].done },
    { text: 'ტუმბო ჭის ფსკერზე დადეთ.', why: 'წყალი ტუმბოს აგრილებს. ჰაერში ის მალე გადახურდება.', at: TM, to: 'tank', go: putAt(TM, { in: 'tank', x: 2, z: -6, rot: 180 }), done: stages[3].tasks[4].done },
    { text: 'ტუმბოს შავი სადენი ტრანზისტორის ჩამდენს, D ფეხს მიუერთეთ.', lead: ['M1', '-'], also: [17], at: `${TM}|-`, done: stages[3].tasks[5].done },
    { text: 'ტუმბოს წითელი სადენი დაფის თავისუფალ სვეტში ჩადგით.', why: 'ეს სვეტი აკუმულატორის პლიუსისთვისაა. ის დაფის 5 V-ს არ უნდა შეუერთდეს.', lead: ['M1', '+'], at: `${TM}|+`, done: stages[3].tasks[6].done },
    { text: 'დიოდი ტუმბოს პარალელურად ჩართეთ. ზოლიანი ბოლო პლიუსთან უნდა იყოს.', why: 'გათიშვისას ტუმბოს კოჭაში დენი წამიერად გრძელდება. დიოდი მას გზას აძლევს და ტრანზისტორს იცავს.', part: 'D1', also: [18], at: t('D1'), done: stages[3].tasks[7].done },
    { text: 'აკუმულატორის შავი სადენი GND-ს მიუერთეთ.', why: 'ორ კვებას საერთო GND სჭირდება, თორემ ტრანზისტორი D9 ფეხის ძაბვას ვერ შეამჩნევს.', lead: ['BT1', '-'], at: `${TB}|-`, done: stages[3].tasks[8].done },
    { text: 'აკუმულატორის წითელი სადენი ტუმბოს პლიუსს მიუერთეთ.', lead: ['BT1', '+'], also: [18], at: `${TB}|+`, done: stages[3].tasks[9].done },
    { text: 'სილიკონის მილის ერთი ბოლო ტუმბოს წამოაცვით.', at: 'hose|a', to: TM, go: (b) => ({ ...hosed(b), hose: { ...b.hose, from: TM } }), done: (v) => !!v.b.hose.from && v.b.hose.from === pumpOf(v)?.uuid },
    { text: 'მეორე ბოლო ზედა ავზის კიდეზე დაამაგრეთ.', why: 'მილის ბოლო წყლის ზემოთ უნდა დარჩეს. წყალში ჩაშვებული მილით ტუმბოს გათიშვის შემდეგ წყალი უკან, ჭაში წავიდოდა. ამ მოვლენას სიფონი ეწოდება.', at: 'hose|b', to: 'upper', go: (b) => ({ ...hosed(b), hose: { ...b.hose, to: true } }), done: (v) => !!v.b.hose.to },
    { text: 'გადამღვრელი მილი ზედა ავზს შეუერთეთ.', why: 'თუ პროგრამა შეცდა და ტუმბო არ გათიშა, ზედმეტი წყალი ამ მილით ჭაში დაბრუნდება.', at: 'drain', to: 'upper', go: putAt('drain', { in: 'upper', x: 0, z: 0 }), done: (v) => v.b.at.drain?.in === 'upper' },
    { text: 'ტუმბოს საცდელი პროგრამა ჩაწერეთ.', why: 'ტუმბო სამი წამით ირთვება და ოთხი წამით ითიშება. ზედა ავზში წყალი ყოველ ჩართვაზე მატულობს.', code: 'twpump', at: 'code', done: (v) => v.coded.has('twpump') || v.coded.has('tower') },
  ] },
  { title: 'ხარვეზის სიგნალი და სრული პროგრამა', intro: 'თუ ტუმბო მუშაობს, წყალი კი არ მატულობს, სისტემამ უნდა გაგვაფრთხილოს: შუქდიოდით და ხმით.', tasks: [
    { text: 'წითელი შუქდიოდი დაფის მარჯვენა ნახევარში ჩადგით.', part: 'D2', at: t('D2'), done: (v) => !!ledOf(v) },
    { text: 'D10 ფეხი შუქდიოდის ანოდს, გრძელ ფეხს შეუერთეთ.', wire: 19, at: 'wires', done: (v) => { const q = ledOf(v); return !!q && link(v, [nano(v), 'D10'], [q.uuid, 'A']); } },
    { text: '330 Ω რეზისტორი შუქდიოდის კათოდსა და GND-ს შორის ჩართეთ.', why: 'რეზისტორი შუქდიოდის დენს 9 mA-მდე ზღუდავს.', part: 'R3', also: [2], at: t('R3'), done: (v) => { const q = ledOf(v); return !!q && any(v, 'resistor', (r) => r.params.resistance >= 150 && r.params.resistance <= 2200 && (between(v, r, [q.uuid, 'K'], [nano(v), 'GND']) || between(v, r, [q.uuid, 'K'], [nano(v), 'GND2']))); } },
    { text: 'დინამიკი დაფის წინა ნახევარში ჩადგით.', part: 'LS1', at: t('LS1'), done: (v) => !!lsOf(v) },
    { text: '470 Ω რეზისტორი D10 ფეხის სვეტსა და დინამიკს შორის ჩართეთ.', why: 'დინამიკის წინაღობა მხოლოდ 8 Ω-ია. რეზისტორის გარეშე ფეხის დენი დასაშვებს ბევრად გადააჭარბებდა.', part: 'R4', at: t('R4'), done: (v) => { const q = lsOf(v); return !!q && any(v, 'resistor', (r) => r.params.resistance >= 150 && ['1', '2'].some((k) => between(v, r, [nano(v), 'D10'], [q.uuid, k]))); } },
    { text: 'დინამიკის მეორე ფეხი GND-ს შეუერთეთ.', wire: 20, at: 'wires', done: (v) => { const q = lsOf(v); return !!q && (gnd(v, q.uuid, '1') || gnd(v, q.uuid, '2')); } },
    { text: 'სრული პროგრამა ჩაწერეთ.', why: 'სისტემა მზადაა. ონკანი გახსენით და დააკვირდით, როგორ ივსება ავზი თვითონ. შემდეგ სცადეთ მისი მოტყუება: მილი გადაკეცეთ, სენსორი აიღეთ ან ჭა დაცალეთ.', code: 'tower', at: 'code', done: (v) => v.coded.has('tower') },
  ] },
];
/** ყოველი პროექტის აწყობის ნაბიჯები. */
export const plans: Record<ProjectId, Stage[]> = { irrigation: stages, tower: towerStages };
const kit = (b: Bench) => baseOf(b);

/** სადენები, რომლებიც საწყის წრედშია და ორივე ხვრელი თავისუფალი აქვს. */
function wires(b: Bench, list: number[]): Bench | undefined { let c = b; for (const i of list) { const j = kit(b).jumpers[i]; if (c.jumpers.some((q) => q.uuid === j.uuid)) continue; if (taken(c, j.from) || taken(c, j.to)) return undefined; c = { ...c, jumpers: [...c.jumpers, { ...j }] }; } return c; }
function bridge(b: Bench, ref: string, pin: string, list: number[]): Bench | undefined { const id = idOf(ref, b.project), hole = kit(b).parts.find((q) => q.ref === ref)!.board[pin][0]; if (!partOf(b, id)) return undefined; const mine = partOf(b, id)!.board[pin]?.[0] === hole; if (!mine && taken(b, hole)) return undefined; return wires(mine ? b : plug(b, id, pin, hole), list); }
function several(b: Bench, refs: string[], list: number[]): Bench | undefined { let c: Bench | undefined = b; for (const r of refs) { const q = kit(b).parts.find((p) => p.ref === r)!; if (c && partOf(c, q.uuid) && !(onTheBoard(partOf(c, q.uuid)!) && JSON.stringify(partOf(c, q.uuid)!.board) === JSON.stringify(q.board))) c = plant(c, q.uuid, q.board); } return c && wires(c, list); }
/** დავალების შესრულება მოსწავლის ნაცვლად. undefined: საჭირო ხვრელი უკვე დაკავებულია. */
export function perform(t: Task, b: Bench): Bench | undefined { if (t.go) return t.go(b); if (t.part) return several(b, [t.part], t.also ?? []); if (t.wire !== undefined) return wires(b, [t.wire]); if (t.lead) return bridge(b, ...t.lead, t.also ?? []); return undefined; }
/** რომელ ხვრელებს აჩვენებს მინიშნება. */
export function targets(t: Task, b: Bench): string[] {
  const free = (h: string) => !taken(b, h); if (t.lead) { const h = kit(b).parts.find((q) => q.ref === t.lead![0])!.board[t.lead[1]][0], on = partOf(b, idOf(t.lead[0], b.project))?.board[t.lead[1]]?.[0] === h; if (!on) return free(h) ? [h] : []; const next = t.also ?? ({ 'B1|AOUT': [3, 4], 'B1|VCC': [5, 6], 'B1|GND': [7, 2], 'S1|1': [8], 'S1|2': [9, 2], 'M1|-': [17], 'BT1|+': [18] } as Record<string, number[]>)[t.lead.join('|')] ?? []; return wireHoles(b, next); }
  if (t.part) { const q = kit(b).parts.find((p) => p.ref === t.part)!, me = partOf(b, q.uuid); if (me && onTheBoard(me)) return wireHoles(b, t.also ?? ({ R1: [10, 11], R2: [2], D1: [18] } as Record<string, number[]>)[t.part] ?? []); const all = Object.values(q.board).flat(), show = all.length > 8 ? [q.board.TX[0], q.board.D12[0], q.board.VIN[0], q.board.D13[0]] : all; return all.every(free) ? show : []; }
  return t.wire !== undefined ? wireHoles(b, [t.wire]) : [];
}
const wireHoles = (b: Bench, list: number[]) => { const i = list.find((k) => !b.jumpers.some((q) => q.uuid === kit(b).jumpers[k].uuid)); if (i === undefined) return []; const j = kit(b).jumpers[i]; return [j.from, j.to].filter((h) => !taken(b, h)); };
/** პირველი შეუსრულებელი დავალება: [ნაბიჯი, დავალება]. */
export function next(v: Look): [number, number] | undefined { for (const [i, s] of plans[v.b.project].entries()) for (const [k, t] of s.tasks.entries()) if (!t.done(v)) return [i, k]; return undefined; }
export const checked = (v: Look): boolean[][] => plans[v.b.project].map((s) => s.tasks.map((t) => t.done(v)));
