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
/** ვერტიკალური ორკონტაქტიანი სიმბოლოს კონტაქტები. */
const two = (a: [string, string, string?], b: [string, string, string?], length: number): PinDef[] => [
  { id: a[0], number: a[1], label: a[2], x: 0, y: 5.08, dir: 270, length },
  { id: b[0], number: b[1], label: b[2], x: 0, y: -5.08, dir: 90, length },
];
const G = 2.54;
const heat = (max: (p: Params) => number, breakAt: number, tau: number, fix: string): Limit => ({ label: 'სიმძლავრე', unit: 'W', value: (r) => Math.abs(r.power), max, breakAt, tau, fix });
const current = (pin: string, max: (p: Params) => number, breakAt: number, tau: number, fix: string): Limit => ({ label: 'დენი', unit: 'A', value: (r) => Math.abs(r.i[pin]), max, breakAt, tau, fix });
/** ელემენტის გადატვირთვა: ის ცხელდება და მწყობრიდან გამოდის. */
const drain = (breakAt: number, tau: number): Limit => ({ label: 'დენი', unit: 'A', value: (r) => Math.abs(r.i['+']), max: (p) => p.iMax, breakAt, tau, fix: 'შეამოწმეთ, მოკლედ ხომ არ არის ჩართული. დენის შესამცირებლად გაზარდეთ წრედის წინაღობა.' });
const HEADER = 'Connector_PinHeader_2.54mm:PinHeader_1x02_P2.54mm_Vertical';
/** კონტაქტი: შეკრული 50 mΩ, გახსნილი 1 GΩ. გახსნილ ღრეჩოში დაახლოებით 330 V-ზე ნაპერწკალი ჩნდება, ამას ორი დიოდი აღწერს. */
const contact = (a: string, b: string, closed: boolean): El[] => [{ k: 'R', a, b, r: closed ? 0.05 : 1e11 }, { k: 'D', a, b, is: 1e-15, n: 400 }, { k: 'D', a: b, b: a, is: 1e-15, n: 400 }];
const batteryArt: Prim[] = [
  { t: 'poly', pts: [[-2.032, 1.778], [2.032, 1.778]] }, { t: 'poly', pts: [[-1.016, 0.762], [1.016, 0.762]] }, { t: 'poly', pts: [[-2.032, -0.762], [2.032, -0.762]] }, { t: 'poly', pts: [[-1.016, -1.778], [1.016, -1.778]] },
  { t: 'poly', pts: [[1.27, 3.048], [2.286, 3.048]] }, { t: 'poly', pts: [[1.778, 3.556], [1.778, 2.54]] },
];
const volt = (r: Reading, a: string, b: string) => r.v[a] - r.v[b];

