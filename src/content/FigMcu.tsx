import { Figure, ink, Pen } from '../ui/Figure';

type P2 = [number, number];
const MONO = '"Cascadia Mono", Consolas, "DejaVu Sans Mono", "Noto Sans Georgian Variable", monospace';
/** კოდის ტექსტი თანაბარი სიგანის ასოებით. */
export const mono = (p: Pen, t: string, x: number, y: number, { size = 16, color = ink.text, align = 'left' as CanvasTextAlign, bold = false } = {}) => { const c = p.c; c.globalAlpha = 1; c.fillStyle = color; c.font = `${bold ? 700 : 400} ${size}px ${MONO}`; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(t, x, y); };

/* ---------- 1. რა დევს მიკროკონტროლერის შიგნით ---------- */
const inside: [name: string, sub: string, box: [number, number, number, number], note: string][] = [
  ['პროცესორი', '16 MHz', [238, 112, 164, 92], 'პროცესორი პროგრამის ბრძანებებს სათითაოდ კითხულობს და ასრულებს. მისი ტაქტური სიხშირე 16 MHz-ია, ხოლო მარტივი ბრძანების შესრულებას ერთი ან ორი ტაქტი სჭირდება.'],
  ['Flash', '32 KB', [44, 40, 150, 58], 'Flash მეხსიერებაში პროგრამა ინახება. კვების გამორთვის შემდეგაც ის არ იშლება, ამიტომ დაფა ჩართვისთანავე პროგრამის შესრულებას იწყებს.'],
  ['SRAM', '2 KB', [44, 129, 150, 58], 'SRAM სამუშაო მეხსიერებაა, სადაც პროგრამა მუშაობისას მიღებულ რიცხვებს ინახავს. გამორთვისას ის სუფთავდება.'],
  ['EEPROM', '1 KB', [44, 218, 150, 58], 'EEPROM პატარა მუდმივი მეხსიერებაა. აქ პროგრამა ისეთ მონაცემებს ინახავს, რომლებიც დაფის გამორთვის შემდეგაც უნდა შენარჩუნდეს, მაგალითად პარამეტრებს.'],
  ['ტაიმერები', '3 ცალი', [446, 40, 150, 58], 'ტაიმერი ტაქტური სიგნალის იმპულსებს პროცესორის დახმარების გარეშე ითვლის. მისი საშუალებით დაფა დროს ზომავს და PWM სიგნალს ქმნის.'],
  ['ADC', '10 ბიტი', [446, 129, 150, 58], 'ანალოგურ-ციფრული გარდამქმნელი ფეხზე მოსულ ძაბვას რიცხვად აქცევს, რომელიც 0-დან 1023-მდეა.'],
  ['კავშირი', 'UART, SPI, I²C', [446, 218, 150, 58], 'ამ კვანძების საშუალებით მიკროკონტროლერი კომპიუტერთან და სხვა მიკროსქემებთან მონაცემებს ცვლის.'],
  ['ფეხების პორტები', '22 ფეხი', [228, 240, 184, 48], 'პორტი პროცესორს ფეხებთან აკავშირებს. პროგრამა თითოეული ფეხისთვის ცალ-ცალკე განსაზღვრავს, გამოსავალი იქნება ის თუ შესავალი.'],
];
export const InsideFig = () => <Figure h={326} label="მიკროკონტროლერის შიდა კვანძები" knobs={[{ key: 'k', label: 'აირჩიე კვანძი', min: 0, max: 7, def: 0, options: inside.map((q) => q[0]) }]}
  note={(v) => inside[v.k][3]} draw={(p, t, v) => {
    p.rect(16, 12, 608, 300, '#26313a', undefined, 14); for (let i = 0; i < 12; i++) { p.rect(46 + i * 48, 1, 20, 11, '#b9c2bf', undefined, 2); p.rect(46 + i * 48, 312, 20, 11, '#b9c2bf', undefined, 2); } p.ball(34, 30, 6, '#56636c');
    const cx = 320, cy = 158, lane = (b: [number, number, number, number]): P2[] => { const x = b[0] + b[2] / 2, y = b[1] + b[3] / 2; return x < 200 ? [[b[0] + b[2], y], [216, y], [216, cy], [238, cy]] : x > 440 ? [[b[0], y], [424, y], [424, cy], [402, cy]] : [[cx, b[1]], [cx, 204]]; };
    inside.forEach(([, , b], i) => { if (i) p.curve(lane(b), { color: i === v.k ? ink.yellow : '#7f8d95', w: i === v.k ? 5 : 3 }); });
    inside.forEach(([n, s, [x, y, w, h]], i) => { const on = i === v.k; p.rect(x, y, w, h, on ? '#fff3c4' : i ? '#e7eeeb' : '#cfe6dc', on ? ink.yellow : undefined, 8, 4); p.text(n, x + w / 2, y + h / 2 - 11, { size: i === 7 ? 16 : 18, color: ink.text, bold: true }); p.text(s, x + w / 2, y + h / 2 + 13, { size: 15 }); });
    if (v.k) { const l = lane(inside[v.k][2]); for (let k = 0; k < 2; k++) p.ball(...Pen.on(l, 1 - ((t * 0.5 + k / 2) % 1)), 5, ink.orange); } else inside.slice(1).forEach(([, , b], i) => p.ball(...Pen.on(lane(b), (t * 0.4 + i / 7) % 1), 4.5, ink.orange));
  }} />;

/* ---------- 2. რა სად არის Nano-ს დაფაზე ---------- */
const TOP = 'VIN GND RST 5V A7 A6 A5 A4 A3 A2 A1 A0 REF 3V3 D13'.split(' '), LOW = 'TX1 RX0 RST GND D2 D3 D4 D5 D6 D7 D8 D9 D10 D11 D12'.split(' ');
const spots: [name: string, pins: string, note: string][] = [
  ['მიკროკონტროლერი', '', 'შუაში ATmega328P დგას, რომელიც პროგრამას ასრულებს. დაფის დანარჩენი ნაწილები მის კვებას, კომპიუტერთან კავშირსა და წრედში მოსახერხებელ ჩართვას უზრუნველყოფს.'],
  ['USB', '', 'USB კაბელით დაფა კომპიუტერიდან პროგრამასაც იღებს და კვებასაც. დაფის უკანა მხარეს პატარა მიკროსქემაა, რომელიც USB სიგნალს მიკროკონტროლერისთვის გასაგებ სერიალურ სიგნალად გარდაქმნის.'],
  ['კვება', 'VIN GND 5V 3V3', '5V და 3V3 ფეხებიდან სხვა კომპონენტებს კვებავენ. GND წრედის საერთო წერტილია. VIN ფეხს 7–12 V ძაბვის წყარო უერთდება, რომლის ძაბვას დაფა თვითონ ამცირებს 5 V-მდე.'],
  ['ციფრული ფეხები', 'D2 D3 D4 D5 D6 D7 D8 D9 D10 D11 D12 D13', 'ციფრულ ფეხზე მხოლოდ ორი მდგომარეობაა: 5 V ან 0 V. პროგრამაში ასეთ ფეხს ნომრით აღნიშნავენ, მაგალითად D13 ფეხს 13 შეესაბამება.'],
  ['ანალოგური ფეხები', 'A0 A1 A2 A3 A4 A5 A6 A7', 'ამ ფეხებით დაფა ძაბვას ზომავს. A0–A5 ფეხების გამოყენება ციფრულ ფეხებადაც შეიძლება, ხოლო A6 და A7 მხოლოდ გაზომვისთვის არის განკუთვნილი.'],
  ['სერიალური კავშირი', 'TX1 RX0', 'ამ ორი ფეხით დაფა კომპიუტერთან მონაცემებს ცვლის: TX ფეხიდან მონაცემი იგზავნება, ხოლო RX ფეხით მიიღება. სხვა კომპონენტი მათ არ უნდა მიუერთო.'],
  ['შუქდიოდები და ღილაკი', 'RST D13', 'L შუქდიოდი D13 ფეხთან არის შეერთებული, PWR კვების ჩართვას აღნიშნავს, ხოლო TX და RX მონაცემის გადაცემისას ციმციმებს. ღილაკზე დაჭერისას დაფა გადაიტვირთება, ანუ პროგრამა თავიდან იწყება.'],
];
export const BoardFig = () => <Figure h={252} label="Arduino Nano-ს დაფის ნაწილები" still knobs={[{ key: 'k', label: 'აირჩიე ნაწილი', min: 0, max: 6, def: 0, options: spots.map((q) => q[0]) }]}
  note={(v) => spots[v.k][2]} draw={(p, _, v) => {
    const on = new Set(spots[v.k][1].split(' ')), k = v.k; p.rect(24, 28, 560, 196, '#2b6f93', undefined, 8);
    const row = (names: string[], y: number, up: boolean) => names.forEach((n, i) => { const x = 50 + i * 36, hit = on.has(n) && !(k === 6 && n === 'RST' && !up); if (hit) p.rect(x - 17, up ? 32 : 178, 34, 42, '#ffe9a3', undefined, 5); p.ball(x, y, 8, hit ? ink.orange : '#e3c98a'); p.ball(x, y, 3.6, '#2a3338'); p.text(n, x, up ? y + 21 : y - 21, { size: 13.5, color: hit ? ink.text : '#fff', bold: true }); });
    row(TOP, 44, true); row(LOW, 208, false);
    p.rect(520, 92, 104, 66, k === 1 ? '#ffe9a3' : '#dfe4e6', k === 1 ? ink.orange : '#9aa8a2', 5, k === 1 ? 4 : 2); p.text('USB', 572, 125, { size: 18, color: ink.text, bold: true });
    const c = p.c; c.save(); c.translate(276, 126); c.rotate(Math.PI / 4); p.rect(-31, -31, 62, 62, k === 0 ? '#ffe9a3' : '#1d2328', k === 0 ? ink.orange : '#b9c2bf', 4, k === 0 ? 4 : 2); c.restore(); p.text('ATmega', 276, 119, { size: 13, color: k === 0 ? ink.text : '#fff', bold: true }); p.text('328P', 276, 134, { size: 13, color: k === 0 ? ink.text : '#fff', bold: true });
    p.rect(374, 100, 36, 52, k === 6 ? '#ffe9a3' : '#dfe4e6', k === 6 ? ink.orange : '#9aa8a2', 5, k === 6 ? 4 : 2); p.ball(392, 126, 10, '#f7f7f2'); p.text('RST', 392, 88, { size: 12.5, color: '#fff' });
    ['L', 'PWR', 'RX', 'TX'].forEach((n, i) => { const y = 92 + i * 22, lit = k === 6 || (k === 5 && i > 1); p.rect(474, y - 6, 22, 12, lit ? '#ffcf57' : '#efe9d4', lit ? ink.orange : undefined, 2); p.text(n, 468, y, { size: 13, color: '#fff', align: 'right' }); });
    for (let i = 0; i < 6; i++) p.ball(62 + (i % 2) * 20, 106 + Math.floor(i / 2) * 20, 5, '#e3c98a'); p.text('NANO', 150, 126, { size: 22, color: '#fff', bold: true });
  }} />;

/* ---------- 3. კოდის გზა დაფამდე ---------- */
const stops: [string, string][] = [['კოდი', 'ტექსტი, რომელსაც შენ წერ'], ['კომპილატორი', 'ამოწმებს და თარგმნის'], ['ბიტები', 'მანქანური კოდი: ნულები და ერთები'], ['USB', 'ბიტები დაფამდე რიგრიგობით მიდის'], ['Flash', 'პროგრამა დაფის მეხსიერებაში იწერება']];
export const PathFig = () => <Figure h={226} label="როგორ ხვდება კოდი დაფაში" note="კომპილატორი თარგმნამდე კოდს ამოწმებს. თუ კოდში შეცდომაა, პროცესი აქ წყდება და შეცდომის ტექსტს კონსოლში ხედავ."
  draw={(p, t) => {
    const s = (t * 0.55) % 5.6, now = Math.min(4, Math.floor(s)), X = (i: number) => 66 + i * 127;
    p.line(X(0), 92, X(4), 92, { color: ink.line, w: 5 }); if (s < 5) p.line(X(0), 92, X(0) + 127 * Math.min(4, s), 92, { color: ink.green, w: 5 }); else p.line(X(0), 92, X(4), 92, { color: ink.green, w: 5 });
    stops.forEach(([n], i) => { const on = i === now; p.rect(X(i) - 57, 60, 114, 64, on ? '#fff3c4' : i < now ? '#e0ece7' : '#fff', on ? ink.orange : i < now ? ink.green : ink.grey, 9, on ? 3.5 : 2); p.text(n, X(i), 92, { size: n.length > 9 ? 12.5 : 16, color: ink.text, bold: true }); });
    p.text(`${now + 1}. ${stops[now][1]}`, 320, 22, { size: 18, color: ink.text, bold: true });
    const bits = '1001101000101101'; if (now < 1) mono(p, 'digitalWrite(13, HIGH);', 320, 172, { align: 'center', size: 19, color: ink.green }); else if (now === 1) { const n = Math.floor((s - 1) * 16); mono(p, 'digitalWrite(13, HIGH);', 216, 172, { align: 'center', size: 17, color: ink.soft }); p.arrow(338, 172, 372, 172, { color: ink.orange }); mono(p, bits.slice(0, n), 388, 172, { size: 19, color: ink.minus }); }
    else if (now === 3) for (let i = 0; i < 16; i++) { const x = 60 + ((i * 34 + (s - 3) * 260) % 545); p.rect(x - 11, 158, 22, 28, bits[i] === '1' ? ink.minus : '#e6edf6', ink.minus, 4, 1.5); mono(p, bits[i], x, 173, { align: 'center', color: bits[i] === '1' ? '#fff' : ink.minus }); }
    else for (let i = 0; i < 16; i++) { p.rect(97 + i * 28, 156, 25, 32, bits[i] === '1' ? ink.minus : '#e6edf6', ink.minus, 4, 1.5); mono(p, bits[i], 109.5 + i * 28, 173, { align: 'center', color: bits[i] === '1' ? '#fff' : ink.minus }); }
    p.text(now === 4 ? 'დაფა ახლა კომპიუტერის გარეშეც იმუშავებს' : '', 320, 210, { size: 16 });
  }} />;

/* ---------- 4. რიცხვი მეხსიერების უჯრაში ---------- */
const kinds: [name: string, bits: number, signed: boolean][] = [['byte', 8, false], ['int', 16, true], ['unsigned int', 16, false]];
/** რა რიცხვად წაიკითხება x, როცა მისგან მხოლოდ უმცროსი ბიტები დარჩა. */
export const stored = (x: number, k: number) => { const [, n, signed] = kinds[k], m = 2 ** n, r = ((x % m) + m) % m; return signed && r >= m / 2 ? r - m : r; };
const group = (n: number) => `${n < 0 ? '−' : ''}${String(Math.abs(n)).replace(/\B(?=(\d{3})+$)/g, ' ')}`;
export const CellFig = () => <Figure h={214} label="როგორ ინახება რიცხვი სხვადასხვა ტიპის უჯრაში" still knobs={[{ key: 'k', label: 'ტიპი', min: 0, max: 2, def: 1, options: kinds.map((q) => q[0]) }, { key: 'x', label: 'რა რიცხვს ვწერთ', min: 0, max: 70000, def: 300, step: 1, show: group }]}
  note={(v) => { const [n, b, s] = kinds[v.k], y = stored(v.x, v.k); return y === v.x ? `${n} ტიპის უჯრაში ${b} ბიტია და რიცხვი ${group(v.x)} მასში ეტევა.${s ? ' მარცხენა ბიტი ნიშნისთვის არის განკუთვნილი.' : ''}` : `რიცხვი ${group(v.x)} ამ უჯრაში აღარ ეტევა. უჯრაში მხოლოდ ბოლო ${b} ბიტი დარჩა, რომელიც ${group(y)} რიცხვს შეესაბამება.`; }}
  draw={(p, _, v) => {
    const [name, n, signed] = kinds[v.k], bits = Math.round(v.x).toString(2).padStart(17, '0'), y = stored(v.x, v.k), ok = y === v.x, W = 33, x0 = 40;
    p.text(`${name} x = ${group(v.x)};`, 320, 24, { size: 20, color: ink.text, bold: true });
    for (let i = 0; i < 17; i++) { const inn = i >= 17 - n, one = bits[i] === '1', x = x0 + i * W, sign = signed && i === 17 - n; if (!inn && !one) continue; p.rect(x, 62, W - 4, 46, inn ? (one ? (sign ? ink.plus : ink.minus) : sign ? '#fbe6e5' : '#e6edf6') : '#fff', inn ? (sign ? ink.plus : ink.minus) : ink.grey, 5, inn ? 2 : 1.5); mono(p, bits[i], x + W / 2 - 2, 86, { size: 19, align: 'center', bold: true, color: inn ? (one ? '#fff' : ink.text) : ink.grey }); if (!inn) p.line(x + 3, 105, x + W - 7, 65, { color: ink.plus, w: 2.5 }); }
    const a = x0 + (17 - n) * W, b = x0 + 17 * W - 4; p.curve([[a, 116], [a, 124], [b, 124], [b, 116]], { color: ink.soft, w: 1.8 }); p.text(`${n} ბიტი, ანუ ${n / 8} ბაიტი`, (a + b) / 2, 142, { size: 16 });
    p.text('უჯრაში წერია:', 262, 186, { size: 18, align: 'right' }); p.rect(276, 164, 170, 42, ok ? '#e0ece7' : '#fdeceb', ok ? ink.green : ink.plus, 8, 2.5); p.text(group(y), 361, 186, { size: 22, bold: true, color: ok ? ink.green : ink.plus });
  }} />;

