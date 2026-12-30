import { names, parse, type Cell, type Drive, type Logic, type Sense, type Tie } from './logic';
import type { ComponentDef, El, Limit, ParamDef, PinDef, Prim, Reading } from './types';

const G = 2.54;
type Shape = 'and' | 'or' | 'xor' | 'buf';
interface Chip {
  id: string; value: string; name: string; group: string; article: string; child: string; hobby: string; pro?: string;
  /** ფეხები ნომრების რიგით. ბოლოში n: აქტიური დონე დაბალია; NC: შეუერთებელი. */
  pins: string;
  sig?: Record<string, string>; cells?: Cell[]; drives?: Drive[]; ties?: Tie[]; senses?: Sense[]; extra?: El[];
  /** გამოსავლები, რომლებიც პირდაპირ სიგნალს აჩვენებს: ფეხი → გამოსახულება. */
  out?: Record<string, string>; oe?: string; open?: boolean; schmitt?: boolean; hyst?: string[];
  right?: string[]; gate?: { n: number; shape: Shape; inv?: boolean; ins: string[]; en?: string };
}
const GATES = 'ლოგიკური ელემენტები', FLIP = 'ტრიგერები და რეგისტრები', COUNT = 'მთვლელები და ტაიმერი', CODE = 'დეკოდერები და მულტიპლექსორები', MATH = 'არითმეტიკა';
export const chipGroups = [GATES, FLIP, COUNT, CODE, MATH];
/** ტიპური გამოსავალი წინაღობა 5 V კვების დროს. */
const ROUT = 45, RON = 70;
const range = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i));
const map = <T,>(keys: string[], f: (k: string, i: number) => T): Record<string, T> => Object.fromEntries(keys.map((k, i) => [k, f(k, i)]));

const nand = '1A 1B 1Y 2A 2B 2Y GND 3Y 3A 3B 4Y 4A 4B VCC', hex = '1A 1Y 2A 2Y 3A 3Y GND 4Y 4A 5Y 5A 6Y 6A VCC', three = '1A 1B 2A 2B 2C 2Y GND 3Y 3A 3B 3C 1Y 1C VCC', four = '1A 1B NC 1C 1D 1Y GND 2Y 2A 2B NC 2C 2D VCC';
const shapes: Record<Shape, string> = { and: '&', or: '|', xor: '^', buf: '' };
const gate = (num: string, name: string, n: number, k: number, shape: Shape, inv: boolean, pins: string, child: string, hobby: string, o: Partial<Chip> = {}): Chip => {
  const ins = 'ABCDEFGH'.slice(0, k).split(''), one = n === 1, pre = (i: number, q: string) => (one ? q : `${i + 1}${q}`), join = (i: number) => ins.map((q) => pre(i, q)).join(shapes[shape]);
  return { id: `hc${num}`, value: `74HC${num}`, name: `${name}${one ? '' : ` ×${n}`}`, group: GATES, article: 'gates', child, hobby, pins, out: Object.fromEntries(range(n, (i) => pre(i, 'Y')).map((p, i) => [p, inv ? `!(${join(i)})` : join(i)])), gate: { n, shape, inv, ins }, ...o };
};
const T = {
  nand: '„და-არა“ (NAND) ელემენტის გამოსავალი მხოლოდ მაშინ არის 0, როდესაც ყველა შესავალზე 1-ია.', and: '„და“ (AND) ელემენტის გამოსავალი მხოლოდ მაშინ არის 1, როდესაც ყველა შესავალზე 1-ია.', or: '„ან“ (OR) ელემენტის გამოსავალი 1-ია, თუ ერთ-ერთ შესავალზე მაინც 1-ია.',
  nor: '„ან-არა“ (NOR) ელემენტის გამოსავალი მხოლოდ მაშინ არის 1, როდესაც ყველა შესავალზე 0-ია.', xor: '„გამომრიცხავი-ან“ (XOR) ელემენტის გამოსავალი მაშინ არის 1, როდესაც მისი შესავლები ერთმანეთისგან განსხვავდება.', xnor: '„გამომრიცხავი-ან-არა“ (XNOR) ელემენტის გამოსავალი მაშინ არის 1, როდესაც მისი შესავლები ერთნაირია.', not: 'ინვერტორი სიგნალს საპირისპიროდ ცვლის: 1-ს 0-ად, 0-ს კი 1-ად.', buf: 'ბუფერი სიგნალს უცვლელად გადასცემს, თუმცა მეტი დენის გაცემა შეუძლია.',
};
const od = ' გამოსავალი ღიაა: ის მხოლოდ მინუსს უერთდება, ამიტომ პლიუსთან რეზისტორით უნდა შევაერთოთ.', st = ' შესავალს ჰისტერეზისი აქვს, ამიტომ ნელა ცვლად და ხმაურიან სიგნალსაც მკაფიოდ გადართავს.';

