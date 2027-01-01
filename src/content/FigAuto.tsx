import { Figure, ink } from '../ui/Figure';
import { mono } from './FigMcu';

const dec = (x: number, d: number) => x.toFixed(d).replace('.', ',');

/* ---------- 1. SPI: ორი ბაიტი ერთმანეთს ცვლის ---------- */
const OURS = 0b10110010, THEIRS = 0b01001101;
/** რა წერია ოსტატისა და შეგირდის რეგისტრებში n ტაქტის შემდეგ (უფროსი ბიტი მიდის პირველი). */
export const swapped = (n: number): [number, number] => [((OURS << n) | (THEIRS >> (8 - n))) & 255, ((THEIRS << n) | (OURS >> (8 - n))) & 255];
export const SpiFig = () => <Figure h={300} label="SPI კავშირით ბაიტები ერთმანეთს ცვლის" still knobs={[{ key: 'n', label: 'რამდენი ტაქტი გავიდა', min: 0, max: 8, def: 0, step: 1 }]}
  note={(v) => (v.n === 0 ? 'ორივე მოწყობილობას თავისი ბაიტი აქვს. გადაცემა ჯერ არ დაწყებულა.' : v.n === 8 ? 'რვა ტაქტის შემდეგ ბაიტები გაცვლილია: ოსტატს შეგირდის ბაიტი აქვს, შეგირდს კი ოსტატის.' : `${v.n} ტაქტის შემდეგ ${v.n} ბიტი გაიცვალა. ყოველ ტაქტზე ერთი ბიტი MOSI სადენით მიდის და ერთი MISO სადენით მოდის.`)}
  draw={(p, _, v) => {
    const [a, b] = swapped(v.n), W = 31, row = (x0: number, y: number, q: number, mine: string, other: string, keep: number) => { for (let i = 0; i < 8; i++) { const own = i < keep, tone = own ? mine : other; p.rect(x0 + i * W, y, W - 3, 38, own ? '#e6edf6' : '#fbf0dc', tone, 4, 2); mono(p, String((q >> (7 - i)) & 1), x0 + i * W + W / 2 - 1, y + 20, { size: 18, bold: true, align: 'center' }); } };
    p.rect(14, 46, 272, 112, '#fbfcfb', ink.grey, 10); p.rect(354, 46, 272, 112, '#fbfcfb', ink.grey, 10); p.text('ოსტატი (Nano)', 150, 26, { size: 15.5, bold: true, color: ink.text }); p.text('შეგირდი', 490, 26, { size: 15.5, bold: true, color: ink.text });
    row(26, 84, a, ink.minus, ink.orange, 8 - v.n); const flip = (x0: number, y: number, q: number, keep: number) => { for (let i = 0; i < 8; i++) { const own = i < keep; p.rect(x0 + i * W, y, W - 3, 38, own ? '#fbf0dc' : '#e6edf6', own ? ink.orange : ink.minus, 4, 2); mono(p, String((q >> (7 - i)) & 1), x0 + i * W + W / 2 - 1, y + 20, { size: 18, bold: true, align: 'center' }); } }; flip(366, 84, b, 8 - v.n);
    p.curve([[40, 84], [40, 66], [320, 66], [320, 176], [600, 176], [600, 124]], { color: ink.minus, w: 3 }); p.arrow(600, 150, 600, 124, { color: ink.minus, w: 3 }); p.text('MOSI', 470, 196, { size: 15, bold: true, color: ink.minus });
    p.curve([[380, 84], [380, 66], [338, 66], [338, 212], [260, 212], [260, 124]], { color: ink.orange, w: 3 }); p.arrow(260, 150, 260, 124, { color: ink.orange, w: 3 }); p.text('MISO', 300, 230, { size: 15, bold: true, color: ink.orange });
    const y0 = 282, y1 = 258, X = (k: number) => 120 + k * 58, pts: [number, number][] = [[70, y0]]; for (let k = 0; k < 8; k++) pts.push([X(k), y0], [X(k), y1], [X(k) + 29, y1], [X(k) + 29, y0]); pts.push([612, y0]); p.curve(pts, { color: ink.line, w: 2.5 }); const seen = pts.slice(0, 1 + 4 * v.n); if (v.n) p.curve(seen, { color: ink.green, w: 3.5 }); p.text('SCK', 40, 270, { size: 15, bold: true, color: ink.green });
  }} />;

