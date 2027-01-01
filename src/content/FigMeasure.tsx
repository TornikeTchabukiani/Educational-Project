import { Figure, ink, rnd } from '../ui/Figure';
import { mono } from './FigMcu';

const dec = (x: number, d: number) => x.toFixed(d).replace('.', ',');

/* ---------- 1. ნოტა, პერიოდი და ფეხის ძაბვა ---------- */
export const NOTES = ['დო', 'დო#', 'რე', 'რე#', 'მი', 'ფა', 'ფა#', 'სოლ', 'სოლ#', 'ლა', 'ლა#', 'სი', 'დო'];
/** ნოტის სიხშირე: ლა (მე-9 ადგილი) 440 Hz-ია. */
export const noteHz = (n: number) => 440 * 2 ** ((n - 9) / 12);
export const ToneFig = () => <Figure h={322} label="ნოტა და ფეხის ძაბვა" still knobs={[{ key: 'n', label: 'ნოტა', min: 0, max: 12, def: 9, step: 1, show: (x) => NOTES[x] }]}
  note={(v) => { const f = noteHz(v.n); return `სიხშირე ${dec(f, 1)} Hz, პერიოდი ${dec(1000 / f, 2)} ms. პროგრამა დონეს ყოველ ${Math.round(5e5 / f)} მიკროწამში ცვლის.${v.n === 12 ? ' ზედა დოს სიხშირე ქვედაზე ზუსტად ორჯერ მეტია.' : ''}`; }}
  draw={(p, _, v) => {
    const white = [0, 2, 4, 5, 7, 9, 11, 12], black: [number, number][] = [[1, 0], [3, 1], [6, 3], [8, 4], [10, 5]], W = 56, X = (k: number) => 96 + k * W;
    white.forEach((n, k) => { const on = n === v.n; p.rect(X(k), 12, W - 3, 124, on ? '#fff3c4' : '#fff', on ? ink.orange : ink.grey, 5, on ? 3.5 : 1.6); p.text(NOTES[n], X(k) + W / 2 - 1, 118, { size: 15, bold: on, color: on ? ink.text : ink.soft }); });
    black.forEach(([n, k]) => { const on = n === v.n; p.rect(X(k) + W - 18, 12, 33, 74, on ? ink.orange : '#2b3531', on ? ink.plus : '#2b3531', 4, 2); });
    const f = noteHz(v.n), T = 1000 / f, x0 = 64, x1 = 620, ms = (t: number) => x0 + (t / 8) * (x1 - x0), hi = 180, lo = 244, pts: [number, number][] = [];
    for (let k = 0; k * T < 8; k++) { const a = k * T, b = a + T / 2; pts.push([ms(a), lo], [ms(a), hi], [ms(Math.min(8, b)), hi]); if (b < 8) pts.push([ms(b), lo], [ms(Math.min(8, a + T)), lo]); }
    p.text('5 V', 34, hi, { size: 14.5 }); p.text('0 V', 34, lo, { size: 14.5 }); p.line(x0, lo + 14, x1, lo + 14, { color: ink.grey, w: 1.5 }); for (let t = 0; t <= 8; t += 2) { p.line(ms(t), lo + 10, ms(t), lo + 18, { color: ink.grey, w: 1.5 }); p.text(t === 8 ? '8 ms' : String(t), ms(t) - (t === 8 ? 12 : 0), lo + 32, { size: 13.5 }); }
    p.curve(pts, { color: ink.minus, w: 3 }); p.arrow(ms(T / 2), 162, ms(0), 162, { color: ink.orange, w: 2.5 }); p.arrow(ms(T / 2), 162, ms(T), 162, { color: ink.orange, w: 2.5 }); p.text(`T = ${dec(T, 2)} ms`, ms(T) + 12, 162, { size: 15, bold: true, align: 'left', color: ink.orange });
    p.text('რაც უფრო მოკლეა პერიოდი, მით უფრო მაღალია ბგერა', 320, 304, { size: 14.5 });
  }} />;

