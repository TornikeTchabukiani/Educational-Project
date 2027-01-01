import type { ComponentDef, El, Offset, PinDef, Prim } from './types';

const G = 2.54, r2 = (x: number) => Math.round(x * 100) / 100;
export const MCU = 'მიკროკონტროლერები';
/** Arduino Nano-ს ფეხები მწარმოებლის ნუმერაციით: 1–15 ერთ მხარეს, 16–30 მეორე მხარეს. */
export const nanoPins = 'TX RX RST GND D2 D3 D4 D5 D6 D7 D8 D9 D10 D11 D12 D13 3V3 AREF A0 A1 A2 A3 A4 A5 A6 A7 5V RST2 GND2 VIN'.split(' ');
/** როგორ წერია ფეხის სახელი თავად დაფაზე. */
export const silk = (id: string) => ({ TX: 'TX1', RX: 'RX0', RST2: 'RST', GND2: 'GND', AREF: 'REF' })[id] ?? id;
const notes: Record<string, string> = { TX: 'D1, სერიალური გადაცემა', RX: 'D0, სერიალური მიღება', RST: 'გადატვირთვა (0)', RST2: 'გადატვირთვა (0)', GND: 'მინუსი', GND2: 'მინუსი', '5V': 'კვება 5 V', '3V3': 'კვება 3,3 V, 50 mA-მდე', VIN: 'კვება 7–12 V', AREF: 'ADC-ის საყრდენი ძაბვა', D3: 'PWM', D5: 'PWM', D6: 'PWM', D9: 'PWM', D10: 'PWM, SPI SS', D11: 'PWM, SPI MOSI', D12: 'SPI MISO', D13: 'SPI SCK, დაფის შუქდიოდი L', A4: 'I²C SDA', A5: 'I²C SCL', A6: 'მხოლოდ ანალოგური', A7: 'მხოლოდ ანალოგური' };
const LEFT = ['RX', 'TX', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12', 'D13'], RIGHT = ['', 'RST', 'RST2', '', 'AREF', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7'], W = 5 * G, TOP = 8 * G;
/** ფეხები, რომლებსაც პროგრამა მართავს. A6 და A7 მხოლოდ ძაბვას ზომავს. */
export const nanoIO = nanoPins.filter((q) => /^(TX|RX|D\d+|A[0-5])$/.test(q));
/** ფეხის წინაღობები, Ω: გამოსავალი, შიდა ამწევი რეზისტორი და თავისუფალი შესავალი. LEAK ზედა გასაღების გაჟონვაა: მის გამო მიუერთებელი ფეხი ნულთან ახლოს რჩება. */
export const OUT = 25, PULL = 35000, OPEN = 1e8, LEAK = 1e13;
/** AREF ფეხი დაფის შიგნით კვებას უერთდება, თუ პროგრამა სხვა საყრდენს არ ირჩევს. */
export const TIED = 100;
/** ელემენტების ადგილი სიაში: ამ რიგით პოულობს მათ სიმულაცია. ფეხის პირველი ელემენტი ზედა გასაღებია, მეორე ქვედა. */
export const nanoAt = { aref: 0, led: 1, pin: (k: number) => 2 + 4 * k, chip: 2 + 4 * nanoIO.length };
/** თვითონ მიკროკონტროლერის მოხმარება წინაღობად: მუშაობის, თვლემისა და ღრმა ძილის დროს; WATCHED მოდარაჯე ტაიმერით ძილია. */
export const AWAKE = 500, DOZING = 2000, ASLEEP = 5e6, WATCHED = 8e5;
/** Nano-ს ელექტრული სქემა. პროგრამის გარეშე ყველა ფეხი თავისუფალი შესავალია. */
function nanoElements(usb: boolean): El[] {
  const R = (a: string, b: string, r: number): El => ({ k: 'R', a, b, r }), D = (a: string, b: string, is: number, n = 1): El => ({ k: 'D', a, b, is, n, eg: 0 }), pass = (d: string, g: string, s: string): El => ({ k: 'M', d, g, s, vto: 1, kp: 20, lambda: 0 });
  return [
    R('5V', 'AREF', TIED), { k: 'D', a: '_l', b: 'GND', is: 1e-18, n: 1.9, eg: 0 },
    // ფეხის გასაღებები და დამცავი დიოდები
    ...nanoIO.flatMap((q) => [R('5V', q, LEAK), R(q, 'GND', OPEN), D(q, '5V', 1e-14), D('GND', q, 1e-14)]),
    R('5V', 'GND', AWAKE),
    R('D13', '_l', 1000), R('A6', 'GND', OPEN), R('A7', 'GND', OPEN), R('GND', 'GND2', 0.01), R('RST', 'RST2', 0.01), R('5V', 'RST', 1e4),
    // დაფის საკუთარი მოხმარება: PWR შუქდიოდი, USB გადამყვანი და რეგულატორი. მიკროკონტროლერის წინაღობა (chip) ცალკეა, რადგან ძილის დროს იცვლება
    R('5V', 'GND', 587),
    // 3.3 V და VIN ფეხის რეგულატორები: გამტარი ტრანზისტორი მუდმივი ძაბვით იმართება
    { k: 'V', a: '_g3', b: 'GND', v: 4.33, r: 1 }, pass('5V', '_g3', '3V3'), R('3V3', 'GND', 1e4),
    { k: 'V', a: '_g5', b: 'GND', v: 6.25, r: 1 }, D('VIN', '_in', 1e-9), pass('_in', '_g5', '_reg'), D('_reg', '5V', 1e-5), R('VIN', 'GND', 1e5),
    // USB: შოტკის დიოდი კომპიუტერს სხვა წყაროს დენისგან იცავს
    // USB გადამყვანი RX ხაზს მაღალ დონეზე აკავებს
    ...(usb ? [{ k: 'V', a: '_usb', b: 'GND', v: 5.2, r: 0.2, lim: 0.5 } as El, D('_usb', '5V', 1e-5), R('5V', 'RX', 1000)] : []),
  ];
}
/** ფეხის დამატებითი შესაძლებლობა, რომელიც თვისებების პანელში ფერადი ნიშნით ჩანს. */
export const roleOf: Record<string, [string, string][]> = Object.fromEntries(nanoPins.map((id): [string, [string, string][]] => [id, [
  ...(['D3', 'D5', 'D6', 'D9', 'D10', 'D11'].includes(id) ? [['PWM', 'pwm'] as [string, string]] : []), ...(/^A\d/.test(id) ? [['ADC', 'adc'] as [string, string]] : []),
  ...(({ D10: [['SS', 'spi']], D11: [['MOSI', 'spi']], D12: [['MISO', 'spi']], D13: [['L', 'led'], ['SCK', 'spi']], A4: [['SDA', 'i2c']], A5: [['SCL', 'i2c']], TX: [['D1', 'uart']], RX: [['D0', 'uart']] }) as Record<string, [string, string][]>)[id] ?? [],
]]));
const spot = (id: string): Pick<PinDef, 'x' | 'y' | 'dir'> => {
  const l = LEFT.indexOf(id), r = RIGHT.indexOf(id);
  if (l >= 0) return { x: -W - G, y: r2(TOP - (l + 1) * G), dir: 0 }; if (r >= 0) return { x: W + G, y: r2(TOP - (r + 1) * G), dir: 180 };
  const up = ['VIN', '5V', '3V3'].indexOf(id); return up >= 0 ? { x: r2((up + 1) * G), y: TOP + G, dir: 270 } : { x: id === 'GND' ? -G : G, y: r2(TOP - 15 * G - G), dir: 90 };
};
const graphics: Prim[] = [{ t: 'rect', a: [-W, TOP], b: [W, r2(TOP - 15 * G)] }];
export const mcuDefs: ComponentDef[] = [{
  id: 'nano', article: 'mcu', name: 'Arduino Nano · ATmega328P, 16 MHz', refPrefix: 'A', group: MCU, basic: true, box: true,
  description: {
    child: 'პატარა კომპიუტერი, რომელიც თავის მეხსიერებაში ჩაწერილ პროგრამას ასრულებს: შუქდიოდს ანთებს, ღილაკს კითხულობს და ძაბვას ზომავს.',
    hobby: 'Nano-ს ATmega328P მიკროკონტროლერი მართავს, რომელსაც პროგრამისთვის 32 KB, მონაცემებისთვის კი 2 KB მეხსიერება აქვს. 14 ციფრული ფეხიდან ექვსს PWM სიგნალის მიცემა შეუძლია, 8 ანალოგური ფეხი კი ძაბვას ზომავს. ერთი ფეხიდან 20 mA-ზე მეტი დენი არ უნდა აიღოთ.',
    pro: 'ფეხის გამოსავალი წინაღობა დაახლოებით 25 Ω-ია, შიდა ამწევი რეზისტორისა კი 35 kΩ. აბსოლუტური ზღვარი ერთ ფეხზე 40 mA-ია, მთელ მიკროსქემაზე კი 200 mA. ADC 10-ბიტიანია.',
  },
  params: [],
  pins: nanoPins.map((id, i): PinDef => ({ id, number: `${i + 1}`, length: G, ...spot(id), ...(notes[id] ? { label: notes[id] } : {}) })), graphics,
  footprint: 'Module:Arduino_Nano', trust: 'typical', source: 'Arduino Nano-ს სქემა და ATmega328P-ის ტიპური პარამეტრები',
  place: { kind: 'rigid', chip: true, pins: Object.fromEntries(nanoPins.map((id, i): [string, Offset[]] => [id, [i < 15 ? [i * G, 0] : [(29 - i) * G, -6 * G]]])) },
  control: { kind: 'toggle', label: 'USB კვება', min: 0, max: 1, default: 1, text: (v) => (v ? 'ჩართულია' : 'გამორთულია') },
  limits: [
    { label: 'ფეხის დენი', unit: 'A', value: (r) => Math.max(...nanoIO.map((q) => Math.abs(r.i[q]))), max: () => 0.02, breakAt: 2.5, tau: 1, fix: 'ფეხთან მიმდევრობით რეზისტორი ჩართეთ, მძლავრი დატვირთვა კი ტრანზისტორით მართეთ.' },
    { label: 'ყველა ფეხის ჯამური დენი', unit: 'A', value: (r) => nanoIO.reduce((s, q) => s + Math.max(0, -r.i[q]), 0), max: () => 0.15, breakAt: 1.7, tau: 1, fix: 'დატვირთვის ნაწილი ტრანზისტორით მართეთ.' },
    { label: '5V ფეხის დენი', unit: 'A', value: (r) => Math.max(0, -r.i['5V']), max: () => 0.4, breakAt: 1e3, tau: 1, fix: 'USB პორტი 500 mA-ს იძლევა. ძრავა და სხვა მძლავრი დატვირთვა ცალკე წყაროდან კვებეთ.' },
    { label: '3V3 ფეხის დენი', unit: 'A', value: (r) => Math.max(0, -r.i['3V3']), max: () => 0.05, breakAt: 3, tau: 1, fix: 'ამ ფეხიდან 50 mA-ზე მეტი დენი არ აიღოთ.' },
    { label: 'VIN ფეხის ძაბვა', unit: 'V', value: (r) => Math.abs(r.v.VIN - r.v.GND), max: () => 12, breakAt: 1.7, tau: 0.3, fix: 'VIN ფეხს 7–12 V მიაწოდეთ.' },
    // უკუღმა მიწოდებული კვება მიკროსქემას მაშინვე აფუჭებს, ამიტომ უარყოფითი ძაბვა ათჯერ მეტად ითვლება
    { label: '5V ფეხის ძაბვა', unit: 'V', value: (r) => { const v = r.v['5V'] - r.v.GND; return v < 0 ? -10 * v : v; }, max: () => 5.5, breakAt: 1.15, tau: 0.2, fix: 'ამ ფეხს ზუსტად 5 V სჭირდება. უფრო მაღალი ძაბვა VIN ფეხს მიაწოდეთ.' },
  ],
  valueText: () => 'Arduino Nano', elements: (_, usb) => nanoElements(!!usb),
}];