/** ფერი, ტიპური ძაბვა 20 mA-ზე, მიმდევრობითი წინაღობა, ეკრანის ფერი. */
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
      child: 'წრედის ტუმბოა: ის აიძულებს მუხტებს, იმოძრაონ. წითელი სადენი პლიუსია, შავი - მინუსი.',
      hobby: 'ლაბორატორიული კვების ბლოკი. აყენებთ ძაბვას და უდიდეს დასაშვებ დენს. თუ წრედი მეტს მოითხოვს, ბლოკი ძაბვას თავად შეამცირებს.',
      pro: 'CV/CC წყარო: ზღვრამდე მუდმივი ძაბვა 10 mΩ შიდა წინაღობით, ზღვარზე კი მუდმივი დენი. დენის შთანთქმა შეზღუდული არ არის.',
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
      child: 'ჩვეულებრივი ელემენტებია, როგორიც პულტშია. თითოეული 1.5 ვოლტს იძლევა და მიმდევრობით ჩართვისას ძაბვები იკრიბება.',
      hobby: 'ერთიდან ოთხამდე მიმდევრობით შეერთებული AA ელემენტი ბუდეში. დენი შეზღუდული არ არის, ამიტომ მოკლე ჩართვა საშიშია.',
      pro: 'მუდმივი ძაბვა შიდა წინაღობით. ელემენტის დაცლა სიმულაციაში ძაბვას არ ცვლის, მხოლოდ მუშაობის დრო ფასდება.',
    },
    params: [{ ...P('count', 'რამდენი ელემენტია', '', 2, 1, 4, 'child'), options: [1, 2, 3, 4].map((value) => ({ value, label: `${value} (${value * 1.5} V)` })) }, P('voltage', 'ერთი ელემენტის ძაბვა', 'V', 1.5, 0.8, 1.7), P('capacity', 'ტევადობა', 'Ah', 2.5, 0.1, 5), P('rInt', 'ერთი ელემენტის შიდა წინაღობა', 'Ω', 0.2, 0.01, 5, 'pro'), P('iMax', 'მაქსიმალური დენი', 'A', 1, 0.01, 10, 'pro')],
    pins: two(['+', '1', 'პლიუსი'], ['-', '2', 'მინუსი'], 3.302), graphics: batteryArt,
    footprint: HEADER, trust: 'typical', source: 'ტიპური ტუტე ელემენტი; შიდა წინაღობა სავარაუდოა', place: { kind: 'leads' }, limits: [drain(4, 6)],
    valueText: (p) => `${p.count}xAA ${tight(p.count * p.voltage, 'V')}`, elements: (p) => [{ k: 'V', a: '+', b: '-', v: p.count * p.voltage, r: p.count * p.rInt }],
  },
  {
    id: 'battery-9v', article: 'battery', name: '9 V ბატარეა', refPrefix: 'BT', group: 'წყაროები', basic: true,
    description: {
      child: 'ოთხკუთხა ბატარეაა. შიგნით ექვსი პატარა ელემენტია მიმდევრობით შეერთებული: 6 · 1.5 V = 9 V.',
      hobby: 'მოსახერხებელია მცირე დენის წრედებისთვის. შიდა წინაღობა საკმაოდ დიდი აქვს, ამიტომ დატვირთვისას ძაბვა შესამჩნევად ეცემა.',
      pro: 'მუდმივი ძაბვა შიდა წინაღობით. დაცლა სიმულაციაში ძაბვას არ ცვლის, მხოლოდ მუშაობის დრო ფასდება.',
    },
    params: [P('voltage', 'ძაბვა', 'V', 9, 5, 9.8), P('capacity', 'ტევადობა', 'Ah', 0.5, 0.05, 1.5), P('rInt', 'შიდა წინაღობა', 'Ω', 1.7, 0.1, 50, 'pro'), P('iMax', 'მაქსიმალური დენი', 'A', 0.3, 0.01, 5, 'pro')],
    pins: two(['+', '1', 'პლიუსი'], ['-', '2', 'მინუსი'], 3.302), graphics: batteryArt,
    footprint: HEADER, trust: 'typical', source: 'ტიპური ტუტე ბატარეა; შიდა წინაღობა სავარაუდოა', place: { kind: 'leads' }, limits: [drain(8, 6)],
    valueText: (p) => tight(p.voltage, 'V'), elements: (p) => [{ k: 'V', a: '+', b: '-', v: p.voltage, r: p.rInt }],
  },
  {
    id: 'cell-coin', article: 'battery', name: 'ღილაკიანი ელემენტი CR2032', refPrefix: 'BT', group: 'წყაროები',
    description: {
      child: 'მონეტის მსგავსი ელემენტია საათებისა და სათამაშოებისთვის. პატარა ბავშვს არ უნდა მოხვდეს: გადაყლაპვა ძალიან საშიშია!',
      hobby: 'ლითიუმის 3 V ელემენტი. მხოლოდ მცირე დენისთვისაა: რამდენიმე მილიამპერზე მეტის გაცემა უჭირს.',
      pro: 'მუდმივი ძაბვა შიდა წინაღობით, რომელიც დაცლისას მნიშვნელოვნად იზრდება. სიმულაციაში ის უცვლელია.',
    },
    params: [P('voltage', 'ძაბვა', 'V', 3, 2, 3.3), P('capacity', 'ტევადობა', 'Ah', 0.22, 0.02, 0.3), P('rInt', 'შიდა წინაღობა', 'Ω', 15, 1, 500, 'pro'), P('iMax', 'მაქსიმალური დენი', 'A', 0.015, 0.001, 0.1, 'pro')],
    pins: two(['+', '1', 'პლიუსი'], ['-', '2', 'მინუსი'], 3.302), graphics: batteryArt,
    footprint: 'Battery:BatteryHolder_Keystone_3034_1x20mm', trust: 'typical', source: 'ტიპური CR2032; შიდა წინაღობა სავარაუდოა', place: { kind: 'leads' }, limits: [drain(10, 10)],
    valueText: () => 'CR2032', elements: (p) => [{ k: 'V', a: '+', b: '-', v: p.voltage, r: p.rInt }],
  },
  {
    id: 'cell-liion', article: 'liion', name: 'ლითიუმ-იონის აკუმულატორი', refPrefix: 'BT', group: 'წყაროები',
    description: {
      child: 'დამუხტვადი ელემენტია, როგორიც ტელეფონებსა და ელექტრომობილებშია.',
      hobby: '18650 ზომის აკუმულატორი, 3.7 V. ძალიან დიდი დენის გაცემა შეუძლია, ამიტომ მოკლე ჩართვამ შეიძლება ხანძარი გამოიწვიოს.',
      pro: 'მუდმივი ძაბვა შიდა წინაღობით. დაცვის სქემა და დაცლის მრუდი გათვალისწინებული არ არის.',
    },
    params: [P('voltage', 'ძაბვა', 'V', 3.7, 2.8, 4.2), P('capacity', 'ტევადობა', 'Ah', 2.5, 0.1, 5), P('rInt', 'შიდა წინაღობა', 'Ω', 0.05, 0.005, 1, 'pro'), P('iMax', 'მაქსიმალური დენი', 'A', 5, 0.1, 30, 'pro')],
    pins: two(['+', '1', 'პლიუსი'], ['-', '2', 'მინუსი'], 3.302), graphics: batteryArt,
    footprint: 'Battery:BatteryHolder_Keystone_1042_1x18650', trust: 'typical', source: 'ტიპური 18650; შიდა წინაღობა სავარაუდოა', place: { kind: 'leads' }, limits: [drain(3, 4)],
    valueText: (p) => `18650 ${tight(p.voltage, 'V')}`, elements: (p) => [{ k: 'V', a: '+', b: '-', v: p.voltage, r: p.rInt }],
  },
  {
    id: 'generator', article: 'siggen', name: 'სიგნალის გენერატორი', refPrefix: 'G', group: 'წყაროები',
    description: {
      child: 'ისეთი წყაროა, რომლის ძაბვაც თავად იცვლება: ხან იზრდება, ხან მცირდება.',
      hobby: 'ცვლად ძაბვას ქმნის: სინუსოიდურს, მართკუთხასა და სამკუთხას. აყენებთ სიხშირეს, ამპლიტუდასა და მუდმივ დონეს.',
      pro: 'გამოსავალი 50 Ω-ია და იზოლირებულია. დაყენებული ამპლიტუდა უდატვირთო გამოსავალს შეესაბამება: 50 Ω დატვირთვაზე ის განახევრდება.',
    },
    params: [{ ...P('shape', 'ფორმა', '', 0, 0, 2, 'child'), options: [{ value: 0, label: 'სინუსოიდური' }, { value: 1, label: 'მართკუთხა' }, { value: 2, label: 'სამკუთხა' }] }, P('frequency', 'სიხშირე', 'Hz', 50, 0.1, 100000, 'child'), P('amplitude', 'ამპლიტუდა', 'V', 5, 0, 10, 'child'), P('offset', 'მუდმივი დონე', 'V', 0, -10, 10), P('duty', 'მაღალი ნაწილის წილი', '', 0.5, 0.05, 0.95, 'pro')],
    pins: two(['+', '1', 'გამოსავალი'], ['-', '2', 'საერთო'], 2.54),
    graphics: [{ t: 'circle', c: [0, 0], r: 2.54 }, { t: 'poly', pts: Array.from({ length: 17 }, (_, i): [number, number] => [Math.round((-1.6 + i * 0.2) * 1000) / 1000, Math.round(Math.sin((i / 8) * Math.PI) * 900) / 1000]) }],
    footprint: HEADER, trust: 'typical', source: 'ზოგადი ფუნქციური გენერატორი', place: { kind: 'leads' }, limits: [],
    valueText: (p) => `${['SIN', 'SQR', 'TRI'][p.shape]} ${tight(p.frequency, 'Hz')}`,
    elements: (p) => [{ k: 'V', a: '+', b: '-', v: p.offset, r: 50, wave: { shape: p.shape, f: p.frequency, amp: p.amplitude, duty: p.duty } }],
  },
  {
    id: 'resistor', article: 'resistance', name: 'რეზისტორი', refPrefix: 'R', group: 'პასიური', basic: true,
    description: {
      child: 'ეწინააღმდეგება მუხტების მოძრაობას, როგორც კენჭები წყლის მილში.',
      hobby: 'ზღუდავს დენს. მაგალითად, შუქდიოდს გადაწვისგან იცავს. მნიშვნელობა ფერადი რგოლებით წერია.',
      pro: 'წრფივი წინაღობა. გამოთვლა ნომინალურ მნიშვნელობას იყენებს.',
    },
    params: [P('resistance', 'წინაღობა', 'Ω', 330, 0.1, 1e8, 'child'), P('power', 'ნომინალური სიმძლავრე', 'W', 0.25, 0.05, 50)],
    pins: two(['1', '1'], ['2', '2'], 2.54), graphics: [{ t: 'rect', a: [-1.016, 2.54], b: [1.016, -2.54] }],
    footprint: 'Resistor_THT:R_Axial_DIN0207_L6.3mm_D2.5mm_P10.16mm_Horizontal', trust: 'typical', source: 'ზოგადი გამომყვანიანი რეზისტორი',
    place: { kind: 'flex', pins: ['1', '2'], span: 4 * G, min: 3.9 * G, max: 14 * G },
    limits: [heat((p) => p.power, 3, 4, 'გაზარდეთ წინაღობა ან აირჩიეთ მეტი სიმძლავრის რეზისტორი.')],
    valueText: (p) => tight(p.resistance, 'Ω'), elements: (p) => [{ k: 'R', a: '1', b: '2', r: p.resistance }],
  },
  {
    id: 'potentiometer', article: 'rheostat', name: 'ცვლადი წინაღობა', refPrefix: 'RV', group: 'პასიური', basic: true,
    description: {
      child: 'სახელურს ატრიალებთ და წინაღობა იცვლება, როგორც ხმის რეგულატორში.',
      hobby: 'სამი ფეხი აქვს. განაპირა ფეხებს შორის წინაღობა უცვლელია, შუა ფეხი კი მათ შორის მოძრაობს.',
      pro: 'წრფივი პოტენციომეტრი, ბოლოებზე 1 Ω ნარჩენი წინაღობით.',
    },
    params: [P('resistance', 'სრული წინაღობა', 'Ω', 10000, 10, 1e7, 'child'), P('power', 'ნომინალური სიმძლავრე', 'W', 0.5, 0.05, 5)],
    pins: [
      { id: '1', number: '1', label: 'უძრავი ფეხი 1', x: 0, y: 5.08, dir: 270, length: 2.54 }, { id: 'W', number: '2', label: 'მცოცი კონტაქტი', x: 5.08, y: 0, dir: 180, length: 2.54 },
      { id: '2', number: '3', label: 'უძრავი ფეხი 2', x: 0, y: -5.08, dir: 90, length: 2.54 },
    ],
    graphics: [{ t: 'rect', a: [-1.016, 2.54], b: [1.016, -2.54] }, { t: 'poly', pts: [[2.54, 0], [1.27, 0]] }, { t: 'poly', pts: [[1.016, 0], [2.032, 0.508], [2.032, -0.508], [1.016, 0]], fill: true }],
    footprint: 'Potentiometer_THT:Potentiometer_Bourns_3296W_Vertical', trust: 'typical', source: 'ზოგადი წრფივი პოტენციომეტრი',
    place: inline('1', 'W', '2'), control: { kind: 'slider', label: 'სახელური', min: 0, max: 1, default: 0.5, text: (v) => `${Math.round(v * 100)}%` },
    limits: [heat((p) => p.power, 3, 4, 'მიმდევრობით დაამატეთ რეზისტორი.')], valueText: (p) => tight(p.resistance, 'Ω'),
    elements: (p, c) => [{ k: 'R', a: '1', b: 'W', r: 1 + p.resistance * c }, { k: 'R', a: 'W', b: '2', r: 1 + p.resistance * (1 - c) }],
  },
  {
    id: 'photoresistor', article: 'photo', name: 'ფოტორეზისტორი', refPrefix: 'R', group: 'პასიური', basic: true,
    description: {
      child: 'სინათლეს „ხედავს“: რაც უფრო ნათელა, მით ადვილად ატარებს დენს.',
      hobby: 'განათების ზრდისას მისი წინაღობა მცირდება. გამოიყენება ღამის ნათურებში.',
      pro: 'R = R₁₀ · (E / 10 lx)^−γ. R₁₀ არის წინაღობა 10 ლუქსზე.',
    },
    params: [P('r10', 'წინაღობა 10 lx-ზე', 'Ω', 10000, 100, 1e6, 'child'), P('gamma', 'γ', '', 0.7, 0.3, 1.2, 'pro'), P('power', 'ნომინალური სიმძლავრე', 'W', 0.1, 0.02, 1)],
    pins: two(['1', '1'], ['2', '2'], 2.54), graphics: [{ t: 'rect', a: [-1.016, 2.54], b: [1.016, -2.54] }, ...lightArrows],
    footprint: 'OptoDevice:R_LDR_5.1x4.3mm_P3.4mm_Vertical', trust: 'typical', source: 'ტიპური CdS ფოტორეზისტორი',
    place: { kind: 'flex', pins: ['1', '2'], span: 2 * G, min: G, max: 6 * G },
    control: { kind: 'slider', label: 'განათება', min: -1, max: 4, default: 2, text: (v) => eng(10 ** v, 'lx') },
    limits: [heat((p) => p.power, 3, 3, 'მიმდევრობით დაამატეთ რეზისტორი.')], valueText: (p) => `LDR ${tight(p.r10, 'Ω')}`,
    elements: (p, c) => [{ k: 'R', a: '1', b: '2', r: p.r10 * (10 ** c / 10) ** -p.gamma }],
  },
  {
    id: 'thermistor', article: 'thermistor', name: 'თერმისტორი', refPrefix: 'TH', group: 'პასიური',
    description: {
      child: 'სიცხეს „გრძნობს“: რაც უფრო თბილა, მით ადვილად ატარებს დენს.',
      hobby: 'გათბობისას მისი წინაღობა მცირდება. გამოიყენება თერმომეტრებსა და 3D პრინტერებში.',
      pro: 'NTC, R = R₂₅ · exp(B(1/T − 1/298.15 K)). საკუთარი დენით გათბობა გათვალისწინებული არ არის.',
    },
    params: [P('r25', 'წინაღობა 25 °C-ზე', 'Ω', 10000, 10, 1e6, 'child'), P('beta', 'მუდმივა B', 'K', 3950, 1500, 6000, 'pro'), P('power', 'ნომინალური სიმძლავრე', 'W', 0.05, 0.005, 1)],
    pins: two(['1', '1'], ['2', '2'], 2.54), graphics: [{ t: 'rect', a: [-1.016, 2.54], b: [1.016, -2.54] }, { t: 'poly', pts: [[-2.54, 3.302], [-2.54, 2.032], [2.54, -2.032]] }],
    footprint: 'Capacitor_THT:C_Disc_D3.0mm_W2.0mm_P2.50mm', trust: 'typical', source: 'ტიპური 10 kΩ NTC, B = 3950 K',
    place: { kind: 'flex', pins: ['1', '2'], span: 2 * G, min: G, max: 6 * G },
    control: { kind: 'slider', label: 'ტემპერატურა', min: -20, max: 120, default: 25, text: (v) => `${Math.round(v)} °C` },
    limits: [heat((p) => p.power, 3, 3, 'მიმდევრობით დაამატეთ რეზისტორი.')], valueText: (p) => `NTC ${tight(p.r25, 'Ω')}`,
    elements: (p, c) => [{ k: 'R', a: '1', b: '2', r: ntc(p.r25, p.beta, c) }],
  },
  {
    id: 'capacitor', article: 'captypes', name: 'კერამიკული კონდენსატორი', refPrefix: 'C', group: 'პასიური',
    description: {
      child: 'მუხტის პაწაწინა ავზია. ძალიან სწრაფად ივსება და იცლება.',
      hobby: 'მცირე ტევადობისაა და პოლარობა არ აქვს. ხშირად ხელშეშლების ჩასახშობად იყენებენ.',
      pro: 'ტევადობა მცირე ESR-ით. ტევადობის ძაბვაზე დამოკიდებულება გათვალისწინებული არ არის.',
    },
    params: [P('capacitance', 'ტევადობა', 'F', 1e-7, 1e-12, 1e-4, 'child'), P('esr', 'ESR', 'Ω', 0.05, 1e-3, 100, 'pro'), P('vMax', 'ზღვრული ძაბვა', 'V', 50, 5, 1000)],
    pins: two(['1', '1'], ['2', '2'], 4.318), graphics: [{ t: 'poly', pts: [[-2.032, 0.762], [2.032, 0.762]] }, { t: 'poly', pts: [[-2.032, -0.762], [2.032, -0.762]] }],
    footprint: 'Capacitor_THT:C_Disc_D5.0mm_W2.5mm_P5.00mm', trust: 'typical', source: 'ESR სავარაუდოა',
    place: { kind: 'flex', pins: ['1', '2'], span: 2 * G, min: G, max: 5 * G },
    limits: [{ label: 'ძაბვა', unit: 'V', value: (r) => Math.abs(volt(r, '1', '2')), max: (p) => p.vMax, breakAt: 1.5, tau: 0.5, fix: 'აირჩიეთ უფრო მაღალი ზღვრული ძაბვის კონდენსატორი.' }],
    valueText: (p) => tight(p.capacitance, 'F'), elements: (p) => [{ k: 'C', a: '1', b: '2', c: p.capacitance, esr: p.esr }],
  },
  {
    id: 'capacitor-pol', article: 'captypes', name: 'ელექტროლიტური კონდენსატორი', refPrefix: 'C', group: 'პასიური', basic: true,
    description: {
      child: 'მუხტის ავზია: ჯერ ივსება, მერე გასცემს. პლიუსი და მინუსი არ უნდა აგვერიოს!',
      hobby: 'დიდი ტევადობა აქვს. მინუს ფეხი კორპუსზე ღია ზოლითაა მონიშნული.',
      pro: 'ტევადობა მიმდევრობითი ეკვივალენტური წინაღობით (ESR). გაჟონვის დენი გათვალისწინებული არ არის.',
    },
    params: [P('capacitance', 'ტევადობა', 'F', 1e-4, 1e-7, 1, 'child'), P('esr', 'ESR', 'Ω', 0.5, 1e-3, 100, 'pro'), P('vMax', 'ზღვრული ძაბვა', 'V', 16, 2, 500)],
    pins: two(['+', '1', 'პლიუსი'], ['-', '2', 'მინუსი'], 4.064),
    graphics: [
      { t: 'rect', a: [-2.286, 1.016], b: [2.286, 0.508] }, { t: 'rect', a: [-2.286, -0.508], b: [2.286, -1.016] },
      { t: 'poly', pts: [[-2.286, 2.286], [-1.27, 2.286]] }, { t: 'poly', pts: [[-1.778, 2.794], [-1.778, 1.778]] },
    ],
    footprint: 'Capacitor_THT:CP_Radial_D6.3mm_P2.50mm', trust: 'typical', source: 'ESR სავარაუდოა',
    place: { kind: 'flex', pins: ['+', '-'], span: G, min: G, max: 4 * G },
    limits: [
      { label: 'ძაბვა', unit: 'V', value: (r) => Math.max(0, volt(r, '+', '-')), max: (p) => p.vMax, breakAt: 1.3, tau: 1, fix: 'აირჩიეთ უფრო მაღალი ზღვრული ძაბვის კონდენსატორი.' },
      { label: 'შებრუნებული ძაბვა', unit: 'V', value: (r) => Math.max(0, volt(r, '-', '+')), max: () => 1, breakAt: 1.5, tau: 1, fix: 'გადაატრიალეთ: პლიუს ფეხი უფრო მაღალ ძაბვასთან უნდა იყოს.' },
    ],
    valueText: (p) => tight(p.capacitance, 'F'), elements: (p) => [{ k: 'C', a: '+', b: '-', c: p.capacitance, esr: p.esr }],
  },
  {
    id: 'inductor', article: 'coil', name: 'კოჭა', refPrefix: 'L', group: 'პასიური',
    description: {
      child: 'დახვეული სადენია. დენის უეცარ ცვლილებას ეწინააღმდეგება.',
      hobby: 'მაგნიტურ ველში ინახავს ენერგიას. დენის უცბად გაწყვეტისას მაღალ ძაბვას ქმნის.',
      pro: 'ინდუქტივობა გრაგნილის მუდმივი წინაღობით (DCR). გაჯერება გათვალისწინებული არ არის.',
    },
    params: [P('inductance', 'ინდუქტივობა', 'H', 1e-3, 1e-7, 10, 'child'), P('dcr', 'კოჭის მავთულის წინაღობა', 'Ω', 5, 1e-3, 1e4, 'pro'), P('iMax', 'მაქსიმალური დენი', 'A', 0.2, 1e-3, 20)],
    pins: two(['1', '1'], ['2', '2'], 2.54), graphics: arcs.map((pts) => ({ t: 'poly', pts })),
    footprint: 'Inductor_THT:L_Axial_L7.0mm_D3.3mm_P10.16mm_Horizontal_Fastron_MICC', trust: 'typical', source: 'ზოგადი აქსიალური კოჭა',
    place: { kind: 'flex', pins: ['1', '2'], span: 4 * G, min: 3.9 * G, max: 14 * G },
    limits: [current('1', (p) => p.iMax, 3, 3, 'მიმდევრობით დაამატეთ რეზისტორი.')], valueText: (p) => tight(p.inductance, 'H'),
    elements: (p) => [{ k: 'L', a: '1', b: '2', l: p.inductance, dcr: p.dcr }],
  },
  {
    id: 'speaker', article: 'speaker', name: 'დინამიკი', refPrefix: 'LS', group: 'ბგერა',
    description: {
      child: 'დენს ხმად აქცევს: კოჭა მაგნიტის ველში ირხევა და ჰაერს არხევს.',
      hobby: '8 Ω-იანი პატარა დინამიკი. მუდმივ დენს ნუ მიაწვდით: ხმა არ გამოვა, კოჭა კი გაცხელდება.',
      pro: 'კოჭის წინაღობა და ინდუქტივობა. მექანიკური რეზონანსი გათვალისწინებული არ არის.',
    },
    params: [P('resistance', 'კოჭის წინაღობა', 'Ω', 8, 2, 200, 'child'), P('inductance', 'კოჭის ინდუქტივობა', 'H', 1e-4, 1e-6, 0.01, 'pro'), P('power', 'ნომინალური სიმძლავრე', 'W', 0.25, 0.05, 100)],
    pins: two(['1', '1'], ['2', '2'], 3.81), graphics: [{ t: 'rect', a: [-1.27, 1.27], b: [0.508, -1.27] }, { t: 'poly', pts: [[0.508, 1.27], [2.54, 3.302], [2.54, -3.302], [0.508, -1.27]] }],
    footprint: HEADER, trust: 'typical', source: 'ტიპური 8 Ω, 0.25 W დინამიკი', place: { kind: 'flex', pins: ['1', '2'], span: 4 * G, min: 3.9 * G, max: 14 * G },
    limits: [heat((p) => p.power, 2, 3, 'მიმდევრობით დაამატეთ რეზისტორი ან შეამცირეთ ძაბვა.')], valueText: (p) => tight(p.resistance, 'Ω'),
    elements: (p) => [{ k: 'L', a: '1', b: '2', l: p.inductance, dcr: p.resistance }],
  },
  {
    id: 'microphone', article: 'microphone', name: 'მიკროფონი', refPrefix: 'MK', group: 'ბგერა',
    description: {
      child: 'ხმას დენის ცვლილებად აქცევს.',
      hobby: 'ელექტრეტული მიკროფონი. კვება რეზისტორის გავლით სჭირდება, სიგნალი კი მილივოლტებია.',
      pro: 'დენის წყარო 0.25 mA, რომელსაც ბგერის წნევა ცვლის. მგრძნობელობა −40 dBV/Pa 2.2 kΩ დატვირთვით. ბგერა სინუსოიდურია.',
    },
    params: [P('frequency', 'ბგერის სიხშირე', 'Hz', 440, 20, 20000, 'child'), P('iBias', 'მოხმარებული დენი', 'A', 2.5e-4, 5e-5, 1e-3, 'pro')],
    pins: two(['+', '1', 'პლიუსი'], ['-', '2', 'მინუსი'], 2.54), graphics: [{ t: 'circle', c: [0, 0], r: 2.54 }, { t: 'poly', pts: [[-2.54, 2.54], [-2.54, -2.54]] }, { t: 'poly', pts: [[0.762, 3.556], [1.778, 3.556]] }, { t: 'poly', pts: [[1.27, 4.064], [1.27, 3.048]] }],
    footprint: 'Sensor_Audio:POM-2244P-C3310-2-R', trust: 'typical', source: 'ტიპური ელექტრეტული კაფსულა', place: { kind: 'flex', pins: ['+', '-'], span: G, min: G, max: 4 * G },
    control: { kind: 'slider', label: 'ხმამაღლობა', min: 40, max: 110, default: 80, text: (v) => `${Math.round(v)} dB` },
    limits: [{ label: 'ძაბვა', unit: 'V', value: (r) => Math.abs(volt(r, '+', '-')), max: () => 10, breakAt: 1.3, tau: 0.5, fix: 'მიკროფონთან მიმდევრობით ჩართეთ 2.2 kΩ რეზისტორი და შეამცირეთ კვების ძაბვა.' }],
    valueText: () => 'Electret',
    // ველის ტრანზისტორი კაფსულის შიგნით: 94 dB (1 Pa) 2.2 kΩ-ზე 10 mV მოქმედ ძაბვას იძლევა
    elements: (p, c) => [{ k: 'V', a: '_g', b: '-', v: 0, r: 1000, wave: { shape: 0, f: p.frequency, amp: (0.01 * Math.SQRT2 * 10 ** ((c - 94) / 20)) / (2 * p.iBias * 2200), duty: 0.5 } }, { k: 'M', d: '+', g: '_g', s: '-', vto: -1, kp: 2 * p.iBias, lambda: 0.005 }],
  },
  {
    id: 'led', article: 'led', name: 'შუქდიოდი', refPrefix: 'D', group: 'ნახევარგამტარი', basic: true,
    description: {
      child: 'პატარა ნათურაა, რომელიც დენს მხოლოდ ერთი მიმართულებით ატარებს. გრძელი ფეხი პლიუსია.',
      hobby: 'ანათებს პირდაპირი ჩართვისას. რეზისტორის გარეშე ადვილად იწვის.',
      pro: 'შოკლის მოდელი მიმდევრობითი წინაღობით, შერჩეული ტიპურ ძაბვაზე 20 mA-ის დროს.',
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
      current('A', (p) => p.iMax, 3, 0.15, 'შუქდიოდთან მიმდევრობით ჩართეთ რეზისტორი, მაგალითად 330 Ω.'),
      { label: 'შებრუნებული ძაბვა', unit: 'V', value: (r) => Math.max(0, volt(r, 'K', 'A')), max: () => 5, breakAt: 1.6, tau: 0.5, fix: 'გადაატრიალეთ შუქდიოდი.' },
    ],
    valueText: (p) => `LED ${ledColors[p.color].latin}`,
    elements: (p) => { const c = ledColors[p.color]; return [{ k: 'D', a: 'A', b: '_j', is: ledIs(c), n: c.n }, { k: 'R', a: '_j', b: 'K', r: c.rs }]; },
  },
  {
    id: 'diode', article: 'diode', name: 'დიოდი', refPrefix: 'D', group: 'ნახევარგამტარი',
    description: {
      child: 'ცალმხრივი კარია დენისთვის: ერთი მიმართულებით უშვებს, მეორით არა.',
      hobby: 'პირდაპირი ჩართვისას მასზე დაახლოებით 0.7 V ეცემა. კათოდი შავი რგოლითაა მონიშნული.',
      pro: 'შოკლის მოდელი 1N4148-ის ტიპის დიოდისთვის. გარღვევა და ტევადობა გათვალისწინებული არ არის.',
    },
    params: [P('iMax', 'მაქსიმალური დენი', 'A', 0.2, 1e-3, 10), P('vMax', 'მაქს. უკუძაბვა', 'V', 100, 5, 2000)],
    pins: two(['A', '2', 'ანოდი (+)'], ['K', '1', 'კათოდი (−)'], 3.81),
    graphics: [{ t: 'poly', pts: [[-1.27, 1.27], [1.27, 1.27], [0, -1.27], [-1.27, 1.27]] }, { t: 'poly', pts: [[-1.27, -1.27], [1.27, -1.27]] }],
    footprint: 'Diode_THT:D_DO-35_SOD27_P7.62mm_Horizontal', trust: 'typical', source: 'გამარტივებული ტიპური პარამეტრები',
    place: { kind: 'flex', pins: ['A', 'K'], span: 3 * G, min: 2.9 * G, max: 12 * G },
    limits: [current('A', (p) => p.iMax, 3, 0.3, 'მიმდევრობით ჩართეთ რეზისტორი.'), { label: 'უკუძაბვა', unit: 'V', value: (r) => Math.max(0, volt(r, 'K', 'A')), max: (p) => p.vMax, breakAt: 1.2, tau: 0.3, fix: 'აირჩიეთ დიოდი უფრო მაღალი უკუძაბვით.' }],
    valueText: () => '1N4148', elements: () => [{ k: 'D', a: 'A', b: '_j', is: 2.5e-9, n: 1.75 }, { k: 'R', a: '_j', b: 'K', r: 0.6 }],
  },
  {
    id: 'photodiode', article: 'photodiode', name: 'ფოტოდიოდი', refPrefix: 'D', group: 'ნახევარგამტარი',
    description: {
      child: 'დიოდია, რომელშიც სინათლე დენს აჩენს.',
      hobby: 'უკუღმა რთავენ: დენი განათების პროპორციულია და წამის მემილიონედში იცვლება.',
      pro: 'შოკლის დიოდი, ფოტოდენი S · E და 1 GΩ გაჟონვის წინაღობა. გადასასვლელის ტევადობა გათვალისწინებული არ არის.',
    },
    params: [P('sens', 'დენი 1000 lx-ზე', 'A', 7e-5, 1e-7, 1e-2, 'hobby'), P('iMax', 'მაქსიმალური დენი', 'A', 0.05, 1e-3, 1)],
    pins: two(['A', '2', 'ანოდი (+)'], ['K', '1', 'კათოდი (−)'], 3.81),
    graphics: [{ t: 'poly', pts: [[-1.27, 1.27], [1.27, 1.27], [0, -1.27], [-1.27, 1.27]] }, { t: 'poly', pts: [[-1.27, -1.27], [1.27, -1.27]] }, ...lightArrows],
    footprint: 'LED_THT:LED_D5.0mm', trust: 'typical', source: 'BPW34-ის მსგავსი მგრძნობელობა', place: { kind: 'flex', pins: ['A', 'K'], span: G, min: G, max: 4 * G },
    control: { kind: 'slider', label: 'განათება', min: -1, max: 4, default: 2.7, text: (v) => eng(10 ** v, 'lx') },
    limits: [current('A', (p) => p.iMax, 3, 0.3, 'მიმდევრობით ჩართეთ რეზისტორი.')], valueText: () => 'Photodiode',
    elements: (p, c) => [{ k: 'D', a: 'A', b: 'K', is: 5e-11, n: 1 }, { k: 'V', a: 'A', b: 'K', v: (p.sens * 10 ** c * 1e9) / 1000, r: 1e9 }],
  },
  ...([['npn', 'NPN ტრანზისტორი', '2N3904', false], ['pnp', 'PNP ტრანზისტორი', '2N3906', true]] as const).map(([id, name, value, pnp]): ComponentDef => ({
    id, article: 'transistor', name, refPrefix: 'Q', group: 'ნახევარგამტარი',
    description: {
      child: pnp ? 'დენის ონკანია, რომელიც მაშინ იღება, როცა ბაზიდან სუსტი დენი გამოდის.' : 'დენის ონკანია: ბაზაში შესული სუსტი დენი დიდ დენს უღებს გზას.',
      hobby: pnp ? 'იხსნება, როცა ბაზა ემიტერზე დაახლოებით 0.7 V-ით დაბალია.' : 'იხსნება, როცა ბაზა ემიტერზე დაახლოებით 0.7 V-ით მაღალია.',
      pro: 'ებერს-მოლის მოდელი ერლის ეფექტით. ტევადობები და β-ს დენზე დამოკიდებულება გათვალისწინებული არ არის.',
    },
    params: [P('beta', 'გაძლიერება β', '', pnp ? 180 : 200, 5, 1000, 'pro'), P('icMax', 'კოლექტორის მაქს. დენი', 'A', 0.2, 1e-3, 10), P('power', 'მაქს. სიმძლავრე', 'W', 0.625, 0.05, 50)],
    pins: bjtPins(pnp ? -1 : 1),
    graphics: bjtArt(pnp ? [[1.27, 1.27], [2.286, 1.778], [1.778, 2.286], [1.27, 1.27]] : [[1.27, -1.778], [1.778, -1.27], [2.286, -2.286], [1.27, -1.778]]),
    footprint: 'Package_TO_SOT_THT:TO-92_Inline', trust: 'typical', source: 'გამარტივებული ტიპური პარამეტრები', place: inline('E', 'B', 'C'),
    limits: [current('C', (p) => p.icMax, 2, 0.5, 'შეზღუდეთ კოლექტორის დენი რეზისტორით.'), current('B', (p) => p.icMax / 4, 2, 0.3, 'ბაზასთან მიმდევრობით ჩართეთ რეზისტორი.'), heat((p) => p.power, 1.5, 2, 'შეამცირეთ დენი ან ძაბვა ტრანზისტორზე.'), { label: 'ძაბვა კოლექტორზე', unit: 'V', value: (r) => Math.abs(volt(r, 'C', 'E')), max: () => 40, breakAt: 1.2, tau: 1e-3, fix: 'შეამცირეთ ძაბვა. თუ ტრანზისტორი კოჭას მართავს, კოჭის პარალელურად ჩართეთ დიოდი.' }],
    valueText: () => value, elements: (p) => [{ k: 'Q', c: 'C', b: 'B', e: 'E', is: 6.7e-15, bf: p.beta, br: 2, vaf: 75, pnp }],
  })),
  {
    id: 'nmos', article: 'mosfet', name: 'ველის ტრანზისტორი (N)', refPrefix: 'Q', group: 'ნახევარგამტარი',
    description: {
      child: 'დენის ონკანია, რომელსაც ძაბვა აღებს და არა დენი.',
      hobby: 'იხსნება, როცა ჩამკეტზე ძაბვა ზღვრულს გადააჭარბებს. ჩამკეტი დენს თითქმის არ მოიხმარს.',
      pro: 'პირველი დონის მოდელი შიდა დიოდით. ჩამკეტის ტევადობა გათვალისწინებული არ არის.',
    },
    params: [P('vth', 'ზღვრული ძაბვა', 'V', 2.1, 0.3, 10), P('kp', 'გამტარობის კოეფიციენტი', 'A/V²', 0.15, 1e-3, 100, 'pro'), P('idMax', 'მაქსიმალური დენი', 'A', 0.2, 1e-3, 100), P('power', 'მაქს. სიმძლავრე', 'W', 0.4, 0.05, 200)],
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
    limits: [current('D', (p) => p.idMax, 2.5, 0.5, 'შეზღუდეთ დენი რეზისტორით.'), heat((p) => p.power, 1.5, 2, 'შეამცირეთ დენი ან გაზარდეთ ძაბვა ჩამკეტზე.'), { label: 'ძაბვა ჩამკეტზე', unit: 'V', value: (r) => Math.abs(volt(r, 'G', 'S')), max: () => 20, breakAt: 1.2, tau: 0.05, fix: 'ჩამკეტზე 20 V-ზე მეტი არ უნდა მოვდოთ.' }],
    valueText: () => '2N7000', elements: (p) => [{ k: 'M', d: 'D', g: 'G', s: 'S', vto: p.vth, kp: p.kp, lambda: 0.01 }, { k: 'D', a: 'S', b: 'D', is: 1e-14, n: 1 }],
  },
  {
    id: 'switch', article: 'contacts', name: 'ჩამრთველი', refPrefix: 'SW', group: 'მართვა', basic: true,
    description: {
      child: 'ხიდია: ჩართვისას გზა იკვრება და დენი გადის.',
      hobby: 'კრავს ან წყვეტს წრედს და მდგომარეობას ინარჩუნებს.',
      pro: 'წინაღობა: 50 mΩ ჩართული, 100 GΩ გამორთული. კონტაქტის ვიბრაცია გათვალისწინებული არ არის.',
    },
    params: [P('iMax', 'მაქსიმალური დენი', 'A', 1, 0.01, 50)],
    pins: [{ id: '1', number: '1', x: -5.08, y: 0, dir: 0, length: 2.54 }, { id: '2', number: '2', x: 5.08, y: 0, dir: 180, length: 2.54 }],
    graphics: [{ t: 'circle', c: [-2.032, 0], r: 0.508 }, { t: 'circle', c: [2.032, 0], r: 0.508 }, { t: 'poly', pts: [[-1.524, 0.254], [1.524, 1.778]] }],
    footprint: 'Button_Switch_THT:SW_DIP_SPSTx01_Slide_9.78x4.72mm_W7.62mm_P2.54mm', trust: 'typical', source: 'კონტაქტის წინაღობა სავარაუდოა',
    place: { kind: 'rigid', pins: { 1: [[0, 0]], 2: [[0, 3 * G]] } }, control: { kind: 'toggle', label: 'მდგომარეობა', min: 0, max: 1, default: 0, text: (v) => (v ? 'ჩართული' : 'გამორთული') },
    limits: [current('1', (p) => p.iMax, 3, 2, 'შეამცირეთ დენი.')], valueText: () => 'SPST', elements: (_, c) => contact('1', '2', !!c),
  },
  {
    id: 'relay', article: 'relay', name: 'რელე', refPrefix: 'K', group: 'მართვა',
    description: {
      child: 'ელექტრომაგნიტით მართული ჩამრთველია: სუსტი დენი კოჭაში დიდ დენს რთავს.',
      hobby: 'კოჭაში დენის გავლისას ორივე გადამრთველი C კონტაქტს NC-დან NO-ზე გადართავს. კოჭისა და კონტაქტების წრედები ერთმანეთისგან იზოლირებულია.',
      pro: 'DIP ზომის 2-პოლუსიანი რელე. ირთვება ნომინალური დენის 75%-ზე, იხსნება 10%-ზე, გადართვას 5 ms სჭირდება. კონტაქტის ვიბრაცია გათვალისწინებული არ არის.',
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
      { label: 'კოჭის ძაბვა', unit: 'V', value: (r, p) => Math.abs(r.i.A1) * p.resistance, max: (p) => p.voltage * 1.3, breakAt: 1.5, tau: 3, fix: 'კოჭას იმ ძაბვაზე მეტი არ მისცეთ, რაზეც გათვლილია.' },
      { label: 'კონტაქტის დენი', unit: 'A', value: (r) => Math.max(Math.abs(r.i.C1), Math.abs(r.i.C2)), max: (p) => p.iMax, breakAt: 3, tau: 2, fix: 'აირჩიეთ უფრო მძლავრი რელე.' },
    ],
    valueText: (p) => `Relay ${tight(p.voltage, 'V')}`,
    // control: 1, როცა კოჭას ღუზა მიზიდული აქვს; მას სიმულაცია ითვლის
    elements: (p, c) => [{ k: 'L', a: 'A1', b: 'A2', l: p.inductance, dcr: p.resistance }, ...contact('C1', 'NC1', !c), ...contact('C1', 'NO1', !!c), ...contact('C2', 'NC2', !c), ...contact('C2', 'NO2', !!c)],
  },
  {
    id: 'button', article: 'contacts', name: 'ღილაკი', refPrefix: 'SW', group: 'მართვა', basic: true,
    description: {
      child: 'დენი მხოლოდ მაშინ გადის, როცა თითს აჭერთ.',
      hobby: 'ოთხი ფეხი აქვს, მაგრამ ისინი წყვილ-წყვილადაა შეერთებული. დაჭერა ამ ორ წყვილს აკავშირებს.',
      pro: 'წინაღობა: 50 mΩ დაჭერილი, 100 GΩ აშვებული. კონტაქტის ვიბრაცია გათვალისწინებული არ არის.',
    },
    params: [P('iMax', 'მაქსიმალური დენი', 'A', 0.05, 0.01, 10)],
    pins: [{ id: '1', number: '1', x: -5.08, y: 0, dir: 0, length: 2.54 }, { id: '2', number: '2', x: 5.08, y: 0, dir: 180, length: 2.54 }],
    graphics: [{ t: 'circle', c: [-2.032, 0], r: 0.508 }, { t: 'circle', c: [2.032, 0], r: 0.508 }, { t: 'poly', pts: [[-2.032, 1.27], [2.032, 1.27]] }, { t: 'poly', pts: [[0, 1.27], [0, 2.794]] }],
    footprint: 'Button_Switch_THT:SW_PUSH_6mm', trust: 'typical', source: 'კონტაქტის წინაღობა სავარაუდოა',
    place: { kind: 'rigid', pins: { 1: [[0, 0], [0, 3 * G]], 2: [[2 * G, 0], [2 * G, 3 * G]] } }, control: { kind: 'hold', label: 'დააჭირეთ', min: 0, max: 1, default: 0, text: (v) => (v ? 'დაჭერილი' : 'აშვებული') },
    limits: [current('1', (p) => p.iMax, 10, 2, 'შეამცირეთ დენი.')], valueText: () => 'PUSH', elements: (_, c) => contact('1', '2', !!c),
  },
];

export const library = new Map(defs.map((d) => [d.id, d]));
export function defOf(id: string): ComponentDef {
  const d = library.get(id);
  if (!d) throw new Error(`უცნობი კომპონენტი: ${id}`);
  return d;
}
/** წყარო დაფის გარეთ დგას და სადენებით უერთდება. */
export const isSource = (id: string) => defOf(id).place.kind === 'leads';
export const defaults = (d: ComponentDef): Params => Object.fromEntries(d.params.map((q) => [q.key, q.default]));
export const elementsOf = (def: string, p: Params, control: number | undefined, broken = false): El[] => (broken ? [] : defOf(def).elements(p, control ?? defOf(def).control?.default ?? 0));
const rank = { child: 0, hobby: 1, pro: 2 } as const;
export const visibleAt = (need: keyof typeof rank, level: keyof typeof rank) => rank[level] >= rank[need];
export const trustLabel = { ideal: 'იდეალური', typical: 'ტიპური', vendor: 'მწარმოებლის მოდელი', measured: 'გაზომვით შემოწმებული' } as const;