/* ---------- 2. რას აკეთებს pulseIn ---------- */
export const PERIOD = 2040;
/** pulseIn გამოძახების მომენტიდან: როდის იწყება და როდის მთავრდება გასაზომი იმპულსი (პერიოდის ნაწილებში). */
export const pulseSpan = (call: number, duty: number, high: boolean): [number, number] => { const start = high ? 0 : duty, len = high ? duty : 1 - duty; let k = Math.ceil(call - start - 1e-9); if (k < 0) k = 0; return [start + k, start + k + len]; };
export const PulseFig = () => <Figure h={246} label="როდის იწყებს pulseIn დროის ათვლას" still knobs={[{ key: 'd', label: 'შევსების კოეფიციენტი', min: 10, max: 90, def: 40, step: 5, show: (x) => `${x} %` }, { key: 'c', label: 'როდის გამოიძახეს', min: 0, max: 95, def: 20, step: 5, show: (x) => `${Math.round((x / 100) * PERIOD)} მკწმ` }, { key: 'l', label: 'რომელ დონეს ვზომავთ', min: 0, max: 1, def: 0, options: ['HIGH', 'LOW'] }]}
  note={(v) => { const [a, b] = pulseSpan(v.c / 100, v.d / 100, !v.l), wait = Math.round((a - v.c / 100) * PERIOD), t = Math.round((b - a) * PERIOD); return `${wait > 0 ? `ფუნქცია ჯერ ${wait} მიკროწამს ელოდება, სანამ ახალი იმპულსი დაიწყება. ` : 'იმპულსი სწორედ გამოძახებისას დაიწყო. '}შემდეგ იმპულსის ბოლომდე დროს ზომავს და ${t}-ს აბრუნებს.`; }}
  draw={(p, _, v) => {
    const d = v.d / 100, c = v.c / 100, [a, b] = pulseSpan(c, d, !v.l), X = (u: number) => 56 + u * 190, hi = 66, lo = 140, pts: [number, number][] = [];
    p.rect(X(c), 40, X(a) - X(c), 126, '#eceff0', undefined, 0); p.rect(X(a), 40, X(b) - X(a), 126, '#fff0c9', undefined, 0);
    for (let k = 0; k < 3; k++) { pts.push([X(k), lo], [X(k), hi], [X(k + d), hi], [X(k + d), lo], [X(Math.min(3, k + 1)), lo]); }
    p.text('5 V', 28, hi, { size: 14.5 }); p.text('0 V', 28, lo, { size: 14.5 }); p.curve(pts, { color: ink.minus, w: 3.5 }); p.line(X(c), 30, X(c), 172, { color: ink.plus, w: 3, dash: [6, 5] }); p.text('გამოძახება', Math.max(52, X(c)), 17, { size: 14.5, bold: true, color: ink.plus });
    p.arrow((X(a) + X(b)) / 2, 180, X(a), 180, { color: ink.orange, w: 3 }); p.arrow((X(a) + X(b)) / 2, 180, X(b), 180, { color: ink.orange, w: 3 }); p.text(`${Math.round((b - a) * PERIOD)} მიკროწამი`, (X(a) + X(b)) / 2, 202, { size: 16, bold: true, color: ink.orange });
    p.text('ნაცრისფერი: ფუნქცია ელოდება. ყვითელი: დროს ზომავს.', 320, 232, { size: 14.5 });
  }} />;