/* ---------- 2. რამდენ ხანს გაძლებს ბატარეა ---------- */
/** საშუალო დენი, mA: on მილიწამი მუშაობს on დენით, დანარჩენ დროს სძინავს. */
export const meanCurrent = (on: number, every: number, work: number, rest: number) => (work * on + rest * Math.max(0, every - on)) / Math.max(on, every);
const RUN = [19, 10], REST = [9, 0.006];
export const LifeFig = () => <Figure h={286} label="საშუალო დენი და ბატარეის სიცოცხლე" still knobs={[{ key: 'e', label: 'გაღვიძება', min: 0, max: 5, def: 2, options: ['არ სძინავს', '1 წმ', '8 წმ', '1 წთ', '10 წთ', '1 სთ'] }, { key: 'b', label: 'რა იკვებება', min: 0, max: 1, def: 0, options: ['Nano დაფა', 'მხოლოდ მიკროკონტროლერი'] }, { key: 'c', label: 'ბატარეა', min: 0, max: 1, def: 1, options: ['9 V, 500 mAh', 'AA, 2500 mAh'] }]}
  note={(v) => { const every = [50, 1000, 8000, 6e4, 6e5, 3.6e6][v.e], i = meanCurrent(50, every, RUN[v.b], REST[v.b]), h = [500, 2500][v.c] / i; return `საშუალო დენი ${i < 1 ? `${dec(i * 1000, i < 0.1 ? 1 : 0)} μA` : `${dec(i, 1)} mA`}. ბატარეა ${h < 72 ? `${Math.round(h)} საათს` : h < 24 * 60 ? `${Math.round(h / 24)} დღეს` : h < 87600 ? `დაახლოებით ${dec(h / 8760, 1)} წელს` : 'ათ წელზე მეტს'} გაძლებს.${h > 43800 ? ' სინამდვილეში უფრო ადრე დაიცლება, რადგან ელემენტი დატვირთვის გარეშეც თანდათან კარგავს მუხტს.' : ''}`; }}
  draw={(p, _, v) => {
    const every = [50, 1000, 8000, 6e4, 6e5, 3.6e6][v.e], work = RUN[v.b], rest = REST[v.b], i = meanCurrent(50, every, work, rest), x0 = 74, y0 = 214, H = 168, Y = (q: number) => y0 - (q / 22) * H, pts: [number, number][] = [[x0, Y(rest)]], n = v.e === 0 ? 1 : 3, w = v.e === 0 ? 540 : [0, 26, 10, 6, 4, 3][v.e];
    for (const q of [0, 5, 10, 15, 20]) { p.line(x0, Y(q), 620, Y(q), { color: ink.line, w: 1 }); p.text(String(q), 56, Y(q), { size: 13.5, align: 'right' }); } p.text('mA', 38, 24, { size: 14 });
    for (let k = 0; k < n; k++) { const x = x0 + (v.e === 0 ? 0 : 30 + k * 180); pts.push([x, Y(rest)], [x, Y(work)], [x + w, Y(work)], [x + w, Y(rest)]); } pts.push([620, Y(v.e === 0 ? work : rest)]); if (v.e === 0) { pts.length = 0; pts.push([x0, Y(work)], [620, Y(work)]); }
    p.curve(pts, { color: ink.minus, w: 3.5 }); p.line(x0, Y(i), 620, Y(i), { color: ink.orange, w: 3, dash: [8, 6] }); p.text('საშუალო', 612, Y(i) - 13, { size: 14.5, bold: true, align: 'right', color: ink.orange });
    if (v.e) { p.arrow(x0 + 30 + 90, 232, x0 + 30, 232, { color: ink.grey, w: 2 }); p.arrow(x0 + 30 + 90, 232, x0 + 210, 232, { color: ink.grey, w: 2 }); p.text(['', '1 წამი', '8 წამი', '1 წუთი', '10 წუთი', '1 საათი'][v.e], x0 + 120, 250, { size: 14.5 }); } p.text('ყოველ გაღვიძებაზე 50 მილიწამი მუშაობს', 320, 274, { size: 14.5 });
  }} />;

/* ---------- 3. რეგულატორზე გამოყოფილი სითბო ---------- */
export const HeatFig = () => <Figure h={248} label="სად იხარჯება ბატარეის ენერგია" still knobs={[{ key: 'u', label: 'VIN ფეხის ძაბვა', min: 7, max: 12, def: 9, step: 0.5, show: (x) => `${dec(x, 1)} V` }, { key: 'i', label: 'დაფის დენი', min: 20, max: 300, def: 100, step: 10, show: (x) => `${x} mA` }]}
  note={(v) => { const q = ((v.u - 5) * v.i) / 1000; return `რეგულატორზე ${dec(q, 2)} W გამოიყოფა, ხოლო დაფას ${dec(v.i * 0.005, 2)} W მიეწოდება. ენერგიის ${Math.round((500 / v.u))} პროცენტი სასარგებლოდ იხარჯება.${q > 0.8 ? ' პატარა რეგულატორი ასეთ სიმძლავრეზე ძალიან ცხელდება და თავს იცავს: ძაბვას თიშავს.' : ''}`; }}
  draw={(p, _, v) => {
    const q = ((v.u - 5) * v.i) / 1000, k = 190 / 12, hot = Math.min(1, q / 0.9), x = 214; p.rect(40, 40, 110, 130, '#f4f6f5', ink.grey, 10); p.text('ბატარეა', 95, 92, { size: 15.5, bold: true, color: ink.text }); p.text(`${dec(v.u, 1)} V`, 95, 118, { size: 17, bold: true, color: ink.plus });
    p.arrow(152, 105, 210, 105, { color: ink.plus, w: 4 }); p.rect(x, 56, 126, 98, `rgba(214,76,40,${0.1 + 0.6 * hot})`, hot > 0.88 ? ink.plus : ink.orange, 10, 3); p.text('რეგულატორი', x + 63, 86, { size: 15.5, bold: true, color: ink.text }); p.text(`−${dec(v.u - 5, 1)} V`, x + 63, 108, { size: 16 }); p.text(`${dec(q, 2)} W`, x + 63, 132, { size: 17, bold: true, color: ink.text });
    p.arrow(342, 105, 400, 105, { color: ink.green, w: 4 }); p.text('5 V', 371, 88, { size: 15, bold: true, color: ink.green }); p.rect(404, 40, 190, 130, '#e3f1ea', ink.green, 10); p.text('დაფა', 499, 86, { size: 15.5, bold: true, color: ink.text }); p.text(`5 V · ${v.i} mA`, 499, 108, { size: 15 }); p.text(`${dec(v.i * 0.005, 2)} W`, 499, 132, { size: 17, bold: true, color: ink.text });
    const w = 554, good = (5 / v.u) * w; p.rect(40, 192, good, 22, '#bfe0cf', ink.green, 4); p.rect(40 + good, 192, w - good, 22, '#f3c3b2', ink.plus, 4); p.text('სასარგებლო', 40 + good / 2, 204, { size: 14, color: ink.text }); p.text('სითბო', 40 + good + (w - good) / 2, 204, { size: 14, color: ink.text }); void k; p.text('ბატარეიდან აღებული ენერგია', 317, 232, { size: 14.5 });
  }} />;