/* ---------- 5. გადაწყვეტილება ---------- */
export const BranchFig = () => <Figure h={300} label="როგორ ირჩევს პროგრამა ბრძანებას" knobs={[{ key: 'T', label: 'ტემპერატურა', min: 0, max: 40, def: 34, step: 1, show: (x) => `${x} °C` }]}
  note={(v) => (v.T > 30 ? 'პირველი პირობა სრულდება, ამიტომ მეორე აღარც მოწმდება.' : v.T < 10 ? 'პირველი პირობა არ სრულდება, მეორე კი სრულდება.' : v.T === 30 || v.T === 10 ? 'ტემპერატურა ზღვარს უდრის, ხოლო ნიშანი ტოლობას არ მოიცავს, ამიტომ პირობა არ სრულდება.' : 'არც ერთი პირობა არ სრულდება, ამიტომ else-ის ბრძანებები შესრულდება.')}
  draw={(p, t, v) => {
    const way = v.T > 30 ? 0 : v.T < 10 ? 1 : 2, dia = (x: number, y: number, s: string, on: boolean) => { const q: P2[] = [[x, y - 36], [x + 96, y], [x, y + 36], [x - 96, y]]; p.shape(q, on ? '#fff3c4' : '#fff'); p.curve([...q, q[0]], { color: on ? ink.orange : ink.grey, w: on ? 3.5 : 2 }); mono(p, s, x, y, { align: 'center', size: 17, bold: true }); };
    const A: P2[] = [[150, 24], [150, 48]], B: P2[] = [[246, 84], [470, 84]], C: P2[] = [[150, 120], [150, 154]], D: P2[] = [[246, 190], [470, 190]], E: P2[] = [[150, 226], [150, 268], [470, 268]], used = [true, way === 0, way > 0, way === 1, way === 2];
    [A, B, C, D, E].forEach((q, i) => { p.curve(q, { color: used[i] ? ink.green : ink.line, w: used[i] ? 4 : 2.5 }); const [a, b] = q.slice(-2), g = Math.atan2(b[1] - a[1], b[0] - a[0]); p.head(b[0], b[1], g, { color: used[i] ? ink.green : ink.line }, 12); });
    dia(150, 84, 't > 30', way === 0); dia(150, 190, 't < 10', way === 1); p.text('კი', 280, 70, { size: 16 }); p.text('არა', 176, 137, { size: 16 }); p.text('კი', 280, 176, { size: 16 }); p.text('არა', 176, 245, { size: 16 });
    (['გაგრილება', 'გათბობა', 'რიგზეა'] as const).forEach((n, i) => { const y = [84, 190, 268][i], on = way === i, c = [ink.minus, ink.plus, ink.green][i]; p.rect(472, y - 25, 142, 50, on ? c : '#fff', on ? c : ink.grey, 9, 2); p.text(n, 543, y, { size: 17, bold: true, color: on ? '#fff' : ink.soft }); });
    const path: P2[] = [[150, 24], ...(way === 0 ? [[150, 84], [470, 84]] : way === 1 ? [[150, 190], [470, 190]] : [[150, 268], [470, 268]]) as P2[]]; p.ball(...Pen.on(path, Math.min(0.999, (t * 0.45) % 1.25)), 8, ink.orange);
  }} />;

/* ---------- 6. for ციკლის ბიჯები ---------- */
export const LoopFig = () => <Figure h={246} label="for ციკლი ნაბიჯ-ნაბიჯ" knobs={[{ key: 'n', label: 'ბოლო რიცხვი', min: 0, max: 6, def: 4, step: 1 }]}
  note={(v) => (v.n === 0 ? 'პირობა თავიდანვე მცდარია, ამიტომ ციკლის ბრძანება ერთხელაც არ შესრულდება.' : `ციკლის ბრძანება ${v.n}-ჯერ სრულდება, ხოლო პირობა ${v.n + 1}-ჯერ მოწმდება, რადგან ბოლო შემოწმებისას ის მცდარია და ციკლი მთავრდება.`)}
  draw={(p, t, v) => {
    // ნაბიჯები: საწყისი მნიშვნელობა, შემდეგ პირობა, შიგთავსი და ზრდა
    const steps: [part: number, i: number, out: number][] = [[0, 1, 0]]; let i = 1; for (; i <= v.n; i++) steps.push([1, i, i - 1], [2, i, i], [3, i + 1, i]); steps.push([1, i, v.n], [4, i, v.n], [4, i, v.n]);
    const [part, x, out] = steps[Math.floor(t / 0.75) % steps.length], W = 11.1, parts: [string, number][] = [['int i = 1', 26 + 5 * W], [`i <= ${v.n}`, 26 + 16 * W], ['i++', 26 + 24 * W]];
    mono(p, 'for', 26, 40, { size: 18.4, color: ink.purple, bold: true }); mono(p, '(', 26 + 4 * W, 40, { size: 18.4 }); parts.forEach(([s, a], k) => { const on = part === [0, 1, 3][k], w = s.length * W; if (on) p.rect(a - 5, 23, w + 10, 34, '#fff3c4', ink.orange, 6, 2.5); mono(p, s, a, 40, { size: 18.4 }); if (k < 2) mono(p, ';', a + w, 40, { size: 18.4 }); }); mono(p, ') {', 26 + 27 * W, 40, { size: 18.4 });
    if (part === 2) p.rect(62, 71, 220, 34, '#fff3c4', ink.orange, 6, 2.5); mono(p, 'Serial.println(i);', 72, 88, { size: 18.4 }); mono(p, '}', 26, 132, { size: 18.4 }); if (part === 4) p.rect(19, 162, 270, 36, '#e0ece7', ink.green, 6, 2.5); mono(p, 'Serial.println("ბოლო");', 26, 180, { size: 18.4, color: part === 4 ? ink.text : ink.soft });
    p.text(['ი საწყის მნიშვნელობას იღებს', x <= v.n ? `${x} ≤ ${v.n}: კი, ციკლი გრძელდება` : `${x} ≤ ${v.n}: არა, ციკლი მთავრდება`, 'ციკლის ბრძანება სრულდება', 'i ერთით იზრდება', 'პროგრამა მომდევნო ბრძანებაზე გადადის'][part].replace(/^ი /, 'i '), 26, 226, { size: 17, align: 'left', color: ink.text, bold: true });
    p.rect(420, 20, 86, 74, '#e6edf6', ink.minus, 8); p.text('i', 463, 36, { size: 16 }); p.text(String(x), 463, 66, { size: 30, bold: true, color: ink.minus });
    p.rect(526, 20, 96, 206, '#0f1d18', undefined, 8); for (let k = 0; k < out; k++) mono(p, String(k + 1), 542, 40 + k * 24, { size: 17, color: '#dff5ea' }); if (part === 4) mono(p, 'ბოლო', 542, 40 + out * 24, { size: 16, color: '#dff5ea' });
  }} />;

/* ---------- 7. მიღებული ბაიტების რიგი ---------- */
export const BufferFig = () => <Figure h={232} label="მიღებული ბაიტები რიგში დგას" knobs={[{ key: 'k', label: 'პროგრამა კითხულობს', min: 0, max: 1, def: 0, options: ['ხშირად', 'იშვიათად'] }]}
  note={(v) => (v.k ? 'სანამ პროგრამა სხვა ბრძანებებს ასრულებს, მიღებული ბაიტები რიგში გროვდება. თუ რიგი გაივსო, ახალი ბაიტი დაიკარგება.' : 'პროგრამა ბაიტს მიღებისთანავე კითხულობს, ამიტომ რიგი თითქმის ცარიელია.')}
  draw={(p, t, v) => {
    const say = [...'200↵'], T = 12, now = t % T, arrive = (i: number) => 1.6 + i * 0.7, take = (i: number) => (v.k ? 7 + i * 0.6 : arrive(i) + 0.45), fly = 1.4;
    p.rect(14, 74, 108, 76, '#e7eeeb', ink.grey, 9); p.text('კომპიუტერი', 68, 112, { size: 13.5, color: ink.text, bold: true }); p.line(122, 112, 236, 112, { color: ink.line, w: 8 });
    for (let i = 0; i < 6; i++) p.rect(238 + i * 41, 88, 37, 48, '#fff', ink.minus, 5); p.text('რიგი, 64 ბაიტი', 360, 156, { size: 15.5 }); p.rect(520, 74, 106, 76, '#cfe6dc', ink.green, 9); p.text('პროგრამა', 573, 112, { size: 15.5, color: ink.text, bold: true }); p.line(486, 112, 518, 112, { color: ink.line, w: 8 });
    const chip = (s: string, x: number, y = 112) => { p.rect(x - 15, y - 19, 30, 38, ink.minus, undefined, 5); mono(p, s, x, y, { align: 'center', size: 20, color: '#fff', bold: true }); };
    const queue = say.map((_, i) => i).filter((i) => now >= arrive(i) && now < take(i)); say.forEach((s, i) => { const a = arrive(i) - fly; if (now >= a && now < arrive(i)) chip(s, 122 + ((now - a) / fly) * 130); const o = now - take(i); if (o >= 0 && o < 0.4) chip(s, 256 + (o / 0.4) * 290, 112 - Math.sin((o / 0.4) * Math.PI) * 52); }); queue.forEach((i, k) => chip(say[i], 256.5 + k * 41));
    mono(p, `Serial.available() → ${queue.length}`, 320, 30, { align: 'center', size: 19, bold: true, color: queue.length ? ink.green : ink.soft });
    const got = say.filter((_, i) => now >= take(i) + 0.4).join(''); mono(p, `Serial.read()  წაკითხულია: ${got || '–'}`, 320, 202, { align: 'center', size: 17 });
  }} />;

/* ---------- 8. ფეხის შიდა ჩამრთველები და შუქდიოდის დენი ---------- */
const INNER = 25, LED_U = 2;
/** წითელი შუქდიოდის დენი მილიამპერებში: 5 V, ფეხის შიდა წინაღობა და გარე რეზისტორი. */
export const ledMilli = (r: number) => ((5 - LED_U) / (r + INNER)) * 1000;
const comma = (x: number) => (x < 20 ? x.toFixed(1).replace('.', ',') : String(Math.round(x)));
export const PinFig = () => <Figure h={344} label="რა ხდება ციფრული ფეხის შიგნით" knobs={[{ key: 'm', label: 'ფეხის მდგომარეობა', min: 0, max: 2, def: 0, options: ['HIGH', 'LOW', 'INPUT'] }, { key: 'r', label: 'რეზისტორი', min: 0, max: 1000, def: 330, step: 10, show: (x) => `${x} Ω` }]}
  note={(v) => { const I = ledMilli(v.r); return v.m === 1 ? 'ფეხი GND-სთან არის შეერთებული და მასზე 0 V-ია, ამიტომ შუქდიოდში დენი არ გადის.' : v.m === 2 ? 'ორივე ჩამრთველი გამორთულია. ფეხი დენს არ გასცემს, ამიტომ შუქდიოდი ჩამქრალია.' : I > 40 ? `დენი ${comma(I)} mA-ია და დაზიანების ზღვარს, 40 mA-ს აჭარბებს. ასეთი წრედი არ უნდა ჩართო.` : I > 20 ? `დენი ${comma(I)} mA-ია, რაც დასაშვებ 20 mA-ს აჭარბებს. უფრო დიდი წინაღობაა საჭირო.` : `ფეხი 5 V-თან არის შეერთებული. შუქდიოდში ${comma(I)} mA გადის, რაც დასაშვებია.`; }}
  draw={(p, t, v) => {
    const high = v.m === 0, low = v.m === 1, I = high ? ledMilli(v.r) : 0, X = 150, Y = 140, live = I > 40 ? ink.plus : I > 20 ? ink.orange : ink.green;
    p.rect(14, 12, 262, 242, '#eef3f1', ink.grey, 12); p.text('მიკროკონტროლერი', 145, 32, { size: 15, bold: true, color: ink.text });
    const gate = (y1: number, y2: number, on: boolean) => { const m = (y1 + y2) / 2; p.line(X, y1, X, m - 18, { color: on ? ink.text : ink.grey, w: 3 }); p.line(X, m + 18, X, y2, { color: on ? ink.text : ink.grey, w: 3 }); const k = p.ease(`g${y1}`, on ? 0 : 1, 9); p.line(X, m + 18, X + 24 * k, m - 18 + 5 * k, { color: on ? ink.green : ink.grey, w: 5 }); p.ball(X, m - 18, 4.5, on ? ink.green : ink.grey); p.ball(X, m + 18, 4.5, on ? ink.green : ink.grey); };
    p.line(X - 26, 56, X + 26, 56, { color: ink.plus, w: 4 }); p.text('5 V', X - 48, 56, { size: 17, bold: true, color: ink.plus }); gate(56, Y, high); gate(Y, 224, low);
    const ground = (x: number, y: number) => { p.line(x - 16, y, x + 16, y, { color: ink.text, w: 3 }); p.line(x - 10, y + 6, x + 10, y + 6, { color: ink.text, w: 3 }); p.line(x - 4, y + 12, x + 4, y + 12, { color: ink.text, w: 3 }); };
    ground(X, 224); p.text('GND', X - 44, 228, { size: 15, bold: true }); ['შიდა', 'წინაღობა', '≈ 25 Ω'].forEach((s, i) => p.text(s, 228, 70 + i * 17, { size: 13 }));
    const wire = { color: high ? ink.text : ink.grey, w: 3 }; p.curve([[X, Y], [340, Y]], wire); p.curve([[430, Y], [530, Y], [530, 160]], wire); p.line(530, 190, 530, 224, wire); ground(530, 224); p.ball(X, Y, 5, ink.text);
    p.rect(262, Y - 14, 28, 28, '#e3c98a', ink.text, 4); p.text('D3', 300, Y - 26, { size: 16, bold: true, color: ink.text });
    if (I) p.glow(530, 174, 26 + Math.min(30, I * 1.6), '#ff3b2a', Math.min(0.9, 0.25 + I / 18)); p.shape([[512, 160], [548, 160], [530, 188]], I ? ink.plus : '#d5dcd9'); p.line(512, 189, 548, 189, { color: ink.text, w: 3.5 }); p.text('შუქდიოდი', 592, 175, { size: 14 });
    if (I) { const path: P2[] = [[X, 56], [X, Y], [530, Y], [530, 224]], s = p.acc('i', Math.min(1.1, 0.1 + I / 90)); for (let k = 0; k < 9; k++) p.ball(...Pen.on(path, (s + k / 9) % 1), 5, ink.orange); }
    if (v.r) { p.rect(340, Y - 15, 90, 30, '#f3e3d2', ink.text, 5); p.text(`${v.r} Ω`, 385, Y, { size: 16, bold: true, color: ink.text }); } else { p.line(340, Y, 430, Y, wire); p.text('რეზისტორი არ არის', 395, Y + 22, { size: 14, color: ink.plus, bold: true }); }
    // დენის სკალა: დასაშვები, საშიში და დამაზიანებელი უბანი
    const x0 = 40, W = 560, at = (i: number) => x0 + (Math.min(i, 60) / 60) * W; p.rect(x0, 306, at(20) - x0, 14, '#cfe6dc', undefined, 4); p.rect(at(20), 306, at(40) - at(20), 14, '#fbe3c0', undefined, 0); p.rect(at(40), 306, at(60) - at(40), 14, '#f6cfcc', undefined, 4);
    for (const i of [0, 20, 40]) p.text(String(i), at(i), 334, { size: 14 }); p.text('mA', at(60) - 8, 334, { size: 14 }); const a = p.ease('a', at(I), 7); p.shape([[a - 9, 292], [a + 9, 292], [a, 308]], high ? live : ink.grey); p.text(`${I ? comma(I) : 0} mA${I > 60 ? ' ›' : ''}`, Math.min(560, Math.max(58, a)), 277, { size: 17, bold: true, color: high ? live : ink.soft, align: 'center' });
  }} />;