/* ---------- 3. ფილტრები ---------- */
const COUNT = 90;
/** ხელოვნური გაზომვები: მცირე ხმაური, ოთხი მოკლე ხელშეშლა და ნამდვილი ცვლილება შუაში. */
export const samples = Array.from({ length: COUNT }, (_, i) => (i < 50 ? 40 : 66) + (rnd(i * 3.1) - 0.5) * 9 + ([14, 31, 63, 79].includes(i) ? (i === 31 ? -30 : 26) : 0));
export const filtered = (x: number[], kind: number, n: number) => { let y = x[0]; return x.map((q, i) => { const w = Array.from({ length: n }, (_, k) => x[Math.max(0, i - k)]); if (kind === 1) return w.reduce((a, b) => a + b, 0) / n; if (kind === 2) return w.sort((a, b) => a - b)[(n - 1) / 2]; if (kind === 3) { y += (2 / (n + 1)) * (q - y); return y; } return q; }); };
export const NoiseFig = () => <Figure h={282} label="როგორ ასუფთავებს ფილტრი გაზომვებს" still knobs={[{ key: 'k', label: 'ფილტრი', min: 0, max: 3, def: 1, options: ['არ არის', 'საშუალო', 'მედიანა', 'გლუვი საშუალო'] }, { key: 'n', label: 'რამდენ გაზომვას ითვალისწინებს', min: 3, max: 15, def: 5, step: 2 }]}
  note={(v) => [`ყოველი გაზომვა ისე იბეჭდება, როგორც მივიღეთ. ოთხი ცალკეული წერტილი მოკლე ხელშეშლაა.`, `საშუალო ხმაურს ამცირებს, მაგრამ ხელშეშლა ${v.n} გაზომვაზე ნაწილდება და მრუდზე საფეხურად რჩება.`, `მედიანა ცალკეულ ხელშეშლას სრულად აცილებს. მცირე ხმაურს საშუალოზე ნაკლებად ასუფთავებს.`, `ახალი გაზომვის წილი K = ${dec(2 / (v.n + 1), 2)}. მეხსიერებაში მხოლოდ ერთი რიცხვია საჭირო.`][v.k] + (v.k ? ' რაც უფრო ძლიერია ფილტრი, მით უფრო აგვიანებს ის ნამდვილ ცვლილებას.' : '')}
  draw={(p, _, v) => {
    const X = (i: number) => 24 + (i / (COUNT - 1)) * 596, Y = (q: number) => 232 - (q / 100) * 214, y = filtered(samples, v.k, v.n);
    p.line(20, 236, 624, 236, { color: ink.grey, w: 1.6 }); p.text('დრო', 604, 254, { size: 14 }); p.curve([[X(0), Y(40)], [X(49.5), Y(40)], [X(49.5), Y(66)], [X(COUNT - 1), Y(66)]], { color: ink.green, w: 2, dash: [7, 6] });
    samples.forEach((q, i) => p.ball(X(i), Y(q), 3.6, v.k ? '#9db6d6' : ink.minus)); if (v.k) p.curve(y.map((q, i) => [X(i), Y(q)] as [number, number]), { color: ink.orange, w: 3.5 });
    p.ball(30, 268, 4.5, v.k ? '#9db6d6' : ink.minus); p.text('გაზომვა', 42, 268, { size: 14.5, align: 'left' }); p.line(150, 268, 186, 268, { color: ink.green, w: 2, dash: [7, 6] }); p.text('ნამდვილი სიდიდე', 194, 268, { size: 14.5, align: 'left' }); if (v.k) { p.line(372, 268, 408, 268, { color: ink.orange, w: 3.5 }); p.text('ფილტრის შემდეგ', 416, 268, { size: 14.5, align: 'left' }); }
  }} />;

/* ---------- 4. ფეხების სამი ჯგუფი ---------- */
/** არდუინოს ფეხი (0–13 და A0–A5) → ჯგუფი, ბიტი და PCINT ნომერი. */
export const groupOf = (n: number) => { const g = n < 8 ? 2 : n < 14 ? 0 : 1, bit = n < 8 ? n : n < 14 ? n - 8 : n - 14; return { g, bit, num: g * 8 + bit, name: n < 14 ? `D${n}` : `A${n - 14}` }; };
export const GroupFig = () => <Figure h={300} label="რომელი ფეხი რომელ წყვეტას იწვევს" still knobs={[{ key: 'n', label: 'ფეხი', min: 0, max: 19, def: 14, step: 1, show: (x) => groupOf(x).name }]}
  note={(v) => { const q = groupOf(v.n); return `${q.name} ფეხის ნომერია PCINT${q.num}. ის PCMSK${q.g} რეგისტრის ${q.bit} ბიტით ირთვება და PCINT${q.g}_vect ფუნქციას იძახებს.`; }}
  draw={(p, _, v) => {
    const q = groupOf(v.n), tone = [ink.green, ink.orange, ink.minus], pale = ['#e3f1ea', '#fbf0dc', '#e6edf6'], port = ['B', 'C', 'D'];
    [0, 1, 2].forEach((g) => {
      const y = 14 + g * 88, pins = Array.from({ length: 20 }, (_, n) => groupOf(n)).filter((r) => r.g === g), on = q.g === g;
      p.rect(10, y, 620, 76, on ? '#fff' : '#fafbfa', on ? tone[g] : ink.line, 9, on ? 3 : 1.4); p.text(`${port[g]} ჭიშკარი`, 24, y + 22, { size: 15, bold: true, align: 'left', color: tone[g] }); mono(p, `PCMSK${g}`, 24, y + 50, { size: 15, bold: on });
      pins.forEach((r, k) => { const sel = on && r.bit === q.bit; p.rect(128 + k * 42, y + 20, 38, 36, sel ? '#fff3c4' : pale[g], sel ? ink.plus : tone[g], 5, sel ? 4 : 1.4); mono(p, r.name, 147 + k * 42, y + 39, { size: 14, bold: sel, align: 'center' }); });
      p.arrow(472, y + 38, 496, y + 38, { color: on ? tone[g] : ink.line, w: 3 }); mono(p, `PCINT${g}_vect`, 503, y + 39, { size: 14.5, bold: on, color: on ? tone[g] : ink.soft });
    });
    p.text('ერთი ჯგუფის ყველა ფეხი ერთსა და იმავე ფუნქციას იძახებს', 320, 286, { size: 14.5 });
  }} />;
