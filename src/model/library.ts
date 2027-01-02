import { chipDefs } from './chips';
import { mcuDefs } from './mcu';
import { digitCurrents, DIGITS, SEGMENTS, segmentShapes } from './segments';
import type { ComponentDef, El, Limit, ParamDef, Params, PinDef, Prim, Reading } from './types';

export function eng(v: number, unit: string): string {
  if (!Number.isFinite(v)) return '—';
  if (Math.abs(v) < 1e-13) return `0 ${unit}`;
  // ფართობს პრეფიქსი არ ემატება: 0.5 mm² და არა 500 mmm²
  if (unit === 'mm²') return `${Number(v.toPrecision(3))} ${unit}`;
  const steps: [number, string][] = [[1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']];
  const [m, p] = steps.find(([s]) => Math.abs(v) >= s * 0.9995) ?? steps[steps.length - 1];
  return `${Number((v / m).toPrecision(3))} ${p}${unit}`;
}
const tight = (v: number, u: string) => eng(v, u).replace(' ', '');

const P = (key: string, label: string, unit: string, def: number, min: number, max: number, level: ParamDef['level'] = 'hobby'): ParamDef => ({ key, label, unit, default: def, min, max, level });
/** ტოლერანსი: მწარმოებლის დაშვებული გადახრა ნომინალურიდან. */
const tol = (def: number, list: number[]): ParamDef => ({ ...P('tol', 'ტოლერანსი', '%', def, list[0], list[list.length - 1]), options: list.map((value) => ({ value, label: `±${value}%` })) });
const soc = (def = 100): ParamDef => P('soc', 'დარჩენილი მუხტი', '%', def, 0, 100);
const copper = (t: number) => 1 + 0.0039 * (t - 27);
/** სტანდარტული დაცლის მრუდები: ძაბვა ნომინალურის ნაწილად და შიდა წინაღობის ზრდა. */
const LEFT = [0, 5, 10, 25, 50, 75, 90, 100];
const curves = {
  alkaline: { v: [0.5, 0.65, 0.7, 0.77, 0.83, 0.9, 0.947, 1], r: [12, 5, 3.5, 2.2, 1.6, 1.3, 1.1, 1] },
  coin: { v: [0.5, 0.82, 0.9, 0.95, 0.97, 0.98, 0.985, 1], r: [20, 7, 4, 2, 1.3, 1.1, 1, 1] },
  liion: { v: [0.75, 0.88, 0.92, 0.96, 1, 1.054, 1.095, 1.135], r: [4, 1.8, 1.4, 1.1, 1, 1, 1, 1] },
};
const along = (y: number[], x: number) => { const k = Math.max(1, LEFT.findIndex((v) => v >= x)), q = (Math.min(100, Math.max(0, x)) - LEFT[k - 1]) / (LEFT[k] - LEFT[k - 1]); return y[k - 1] + (y[k] - y[k - 1]) * q; };
/** ელემენტი: ძაბვა მუხტთან ერთად მცირდება, შიდა წინაღობა კი დაცლისასაც იზრდება და სიცივეშიც. */
const cell = (kind: keyof typeof curves, v: number, r: number, left: number, t: number): El[] => [{ k: 'V', a: '+', b: '-', v: v * along(curves[kind].v, left), r: r * along(curves[kind].r, left) * 2 ** (Math.max(0, 20 - t) / 20) }];
/** ვერტიკალური ორკონტაქტიანი სიმბოლოს კონტაქტები. */
const two = (a: [string, string, string?], b: [string, string, string?], length: number): PinDef[] => [
  { id: a[0], number: a[1], label: a[2], x: 0, y: 5.08, dir: 270, length },
  { id: b[0], number: b[1], label: b[2], x: 0, y: -5.08, dir: 90, length },
];
const G = 2.54, r3 = (v: number) => Math.round(v * 1000) / 1000;
const heat = (max: (p: Params) => number, breakAt: number, tau: number, fix: string): Limit => ({ label: 'სიმძლავრე', unit: 'W', value: (r) => Math.abs(r.power), max, breakAt, tau, fix });
const current = (pin: string, max: (p: Params) => number, breakAt: number, tau: number, fix: string): Limit => ({ label: 'დენი', unit: 'A', value: (r) => Math.abs(r.i[pin]), max, breakAt, tau, fix });
/** ელემენტის გადატვირთვა: ის ცხელდება და მწყობრიდან გამოდის. */
const drain = (breakAt: number, tau: number): Limit => ({ label: 'დენი', unit: 'A', value: (r) => Math.abs(r.i['+']), max: (p) => p.iMax, breakAt, tau, fix: 'შეამოწმეთ, წყარო მოკლედ ხომ არ არის ჩართული. დენის შესამცირებლად წრედის წინაღობა გაზარდეთ.' });
const HEADER = 'Connector_PinHeader_2.54mm:PinHeader_1x02_P2.54mm_Vertical';
/** კონტაქტი: შეკრული 50 mΩ, გახსნილი 1 GΩ. გახსნილ ღრეჩოში დაახლოებით 330 V-ზე ნაპერწკალი ჩნდება, ამას ორი დიოდი აღწერს. */
const contact = (a: string, b: string, closed: boolean): El[] => [{ k: 'R', a, b, r: closed ? 0.05 : 1e11 }, { k: 'D', a, b, is: 1e-15, n: 400, eg: 0 }, { k: 'D', a: b, b: a, is: 1e-15, n: 400, eg: 0 }];
const batteryArt: Prim[] = [
  { t: 'poly', pts: [[-2.032, 1.778], [2.032, 1.778]] }, { t: 'poly', pts: [[-1.016, 0.762], [1.016, 0.762]] }, { t: 'poly', pts: [[-2.032, -0.762], [2.032, -0.762]] }, { t: 'poly', pts: [[-1.016, -1.778], [1.016, -1.778]] },
  { t: 'poly', pts: [[1.27, 3.048], [2.286, 3.048]] }, { t: 'poly', pts: [[1.778, 3.556], [1.778, 2.54]] },
];
const volt = (r: Reading, a: string, b: string) => r.v[a] - r.v[b];

/** ფერი, ტიპური ძაბვა 20 mA-ზე, მიმდევრობითი წინაღობა, ეკრანის ფერი. */
/** წყლის დონე, რომელზეც ტივტივა კონტაქტს კრავს. */
/** სახელოსნოში საგანი HC-SR04 სენსორიდან ამდენ სანტიმეტრზე გადაადგილდება; უფრო შორს ის აღებულია. */
export const FAR = 20;
export const FLOATS = 0.42;
/** სენსორის პასუხი ტენიანობაზე: მშრალ ნიადაგში მრუდი ციცაბოა, სველში კი დამრეცი. */
export const moistCurve = (x: number) => (1 - Math.exp(-2.2 * Math.min(1, Math.max(0, x)))) / (1 - Math.exp(-2.2));
export const ledColors = [
  { label: 'წითელი', latin: 'Red', vf: 2.0, n: 1.9, rs: 2, css: '#ff2413' },
  { label: 'ყვითელი', latin: 'Yellow', vf: 2.1, n: 1.9, rs: 2, css: '#ffc400' },
  { label: 'მწვანე', latin: 'Green', vf: 2.2, n: 2.0, rs: 3, css: '#22d04a' },
  { label: 'ლურჯი', latin: 'Blue', vf: 3.2, n: 2.6, rs: 6, css: '#2a6bff' },
  { label: 'თეთრი', latin: 'White', vf: 3.2, n: 2.6, rs: 6, css: '#f4f7ff' },
];
const VT = (1.380649e-23 * 300.15) / 1.602176634e-19;
export const ledIs = (c: (typeof ledColors)[number]) => 0.02 / (Math.exp((c.vf - 0.02 * c.rs) / (c.n * VT)) - 1);

const bjtPins = (flip: 1 | -1): PinDef[] => [
  { id: 'E', number: '1', label: 'ემიტერი', x: G, y: -5.08 * flip, dir: flip === 1 ? 90 : 270, length: G },
  { id: 'B', number: '2', label: 'ბაზა', x: -5.08, y: 0, dir: 0, length: 5.715 },
  { id: 'C', number: '3', label: 'კოლექტორი', x: G, y: 5.08 * flip, dir: flip === 1 ? 270 : 90, length: G },
];
const bjtArt = (arrow: [number, number][]): Prim[] => [
  { t: 'poly', pts: [[0.635, 1.905], [0.635, -1.905]] }, { t: 'poly', pts: [[0.635, 0.635], [2.54, 2.54]] },
  { t: 'poly', pts: [[0.635, -0.635], [2.54, -2.54]] }, { t: 'poly', pts: arrow, fill: true }, { t: 'circle', c: [1.27, 0], r: 2.8194 },
];
const inline = (a: string, b: string, c: string) => ({ kind: 'rigid' as const, pins: { [a]: [[0, 0]] as [number, number][], [b]: [[G, 0]] as [number, number][], [c]: [[2 * G, 0]] as [number, number][] } });
const lightArrows: Prim[] = [
  { t: 'poly', pts: [[-3.81, 2.794], [-2.032, 1.016], [-2.032, 1.778]] }, { t: 'poly', pts: [[-2.032, 1.016], [-2.794, 1.016]] },
  { t: 'poly', pts: [[-3.81, 0.762], [-2.032, -1.016], [-2.032, -0.254]] }, { t: 'poly', pts: [[-2.032, -1.016], [-2.794, -1.016]] },
];
const arcs = [2.54, 1.27, 0, -1.27].map((y0): [number, number][] => Array.from({ length: 9 }, (_, i) => [Math.round(Math.sin((i / 8) * Math.PI) * 635) / 1000, Math.round((y0 - 0.635 + Math.cos((i / 8) * Math.PI) * 0.635) * 1000) / 1000]));

/** თერმისტორის წინაღობა t °C-ზე. */
export const ntc = (r25: number, beta: number, t: number) => r25 * Math.exp(beta * (1 / (t + 273.15) - 1 / 298.15));

const defs: ComponentDef[] = [
  {
    id: 'supply', article: 'psu', name: 'კვების ბლოკი', refPrefix: 'V', group: 'წყაროები', basic: true,
    description: {
      child: 'კვების ბლოკი წრედში მუხტებს ამოძრავებს, ისევე როგორც ტუმბო მილში წყალს. წითელი სადენი პლიუსია, შავი კი მინუსი.',
      hobby: 'ლაბორატორიული კვების ბლოკი დაყენებულ ძაბვას ინარჩუნებს. თუ წრედი დაყენებულ ზღვარზე მეტ დენს მოითხოვს, ბლოკი ძაბვას ავტომატურად ამცირებს.',
      pro: 'CV/CC წყარო. დენის ზღვრამდე გამოსავალზე მუდმივი ძაბვაა, შიდა წინაღობით 10 mΩ, ზღვარზე კი დენი მუდმივია. საპირისპირო მიმართულების დენი შეზღუდული არ არის.',
    },
    params: [P('voltage', 'ძაბვა', 'V', 5, 0, 30, 'child'), P('current', 'დენის შეზღუდვა', 'A', 0.5, 0.001, 3)],
    pins: two(['+', '1', 'პლიუსი'], ['-', '2', 'მინუსი'], 4.318),
    graphics: [
      { t: 'poly', pts: [[-2.032, 0.762], [2.032, 0.762]] }, { t: 'poly', pts: [[-1.016, -0.762], [1.016, -0.762]] },
      { t: 'poly', pts: [[1.27, 2.54], [2.286, 2.54]] }, { t: 'poly', pts: [[1.778, 3.048], [1.778, 2.032]] },
    ],
    footprint: 'Connector_PinHeader_2.54mm:PinHeader_1x02_P2.54mm_Vertical', trust: 'typical', source: 'ზოგადი ლაბორატორიული კვების ბლოკი',
    place: { kind: 'leads' }, limits: [], valueText: (p) => tight(p.voltage, 'V'),
    elements: (p) => [{ k: 'V', a: '+', b: '-', v: p.voltage, r: 0.01, lim: p.current }],
  },
  {
    id: 'cell-aa', article: 'battery', name: 'AA ელემენტები', refPrefix: 'BT', group: 'წყაროები', basic: true,
    description: {
      child: 'ეს ჩვეულებრივი ელემენტებია, რომლებიც ტელევიზორის პულტშიც გამოიყენება. თითოეულის ძაბვა 1,5 V-ია, მიმდევრობით ჩართვისას კი ძაბვები იკრიბება.',
      hobby: 'ბუდეში ერთიდან ოთხამდე AA ელემენტია მიმდევრობით შეერთებული. ელემენტი დენს თავად არ ზღუდავს, ამიტომ მოკლე ჩართვა საშიშია.',
      pro: 'ძაბვის წყარო შიდა წინაღობით. ძაბვა და შიდა წინაღობა დარჩენილ მუხტზეა დამოკიდებული. დაცლა დროთა განმავლობაში მხოლოდ მაშინ ითვლება, როდესაც ის რეალურ პირობებში ჩართულია.',
    },
    params: [{ ...P('count', 'რამდენი ელემენტია', '', 2, 1, 4, 'child'), options: [1, 2, 3, 4].map((value) => ({ value, label: `${value} (${value * 1.5} V)` })) }, P('voltage', 'ერთი ელემენტის ძაბვა', 'V', 1.5, 0.8, 1.7), P('capacity', 'ტევადობა', 'Ah', 2.5, 0.1, 5), soc(), P('rInt', 'ერთი ელემენტის შიდა წინაღობა', 'Ω', 0.2, 0.01, 5, 'pro'), P('iMax', 'მაქსიმალური დენი', 'A', 1, 0.01, 10, 'pro')],
    pins: two(['+', '1', 'პლიუსი'], ['-', '2', 'მინუსი'], 3.302), graphics: batteryArt,
    footprint: HEADER, trust: 'typical', source: 'ტიპური ტუტე ელემენტი; შიდა წინაღობა სავარაუდოა', place: { kind: 'leads' }, limits: [drain(4, 6)],
    valueText: (p) => `${p.count}xAA ${tight(p.count * p.voltage, 'V')}`, elements: (p, _, t) => cell('alkaline', p.count * p.voltage, p.count * p.rInt, p.soc, t),
  },
  {
    id: 'battery-9v', article: 'battery', name: '9 V ბატარეა', refPrefix: 'BT', group: 'წყაროები', basic: true,
    description: {
      child: 'ეს ოთხკუთხა ბატარეაა, რომლის კორპუსშიც ექვსი მცირე ელემენტია მიმდევრობით შეერთებული: 6 · 1,5 V = 9 V.',
      hobby: '9 V ბატარეა მცირე დენის წრედებში გამოიყენება. მისი შიდა წინაღობა საკმაოდ დიდია, ამიტომ დატვირთვისას ძაბვა შესამჩნევად ეცემა.',
      pro: 'ძაბვის წყარო შიდა წინაღობით. ძაბვა და შიდა წინაღობა დარჩენილ მუხტზეა დამოკიდებული. დაცლა დროთა განმავლობაში მხოლოდ მაშინ ითვლება, როდესაც ის რეალურ პირობებში ჩართულია.',
    },
    params: [P('voltage', 'ძაბვა', 'V', 9, 5, 9.8), P('capacity', 'ტევადობა', 'Ah', 0.5, 0.05, 1.5), soc(), P('rInt', 'შიდა წინაღობა', 'Ω', 1.7, 0.1, 50, 'pro'), P('iMax', 'მაქსიმალური დენი', 'A', 0.3, 0.01, 5, 'pro')],
    pins: two(['+', '1', 'პლიუსი'], ['-', '2', 'მინუსი'], 3.302), graphics: batteryArt,
    footprint: HEADER, trust: 'typical', source: 'ტიპური ტუტე ბატარეა; შიდა წინაღობა სავარაუდოა', place: { kind: 'leads' }, limits: [drain(8, 6)],
    valueText: (p) => tight(p.voltage, 'V'), elements: (p, _, t) => cell('alkaline', p.voltage, p.rInt, p.soc, t),
  },
  {
    id: 'cell-coin', article: 'battery', name: 'ღილაკიანი ელემენტი CR2032', refPrefix: 'BT', group: 'წყაროები',
    description: {
      child: 'ეს მონეტის ფორმის ელემენტია, რომელიც საათებსა და სათამაშოებში გამოიყენება. პატარა ბავშვს ის არ უნდა მოხვდეს, რადგან გადაყლაპვა ძალიან საშიშია!',
      hobby: 'ლითიუმის 3 V ელემენტი მხოლოდ მცირე დენის წრედებში გამოიყენება, რადგან რამდენიმე მილიამპერზე მეტი დენის დროს მისი ძაბვა სწრაფად ეცემა.',
      pro: 'ძაბვის წყარო შიდა წინაღობით, რომელიც დაცლისას მნიშვნელოვნად იზრდება. დაცლა დროთა განმავლობაში მხოლოდ მაშინ ითვლება, როდესაც ის რეალურ პირობებში ჩართულია.',
    },
    params: [P('voltage', 'ძაბვა', 'V', 3, 2, 3.3), P('capacity', 'ტევადობა', 'Ah', 0.22, 0.02, 0.3), soc(), P('rInt', 'შიდა წინაღობა', 'Ω', 15, 1, 500, 'pro'), P('iMax', 'მაქსიმალური დენი', 'A', 0.015, 0.001, 0.1, 'pro')],
    pins: two(['+', '1', 'პლიუსი'], ['-', '2', 'მინუსი'], 3.302), graphics: batteryArt,
    footprint: 'Battery:BatteryHolder_Keystone_3034_1x20mm', trust: 'typical', source: 'ტიპური CR2032; შიდა წინაღობა სავარაუდოა', place: { kind: 'leads' }, limits: [drain(10, 10)],
    valueText: () => 'CR2032', elements: (p, _, t) => cell('coin', p.voltage, p.rInt, p.soc, t),
  },
  {
    id: 'cell-liion', article: 'liion', name: 'ლითიუმ-იონის აკუმულატორი', refPrefix: 'BT', group: 'წყაროები',
    description: {
      child: 'ეს ელემენტი მრავალჯერ იმუხტება. ის ტელეფონებსა და ელექტრომობილებში გამოიყენება.',
      hobby: '18650 ზომის აკუმულატორის ძაბვა 3,7 V-ია. მას ძალიან დიდი დენის გაცემა შეუძლია, ამიტომ მოკლე ჩართვამ შეიძლება ხანძარი გამოიწვიოს.',
      pro: 'ძაბვის წყარო შიდა წინაღობით. მითითებული ძაბვა ნახევრად დამუხტულ აკუმულატორს შეესაბამება, სრულად დამუხტულზე კი ის დაახლოებით 13%-ით მეტია. დაცვის სქემა გათვალისწინებული არ არის.',
    },
    params: [P('voltage', 'ძაბვა', 'V', 3.7, 2.8, 4.2), P('capacity', 'ტევადობა', 'Ah', 2.5, 0.1, 5), soc(50), P('rInt', 'შიდა წინაღობა', 'Ω', 0.05, 0.005, 1, 'pro'), P('iMax', 'მაქსიმალური დენი', 'A', 5, 0.1, 30, 'pro')],
    pins: two(['+', '1', 'პლიუსი'], ['-', '2', 'მინუსი'], 3.302), graphics: batteryArt,
    footprint: 'Battery:BatteryHolder_Keystone_1042_1x18650', trust: 'typical', source: 'ტიპური 18650; შიდა წინაღობა სავარაუდოა', place: { kind: 'leads' }, limits: [drain(3, 4)],
    valueText: (p) => `18650 ${tight(p.voltage, 'V')}`, elements: (p, _, t) => cell('liion', p.voltage, p.rInt, p.soc, t),
  },
  {
    id: 'generator', article: 'siggen', name: 'სიგნალის გენერატორი', refPrefix: 'G', group: 'წყაროები',
    description: {
      child: 'გენერატორი ისეთი წყაროა, რომლის ძაბვაც დროში განუწყვეტლივ იცვლება, ხან იზრდება, ხან კი მცირდება.',
      hobby: 'გენერატორი სინუსოიდურ, მართკუთხა ან სამკუთხა ძაბვას ქმნის, რომლის სიხშირეს, ამპლიტუდასა და მუდმივ დონეს თავად აყენებთ.',
      pro: 'გამოსავალი წინაღობა 50 Ω-ია, გამოსავალი კი იზოლირებულია. დაყენებული ამპლიტუდა უდატვირთო გამოსავალს შეესაბამება, 50 Ω დატვირთვაზე კი ის ორჯერ მცირდება.',
    },
    params: [{ ...P('shape', 'ფორმა', '', 0, 0, 2, 'child'), options: [{ value: 0, label: 'სინუსოიდური' }, { value: 1, label: 'მართკუთხა' }, { value: 2, label: 'სამკუთხა' }] }, P('frequency', 'სიხშირე', 'Hz', 50, 0.1, 100000, 'child'), P('amplitude', 'ამპლიტუდა', 'V', 5, 0, 10, 'child'), P('offset', 'მუდმივი დონე', 'V', 0, -10, 10), P('duty', 'შევსების კოეფიციენტი', '', 0.5, 0.05, 0.95, 'pro')],
    pins: two(['+', '1', 'გამოსავალი'], ['-', '2', 'საერთო'], 2.54),
    graphics: [{ t: 'circle', c: [0, 0], r: 2.54 }, { t: 'poly', pts: Array.from({ length: 17 }, (_, i): [number, number] => [Math.round((-1.6 + i * 0.2) * 1000) / 1000, Math.round(Math.sin((i / 8) * Math.PI) * 900) / 1000]) }],
    footprint: HEADER, trust: 'typical', source: 'ზოგადი ფუნქციური გენერატორი', place: { kind: 'leads' }, limits: [],
    valueText: (p) => `${['SIN', 'SQR', 'TRI'][p.shape]} ${tight(p.frequency, 'Hz')}`,
    elements: (p) => [{ k: 'V', a: '+', b: '-', v: p.offset, r: 50, wave: { shape: p.shape, f: p.frequency, amp: p.amplitude, duty: p.duty } }],
  },
  {
    id: 'resistor', article: 'resistance', name: 'რეზისტორი', refPrefix: 'R', group: 'პასიური', basic: true,
    description: {
      child: 'რეზისტორი მუხტების მოძრაობას ეწინააღმდეგება, რის გამოც წრედში დენი მცირდება.',
      hobby: 'რეზისტორი წრედში დენს ზღუდავს, მაგალითად, შუქდიოდს გადაწვისგან იცავს. მისი წინაღობა ფერადი რგოლებით არის აღნიშნული.',
      pro: 'წრფივი წინაღობა, რომელიც ტემპერატურასთან ერთად იცვლება: R = R₂₇(1 + TCR · ΔT). ტოლერანსი მხოლოდ მაშინ მოქმედებს, როდესაც ის რეალურ პირობებში ჩართულია.',
    },
    params: [{ ...P('resistance', 'წინაღობა', 'Ω', 330, 0.1, 1e8, 'child'), spread: 'tol' }, P('power', 'ნომინალური სიმძლავრე', 'W', 0.25, 0.05, 50), tol(5, [0.1, 1, 2, 5, 10]), P('tcr', 'ტემპერატურული კოეფიციენტი', 'ppm/K', 200, -2000, 5000, 'pro')],
    pins: two(['1', '1'], ['2', '2'], 2.54), graphics: [{ t: 'rect', a: [-1.016, 2.54], b: [1.016, -2.54] }],
    footprint: 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal', trust: 'typical', source: 'ზოგადი, ფეხებიანი რეზისტორი',
    place: { kind: 'flex', pins: ['1', '2'], span: 4 * G, min: 3.9 * G, max: 14 * G },
    limits: [heat((p) => p.power, 3, 4, 'წინაღობა გაზარდეთ ან უფრო დიდი სიმძლავრის რეზისტორი აირჩიეთ.')],
    valueText: (p) => tight(p.resistance, 'Ω'), elements: (p, _, t) => [{ k: 'R', a: '1', b: '2', r: p.resistance * Math.max(0.05, 1 + p.tcr * 1e-6 * (t - 27)) }],
  },
  {
    id: 'potentiometer', article: 'rheostat', name: 'ცვლადი წინაღობა', refPrefix: 'RV', group: 'პასიური', basic: true,
    description: {
      child: 'სახელურის ტრიალისას ამ კომპონენტის წინაღობა იცვლება. ის ხმის რეგულატორშიც გამოიყენება.',
      hobby: 'კომპონენტს სამი ფეხი აქვს. განაპირა ფეხებს შორის წინაღობა უცვლელია, შუა ფეხი კი მცოც კონტაქტს უკავშირდება, რომელიც გამტარ შრეზე გადაადგილდება.',
      pro: 'წრფივი პოტენციომეტრი, რომლის ბოლოებთან 1 Ω ნარჩენი წინაღობაა.',
    },
    params: [{ ...P('resistance', 'სრული წინაღობა', 'Ω', 10000, 10, 1e7, 'child'), spread: 20 }, P('power', 'ნომინალური სიმძლავრე', 'W', 0.5, 0.05, 5)],
    pins: [
      { id: '1', number: '1', label: 'უძრავი ფეხი 1', x: 0, y: 5.08, dir: 270, length: 2.54 }, { id: 'W', number: '2', label: 'მცოცი კონტაქტი', x: 5.08, y: 0, dir: 180, length: 2.54 },
      { id: '2', number: '3', label: 'უძრავი ფეხი 2', x: 0, y: -5.08, dir: 90, length: 2.54 },
    ],
    graphics: [{ t: 'rect', a: [-1.016, 2.54], b: [1.016, -2.54] }, { t: 'poly', pts: [[2.54, 0], [1.27, 0]] }, { t: 'poly', pts: [[1.016, 0], [2.032, 0.508], [2.032, -0.508], [1.016, 0]], fill: true }],
    footprint: 'Potentiometer_THT:Potentiometer_Bourns_3296W_Vertical', trust: 'typical', source: 'ზოგადი წრფივი პოტენციომეტრი',
    place: inline('1', 'W', '2'), control: { kind: 'slider', label: 'სახელური', min: 0, max: 1, default: 0.5, text: (v) => `${Math.round(v * 100)}%` },
    limits: [heat((p) => p.power, 3, 4, 'წრედში მიმდევრობით რეზისტორი დაამატეთ.')], valueText: (p) => tight(p.resistance, 'Ω'),
    elements: (p, c) => [{ k: 'R', a: '1', b: 'W', r: 1 + p.resistance * c }, { k: 'R', a: 'W', b: '2', r: 1 + p.resistance * (1 - c) }],
  },
  {
    id: 'photoresistor', article: 'photo', name: 'ფოტორეზისტორი', refPrefix: 'R', group: 'პასიური', basic: true,
    description: {
      child: 'ფოტორეზისტორი სინათლეზე რეაგირებს: რაც უფრო ძლიერია განათება, ის დენს მით უკეთ ატარებს.',
      hobby: 'განათების ზრდისას ფოტორეზისტორის წინაღობა მცირდება. ის ღამის ნათურებსა და სინათლის სენსორებში გამოიყენება.',
      pro: 'R = R₁₀ · (E / 10 lx)^−γ, სადაც R₁₀ არის წინაღობა 10 lx განათების დროს.',
    },
    params: [{ ...P('r10', 'წინაღობა 10 lx-ზე', 'Ω', 10000, 100, 1e6, 'child'), spread: 30 }, P('gamma', 'γ', '', 0.7, 0.3, 1.2, 'pro'), P('power', 'ნომინალური სიმძლავრე', 'W', 0.1, 0.02, 1)],
    pins: two(['1', '1'], ['2', '2'], 2.54), graphics: [{ t: 'rect', a: [-1.016, 2.54], b: [1.016, -2.54] }, ...lightArrows],
    footprint: 'OptoDevice:R_LDR_5.1x4.3mm_P3.4mm_Vertical', trust: 'typical', source: 'ტიპური CdS ფოტორეზისტორი',
    place: { kind: 'flex', pins: ['1', '2'], span: 2 * G, min: G, max: 6 * G },
    control: { kind: 'slider', label: 'განათება', min: -1, max: 4, default: 2, text: (v) => eng(10 ** v, 'lx') },
    limits: [heat((p) => p.power, 3, 3, 'წრედში მიმდევრობით რეზისტორი დაამატეთ.')], valueText: (p) => `LDR ${tight(p.r10, 'Ω')}`,
    elements: (p, c) => [{ k: 'R', a: '1', b: '2', r: p.r10 * (10 ** c / 10) ** -p.gamma }],
  },
  {
    id: 'lamp', article: 'lamp', name: 'ვარვარა ნათურა', refPrefix: 'LA', group: 'პასიური',
    description: {
      child: 'ნათურაში დენი წვრილ ძაფს ისე ახურებს, რომ ის ანათებს.',
      hobby: 'E10 ვაზნის ნათურა 6 V-ზე და 0,3 A-ზეა გათვლილი. ცივი ძაფის წინაღობა ათჯერ ნაკლებია, ამიტომ ჩართვის წამს დენი დიდია.',
      pro: 'R = Rₙ(T/2400 K)^1,2. ძაფი ენერგიას გამოსხივებით გასცემს, მისი თბური დროის მუდმივა კი დაახლოებით 50 ms-ია.',
    },
    params: [P('voltage', 'ნომინალური ძაბვა', 'V', 6, 1, 24, 'child'), P('current', 'ნომინალური დენი', 'A', 0.3, 0.01, 2, 'child')],
    pins: two(['1', '1'], ['2', '2'], 2.54), graphics: [{ t: 'circle', c: [0, 0], r: 2.54 }, { t: 'poly', pts: [[-1.796, 1.796], [1.796, -1.796]] }, { t: 'poly', pts: [[-1.796, -1.796], [1.796, 1.796]] }],
    footprint: HEADER, trust: 'typical', source: 'ტიპური E10 ნათურა, 6 V, 0,3 A',
    place: { kind: 'flex', pins: ['1', '2'], span: 4 * G, min: 3.9 * G, max: 14 * G },
    limits: [heat((p) => p.voltage * p.current, 1.9, 2.5, 'ძაბვა ნომინალურამდე შეამცირეთ ან მეტ ძაბვაზე გათვლილი ნათურა აირჩიეთ.')], valueText: (p) => `${tight(p.voltage, 'V')} ${tight(p.current, 'A')}`,
    elements: (p, _, t) => [{ k: 'F', a: '1', b: '2', u: p.voltage, i: p.current, ta: t + 273.15 }],
  },
  {
    id: 'thermistor', article: 'thermistor', name: 'თერმისტორი', refPrefix: 'TH', group: 'პასიური',
    description: {
      child: 'თერმისტორი ტემპერატურაზე რეაგირებს: რაც უფრო თბილა, ის დენს მით უკეთ ატარებს.',
      hobby: 'გათბობისას თერმისტორის წინაღობა მცირდება. ის თერმომეტრებსა და 3D პრინტერებში გამოიყენება.',
      pro: 'NTC, R = R₂₅ · exp(B(1/T − 1/298,15 K)). საკუთარი დენით გათბობა გათვალისწინებული არ არის.',
    },
    params: [{ ...P('r25', 'წინაღობა 25 °C-ზე', 'Ω', 10000, 10, 1e6, 'child'), spread: 5 }, P('beta', 'მუდმივა B', 'K', 3950, 1500, 6000, 'pro'), P('power', 'ნომინალური სიმძლავრე', 'W', 0.05, 0.005, 1)],
    pins: two(['1', '1'], ['2', '2'], 2.54), graphics: [{ t: 'rect', a: [-1.016, 2.54], b: [1.016, -2.54] }, { t: 'poly', pts: [[-2.54, 3.302], [-2.54, 2.032], [2.54, -2.032]] }],
    footprint: 'Capacitor_THT:C_Disc_D3.0mm_W2.0mm_P2.50mm', trust: 'typical', source: 'ტიპური 10 kΩ NTC, B = 3950 K',
    place: { kind: 'flex', pins: ['1', '2'], span: 2 * G, min: G, max: 6 * G },
    control: { kind: 'slider', label: 'ტემპერატურა', min: -20, max: 120, default: 25, text: (v) => `${Math.round(v)} °C` },
    limits: [heat((p) => p.power, 3, 3, 'წრედში მიმდევრობით რეზისტორი დაამატეთ.')], valueText: (p) => `NTC ${tight(p.r25, 'Ω')}`,
    elements: (p, c) => [{ k: 'R', a: '1', b: '2', r: ntc(p.r25, p.beta, c) }],
  },
  {
    id: 'capacitor', article: 'captypes', name: 'კერამიკული კონდენსატორი', refPrefix: 'C', group: 'პასიური',
    description: {
      child: 'კერამიკული კონდენსატორი მცირე მუხტს აგროვებს და მას ძალიან სწრაფად გასცემს.',
      hobby: 'კერამიკული კონდენსატორის ტევადობა მცირეა, ფეხებს კი პოლარობა არ აქვს. ის ხშირად კვების ხელშეშლების შესამცირებლად გამოიყენება.',
      pro: 'ტევადობა მცირე ეკვივალენტური წინაღობით (ESR). ტევადობის ძაბვაზე დამოკიდებულება გათვალისწინებული არ არის.',
    },
    params: [{ ...P('capacitance', 'ტევადობა', 'F', 1e-7, 1e-12, 1e-4, 'child'), spread: 'tol' }, P('esr', 'ESR', 'Ω', 0.05, 1e-3, 100, 'pro'), P('vMax', 'ზღვრული ძაბვა', 'V', 50, 5, 1000), tol(10, [1, 5, 10, 20])],
    pins: two(['1', '1'], ['2', '2'], 4.318), graphics: [{ t: 'poly', pts: [[-2.032, 0.762], [2.032, 0.762]] }, { t: 'poly', pts: [[-2.032, -0.762], [2.032, -0.762]] }],
    footprint: 'Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P5.00mm', trust: 'typical', source: 'ESR სავარაუდოა',
    place: { kind: 'flex', pins: ['1', '2'], span: 2 * G, min: G, max: 5 * G },
    limits: [{ label: 'ძაბვა', unit: 'V', value: (r) => Math.abs(volt(r, '1', '2')), max: (p) => p.vMax, breakAt: 1.5, tau: 0.5, fix: 'უფრო მაღალი ზღვრული ძაბვის კონდენსატორი აირჩიეთ.' }],
    valueText: (p) => tight(p.capacitance, 'F'), elements: (p) => [{ k: 'C', a: '1', b: '2', c: p.capacitance, esr: p.esr }],
  },
  {
    id: 'capacitor-pol', article: 'captypes', name: 'ელექტროლიტური კონდენსატორი', refPrefix: 'C', group: 'პასიური', basic: true,
    description: {
      child: 'ელექტროლიტური კონდენსატორი დიდ მუხტს აგროვებს და შემდეგ მას წრედს გადასცემს. პლიუსი და მინუსი ერთმანეთში არ უნდა აგვერიოს!',
      hobby: 'ელექტროლიტური კონდენსატორის ტევადობა დიდია. მინუსის ფეხი კორპუსზე ღია ფერის ზოლით არის მონიშნული.',
      pro: 'ტევადობა ეკვივალენტური მიმდევრობითი წინაღობით (ESR). გაჟონვის დენი გათვალისწინებული არ არის.',
    },
    params: [{ ...P('capacitance', 'ტევადობა', 'F', 1e-4, 1e-7, 1, 'child'), spread: 'tol' }, P('esr', 'ESR', 'Ω', 0.5, 1e-3, 100, 'pro'), P('vMax', 'ზღვრული ძაბვა', 'V', 16, 2, 500), tol(20, [10, 20, 50])],
    pins: two(['+', '1', 'პლიუსი'], ['-', '2', 'მინუსი'], 4.064),
    graphics: [
      { t: 'rect', a: [-2.286, 1.016], b: [2.286, 0.508] }, { t: 'rect', a: [-2.286, -0.508], b: [2.286, -1.016] },
      { t: 'poly', pts: [[-2.286, 2.286], [-1.27, 2.286]] }, { t: 'poly', pts: [[-1.778, 2.794], [-1.778, 1.778]] },
    ],
    footprint: 'Capacitor_THT:CP_Radial_D6.3mm_P2.50mm', trust: 'typical', source: 'ESR სავარაუდოა',
    place: { kind: 'flex', pins: ['+', '-'], span: G, min: G, max: 4 * G },
    limits: [
      { label: 'ძაბვა', unit: 'V', value: (r) => Math.max(0, volt(r, '+', '-')), max: (p) => p.vMax, breakAt: 1.3, tau: 1, fix: 'უფრო მაღალი ზღვრული ძაბვის კონდენსატორი აირჩიეთ.' },
      { label: 'შებრუნებული ძაბვა', unit: 'V', value: (r) => Math.max(0, volt(r, '-', '+')), max: () => 1, breakAt: 1.5, tau: 1, fix: 'კონდენსატორი შემოაბრუნეთ: პლიუსის ფეხი უფრო მაღალ პოტენციალზე უნდა იყოს.' },
    ],
    valueText: (p) => tight(p.capacitance, 'F'), elements: (p) => [{ k: 'C', a: '+', b: '-', c: p.capacitance, esr: p.esr }],
  },
  {
    id: 'inductor', article: 'coil', name: 'კოჭა', refPrefix: 'L', group: 'პასიური',
    description: {
      child: 'კოჭა დახვეული სადენია, რომელიც დენის უეცარ ცვლილებას ეწინააღმდეგება.',
      hobby: 'კოჭა ენერგიას მაგნიტურ ველში აგროვებს. დენის უეცრად გაწყვეტისას მის ბოლოებზე მაღალი ძაბვა აღიძვრება.',
      pro: 'ინდუქტივობა მავთულის წინაღობით (DCR). გულარის გაჯერება გათვალისწინებული არ არის.',
    },
    params: [{ ...P('inductance', 'ინდუქტივობა', 'H', 1e-3, 1e-7, 10, 'child'), spread: 'tol' }, P('dcr', 'კოჭის მავთულის წინაღობა', 'Ω', 5, 1e-3, 1e4, 'pro'), P('iMax', 'მაქსიმალური დენი', 'A', 0.2, 1e-3, 20), tol(10, [2, 5, 10, 20])],
    pins: two(['1', '1'], ['2', '2'], 2.54), graphics: arcs.map((pts) => ({ t: 'poly', pts })),
    footprint: 'Inductor_THT:L_Axial_L7.0mm_D3.3mm_P10.16mm_Horizontal_Fastron_MICC', trust: 'typical', source: 'ზოგადი აქსიალური კოჭა',
    place: { kind: 'flex', pins: ['1', '2'], span: 4 * G, min: 3.9 * G, max: 14 * G },
    limits: [current('1', (p) => p.iMax, 3, 3, 'წრედში მიმდევრობით რეზისტორი დაამატეთ.')], valueText: (p) => tight(p.inductance, 'H'),
    elements: (p, _, t) => [{ k: 'L', a: '1', b: '2', l: p.inductance, dcr: p.dcr * copper(t) }],
  },
  {
    id: 'speaker', article: 'speaker', name: 'დინამიკი', refPrefix: 'LS', group: 'ბგერა',
    description: {
      child: 'დინამიკი დენს ხმად გარდაქმნის: კოჭა მაგნიტის ველში ირხევა და ჰაერს არხევს.',
      hobby: '8 Ω წინაღობის მცირე დინამიკი. მუდმივი დენი მას არ უნდა მიაწოდოთ, რადგან ხმა არ გამოვა, კოჭა კი გაცხელდება.',
      pro: 'კოჭის წინაღობა და ინდუქტივობა. მექანიკური რეზონანსი გათვალისწინებული არ არის.',
    },
    params: [P('resistance', 'კოჭის წინაღობა', 'Ω', 8, 2, 200, 'child'), P('inductance', 'კოჭის ინდუქტივობა', 'H', 1e-4, 1e-6, 0.01, 'pro'), P('power', 'ნომინალური სიმძლავრე', 'W', 0.25, 0.05, 100)],
    pins: two(['1', '1'], ['2', '2'], 3.81), graphics: [{ t: 'rect', a: [-1.27, 1.27], b: [0.508, -1.27] }, { t: 'poly', pts: [[0.508, 1.27], [2.54, 3.302], [2.54, -3.302], [0.508, -1.27]] }],
    footprint: HEADER, trust: 'typical', source: 'ტიპური 8 Ω, 0,25 W დინამიკი', place: { kind: 'flex', pins: ['1', '2'], span: 4 * G, min: 3.9 * G, max: 14 * G },
    limits: [heat((p) => p.power, 2, 3, 'წრედში მიმდევრობით რეზისტორი დაამატეთ ან ძაბვა შეამცირეთ.')], valueText: (p) => tight(p.resistance, 'Ω'),
    elements: (p, _, t) => [{ k: 'L', a: '1', b: '2', l: p.inductance, dcr: p.resistance * copper(t) }],
  },
  {
    id: 'microphone', article: 'microphone', name: 'მიკროფონი', refPrefix: 'MK', group: 'ბგერა',
    description: {
      child: 'მიკროფონი ხმას დენის ცვლილებად გარდაქმნის.',
      hobby: 'ელექტრეტულ მიკროფონს კვება რეზისტორის გავლით მიეწოდება, მისი სიგნალი კი რამდენიმე მილივოლტია.',
      pro: '0,25 mA დენის წყარო, რომლის დენსაც ბგერის წნევა ცვლის. მგრძნობელობა 2,2 kΩ დატვირთვის დროს −40 dBV/Pa-ია. ბგერა სინუსოიდურია.',
    },
    params: [P('frequency', 'ბგერის სიხშირე', 'Hz', 440, 20, 20000, 'child'), P('iBias', 'მოხმარებული დენი', 'A', 2.5e-4, 5e-5, 1e-3, 'pro')],
    pins: two(['+', '1', 'პლიუსი'], ['-', '2', 'მინუსი'], 2.54), graphics: [{ t: 'circle', c: [0, 0], r: 2.54 }, { t: 'poly', pts: [[-2.54, 2.54], [-2.54, -2.54]] }, { t: 'poly', pts: [[0.762, 3.556], [1.778, 3.556]] }, { t: 'poly', pts: [[1.27, 4.064], [1.27, 3.048]] }],
    footprint: 'Sensor_Audio:POM-2244P-C3310-2-R', trust: 'typical', source: 'ტიპური ელექტრეტული კაფსულა', place: { kind: 'flex', pins: ['+', '-'], span: G, min: G, max: 4 * G },
    control: { kind: 'slider', label: 'ხმამაღლობა', min: 40, max: 110, default: 80, text: (v) => `${Math.round(v)} dB` },
    limits: [{ label: 'ძაბვა', unit: 'V', value: (r) => Math.abs(volt(r, '+', '-')), max: () => 10, breakAt: 1.3, tau: 0.5, fix: 'მიკროფონთან მიმდევრობით 2,2 kΩ რეზისტორი ჩართეთ და კვების ძაბვა შეამცირეთ.' }],
    valueText: () => 'Electret',
    // ველის ტრანზისტორი კაფსულის შიგნით: 94 dB (1 Pa) 2.2 kΩ-ზე 10 mV მოქმედ ძაბვას იძლევა
    elements: (p, c) => [{ k: 'V', a: '_g', b: '-', v: 0, r: 1000, wave: { shape: 0, f: p.frequency, amp: (0.01 * Math.SQRT2 * 10 ** ((c - 94) / 20)) / (2 * p.iBias * 2200), duty: 0.5 } }, { k: 'M', d: '+', g: '_g', s: '-', vto: -1, kp: 2 * p.iBias, lambda: 0.005 }],
  },
  {
    id: 'led', article: 'led', name: 'შუქდიოდი', refPrefix: 'D', group: 'ნახევარგამტარი', basic: true,
    description: {
      child: 'შუქდიოდი მცირე ნათურაა, რომელიც დენს მხოლოდ ერთი მიმართულებით ატარებს. გრძელი ფეხი პლიუსია.',
      hobby: 'შუქდიოდი მხოლოდ პირდაპირი ჩართვისას ანათებს. დენის შემზღუდველი რეზისტორის გარეშე ის იწვის.',
      pro: 'შოკლის მოდელი მიმდევრობითი წინაღობით, რომელიც 20 mA დენის დროს ტიპურ ძაბვას შეესაბამება.',
    },
    params: [{ ...P('color', 'ფერი', '', 0, 0, ledColors.length - 1, 'child'), options: ledColors.map((c, value) => ({ value, label: c.label })) }, P('iMax', 'მაქსიმალური დენი', 'A', 0.02, 1e-3, 1)],
    pins: two(['A', '2', 'ანოდი (+)'], ['K', '1', 'კათოდი (−)'], 3.81),
    graphics: [
      { t: 'poly', pts: [[-1.27, 1.27], [1.27, 1.27], [0, -1.27], [-1.27, 1.27]], fill: true }, { t: 'poly', pts: [[-1.27, -1.27], [1.27, -1.27]] },
      { t: 'poly', pts: [[1.905, 0.508], [3.429, -1.016], [2.667, -1.016]] }, { t: 'poly', pts: [[3.429, -1.016], [3.429, -0.254]] },
      { t: 'poly', pts: [[1.905, 1.905], [3.429, 0.381], [2.667, 0.381]] }, { t: 'poly', pts: [[3.429, 0.381], [3.429, 1.143]] },
    ],
    footprint: 'LED_THT:LED_D5.0mm', trust: 'typical', source: 'შერჩეულია ტიპურ ძაბვაზე 20 mA-ის დროს',
    place: { kind: 'flex', pins: ['A', 'K'], span: G, min: G, max: 4 * G },
    limits: [
      current('A', (p) => p.iMax, 3, 0.15, 'შუქდიოდთან მიმდევრობით რეზისტორი ჩართეთ, მაგალითად 330 Ω.'),
      { label: 'შებრუნებული ძაბვა', unit: 'V', value: (r) => Math.max(0, volt(r, 'K', 'A')), max: () => 5, breakAt: 1.6, tau: 0.5, fix: 'შუქდიოდი შემოაბრუნეთ.' },
    ],
    valueText: (p) => `LED ${ledColors[p.color].latin}`,
    elements: (p) => { const c = ledColors[p.color]; return [{ k: 'D', a: 'A', b: '_j', is: ledIs(c), n: c.n, eg: c.vf + 0.5 }, { k: 'R', a: '_j', b: 'K', r: c.rs }]; },
  },
  {
    id: 'sevenseg', article: 'decoders', name: '7-სეგმენტიანი ინდიკატორი', refPrefix: 'DS', group: 'ნახევარგამტარი', named: true,
    description: {
      child: 'ინდიკატორი შვიდი მანათობელი ხაზით ნებისმიერ ციფრს წერს.',
      hobby: 'რვა შუქდიოდს ერთი საერთო ფეხი აქვს. საერთო კათოდიანი ინდიკატორის COM ფეხი მინუსს უერთდება, საერთო ანოდიანისა კი პლიუსს. ყოველ სეგმენტს საკუთარი რეზისტორი სჭირდება.',
      pro: '5161AS (საერთო კათოდი) ან 5161BS (საერთო ანოდი). ყოველი სეგმენტი შოკლის მოდელია მიმდევრობითი წინაღობით. მე-3 და მე-8 ფეხი კორპუსის შიგნით შეერთებულია.',
    },
    params: [{ ...P('type', 'საერთო ფეხი', '', 0, 0, 1, 'child'), options: [{ value: 0, label: 'კათოდი (−)' }, { value: 1, label: 'ანოდი (+)' }] }, { ...P('color', 'ფერი', '', 0, 0, ledColors.length - 1, 'child'), options: ledColors.map((c, value) => ({ value, label: c.label })) }, P('iMax', 'სეგმენტის მაქსიმალური დენი', 'A', 0.02, 1e-3, 1)],
    pins: [...SEGMENTS.map((s, i): PinDef => ({ id: s, number: { a: '7', b: '6', c: '4', d: '2', e: '1', f: '9', g: '10', dp: '5' }[s], ...(s === 'dp' ? { label: 'წერტილი' } : { label: `${s} სეგმენტი` }), x: -3 * G, y: r3((3 - i) * G), dir: 0, length: G })), { id: 'COM', number: '3', label: 'საერთო ფეხი', x: 0, y: -6 * G, dir: 90, length: G }],
    graphics: (() => { const { bars, dot } = segmentShapes(4.4, 4.4, 0.75), put = ([x, y]: [number, number]): [number, number] => [r3(x + 1.6), r3(y - G / 2)]; return [{ t: 'rect', a: [-2 * G, 4 * G], b: [2 * G, -5 * G] }, ...SEGMENTS.slice(0, 7).map((s): Prim => ({ t: 'poly', pts: [...bars[s], bars[s][0]].map(put), fill: true })), { t: 'circle', c: put(dot), r: 0.4 }] as Prim[]; })(),
    footprint: 'Display_7Segment:D1X8K', trust: 'typical', source: 'შუქდიოდის მოდელი, კორპუსი 5161-ის ზომებით',
    place: { kind: 'rigid', pins: { e: [[0, 0]], d: [[G, 0]], COM: [[2 * G, 0], [2 * G, -6 * G]], c: [[3 * G, 0]], dp: [[4 * G, 0]], b: [[4 * G, -6 * G]], a: [[3 * G, -6 * G]], f: [[G, -6 * G]], g: [[0, -6 * G]] } },
    limits: [
      { label: 'სეგმენტის დენი', unit: 'A', value: (r) => Math.max(...SEGMENTS.map((s) => Math.abs(r.i[s] ?? 0))), max: (p) => p.iMax, breakAt: 3, tau: 0.15, fix: 'ყოველ სეგმენტთან მიმდევრობით რეზისტორი ჩართეთ, მაგალითად 330 Ω.' },
      { label: 'შებრუნებული ძაბვა', unit: 'V', value: (r, p) => Math.max(0, ...SEGMENTS.map((s) => (p.type ? -1 : 1) * volt(r, 'COM', s))), max: () => 5, breakAt: 1.6, tau: 0.5, fix: 'საერთო ფეხის ტიპი შეამოწმეთ: კათოდი მინუსს უერთდება, ანოდი კი პლიუსს.' },
    ],
    valueText: (p) => (p.type ? '5161BS' : '5161AS'),
    elements: (p) => { const c = ledColors[p.color]; return SEGMENTS.flatMap((s): El[] => [{ k: 'D', a: p.type ? 'COM' : s, b: `_${s}`, is: ledIs(c), n: c.n, eg: c.vf + 0.5 }, { k: 'R', a: `_${s}`, b: p.type ? s : 'COM', r: c.rs }]); },
  },
  {
    id: 'digit4', article: 'multiplex', name: 'ოთხციფრიანი ინდიკატორი', refPrefix: 'DS', group: 'ნახევარგამტარი', named: true,
    description: {
      child: 'ინდიკატორი ოთხ ციფრს აჩვენებს, მაგალითად საათს ან ტემპერატურას.',
      hobby: 'ერთნაირი სეგმენტები ოთხივე ციფრში ერთ ფეხთან არის შეერთებული, თითოეულ ციფრს კი საკუთარი საერთო ფეხი აქვს. ამიტომ ციფრებს სათითაოდ და ძალიან სწრაფად რთავენ. რვა სეგმენტს რვა რეზისტორი სჭირდება.',
      pro: '3461AS (საერთო კათოდი) ან 3461BS (საერთო ანოდი), ციფრის სიმაღლე 9,14 მმ. 32 დიოდი შოკლის მოდელით, მიმდევრობითი წინაღობა ერთი სეგმენტის ოთხივე დიოდისთვის საერთოა.',
    },
    params: [{ ...P('type', 'საერთო ფეხი', '', 0, 0, 1, 'child'), options: [{ value: 0, label: 'კათოდი (−)' }, { value: 1, label: 'ანოდი (+)' }] }, { ...P('color', 'ფერი', '', 0, 0, ledColors.length - 1, 'child'), options: ledColors.map((c, value) => ({ value, label: c.label })) }, P('iMax', 'სეგმენტის მაქსიმალური დენი', 'A', 0.02, 1e-3, 1)],
    pins: [...SEGMENTS.map((s, i): PinDef => ({ id: s, number: { a: '11', b: '7', c: '4', d: '2', e: '1', f: '10', g: '5', dp: '3' }[s], ...(s === 'dp' ? { label: 'წერტილი' } : { label: `${s} სეგმენტი` }), x: -6 * G, y: r3((3 - i) * G), dir: 0, length: G })), ...DIGITS.map((d, i): PinDef => ({ id: d, number: ['12', '9', '8', '6'][i], label: `${i + 1}-ლი ციფრი`.replace('2-ლი', 'მე-2').replace('3-ლი', 'მე-3').replace('4-ლი', 'მე-4').replace('1-ლი', 'პირველი'), x: r3((2 * i - 2) * G), y: -6 * G, dir: 90, length: G }))],
    graphics: (() => { const { bars, dot } = segmentShapes(3, 3.2, 0.6); return [{ t: 'rect', a: [-5 * G, 4 * G], b: [6 * G, -5 * G] }, ...DIGITS.flatMap((_, i): Prim[] => { const put = ([x, y]: [number, number]): [number, number] => [r3(x + (2 * i - 2) * G), r3(y + G / 2)]; return [...SEGMENTS.slice(0, 7).map((s): Prim => ({ t: 'poly', pts: [...bars[s], bars[s][0]].map(put), fill: true })), { t: 'circle', c: put(dot), r: 0.35 }]; })] as Prim[]; })(),
    footprint: 'Package_DIP:DIP-12_W10.16mm', trust: 'typical', source: 'შუქდიოდის მოდელი, კორპუსი 3461-ის ზომებით',
    place: { kind: 'rigid', pins: { e: [[0, 0]], d: [[G, 0]], dp: [[2 * G, 0]], c: [[3 * G, 0]], g: [[4 * G, 0]], D4: [[5 * G, 0]], b: [[5 * G, -4 * G]], D3: [[4 * G, -4 * G]], D2: [[3 * G, -4 * G]], f: [[2 * G, -4 * G]], a: [[G, -4 * G]], D1: [[0, -4 * G]] } },
    limits: [
      { label: 'სეგმენტის დენი', unit: 'A', value: (r, p) => Math.max(...digitCurrents(r, !!p.type, ledColors[p.color].n * 0.02585)), max: (p) => p.iMax, breakAt: 3, tau: 0.15, fix: 'ყოველ სეგმენტთან მიმდევრობით რეზისტორი ჩართეთ, მაგალითად 1,5 kΩ.' },
    ],
    valueText: (p) => (p.type ? '3461BS' : '3461AS'),
    elements: (p) => { const c = ledColors[p.color], an = !!p.type; return SEGMENTS.flatMap((s): El[] => [{ k: 'R', a: an ? `_${s}` : s, b: an ? s : `_${s}`, r: c.rs }, ...DIGITS.map((d): El => ({ k: 'D', a: an ? d : `_${s}`, b: an ? `_${s}` : d, is: ledIs(c), n: c.n, eg: c.vf + 0.5 }))]); },
  },
  {
    id: 'soil', article: 'soilsense', name: 'ნიადაგის ტენიანობის სენსორი', refPrefix: 'B', group: 'მოდულები', named: true, remote: true,
    description: {
      child: 'სენსორი მიწაში ირჭობა და ტენიანობას ძაბვით გვატყობინებს.',
      hobby: 'ტევადური სენსორი: რაც უფრო სველია ნიადაგი, მით ნაკლებია ძაბვა AOUT ფეხზე. მშრალ ჰაერზე დაახლოებით 2,8 V-ია, წყალში კი 1,2 V.',
      pro: 'Capacitive Soil Moisture Sensor v2.0: 555 ტაიმერის გენერატორი, RC ფილტრი და პიკური დეტექტორი. გამოსავალი წინაღობა დაახლოებით 10 kΩ-ია. გამოსავალი ძაბვა აქ კვების პროპორციულია.',
    },
    params: [P('dry', 'ძაბვა მშრალ ნიადაგში', 'V', 2.8, 1.5, 4, 'hobby'), P('wet', 'ძაბვა წყალში', 'V', 1.2, 0.2, 2, 'hobby')],
    pins: [{ id: 'AOUT', number: '3', label: 'გამოსავალი', x: -5 * G, y: 0, dir: 0, length: G }, { id: 'VCC', number: '2', label: 'კვება', x: 0, y: 4 * G, dir: 270, length: G }, { id: 'GND', number: '1', label: 'მიწა', x: 0, y: -4 * G, dir: 90, length: G }],
    graphics: [{ t: 'rect', a: [-4 * G, 3 * G], b: [4 * G, -3 * G] }, { t: 'poly', pts: [[-0.6, 3.4], [7.2, 3.4], [7.2, 1.1], [0.9, 1.1], [-0.6, 2.25], [-0.6, 3.4]] }, { t: 'poly', pts: [[1.6, 2.7], [6.2, 2.7]] }, { t: 'poly', pts: [[1.6, 1.8], [6.2, 1.8]] }, { t: 'poly', pts: [[3.4, -1.2], [2.3, -3.1], [2.5, -4.2], [3.4, -4.7], [4.3, -4.2], [4.5, -3.1], [3.4, -1.2]] }],
    footprint: 'Connector_JST:JST_PH_B3B-PH-K_1x03_P2.00mm_Vertical', trust: 'typical', source: 'v2.0 მოდულის ტიპური ძაბვები',
    place: { kind: 'rigid', pins: { GND: [[0, 0]], VCC: [[G, 0]], AOUT: [[2 * G, 0]] } },
    control: { kind: 'slider', label: 'ნიადაგის ტენიანობა', min: 0, max: 1, default: 0.35, text: (v) => `${Math.round(v * 100)} %` },
    limits: [{ label: 'კვების ძაბვა', unit: 'V', value: (r) => { const v = volt(r, 'VCC', 'GND'); return v < 0 ? -8 * v : v; }, max: () => 5.5, breakAt: 1.3, tau: 0.3, fix: 'VCC ფეხს 3,3 ან 5 V მიაწოდეთ, GND კი მინუსს შეუერთეთ.' }],
    valueText: () => 'Soil v2.0', elements: (p, x) => { const k = (p.dry + (p.wet - p.dry) * moistCurve(x)) / 5, R = 4e4; return [{ k: 'R', a: 'VCC', b: 'GND', r: 1000 }, { k: 'R', a: 'VCC', b: 'AOUT', r: R * (1 - k) }, { k: 'R', a: 'AOUT', b: 'GND', r: R * k }]; },
  },
  {
    id: 'float', article: 'floatswitch', name: 'ტივტივა, წყლის დონის ჩამრთველი', refPrefix: 'S', group: 'მოდულები', remote: true,
    description: {
      child: 'ტივტივა წყალს აჰყვება და ზევით ასული წრედს კრავს.',
      hobby: 'ღეროში გერკონია, ტივტივაში კი მაგნიტი. როცა წყალი ტივტივას მაღლა წევს, კონტაქტი იკვრება. ის დიდ დენს ვერ უძლებს, ამიტომ დაფის ფეხს უერთდება.',
      pro: 'ვერტიკალური ტივტივა გერკონით, 10 W, 0,5 A მაქსიმუმ. კონტაქტის წინაღობა 0,1 Ω-ია. ჩართვის და გამორთვის დონეს შორის 5 მმ განსხვავებაა.',
    },
    params: [P('iMax', 'მაქსიმალური დენი', 'A', 0.5, 0.05, 2, 'pro')],
    pins: two(['1', '1'], ['2', '2'], 3.81),
    graphics: [{ t: 'circle', c: [-1.9, 0], r: 0.35 }, { t: 'circle', c: [1.9, 0], r: 0.35 }, { t: 'poly', pts: [[-1.55, 0.12], [1.5, 1.35]] }, { t: 'poly', pts: [[0, 0.75], [0, 2.1]] }, { t: 'circle', c: [0, 2.75], r: 0.65 }],
    footprint: HEADER, trust: 'typical', source: 'ტიპური პლასტმასის ტივტივა', place: { kind: 'rigid', pins: { 1: [[0, 0]], 2: [[G, 0]] } },
    control: { kind: 'slider', label: 'წყლის დონე', min: 0, max: 1, default: 0.8, text: (v) => `${Math.round(v * 100)} %, ${v >= FLOATS ? 'ჩართულია' : 'გამორთულია'}` },
    limits: [{ label: 'დენი', unit: 'A', value: (r) => Math.abs(r.i['1']), max: (p) => p.iMax, breakAt: 3, tau: 0.5, fix: 'ტივტივა მხოლოდ სიგნალისთვისაა. ტუმბო ტრანზისტორით ჩართეთ.' }],
    valueText: () => 'Float', elements: (_, x) => [{ k: 'R', a: '1', b: '2', r: x >= FLOATS ? 0.1 : 1e9 }],
  },
  {
    id: 'sonar', article: 'sonar', name: 'ულტრაბგერითი სენსორი HC-SR04', refPrefix: 'U', group: 'მოდულები', named: true, remote: true,
    description: {
      child: 'სენსორი ბგერას უშვებს და ექოს დროით ზომავს, რამდენად შორს არის საგანი.',
      hobby: 'TRIG ფეხზე 10 მიკროწამიანი იმპულსი გაზომვას იწყებს. ECHO ფეხი იმდენ ხანს რჩება მაღალ დონეზე, რამდენ ხანსაც ბგერა საგნამდე და უკან მიდის. ზომავს 2-დან 400 სმ-მდე.',
      pro: 'HC-SR04: რვა იმპულსი 40 kHz სიხშირით, კუთხე დაახლოებით 15°. ECHO იმპულსის ხანგრძლივობაა 2d / c, ბგერის სიჩქარე კი ჰაერის ტემპერატურაზეა დამოკიდებული. თუ ექო არ დაბრუნდა, იმპულსი 38 ms გრძელდება.',
    },
    params: [P('temp', 'ჰაერის ტემპერატურა', '°C', 20, -20, 60, 'hobby')],
    pins: [['VCC', '1', 3, 'კვება 5 V'], ['TRIG', '2', 1, 'გაზომვის დაწყება'], ['ECHO', '3', -1, 'ექოს დრო'], ['GND', '4', -3, 'მიწა']].map(([id, number, y, label]): PinDef => ({ id: id as string, number: number as string, label: label as string, x: -6 * G, y: (y as number) * G, dir: 0, length: G })),
    graphics: [{ t: 'rect', a: [-5 * G, 4 * G], b: [5 * G, -4 * G] }, { t: 'circle', c: [6.8, 5], r: 3.1 }, { t: 'circle', c: [6.8, -5], r: 3.1 }],
    footprint: 'Connector_PinHeader_2.54mm:PinHeader_1x04_P2.54mm_Vertical', trust: 'typical', source: 'HC-SR04 მოდულის აღწერა',
    place: { kind: 'rigid', pins: { VCC: [[0, 0]], TRIG: [[G, 0]], ECHO: [[2 * G, 0]], GND: [[3 * G, 0]] } },
    control: { kind: 'slider', label: 'მანძილი საგნამდე', min: 2, max: FAR + 1, default: 10, text: (v) => (v > FAR ? 'საგანი არ არის' : `${v.toFixed(1).replace('.', ',')} სმ`) },
    limits: [{ label: 'კვების ძაბვა', unit: 'V', value: (r) => { const v = volt(r, 'VCC', 'GND'); return v < 0 ? -8 * v : v; }, max: () => 5.5, breakAt: 1.3, tau: 0.3, fix: 'VCC ფეხს 5 V მიაწოდეთ, GND კი მინუსს შეუერთეთ.' }],
    valueText: () => 'HC-SR04', elements: () => [{ k: 'R', a: 'VCC', b: 'GND', r: 2500 }, { k: 'R', a: 'VCC', b: 'TRIG', r: 1e4 }, { k: 'R', a: 'VCC', b: 'ECHO', r: 1e9 }, { k: 'R', a: 'ECHO', b: 'GND', r: 200 }],
  },
  {
    id: 'servo', article: 'servo', name: 'სერვოძრავა SG90', refPrefix: 'M', group: 'მოდულები', named: true, remote: true,
    description: {
      child: 'სერვოძრავა ღერძს ზუსტად იმ კუთხეზე აბრუნებს, რომელსაც პროგრამა მიუთითებს.',
      hobby: 'კორპუსში ძრავა, კბილანები და კუთხის გამზომია. კუთხეს ნარინჯისფერ სადენზე მიწოდებული იმპულსის ხანგრძლივობა განსაზღვრავს: 0,54 მწმ 0°-ია, 2,4 მწმ კი 180°. კვება ცალკე წყაროდან სჭირდება.',
      pro: 'SG90: 4,8 V-ზე 1,8 კგ·სმ მომენტი, 0,1 წმ / 60°, გაჭედილი ძრავის დენი დაახლოებით 0,65 A. იმპულსი ყოველ 20 ms-ში მეორდება.',
    },
    params: [P('load', 'დატვირთვის მომენტი', 'კგ·სმ', 0.1, 0, 3, 'hobby')],
    pins: [['VCC', '2', 2, 'კვება 5 V, წითელი'], ['SIG', '3', 0, 'მართვის იმპულსი, ნარინჯისფერი'], ['GND', '1', -2, 'მიწა, ყავისფერი']].map(([id, number, y, label]): PinDef => ({ id: id as string, number: number as string, label: label as string, x: -6 * G, y: (y as number) * G, dir: 0, length: G })),
    graphics: [{ t: 'rect', a: [-5 * G, 3.2 * G], b: [4 * G, -3.2 * G] }, { t: 'circle', c: [2.8, 0], r: 3.4 }, { t: 'poly', pts: [[2.8, 0], [7.6, 4.8]] }, { t: 'circle', c: [2.8, 0], r: 0.7 }],
    footprint: 'Connector_PinHeader_2.54mm:PinHeader_1x03_P2.54mm_Vertical', trust: 'typical', source: 'SG90 სერვოძრავის აღწერა',
    place: { kind: 'rigid', pins: { GND: [[0, 0]], VCC: [[G, 0]], SIG: [[2 * G, 0]] } },
    limits: [{ label: 'კვების ძაბვა', unit: 'V', value: (r) => { const v = volt(r, 'VCC', 'GND'); return v < 0 ? -8 * v : v; }, max: () => 6, breakAt: 1.3, tau: 0.5, fix: 'წითელ სადენს 5 V მიაწოდეთ, ყავისფერი კი მინუსს შეუერთეთ.' }],
    valueText: () => 'SG90', elements: () => [{ k: 'R', a: 'VCC', b: 'GND', r: 800 }, { k: 'R', a: 'VCC', b: 'GND', r: 1e6 }, { k: 'R', a: 'SIG', b: 'GND', r: 1e5 }],
  },
  {
    id: 'pump', article: 'pumpdrive', name: 'წყლის ტუმბო', refPrefix: 'M', group: 'მოდულები', remote: true,
    description: {
      child: 'ტუმბო წყალში დევს და წყალს მილში აწვება.',
      hobby: 'მუდმივი დენის პატარა ძრავა ფრთებით, 3–6 V. ის 0,2 A-მდე დენს იღებს, ჩართვის წამს კი სამჯერ მეტს, ამიტომ ტრანზისტორი და დამცავი დიოდი სჭირდება.',
      pro: 'კოჭის წინაღობა და ინდუქტივობა, ბრუნვისას კი საპირისპირო ელექტრომამოძრავებელი ძალა. წყლის ხარჯი 6 V-ზე დაახლოებით 100 ლიტრი საათშია.',
    },
    params: [P('resistance', 'გრაგნილის წინაღობა', 'Ω', 5, 1, 50, 'pro'), P('inductance', 'გრაგნილის ინდუქტივობა', 'H', 3e-3, 1e-5, 0.1, 'pro'), P('vMax', 'მაქსიმალური ძაბვა', 'V', 6, 3, 24, 'hobby')],
    pins: two(['+', '1', 'წითელი'], ['-', '2', 'შავი'], 3.81),
    graphics: [{ t: 'circle', c: [0, 0], r: 2.1 }, { t: 'poly', pts: [[-0.95, -0.9], [-0.95, 0.95], [0, -0.35], [0.95, 0.95], [0.95, -0.9]] }, { t: 'poly', pts: [[-2.1, 0], [-2.54, 0]] }, { t: 'poly', pts: [[2.1, 0], [2.54, 0]] }],
    footprint: HEADER, trust: 'typical', source: 'ტიპური 3–6 V ჩასაძირი ტუმბო', place: { kind: 'rigid', pins: { '+': [[0, 0]], '-': [[G, 0]] } },
    limits: [{ label: 'ძაბვა', unit: 'V', value: (r) => Math.abs(volt(r, '+', '-')), max: (p) => p.vMax, breakAt: 2, tau: 3, fix: 'ტუმბოს 3–6 V მიაწოდეთ.' }],
    valueText: () => 'Pump 3-6V', elements: (p) => [{ k: 'L', a: '+', b: '_e', l: p.inductance, dcr: p.resistance }, { k: 'V', a: '_e', b: '-', v: 0, r: 0.3 }],
  },
  {
    id: 'oled', article: 'oled', name: 'OLED ეკრანი', refPrefix: 'DS', group: 'მოდულები', named: true,
    description: {
      child: 'ეკრანზე 8192 პატარა წერტილია. პროგრამა მათგან ტექსტსა და სურათს ხატავს.',
      hobby: '0,96 დიუმიანი ეკრანი, 128 × 64 წერტილი. დაფას I²C კავშირით, ორი სადენით უერთდება, მისამართია 0x3C. კვება 3,3 ან 5 V-ია.',
      pro: 'SSD1306 მიკროსქემა I²C რეჟიმში. მოდულზე ხაზების 4,7 kΩ ამწევი რეზისტორები და 3,3 V სტაბილიზატორია. დენი ანთებული წერტილების რაოდენობაზეა დამოკიდებული.',
    },
    params: [{ ...P('address', 'მისამართი', '', 60, 60, 61, 'hobby'), options: [{ value: 60, label: '0x3C' }, { value: 61, label: '0x3D' }] }, { ...P('color', 'წერტილების ფერი', '', 0, 0, 2, 'child'), options: [{ value: 0, label: 'თეთრი' }, { value: 1, label: 'ცისფერი' }, { value: 2, label: 'ყვითელი და ცისფერი' }] }],
    pins: [['GND', '1', -3, 'მიწა'], ['VCC', '2', 3, 'კვება'], ['SCL', '3', 1, 'ტაქტი'], ['SDA', '4', -1, 'მონაცემი']].map(([id, number, y, label]): PinDef => ({ id: id as string, number: number as string, label: label as string, x: -6 * G, y: (y as number) * G, dir: 0, length: G })),
    graphics: [{ t: 'rect', a: [-5 * G, 4 * G], b: [5 * G, -4 * G] }, { t: 'poly', pts: [[-5.5, 6.2], [11, 6.2], [11, -6.2], [-5.5, -6.2], [-5.5, 6.2]] }],
    footprint: 'Connector_PinHeader_2.54mm:PinHeader_1x04_P2.54mm_Vertical', trust: 'typical', source: 'SSD1306 აღწერა და ტიპური 0,96 დიუმიანი მოდული',
    place: { kind: 'rigid', pins: { GND: [[0, 0]], VCC: [[G, 0]], SCL: [[2 * G, 0]], SDA: [[3 * G, 0]] } },
    limits: [{ label: 'კვების ძაბვა', unit: 'V', value: (r) => { const v = volt(r, 'VCC', 'GND'); return v < 0 ? -8 * v : v; }, max: () => 5.5, breakAt: 1.3, tau: 0.3, fix: 'VCC ფეხს 3,3 ან 5 V მიაწოდეთ, GND კი მინუსს შეუერთეთ.' }],
    valueText: () => 'SSD1306', elements: () => [{ k: 'R', a: 'VCC', b: 'GND', r: 1e5 }, { k: 'R', a: 'VCC', b: 'SCL', r: 4700 }, { k: 'R', a: 'VCC', b: 'SDA', r: 4700 }, { k: 'R', a: 'SDA', b: 'GND', r: 1e9 }],
  },
  {
    id: 'diode', article: 'diode', name: 'დიოდი', refPrefix: 'D', group: 'ნახევარგამტარი',
    description: {
      child: 'დიოდი დენს მხოლოდ ერთი მიმართულებით ატარებს, საპირისპირო მიმართულებით კი აკავებს.',
      hobby: 'პირდაპირი ჩართვისას დიოდზე დაახლოებით 0,7 V ეცემა. კათოდი კორპუსზე შავი რგოლით არის მონიშნული.',
      pro: 'შოკლის მოდელი 1N4148-ის ტიპის დიოდისთვის. გარღვევა და ტევადობა გათვალისწინებული არ არის.',
    },
    params: [P('iMax', 'მაქსიმალური დენი', 'A', 0.2, 1e-3, 10), P('vMax', 'მაქს. უკუძაბვა', 'V', 100, 5, 2000)],
    pins: two(['A', '2', 'ანოდი (+)'], ['K', '1', 'კათოდი (−)'], 3.81),
    graphics: [{ t: 'poly', pts: [[-1.27, 1.27], [1.27, 1.27], [0, -1.27], [-1.27, 1.27]] }, { t: 'poly', pts: [[-1.27, -1.27], [1.27, -1.27]] }],
    footprint: 'Diode_THT:D_DO-35_SOD27_P7.62mm_Horizontal', trust: 'typical', source: 'გამარტივებული ტიპური პარამეტრები',
    place: { kind: 'flex', pins: ['A', 'K'], span: 3 * G, min: 2.9 * G, max: 12 * G },
    limits: [current('A', (p) => p.iMax, 3, 0.3, 'წრედში მიმდევრობით რეზისტორი ჩართეთ.'), { label: 'უკუძაბვა', unit: 'V', value: (r) => Math.max(0, volt(r, 'K', 'A')), max: (p) => p.vMax, breakAt: 1.2, tau: 0.3, fix: 'უფრო მაღალი დასაშვები უკუძაბვის დიოდი აირჩიეთ.' }],
    valueText: () => '1N4148', elements: () => [{ k: 'D', a: 'A', b: '_j', is: 2.5e-9, n: 1.75 }, { k: 'R', a: '_j', b: 'K', r: 0.6 }],
  },
  {
    id: 'zener', article: 'zener', name: 'სტაბილიტრონი', refPrefix: 'D', group: 'ნახევარგამტარი',
    description: {
      child: 'სტაბილიტრონი განსაკუთრებული დიოდია, რომელიც ძაბვას ერთ დონეზე აკავებს.',
      hobby: 'სტაბილიტრონი უკუმიმართულებით ირთვება. როდესაც მასზე ძაბვა მითითებულ მნიშვნელობას აღწევს, ის იხსნება და ძაბვას აღარ ზრდის. მასთან მიმდევრობით რეზისტორი აუცილებელია.',
      pro: 'შოკლის დიოდი პირდაპირი მიმართულებისთვის, გარღვევა კი ექსპონენტური დიოდით, მუდმივი ძაბვითა და დინამიკური წინაღობით არის აღწერილი. ნომინალური ძაბვა 5 mA დენს შეესაბამება. ტემპერატურული კოეფიციენტი დაახლოებით (Uz − 5,1 V) · 0,9 mV/K-ია.',
    },
    params: [{ ...P('vz', 'სტაბილიზაციის ძაბვა', 'V', 5.1, 2.4, 75, 'child'), spread: 5 }, P('rz', 'დინამიკური წინაღობა', 'Ω', 10, 0.1, 500, 'pro'), P('power', 'მაქს. სიმძლავრე', 'W', 0.5, 0.05, 50)],
    pins: two(['A', '2', 'ანოდი (−)'], ['K', '1', 'კათოდი (+)'], 3.81),
    graphics: [{ t: 'poly', pts: [[-1.27, 1.27], [1.27, 1.27], [0, -1.27], [-1.27, 1.27]] }, { t: 'poly', pts: [[-1.27, -0.762], [-1.27, -1.27], [1.27, -1.27], [1.27, -1.778]] }],
    footprint: 'Diode_THT:D_DO-35_SOD27_P7.62mm_Horizontal', trust: 'typical', source: 'BZX55 ტიპის 0,5 W სტაბილიტრონი', place: { kind: 'flex', pins: ['A', 'K'], span: 3 * G, min: 2.9 * G, max: 12 * G },
    limits: [heat((p) => p.power, 2, 1.5, 'სტაბილიტრონთან მიმდევრობით რეზისტორი ჩართეთ ან მისი წინაღობა გაზარდეთ.')],
    valueText: (p) => `Z ${tight(p.vz, 'V')}`,
    elements: (p, _, t) => [{ k: 'D', a: 'A', b: 'K', is: 1e-14, n: 1.05 }, { k: 'D', a: 'K', b: '_z', is: 1e-14, n: 1, eg: 0 }, { k: 'V', a: '_z', b: 'A', v: Math.max(0, p.vz + (p.vz - 5.1) * 0.9e-3 * (t - 27) - (VT * (t + 273.15)) / 300.15 * Math.log(5e-3 / 1e-14) - 5e-3 * p.rz), r: p.rz }],
  },
  {
    id: 'photodiode', article: 'photodiode', name: 'ფოტოდიოდი', refPrefix: 'D', group: 'ნახევარგამტარი',
    description: {
      child: 'ფოტოდიოდი ისეთი დიოდია, რომელშიც სინათლე დენს წარმოქმნის.',
      hobby: 'ფოტოდიოდი უკუმიმართულებით ირთვება. მასში გამავალი დენი განათების პროპორციულია და წამის მემილიონედებში იცვლება.',
      pro: 'შოკლის დიოდი, ფოტოდენი S · E და 1 GΩ გაჟონვის წინაღობა. გადასასვლელის ტევადობა გათვალისწინებული არ არის.',
    },
    params: [P('sens', 'დენი 1000 lx-ზე', 'A', 7e-5, 1e-7, 1e-2, 'hobby'), P('iMax', 'მაქსიმალური დენი', 'A', 0.05, 1e-3, 1)],
    pins: two(['A', '2', 'ანოდი (+)'], ['K', '1', 'კათოდი (−)'], 3.81),
    graphics: [{ t: 'poly', pts: [[-1.27, 1.27], [1.27, 1.27], [0, -1.27], [-1.27, 1.27]] }, { t: 'poly', pts: [[-1.27, -1.27], [1.27, -1.27]] }, ...lightArrows],
    footprint: 'LED_THT:LED_D5.0mm', trust: 'typical', source: 'BPW34-ის მსგავსი მგრძნობელობა', place: { kind: 'flex', pins: ['A', 'K'], span: G, min: G, max: 4 * G },
    control: { kind: 'slider', label: 'განათება', min: -1, max: 4, default: 2.7, text: (v) => eng(10 ** v, 'lx') },
    limits: [current('A', (p) => p.iMax, 3, 0.3, 'წრედში მიმდევრობით რეზისტორი ჩართეთ.')], valueText: () => 'Photodiode',
    elements: (p, c) => [{ k: 'D', a: 'A', b: 'K', is: 5e-11, n: 1 }, { k: 'V', a: 'A', b: 'K', v: (p.sens * 10 ** c * 1e9) / 1000, r: 1e9 }],
  },
  ...([['npn', 'NPN ტრანზისტორი', '2N3904', false], ['pnp', 'PNP ტრანზისტორი', '2N3906', true]] as const).map(([id, name, value, pnp]): ComponentDef => ({
    id, article: 'transistor', name, refPrefix: 'Q', group: 'ნახევარგამტარი',
    description: {
      child: pnp ? 'ტრანზისტორი დიდ დენს მცირე დენით მართავს: ის მაშინ იხსნება, როდესაც ბაზიდან სუსტი დენი გამოდის.' : 'ტრანზისტორი დიდ დენს მცირე დენით მართავს: ის მაშინ იხსნება, როდესაც ბაზაში სუსტი დენი შედის.',
      hobby: pnp ? 'ტრანზისტორი მაშინ იხსნება, როდესაც ბაზის პოტენციალი ემიტერისაზე დაახლოებით 0,7 V-ით დაბალია.' : 'ტრანზისტორი მაშინ იხსნება, როდესაც ბაზის პოტენციალი ემიტერისაზე დაახლოებით 0,7 V-ით მაღალია.',
      pro: 'ებერს-მოლის მოდელი ერლის ეფექტით. ტევადობები და β-ს დენზე დამოკიდებულება გათვალისწინებული არ არის.',
    },
    params: [{ ...P('beta', 'გაძლიერება β', '', pnp ? 180 : 200, 5, 1000, 'pro'), spread: 40 }, P('icMax', 'კოლექტორის მაქს. დენი', 'A', 0.2, 1e-3, 10), P('power', 'მაქს. სიმძლავრე', 'W', 0.625, 0.05, 50)],
    pins: bjtPins(pnp ? -1 : 1),
    graphics: bjtArt(pnp ? [[1.27, 1.27], [2.286, 1.778], [1.778, 2.286], [1.27, 1.27]] : [[1.27, -1.778], [1.778, -1.27], [2.286, -2.286], [1.27, -1.778]]),
    footprint: 'Package_TO_SOT_THT:TO-92_Inline', trust: 'typical', source: 'გამარტივებული ტიპური პარამეტრები', place: inline('E', 'B', 'C'),
    limits: [current('C', (p) => p.icMax, 2, 0.5, 'კოლექტორის დენი რეზისტორით შეზღუდეთ.'), current('B', (p) => p.icMax / 4, 2, 0.3, 'ბაზასთან მიმდევრობით რეზისტორი ჩართეთ.'), heat((p) => p.power, 1.5, 2, 'დენი ან ტრანზისტორზე ძაბვის ვარდნა შეამცირეთ.'), { label: 'ძაბვა კოლექტორზე', unit: 'V', value: (r) => Math.abs(volt(r, 'C', 'E')), max: () => 40, breakAt: 1.2, tau: 1e-3, fix: 'ძაბვა შეამცირეთ. თუ ტრანზისტორი კოჭას მართავს, კოჭის პარალელურად დიოდი ჩართეთ.' }],
    valueText: () => value, elements: (p) => [{ k: 'Q', c: 'C', b: 'B', e: 'E', is: 6.7e-15, bf: p.beta, br: 2, vaf: 75, pnp }],
  })),
  {
    id: 'nmos', article: 'mosfet', name: 'ველის ტრანზისტორი (N)', refPrefix: 'Q', group: 'ნახევარგამტარი',
    description: {
      child: 'ველის ტრანზისტორი დიდ დენს ძაბვის საშუალებით მართავს და ამისთვის დენს თითქმის არ მოიხმარს.',
      hobby: 'ტრანზისტორი მაშინ იხსნება, როდესაც ჩამკეტის ძაბვა ზღვრულ მნიშვნელობას გადააჭარბებს. ჩამკეტი დენს თითქმის არ მოიხმარს.',
      pro: 'პირველი დონის მოდელი შიდა დიოდით. ჩამკეტის ტევადობა გათვალისწინებული არ არის.',
    },
    params: [{ ...P('vth', 'ზღვრული ძაბვა', 'V', 2.1, 0.3, 10), spread: 25 }, P('kp', 'გამტარობის კოეფიციენტი', 'A/V²', 0.15, 1e-3, 100, 'pro'), P('idMax', 'მაქსიმალური დენი', 'A', 0.2, 1e-3, 100), P('power', 'მაქს. სიმძლავრე', 'W', 0.4, 0.05, 200)],
    pins: [
      { id: 'S', number: '1', label: 'წყარო (S)', x: G, y: -5.08, dir: 90, length: 2.54 }, { id: 'G', number: '2', label: 'ჩამკეტი (G)', x: -5.08, y: 0, dir: 0, length: 5.08 },
      { id: 'D', number: '3', label: 'ჩამდენი (D)', x: G, y: 5.08, dir: 270, length: 2.54 },
    ],
    graphics: [
      { t: 'poly', pts: [[0, 1.905], [0, -1.905]] }, { t: 'poly', pts: [[0.635, 2.286], [0.635, 1.27]] }, { t: 'poly', pts: [[0.635, 0.508], [0.635, -0.508]] }, { t: 'poly', pts: [[0.635, -1.27], [0.635, -2.286]] },
      { t: 'poly', pts: [[2.54, 2.54], [2.54, 1.778], [0.635, 1.778]] }, { t: 'poly', pts: [[0.635, -1.778], [2.54, -1.778], [2.54, -2.54]] }, { t: 'poly', pts: [[0.635, 0], [2.54, 0], [2.54, -1.778]] },
      { t: 'poly', pts: [[0.762, 0], [1.778, 0.381], [1.778, -0.381], [0.762, 0]], fill: true }, { t: 'circle', c: [1.397, 0], r: 2.8194 },
    ],
    footprint: 'Package_TO_SOT_THT:TO-92_Inline', trust: 'typical', source: 'გამარტივებული ტიპური პარამეტრები', place: inline('S', 'G', 'D'),
    limits: [current('D', (p) => p.idMax, 2.5, 0.5, 'დენი რეზისტორით შეზღუდეთ.'), heat((p) => p.power, 1.5, 2, 'დენი შეამცირეთ ან ჩამკეტის ძაბვა გაზარდეთ.'), { label: 'ძაბვა ჩამკეტზე', unit: 'V', value: (r) => Math.abs(volt(r, 'G', 'S')), max: () => 20, breakAt: 1.2, tau: 0.05, fix: 'ჩამკეტზე 20 V-ზე მაღალი ძაბვა არ უნდა მოვდოთ.' }],
    valueText: () => '2N7000', elements: (p) => [{ k: 'M', d: 'D', g: 'G', s: 'S', vto: p.vth, kp: p.kp, lambda: 0.01 }, { k: 'D', a: 'S', b: 'D', is: 1e-14, n: 1 }],
  },
  {
    id: 'njfet', article: 'jfet', name: 'JFET ტრანზისტორი (N)', refPrefix: 'Q', group: 'ნახევარგამტარი',
    description: {
      child: 'ეს ტრანზისტორი თავიდანვე გახსნილია. ჩამკეტის უარყოფითი ძაბვა მას თანდათან კეტავს.',
      hobby: 'JFET უმართავად დენს ატარებს. ჩამკეტის ძაბვა წყაროსთან (S) შედარებით უარყოფითი უნდა იყოს: რაც უფრო უარყოფითია ის, მით ნაკლებია დენი.',
      pro: 'კვადრატული მოდელი ჩამკეტის ორი დიოდით: I_D = I_DSS(1 − U_GS/U_P)². ჩამკეტის ტევადობა მხოლოდ SPICE-ის გამოთვლაშია.',
    },
    params: [{ ...P('idss', 'დენი ნულოვანი ჩამკეტის დროს (I_DSS)', 'A', 3e-3, 1e-4, 1), spread: 50 }, P('vp', 'ჩაკეტვის ძაბვა (სიდიდე)', 'V', 2, 0.3, 10), P('power', 'მაქს. სიმძლავრე', 'W', 0.31, 0.05, 50)],
    pins: [
      { id: 'S', number: '2', label: 'წყარო (S)', x: G, y: -5.08, dir: 90, length: 2.54 }, { id: 'G', number: '3', label: 'ჩამკეტი (G)', x: -5.08, y: 0, dir: 0, length: 5.715 },
      { id: 'D', number: '1', label: 'ჩამდენი (D)', x: G, y: 5.08, dir: 270, length: 2.54 },
    ],
    graphics: [
      { t: 'poly', pts: [[0.635, 1.905], [0.635, -1.905]] }, { t: 'poly', pts: [[2.54, 2.54], [2.54, 1.397], [0.635, 1.397]] }, { t: 'poly', pts: [[0.635, -1.397], [2.54, -1.397], [2.54, -2.54]] },
      { t: 'poly', pts: [[0.508, 0], [-0.508, 0.381], [-0.508, -0.381], [0.508, 0]], fill: true }, { t: 'circle', c: [1.27, 0], r: 2.8194 },
    ],
    footprint: 'Package_TO_SOT_THT:TO-92_Inline', trust: 'typical', source: '2N5457-ის ტიპური პარამეტრები; ეგზემპლარები ძლიერ განსხვავდება', place: inline('D', 'S', 'G'),
    limits: [current('G', () => 0.01, 2, 0.5, 'ჩამკეტის ძაბვა წყაროს (S) პოტენციალზე მაღალი არ უნდა იყოს.'), heat((p) => p.power, 1.5, 2, 'დენი ან ძაბვა შეამცირეთ.'), { label: 'ძაბვა ჩამკეტზე', unit: 'V', value: (r) => Math.max(0, volt(r, 'S', 'G'), volt(r, 'D', 'G')), max: () => 25, breakAt: 1.2, tau: 0.05, fix: 'ძაბვა შეამცირეთ.' }],
    valueText: () => '2N5457', elements: (p) => [{ k: 'M', d: 'D', g: 'G', s: 'S', vto: -p.vp, kp: (2 * p.idss) / p.vp ** 2, lambda: 0.005 }, { k: 'D', a: 'G', b: 'S', is: 1e-14, n: 1 }, { k: 'D', a: 'G', b: 'D', is: 1e-14, n: 1 }],
  },
  ...([['opamp', 'ოპერაციული გამაძლიერებელი', 'LM358'], ['comparator', 'კომპარატორი', 'LM393']] as const).map(([id, name, value]): ComponentDef => ({
    id, article: id, name, refPrefix: 'U', group: 'მიკროსქემები',
    description: id === 'opamp' ? {
      child: 'ეს მიკროსქემა ორ ძაბვას ადარებს და მათ სხვაობას ძალიან აძლიერებს.',
      hobby: 'გამოსავალი ისე იცვლება, რომ უკუკავშირის დროს ორივე შესავალზე ერთნაირი ძაბვა დამყარდეს. მიკროსქემას ცალკე კვება სჭირდება.',
      pro: 'LM358-ის ერთი ნახევარი: გაძლიერება 10⁵, გამოსავალი V−-დან (V+ − 1,5 V)-მდე, გამოსავალი წინაღობა 50 Ω. სიხშირული შეზღუდვა, წანაცვლების ძაბვა და შესავალი დენი გათვალისწინებული არ არის. KiCad-ში მეორე ნახევრის შესავლები თავად უნდა დააკავშიროთ.',
    } : {
      child: 'კომპარატორი ორ ძაბვას ადარებს და გვეუბნება, რომელია მეტი.',
      hobby: 'თუ IN− შესავალზე ძაბვა მეტია, გამოსავალი მინუსს უერთდება. თუ IN+ მეტია, გამოსავალი თავისუფალია და პლიუსს რეზისტორით უნდა მივუერთოთ.',
      pro: 'LM393-ის ერთი ნახევარი ღია კოლექტორით: გაძლიერება 10⁵, გამოსავალზე npn ტრანზისტორი. დაყოვნება, წანაცვლების ძაბვა და შესავალი დენი გათვალისწინებული არ არის. KiCad-ში მეორე ნახევრის შესავლები თავად უნდა დააკავშიროთ.',
    },
    params: [P('gain', 'გაძლიერება', '', 1e5, 1e3, 1e6, 'pro'), P('iMax', 'გამოსავლის მაქს. დენი', 'A', 0.02, 1e-3, 1)],
    pins: [
      { id: 'IN+', number: '3', label: 'შესავალი +', x: -7.62, y: 2.54, dir: 0, length: 2.54 }, { id: 'IN-', number: '2', label: 'შესავალი −', x: -7.62, y: -2.54, dir: 0, length: 2.54 },
      { id: 'V+', number: '8', label: 'კვების პლიუსი', x: 0, y: 7.62, dir: 270, length: 5.08 }, { id: 'V-', number: '4', label: 'კვების მინუსი', x: 0, y: -7.62, dir: 90, length: 5.08 },
      { id: 'OUT', number: '1', label: 'გამოსავალი', x: 7.62, y: 0, dir: 180, length: 2.54 },
    ],
    graphics: [
      { t: 'poly', pts: [[-5.08, 5.08], [-5.08, -5.08], [5.08, 0], [-5.08, 5.08]] }, { t: 'poly', pts: [[-4.318, 2.54], [-3.048, 2.54]] }, { t: 'poly', pts: [[-3.683, 3.175], [-3.683, 1.905]] }, { t: 'poly', pts: [[-4.318, -2.54], [-3.048, -2.54]] },
      ...(id === 'comparator' ? [{ t: 'poly', pts: [[-1.778, -0.762], [-0.508, -0.762], [-0.508, 0.762], [0.762, 0.762]] } as Prim] : []),
    ],
    footprint: 'Package_DIP:DIP-8_W7.62mm', trust: 'typical', source: `${value}-ის გამარტივებული მოდელი`, place: { kind: 'rigid', chip: true, pins: { OUT: [[0, 0]], 'IN-': [[G, 0]], 'IN+': [[2 * G, 0]], 'V-': [[3 * G, 0]], 'V+': [[0, -3 * G]] } },
    limits: [current('OUT', (p) => p.iMax, 3, 1, 'გამოსავალთან მიმდევრობით რეზისტორი ჩართეთ.'), { label: 'კვების ძაბვა', unit: 'V', value: (r) => Math.max(0, volt(r, 'V+', 'V-')), max: () => 32, breakAt: 1.15, tau: 0.1, fix: 'კვების ძაბვა შეამცირეთ.' }, { label: 'შებრუნებული კვება', unit: 'V', value: (r) => Math.max(0, volt(r, 'V-', 'V+')), max: () => 0.5, breakAt: 2, tau: 0.5, fix: 'კვების პლიუსი და მინუსი ერთმანეთში აგერიათ. პლიუსი მე-8 ფეხს უნდა მიუერთოთ, მინუსი კი მე-4-ს.' }],
    valueText: () => value,
    elements: (p) => id === 'opamp' ? [{ k: 'U', p: 'IN+', n: 'IN-', vp: 'V+', vn: 'V-', o: 'OUT', gain: p.gain, hi: 1.5, lo: 0.005, r: 50 }, { k: 'R', a: 'V+', b: 'V-', r: 10000 }]
      : [{ k: 'U', p: 'IN-', n: 'IN+', vp: 'V+', vn: 'V-', o: '_b', gain: p.gain, hi: 1.2, lo: 0.005, r: 20000 }, { k: 'Q', c: 'OUT', b: '_b', e: 'V-', is: 1e-14, bf: 100, br: 2, vaf: 100, pnp: false }, { k: 'R', a: 'V+', b: 'V-', r: 10000 }],
  })),
  {
    id: 'switch', article: 'contacts', name: 'ჩამრთველი', refPrefix: 'SW', group: 'მართვა', basic: true,
    description: {
      child: 'ჩამრთველი წრედს კრავს ან წყვეტს. ჩართულ მდგომარეობაში მასში დენი გადის.',
      hobby: 'ჩამრთველი წრედს კრავს ან წყვეტს და არჩეულ მდგომარეობას ინარჩუნებს.',
      pro: 'ჩართულ მდგომარეობაში წინაღობა 50 mΩ-ია, გამორთულში კი 100 GΩ. კონტაქტის რხევა გათვალისწინებული არ არის.',
    },
    params: [P('iMax', 'მაქსიმალური დენი', 'A', 1, 0.01, 50)],
    pins: [{ id: '1', number: '1', x: -5.08, y: 0, dir: 0, length: 2.54 }, { id: '2', number: '2', x: 5.08, y: 0, dir: 180, length: 2.54 }],
    graphics: [{ t: 'circle', c: [-2.032, 0], r: 0.508 }, { t: 'circle', c: [2.032, 0], r: 0.508 }, { t: 'poly', pts: [[-1.524, 0.254], [1.524, 1.778]] }],
    footprint: 'Button_Switch_THT:SW_DIP_SPSTx01_Slide_9.78x4.72mm_W7.62mm_P2.54mm', trust: 'typical', source: 'კონტაქტის წინაღობა სავარაუდოა',
    place: { kind: 'rigid', pins: { 1: [[0, 0]], 2: [[0, 3 * G]] } }, control: { kind: 'toggle', label: 'მდგომარეობა', min: 0, max: 1, default: 0, text: (v) => (v ? 'ჩართული' : 'გამორთული') },
    limits: [current('1', (p) => p.iMax, 3, 2, 'დენი შეამცირეთ.')], valueText: () => 'SPST', elements: (_, c) => contact('1', '2', !!c),
  },
  {
    id: 'relay', article: 'relay', name: 'რელე', refPrefix: 'K', group: 'მართვა',
    description: {
      child: 'რელე ელექტრომაგნიტით მართული ჩამრთველია: კოჭაში გამავალი სუსტი დენი მძლავრ წრედს რთავს.',
      hobby: 'კოჭაში დენის გავლისას ორივე გადამრთველი C კონტაქტს NC-დან NO-ზე გადართავს. კოჭისა და კონტაქტების წრედები ერთმანეთისგან იზოლირებულია.',
      pro: 'DIP ზომის ორპოლუსიანი რელე. ის ნომინალური დენის 75%-ზე ირთვება, 10%-ზე კი ითიშება, გადართვას 5 ms სჭირდება. კონტაქტის რხევა გათვალისწინებული არ არის.',
    },
    params: [P('voltage', 'კოჭის ნომინალური ძაბვა', 'V', 5, 3, 48, 'child'), P('resistance', 'კოჭის წინაღობა', 'Ω', 167, 10, 20000), P('inductance', 'კოჭის ინდუქტივობა', 'H', 0.1, 0.001, 10, 'pro'), P('iMax', 'კონტაქტის მაქს. დენი', 'A', 1, 0.05, 10)],
    pins: [
      { id: 'A1', number: '1', label: 'კოჭა', x: -10.16, y: 7.62, dir: 270, length: 2.54 }, { id: 'A2', number: '16', label: 'კოჭა', x: -10.16, y: -7.62, dir: 90, length: 2.54 },
      { id: 'C1', number: '4', label: 'საერთო 1', x: 0, y: -7.62, dir: 90, length: 2.54 }, { id: 'NC1', number: '6', label: 'ჩაკეტილი 1', x: -2.54, y: 7.62, dir: 270, length: 2.54 }, { id: 'NO1', number: '8', label: 'გახსნილი 1', x: 2.54, y: 7.62, dir: 270, length: 2.54 },
      { id: 'C2', number: '13', label: 'საერთო 2', x: 10.16, y: -7.62, dir: 90, length: 2.54 }, { id: 'NC2', number: '11', label: 'ჩაკეტილი 2', x: 7.62, y: 7.62, dir: 270, length: 2.54 }, { id: 'NO2', number: '9', label: 'გახსნილი 2', x: 12.7, y: 7.62, dir: 270, length: 2.54 },
    ],
    graphics: [
      { t: 'rect', a: [-13.97, 5.08], b: [15.24, -5.08] }, { t: 'rect', a: [-12.7, 1.905], b: [-7.62, -1.905] }, { t: 'poly', pts: [[-12.7, -1.905], [-7.62, 1.905]] }, { t: 'poly', pts: [[-10.16, 5.08], [-10.16, 1.905]] }, { t: 'poly', pts: [[-10.16, -5.08], [-10.16, -1.905]] },
      ...[0, 10.16].flatMap((x): Prim[] => [{ t: 'poly', pts: [[x, -5.08], [x, -2.54], [x - 2.2, 2.54]] }, { t: 'poly', pts: [[x - 2.54, 5.08], [x - 2.54, 2.54]] }, { t: 'poly', pts: [[x + 2.54, 5.08], [x + 2.54, 2.54]] }]),
    ],
    footprint: 'Relay_THT:Relay_DPDT_Omron_G5V-2', trust: 'typical', source: 'G5V-2 ტიპის რელე; კოჭის ინდუქტივობა სავარაუდოა',
    place: { kind: 'rigid', pins: { A1: [[0, 0]], C1: [[3 * G, 0]], NC1: [[5 * G, 0]], NO1: [[7 * G, 0]], A2: [[0, -3 * G]], C2: [[3 * G, -3 * G]], NC2: [[5 * G, -3 * G]], NO2: [[7 * G, -3 * G]] } },
    limits: [
      { label: 'კოჭის ძაბვა', unit: 'V', value: (r, p) => Math.abs(r.i.A1) * p.resistance, max: (p) => p.voltage * 1.3, breakAt: 1.5, tau: 3, fix: 'კოჭაზე ნომინალურზე მაღალი ძაბვა არ უნდა მოვდოთ.' },
      { label: 'კონტაქტის დენი', unit: 'A', value: (r) => Math.max(Math.abs(r.i.C1), Math.abs(r.i.C2)), max: (p) => p.iMax, breakAt: 3, tau: 2, fix: 'უფრო მძლავრი რელე აირჩიეთ.' },
    ],
    valueText: (p) => `Relay ${tight(p.voltage, 'V')}`,
    // control: 1, როცა კოჭას ღუზა მიზიდული აქვს; მას სიმულაცია ითვლის
    elements: (p, c, t) => [{ k: 'L', a: 'A1', b: 'A2', l: p.inductance, dcr: p.resistance * copper(t) }, ...contact('C1', 'NC1', !c), ...contact('C1', 'NO1', !!c), ...contact('C2', 'NC2', !c), ...contact('C2', 'NO2', !!c)],
  },
  {
    id: 'button', article: 'contacts', name: 'ღილაკი', refPrefix: 'SW', group: 'მართვა', basic: true,
    description: {
      child: 'ღილაკში დენი მხოლოდ დაჭერის დროს გადის.',
      hobby: 'ღილაკს ოთხი ფეხი აქვს, რომლებიც წყვილ-წყვილად არის შეერთებული. დაჭერისას ეს ორი წყვილი ერთმანეთს უკავშირდება.',
      pro: 'დაჭერილ მდგომარეობაში წინაღობა 50 mΩ-ია, აშვებულში კი 100 GΩ. „კონტაქტის რხევა“ აჩვენებს, რამდენ ხანს წყდება და აღდგება კონტაქტი დაჭერისა და აშვების შემდეგ.',
    },
    params: [P('iMax', 'მაქსიმალური დენი', 'A', 0.05, 0.01, 10), P('bounce', 'კონტაქტის რხევა', 's', 0, 0, 0.05)],
    pins: [{ id: '1', number: '1', x: -5.08, y: 0, dir: 0, length: 2.54 }, { id: '2', number: '2', x: 5.08, y: 0, dir: 180, length: 2.54 }],
    graphics: [{ t: 'circle', c: [-2.032, 0], r: 0.508 }, { t: 'circle', c: [2.032, 0], r: 0.508 }, { t: 'poly', pts: [[-2.032, 1.27], [2.032, 1.27]] }, { t: 'poly', pts: [[0, 1.27], [0, 2.794]] }],
    footprint: 'Button_Switch_THT:SW_PUSH_6mm', trust: 'typical', source: 'კონტაქტის წინაღობა სავარაუდოა',
    place: { kind: 'rigid', pins: { 1: [[0, 0], [0, 3 * G]], 2: [[2 * G, 0], [2 * G, 3 * G]] } }, control: { kind: 'hold', label: 'დააჭირეთ', min: 0, max: 1, default: 0, text: (v) => (v ? 'დაჭერილი' : 'აშვებული') },
    limits: [current('1', (p) => p.iMax, 10, 2, 'დენი შეამცირეთ.')], valueText: () => 'PUSH', elements: (_, c) => contact('1', '2', !!c),
  },
  ...chipDefs,
  ...mcuDefs,
];

export const library = new Map(defs.map((d) => [d.id, d]));
/** პანელში საჩვენებელი კომპონენტები. */
export const offered = [...library.values()].filter((d) => !d.retired);
export function defOf(id: string): ComponentDef {
  const d = library.get(id);
  if (!d) throw new Error(`უცნობი კომპონენტი: ${id}`);
  return d;
}
/** წყარო დაფის გარეთ დგას და სადენებით უერთდება. */
export const isSource = (id: string) => defOf(id).place.kind === 'leads';
/** კვების ფეხები: წყაროს პლიუსი და მინუსი ან USB-ით ჩართული დაფის 5V და GND. */
export const polesOf = (q: { def: string; control?: number }): [plus: string, minus: string] | undefined => (isSource(q.def) ? ['+', '-'] : q.def === 'nano' && q.control !== 0 ? ['5V', 'GND'] : undefined);
export const defaults = (d: ComponentDef): Params => Object.fromEntries(d.params.map((q) => [q.key, q.default]));
export const elementsOf = (def: string, p: Params, control: number | undefined, broken = false, t = 27): El[] => (broken ? [] : defOf(def).elements({ ...defaults(defOf(def)), ...p }, control ?? defOf(def).control?.default ?? 0, t));
const rank = { child: 0, hobby: 1, pro: 2 } as const;
export const visibleAt = (need: keyof typeof rank, level: keyof typeof rank) => rank[level] >= rank[need];
export const trustLabel = { ideal: 'იდეალური', typical: 'ტიპური', vendor: 'მწარმოებლის მოდელი', measured: 'გაზომვით შემოწმებული' } as const;