/* ---------- 9. ერთი ბიტის შეცვლა ნიღბით ---------- */
const acts: [name: string, code: (n: number) => string, mask: ((n: number) => number) | undefined, op: string, run: (x: number, n: number) => number, about: (n: number, x: number) => string][] = [
  ['ჩართვა', (n) => `x |= (1 << ${n});`, (n) => 1 << n, '|', (x, n) => x | (1 << n), (n) => `ნიღაბში მხოლოდ ბიტი ${n} არის 1, ამიტომ „ან“ მას რთავს. სადაც ნიღაბში 0-ია, ძველი ბიტი უცვლელი რჩება.`],
  ['გამორთვა', (n) => `x &= ~(1 << ${n});`, (n) => ~(1 << n) & 255, '&', (x, n) => x & ~(1 << n), (n) => `~ ნიშანი ნიღაბს აბრუნებს და მხოლოდ ბიტი ${n} ხდება 0. „და“ სწორედ ამ ბიტს თიშავს, დანარჩენს კი არ ცვლის.`],
  ['შებრუნება', (n) => `x ^= (1 << ${n});`, (n) => 1 << n, '^', (x, n) => x ^ (1 << n), (n) => `„გამომრიცხავი-ან“ ბიტს ${n} საპირისპიროთი ცვლის, რადგან ნიღაბში ამ ადგილას 1-ია.`],
  ['შემოწმება', (n) => `if (x & (1 << ${n}))`, (n) => 1 << n, '&', (x, n) => x & (1 << n), (n, x) => (x & (1 << n) ? `შედეგი ნულისგან განსხვავდება, ამიტომ ბიტი ${n} ჩართულია და პირობა ჭეშმარიტია.` : `შედეგი 0-ია, ამიტომ ბიტი ${n} გამორთულია და პირობა მცდარია.`)],
  ['წანაცვლება <<', (n) => `x << ${n}`, undefined, '<<', (x, n) => (x << n) & 255, (n, x) => (n === 0 ? 'ნულით წანაცვლება რიცხვს არ ცვლის.' : `ყოველი ბიტი ${n} ადგილით მარცხნივ გადაიწია, მარჯვნივ კი ნულები ჩაიწერა.${(x << n) > 255 ? ' ბაიტის გარეთ გასული ბიტები დაიკარგა.' : ''}`)],
  ['წანაცვლება >>', (n) => `x >> ${n}`, undefined, '>>', (x, n) => x >> n, (n, x) => (n === 0 ? 'ნულით წანაცვლება რიცხვს არ ცვლის.' : `ყოველი ბიტი ${n} ადგილით მარჯვნივ გადაიწია, მარცხნივ კი ნულები ჩაიწერა.${x & (2 ** n - 1) ? ' მარჯვენა ბოლოს გარეთ გასული ბიტები დაიკარგა.' : ''}`)],
];
export const MaskFig = () => <Figure h={266} label="როგორ იცვლება ბაიტში ერთი ბიტი" still knobs={[{ key: 'k', label: 'მოქმედება', min: 0, max: 5, def: 0, options: acts.map((q) => q[0]) }, { key: 'n', label: 'ბიტის ნომერი ან ბიჯი', min: 0, max: 7, def: 3, step: 1 }, { key: 'x', label: 'რიცხვი x', min: 0, max: 255, def: 197, step: 1 }]}
  note={(v) => acts[v.k][5](v.n, v.x)}
  draw={(p, _, v) => {
    const [, code, mask, op, run] = acts[v.k], W = 46, x0 = 206, X = (b: number) => x0 + (7 - b) * W, out = run(v.x, v.n), shift = !mask;
    mono(p, code(v.n), 320, 24, { size: 20, align: 'center', bold: true, color: ink.green });
    for (let b = 0; b < 8; b++) p.text(String(b), X(b) + W / 2 - 2, 54, { size: 13.5, color: !shift && b === v.n ? ink.orange : ink.soft, bold: !shift && b === v.n });
    const row = (y: number, val: number, name: string, tone: string, mark: (b: number) => string | undefined) => { mono(p, name, x0 - 14, y + 20, { size: 17, align: 'right' }); for (let b = 0; b < 8; b++) { const one = (val >> b) & 1, m = mark(b); p.rect(X(b), y, W - 4, 38, one ? tone : '#fff', m ?? tone, 6, m ? 4 : 1.6); mono(p, String(one), X(b) + W / 2 - 2, y + 20, { size: 19, align: 'center', bold: true, color: one ? '#fff' : ink.text }); } };
    const kept = (b: number) => (op === '<<' ? b + v.n < 8 : b - v.n >= 0);
    row(68, v.x, 'x', ink.minus, (b) => (shift && !kept(b) && v.n ? ink.plus : undefined));
    if (shift) for (let b = 0; b < 8; b++) { const to = op === '<<' ? b + v.n : b - v.n; if (kept(b)) p.line(X(b) + W / 2 - 2, 108, X(to) + W / 2 - 2, 190, { color: (v.x >> b) & 1 ? ink.minus : ink.line, w: 2.2 }); else if (v.n) p.line(X(b) + 8, 101, X(b) + W - 12, 73, { color: ink.plus, w: 2.5 }); }
    else { row(130, mask!(v.n), `${op === '&' && v.k === 1 ? '~' : ''}(1 << ${v.n})`, ink.purple, (b) => (b === v.n ? ink.orange : undefined)); p.rect(x0 + 8 * W + 8, 101, 36, 34, '#f1e8f5', ink.purple, 8, 2); mono(p, op, x0 + 8 * W + 26, 119, { size: 22, align: 'center', bold: true, color: ink.purple }); }
    row(194, out, 'შედეგი', ink.green, (b) => (!shift && b === v.n ? ink.orange : undefined)); mono(p, `${v.x} → ${out}`, 320, 252, { size: 16, align: 'center', color: ink.soft });
  }} />;

/* ---------- 10. ბრძანებების შესრულება მიკროკონტროლერში ---------- */
const asm: [text: string, ticks: number, about: string][] = [
  ['ldi r25, 0x20', 1, 'ნიღაბი 00100000 რეგისტრში R25 იწერება'], ['in  r24, 0x05', 1, 'PORTB რეგისტრი R24-ში იკითხება'], ['eor r24, r25', 1, 'ALU მეხუთე ბიტს აბრუნებს'], ['out 0x05, r24', 1, 'შედეგი PORTB-ში იწერება და ფეხი იცვლება'], ['…', 0, 'პროგრამა 500 ms ელოდება'],
];
export const CoreFig = () => <Figure h={330} label="როგორ სრულდება PORTB ^= (1 << PB5)"
  note="პროცესორი PORTB-ს პირდაპირ ვერ ცვლის: მნიშვნელობას ჯერ სამუშაო რეგისტრში კითხულობს, იქ ცვლის და შემდეგ უკან წერს."
  draw={(p, t) => {
    const n = Math.floor(t / 1.5), f = (t / 1.5) % 1, k = n === 0 ? 0 : ((n - 1) % 4) + 1, outs = n === 0 ? 0 : Math.floor((n - 1) / 4) + (k > 3 || (k === 3 && f > 0.6) ? 1 : 0), pb = outs % 2 ? 0x20 : 0, before = (Math.floor(Math.max(0, n - 1) / 4) % 2) * 0x20;
    const r25 = n > 0 || f > 0.6 ? 0x20 : 0, r24 = n === 0 ? 0 : k === 1 ? before : k === 2 ? (f > 0.6 ? before ^ 0x20 : before) : before ^ 0x20;
    p.text(asm[k][2], 320, 20, { size: 16.5, bold: true, color: ink.text });
    p.rect(12, 44, 200, 210, '#eef3f1', ink.grey, 10); p.text('Flash: პროგრამა', 112, 62, { size: 14.5, bold: true }); asm.forEach(([s], i) => { if (i === k) p.rect(20, 78 + i * 34, 184, 30, '#fff3c4', ink.orange, 6, 2.5); mono(p, s, 32, 94 + i * 34, { size: 16, bold: i === k }); });
    const cells = (x: number, y: number, v: number, name: string, tone: string, on: boolean) => { mono(p, name, x, y - 12, { size: 14.5, bold: on, color: on ? tone : ink.soft }); for (let b = 0; b < 8; b++) { const one = (v >> b) & 1; p.rect(x + (7 - b) * 17.5, y, 16, 24, one ? tone : '#fff', on ? ink.orange : ink.grey, 3, on ? 2.2 : 1.2); mono(p, String(one), x + (7 - b) * 17.5 + 8, y + 13, { size: 13, align: 'center', color: one ? '#fff' : ink.text }); } };
    p.rect(232, 44, 176, 210, '#f4f1ea', ink.grey, 10); p.text('პროცესორი', 320, 62, { size: 14.5, bold: true }); cells(250, 96, r24, 'R24', ink.minus, k >= 1 && k <= 3); cells(250, 148, r25, 'R25', ink.purple, k === 0 || k === 2);
    p.shape([[268, 192], [306, 192], [320, 204], [334, 192], [372, 192], [352, 240], [288, 240]], k === 2 ? '#fff3c4' : '#fff'); p.curve([[268, 192], [306, 192], [320, 204], [334, 192], [372, 192], [352, 240], [288, 240], [268, 192]], { color: k === 2 ? ink.orange : ink.grey, w: k === 2 ? 3 : 1.8 }); p.text('ALU', 320, 224, { size: 15, bold: true, color: ink.text });
    p.rect(428, 44, 200, 210, '#e9f2ee', ink.grey, 10); p.text('შეტანა-გამოტანა', 528, 62, { size: 14.5, bold: true }); cells(458, 96, pb, 'PORTB, 0x05', ink.green, k === 1 || k === 3);
    if (pb) p.glow(528, 196, 44, '#ffb52e', 0.85); p.ball(528, 196, 15, pb ? '#ffb52e' : '#d5dcd9'); p.text('L შუქდიოდი, D13', 528, 234, { size: 14 }); p.line(493, 122, 528, 178, { color: pb ? ink.orange : ink.line, w: 2.5 });
    const move = k === 0 ? [[212, 94], [250, 160]] : k === 1 ? [[456, 110], [394, 110]] : k === 3 ? [[394, 110], [456, 110]] : undefined; if (move) { const [a, b] = move as [P2, P2]; p.arrow(a[0], a[1], b[0], b[1], { color: ink.orange, w: 3 }); p.ball(...Pen.on([a, b], Math.min(1, f * 1.6)), 6, ink.orange); }
    const spent = Math.min(3, k) + (n < 5 ? 1 : 0); p.text(k === 4 ? 'დონის შეცვლას ყოველ ჯერზე 3 ტაქტი დასჭირდა, ანუ 0,19 µs' : `შესრულდა ${spent} ტაქტი`, 320, 284, { size: 16, color: ink.green, bold: true }); for (let i = 0; i < 4; i++) p.rect(260 + i * 32, 300, 26, 14, i < spent ? ink.green : '#e0ece7', undefined, 3);
  }} />;

/* ---------- 11. სამი რეგისტრი ერთ ფეხზე ---------- */
export const PortFig = () => <Figure h={286} label="როგორ მართავს სამი რეგისტრი D3 ფეხს" still knobs={[{ key: 'd', label: 'DDRD, ბიტი 3', min: 0, max: 1, def: 1, options: ['0', '1'] }, { key: 'p', label: 'PORTD, ბიტი 3', min: 0, max: 1, def: 1, options: ['0', '1'] }, { key: 'e', label: 'ღილაკი', min: 0, max: 1, def: 0, options: ['აშვებული', 'დაჭერილი'] }]}
  note={(v) => (v.d ? (v.e && v.p ? 'ფეხი 5 V-ს გასცემს, ღილაკი კი მას GND-სთან აერთებს. ეს მოკლე ჩართვაა და ფეხს დააზიანებს!' : `ფეხი გამოსავალია. PORTD-ში ${v.p} წერია, ამიტომ ფეხზე ${v.p ? '5 V' : '0 V'}-ია და PIND-შიც იგივე იკითხება.`) : v.p ? `ფეხი შესავალია და შიდა ამწევი რეზისტორი ჩართულია, ამიტომ ${v.e ? 'დაჭერილი ღილაკი ფეხზე 0-ს იძლევა.' : 'აშვებული ღილაკის დროს ფეხზე 1 იკითხება.'}` : v.e ? 'ფეხი შესავალია. ღილაკი მას GND-სთან აერთებს, ამიტომ PIND-ში 0 იკითხება.' : 'ფეხი შესავალია და არაფერთან არ არის შეერთებული, ამიტომ PIND-ში შემთხვევითი მნიშვნელობა იკითხება.')}
  draw={(p, _, v) => {
    const float = !v.d && !v.p && !v.e, short = v.d && v.p && v.e, pin = float ? '?' : short ? '!' : v.d ? String(v.p) : v.e ? '0' : '1', W = 29, x0 = 116;
    ([['DDRD', 'მიმართულება', String(v.d), ink.purple], ['PORTD', 'დონე', String(v.p), ink.green], ['PIND', 'რა იკითხება', pin, ink.minus]] as const).forEach(([n, s, val, tone], i) => { const y = 46 + i * 72; mono(p, n, 14, y + 10, { size: 17, bold: true, color: tone }); p.text(s, 14, y + 31, { size: 12, align: 'left' }); for (let b = 0; b < 8; b++) { const on = b === 3; p.rect(x0 + (7 - b) * W, y, W - 3, 34, on ? (val === '1' ? tone : val === '!' ? '#fdeceb' : '#fff') : '#f1f4f3', on ? ink.orange : ink.line, 4, on ? 3.5 : 1.4); if (on) mono(p, val, x0 + (7 - b) * W + W / 2 - 1, y + 18, { size: 18, align: 'center', bold: true, color: val === '1' ? '#fff' : val === '!' ? ink.plus : ink.text }); if (!i) p.text(String(b), x0 + (7 - b) * W + W / 2 - 1, 32, { size: 12.5, color: on ? ink.orange : ink.soft, bold: on }); } });
    const X = 430, Y = 140, dead = { color: ink.line, w: 3 }, live = (c: string) => ({ color: c, w: 4 }); p.rect(366, 14, 140, 256, '#eef3f1', ink.grey, 10); p.line(X - 22, 36, X + 22, 36, { color: ink.plus, w: 4 }); p.text('5 V', X - 42, 36, { size: 15, bold: true, color: ink.plus });
    const up = v.d && v.p, down = v.d && !v.p, pull = !v.d && v.p; p.line(X, 36, X, 60, up ? live(ink.green) : dead); p.line(X, 60, X + (up ? 0 : 18), 96, up ? live(ink.green) : { color: ink.grey, w: 4 }); p.line(X, 98, X, Y, up ? live(ink.green) : dead); p.line(X, Y, X, 180, down ? live(ink.green) : dead); p.line(X, 216, X + (down ? 0 : 18), 182, down ? live(ink.green) : { color: ink.grey, w: 4 }); p.line(X, 216, X, 240, down ? live(ink.green) : dead);
    const gnd = (x: number, y: number) => { p.line(x - 14, y, x + 14, y, { color: ink.text, w: 3 }); p.line(x - 8, y + 6, x + 8, y + 6, { color: ink.text, w: 3 }); }; gnd(X, 240);
    p.curve([[X + 22, 36], [480, 36], [480, 62]], pull ? live(ink.orange) : dead); p.rect(471, 62, 18, 44, pull ? '#fff3c4' : '#fff', pull ? ink.orange : ink.line, 3, 2.5); p.curve([[480, 106], [480, Y]], pull ? live(ink.orange) : dead); p.text('35 kΩ', 456, 124, { size: 12, color: pull ? ink.text : ink.grey, bold: pull === 1 });
    p.line(X, Y, 580, Y, { color: ink.text, w: 3 }); p.ball(X, Y, 4.5, ink.text); p.rect(494, Y - 12, 24, 24, '#e3c98a', ink.text, 4); p.text('D3', 534, Y - 18, { size: 15, bold: true, color: ink.text });
    p.line(580, Y, 580, 170, { color: ink.text, w: 3 }); p.ball(580, 170, 4, ink.text); p.ball(580, 200, 4, ink.text); p.line(594 - (v.e ? 11 : 0), 170, 594 - (v.e ? 11 : 0), 200, { color: ink.text, w: 4 }); p.line(594 - (v.e ? 11 : 0), 185, 612, 185, { color: ink.text, w: 3 }); p.line(580, 200, 580, 240, { color: ink.text, w: 3 }); gnd(580, 240);
    if (short) { p.glow(X, 100, 60, '#ff3b2a', 0.55); p.text('მოკლე ჩართვა', 566, 60, { size: 15, bold: true, color: ink.plus }); }
  }} />;