/* ---------- 4. რეგულატორის პასუხი ---------- */
export const DT = 0.1;
/** ორი RC საფეხური (1 წმ და 1 წმ), რომელსაც 0–255 მართავს. 8 წამიდან გარე დატვირთვა push ვოლტს აკლებს. */
export function respond(kp: number, ki: number, kd: number, target = 2, push = 0, span = 14) {
  let a = 0, b = 0, sum = 0, was = 0; const y: number[] = []; for (let n = 0; n * DT <= span + 1e-9; n++) { y.push(b); const e = target - b; sum = Math.min(255, Math.max(0, sum + ki * e * DT)); const u = Math.min(255, Math.max(0, kp * e + sum - (kd * (b - was)) / DT)); was = b; const v = (u / 255) * 5 - (n * DT >= 8 ? push : 0); for (let k = 0; k < 20; k++) { a += ((v - a) * DT) / 20; b += ((a - b) * DT) / 20; } } return y;
}
export const PidFig = () => <Figure h={302} label="როგორ აღწევს სისტემა მიზანს" still knobs={[{ key: 'p', label: 'KP', min: 0, max: 400, def: 100, step: 20 }, { key: 'i', label: 'KI', min: 0, max: 200, def: 0, step: 10 }, { key: 'd', label: 'KD', min: 0, max: 200, def: 0, step: 10 }]}
  note={(v) => { const y = respond(v.p, v.i, v.d, 2, 0.8), before = y[78], top = Math.max(...y.slice(0, 80)), miss = 2 - before, late = 2 - y[y.length - 1]; return `${Math.abs(miss) < 0.05 ? 'რვა წამში სიდიდე მიზანს მიაღწია.' : `რვა წამის შემდეგ მიზანს ${dec(Math.abs(miss), 2)} V ${miss > 0 ? 'აკლია' : 'სცდება'}.`} ${top > 2.06 ? `გზაში მიზანს ${dec(top - 2, 2)} V-ით გადააჭარბა.` : 'მიზნისთვის არ გადაუჭარბებია.'} მე-8 წამზე დატვირთვა ჩნდება${Math.abs(late) < 0.08 ? ' და რეგულატორი მას სრულად აბათილებს.' : `, რის შემდეგაც ${dec(late, 2)} V აკლია.`}`; }}
  draw={(p, _, v) => {
    const X = (t: number) => 54 + (t / 14) * 566, Y = (q: number) => 250 - (q / 3.4) * 226, y = respond(v.p, v.i, v.d, 2, 0.8); for (const q of [0, 1, 2, 3]) { p.line(54, Y(q), 620, Y(q), { color: ink.line, w: 1.2 }); p.text(String(q), 42, Y(q), { size: 14, align: 'right' }); } p.text('V', 24, 24, { size: 14.5 }); for (let t = 0; t <= 14; t += 2) p.text(String(t), X(t), 268, { size: 13.5 }); p.text('დრო, წამი', 560, 290, { size: 14.5 });
    p.rect(X(8), Y(3.4), X(14) - X(8), 226, 'rgba(36,99,181,.07)', undefined, 0); p.text('დატვირთვა ჩაირთო', X(11), Y(3.4) + 14, { size: 14, color: ink.minus }); p.line(54, Y(2), 620, Y(2), { color: ink.green, w: 2.5, dash: [8, 6] }); p.text('მიზანი', 66, Y(2) - 13, { size: 14.5, bold: true, align: 'left', color: ink.green }); p.curve(y.map((q, n) => [X(n * DT), Y(Math.min(3.4, q))] as [number, number]), { color: ink.orange, w: 3.8 });
  }} />;
