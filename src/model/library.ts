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

const defs: ComponentDef[] = [
  {
    id: 'supply', name: 'კვების ბლოკი', refPrefix: 'V', group: 'კვება', basic: true,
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
    id: 'resistor', name: 'რეზისტორი', refPrefix: 'R', group: 'პასიური', basic: true,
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
    id: 'potentiometer', name: 'ცვლადი წინაღობა', refPrefix: 'RV', group: 'პასიური', basic: true,
    description: {
      child: 'სახელურს ატრიალებთ და წინაღობა იცვლება, როგორც ხმის რეგულატორში.',
      hobby: 'სამი ფეხი აქვს. განაპირა ფეხებს შორის წინაღობა უცვლელია, შუა ფეხი კი მათ შორის მოძრაობს.',
      pro: 'წრფივი პოტენციომეტრი, ბოლოებზე 1 Ω ნარჩენი წინაღობით.',
    },
    params: [P('resistance', 'სრული წინაღობა', 'Ω', 10000, 10, 1e7, 'child'), P('power', 'ნომინალური სიმძლავრე', 'W', 0.5, 0.05, 5)],
    pins: [
      { id: '1', number: '1', label: 'უძრავი ფეხი 1', x: 0, y: 5.08, dir: 270, length: 2.54 }, { id: 'W', number: '2', label: 'მცოცი ფეხი', x: 5.08, y: 0, dir: 180, length: 2.54 },
      { id: '2', number: '3', label: 'უძრავი ფეხი 2', x: 0, y: -5.08, dir: 90, length: 2.54 },
    ],
    graphics: [{ t: 'rect', a: [-1.016, 2.54], b: [1.016, -2.54] }, { t: 'poly', pts: [[2.54, 0], [1.27, 0]] }, { t: 'poly', pts: [[1.016, 0], [2.032, 0.508], [2.032, -0.508], [1.016, 0]], fill: true }],
    footprint: 'Potentiometer_THT:Potentiometer_Bourns_3296W_Vertical', trust: 'typical', source: 'ზოგადი წრფივი პოტენციომეტრი',
    place: inline('1', 'W', '2'), control: { kind: 'slider', label: 'სახელური', min: 0, max: 1, default: 0.5, text: (v) => `${Math.round(v * 100)}%` },
    limits: [heat((p) => p.power, 3, 4, 'მიმდევრობით დაამატეთ რეზისტორი.')], valueText: (p) => tight(p.resistance, 'Ω'),
    elements: (p, c) => [{ k: 'R', a: '1', b: 'W', r: 1 + p.resistance * c }, { k: 'R', a: 'W', b: '2', r: 1 + p.resistance * (1 - c) }],
  },
  {
    id: 'photoresistor', name: 'ფოტორეზისტორი', refPrefix: 'R', group: 'პასიური', basic: true,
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
    id: 'capacitor', name: 'კერამიკული კონდენსატორი', refPrefix: 'C', group: 'პასიური',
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
    id: 'capacitor-pol', name: 'ელექტროლიტური კონდენსატორი', refPrefix: 'C', group: 'პასიური', basic: true,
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
    id: 'inductor', name: 'კოჭა', refPrefix: 'L', group: 'პასიური',
    description: {
      child: 'დახვეული სადენია. დენის უეცარ ცვლილებას ეწინააღმდეგება.',
      hobby: 'მაგნიტურ ველში ინახავს ენერგიას. დენის უცბად გაწყვეტისას მაღალ ძაბვას ქმნის.',
      pro: 'ინდუქტივობა გრაგნილის მუდმივი წინაღობით (DCR). გაჯერება გათვალისწინებული არ არის.',
    },
    params: [P('inductance', 'ინდუქტივობა', 'H', 1e-3, 1e-7, 10, 'child'), P('dcr', 'გრაგნილის წინაღობა', 'Ω', 5, 1e-3, 1e4, 'pro'), P('iMax', 'მაქსიმალური დენი', 'A', 0.2, 1e-3, 20)],
    pins: two(['1', '1'], ['2', '2'], 2.54), graphics: arcs.map((pts) => ({ t: 'poly', pts })),
    footprint: 'Inductor_THT:L_Axial_L7.0mm_D3.3mm_P10.16mm_Horizontal_Fastron_MICC', trust: 'typical', source: 'ზოგადი აქსიალური კოჭა',
    place: { kind: 'flex', pins: ['1', '2'], span: 4 * G, min: 3.9 * G, max: 14 * G },
    limits: [current('1', (p) => p.iMax, 3, 3, 'მიმდევრობით დაამატეთ რეზისტორი.')], valueText: (p) => tight(p.inductance, 'H'),
    elements: (p) => [{ k: 'L', a: '1', b: '2', l: p.inductance, dcr: p.dcr }],
  },
  {
    id: 'led', name: 'შუქდიოდი', refPrefix: 'D', group: 'ნახევარგამტარი', basic: true,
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
    id: 'diode', name: 'დიოდი', refPrefix: 'D', group: 'ნახევარგამტარი',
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
  ...([['npn', 'NPN ტრანზისტორი', '2N3904', false], ['pnp', 'PNP ტრანზისტორი', '2N3906', true]] as const).map(([id, name, value, pnp]): ComponentDef => ({
    id, name, refPrefix: 'Q', group: 'ნახევარგამტარი',
    description: {
      child: pnp ? 'დენის ონკანია, რომელიც მაშინ იღება, როცა ბაზიდან სუსტი დენი გამოდის.' : 'დენის ონკანია: ბაზაში შესული სუსტი დენი დიდ დენს უღებს გზას.',
      hobby: pnp ? 'იხსნება, როცა ბაზა ემიტერზე დაახლოებით 0.7 V-ით დაბალია.' : 'იხსნება, როცა ბაზა ემიტერზე დაახლოებით 0.7 V-ით მაღალია.',
      pro: 'ებერს-მოლის მოდელი ერლის ეფექტით. ტევადობები და β-ს დენზე დამოკიდებულება გათვალისწინებული არ არის.',
    },
    params: [P('beta', 'გაძლიერება β', '', pnp ? 180 : 200, 5, 1000, 'pro'), P('icMax', 'კოლექტორის მაქს. დენი', 'A', 0.2, 1e-3, 10), P('power', 'მაქს. სიმძლავრე', 'W', 0.625, 0.05, 50)],
    pins: bjtPins(pnp ? -1 : 1),
    graphics: bjtArt(pnp ? [[1.27, 1.27], [2.286, 1.778], [1.778, 2.286], [1.27, 1.27]] : [[1.27, -1.778], [1.778, -1.27], [2.286, -2.286], [1.27, -1.778]]),
    footprint: 'Package_TO_SOT_THT:TO-92_Inline', trust: 'typical', source: 'გამარტივებული ტიპური პარამეტრები', place: inline('E', 'B', 'C'),
    limits: [current('C', (p) => p.icMax, 2, 0.5, 'შეზღუდეთ კოლექტორის დენი რეზისტორით.'), current('B', (p) => p.icMax / 4, 2, 0.3, 'ბაზასთან მიმდევრობით ჩართეთ რეზისტორი.'), heat((p) => p.power, 1.5, 2, 'შეამცირეთ დენი ან ძაბვა ტრანზისტორზე.')],
    valueText: () => value, elements: (p) => [{ k: 'Q', c: 'C', b: 'B', e: 'E', is: 6.7e-15, bf: p.beta, br: 2, vaf: 75, pnp }],
  })),
  {
    id: 'nmos', name: 'ველის ტრანზისტორი (N)', refPrefix: 'Q', group: 'ნახევარგამტარი',
    description: {
      child: 'დენის ონკანია, რომელსაც ძაბვა აღებს და არა დენი.',
      hobby: 'იხსნება, როცა ჩამკეტზე ძაბვა ზღვრულს გადააჭარბებს. ჩამკეტი დენს თითქმის არ მოიხმარს.',
      pro: 'პირველი დონის მოდელი შიდა დიოდით. ჩამკეტის ტევადობა გათვალისწინებული არ არის.',
    },
    params: [P('vth', 'ზღვრული ძაბვა', 'V', 2.1, 0.3, 10), P('kp', 'გამტარობის კოეფიციენტი', 'A/V²', 0.15, 1e-3, 100, 'pro'), P('idMax', 'მაქსიმალური დენი', 'A', 0.2, 1e-3, 100), P('power', 'მაქს. სიმძლავრე', 'W', 0.4, 0.05, 200)],
    pins: [
      { id: 'S', number: '1', label: 'სათავე', x: G, y: -5.08, dir: 90, length: 2.54 }, { id: 'G', number: '2', label: 'ჩამკეტი', x: -5.08, y: 0, dir: 0, length: 5.08 },
      { id: 'D', number: '3', label: 'ჩასადინარი', x: G, y: 5.08, dir: 270, length: 2.54 },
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
    id: 'switch', name: 'ჩამრთველი', refPrefix: 'SW', group: 'მართვა', basic: true,
    description: {
      child: 'ხიდია: ჩართვისას გზა იკვრება და დენი გადის.',
      hobby: 'კრავს ან წყვეტს წრედს და მდგომარეობას ინარჩუნებს.',
      pro: 'წინაღობა: 50 mΩ ჩართული, 1 GΩ გამორთული. კონტაქტის ვიბრაცია გათვალისწინებული არ არის.',
    },
    params: [P('iMax', 'მაქსიმალური დენი', 'A', 1, 0.01, 50)],
    pins: [{ id: '1', number: '1', x: -5.08, y: 0, dir: 0, length: 2.54 }, { id: '2', number: '2', x: 5.08, y: 0, dir: 180, length: 2.54 }],
    graphics: [{ t: 'circle', c: [-2.032, 0], r: 0.508 }, { t: 'circle', c: [2.032, 0], r: 0.508 }, { t: 'poly', pts: [[-1.524, 0.254], [1.524, 1.778]] }],
    footprint: 'Button_Switch_THT:SW_DIP_SPSTx01_Slide_9.78x4.72mm_W7.62mm_P2.54mm', trust: 'typical', source: 'კონტაქტის წინაღობა სავარაუდოა',
    place: { kind: 'rigid', pins: { 1: [[0, 0]], 2: [[0, 3 * G]] } }, control: { kind: 'toggle', label: 'მდგომარეობა', min: 0, max: 1, default: 0, text: (v) => (v ? 'ჩართული' : 'გამორთული') },
    limits: [current('1', (p) => p.iMax, 3, 2, 'შეამცირეთ დენი.')], valueText: () => 'SPST', elements: (_, c) => [{ k: 'R', a: '1', b: '2', r: c ? 0.05 : 1e9 }],
  },
  {
    id: 'button', name: 'ღილაკი', refPrefix: 'SW', group: 'მართვა', basic: true,
    description: {
      child: 'დენი მხოლოდ მაშინ გადის, როცა თითს აჭერთ.',
      hobby: 'ოთხი ფეხი აქვს, მაგრამ ისინი წყვილ-წყვილადაა შეერთებული. დაჭერა ამ ორ წყვილს აკავშირებს.',
      pro: 'წინაღობა: 50 mΩ დაჭერილი, 1 GΩ აშვებული. კონტაქტის ვიბრაცია გათვალისწინებული არ არის.',
    },
    params: [P('iMax', 'მაქსიმალური დენი', 'A', 0.05, 0.01, 10)],
    pins: [{ id: '1', number: '1', x: -5.08, y: 0, dir: 0, length: 2.54 }, { id: '2', number: '2', x: 5.08, y: 0, dir: 180, length: 2.54 }],
    graphics: [{ t: 'circle', c: [-2.032, 0], r: 0.508 }, { t: 'circle', c: [2.032, 0], r: 0.508 }, { t: 'poly', pts: [[-2.032, 1.27], [2.032, 1.27]] }, { t: 'poly', pts: [[0, 1.27], [0, 2.794]] }],
    footprint: 'Button_Switch_THT:SW_PUSH_6mm', trust: 'typical', source: 'კონტაქტის წინაღობა სავარაუდოა',
    place: { kind: 'rigid', pins: { 1: [[0, 0], [0, 3 * G]], 2: [[2 * G, 0], [2 * G, 3 * G]] } }, control: { kind: 'hold', label: 'დააჭირეთ', min: 0, max: 1, default: 0, text: (v) => (v ? 'დაჭერილი' : 'აშვებული') },
    limits: [current('1', (p) => p.iMax, 10, 2, 'შეამცირეთ დენი.')], valueText: () => 'PUSH', elements: (_, c) => [{ k: 'R', a: '1', b: '2', r: c ? 0.05 : 1e9 }],
  },
];

export const library = new Map(defs.map((d) => [d.id, d]));
export function defOf(id: string): ComponentDef {
  const d = library.get(id);
  if (!d) throw new Error(`უცნობი კომპონენტი: ${id}`);
  return d;
}
export const defaults = (d: ComponentDef): Params => Object.fromEntries(d.params.map((q) => [q.key, q.default]));
export const elementsOf = (def: string, p: Params, control: number | undefined, broken = false): El[] => (broken ? [] : defOf(def).elements(p, control ?? defOf(def).control?.default ?? 0));
const rank = { child: 0, hobby: 1, pro: 2 } as const;
export const visibleAt = (need: keyof typeof rank, level: keyof typeof rank) => rank[level] >= rank[need];
export const trustLabel = { ideal: 'იდეალური', typical: 'ტიპური', vendor: 'მწარმოებლის მოდელი', measured: 'გაზომვით შემოწმებული' } as const;