/* ---------- 12. ძაბვის რიცხვად გარდაქმნა ---------- */
const WIDTHS = [2, 3, 4, 6, 10];
/** რომელ რიცხვს იძლევა N-ბიტიანი გარდამქმნელი 5 V საყრდენით. */
export const adcCode = (u: number, bits: number) => Math.min(2 ** bits - 1, Math.floor((u / 5) * 2 ** bits + 1e-9));
const dec = (x: number, d: number) => x.toFixed(d).replace('.', ',');
export const AdcStepFig = () => <Figure h={318} label="როგორ იქცევა ძაბვა რიცხვად" still knobs={[{ key: 'u', label: 'ძაბვა ფეხზე', min: 0, max: 5, def: 3.2, step: 0.01, show: (x) => `${dec(x, 2)} V` }, { key: 'k', label: 'ბიტიანობა', min: 0, max: 4, def: 1, options: WIDTHS.map((n) => `${n} ბიტი`) }]}
  note={(v) => { const n = WIDTHS[v.k], step = 5 / 2 ** n; return `${n} ბიტი ძაბვას ${2 ** n} საფეხურად ყოფს. ერთი საფეხური ${step >= 0.1 ? `${dec(step, 2)} V` : `${dec(step * 1000, 1)} mV`}-ია, ამიტომ უფრო მცირე ცვლილება რიცხვში შეიძლება საერთოდ არ გამოჩნდეს.`; }}
  draw={(p, _, v) => {
    const n = WIDTHS[v.k], N = 2 ** n, c = adcCode(v.u, n), X = (u: number) => 62 + (u / 5) * 310, Y = (q: number) => 262 - q * 226, x = X(v.u), y = Y(c / N);
    for (let u = 0; u <= 5; u++) { p.line(X(u), 36, X(u), 262, { color: '#e4ebe8', w: 1.5 }); p.text(String(u), X(u), 280, { size: 14 }); } p.text('ძაბვა, V', 217, 303, { size: 14.5 }); p.text('რიცხვი', 62, 18, { size: 14.5 }); p.text(String(N - 1), 34, Y((N - 1) / N), { size: 14 }); p.text('0', 40, 262, { size: 14 });
    p.line(62, 262, 372, 262, { color: ink.grey, w: 2 }); p.line(62, 30, 62, 262, { color: ink.grey, w: 2 });
    const st: P2[] = []; for (let i = 0; i < N; i++) st.push([X((5 * i) / N), Y(i / N)], [X((5 * (i + 1)) / N), Y(i / N)]); p.line(X(0), Y(0), X(5), Y(1), { color: ink.line, w: 2, dash: [6, 5] }); p.curve(st, { color: ink.green, w: n > 5 ? 2.5 : 3.5 });
    p.line(x, 262, x, y, { color: ink.orange, w: 2.5, dash: [5, 4] }); p.line(62, y, x, y, { color: ink.orange, w: 2.5, dash: [5, 4] }); p.ball(x, y, 7, ink.orange);
    p.rect(400, 36, 226, 226, '#f4f7f6', ink.line, 10); p.text('მიღებული რიცხვი', 513, 60, { size: 15 }); p.text(String(c), 513, 96, { size: 34, bold: true, color: ink.green }); mono(p, c.toString(2).padStart(n, '0'), 513, 134, { size: n > 8 ? 19 : 22, align: 'center', bold: true, color: ink.minus });
    const back = (c * 5) / N; p.text('პროგრამა მიიღებს', 513, 172, { size: 15 }); p.text(`${dec(back, 3)} V`, 513, 199, { size: 22, bold: true, color: ink.text }); const err = (v.u - back) * 1000; p.text(`ცდომილება ${dec(err, err < 10 ? 1 : 0)} mV`, 513, 236, { size: 15.5, color: err > 100 ? ink.plus : ink.soft, bold: true });
  }} />;

/* ---------- 13. დაყოვნება და დროის შემოწმება ---------- */
const SPAN = 3000;
/** შუქდიოდის გადართვის მომენტები და სახელურის შემჩნევის დრო; d: ძველი დაყოვნება, q: ახალი, e: როდის შეიცვალა სახელური. */
export const rhythm = (kind: 'delay' | 'millis', d: number, q: number, e: number): { flips: number[]; seen: number; reads: number[] } => {
  const flips: number[] = [], reads: number[] = []; let seen = Infinity;
  if (kind === 'delay') for (let t = 0; t < SPAN;) { reads.push(t); if (t >= e) seen = Math.min(seen, t); const w = t >= e ? q : d; flips.push(t, t + w); t += 2 * w; }
  else { seen = e; let last = 0; flips.push(0); for (;;) { const old = last + d, next = old <= e ? old : Math.max(e, last + q); if (next >= SPAN) break; flips.push(next); last = next; } for (let t = 0; t < SPAN; t += 30) reads.push(t); }
  return { flips: flips.filter((t) => t < SPAN), seen, reads };
};
export const RhythmFig = () => <Figure h={304} label="როგორ რეაგირებს პროგრამა სახელურის მობრუნებაზე" still knobs={[{ key: 'd', label: 'დაყოვნება', min: 200, max: 1000, def: 600, step: 50, show: (x) => `${x} ms` }, { key: 'e', label: 'როდის მოვაბრუნეთ სახელური', min: 0, max: 1700, def: 300, step: 50, show: (x) => `${x} ms` }]}
  note={(v) => { const a = rhythm('delay', v.d, 100, v.e); return `delay-ს დროს პროგრამა A0 ფეხს აღარ კითხულობს, ამიტომ ცვლილებას ${Math.round(a.seen - v.e)} ms-ის შემდეგ ამჩნევს. millis-ის შემთხვევაში ფეხი მუდმივად იკითხება და ცვლილება მაშინვე ჩანს.`; }}
  draw={(p, _, v) => {
    const X = (t: number) => 26 + (t / SPAN) * 590, lane = (y: number, kind: 'delay' | 'millis', name: string) => {
      const { flips, seen, reads } = rhythm(kind, v.d, 100, v.e), q: P2[] = [[X(0), y + 44]]; let on = false; for (const t of flips) { q.push([X(t), on ? y + 14 : y + 44]); on = !on; q.push([X(t), on ? y + 14 : y + 44]); } q.push([X(SPAN), on ? y + 14 : y + 44]);
      p.text(name, 616, y - 6, { size: 16, align: 'right', bold: true, color: ink.text });
      if (kind === 'delay' && seen > v.e && seen < SPAN) p.rect(X(v.e), y + 8, X(seen) - X(v.e), 42, '#fdeceb', undefined, 0);
      p.curve(q, { color: ink.minus, w: 3 }); for (const t of reads) p.line(X(t), y + 58, X(t), y + 72, { color: ink.green, w: kind === 'delay' ? 4 : 2 });
      if (kind === 'delay' && seen > v.e && seen < SPAN) p.arrow(X(v.e), y + 86, X(seen), y + 86, { color: ink.plus, w: 2.5 });
    };
    lane(38, 'delay', 'პროგრამა delay ბრძანებით'); lane(158, 'millis', 'პროგრამა millis ბრძანებით');
    p.line(X(v.e), 26, X(v.e), 236, { color: ink.orange, w: 2.5, dash: [6, 5] }); p.text('სახელური', Math.max(62, Math.min(570, X(v.e))), 13, { size: 14, color: ink.orange, bold: true });
    for (let t = 0; t <= SPAN; t += 500) { p.line(X(t), 246, X(t), 253, { color: ink.grey, w: 2 }); p.text(t === SPAN ? '3 წმ' : dec(t / 1000, 1), X(t), 267, { size: 13 }); } p.line(X(0), 246, X(SPAN), 246, { color: ink.grey, w: 2 });
    p.line(150, 290, 178, 290, { color: ink.minus, w: 3 }); p.text('შუქდიოდის დონე', 186, 291, { size: 14, align: 'left' }); p.line(362, 283, 362, 297, { color: ink.green, w: 4 }); p.text('A0 ფეხის წაკითხვა', 372, 291, { size: 14, align: 'left' });
  }} />;

/* ---------- 14. ღილაკის ოთხი შეერთება ---------- */
const joins = ['რეზისტორის გარეშე', '5V პირდაპირ', 'ამწევი რეზისტორი', 'დამწევი რეზისტორი'], ohms = [1, 10, 100];
/** რა იკითხება ღილაკის ფეხზე; undefined ნიშნავს, რომ ძაბვა განსაზღვრული არ არის. */
export const buttonLevel = (join: number, down: number) => (join === 3 ? (down ? 1 : 0) : down ? 0 : join === 0 ? undefined : 1);
export const ButtonPinFig = () => <Figure h={318} label="რა იკითხება ღილაკის ფეხზე" knobs={[{ key: 'k', label: 'შეერთება', min: 0, max: 3, def: 0, options: joins }, { key: 'e', label: 'ღილაკი', min: 0, max: 1, def: 0, options: ['აშვებული', 'დაჭერილი'] }, { key: 'r', label: 'რეზისტორი', min: 0, max: 2, def: 1, options: ohms.map((x) => `${x} kΩ`) }]}
  note={(v) => { const I = 5 / ohms[v.r], i = `${I < 0.1 ? comma(I * 1000) : comma(I)} ${I < 0.1 ? 'µA' : 'mA'}`; return v.k === 0 ? (v.e ? 'ღილაკი ფეხს GND-სთან აერთებს, ამიტომ 0 იკითხება.' : 'ფეხი არაფერთან არის შეერთებული. მასზე ძაბვა განსაზღვრული არ არის, ამიტომ ხან 1 იკითხება, ხან 0.') : v.k === 1 ? (v.e ? 'ღილაკმა 5V და GND ერთმანეთს პირდაპირ შეუერთა. ეს მოკლე ჩართვაა: დაფას კვება უწყდება და შეიძლება დაზიანდეს.' : 'ფეხზე 5 V-ია და 1 იკითხება. სანამ ღილაკს დააჭერ, შეცდომა არ ჩანს.') : v.k === 2 ? (v.e ? `ფეხი ღილაკით GND-სთან არის შეერთებული და 0 იკითხება. რეზისტორში მხოლოდ ${i} გადის.` : 'რეზისტორი ფეხს 5V-თან აერთებს, ამიტომ 1 იკითხება.') : v.e ? `ფეხი ღილაკით 5V-თან არის შეერთებული და 1 იკითხება. რეზისტორში მხოლოდ ${i} გადის.` : 'რეზისტორი ფეხს GND-სთან აერთებს, ამიტომ 0 იკითხება.'; }}
  draw={(p, _, v) => {
    const X = 190, Y = 158, short = v.k === 1 && v.e, lv = buttonLevel(v.k, v.e), wire = { color: ink.text, w: 3 };
    const resistor = (y: number) => { p.line(X, y - 46, X, y - 24, wire); p.rect(X - 15, y - 24, 30, 48, '#f3e3d2', ink.text, 5); p.line(X, y + 24, X, y + 46, wire); p.text(`${ohms[v.r]} kΩ`, X - 26, y, { size: 16, bold: true, align: 'right', color: ink.text }); };
    const button = (y: number) => { const k = p.ease('b', v.e ? 0 : 1, 14) * 13; p.line(X, y - 46, X, y - 18, wire); p.line(X, y + 18, X, y + 46, wire); p.ball(X, y - 18, 5, ink.text); p.ball(X, y + 18, 5, ink.text); p.line(X + 7 + k, y - 24, X + 7 + k, y + 24, { color: v.e ? ink.green : ink.text, w: 5 }); p.line(X + 7 + k, y, X + 34 + k, y, { color: ink.text, w: 4 }); p.line(X + 34 + k, y - 10, X + 34 + k, y + 10, { color: ink.text, w: 5 }); p.text('ღილაკი', X - 26, y, { size: 15, align: 'right' }); };
    p.line(X - 26, 46, X + 26, 46, { color: ink.plus, w: 4 }); p.text('5 V', X - 50, 46, { size: 17, bold: true, color: ink.plus }); p.line(X, 46, X, 56, wire);
    const top = 102, low = 214; if (v.k === 2) resistor(top); else if (v.k === 3) button(top); else if (v.k === 1) p.line(X, 56, X, 148, wire); else p.text('არაფერია', X - 12, top, { size: 14, align: 'right', color: ink.soft });
    if (v.k === 3) resistor(low); else button(low);
    p.line(X, 148, X, 168, wire); p.line(X, 260, X, 270, wire); for (const [w, y] of [[18, 270], [11, 277], [4, 284]]) p.line(X - w, y, X + w, y, wire); p.text('GND', X - 46, 274, { size: 15, bold: true });
    p.line(X, Y, 372, Y, wire); p.ball(X, Y, 5, ink.text);
    p.rect(372, 88, 240, 140, '#eef3f1', ink.grey, 12); p.rect(360, Y - 13, 26, 26, '#e3c98a', ink.text, 4); p.text('D2', 408, Y, { size: 17, bold: true, color: ink.text }); mono(p, 'digitalRead(2)', 492, 110, { size: 16, align: 'center' });
    const tone = short ? ink.plus : lv === undefined ? ink.orange : lv ? ink.plus : ink.minus; p.text(short ? '!' : lv === undefined ? '?' : String(lv), 510, 160, { size: 44, bold: true, color: tone }); p.text(short ? 'მოკლე ჩართვა' : lv === undefined ? 'განუსაზღვრელი' : lv ? 'HIGH, 5 V' : 'LOW, 0 V', 510, 204, { size: 16, bold: true, color: tone });
    const live = short || (v.e && v.k > 1); if (live) { const s = p.acc('i', short ? 1.1 : 0.12 + 0.12 * (2 - v.r)); for (let k = 0; k < 6; k++) p.ball(X, 50 + ((s + k / 6) % 1) * 216, short ? 7 : 5, ink.orange); } if (short) p.glow(X, Y, 90, '#ff3b2a', 0.5);
  }} />;

