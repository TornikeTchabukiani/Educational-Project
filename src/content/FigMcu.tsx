import { Figure, ink, Pen } from '../ui/Figure';

type P2 = [number, number];
const MONO = '"Cascadia Mono", Consolas, "DejaVu Sans Mono", "Noto Sans Georgian Variable", monospace';
/** კოდის ტექსტი თანაბარი სიგანის ასოებით. */
const mono = (p: Pen, t: string, x: number, y: number, { size = 16, color = ink.text, align = 'left' as CanvasTextAlign, bold = false } = {}) => { const c = p.c; c.globalAlpha = 1; c.fillStyle = color; c.font = `${bold ? 700 : 400} ${size}px ${MONO}`; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(t, x, y); };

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