const OUT8 = 'ABCDEFGH'.split('').map((q) => `Q${q}`);
/** სინქრონული მთვლელის შემდეგი მდგომარეობა: გამოსახულება ყოველი თანრიგისთვის. */
const plus = ['!q0', 'q1^q0', 'q2^(q1&q0)', 'q3^(q2&q1&q0)'], minus = ['!q0', 'q1^!q0', 'q2^(!q1&!q0)', 'q3^(!q2&!q1&!q0)'];
const plus10 = ['!q0', '(q1^q0)&!q3', 'q2^(q1&q0)', '(q3&!q0)|(q2&q1&q0)'], minus10 = ['!q0', '(q1^!q0)&!(!q3&!q2&!q1&!q0)', '(q2&(q1|q0))|(q3&!q0)', '(!q3&!q2&!q1&!q0)|(q3&q0)'];
const ABCD = ['A', 'B', 'C', 'D'], Q4 = map(['QA', 'QB', 'QC', 'QD'], (_, i) => `q${i}`);
const counter = (num: string, ten: boolean, sync: boolean): Chip => ({
  id: `hc${num}`, value: `74HC${num}`, name: ten ? 'ათობითი მთვლელი' : 'ორობითი მთვლელი', group: COUNT, article: 'synccount', child: `მიკროსქემა იმპულსებს ითვლის: ${ten ? '0-დან 9-მდე' : '0-დან 15-მდე'}, შემდეგ კი თავიდან იწყებს.`,
  hobby: `ოთხთანრიგიანი სინქრონული მთვლელი ${ten ? '0-დან 9-მდე' : '0-დან 15-მდე'} ითვლის. LOADn საწყის რიცხვს ჩაწერს, CLRn კი მთვლელს ${sync ? 'შემდეგი იმპულსის დროს' : 'მაშინვე'} ანულებს.`, pins: 'CLRn CLK A B C D ENP GND LOADn ENT QD QC QB QA RCO VCC',
  cells: ABCD.map((p, i): Cell => ({ q: `q${i}`, clk: 'CLK', d: `${sync ? 'CLRn&' : ''}((!LOADn&${p})|(LOADn&(((ENP&ENT)&(${(ten ? plus10 : plus)[i]}))|(!(ENP&ENT)&q${i}))))`, ...(sync ? {} : { rst: '!CLRn' }) })), out: { ...Q4, RCO: `ENT&q0&q3&${ten ? '!q1&!q2' : 'q1&q2'}` },
});
const updown = (num: string, ten: boolean, two: boolean): Chip => {
  const top = ten ? 'q3&!q2&!q1&q0' : 'q3&q2&q1&q0', zero = '!q3&!q2&!q1&!q0', up = ten ? plus10 : plus, down = ten ? minus10 : minus, back = two ? '!dir' : 'DU';
  return { id: `hc${num}`, value: `74HC${num}`, name: `რევერსიული ${ten ? 'ათობითი' : 'ორობითი'} მთვლელი`, group: COUNT, article: 'synccount', child: 'ეს მთვლელი რიცხვს ზრდის კიდეც და ამცირებს კიდეც.',
    hobby: two ? 'ზრდისა და შემცირების იმპულსები ცალ-ცალკე შესავლებს (UP და DOWN) მიეწოდება, ხოლო მეორე შესავალზე ამ დროს 1 უნდა იყოს.' : 'მიმართულებას DU შესავალი განსაზღვრავს: 0-ის დროს რიცხვი იზრდება, 1-ის დროს კი მცირდება.',
    pins: two ? 'B QB QA DOWN UP QC QD GND D C LOADn COn BOn CLR A VCC' : 'B QB QA CTENn DU QC QD GND D C LOADn MM RCOn CLK A VCC',
    cells: [...(two ? [{ q: 'dir', en: 'UP^DOWN', d: '!UP' }] : []), ...ABCD.map((p, i): Cell => ({ q: `q${i}`, clk: two ? 'UP&DOWN' : 'CLK', d: `${two ? '' : '(CTENn&' + `q${i})|(!CTENn&(`}(${back}&(${down[i]}))|(!(${back})&(${up[i]}))${two ? '' : '))'}`, set: `!LOADn&${p}${two ? '&!CLR' : ''}`, rst: `${two ? 'CLR|' : ''}(!LOADn&!${p})` }))],
    out: two ? { ...Q4, COn: `!(${top}&!UP)`, BOn: `!(${zero}&!DOWN)` } : { ...Q4, MM: `(!DU&${top})|(DU&${zero})`, RCOn: `!(((!DU&${top})|(DU&${zero}))&!CTENn&!CLK)` } };
};
/** რიგითი მთვლელი: ყოველი თანრიგი წინას დაღმავალი ფრონტით გადაირთვება. */
const ripple = (n: number, clk: string, rst: string, q = 'b'): Cell[] => Array.from({ length: n }, (_, i) => ({ q: `${q}${i + 1}`, clk: i ? `!${q}${i}` : clk, d: `!${q}${i + 1}`, rst }));
const long = (num: string, pins: string, n: number, child: string, hobby: string, o: Partial<Chip> = {}): Chip => ({ id: `hc${num}`, value: `74HC${num}`, name: `${n}-თანრიგიანი მთვლელი`, group: COUNT, article: 'counters', child, hobby, pins, cells: ripple(n, '!CLKn', 'RST'), out: Object.fromEntries(pins.split(' ').filter((p) => /^Q\d+$/.test(p)).map((p) => [p, `b${p.slice(1)}`])), ...o });
/** ორობითი კოდის დეშიფრაცია: k რიცხვის ტოლია თუ არა კოდი. */
const is = (k: number, bits: string[]) => bits.map((b, i) => ((k >> i) & 1 ? b : `!${b}`)).join('&');
const pick = (data: string[], bits: string[]) => data.map((d, k) => `(${d}&${is(k, bits)})`).join('|');
const ff = (num: string, name: string, pins: string, n: number, child: string, hobby: string, cell: (i: number) => Cell, out: (i: number) => Record<string, string>, o: Partial<Chip> = {}): Chip => ({ id: `hc${num}`, value: `74HC${num}`, name, group: FLIP, article: n > 4 ? 'registers' : 'flipflop', child, hobby, pins, cells: Array.from({ length: n }, (_, i) => cell(i + 1)), out: Object.assign({}, ...Array.from({ length: n }, (_, i) => out(i + 1))), ...o });
const jk = (i: number) => ({ d: `(${i}J&!q${i})|(!${i}K&q${i})` }), D = 'D ტრიგერი ერთ ბიტს ინახავს.', JK = 'JK ტრიგერი ერთ ბიტს ინახავს და შეუძლია, ყოველ იმპულსზე გადაირთოს.';
const byte = (first: string, clk: string) => `${first} 1Q 1D 2D 2Q 3Q 3D 4D 4Q GND ${clk} 5Q 5D 6D 6Q 7Q 7D 8D 8Q VCC`, flow = (clk: string) => `OEn 1D 2D 3D 4D 5D 6D 7D 8D GND ${clk} 8Q 7Q 6Q 5Q 4Q 3Q 2Q 1Q VCC`;
/** a-დან g-მდე, ციფრების მიხედვით. 74HC4511 6-იანს ზედა სეგმენტის გარეშე ხატავს, 9-იანს კი ქვედას გარეშე. */
const S7 = ['1011010111', '1111100111', '1101111111', '1011011010', '1010001010', '1000111011', '0011111011'], SEG = 'abcdefg'.split('');
const S7k = (i: number) => S7[i].split('').flatMap((x, k) => (x === '1' ? [`(${is(k, ['l0', 'l1', 'l2', 'l3'])})`] : [])).join('|');
const mux = (num: string, name: string, pins: string, child: string, hobby: string, o: Partial<Chip>): Chip => ({ id: `hc${num}`, value: `74HC${num}`, name, group: CODE, article: 'decoders', child, hobby, pins, ...o });
const AMUX = 'ეს მიკროსქემა ელექტრონული გადამრთველია: ციფრული სიგნალი ანალოგურ წრედებს აერთებს.', key = (a: string, b: string, on: string): Tie => ({ a, b, on, r: RON });
const shot = (i: number) => ({
  cells: [{ q: `t${i}`, clk: `!${i}An&${i}B&${i}CLRn`, d: '1', rst: `!${i}CLRn|lo${i}` }, { q: `q${i}`, set: `t${i}`, rst: `!${i}CLRn|(hi${i}&!t${i})` }] as Cell[],
  senses: [{ id: `lon${i}`, a: `${i}RC`, b: 'GND', rel: true, lo: 0.2, hi: 0.2 }, { id: `hi${i}`, a: `${i}RC`, b: 'GND', rel: true, lo: 0.49, hi: 0.49 }] as Sense[],
});

const chips: Chip[] = [
  gate('00', 'და-არა (NAND)', 4, 2, 'and', true, nand, T.nand, 'ოთხი ორშესავლიანი „და-არა“ (NAND) ელემენტი. ნებისმიერი ლოგიკური წრედის აწყობა მხოლოდ „და-არა“ (NAND) ელემენტებითაც შეიძლება.'),
  gate('02', 'ან-არა (NOR)', 4, 2, 'or', true, '1Y 1A 1B 2Y 2A 2B GND 3A 3B 3Y 4A 4B 4Y VCC', T.nor, 'ოთხი ორშესავლიანი „ან-არა“ (NOR) ელემენტი. ყურადღება მიაქციეთ, რომ ფეხები სხვა ელემენტებისგან განსხვავებულად არის განლაგებული.'),
  gate('03', 'და-არა (NAND), ღია გამოსავალი', 4, 2, 'and', true, nand, T.nand, `ოთხი ორშესავლიანი „და-არა“ (NAND) ელემენტი.${od}`, { open: true }),
  gate('04', 'ინვერტორი', 6, 1, 'buf', true, hex, T.not, 'ექვსი ინვერტორი ერთ კორპუსში.'),
  gate('05', 'ინვერტორი, ღია გამოსავალი', 6, 1, 'buf', true, hex, T.not, `ექვსი ინვერტორი.${od}`, { open: true }),
  gate('07', 'ბუფერი, ღია გამოსავალი', 6, 1, 'buf', false, hex, T.buf, `ექვსი ბუფერი.${od}`, { open: true }),
  gate('08', 'და (AND)', 4, 2, 'and', false, nand, T.and, 'ოთხი ორშესავლიანი „და“ (AND) ელემენტი.'),
  gate('09', 'და (AND), ღია გამოსავალი', 4, 2, 'and', false, nand, T.and, `ოთხი ორშესავლიანი „და“ (AND) ელემენტი.${od}`, { open: true }),
  gate('10', 'და-არა (NAND), სამშესავლიანი', 3, 3, 'and', true, three, T.nand, 'სამი სამშესავლიანი „და-არა“ (NAND) ელემენტი.'),
  gate('11', 'და (AND), სამშესავლიანი', 3, 3, 'and', false, three, T.and, 'სამი სამშესავლიანი „და“ (AND) ელემენტი.'),
  gate('14', 'შმიტის ინვერტორი', 6, 1, 'buf', true, hex, T.not, `ექვსი ინვერტორი.${st}`, { schmitt: true }),
  gate('20', 'და-არა (NAND), ოთხშესავლიანი', 2, 4, 'and', true, four, T.nand, 'ორი ოთხშესავლიანი „და-არა“ (NAND) ელემენტი.'),
  gate('21', 'და (AND), ოთხშესავლიანი', 2, 4, 'and', false, four, T.and, 'ორი ოთხშესავლიანი „და“ (AND) ელემენტი.'),
  gate('27', 'ან-არა (NOR), სამშესავლიანი', 3, 3, 'or', true, three, T.nor, 'სამი სამშესავლიანი „ან-არა“ (NOR) ელემენტი.'),
  gate('30', 'და-არა (NAND), რვაშესავლიანი', 1, 8, 'and', true, 'A B C D E F GND Y NC NC G H NC VCC', T.nand, 'ერთი რვაშესავლიანი „და-არა“ (NAND) ელემენტი.'),
  gate('32', 'ან (OR)', 4, 2, 'or', false, nand, T.or, 'ოთხი ორშესავლიანი „ან“ (OR) ელემენტი.'),
  gate('86', 'გამომრიცხავი-ან (XOR)', 4, 2, 'xor', false, nand, T.xor, 'ოთხი ორშესავლიანი „გამომრიცხავი-ან“ (XOR) ელემენტი. ის რიცხვების შესაკრებად და შესადარებლად გამოიყენება.'),
  gate('132', 'შმიტის და-არა (NAND)', 4, 2, 'and', true, nand, T.nand, `ოთხი ორშესავლიანი „და-არა“ (NAND) ელემენტი.${st}`, { schmitt: true }),
  gate('4002', 'ან-არა (NOR), ოთხშესავლიანი', 2, 4, 'or', true, '1Y 1A 1B 1C 1D NC GND NC 2A 2B 2C 2D 2Y VCC', T.nor, 'ორი ოთხშესავლიანი „ან-არა“ (NOR) ელემენტი.'),
  gate('4075', 'ან (OR), სამშესავლიანი', 3, 3, 'or', false, '1A 1B 2A 2B 2C 2Y GND 1C 1Y 3Y 3A 3B 3C VCC', T.or, 'სამი სამშესავლიანი „ან“ (OR) ელემენტი.'),
  gate('7266', 'გამომრიცხავი-ან-არა (XNOR)', 4, 2, 'xor', true, '1A 1B 1Y 2Y 2A 2B GND 3A 3B 3Y 4Y 4A 4B VCC', T.xnor, 'ოთხი ორშესავლიანი „გამომრიცხავი-ან-არა“ (XNOR) ელემენტი.'),
  ...(['125', '126'] as const).map((num): Chip => { const low = num === '125', en = low ? 'OEn' : 'OE'; return { ...gate(num, 'ბუფერი სამი მდგომარეობით', 4, 1, 'buf', false, `1${en} 1A 1Y 2${en} 2A 2Y GND 3Y 3A 3${en} 4Y 4A 4${en} VCC`, T.buf, `ოთხი ბუფერი. ${en} შესავალი გამოსავალს წრედიდან თიშავს, როდესაც მასზე ${low ? '1' : '0'}-ია, ამიტომ ერთ სადენზე რამდენიმე ბუფერის შეერთება შეიძლება.`), article: 'buffers', oe: low ? '!#OEn' : '#OE', gate: { n: 4, shape: 'buf', ins: ['A'], en } }; }),
  ...(['240', '244'] as const).map((num): Chip => ({ id: `hc${num}`, value: `74HC${num}`, name: num === '240' ? 'რვა ინვერტორი სამი მდგომარეობით' : 'რვა ბუფერი სამი მდგომარეობით', group: GATES, article: 'buffers', child: T.buf, hobby: 'რვა ხაზი ოთხ-ოთხად იყოფა და თითოეულ ოთხეულს საკუთარი ჩართვის შესავალი აქვს (1OEn და 2OEn). მათზე 0 უნდა იყოს, რომ გამოსავლები ჩაირთოს.', pins: '1OEn 1A1 2Y4 1A2 2Y3 1A3 2Y2 1A4 2Y1 GND 2A1 1Y4 2A2 1Y3 2A3 1Y2 2A4 1Y1 2OEn VCC', drives: [1, 2].flatMap((b) => [1, 2, 3, 4].map((i): Drive => ({ pin: `${b}Y${i}`, on: `${num === '240' ? '!' : ''}${b}A${i}`, oe: `!${b}OEn`, r: ROUT }))) })),
  { id: 'hc245', value: '74HC245', name: 'ორმხრივი ბუფერი, რვა ხაზი', group: GATES, article: 'buffers', child: T.buf, hobby: 'DIR შესავალი მიმართულებას ირჩევს: 1-ის დროს სიგნალი A-დან B-სკენ გადადის, 0-ის დროს კი B-დან A-სკენ. OEn-ზე 1 ორივე მხარეს თიშავს.', pins: 'DIR A1 A2 A3 A4 A5 A6 A7 A8 GND B8 B7 B6 B5 B4 B3 B2 B1 OEn VCC', drives: range(8, (i) => `${i + 1}`).flatMap((i): Drive[] => [{ pin: `B${i}`, on: `A${i}`, oe: '!OEn&DIR', r: ROUT }, { pin: `A${i}`, on: `B${i}`, oe: '!OEn&!DIR', r: ROUT }]), right: range(8, (i) => `B${i + 1}`) },
  ...(['540', '541'] as const).map((num): Chip => ({ id: `hc${num}`, value: `74HC${num}`, name: num === '540' ? 'რვა ინვერტორი, სწორი განლაგება' : 'რვა ბუფერი, სწორი განლაგება', group: GATES, article: 'buffers', child: T.buf, hobby: 'შესავლები ერთ მხარესაა, გამოსავლები კი მეორე მხარეს. გამოსავლები მხოლოდ მაშინ მუშაობს, როდესაც OE1n და OE2n შესავლებზე 0-ია.', pins: 'OE1n A1 A2 A3 A4 A5 A6 A7 A8 GND Y8 Y7 Y6 Y5 Y4 Y3 Y2 Y1 OE2n VCC', out: map(range(8, (i) => `Y${i + 1}`), (_, i) => `${num === '540' ? '!' : ''}A${i + 1}`), oe: '!OE1n&!OE2n' })),
  { id: 'hc4066', value: '74HC4066', name: 'ანალოგური გასაღები ×4', group: GATES, article: 'buffers', child: AMUX, hobby: 'ოთხი ელექტრონული ჩამრთველი. E შესავალზე 1-ის დროს Y და Z ფეხები დაახლოებით 70 Ω წინაღობით უერთდება ერთმანეთს და სიგნალი ორივე მიმართულებით გადის.', pins: '1Y 1Z 2Z 2Y 2E 3E GND 3Y 3Z 4Z 4Y 4E 1E VCC', ties: [1, 2, 3, 4].map((i) => key(`${i}Y`, `${i}Z`, `${i}E`)), right: [1, 2, 3, 4].map((i) => `${i}Z`) },

  ff('74', 'D ტრიგერი ×2', '1CLRn 1D 1CLK 1PREn 1Q 1Qn GND 2Qn 2Q 2PREn 2CLK 2D 2CLRn VCC', 2, D, 'ტრიგერი D შესავლის მნიშვნელობას CLK სიგნალის აღმავალი ფრონტის დროს იმახსოვრებს. PREn მას მაშინვე 1-ში აყენებს, CLRn კი 0-ში.', (i) => ({ q: `q${i}`, clk: `${i}CLK`, d: `${i}D`, set: `!${i}PREn`, rst: `!${i}CLRn` }), (i) => ({ [`${i}Q`]: `q${i}|!${i}PREn`, [`${i}Qn`]: `!q${i}|!${i}CLRn` })),
  ff('73', 'JK ტრიგერი ×2', '1CLKn 1CLRn 1K VCC 2CLKn 2CLRn 2J 2Qn 2Q 2K GND 1Q 1Qn 1J', 2, JK, 'J = 1 ტრიგერს რთავს, K = 1 თიშავს, ორივე 1-ის დროს კი ის ყოველ დაღმავალ ფრონტზე გადაირთვება. კვების ფეხები აქ უჩვეულო ადგილასაა: მე-4 და მე-11.', (i) => ({ q: `q${i}`, clk: `!${i}CLKn`, ...jk(i), rst: `!${i}CLRn` }), (i) => ({ [`${i}Q`]: `q${i}`, [`${i}Qn`]: `!q${i}` })),
  ff('107', 'JK ტრიგერი ×2', '1J 1Qn 1Q 1K 2Q 2Qn GND 2J 2CLKn 2CLRn 2K 1CLKn 1CLRn VCC', 2, JK, 'იგივე ტრიგერია, რაც 74HC73, თუმცა კვების ფეხები ჩვეულებრივ ადგილასაა.', (i) => ({ q: `q${i}`, clk: `!${i}CLKn`, ...jk(i), rst: `!${i}CLRn` }), (i) => ({ [`${i}Q`]: `q${i}`, [`${i}Qn`]: `!q${i}` })),
  ff('109', 'J-K̅ ტრიგერი ×2', '1CLRn 1J 1Kn 1CLK 1PREn 1Q 1Qn GND 2Qn 2Q 2PREn 2CLK 2Kn 2J 2CLRn VCC', 2, JK, 'K შესავალი ინვერსიულია, ამიტომ J და Kn-ის ერთმანეთთან შეერთებით D ტრიგერი მიიღება. ტრიგერი აღმავალ ფრონტზე გადაირთვება.', (i) => ({ q: `q${i}`, clk: `${i}CLK`, d: `(${i}J&!q${i})|(${i}Kn&q${i})`, set: `!${i}PREn`, rst: `!${i}CLRn` }), (i) => ({ [`${i}Q`]: `q${i}|!${i}PREn`, [`${i}Qn`]: `!q${i}|!${i}CLRn` })),
  ff('112', 'JK ტრიგერი ×2, დაყენებით', '1CLKn 1K 1J 1PREn 1Q 1Qn 2Qn GND 2Q 2PREn 2J 2K 2CLKn 2CLRn 1CLRn VCC', 2, JK, 'ტრიგერი დაღმავალ ფრონტზე გადაირთვება. PREn მას 1-ში აყენებს, CLRn კი 0-ში.', (i) => ({ q: `q${i}`, clk: `!${i}CLKn`, ...jk(i), set: `!${i}PREn`, rst: `!${i}CLRn` }), (i) => ({ [`${i}Q`]: `q${i}|!${i}PREn`, [`${i}Qn`]: `!q${i}|!${i}CLRn` })),
  ff('75', 'D ლაჩი ×4', '1Qn 1D 2D E34 VCC 3D 4D 4Qn 4Q 3Q 3Qn GND E12 2Qn 2Q 1Q', 4, 'ლაჩი ერთ ბიტს ინახავს.', 'სანამ E შესავალზე 1-ია, გამოსავალი D-ს იმეორებს. E-ზე 0-ის დროს ბოლო მნიშვნელობა ინახება. კვების ფეხები მე-5 და მე-12-ია.', (i) => ({ q: `q${i}`, en: i < 3 ? 'E12' : 'E34', d: `${i}D` }), (i) => ({ [`${i}Q`]: `q${i}`, [`${i}Qn`]: `!q${i}` })),
  ff('175', 'D ტრიგერი ×4', 'CLRn 1Q 1Qn 1D 2D 2Qn 2Q GND CLK 3Q 3Qn 3D 4D 4Qn 4Q VCC', 4, D, 'ოთხივე ტრიგერს საერთო CLK და საერთო CLRn აქვს.', (i) => ({ q: `q${i}`, clk: 'CLK', d: `${i}D`, rst: '!CLRn' }), (i) => ({ [`${i}Q`]: `q${i}`, [`${i}Qn`]: `!q${i}` })),
  ff('174', 'რეგისტრი, ექვსი ბიტი', 'CLRn 1Q 1D 2D 2Q 3D 3Q GND CLK 4Q 4D 5Q 5D 6D 6Q VCC', 6, 'რეგისტრი რამდენიმე ბიტს ერთდროულად იმახსოვრებს.', 'ექვს ტრიგერს საერთო CLK და საერთო CLRn აქვს.', (i) => ({ q: `q${i}`, clk: 'CLK', d: `${i}D`, rst: '!CLRn' }), (i) => ({ [`${i}Q`]: `q${i}` })),
  ff('273', 'რეგისტრი, რვა ბიტი, განულებით', byte('CLRn', 'CLK'), 8, 'რეგისტრი რამდენიმე ბიტს ერთდროულად იმახსოვრებს.', 'რვა D ტრიგერი საერთო CLK და CLRn შესავლებით.', (i) => ({ q: `q${i}`, clk: 'CLK', d: `${i}D`, rst: '!CLRn' }), (i) => ({ [`${i}Q`]: `q${i}` })),
  ff('377', 'რეგისტრი, რვა ბიტი, ნებართვით', byte('ENn', 'CLK'), 8, 'რეგისტრი რამდენიმე ბიტს ერთდროულად იმახსოვრებს.', 'ახალი მნიშვნელობა მხოლოდ მაშინ ჩაიწერება, როდესაც ENn შესავალზე 0-ია.', (i) => ({ q: `q${i}`, clk: 'CLK', d: `(ENn&q${i})|(!ENn&${i}D)` }), (i) => ({ [`${i}Q`]: `q${i}` })),
  ...(['373', '573'] as const).map((num) => ff(num, 'ლაჩი, რვა ბიტი', num === '373' ? byte('OEn', 'LE') : flow('LE'), 8, 'ლაჩი რამდენიმე ბიტს ერთდროულად იმახსოვრებს.', 'სანამ LE შესავალზე 1-ია, გამოსავლები შესავლებს იმეორებს, 0-ის დროს კი ბოლო მნიშვნელობა ინახება. OEn-ზე 1 გამოსავლებს თიშავს.', (i) => ({ q: `q${i}`, en: 'LE', d: `${i}D` }), (i) => ({ [`${i}Q`]: `q${i}` }), { oe: '!OEn' })),
  ...(['374', '574'] as const).map((num) => ff(num, 'რეგისტრი, რვა ბიტი', num === '374' ? byte('OEn', 'CLK') : flow('CLK'), 8, 'რეგისტრი რამდენიმე ბიტს ერთდროულად იმახსოვრებს.', 'რვა D ტრიგერი საერთო CLK შესავლით. OEn-ზე 1 გამოსავლებს თიშავს.', (i) => ({ q: `q${i}`, clk: 'CLK', d: `${i}D` }), (i) => ({ [`${i}Q`]: `q${i}` }), { oe: '!OEn' })),
  { id: 'hc164', value: '74HC164', name: 'წანაცვლების რეგისტრი, პარალელური გამოსავალი', group: FLIP, article: 'registers', child: 'ბიტები რეგისტრში ერთმანეთის მიყოლებით შედის და ყოველ იმპულსზე ერთი ადგილით გადაინაცვლებს.', hobby: 'ახალი ბიტი A და B შესავლების „და“ ოპერაციის შედეგია. ყოველ აღმავალ ფრონტზე ის QA-ში ჩაიწერება, დანარჩენები კი თითო ადგილით გადაინაცვლებს.', pins: 'A B QA QB QC QD GND CLK CLRn QE QF QG QH VCC', cells: OUT8.map((q, i) => ({ q: `r${i}`, clk: 'CLK', d: i ? `r${i - 1}` : 'A&B', rst: '!CLRn' })), out: map(OUT8, (_, i) => `r${i}`) },
  { id: 'hc165', value: '74HC165', name: 'წანაცვლების რეგისტრი, პარალელური შესავალი', group: FLIP, article: 'registers', child: 'რეგისტრი რვა ბიტს ერთდროულად ჩაიწერს და შემდეგ სათითაოდ გამოუშვებს.', hobby: 'SHLDn-ზე 0-ის დროს რვავე შესავალი რეგისტრში ჩაიწერება, 1-ის დროს კი ყოველ იმპულსზე ბიტები QH გამოსავლისკენ გადაინაცვლებს. ასე მიკროკონტროლერი რვა ღილაკს სამი სადენით კითხულობს.', pins: 'SHLDn CLK E F G H QHn GND QH SER A B C D CLKINH VCC', cells: 'ABCDEFGH'.split('').map((p, i) => ({ q: `r${i}`, clk: 'CLK|CLKINH', d: i ? `r${i - 1}` : 'SER', set: `!SHLDn&${p}`, rst: `!SHLDn&!${p}` })), out: { QH: 'r7', QHn: '!r7' } },
  { id: 'hc194', value: '74HC194', name: 'უნივერსალური წანაცვლების რეგისტრი', group: FLIP, article: 'registers', child: 'ეს რეგისტრი ბიტებს მარჯვნივაც წევს და მარცხნივაც.', hobby: 'S1 და S0 რეჟიმს ირჩევს: 00 ინახავს, 01 QA-დან QD-სკენ წევს, 10 უკან წევს, 11 კი A, B, C, D შესავლებს ჩაიწერს.', pins: 'CLRn SR A B C D SL GND S0 S1 CLK QD QC QB QA VCC', cells: ABCD.map((p, i) => ({ q: `q${i}`, clk: 'CLK', d: `(!S1&!S0&q${i})|(!S1&S0&${i ? `q${i - 1}` : 'SR'})|(S1&!S0&${i < 3 ? `q${i + 1}` : 'SL'})|(S1&S0&${p})`, rst: '!CLRn' })), out: Q4 },
  { id: 'hc595', value: '74HC595', name: 'წანაცვლების რეგისტრი ლაჩით', group: FLIP, article: 'registers', child: 'ეს მიკროსქემა სამი სადენით რვა შუქდიოდს მართავს.', hobby: 'ბიტები SER შესავლიდან SRCLK იმპულსებით შედის და ჯერ არ ჩანს. RCLK მათ გამოსავლებზე ერთდროულად გადაიტანს. QHS შემდეგ მიკროსქემას უერთდება.', pins: 'QB QC QD QE QF QG QH GND QHS SRCLRn SRCLK RCLK OEn SER QA VCC', cells: [...OUT8.map((_, i): Cell => ({ q: `r${i}`, clk: 'SRCLK', d: i ? `r${i - 1}` : 'SER', rst: '!SRCLRn' })), ...OUT8.map((_, i): Cell => ({ q: `l${i}`, clk: 'RCLK', d: `r${i}` }))], drives: [...OUT8.map((pin, i): Drive => ({ pin, on: `l${i}`, oe: '!OEn', r: ROUT })), { pin: 'QHS', on: 'r7', r: ROUT }], right: [...OUT8, 'QHS'] },

  {
    id: 'ne555', value: 'NE555', name: 'ტაიმერი 555', group: COUNT, article: 'timer555', child: 'ტაიმერი დროს ზომავს: მასთან შეერთებული კონდენსატორი და რეზისტორები განსაზღვრავს, რამდენ ხანს დარჩება გამოსავალი ჩართული.',
    hobby: 'შიგნით ორი კომპარატორი, ტრიგერი და განმუხტვის ტრანზისტორია. TRIG კვების მესამედზე დაბლა გამოსავალს რთავს, THR ორ მესამედზე მაღლა კი თიშავს.',
    pro: 'NE555-ის ქცევითი მოდელი: 5 kΩ გამყოფი, ორი კომპარატორი, ტრიგერი, განმუხტვის გასაღები 15 Ω, გამოსავალი 12 Ω, მაღალი დონე კვებაზე 1.4 V-ით დაბალი. კომპარატორების შესავალი დენი და დაყოვნება გათვალისწინებული არ არის.',
    pins: 'GND TRIG OUT RESET CTRL THR DIS VCC',
    senses: [{ id: 'S', a: '_t', b: 'TRIG', lo: 0, hi: 0 }, { id: 'T', a: 'THR', b: 'CTRL', lo: 0, hi: 0 }, { id: 'R', a: 'RESET', b: 'GND', lo: 0.7, hi: 0.7 }],
    cells: [{ q: 'q', set: 'S&R', rst: '!R|(T&!S)' }], drives: [{ pin: 'OUT', on: 'q', r: 12, drop: 1.4 }, { pin: 'DIS', on: 'q', r: 15, open: true }],
    extra: [{ k: 'R', a: 'VCC', b: 'CTRL', r: 5000 }, { k: 'R', a: 'CTRL', b: '_t', r: 5000 }, { k: 'R', a: '_t', b: 'GND', r: 5000 }, { k: 'R', a: 'RESET', b: 'VCC', r: 40000 }, { k: 'R', a: 'VCC', b: 'GND', r: 1900 }], right: ['OUT', 'DIS', 'CTRL'],
  },
  { id: 'hc123', value: '74HC123', name: 'ერთვიბრატორი ×2', group: COUNT, article: 'timer555', child: 'ერთ დაჭერაზე ეს მიკროსქემა ერთ, ზუსტად განსაზღვრული ხანგრძლივობის იმპულსს იძლევა.', hobby: 'An-ის დაღმავალი ან B-ს აღმავალი ფრონტი იმპულსს იწყებს. მისი ხანგრძლივობა დაახლოებით 0.45 · R · C-ია. კონდენსატორი C და RC ფეხებს შორის ირთვება, რეზისტორი კი RC ფეხსა და პლიუსს შორის.', pins: '1An 1B 1CLRn 1Qn 2Q 2C 2RC GND 2An 2B 2CLRn 2Qn 1Q 1C 1RC VCC', sig: { lo1: '!lon1', lo2: '!lon2' }, cells: [...shot(1).cells, ...shot(2).cells], senses: [...shot(1).senses, ...shot(2).senses], out: { '1Q': 'q1', '1Qn': '!q1', '2Q': 'q2', '2Qn': '!q2' }, ties: [{ a: '1RC', b: 'GND', on: 't1', r: 30 }, { a: '2RC', b: 'GND', on: 't2', r: 30 }], extra: [{ k: 'R', a: '1C', b: 'GND', r: 0.1 }, { k: 'R', a: '2C', b: 'GND', r: 0.1 }] },
  counter('160', true, false), counter('161', false, false), counter('162', true, true), counter('163', false, true),
  updown('190', true, false), updown('191', false, false), updown('192', true, true), updown('193', false, true),
  { id: 'hc390', value: '74HC390', name: 'ათობითი მთვლელი ×2', group: COUNT, article: 'counters', child: 'მიკროსქემა იმპულსებს ათეულებად ითვლის.', hobby: 'თითოეული ნახევარი ორზე და ხუთზე გამყოფისგან შედგება. ათობითი მთვლელის მისაღებად QA გამოსავალი CKBn შესავალს უნდა შევუერთოთ.', pins: '1CKAn 1CLR 1QA 1CKBn 1QB 1QC 1QD GND 2QD 2QC 2QB 2CKBn 2QA 2CLR 2CKAn VCC', cells: [1, 2].flatMap((k): Cell[] => [{ q: `a${k}`, clk: `!${k}CKAn`, d: `!a${k}`, rst: `${k}CLR` }, { q: `b${k}`, clk: `!${k}CKBn`, d: `!b${k}&!d${k}`, rst: `${k}CLR` }, { q: `c${k}`, clk: `!${k}CKBn`, d: `c${k}^b${k}`, rst: `${k}CLR` }, { q: `d${k}`, clk: `!${k}CKBn`, d: `b${k}&c${k}`, rst: `${k}CLR` }]), out: Object.assign({}, ...[1, 2].map((k) => ({ [`${k}QA`]: `a${k}`, [`${k}QB`]: `b${k}`, [`${k}QC`]: `c${k}`, [`${k}QD`]: `d${k}` }))) },
  { id: 'hc393', value: '74HC393', name: 'ორობითი მთვლელი ×2', group: COUNT, article: 'counters', child: 'მიკროსქემა იმპულსებს 0-დან 15-მდე ითვლის.', hobby: 'ორი ოთხთანრიგიანი მთვლელი. CKn-ის დაღმავალი ფრონტი რიცხვს ერთით ზრდის, CLR-ზე 1 კი ანულებს.', pins: '1CKn 1CLR 1QA 1QB 1QC 1QD GND 2QD 2QC 2QB 2QA 2CLR 2CKn VCC', cells: [1, 2].flatMap((k) => ripple(4, `!${k}CKn`, `${k}CLR`, `x${k}`)), out: Object.assign({}, ...[1, 2].map((k) => map(['QA', 'QB', 'QC', 'QD'].map((q) => k + q), (_, i) => `x${k}${i + 1}`))) },
  { id: 'hc4017', value: '74HC4017', name: 'მთვლელი ათი გამოსავლით', group: COUNT, article: 'registers', child: 'ათი გამოსავლიდან ყოველთვის მხოლოდ ერთია ჩართული და ყოველ იმპულსზე შემდეგი ირთვება. ასე მორბენალი სინათლე მიიღება.', hobby: 'ყოველი აღმავალი ფრონტი ერთიანს შემდეგ გამოსავალზე გადაიტანს. RST-ზე 1 მთვლელს Q0-ზე აბრუნებს, CLKENn-ზე 1 კი თვლას აჩერებს.', pins: 'Q5 Q1 Q0 Q2 Q6 Q7 Q3 GND Q8 Q4 Q9 CO CLKENn CLK RST VCC', cells: plus10.map((d, i) => ({ q: `q${i}`, clk: 'CLK&!CLKENn', d, rst: 'RST' })), out: { ...map(range(10, (i) => `Q${i}`), (_, i) => is(i, ['q0', 'q1', 'q2', 'q3'])), CO: '!q3&!(q2&(q1|q0))' }, right: [...range(10, (i) => `Q${i}`), 'CO'] },
  long('4020', 'Q12 Q13 Q14 Q6 Q5 Q7 Q4 GND Q1 CLKn RST Q9 Q8 Q10 Q11 VCC', 14, 'მთვლელი სწრაფ იმპულსებს ნელ იმპულსებად გარდაქმნის.', 'ყოველი შემდეგი გამოსავლის სიხშირე ორჯერ ნაკლებია. Q14 სიხშირეს 16 384-ჯერ ამცირებს. Q2 და Q3 გარეთ გამოყვანილი არ არის.'),
  long('4040', 'Q12 Q6 Q5 Q7 Q4 Q3 Q2 GND Q1 CLKn RST Q9 Q8 Q10 Q11 VCC', 12, 'მთვლელი სწრაფ იმპულსებს ნელ იმპულსებად გარდაქმნის.', 'ყოველი შემდეგი გამოსავლის სიხშირე ორჯერ ნაკლებია. Q12 სიხშირეს 4096-ჯერ ამცირებს.'),
  long('4060', 'Q12 Q13 Q14 Q6 Q5 Q7 Q4 GND CT RT RS MR Q9 Q8 Q10 VCC', 14, 'მთვლელს საკუთარი გენერატორიც აქვს, ამიტომ იმპულსებს თავად ქმნის.', 'გენერატორს RT ფეხთან შეერთებული რეზისტორი და CT ფეხთან შეერთებული კონდენსატორი ქმნის, მათი საერთო წერტილი კი RS ფეხს რეზისტორით უერთდება. სიხშირე დაახლოებით 1 / (2.5 · R · C)-ია.', { cells: ripple(14, '!RS', 'MR'), out: { ...Object.fromEntries([4, 5, 6, 7, 8, 9, 10, 12, 13, 14].map((i) => [`Q${i}`, `b${i}`])), RT: '!RS|MR', CT: 'RS&!MR' } }),

  mux('42', 'დეკოდერი, ათი გამოსავალი', 'Y0 Y1 Y2 Y3 Y4 Y5 Y6 GND Y7 Y8 Y9 D C B A VCC', 'დეკოდერი რიცხვს კითხულობს და შესაბამის გამოსავალს რთავს.', 'არჩეულ გამოსავალზე 0-ია, დანარჩენებზე კი 1. თუ კოდი 9-ზე მეტია, ყველა გამოსავალზე 1-ია.', { out: map(range(10, (i) => `Y${i}`), (_, i) => `!(${is(i, ABCD)})`) }),
  ...(['138', '238'] as const).map((num) => mux(num, num === '138' ? 'დეკოდერი 3-დან 8-ზე' : 'დეკოდერი 3-დან 8-ზე, აქტიური 1', 'A B C G2An G2Bn G1 Y7 GND Y6 Y5 Y4 Y3 Y2 Y1 Y0 VCC', 'დეკოდერი რიცხვს კითხულობს და შესაბამის გამოსავალს რთავს.', `C, B და A რვა გამოსავლიდან ერთს ირჩევს და მასზე ${num === '138' ? '0' : '1'} ჩნდება. მიკროსქემა მაშინ მუშაობს, როდესაც G1 = 1 და G2An = G2Bn = 0.`, { sig: { en: 'G1&!G2An&!G2Bn' }, out: map(range(8, (i) => `Y${i}`), (_, i) => (num === '138' ? `!(en&${is(i, ['A', 'B', 'C'])})` : `en&${is(i, ['A', 'B', 'C'])}`)) })),
  mux('139', 'დეკოდერი 2-დან 4-ზე, ×2', '1Gn 1A 1B 1Y0 1Y1 1Y2 1Y3 GND 2Y3 2Y2 2Y1 2Y0 2B 2A 2Gn VCC', 'დეკოდერი რიცხვს კითხულობს და შესაბამის გამოსავალს რთავს.', 'ორი დამოუკიდებელი დეკოდერი. არჩეულ გამოსავალზე 0-ია, თუ Gn შესავალზეც 0-ია.', { out: Object.assign({}, ...[1, 2].flatMap((k) => [0, 1, 2, 3].map((i) => ({ [`${k}Y${i}`]: `!(!${k}Gn&${is(i, [`${k}A`, `${k}B`])})` })))) }),
  mux('147', 'შიფრატორი 10-დან 4-ზე', 'I4n I5n I6n I7n I8n Cn Bn GND An I9n I1n I2n I3n Dn NC VCC', 'შიფრატორი დაჭერილი ღილაკის ნომერს ორობით რიცხვად გარდაქმნის.', 'შესავლებიც და გამოსავლებიც ინვერსიულია. თუ რამდენიმე შესავალზე ერთდროულად 0-ია, უდიდესი ნომერი იმარჯვებს.', { sig: Object.fromEntries(range(9, (i) => `${9 - i}`).map((k) => [`w${k}`, `!I${k}n${range(9 - +k, (i) => `&I${+k + 1 + i}n`).join('')}`])), out: { An: '!(w1|w3|w5|w7|w9)', Bn: '!(w2|w3|w6|w7)', Cn: '!(w4|w5|w6|w7)', Dn: '!(w8|w9)' } }),
  mux('148', 'შიფრატორი 8-დან 3-ზე', 'I4n I5n I6n I7n EIn A2n A1n GND A0n I0n I1n I2n I3n GSn EOn VCC', 'შიფრატორი დაჭერილი ღილაკის ნომერს ორობით რიცხვად გარდაქმნის.', 'უდიდესნომრიანი შესავალი იმარჯვებს. GSn-ზე 0 აჩვენებს, რომ შესავალი არჩეულია. EOn შემდეგ შიფრატორს უერთდება.', { sig: Object.fromEntries(range(8, (i) => `${7 - i}`).map((k) => [`w${k}`, `!EIn&!I${k}n${range(7 - +k, (i) => `&I${+k + 1 + i}n`).join('')}`])), out: { A0n: '!(w1|w3|w5|w7)', A1n: '!(w2|w3|w6|w7)', A2n: '!(w4|w5|w6|w7)', GSn: `!(${range(8, (i) => `w${i}`).join('|')})`, EOn: `!(!EIn&${range(8, (i) => `I${i}n`).join('&')})` } }),
  mux('151', 'მულტიპლექსორი 8-დან 1-ზე', 'D3 D2 D1 D0 Y Yn Gn GND C B A D7 D6 D5 D4 VCC', 'მულტიპლექსორი რვა სიგნალიდან ერთს ირჩევს.', 'C, B და A შესავლის ნომერს განსაზღვრავს, არჩეული სიგნალი კი Y გამოსავალზე გადადის. Gn-ზე 0 უნდა იყოს.', { article: 'multiplexer', sig: { y: `!Gn&(${pick(range(8, (i) => `D${i}`), ['A', 'B', 'C'])})` }, out: { Y: 'y', Yn: '!y' } }),
  mux('153', 'მულტიპლექსორი 4-დან 1-ზე, ×2', '1Gn B 1C3 1C2 1C1 1C0 1Y GND 2Y 2C0 2C1 2C2 2C3 A 2Gn VCC', 'მულტიპლექსორი ოთხი სიგნალიდან ერთს ირჩევს.', 'ორივე მულტიპლექსორს საერთო არჩევის შესავლები აქვს: B და A.', { article: 'multiplexer', out: Object.fromEntries([1, 2].map((k) => [`${k}Y`, `!${k}Gn&(${pick(range(4, (i) => `${k}C${i}`), ['A', 'B'])})`])) }),
  ...(['157', '158', '257'] as const).map((num) => mux(num, `მულტიპლექსორი 2-დან 1-ზე, ×4${num === '158' ? ', ინვერსიული' : num === '257' ? ', სამი მდგომარეობით' : ''}`, `S 1A 1B 1Y 2A 2B 2Y GND 3Y 3A 3B 4Y 4A 4B ${num === '257' ? 'OEn' : 'Gn'} VCC`, 'მულტიპლექსორი ორი რიცხვიდან ერთს ირჩევს.', `S = 0-ის დროს გამოსავალზე A რიცხვი გადადის, S = 1-ის დროს კი B. ${num === '257' ? 'OEn-ზე 1 გამოსავლებს წრედიდან თიშავს.' : 'Gn-ზე 0 უნდა იყოს.'}`, { article: 'multiplexer', out: Object.fromEntries([1, 2, 3, 4].map((k) => { const y = `((!S&${k}A)|(S&${k}B))`; return [`${k}Y`, num === '257' ? y : `${num === '158' ? '!' : ''}(!Gn&${y})`]; })), ...(num === '257' ? { oe: '!OEn' } : {}) })),
  mux('4511', 'შვიდსეგმენტიანი დეკოდერი', 'B C LTn BIn LE D A GND Se Sd Sc Sb Sa Sg Sf VCC', 'ეს მიკროსქემა რიცხვს კითხულობს და ციფრის დასახატად საჭირო სეგმენტებს რთავს.', 'საერთო კათოდიანი ინდიკატორისთვის. LTn-ზე 0 ყველა სეგმენტს რთავს, BIn-ზე 0 ყველას თიშავს, LE-ზე 1 კი ბოლო რიცხვს ინახავს. 9-ზე მეტი რიცხვის დროს ინდიკატორი ჩამქრალია.', { cells: ABCD.map((p, i) => ({ q: `l${i}`, en: '!LE', d: p })), out: map(SEG.map((s) => `S${s}`), (_, i) => `!LTn|(BIn&(${S7k(i)}))`) }),
  mux('4051', 'ანალოგური მულტიპლექსორი 8-დან 1-ზე', 'Y4 Y6 Z Y7 Y5 E VEE GND C B A Y3 Y0 Y1 Y2 VCC', AMUX, 'C, B და A რვა არხიდან ერთს ირჩევს და Z ფეხს უერთებს. სიგნალი ორივე მიმართულებით გადის. E-ზე 0 უნდა იყოს, VEE კი უარყოფითი სიგნალის გარეშე GND-ს უერთდება.', { article: 'multiplexer', ties: range(8, (i) => `${i}`).map((i) => key(`Y${i}`, 'Z', `!E&${is(+i, ['A', 'B', 'C'])}`)), right: ['Z'] }),
  mux('4052', 'ანალოგური მულტიპლექსორი 4-დან 1-ზე, ×2', 'Y0 Y2 YZ Y3 Y1 E VEE GND B A X3 X0 XZ X1 X2 VCC', AMUX, 'B და A ორივე ჯგუფში ერთი და იმავე ნომრის არხს ირჩევს. E-ზე 0 უნდა იყოს.', { article: 'multiplexer', ties: ['X', 'Y'].flatMap((c) => [0, 1, 2, 3].map((i) => key(`${c}${i}`, `${c}Z`, `!E&${is(i, ['A', 'B'])}`))), right: ['XZ', 'YZ'] }),
  mux('4053', 'ანალოგური გადამრთველი ×3', 'BY1 BY0 CY1 CZ CY0 E VEE GND C B A AY0 AY1 AZ BZ VCC', AMUX, 'სამი დამოუკიდებელი გადამრთველი. A, B და C თითოეულს ცალ-ცალკე მართავს: 0-ის დროს Z ფეხი Y0-ს უერთდება, 1-ის დროს კი Y1-ს.', { article: 'multiplexer', ties: ['A', 'B', 'C'].flatMap((c) => [key(`${c}Y0`, `${c}Z`, `!E&!${c}`), key(`${c}Y1`, `${c}Z`, `!E&${c}`)]), right: ['AZ', 'BZ', 'CZ'] }),

  { id: 'hc85', value: '74HC85', name: 'ციფრული კომპარატორი, ოთხი ბიტი', group: MATH, article: 'adders', child: 'მიკროსქემა ორ რიცხვს ადარებს და გვეუბნება, რომელია მეტი.', hobby: 'GT, EQ და LT გამოსავლები A რიცხვს B-სთან ადარებს. ერთი მიკროსქემის გამოყენებისას IEQ პლიუსს უნდა მივუერთოთ, IGT და ILT კი მინუსს.', pins: 'B3 ILT IEQ IGT GT EQ LT GND B0 A0 B1 A1 A2 B2 A3 VCC', sig: { ...map(range(4, (i) => `e${i}`), (_, i) => `!(A${i}^B${i})`), eq: 'e3&e2&e1&e0', gt: '(A3&!B3)|(e3&A2&!B2)|(e3&e2&A1&!B1)|(e3&e2&e1&A0&!B0)' }, out: { GT: 'gt|(eq&!IEQ&!ILT)', EQ: 'eq&IEQ', LT: '(!eq&!gt)|(eq&!IEQ&!IGT)' } },
  { id: 'hc283', value: '74HC283', name: 'შემკრები, ოთხი ბიტი', group: MATH, article: 'adders', child: 'მიკროსქემა ორ რიცხვს კრებს.', hobby: 'A და B ოთხთანრიგიანი რიცხვებია, S მათი ჯამია, CO კი გადატანა მეხუთე თანრიგში. ერთი მიკროსქემის გამოყენებისას CIN მინუსს უნდა მივუერთოთ.', pins: 'S2 B2 A2 S1 A1 B1 CIN GND CO S4 B4 A4 S3 A3 B3 VCC', sig: map(range(4, (i) => `c${i + 1}`), (_, i) => { const k = i + 1, c = i ? `c${i}` : 'CIN'; return `(A${k}&B${k})|(${c}&(A${k}^B${k}))`; }), out: { ...map(range(4, (i) => `S${i + 1}`), (_, i) => `A${i + 1}^B${i + 1}^${i ? `c${i}` : 'CIN'}`), CO: 'c4' } },
  { id: 'hc280', value: '74HC280', name: 'ლუწობის შემოწმება, ცხრა ბიტი', group: MATH, article: 'adders', child: 'მიკროსქემა ერთიანებს ითვლის და გვეუბნება, მათი რაოდენობა ლუწია თუ კენტი.', hobby: 'EVEN-ზე 1-ია, თუ ერთიანების რაოდენობა ლუწია, ODD-ზე კი მაშინ, როდესაც კენტია. ასე მონაცემების გადაცემის შეცდომა მოწმდება.', pins: 'G H NC I EVEN ODD GND A B C D E F VCC', sig: { p: 'A^B^C^D^E^F^G^H^I' }, out: { EVEN: '!p', ODD: 'p' } },
  { id: 'hc688', value: '74HC688', name: 'ტოლობის კომპარატორი, რვა ბიტი', group: MATH, article: 'adders', child: 'მიკროსქემა ამოწმებს, ერთნაირია თუ არა ორი რიცხვი.', hobby: 'EQn-ზე 0 მაშინ ჩნდება, როდესაც P და Q რიცხვები ერთმანეთს ემთხვევა და Gn-ზეც 0-ია.', pins: 'Gn P0 Q0 P1 Q1 P2 Q2 P3 Q3 GND P4 Q4 P5 Q5 P6 Q6 P7 Q7 EQn VCC', out: { EQn: `!(!Gn&${range(8, (i) => `!(P${i}^Q${i})`).join('&')})` } },
];

function logicOf(c: Chip, pins: string[]): Logic {
  const drives = c.drives ?? Object.entries(c.out ?? {}).map(([pin, on]): Drive => ({ pin, on, r: ROUT, ...(c.oe ? { oe: c.oe.replace('#', pin[0]) } : {}), ...(c.open ? { open: true } : {}) }));
  const ties = c.ties ?? [], cells = c.cells ?? [], sig = Object.entries(c.sig ?? {}), given = c.senses ?? [];
  const used = new Set([...sig.map(([, e]) => e), ...cells.flatMap((q) => [q.d, q.clk, q.en, q.set, q.rst]), ...drives.flatMap((d) => [d.on, d.oe]), ...ties.map((t) => t.on)].flatMap((e) => (e ? names(parse(e)) : [])));
  const senses = [...given, ...pins.filter((p) => used.has(p) && !given.some((s) => s.id === p)).map((p): Sense => ({ id: p, a: p, b: 'GND', rel: true, ...(c.schmitt || p === 'RS' ? { lo: 0.32, hi: 0.55 } : { lo: 0.49, hi: 0.51 }) }))];
  const known = new Set([...senses.map((s) => s.id), ...sig.map(([n]) => n), ...cells.map((q) => q.q)]); for (const n of used) if (!known.has(n)) throw new Error(`${c.id}: უცნობი სიგნალი ${n}`);
  return { vp: 'VCC', vn: 'GND', vmin: c.id === 'ne555' ? 3 : 1.5, senses, sig, cells, drives, ties, nodes: [...new Set(['VCC', 'GND', ...senses.flatMap((s) => [s.a, s.b]), ...drives.map((d) => d.pin), ...ties.flatMap((t) => [t.a, t.b])])] };
}

const r3 = (v: number) => Math.round(v * 1000) / 1000;
/** ლოგიკური ელემენტის ნიშანი: x მარცხენა კიდეა, y შუა, h ნახევარსიმაღლე. აბრუნებს მარჯვენა კიდესაც. */
function glyph(shape: Shape, inv: boolean, x: number, y: number, h: number): { art: Prim[]; end: number } {
  const w = 3.4, arc = (f: (t: number) => [number, number], n = 12) => Array.from({ length: n + 1 }, (_, i) => f(i / n).map(r3) as [number, number]), art: Prim[] = [];
  let end = x + w;
  if (shape === 'buf') art.push({ t: 'poly', pts: [[x, y + 1.27], [x + 2.4, y], [x, y - 1.27], [x, y + 1.27]].map((p) => p.map(r3) as [number, number]) }), end = x + 2.4;
  else if (shape === 'and') art.push({ t: 'poly', pts: [[r3(x), r3(y + h)], ...arc((t) => [x + w - 1.7 + Math.sin(t * Math.PI) * 1.7, y + Math.cos(t * Math.PI) * h]), [r3(x), r3(y - h)], [r3(x), r3(y + h)]] });
  else {
    const back = (o: number) => arc((t) => [x + o + Math.sin(t * Math.PI) * 0.6, y - h + 2 * h * t]);
    art.push({ t: 'poly', pts: [...back(0), ...arc((t) => [x + w * Math.sin((t * Math.PI) / 2), y + h * (1 - t * t)]), ...arc((t) => [x + w * Math.cos((t * Math.PI) / 2), y - h * (1 - (1 - t) * (1 - t))])] });
    if (shape === 'xor') art.push({ t: 'poly', pts: back(-0.6) });
  }
  if (inv) { art.push({ t: 'circle', c: [r3(end + 0.4), y], r: 0.4 }); end += 0.8; }
  return { art, end };
}

function draw(c: Chip, pins: string[], outs: Set<string>): { pins: PinDef[]; graphics: Prim[] } {
  const W = c.gate ? 4 : 3, X = W * G + G, spot = new Map<string, [number, 'l' | 'r']>(), art: Prim[] = []; let rows: number;
  const nc = pins.flatMap((p, i) => (p === 'NC' ? [`NC${i + 1}`] : []));
  if (c.gate) {
    const { n, ins, shape, inv, en } = c.gate, h = en ? 2 : ins.length === 1 ? 1 : ins.length === 3 ? 3 : ins.length + (ins.length % 2 ? 0 : 1), pitch = h + (ins.length === 1 && !en ? 1 : 1);
    rows = n * pitch;
    for (let g = 0; g < n; g++) {
      const pre = n === 1 ? '' : `${g + 1}`, top = g * pitch, mid = top + (ins.length === 1 ? 0 : (h - 1) / 2), at = ins.map((_, k) => (ins.length === 3 || ins.length === 1 ? top + k : k < ins.length / 2 ? top + k : top + k + 1));
      ins.forEach((q, k) => spot.set(pre + q, [at[k], 'l'])); spot.set(`${pre}Y`, [mid, 'r']); if (en) spot.set(pre + en, [top + 1, 'l']);
      const y = -mid * G, half = ins.length === 1 ? 1.27 : ((h - 1) / 2) * G + 0.6, gl = glyph(shape, !!inv, -1.7, y, half); art.push(...gl.art, { t: 'poly', pts: [[gl.end, y], [2.6, y]] });
      ins.forEach((_, k) => art.push({ t: 'poly', pts: [[-4.4, -at[k] * G], [shape === 'or' || shape === 'xor' ? -1.3 : -1.7, -at[k] * G]] }));
      if (en) art.push({ t: 'poly', pts: [[-3.2, -(top + 1) * G], [-0.5, -(top + 1) * G], [-0.5, y - 0.6]] });
    }
    nc.forEach((p, i) => spot.set(p, [rows + i, 'l'])); rows += nc.length;
  } else {
    const right = c.right ?? pins.filter((p) => outs.has(p)), left = pins.filter((p) => p !== 'VCC' && p !== 'GND' && p !== 'NC' && !right.includes(p));
    // ერთი ჯგუფის ფეხები ერთად დგას და ნომრების რიგით მიდის
    const order = (l: string[]) => (c.right === l ? l : [...l].sort((a, b) => a.localeCompare(b, 'en', { numeric: true })));
    order(left).forEach((p, i) => spot.set(p, [i, 'l'])); (c.right ?? order(right)).forEach((p, i) => spot.set(p, [i, 'r'])); nc.forEach((p, i) => spot.set(p, [left.length + i, 'l'])); rows = Math.max(left.length + nc.length, right.length);
  }
  const shift = Math.floor((rows - 1) / 2), top = r3((shift + 1) * G), bottom = r3((shift - rows) * G), move = (g: Prim): Prim => (g.t === 'poly' ? { ...g, pts: g.pts.map(([x, y]) => [x, Math.round((y + shift * G) * 1000) / 1000]) } : g.t === 'circle' ? { ...g, c: [g.c[0], Math.round((g.c[1] + shift * G) * 1000) / 1000] } : g);
  return {
    pins: pins.map((p, i): PinDef => {
      const id = p === 'NC' ? `NC${i + 1}` : p, base = { id, number: `${i + 1}`, length: G, ...(pinNotes[p] || p === 'NC' ? { label: p === 'NC' ? 'შეუერთებელი' : pinNotes[p] } : {}) };
      if (p === 'VCC') return { ...base, x: 0, y: r3(top + G), dir: 270 }; if (p === 'GND') return { ...base, x: 0, y: r3(bottom - G), dir: 90 };
      const [row, side] = spot.get(id)!; return { ...base, x: side === 'l' ? -X : X, y: Math.round((shift - row) * G * 100) / 100, dir: side === 'l' ? 0 : 180 };
    }),
    graphics: [{ t: 'rect', a: [-W * G, top], b: [W * G, bottom] }, ...art.map(move)],
  };
}
const pinNotes: Record<string, string> = {
  VCC: 'კვების პლიუსი', GND: 'მინუსი', TRIG: 'გაშვება', THR: 'ზღვარი', DIS: 'განმუხტვა', CTRL: 'ზღვრის მართვა', RESET: 'განულება (0)', OUT: 'გამოსავალი', CLK: 'ტაქტური იმპულსი', CLRn: 'განულება (0)', OEn: 'გამოსავლების ჩართვა (0)', LOADn: 'ჩაწერა (0)', RST: 'განულება (1)', LE: 'ლაჩის გახსნა', SER: 'მონაცემის შესავალი', SRCLK: 'წანაცვლების იმპულსი', RCLK: 'ჩვენების იმპულსი', SRCLRn: 'რეგისტრის განულება (0)', QHS: 'შემდეგი მიკროსქემისკენ', CIN: 'გადატანის შესავალი', CO: 'გადატანა', RCO: 'გადატანა', LTn: 'სეგმენტების შემოწმება (0)', BIn: 'ჩაქრობა (0)', VEE: 'ანალოგური მინუსი',
};
const volts = (r: Reading, a: string, b: string) => r.v[a] - r.v[b];
const power = (max: number, breakAt: number): Limit[] => [
  { label: 'კვების ძაბვა', unit: 'V', value: (r) => Math.max(0, volts(r, 'VCC', 'GND')), max: () => max, breakAt, tau: 0.1, fix: `კვების ძაბვა ${max} V-ზე მეტი არ უნდა იყოს.` },
  { label: 'შებრუნებული კვება', unit: 'V', value: (r) => Math.max(0, volts(r, 'GND', 'VCC')), max: () => 0.5, breakAt: 2, tau: 0.5, fix: 'კვების პლიუსი და მინუსი ერთმანეთში აგერიათ. ფეხების ნომრები სქემაზე შეამოწმეთ.' },
];

/** სახელოსნოს სია: მუშაობს სტატიის წრედში ან ცალკე თემას სჭირდება. დანარჩენი მხოლოდ ძველი ფაილებისთვის ინახება. */
const kept = new Set('00 02 04 05 08 10 14 32 86 125 245 4066 74 112 164 165 175 573 574 595 160 163 193 393 4017 4060 138 139 148 151 157 4051 4511 85 283'.split(' ').map((n) => `hc${n}`).concat('ne555'));
export const chipDefs: ComponentDef[] = chips.map((c) => {
  const pins = c.pins.split(' '), logic = logicOf(c, pins), outs = new Set(logic.drives.map((d) => d.pin)), n = pins.length, timer = c.id === 'ne555', drives = [...outs];
  const pro: ParamDef[] = [{ key: 'iMax', label: 'გამოსავლის მაქს. დენი', unit: 'A', default: timer ? 0.2 : 0.025, min: 1e-3, max: 1, level: 'hobby' }], inputs = logic.senses.map((s) => s.a).filter((p) => !p.startsWith('_') && p !== 'GND');
  return {
    id: c.id, article: c.article, name: `${c.value} · ${c.name}`, refPrefix: 'U', group: c.group, box: true, ...(kept.has(c.id) ? {} : { retired: true }), ...draw(c, pins, outs),
    description: { child: c.child, hobby: c.hobby, pro: c.pro ?? `${c.hobby} მოდელი: გადართვის ზღვარი კვების ${c.schmitt ? '55% აღმავალი და 32% დაღმავალი სიგნალისთვის' : 'ნახევარია'}, გამოსავალი წინაღობა 45 Ω, დაყოვნება 10 ns. შესავლის დამცავი დიოდები და წრფივი რეჟიმი გათვალისწინებული არ არის. ჩართვისას ტრიგერები 0-შია.` },
    params: pro, footprint: `Package_DIP:DIP-${n}_W7.62mm`, trust: 'typical', source: `${c.value}-ის ქცევითი მოდელი ტიპური პარამეტრებით`,
    place: { kind: 'rigid', chip: true, pins: Object.fromEntries(pins.map((p, i) => [p === 'NC' ? `NC${i + 1}` : p, [i < n / 2 ? [i * G, 0] : [(n - 1 - i) * G, -3 * G]]])) },
    limits: [
      { label: 'გამოსავლის დენი', unit: 'A', value: (r) => Math.max(0, ...drives.map((p) => Math.abs(r.i[p] ?? 0))), max: (p) => p.iMax, breakAt: timer ? 2 : 3.5, tau: 2, fix: 'გამოსავალთან მიმდევრობით რეზისტორი ჩართეთ და შეამოწმეთ, ორი გამოსავალი ერთმანეთთან ხომ არ არის შეერთებული.' },
      ...power(timer ? 16 : 6, timer ? 1.13 : 1.17),
      { label: 'შესავალი კვებაზე მაღალია', unit: 'V', value: (r) => Math.max(0, ...inputs.map((p) => volts(r, p, 'VCC'))), max: () => 0.5, breakAt: 1e9, tau: 1, fix: 'შესავალს კვებაზე მაღალი ძაბვა არ უნდა მიეწოდოს.' },
    ],
    valueText: () => c.value, elements: () => [{ k: 'G', logic }, ...(c.extra ?? [])],
  };
});

const specs = new Map(chipDefs.map((d) => [d.id, (d.elements({}, 0, 27)[0] as Extract<El, { k: 'G' }>).logic]));
/** მიუერთებელი შესავლები, რომლებზეც მიერთებული გამოსავლები დამოკიდებულია: სხვა თავისუფალი ფეხები მუშაობას ხელს არ უშლის. */
export function floating(def: string, open: string[]): string[] {
  const g = specs.get(def); if (!g) return []; const used = (p: string) => !open.includes(p), seen = new Set<string>(), todo: string[] = [];
  for (const d of g.drives) if (used(d.pin)) todo.push(d.on, ...(d.oe ? [d.oe] : [])); for (const t of g.ties) if (used(t.a) && used(t.b)) todo.push(t.on);
  while (todo.length) for (const n of names(parse(todo.pop()!))) { if (seen.has(n)) continue; seen.add(n); const s = g.sig.find((q) => q[0] === n); if (s) todo.push(s[1]); for (const c of g.cells) if (c.q === n) todo.push(...[c.d, c.clk, c.en, c.set, c.rst].filter((x): x is string => !!x)); }
  const inner = new Set(['RESET', 'CTRL', '_t', 'GND']);
  return open.filter((p) => p === g.vp || p === g.vn || (!inner.has(p) && g.senses.some((s) => seen.has(s.id) && (s.a === p || s.b === p))));
}