/* ---------- 15. როგორ მუშაობს რხევამაქრი ---------- */
const SHAKE = [8, 10.5, 12, 15.5, 17.5, 44, 45.5, 48, 50, 51.5], WIN = 80;
/** დადასტურებული დონის ცვლილებები; count: რამდენი დაჭერა დაითვალა პროგრამამ. */
export const calm = (pause: number, pressed = SHAKE) => { const flips: number[] = []; let raw = 1, ok = 1, count = 0; pressed.forEach((t, i) => { raw = 1 - raw; if ((pressed[i + 1] ?? WIN) - t >= pause && raw !== ok && t + pause <= WIN) { ok = raw; flips.push(t + pause); if (!ok) count++; } }); return { flips, count }; };
export const DebounceFig = () => <Figure h={352} label="როგორ აქრობს პროგრამა რხევას" still knobs={[{ key: 'p', label: 'PAUZA', min: 0, max: 30, def: 20, step: 1, show: (x) => `${x} ms` }]}
  note={(v) => { const { count } = calm(v.p); return count > 1 ? `პაუზა ძალიან მოკლეა: დონე რხევის დროსაც ასწრებს დადასტურებას, ამიტომ პროგრამამ ერთი დაჭერის ნაცვლად ${count} დათვალა.` : count === 1 ? `რხევის დროს ათვლა ყოველ ცვლილებაზე ნულიდან იწყება. ${v.p} ms მხოლოდ მაშინ გროვდება, როცა კონტაქტი დაწყნარდება, ამიტომ ერთი დაჭერა ერთხელ ითვლება.` : 'პაუზა ძალიან გრძელია: თითი უფრო ადრე აიღეს, ვიდრე დონე დადასტურდებოდა, ამიტომ პროგრამამ სწრაფი დაჭერა ვერ შეამჩნია.'; }}
  draw={(p, _, v) => {
    const raw = SHAKE, X = (t: number) => 30 + (t / WIN) * 584, { flips, count } = calm(v.p), step = (y: number, at: number[], color: string) => { const q: P2[] = [[X(0), y]]; let on = 1; for (const t of at) { q.push([X(t), on ? y : y + 36]); on = 1 - on; q.push([X(t), on ? y : y + 36]); } q.push([X(WIN), on ? y : y + 36]); p.curve(q, { color, w: 3 }); };
    p.text('დონე D2 ფეხზე', 30, 16, { size: 15, bold: true, align: 'left', color: ink.text }); step(32, raw, ink.minus);
    p.text('რამდენი ms გავიდა ბოლო ცვლილებიდან', 30, 98, { size: 15, bold: true, align: 'left', color: ink.text });
    const base = 206, H = (ms: number) => base - Math.min(38, ms) * 2.4, marks = [0, ...raw, WIN], first = 38; p.line(X(0), base, X(WIN), base, { color: ink.grey, w: 1.8 });
    for (let i = 0; i < marks.length - 1; i++) { const a = marks[i], b = marks[i + 1], from = i ? 0 : first - 8, saw: P2[] = [[X(a), H(from)], [X(Math.min(b, a + 38 - from)), H(Math.min(38, from + b - a))], [X(b), H(Math.min(38, from + b - a))]]; p.curve([...saw, [X(b), i === marks.length - 2 ? H(Math.min(38, b - a)) : base]], { color: ink.green, w: 2.5 }); }
    p.line(X(0), H(v.p), X(WIN), H(v.p), { color: ink.orange, w: 2.5, dash: [7, 5] }); p.text('PAUZA', X(WIN), H(v.p) - 10, { size: 13.5, bold: true, align: 'right', color: ink.orange });
    for (const t of flips) p.line(X(t), H(v.p), X(t), 280, { color: ink.orange, w: 1.6, dash: [3, 4] });
    p.text('დადასტურებული დონე', 30, 228, { size: 15, bold: true, align: 'left', color: ink.text }); step(244, flips, ink.purple);
    p.line(X(0), 298, X(WIN), 298, { color: ink.grey, w: 1.8 }); for (let t = 0; t <= WIN; t += 20) { p.line(X(t), 298, X(t), 304, { color: ink.grey, w: 1.8 }); p.text(t === WIN ? '80 ms' : String(t), Math.min(594, X(t)), 316, { size: 13 }); }
    p.text(`დათვლილი დაჭერები: ${count}`, 322, 338, { size: 17, bold: true, color: count === 1 ? ink.green : ink.plus });
  }} />;

/* ---------- 16. როგორ ქმნის ტაიმერი PWM სიგნალს ---------- */
/** შევსება და სიხშირე: slow არის D3 და D9–D11 ფეხების რეჟიმი, fast კი D5 და D6 ფეხების. */
export const pwmOf = (x: number, fast: boolean) => ({ duty: x <= 0 ? 0 : x >= 255 ? 1 : fast ? (x + 1) / 256 : x / 255, f: 16e6 / 64 / (fast ? 256 : 510) });
export const TimerFig = () => <Figure h={336} label="როგორ ქმნის ტაიმერი PWM სიგნალს" still knobs={[{ key: 'x', label: 'analogWrite-ის რიცხვი', min: 0, max: 255, def: 64, step: 1 }, { key: 'm', label: 'ფეხი', min: 0, max: 1, def: 0, options: ['D3, D9, D10, D11', 'D5, D6'] }]}
  note={(v) => { const { duty, f } = pwmOf(v.x, !!v.m); return `სიგნალი დროის ${dec(duty * 100, 1)}%-ში HIGH დონეზეა, ამიტომ საშუალო ძაბვა ${dec(duty * 5, 2)} V-ია. სიხშირე ${Math.round(f)} Hz-ია და რიცხვის შეცვლისას არ იცვლება.`; }}
  draw={(p, _, v) => {
    const { duty, f } = pwmOf(v.x, !!v.m), T = 1000 / f, SP = 6.12, X = (ms: number) => 66 + (ms / SP) * 440, C = (q: number) => 158 - (q / 255) * 112, n = Math.round(SP / T), saw: P2[] = [], out: P2[] = [], hi = 212, lo = 268;
    for (let k = 0; k < n; k++) { const a = k * T; if (v.m) saw.push([X(a), C(0)], [X(a + T), C(255)]); else saw.push([X(a), C(0)], [X(a + T / 2), C(255)], [X(a + T), C(0)]);
      const spans: [number, number][] = duty <= 0 ? [] : duty >= 1 ? [[a, a + T]] : v.m ? [[a, a + T * duty]] : [[a, a + (T * duty) / 2], [a + T - (T * duty) / 2, a + T]]; for (const [s, e] of spans) p.rect(X(s), hi, X(e) - X(s), lo - hi, '#fbe3c8', undefined, 0);
      let level = lo; const go = (t: number, y: number) => { out.push([X(t), level], [X(t), y]); level = y; }; if (!out.length) out.push([X(0), spans.length && spans[0][0] === a ? hi : lo]); level = out[out.length - 1][1]; for (const [s, e] of spans) { if (level !== hi) go(s, hi); if (duty < 1 && !(e >= a + T - 1e-9)) go(e, lo); } out.push([X(a + T), level]); }
    p.text('ტაიმერის მთვლელი', 66, 22, { size: 15, bold: true, align: 'left', color: ink.text }); for (const q of [0, 255]) { p.line(62, C(q), 506, C(q), { color: ink.line, w: 1.5 }); p.text(String(q), 54, C(q), { size: 13.5, align: 'right' }); }
    p.curve(saw, { color: ink.minus, w: 2.6 }); p.line(66, C(v.x), 506, C(v.x), { color: ink.orange, w: 2.8, dash: [8, 5] }); p.text(String(v.x), 514, C(v.x), { size: 16, bold: true, align: 'left', color: ink.orange });
    p.text('ძაბვა ფეხზე', 66, 192, { size: 15, bold: true, align: 'left', color: ink.text }); p.text('5 V', 54, hi, { size: 13.5, align: 'right' }); p.text('0 V', 54, lo, { size: 13.5, align: 'right' }); p.curve(out, { color: ink.green, w: 3 });
    p.line(66, 292, 506, 292, { color: ink.grey, w: 1.8 }); for (let t = 0; t <= 6; t += 2) { p.line(X(t), 292, X(t), 298, { color: ink.grey, w: 1.8 }); p.text(t === 6 ? '6 ms' : String(t), X(t), 312, { size: 13 }); }
    if (duty) p.glow(576, 226, 24 + 34 * duty, '#ff3b2a', 0.2 + 0.75 * duty); p.ball(576, 226, 17, duty ? `rgba(226,59,42,${0.35 + 0.65 * Math.sqrt(duty)})` : '#d5dcd9'); p.text('შუქდიოდი', 576, 286, { size: 14 });
  }} />;

/* ---------- 17. მასივი მეხსიერებაში ---------- */
export const WEEK = [12, 15, 11, 9, 14, 18, 19];
export const ArrayFig = () => <Figure h={222} label="როგორ ინახება მასივი მეხსიერებაში" still knobs={[{ key: 'i', label: 'ინდექსი i', min: 0, max: 7, def: 3, step: 1 }]}
  note={(v) => (v.i > 6 ? 'მასივში მხოლოდ შვიდი ელემენტია და ბოლოს ინდექსი 6-ია. t[7] უკვე სხვა ცვლადის უჯრაა, თუმცა კომპილატორი ამ შეცდომას ხშირად ვერ ამჩნევს.' : `t[${v.i}] რიგით მე-${v.i + 1} ელემენტია. პროგრამა მის მისამართს ასე გამოთვლის: 256 + ${v.i} · 2 = ${256 + v.i * 2}.`).replace('მე-1 ', 'პირველი ')}
  draw={(p, _, v) => {
    const W = 74, X = (k: number) => 22 + k * W, out = v.i > 6, tone = out ? ink.plus : ink.green;
    mono(p, `t[${v.i}]${out ? '' : ` = ${WEEK[v.i]}`}`, 320, 26, { size: 22, bold: true, align: 'center', color: tone }); p.arrow(X(v.i) + W / 2, 46, X(v.i) + W / 2, 78, { color: tone, w: 3 });
    for (let k = 0; k < 8; k++) { const on = k === v.i, own = k < 7; p.rect(X(k), 84, W - 5, 52, on ? (out ? '#fdeceb' : '#fff3c4') : own ? '#e6edf6' : '#f1f4f3', on ? tone : own ? ink.minus : ink.grey, 6, on ? 4 : 2); mono(p, own ? String(WEEK[k]) : '?', X(k) + W / 2 - 2, 111, { size: 22, bold: true, align: 'center', color: own ? ink.text : ink.grey }); if (own) p.text(`[${k}]`, X(k) + W / 2 - 2, 153, { size: 16, bold: on, color: on ? tone : ink.soft }); p.text(String(256 + 2 * k), X(k) + W / 2 - 2, 178, { size: 14, color: on ? tone : ink.soft, bold: on }); }
    p.text('სხვა', X(7) + W / 2 - 2, 153, { size: 14 }); p.text('ქვედა რიცხვი უჯრის მისამართია; ერთი int ორ ბაიტს იკავებს', 320, 206, { size: 14 });
  }} />;

/* ---------- 18. ფუნქციის გამოძახება ნაბიჯ-ნაბიჯ ---------- */
const CALL: { main: number; fn: number; x?: number; y?: number; a?: number; b?: number; out?: string; send?: [number, 'go' | 'back']; about: string }[] = [
  { main: 0, fn: 0, x: 3, send: [3, 'go'], about: 'პროგრამა ფუნქციას იძახებს. არგუმენტი 3 პარამეტრ x-ში იწერება და პროგრამა ფუნქციაში გადადის.' },
  { main: 0, fn: 1, x: 3, y: 9, about: 'ფუნქციის ბრძანება სრულდება: y ცვლადში 3 · 3 = 9 იწერება.' },
  { main: 0, fn: 2, x: 3, y: 9, a: 9, send: [9, 'back'], about: 'return ფუნქციას ასრულებს. პასუხი 9 გამოძახების ადგილას ბრუნდება და a ცვლადში იწერება.' },
  { main: 1, fn: 0, x: 9, a: 9, send: [9, 'go'], about: 'იგივე ფუნქცია მეორედ გამოიძახეს. ახლა არგუმენტი a ცვლადის მნიშვნელობაა, ანუ 9.' },
  { main: 1, fn: 1, x: 9, y: 81, a: 9, about: 'ბრძანება იგივეა, მაგრამ x-ის მნიშვნელობა სხვაა: y = 9 · 9 = 81.' },
  { main: 1, fn: 2, x: 9, y: 81, a: 9, b: 81, send: [81, 'back'], about: 'პასუხი 81 ბრუნდება და b ცვლადში იწერება.' },
  { main: 2, fn: -1, a: 9, b: 81, out: '81', about: 'ფუნქცია დასრულდა, ამიტომ x და y აღარ არსებობს. პროგრამა მომდევნო ბრძანებას ასრულებს.' },
];
export const CallFig = () => <Figure h={292} label="რა ხდება ფუნქციის გამოძახებისას" still knobs={[{ key: 's', label: 'ნაბიჯი', min: 1, max: CALL.length, def: 1, step: 1 }]}
  note={(v) => CALL[v.s - 1].about}
  draw={(p, _, v) => {
    const q = CALL[v.s - 1], box = (x: number, w: number, title: string, lines: string[], on: number, shift: number) => { p.rect(x, 34, w, 164, '#fbfcfb', ink.grey, 10); p.text(title, x + 12, 18, { size: 15, bold: true, align: 'left', color: ink.text }); lines.forEach((l, i) => { const y = 60 + i * 36; if (i === on) p.rect(x + 6, y - 15, w - 12, 30, '#fff3c4', ink.orange, 6, 2); mono(p, l, x + 14 + shift, y, { size: 15.5, bold: i === on }); }); };
    box(12, 262, 'მთავარი პროგრამა', ['int a = kvadrati(3);', 'int b = kvadrati(a);', 'Serial.println(b);'], q.main, 0); box(368, 260, 'ფუნქცია', ['int kvadrati(int x) {', '  int y = x * x;', '  return y;', '}'], q.fn, 0);
    if (q.send) { const [n, way] = q.send, y1 = 60 + q.main * 36, y2 = 60 + q.fn * 36, tone = way === 'go' ? ink.minus : ink.green; if (way === 'go') p.arrow(276, y1, 370, y2, { color: tone, w: 3.5 }); else p.arrow(372, y2, 278, y1, { color: tone, w: 3.5 }); const mx = 322, my = (y1 + y2) / 2; p.rect(mx - 21, my - 16, 42, 32, '#fff', tone, 8, 2.5); mono(p, String(n), mx, my + 1, { size: 18, bold: true, align: 'center', color: tone }); }
    p.text('მეხსიერება:', 12, 246, { size: 15, bold: true, align: 'left', color: ink.text });
    (['a', 'b', 'x', 'y'] as const).forEach((n, i) => { const val = q[n], x = 136 + i * 122, inner = i > 1, tone = inner ? ink.minus : ink.green; mono(p, n, x - 8, 246, { size: 17, bold: true, align: 'right', color: val === undefined ? ink.grey : tone }); p.rect(x, 226, 74, 40, val === undefined ? '#f1f4f3' : '#fff', val === undefined ? ink.line : tone, 6, 2.2); if (val !== undefined) mono(p, String(val), x + 37, 247, { size: 18, bold: true, align: 'center' }); });
    if (q.out) p.text(`მონიტორში დაიბეჭდა: ${q.out}`, 143, 178, { size: 14.5, bold: true, color: ink.green });
  }} />;

/* ---------- 19. რიცხვის გამოცნობა შუაზე გაყოფით ---------- */
/** ყოველი ცდა: შუალედი ცდამდე და დასახელებული რიცხვი. */
export const guesses = (secret: number, wise: boolean, top = 100) => { const out: [lo: number, hi: number, x: number][] = []; for (let lo = 1, hi = top; ;) { const x = wise ? Math.floor((lo + hi) / 2) : lo; out.push([lo, hi, x]); if (x === secret) return out; if (x < secret) lo = x + 1; else hi = x - 1; } };
export const GuessFig = () => <Figure h={336} label="რამდენ ცდაში გამოიცნობა რიცხვი" still knobs={[{ key: 's', label: 'ჩაფიქრებული რიცხვი', min: 1, max: 100, def: 67, step: 1 }, { key: 'k', label: 'როგორ ვარჩევთ', min: 0, max: 1, def: 0, options: ['შუაზე გაყოფით', 'რიგრიგობით'] }]}
  note={(v) => { const n = guesses(v.s, !v.k).length; return v.k ? `რიცხვებს ერთიდან რიგრიგობით ვასახელებთ, ამიტომ ${v.s}-ის გამოცნობას ${n} ცდა სჭირდება. ყოველი ცდა მხოლოდ ერთ რიცხვს გამორიცხავს.` : `ყოველი ცდა დარჩენილი რიცხვების ნახევარს გამორიცხავს, ამიტომ ${v.s} ${n === 1 ? 'პირველივე' : `მე-${n}`} ცდაზე გამოიცნობა. შვიდ ცდაზე მეტი არასდროს გვჭირდება.`; }}
  draw={(p, _, v) => {
    const list = guesses(v.s, !v.k), X = (n: number) => 40 + ((n - 0.5) / 100) * 560, show = list.slice(0, 7); p.line(X(v.s), 22, X(v.s), 296, { color: ink.orange, w: 2, dash: [5, 5] }); p.text(String(v.s), X(v.s), 11, { size: 16, bold: true, color: ink.orange });
    show.forEach(([lo, hi, x], i) => { const y = 28 + i * 38, hit = x === v.s; p.rect(40, y, 560, 26, '#f1f4f3', undefined, 4); p.rect(X(lo) - 2.8, y, X(hi) - X(lo) + 5.6, 26, '#cfe0f3', ink.minus, 4, 1.5); p.text(String(i + 1), 22, y + 14, { size: 15, bold: true }); p.line(X(x), y - 3, X(x), y + 29, { color: hit ? ink.green : ink.text, w: 4 }); const left = X(x) > 540, tight = X(left ? lo : hi), side = Math.abs(tight - X(x)) < 34 ? tight : X(x); p.text(hit ? `${x} ✓` : String(x), side + (left ? -10 : 10), y + 14, { size: 15, bold: true, align: left ? 'right' : 'left', color: hit ? ink.green : ink.text }); });
    if (list.length > 7) p.text(`და ასე კიდევ ${list.length - 7} ცდა`, 320, 306, { size: 15, bold: true, color: ink.plus }); for (const n of [1, 25, 50, 75, 100]) p.text(String(n), X(n), 326, { size: 13 });
  }} />;

/* ---------- 20. შუქნიშანი დროის მიხედვით ---------- */
/** შუქნიშნის მდგომარეობები: 0 მანქანები, 1 ყვითელი, 2 ფეხით მოსიარულეები, 3 ციმციმი. presses: ღილაკზე დაჭერის მომენტები წამებში. */
export const crossing = (presses: number[], span = 30) => { const out: [from: number, state: number][] = [[0, 0]]; let t = 0, asked = -1; const next = (from: number, to: number) => presses.find((x) => x >= from && x < to);
  for (;;) { const start = t, press = asked >= 0 ? asked : next(start, span); if (press === undefined) return out; t = Math.max(start + 5, press); if (t >= span) return out; out.push([t, 1], [t + 2, 2], [t + 7, 3], [t + 9, 0]); asked = next(t + 7, t + 9) ?? -1; t += 9; if (t >= span) return out; } };
const ST = ['მანქანები', 'ყვითელი', 'ფეხით მოსიარულეები', 'ციმციმი'];
export const CrossFig = () => <Figure h={322} label="როგორ იცვლება შუქნიშნის მდგომარეობა" still knobs={[{ key: 'a', label: 'პირველი დაჭერა', min: 0, max: 12, def: 2, step: 0.5, show: (x) => `${dec(x, 1)} წმ` }, { key: 'b', label: 'მეორე დაჭერა', min: 0, max: 28, def: 13, step: 0.5, show: (x) => `${dec(x, 1)} წმ` }]}
  note={(v) => { const s = crossing([v.a, v.b].sort((x, y) => x - y)), at = (t: number) => [...s].reverse().find(([f]) => f <= t)![1], k = at(v.b), first = s.find(([, q]) => q === 1); return `${first && first[0] > Math.min(v.a, v.b) ? 'პირველი მოთხოვნა დამახსოვრებულია და 5 წამის შესრულებას ელოდება. ' : ''}მეორე დაჭერის დროს მდგომარეობაა „${ST[k]}“, ${k === 2 ? 'ამიტომ დაჭერა არ გაითვალისწინება: გზა ისედაც თავისუფალია.' : k === 3 ? 'ამიტომ მოთხოვნა ინახება და მანქანებს ჯერ 5 წამი მიეცემათ.' : k === 1 ? 'გადასვლა უკვე დაწყებულია, ამიტომ დაჭერა ახალს არაფერს ცვლის.' : 'ამიტომ მოთხოვნა ინახება და საჭირო დროს შესრულდება.'}`; }}
  draw={(p, _, v) => {
    const press = [v.a, v.b].sort((x, y) => x - y), s = crossing(press), X = (t: number) => 118 + (t / 30) * 500, tones = ['#d5ebe0', '#fbeec0', '#d6e3f5', '#ece0f3'], bars = s.map(([f, q], i) => [f, Math.min(30, s[i + 1]?.[0] ?? 30), q] as const);
    for (const [f, e, q] of bars) if (e > f) { p.rect(X(f), 34, X(e) - X(f) - 1, 222, tones[q], undefined, 0); }
    [12, 146, 268, 466].forEach((x, q) => { p.rect(x, 8, 16, 16, tones[q], ink.grey, 3, 1.2); p.text(ST[q], x + 23, 17, { size: 14, align: 'left', color: ink.text }); });
    const row = (y: number, name: string, color: string, on: (q: number) => boolean, blink = false) => { p.text(name, 108, y + 11, { size: 13, align: 'right' }); for (const [f, e, q] of bars) if (e > f && on(q)) p.rect(X(f), y, X(e) - X(f) - 1, 22, color, undefined, 3); if (blink) for (const [f, e, q] of bars) if (q === 3) for (let t = f + 0.25; t < e; t += 0.5) p.rect(X(t), y, X(Math.min(e, t + 0.25)) - X(t), 22, color, undefined, 0); };
    p.text('მანქანები', 12, 46, { size: 13.5, bold: true, align: 'left', color: ink.text }); row(58, 'წითელი', ink.plus, (q) => q > 1); row(86, 'ყვითელი', '#e0a11b', (q) => q === 1); row(114, 'მწვანე', '#2f9e5b', (q) => q === 0);
    p.text('ფეხით მოსიარულე', 12, 160, { size: 13.5, bold: true, align: 'left', color: ink.text }); row(174, 'წითელი', ink.plus, (q) => q < 2); row(202, 'მწვანე', '#2f9e5b', (q) => q === 2, true);
    p.line(X(0), 256, X(30), 256, { color: ink.grey, w: 1.8 }); for (let t = 0; t <= 30; t += 5) { p.line(X(t), 256, X(t), 262, { color: ink.grey, w: 1.8 }); p.text(t === 30 ? '30 წმ' : String(t), Math.min(608, X(t)), 306, { size: 13 }); }
    p.text('ღილაკი', 108, 278, { size: 13, align: 'right' }); for (const t of press) p.arrow(X(t), 294, X(t), 262, { color: ink.orange, w: 3.5 });
  }} />;

/* ---------- 21. სენსორი ძაბვის გამყოფში ---------- */
/** ფოტორეზისტორის წინაღობა და წაკითხული რიცხვი; r2 დამწევი რეზისტორია. */
export const ldr = (lx: number) => 10000 * (10 / lx) ** 0.7, lightCode = (lx: number, r2: number) => Math.min(1023, Math.floor((1024 * r2) / (r2 + ldr(lx))));
const R2S = [1000, 10000, 100000], lux = (x: number) => (x < 1 ? comma(x) : x < 1000 ? comma(x) : `${dec(x / 1000, x < 10000 ? 1 : 0)} ათ.`), PLACES: [number, string][] = [[0.3, 'სავსე მთვარე'], [10, 'ქუჩა ღამით'], [300, 'ოთახი'], [10000, 'ღრუბლიანი დღე']];
export const SensorFig = () => <Figure h={318} label="რას კითხულობს დაფა სხვადასხვა განათების დროს" still knobs={[{ key: 'e', label: 'განათება', min: -1, max: 4, def: 2, step: 0.05, show: (x) => `${lux(10 ** x)} lx` }, { key: 'r', label: 'რეზისტორი R2', min: 0, max: 2, def: 1, options: ['1 kΩ', '10 kΩ', '100 kΩ'] }]}
  note={(v) => { const E = 10 ** v.e, r = ldr(E), n = lightCode(E, R2S[v.r]); return `ფოტორეზისტორის წინაღობა ${r < 1000 ? `${Math.round(r)} Ω` : `${dec(r / 1000, r < 10000 ? 1 : 0)} kΩ`}-ია, A0 ფეხზე ${dec((n * 5) / 1024, 2)} V-ია და დაფა ${n}-ს კითხულობს. ${v.r === 1 ? 'ამ რეზისტორით მრუდი მთელ შუალედში კარგად იცვლება.' : v.r === 0 ? 'ამ რეზისტორით სიბნელეში რიცხვი თითქმის არ იცვლება, კაშკაშა სინათლე კი კარგად ირჩევა.' : 'ამ რეზისტორით სიბნელე კარგად ირჩევა, კაშკაშა სინათლეზე კი რიცხვი თითქმის აღარ იცვლება.'}`; }}
  draw={(p, _, v) => {
    const X = (e: number) => 66 + ((e + 1) / 5) * 540, Y = (n: number) => 254 - (n / 1024) * 212, E = 10 ** v.e, n = lightCode(E, R2S[v.r]);
    for (const q of [0, 256, 512, 768, 1023]) { p.line(66, Y(q), 606, Y(q), { color: ink.line, w: 1.4 }); p.text(String(q), 58, Y(q), { size: 13, align: 'right' }); }
    ['0,1', '1', '10', '100', '1000', '10 000'].forEach((t, i) => { p.line(X(i - 1), 254, X(i - 1), 260, { color: ink.grey, w: 1.8 }); p.text(t, i === 5 ? 596 : X(i - 1), 272, { size: 13 }); }); p.text('განათება, lx', 336, 309, { size: 14 }); p.text('წაკითხული რიცხვი', 66, 18, { size: 14, bold: true, align: 'left', color: ink.text });
    for (const [q, t] of PLACES) p.text(t, q > 1000 ? 612 : X(Math.log10(q)), 290, { size: 12, color: ink.soft, align: q > 1000 ? 'right' : 'center' });
    R2S.forEach((r, i) => { const on = i === v.r; p.curve(Array.from({ length: 101 }, (_, k): P2 => [X(-1 + k * 0.05), Y(lightCode(10 ** (-1 + k * 0.05), r))]), { color: on ? ink.minus : '#c4d2e2', w: on ? 3.6 : 2 }); });
    p.line(X(v.e), Y(n), X(v.e), 254, { color: ink.orange, w: 2, dash: [5, 5] }); p.line(66, Y(n), X(v.e), Y(n), { color: ink.orange, w: 2, dash: [5, 5] }); p.ball(X(v.e), Y(n), 8, ink.orange); const right = v.e > 2.6; p.text(String(n), X(v.e) + (right ? -14 : 14), Y(n) + (right ? 24 : 18), { size: 18, bold: true, align: right ? 'right' : 'left', color: ink.text });
  }} />;

/* ---------- 22. ერთი და ორი ზღვარი ---------- */
/** შებინდებისა და გათენების სიგნალი ხმაურით; gap არის ორ ზღვარს შორის მანძილი. */
const dusk = (k: number) => 520 - 430 * Math.exp(-(((k - 150) / 74) ** 2)) + 17 * (Math.sin(k * 2.399) + 0.8 * Math.sin(k * 5.13 + 1) + 0.7 * Math.sin(k * 9.71 + 2));
export const lampRow = (gap: number, low = 300) => { let on = 0, flips = 0; const row = Array.from({ length: 301 }, (_, k) => { const n = dusk(k), was = on; if (n < low) on = 1; if (n > low + gap || (gap === 0 && n >= low)) on = 0; if (on !== was) flips++; return on; }); return { row, flips }; };
export const ThresholdFig = () => <Figure h={300} label="რამდენჯერ გადაირთვება სანათი" still knobs={[{ key: 'g', label: 'ზღვრებს შორის მანძილი', min: 0, max: 200, def: 0, step: 5 }]}
  note={(v) => { const { flips } = lampRow(v.g); return v.g === 0 ? `ზღვარი ერთია. ხმაურის გამო სიგნალი მას ბევრჯერ კვეთს და სანათი ერთი ღამის განმავლობაში ${flips}-ჯერ გადაირთო.` : flips > 2 ? `მანძილი ხმაურზე ნაკლებია, ამიტომ სანათი მაინც ${flips}-ჯერ გადაირთო.` : 'მანძილი ხმაურზე მეტია. სანათი საღამოს ერთხელ აინთო და დილით ერთხელ ჩაქრა.'; }}
  draw={(p, _, v) => {
    const X = (k: number) => 58 + (k / 300) * 560, Y = (n: number) => 214 - (n / 600) * 190, { row, flips } = lampRow(v.g), hi = 300 + v.g;
    if (v.g) p.rect(58, Y(hi), 560, Y(300) - Y(hi), '#fdf0da', undefined, 0); p.curve(row.map((_, k): P2 => [X(k), Y(dusk(k))]), { color: ink.minus, w: 2 });
    p.line(58, Y(300), 618, Y(300), { color: ink.orange, w: 2.4, dash: [7, 5] }); p.text('300', 52, Y(300) + (v.g && v.g < 45 ? 7 : 0), { size: 13.5, bold: true, align: 'right', color: ink.orange }); if (v.g) { p.line(58, Y(hi), 618, Y(hi), { color: ink.plus, w: 2.4, dash: [7, 5] }); p.text(String(hi), 52, Y(hi) - (v.g < 45 ? 7 : 0), { size: 13.5, bold: true, align: 'right', color: ink.plus }); }
    p.text('წაკითხული რიცხვი', 58, 12, { size: 14, bold: true, align: 'left', color: ink.text }); p.text('სანათი', 52, 243, { size: 13.5, align: 'right' }); p.rect(58, 232, 560, 24, '#e5eae8', undefined, 3);
    let from = -1; row.forEach((q, k) => { if (q && from < 0) from = k; if (from >= 0 && (!q || k === 300)) { p.rect(X(from), 232, Math.max(2, X(k) - X(from)), 24, '#f3b72f', undefined, 0); from = -1; } });
    p.text('საღამო', X(40), 278, { size: 14 }); p.text('ღამე', X(150), 278, { size: 14 }); p.text('დილა', X(260), 278, { size: 14 }); p.text(`გადართვა: ${flips}`, 618, 12, { size: 15, bold: true, align: 'right', color: flips > 2 ? ink.plus : ink.green });
  }} />;

/* ---------- 23. გაზომვების საშუალო ---------- */
/** ხმაურიანი გაზომვები 25 °C-ის გარშემო: ერთი გაზომვის ტიპური გადახრა 0,2 °C-ია. */
const noises = (() => { let x = 7; const u = () => (x = (x * 16807) % 2147483647) / 2147483647; return Array.from({ length: 60 * 64 }, () => Math.sqrt(-2 * Math.log(u())) * Math.cos(2 * Math.PI * u()) * 0.2); })();
export const means = (n: number) => Array.from({ length: 60 }, (_, k) => 25 + noises.slice(k * n, k * n + n).reduce((a, b) => a + b, 0) / n), spread = (n: number) => { const m = means(n); return Math.sqrt(m.reduce((a, b) => a + (b - 25) ** 2, 0) / m.length); };
const COUNTS = [1, 4, 16, 64];
export const MeanFig = () => <Figure h={262} label="როგორ ამცირებს გასაშუალოება ხმაურს" still knobs={[{ key: 'n', label: 'რამდენი გაზომვის საშუალოა', min: 0, max: 3, def: 0, options: COUNTS.map(String) }]}
  note={(v) => { const n = COUNTS[v.n]; return n === 1 ? 'ყოველი წერტილი ერთი გაზომვაა. ტემპერატურა უცვლელია, მაგრამ ჩვენება დაახლოებით 0,2 °C-ით მერყეობს.' : `ყოველი წერტილი ${n} გაზომვის საშუალოა. მერყეობა დაახლოებით ${Math.sqrt(n)}-ჯერ შემცირდა, ხოლო ${n} გაზომვას ${dec(n * 0.112, 1)} ms დასჭირდა.`; }}
  draw={(p, _, v) => {
    const X = (k: number) => 72 + (k / 59) * 536, Y = (t: number) => 126 - (t - 25) * 122, n = COUNTS[v.n]; for (const t of [24.4, 24.7, 25, 25.3, 25.6]) { p.line(72, Y(t), 612, Y(t), { color: t === 25 ? ink.green : ink.line, w: t === 25 ? 2.4 : 1.4, dash: t === 25 ? [7, 5] : undefined }); p.text(dec(t, 1), 62, Y(t), { size: 13, align: 'right', bold: t === 25 }); }
    const m = means(n); p.curve(m.map((t, k): P2 => [X(k), Y(t)]), { color: '#a9c1dd', w: 1.6 }); m.forEach((t, k) => p.ball(X(k), Y(t), 4, ink.minus)); p.text('ჩვენება, °C', 72, 14, { size: 14, bold: true, align: 'left', color: ink.text }); p.text('მიმდევრობითი ჩვენებები', 340, 244, { size: 14 });
  }} />;

/* ---------- 24. ვინ მართავს დატვირთვას ---------- */
const LOADS: [name: string, volts: number, amps: number][] = [['შუქდიოდი', 5, 0.009], ['რელეს კოჭა', 5, 0.03], ['პატარა ძრავა', 5, 0.2], ['12 V შუქდიოდური ზოლი', 12, 1.5]], WAYS = ['პირდაპირ ფეხით', 'ტრანზისტორით'];
export const DriveFig = () => <Figure h={266} label="რა დენი გადის Nano-ს ფეხში" knobs={[{ key: 'l', label: 'დატვირთვა', min: 0, max: 3, def: 2, options: LOADS.map((l) => l[0]) }, { key: 'w', label: 'როგორ ვმართავთ', min: 0, max: 1, def: 0, options: WAYS }]}
  note={(v) => { const [name, u, i] = LOADS[v.l], mA = `${comma(i * 1000)} mA`; return v.w ? `ფეხი მხოლოდ ტრანზისტორს მართავს და მისგან თითქმის არ გადის დენი. ${name === 'შუქდიოდი' ? 'შუქდიოდისთვის ტრანზისტორი ზედმეტია.' : `${mA}-ს ცალკე კვების წყარო იძლევა.`}` : u > 5 ? 'ფეხზე მხოლოდ 5 V-ია, დატვირთვას კი 12 V სჭირდება. პირდაპირი მიერთება არ შეიძლება.' : i <= 0.02 ? `${mA} დასაშვებ 20 mA-ზე ნაკლებია. შეერთება უსაფრთხოა.` : i <= 0.04 ? `${mA} რეკომენდებულ 20 mA-ს აჭარბებს. ფეხი გადატვირთულია.` : `დატვირთვას ${mA} სჭირდება, რაც დასაშვებზე ${Math.round(i / 0.02)}-ჯერ მეტია. ფეხი დაზიანდება.`; }}
  draw={(p, _, v) => {
    const [name, u, i] = LOADS[v.l], direct = !v.w, bad = direct && (i > 0.02 || u > 5), wire = { color: ink.text, w: 3 }, box = (x: number, y: number, w: number, h: number, t: string, c = '#eef3f1', sub = '') => { p.rect(x, y, w, h, c, ink.grey, 10); p.text(t, x + w / 2, y + h / 2 - (sub ? 10 : 0), { size: 15, bold: true, color: ink.text }); if (sub) p.text(sub, x + w / 2, y + h / 2 + 12, { size: 14 }); };
    box(20, 86, 130, 84, 'Nano', '#dcebf5', 'D3 ფეხი'); const flow = (x1: number, y1: number, x2: number, y2: number, n: number, sp: number, c: string) => { const s = p.acc(`f${x1}${y1}`, sp); for (let k = 0; k < n; k++) { const q = (s + k / n) % 1; p.ball(x1 + (x2 - x1) * q, y1 + (y2 - y1) * q, 5, c); } };
    if (direct) { p.line(150, 128, 420, 128, bad ? { color: ink.plus, w: 5 } : wire); flow(150, 128, 420, 128, bad ? 9 : 3, bad ? 0.5 : 0.25, bad ? ink.plus : ink.orange); box(420, 86, 200, 84, name, bad ? '#fbe6e4' : '#fff3c4', `${u} V, ${comma(i * 1000)} mA`); p.text(u > 5 ? 'ძაბვა არ ემთხვევა' : `ფეხის დენი: ${comma(i * 1000)} mA`, 285, 104, { size: 16, bold: true, color: bad ? ink.plus : ink.green }); if (bad) p.glow(150, 128, 60, '#ff3b2a', 0.55); }
    else { box(420, 24, 200, 70, name, '#fff3c4', `${u} V, ${comma(i * 1000)} mA`); box(420, 140, 200, 62, 'ტრანზისტორი', '#e8e2f3'); p.line(150, 150, 420, 171, wire); p.line(520, 94, 520, 140, wire); p.line(520, 202, 520, 236, wire); for (const [w, y] of [[16, 236], [10, 242], [4, 248]]) p.line(520 - w, y, 520 + w, y, wire); flow(520, 94, 520, 140, 3, 0.9, ink.orange); flow(520, 202, 520, 236, 2, 1.2, ink.orange); p.line(300, 59, 420, 59, wire); box(180, 32, 120, 54, `${u} V კვება`, '#fdeceb'); flow(300, 59, 420, 59, 4, 0.5, ink.orange); p.text('ფეხის დენი: თითქმის 0', 276, 128, { size: 16, bold: true, color: ink.green }); }
  }} />;

/* ---------- 25. დამცავი დიოდი ---------- */
/** რელეს კოჭა გამორთვის შემდეგ: 5 V, 30 mA, 0,1 H, 167 Ω; t მილიწამებში. */
export const kick = (t: number, diode: boolean): [volts: number, mA: number] => { if (t < 0) return [0.1, 30]; if (diode) { const tau = 0.1 / 167, I = (0.03 + 0.7 / 167) * Math.exp(-t / 1000 / tau) - 0.7 / 167; return I > 0 ? [5.7, I * 1000] : [5, 0]; } const T = (0.1 * 0.03) / 57; return t / 1000 < T ? [60, 30 * (1 - t / 1000 / T)] : [5, 0]; };
export const KickFig = () => <Figure h={318} label="რა ხდება კოჭის გამორთვისას" still knobs={[{ key: 'd', label: 'დამცავი დიოდი', min: 0, max: 1, def: 0, options: ['არ არის', 'ჩართულია'] }]}
  note={(v) => (v.d ? 'დიოდი კოჭის დენს გზას აძლევს: დენი კოჭასა და დიოდში წრეზე გადის და ნელა ქრება. ტრანზისტორზე ძაბვა მხოლოდ 5,7 V-მდე იზრდება.' : 'დენი უცებ წყდება, ამიტომ კოჭა მაღალ ძაბვას აღძრავს. ტრანზისტორზე ძაბვა 60 V-მდე იზრდება, თუმცა 2N3904 მხოლოდ 40 V-ზეა გათვლილი.')}
  draw={(p, _, v) => {
    const X = (t: number) => 74 + ((t + 0.5) / 3) * 530, ts = Array.from({ length: 601 }, (_, k) => -0.5 + k * 0.005), U = (q: number) => 158 - (q / 66) * 128, I = (q: number) => 282 - (q / 34) * 84, on = !!v.d;
    p.text('ძაბვა ტრანზისტორზე', 74, 14, { size: 14, bold: true, align: 'left', color: ink.text }); for (const q of [0, 20, 40, 60]) { p.line(74, U(q), 604, U(q), { color: ink.line, w: 1.4 }); p.text(q ? `${q} V` : '0', 66, U(q), { size: 13, align: 'right' }); }
    p.line(74, U(40), 604, U(40), { color: ink.plus, w: 1.8, dash: [6, 5] }); p.text('დასაშვები ზღვარი', 600, U(40) - 10, { size: 13, align: 'right', color: ink.plus }); p.curve(ts.map((t): P2 => [X(t), U(kick(t, on)[0])]), { color: on ? ink.green : ink.plus, w: 3.2 });
    p.text('დენი კოჭაში', 74, 182, { size: 14, bold: true, align: 'left', color: ink.text }); for (const q of [0, 15, 30]) { p.line(74, I(q), 604, I(q), { color: ink.line, w: 1.4 }); p.text(q ? `${q} mA` : '0', 66, I(q), { size: 13, align: 'right' }); } p.curve(ts.map((t): P2 => [X(t), I(kick(t, on)[1])]), { color: ink.minus, w: 3.2 });
    p.line(X(0), 24, X(0), 288, { color: ink.grey, w: 1.6, dash: [4, 4] }); [0, 0.5, 1, 1.5, 2, 2.5].forEach((t) => p.text(t === 2.5 ? '2,5 ms' : t === 0 ? 'გამორთვა' : dec(t, 1), t === 2.5 ? 584 : X(t), 304, { size: 13 }));
  }} />;

/* ---------- 26. ბაიტის გადაცემა წანაცვლების რეგისტრში ---------- */
/** რეგისტრის შიგთავსი QA-დან QH-მდე k ბიტის შესვლის შემდეგ; უმცროსი ბიტი პირველი იგზავნება. */
export const shifted = (byte: number, k: number, old = 0b11000011) => { let r = Array.from({ length: 8 }, (_, i) => (old >> (7 - i)) & 1); for (let i = 0; i < k; i++) r = [(byte >> i) & 1, ...r.slice(0, 7)]; return r; };
export const ShiftFig = () => <Figure h={330} label="როგორ შედის ბაიტი წანაცვლების რეგისტრში" still knobs={[{ key: 'x', label: 'გასაგზავნი რიცხვი', min: 0, max: 255, def: 37, step: 1 }, { key: 's', label: 'ნაბიჯი', min: 0, max: 9, def: 0, step: 1 }]}
  note={(v) => (v.s === 0 ? 'საწყისი მდგომარეობა: ორივე რეგისტრში წინა რიცხვი წერია და შუქდიოდები მას აჩვენებს. RCLK ფეხი 0-ზეა.' : v.s < 9 ? `${v.s}-ე იმპულსი SRCLK ფეხზე: ${v.s - 1}-ე ბიტი, ანუ ${(v.x >> (v.s - 1)) & 1}, QA-ს უჯრაში შევიდა, დანარჩენი ბიტები კი ერთი ადგილით მარჯვნივ გადაინაცვლა. შუქდიოდები ჯერ არ იცვლება.`.replace('1-ე იმპულსი', 'პირველი იმპულსი').replace('0-ე ბიტი', 'ნულოვანი ბიტი') : `RCLK ფეხი 1 გახდა: რვავე ბიტი ერთდროულად გადავიდა გამოსავლებზე. შუქდიოდები ახლა ${v.x}-ს აჩვენებს.`).replace(/: 1-ე ბიტი/, ': პირველი ბიტი')}
  draw={(p, _, v) => {
    const X = (i: number) => 190 + i * 54, k = Math.min(8, v.s), sh = shifted(v.x, k), st = v.s === 9 ? sh : shifted(0, 0), cell = (x: number, y: number, b: number, hot: boolean) => { p.rect(x - 24, y - 21, 48, 42, hot ? '#fff3c4' : b ? '#d9ebfa' : '#f4f6f5', hot ? ink.orange : ink.grey, 6, hot ? 3 : 1.6); mono(p, String(b), x, y + 1, { size: 21, bold: true, align: 'center' }); };
    p.text('გასაგზავნი ბაიტი', 14, 30, { size: 14, align: 'left', bold: true, color: ink.text }); for (let i = 0; i < 8; i++) { const bit = 7 - i, sent = bit < k, now = bit === k - 1 && v.s < 9; p.rect(X(i) - 24, 9, 48, 40, now ? '#fff3c4' : sent ? '#eceeed' : '#fff', now ? ink.orange : ink.grey, 6, now ? 3 : 1.6); mono(p, String((v.x >> bit) & 1), X(i), 30, { size: 20, bold: true, align: 'center', color: sent && !now ? ink.grey : ink.text }); p.text(String(bit), X(i), 62, { size: 12 }); }
    p.text('წანაცვლების', 14, 114, { size: 14, align: 'left', bold: true, color: ink.text }); p.text('რეგისტრი', 14, 133, { size: 14, align: 'left', bold: true, color: ink.text }); sh.forEach((b, i) => cell(X(i), 124, b, i === 0 && k > 0 && v.s < 9));
    if (k && v.s < 9) { const q = X(8 - k); p.line(q, 70, q, 84, { color: ink.orange, w: 2.5 }); p.line(q, 84, 150, 84, { color: ink.orange, w: 2.5 }); p.line(150, 84, 150, 124, { color: ink.orange, w: 2.5 }); p.arrow(150, 124, 165, 124, { color: ink.orange, w: 2.5 }); }
    if (v.s === 9) for (let i = 0; i < 8; i++) p.arrow(X(i), 148, X(i), 178, { color: ink.green, w: 3 });
    p.text('შემნახველი', 14, 192, { size: 14, align: 'left', bold: true, color: ink.text }); p.text('რეგისტრი', 14, 211, { size: 14, align: 'left', bold: true, color: ink.text }); st.forEach((b, i) => cell(X(i), 202, b, false));
    st.forEach((b, i) => { if (b) p.glow(X(i), 252, 30, '#ff3b2a', 0.8); p.ball(X(i), 252, 13, b ? '#e23b2a' : '#d5dcd9'); p.text(`Q${'ABCDEFGH'[i]}`, X(i), 281, { size: 13.5, bold: true }); });
    p.text('შუქდიოდები', 14, 252, { size: 14, align: 'left', bold: true, color: ink.text }); p.text(`SRCLK იმპულსები: ${k}`, 250, 312, { size: 14.5, bold: true, color: ink.orange }); p.text(`RCLK: ${v.s === 9 ? 1 : 0}`, 470, 312, { size: 14.5, bold: true, color: ink.green });
  }} />;

/* ---------- 27. შემოწმება და წყვეტა ---------- */
/** loop ღილაკს ყოველი საქმის შემდეგ ერთხელ ამოწმებს. პასუხი: როდის შეამჩნია დაჭერა, თუ შეამჩნია. */
export const noticed = (press: number, held: number, job: number) => { const t = Math.ceil(press / job - 1e-9) * job; return t <= press + held + 1e-9 ? t : undefined; };
export const IsrFig = () => <Figure h={318} label="როდის ამჩნევს პროგრამა ღილაკის დაჭერას" still knobs={[{ key: 't', label: 'დაჭერის მომენტი', min: 0.1, max: 4.5, def: 1.4, step: 0.05, show: (x) => `${dec(x, 2)} წმ` }, { key: 'h', label: 'რამდენ ხანს აჭერენ', min: 0.1, max: 1, def: 0.2, step: 0.1, show: (x) => `${dec(x, 1)} წმ` }, { key: 'j', label: 'ერთი საქმე', min: 0.2, max: 2, def: 1, step: 0.2, show: (x) => `${dec(x, 1)} წმ` }]}
  note={(v) => { const q = noticed(v.t, v.h, v.j); return `${q === undefined ? 'შემოწმებით: ღილაკი ორ შემოწმებას შორის დაიჭირეს და აუშვეს, ამიტომ პროგრამამ დაჭერა ვერ შეამჩნია.' : `შემოწმებით: დაჭერა ${dec(Math.max(0, q - v.t), 2)} წამის დაგვიანებით შეამჩნია.`} წყვეტით: პასუხი მაშინვე მოდის და მთავარი პროგრამა იმავე ადგილიდან გრძელდება.`; }}
  draw={(p, _, v) => {
    const X = (t: number) => 30 + (t / 5.5) * 580, q = noticed(v.t, v.h, v.j), job = (y: number, a: number, b: number, n: number) => { p.rect(X(a) + 1, y, X(b) - X(a) - 2, 34, n % 2 ? '#dbe8f5' : '#e8eff7', ink.minus, 4, 1.2); };
    p.text('ღილაკი', 30, 14, { size: 14, bold: true, align: 'left', color: ink.text }); p.curve([[X(0), 28], [X(v.t), 28], [X(v.t), 56], [X(v.t + v.h), 56], [X(v.t + v.h), 28], [X(5.5), 28]], { color: ink.text, w: 3 }); p.text('დაჭერილია', X(v.t + v.h / 2), 70, { size: 12.5 });
    p.text('1. პროგრამა ღილაკს საქმეებს შორის ამოწმებს', 30, 96, { size: 14, bold: true, align: 'left', color: ink.text }); for (let k = 0; k * v.j < 5.5 - 1e-9; k++) { job(112, k * v.j, Math.min(5.5, (k + 1) * v.j), k); const hit = q !== undefined && Math.abs(q - k * v.j) < 1e-6; p.line(X(k * v.j), 106, X(k * v.j), 152, { color: hit ? ink.green : ink.grey, w: hit ? 5 : 2.5 }); }
    p.text(q === undefined ? 'დაჭერა დაიკარგა' : 'შეამჩნია', q === undefined ? X(v.t) : X(q), 168, { size: 14, bold: true, color: q === undefined ? ink.plus : ink.green });
    p.text('2. დაჭერას წყვეტა ამჩნევს', 30, 200, { size: 14, bold: true, align: 'left', color: ink.text }); let t = 0, n = 0; while (t < 5.5 - 1e-9) { const e = Math.min(5.5, t + v.j); job(216, t, e, n++); t = e; } p.rect(X(v.t) - 4, 208, 8, 50, ink.orange, undefined, 2); p.text('წყვეტის ფუნქცია', X(v.t), 270, { size: 14, bold: true, color: ink.orange });
    p.line(X(0), 288, X(5.5), 288, { color: ink.grey, w: 1.8 }); for (let s = 0; s <= 5; s++) { p.line(X(s), 288, X(s), 294, { color: ink.grey, w: 1.8 }); p.text(s === 5 ? '5 წმ' : String(s), X(s), 307, { size: 13 }); }
  }} />;

/* ---------- 28. ტაიმერის წყვეტის სიხშირე ---------- */
const DIVS = [1, 8, 64, 256, 1024];
export const ctc = (div: number, top: number) => 16e6 / div / (top + 1);
const trim = (x: number, n = 2) => dec(x, n).replace(/,?0+$/, ''), period = (s: number) => (s >= 1 ? `${trim(s)} წმ` : s >= 1e-3 ? `${trim(s * 1e3)} ms` : `${trim(s * 1e6, 4)} µs`), TOPS = [99, 999, 15624, 24999, 31249, 62499];
export const CtcFig = () => <Figure h={290} label="რამდენ ხანში ერთხელ ხდება ტაიმერის წყვეტა" still knobs={[{ key: 'd', label: 'გამყოფი', min: 0, max: 4, def: 3, options: DIVS.map(String) }, { key: 'o', label: 'OCR1A', min: 0, max: 5, def: 4, options: TOPS.map(String) }]}
  note={(v) => { const f = ctc(DIVS[v.d], TOPS[v.o]), step = DIVS[v.d] / 16e6; return `მთვლელი ყოველ ${period(step)}-ში ერთით იზრდება. ${TOPS[v.o]}-მდე მისულს ის ნულდება, ამიტომ სრული ციკლი ${TOPS[v.o] + 1} ბიჯია და ${period(1 / f)} გრძელდება. წყვეტა წამში ${f >= 100 ? Math.round(f).toLocaleString('ka-GE').replace(/[\s,.]/g, ' ') : trim(f)}-ჯერ ხდება.`; }}
  draw={(p, _, v) => {
    const top = TOPS[v.o], f = ctc(DIVS[v.d], top), T = 1 / f, X = (k: number) => 86 + k * 128, Y = (q: number) => 214 - (q / 65535) * 168; for (const q of [0, 65535]) { p.line(86, Y(q), 612, Y(q), { color: ink.line, w: 1.5 }); p.text(q ? '65 535' : '0', 78, Y(q), { size: 13, align: 'right' }); }
    p.text('ტაიმერის მთვლელი', 86, 16, { size: 14, bold: true, align: 'left', color: ink.text }); const s: P2[] = []; for (let k = 0; k < 4; k++) s.push([X(k), Y(0)], [X(k + 1), Y(top)], [X(k + 1), Y(0)]); p.curve(s, { color: ink.minus, w: 3 }); p.line(86, Y(top), 612, Y(top), { color: ink.orange, w: 2.4, dash: [7, 5] }); p.text(`OCR1A = ${top}`, 606, Y(top) - 12, { size: 14, bold: true, align: 'right', color: ink.orange });
    for (let k = 1; k <= 4; k++) { p.arrow(X(k), 250, X(k), 220, { color: ink.plus, w: 3.5 }); p.text(period(k * T), X(k) - (k === 4 ? 10 : 0), 264, { size: 13 }); } p.text('წყვეტა', 86, 242, { size: 13.5, bold: true, align: 'left', color: ink.plus });
  }} />;

/* ---------- 29. UART კადრი და სიჩქარეების განსხვავება ---------- */
/** ბაიტი სადენზე: საწყისი 0, რვა ბიტი უმცროსიდან უფროსამდე და ბოლო 1. */
export const frame = (code: number) => [0, ...Array.from({ length: 8 }, (_, i) => (code >> i) & 1), 1];
/** მიმღები ყოველი ბიტის შუა მომენტს ამოწმებს; err: რამდენი პროცენტით გრძელია მისი ბიტი გამგზავნისაზე. */
export const received = (code: number, err: number) => { const f = frame(code), seen = Array.from({ length: 9 }, (_, i) => f[Math.floor((i + 1.5) * (1 + err / 100))] ?? 1); return { code: seen.slice(0, 8).reduce((s, x, i) => s | (x << i), 0), ok: seen[8] === 1 }; };
const sign = (c: number) => (c > 32 && c < 127 ? `„${String.fromCharCode(c)}“` : 'უცნობი სიმბოლო');
export const UartFig = () => <Figure h={290} label="როგორ გადაიცემა ერთი ბაიტი ერთი სადენით" still knobs={[{ key: 'c', label: 'სიმბოლო', min: 0, max: 4, def: 0, options: ['A', 'K', 'U', '5', '?'] }, { key: 'e', label: 'მიმღების ბიტის ხანგრძლივობა', min: -12, max: 12, def: 0, step: 1, show: (x) => `${x > 0 ? '+' : ''}${x}%` }]}
  note={(v) => { const c = 'AKU5?'.charCodeAt(v.c), r = received(c, v.e); return `გამგზავნი: ${sign(c)}, კოდი ${c} = ${c.toString(2).padStart(8, '0')}. ${r.ok && r.code === c ? `მიმღებმა იგივე სიმბოლო მიიღო.${v.e ? ' სიჩქარეები ოდნავ განსხვავდება, მაგრამ შემოწმების მომენტები ჯერ კიდევ საჭირო ბიტებში ხვდება.' : ''}` : `შემოწმების მომენტები მეზობელ ბიტებში გადავიდა. ${r.ok ? `მიმღებმა ${sign(r.code)}, ანუ კოდი ${r.code} მიიღო.` : 'ბოლო ბიტი 1 არ აღმოჩნდა, ამიტომ მიმღები ბაიტს მცდარად მიიჩნევს.'}`}`; }}
  draw={(p, _, v) => {
    const c = 'AKU5?'.charCodeAt(v.c), f = frame(c), W = 48, X = (i: number) => 76 + i * W, y1 = 62, y0 = 128, hue = (i: number) => (i === 0 ? ink.plus : i === 9 ? ink.green : ink.minus);
    p.text('1', 24, y1, { size: 15, bold: true }); p.text('0', 24, y0, { size: 15, bold: true });
    f.forEach((b, i) => { p.rect(X(i), 42, W, 104, i % 2 ? '#f6f8f7' : '#edf1ef', ink.line, undefined, 1); p.text(i === 0 ? 'საწყისი' : i === 9 ? 'ბოლო' : String(i - 1), X(i) + W / 2, 25, { size: i % 9 ? 15 : 12, bold: true, color: hue(i) }); mono(p, String(b), X(i) + W / 2, 164, { size: 18, bold: true, align: 'center', color: hue(i) }); });
    const s: P2[] = [[36, y1], [X(0), y1]]; f.forEach((b, i) => { const y = b ? y1 : y0; s.push([X(i), y], [X(i + 1), y]); }); s.push([X(10), y1], [618, y1]); p.curve(s, { color: ink.text, w: 3.4 });
    p.text('მიმღები', 14, 194, { size: 13.5, bold: true, align: 'left', color: ink.orange }); p.text('ამოწმებს:', 14, 212, { size: 13.5, bold: true, align: 'left', color: ink.orange });
    for (let i = 0; i < 9; i++) { const at = (i + 1.5) * (1 + v.e / 100), x = X(0) + at * W, k = Math.floor(at), good = k === i + 1; if (x > 626) continue; p.arrow(x, 226, x, 180, { color: good ? ink.orange : ink.plus, w: 3 }); mono(p, String(f[k] ?? 1), x, 242, { size: 17, bold: true, align: 'center', color: good ? ink.orange : ink.plus }); }
    p.arrow(76, 272, X(10), 272, { color: ink.grey, w: 1.8 }); p.text('დრო', X(10) + 24, 272, { size: 13 });
  }} />;

/* ---------- 30. I²C გადაცემა ---------- */
/** SDA ხაზის ბიტები მისამართის ბაიტიდან: ბიტი და ვინ მართავს ხაზს. */
export const i2cBits = (to: number, data: number, own = 8): { bit: number; by: 'm' | 's'; name: string }[] => {
  const q = (x: number, n: number, name: string) => Array.from({ length: n }, (_, i) => ({ bit: (x >> (n - 1 - i)) & 1, by: 'm' as const, name })), met = to === own;
  return [...q(to, 7, 'მისამართი'), { bit: 0, by: 'm', name: 'W' }, { bit: met ? 0 : 1, by: met ? 's' : 'm', name: 'ACK' }, ...(met ? [...q(data, 8, 'მონაცემი'), { bit: 0, by: 's' as const, name: 'ACK' }] : [])];
};
export const I2cFig = () => <Figure h={300} label="როგორ აგზავნის ოსტატი ერთ ბაიტს შეგირდთან" still knobs={[{ key: 'a', label: 'ვის მიმართავს ოსტატი', min: 1, max: 15, def: 8, step: 1 }, { key: 'd', label: 'გასაგზავნი ბაიტი', min: 0, max: 255, def: 77, step: 1 }]}
  note={(v) => (v.a === 8 ? `შეგირდმა საკუთარი მისამართი (8) იცნო და მეცხრე იმპულსის დროს ხაზი 0-ზე დაწია. შემდეგ მან ბაიტი ${v.d} მიიღო და ისევ უპასუხა.` : `მაგისტრალზე ${v.a} მისამართის მქონე მოწყობილობა არ არის. მეცხრე იმპულსის დროს ხაზი არავინ დაწია, ამიტომ ოსტატი გადაცემას ამთავრებს.`)}
  draw={(p, _, v) => {
    const b = i2cBits(v.a, v.d), W = 27.5, x0 = 76, X = (i: number) => x0 + i * W, hi = [64, 168], lo = [112, 216]; p.text('SDA', 12, 88, { size: 15, bold: true, align: 'left', color: ink.text }); p.text('SCL', 12, 192, { size: 15, bold: true, align: 'left', color: ink.text });
    b.forEach((q, i) => { const fill = q.by === 's' ? '#fdeccf' : q.name === 'მისამართი' ? '#e3edf8' : q.name === 'მონაცემი' ? '#e3f3ea' : '#f1f3f2'; p.rect(X(i), 46, W, 188, fill, '#ffffff', undefined, 1); mono(p, String(q.bit), X(i) + W / 2, 33, { size: 15, bold: true, align: 'center', color: q.by === 's' ? ink.orange : ink.text }); if (q.name === 'W' || q.name === 'ACK') p.text(q.name, X(i) + W / 2, 250, { size: 11.5, bold: true, color: q.by === 's' ? ink.orange : ink.text }); });
    p.text('მისამართი', X(3.5), 250, { size: 13.5, bold: true, color: ink.minus }); if (v.a === 8) p.text('მონაცემი', X(13), 250, { size: 13.5, bold: true, color: ink.green });
    const end = X(b.length), sda: P2[] = [[44, hi[0]], [58, hi[0]], [58, lo[0]]], scl: P2[] = [[44, hi[1]], [x0 - 8, hi[1]], [x0 - 8, lo[1]]];
    b.forEach((q, i) => { const y = q.bit ? hi[0] : lo[0]; sda.push([X(i), sda[sda.length - 1][1]], [X(i), y]); scl.push([X(i) + 9, lo[1]], [X(i) + 9, hi[1]], [X(i) + 20, hi[1]], [X(i) + 20, lo[1]]); });
    sda.push([end, sda[sda.length - 1][1]], [end, lo[0]], [end + 18, lo[0]], [end + 18, hi[0]], [end + 34, hi[0]]); scl.push([end + 9, lo[1]], [end + 9, hi[1]], [end + 34, hi[1]]); p.curve(sda, { color: ink.minus, w: 3 }); p.curve(scl, { color: ink.text, w: 2.6 });
    b.forEach((q, i) => { if (q.by === 's') p.line(X(i), lo[0], X(i + 1), lo[0], { color: ink.orange, w: 5 }); });
    p.text('დაწყება', 48, 276, { size: 13, bold: true, color: ink.plus }); p.line(58, 120, 58, 264, { color: ink.plus, w: 1.6, dash: [4, 4] }); p.text('დასასრული', end + 12, 276, { size: 13, bold: true, color: ink.plus }); p.line(end + 18, 120, end + 18, 264, { color: ink.plus, w: 1.6, dash: [4, 4] });
  }} />;

/* ---------- 31. რა რჩება მეხსიერებაში კვების გამორთვის შემდეგ ---------- */
const KEEP = [
  { ram: '0', ee: '255', on: true, t: 'პროგრამა ახლახან დაიწყო. ცვლადში 0 წერია, ახალი EEPROM-ის ბაიტში კი 255.' },
  { ram: '7', ee: '255', on: true, t: 'x = 7; რიცხვი SRAM მეხსიერებაში, ცვლადში ჩაიწერა.' },
  { ram: '7', ee: '7', on: true, t: 'EEPROM.write(0, x); ახლა იგივე რიცხვი EEPROM-შიც წერია.' },
  { ram: '', ee: '7', on: false, t: 'კვება გამოირთო. SRAM-ის შიგთავსი დაიკარგა, EEPROM-ისა კი დარჩა.' },
  { ram: '0', ee: '7', on: true, t: 'კვება ჩაირთო და პროგრამა თავიდან დაიწყო. ცვლადში ისევ საწყისი 0 წერია.' },
  { ram: '7', ee: '7', on: true, t: 'x = EEPROM.read(0); რიცხვი ცვლადში დაბრუნდა.' },
];
export const KeepFig = () => <Figure h={228} label="რა რჩება მეხსიერებაში კვების გამორთვის შემდეგ" still knobs={[{ key: 's', label: 'ნაბიჯი', min: 1, max: 6, def: 1, step: 1 }]} note={(v) => KEEP[v.s - 1].t}
  draw={(p, _, v) => {
    const q = KEEP[v.s - 1], box = (x: number, name: string, sub: string, val: string, live: boolean, hue: string) => { p.rect(x, 52, 180, 160, live ? '#fff' : '#eceeed', live ? hue : ink.grey, 12, 2.6); p.text(name, x + 90, 76, { size: 17, bold: true, color: live ? hue : ink.grey }); p.text(sub, x + 90, 98, { size: 12.5 }); p.rect(x + 50, 118, 80, 58, live ? '#f4f8f6' : '#e2e5e4', live ? hue : ink.grey, 8, 2); mono(p, val || '–', x + 90, 148, { size: 28, bold: true, align: 'center', color: val ? ink.text : ink.grey }); };
    p.ball(226, 22, 8, q.on ? '#2fae5c' : '#c9cfcc'); p.text(q.on ? 'კვება ჩართულია' : 'კვება გამორთულია', 244, 22, { size: 14.5, bold: true, align: 'left', color: q.on ? ink.green : ink.grey });
    box(70, 'SRAM', 'ცვლადი x', q.ram, q.on, ink.minus); box(390, 'EEPROM', 'ბაიტი მისამართით 0', q.ee, true, ink.orange);
    if (v.s === 3) { p.arrow(258, 146, 382, 146, { color: ink.orange, w: 4 }); p.text('write', 320, 128, { size: 14, bold: true, color: ink.orange }); } if (v.s === 6) { p.arrow(382, 146, 258, 146, { color: ink.minus, w: 4 }); p.text('read', 320, 128, { size: 14, bold: true, color: ink.minus }); }
  }} />;
