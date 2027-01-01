import { ink, type Pen, rnd } from '../ui/Figure';
import { fig } from './FigDirect';

type P2 = [number, number];
const TAU = 2 * Math.PI, sig = (v: number, n = 3) => String(Number(v.toPrecision(n))).replace('-', '−'), minus = (s: string | number) => String(s).replace('-', '−');
export const sup = (n: number) => String(n).replace('-', '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]);
export const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
export const line = (p: Pen, f: (x: number) => number, X: (x: number) => number, Y: (y: number) => number, x0: number, x1: number, y0: number, y1: number, color: string, w = 3) => { let run: P2[] = []; for (let i = 0; i <= 240; i++) { const x = x0 + ((x1 - x0) * i) / 240, y = f(x); if (y >= y0 && y <= y1) run.push([X(x), Y(y)]); else { p.curve(run, { color, w }); run = []; } } p.curve(run, { color, w }); };
/** საკოორდინატო ბადე; აბრუნებს გადამყვანებს. */
export const grid = (p: Pen, b: [number, number, number, number], r: [number, number, number, number], step: [number, number], names: [string, string] = ['x', 'y']) => {
  const [x0, y0, x1, y1] = b, [a, c, d, e] = r, X = (v: number) => x0 + ((v - a) / (d - a)) * (x1 - x0), Y = (v: number) => y1 - ((v - c) / (e - c)) * (y1 - y0);
  for (let v = Math.ceil(a / step[0]) * step[0]; v <= d + 1e-9; v += step[0]) { p.line(X(v), y0, X(v), y1, { color: ink.line, w: 1 }); if (Math.abs(v) > 1e-9) p.text(minus(Number(v.toFixed(2))), X(v), Y(Math.max(0, c)) + 13, { size: 12.5 }); }
  for (let v = Math.ceil(c / step[1]) * step[1]; v <= e + 1e-9; v += step[1]) { p.line(x0, Y(v), x1, Y(v), { color: ink.line, w: 1 }); if (Math.abs(v) > 1e-9) p.text(minus(Number(v.toFixed(2))), X(Math.max(0, a)) - 8, Y(v), { size: 12.5, align: 'right' }); }
  p.arrow(x0, Y(Math.max(0, c)), x1 + 12, Y(Math.max(0, c)), { color: ink.soft, w: 1.8 }); p.arrow(X(Math.max(0, a)), y1, X(Math.max(0, a)), y0 - 12, { color: ink.soft, w: 1.8 }); p.text(names[0], x1 + 14, Y(Math.max(0, c)) + 15, { size: 14 }); p.text(names[1], X(Math.max(0, a)) + 16, y0 - 8, { size: 14 }); return { X, Y };
};

/* ---------- რიცხვები და განტოლებები ---------- */
export const FractionAdd = fig({
  h: 300, still: true, label: 'ორი წილადის შეკრება საერთო მნიშვნელით',
  knobs: [{ key: 'a', label: 'პირველი წილადი', min: 0, max: 3, def: 0, options: ['1/2', '1/3', '3/4', '2/5'] }, { key: 'b', label: 'მეორე წილადი', min: 0, max: 3, def: 1, options: ['1/4', '1/3', '1/6', '3/10'] }, { key: 's', label: 'დაყოფა', min: 0, max: 1, def: 0, options: ['საწყისი', 'საერთო მნიშვნელი'] }],
  draw(p, _t, v) {
    const [a, b] = [[1, 2], [1, 3], [3, 4], [2, 5]][v.a], [c, d] = [[1, 4], [1, 3], [1, 6], [3, 10]][v.b], m = (b * d) / gcd(b, d), A = (a * m) / b, C = (c * m) / d;
    const bar = (y: number, n: number, k: number, col: string, from = 0) => { p.rect(150, y, 360, 44, '#fff', ink.soft, 3); for (let i = 0; i < k; i++) { const x = 150 + ((from + i) * 360) / n; if (x < 509) p.rect(x, y, 360 / n, 44, col, ink.soft, 0, 1); } for (let i = 1; i < n; i++) p.line(150 + (i * 360) / n, y, 150 + (i * 360) / n, y + 44, { color: ink.soft, w: 1 }); };
    const one = v.s ? [m, A] : [b, a], two = v.s ? [m, C] : [d, c]; bar(24, one[0], one[1], '#f0b46c'); bar(94, two[0], two[1], '#8fb8e6'); p.text(`${one[1]}/${one[0]}`, 90, 46, { bold: true, color: '#a35f17', size: 22 }); p.text(`${two[1]}/${two[0]}`, 90, 116, { bold: true, color: ink.minus, size: 22 });
    if (v.s) { bar(176, m, Math.min(A, m), '#f0b46c'); for (let i = 0; i < C && A + i < m; i++) p.rect(150 + ((A + i) * 360) / m, 176, 360 / m, 44, '#8fb8e6', ink.soft, 0, 1); const s = A + C, g = gcd(s, m); p.text('ჯამი', 90, 198, { bold: true, color: ink.text, size: 18 }); p.text(`${a}/${b} + ${c}/${d} = ${A}/${m} + ${C}/${m} = ${s}/${m}${g > 1 ? ` = ${s / g}/${m / g}` : ''}`, 320, 252, { bold: true, color: ink.text, size: 18 }); if (s > m) p.text(`ჯამი ერთზე მეტია და ზოლში სრულად ვერ ეტევა`, 320, 278, { size: 14 }); }
    else p.text('ნაწილების ზომა განსხვავებულია, ამიტომ მათ პირდაპირ ვერ შევკრებთ', 320, 205, { size: 16 });
  },
  note: 'წილადების შესაკრებად ორივე ზოლი ტოლ ნაწილებად უნდა დავყოთ. აირჩიე „საერთო მნიშვნელი“ და დააკვირდი: შეფერადებული ფართობი არ იცვლება, მხოლოდ დანაყოფების რაოდენობა იცვლება.',
});
export const Proportions = fig({
  h: 330, still: true, label: 'პირდაპირი და უკუპროპორციულობის გრაფიკი', knobs: [{ key: 'k', label: 'დამოკიდებულება', min: 0, max: 1, def: 0, options: ['პირდაპირი', 'უკუ'] }, { key: 'x', label: 'x', min: 1, max: 6, step: 0.5, def: 2 }],
  draw(p, _t, v) {
    const { X, Y } = grid(p, [60, 30, 390, 290], [0, 0, 8, 12], [1, 2]), f = (x: number) => (v.k ? 12 / x : 1.5 * x), x = v.x, y = f(x), x2 = Math.min(8, x * 2); line(p, f, X, Y, 0.05, 8, 0, 12, ink.green);
    if (!v.k) { p.shape([[X(0), Y(0)], [X(x), Y(0)], [X(x), Y(y)]], ink.orange, 0.14); } else p.shape([[X(0), Y(0)], [X(x), Y(0)], [X(x), Y(y)], [X(0), Y(y)]], ink.orange, 0.18);
    p.line(X(x), Y(0), X(x), Y(y), { color: ink.orange, dash: [5, 4] }); p.line(X(0), Y(y), X(x), Y(y), { color: ink.orange, dash: [5, 4] }); p.ball(X(x), Y(y), 7, ink.orange); if (x * 2 <= 8) p.ball(X(x2), Y(f(x2)), 7, ink.purple);
    p.rect(424, 40, 200, 250, '#fff', ink.line, 8); p.text(v.k ? 'y = 12/x' : 'y = 1.5x', 524, 70, { bold: true, color: ink.green, size: 20 }); p.text(`x = ${sig(x)}`, 474, 112, { size: 17, color: '#a35f17' }); p.text(`y = ${sig(y)}`, 574, 112, { size: 17, color: '#a35f17' }); if (x * 2 <= 8) { p.text(`x = ${sig(x2)}`, 474, 150, { size: 17, color: ink.purple }); p.text(`y = ${sig(f(x2))}`, 574, 150, { size: 17, color: ink.purple }); p.text('x გაორმაგდა,', 524, 188, { size: 15 }); p.text(v.k ? 'y განახევრდა' : 'y გაორმაგდა', 524, 210, { size: 15, bold: true, color: ink.text }); } p.text(v.k ? `x · y = ${sig(x * y)}` : `y / x = ${sig(y / x)}`, 524, 254, { bold: true, color: ink.text, size: 18 }); p.text('უცვლელია', 524, 275, { size: 14 });
  },
  note: (v) => v.k ? 'უკუპროპორციული დამოკიდებულების დროს ნამრავლი x · y უცვლელია, ამიტომ შეფერადებული მართკუთხედის ფართობი ყოველთვის ერთნაირია. გრაფიკს ჰიპერბოლა ეწოდება.' : 'პირდაპირპროპორციული დამოკიდებულების დროს ფარდობა y/x უცვლელია. გრაფიკი წრფეა, რომელიც კოორდინატთა სათავეში გადის.',
});
const sizes: [number, string][] = [[-15, 'პროტონი'], [-14, 'ატომის ბირთვი'], [-10, 'ატომი'], [-9, 'მცირე მოლეკულა'], [-7, 'ვირუსი'], [-6, 'ბაქტერია'], [-4, 'თმის სისქე'], [-3, 'ქვიშის მარცვალი'], [-2, 'თითის სიგანე'], [0, 'ბავშვის სიმაღლე'], [1, 'სახლი'], [3, 'სოფლის ქუჩა'], [4, 'ევერესტი'], [7, 'დედამიწის დიამეტრი'], [9, 'მზის დიამეტრი'], [11, 'მანძილი მზემდე'], [16, 'უახლოესი ვარსკვლავი'], [21, 'ჩვენი გალაქტიკა']];
export const TenScale = fig({
  h: 270, label: '10-ის ხარისხების სკალა პროტონიდან გალაქტიკამდე', knobs: [{ key: 'n', label: 'ხარისხის მაჩვენებელი', min: -15, max: 21, step: 1, def: -6, show: (v) => minus(v) }],
  draw(p, _t, v) {
    const c = p.ease('n', v.n, 5); for (let n = -18; n <= 24; n++) { const x = 320 + (n - c) * 92; if (x < -60 || x > 700) continue; const s = sizes.find((q) => q[0] === n), on = n === v.n, w = Math.max(0, 1 - Math.abs(n - c) / 4); p.line(x, 118, x, 142, { color: on ? ink.green : ink.soft, w: on ? 4 : 2 }); p.text(`10${sup(n)}`, x, 164, { bold: on, color: on ? ink.green : ink.soft, size: on ? 22 : 16 }); if (s) { p.ball(x, 86, 8 + 8 * w, on ? ink.orange : '#dfc6a4'); if (on) p.text(`${s[1]}`, 320, 40, { bold: true, color: ink.text, size: 22 }); } }
    p.line(0, 130, 640, 130, { color: ink.soft }); if (!sizes.some((q) => q[0] === v.n)) p.text('აქ მაგალითი თავად მოიფიქრე', 320, 40, { size: 17 });
    const full = v.n >= 0 ? (v.n <= 12 ? `1${'0'.repeat(v.n)}` : `1 და კიდევ ${v.n} ნული`) : v.n >= -12 ? `0.${'0'.repeat(-v.n - 1)}1` : `0-ის შემდეგ ${-v.n}-ე ადგილზე 1`; p.text(`${full.replace(/^1(0+)$/, (q) => Number(q).toLocaleString('en').replace(/,/g, ' '))} m`, 320, 222, { bold: true, color: ink.green, size: 19 }); p.text('სკალაზე ერთი ბიჯი ათჯერ მეტ ზომას ნიშნავს', 320, 252, { size: 14 });
  },
  note: 'ყოველი ნაბიჯი მარჯვნივ სიგრძეს ათჯერ ზრდის, ხოლო მარცხნივ ათჯერ ამცირებს. მიახლოებითი ზომები მეტრებშია მოცემული. პროტონიდან გალაქტიკამდე მხოლოდ 36 ნაბიჯია.',
});
export const RootSquare = fig({
  h: 310, still: true, label: 'კვადრატის გვერდი მისი ფართობის კვადრატული ფესვია', knobs: [{ key: 'S', label: 'კვადრატის ფართობი', min: 1, max: 100, step: 1, def: 25 }],
  draw(p, _t, v) {
    const a = Math.sqrt(v.S), k = 26, x = 40, y = 290, w = a * k; p.rect(x, y - w, w, w, '#fbe7cd', ink.orange, 0, 3); for (let i = 1; i < a - 1e-9; i++) { p.line(x + i * k, y, x + i * k, y - w, { color: ink.orange, w: 1, alpha: 0.5 }); p.line(x, y - i * k, x + w, y - i * k, { color: ink.orange, w: 1, alpha: 0.5 }); }
    const lo = Math.floor(a + 1e-9), exact = Math.abs(a - Math.round(a)) < 1e-9; p.text(`S = ${v.S}`, 470, 56, { bold: true, color: '#a35f17', size: 22 }); p.text(`√${v.S} ${exact ? '=' : '≈'} ${exact ? Math.round(a) : a.toFixed(3)}`, 470, 100, { bold: true, color: ink.text, size: 24 });
    if (exact) p.text(`რადგან ${lo} · ${lo} = ${v.S}`, 470, 142, { size: 17 }); else { p.text(`${lo}² = ${lo * lo}, ${lo + 1}² = ${(lo + 1) ** 2}`, 470, 142, { size: 17 }); p.text(`ფესვი ${lo}-სა და ${lo + 1}-ს შორის არის`, 470, 168, { size: 15 }); } p.line(340, 220, 600, 220, { color: ink.soft }); for (let i = 0; i <= 10; i++) { p.line(340 + i * 26, 214, 340 + i * 26, 226, { color: ink.soft }); if (i % 2 === 0) p.text(String(i), 340 + i * 26, 242, { size: 13 }); } p.ball(340 + a * 26, 220, 7, ink.green); p.text('ფესვის ადგილი რიცხვით ღერძზე', 470, 270, { size: 14 });
  },
  note: 'ფართობი შეარჩიე, რომლის ფესვიც მთელი რიცხვია: 1, 4, 9, 16 და ა.შ. დანარჩენ შემთხვევებში გვერდი ორ მთელ რიცხვს შორის არის. ფართობის ოთხჯერ გაზრდისას გვერდი მხოლოდ ორჯერ იზრდება.',
});
const steps = [['3x + 2 = 11', 3, 2, 11, 0], ['3x = 9', 3, 0, 9, 0], ['x = 3', 1, 0, 3, 0]] as const;
export const Balance = fig({
  h: 320, label: 'განტოლება სასწორის სახით', knobs: [{ key: 's', label: 'ნაბიჯი', min: 0, max: 2, def: 0, options: ['საწყისი', 'ორივეს 2 გამოვაკლოთ', 'ორივე 3-ზე გავყოთ'] }],
  draw(p, t, v) {
    const [eq, bx, ones, right] = steps[v.s], sway = Math.sin(t * 1.5) * 0.012, cx = 320, y = 210; p.shape([[cx, y], [cx - 26, 268], [cx + 26, 268]], ink.soft); p.line(cx - 210 * Math.cos(sway), y - 210 * Math.sin(sway), cx + 210, y + 210 * Math.sin(sway), { color: ink.text, w: 5 });
    const pan = (x: number, dy: number) => p.rect(x - 100, y - 16 + dy, 200, 9, ink.soft, undefined, 4); const dl = -170 * sway, dr = 170 * sway; pan(cx - 170, dl); pan(cx + 170, dr);
    const w = bx * 44 + ones * 22, x0 = cx - 170 - w / 2; for (let i = 0; i < bx; i++) { p.rect(x0 + i * 44 + 2, y - 57 + dl, 40, 40, '#e6d8f2', ink.purple, 5, 2.4); p.text('x', x0 + i * 44 + 22, y - 37 + dl, { bold: true, color: ink.purple, size: 20 }); } for (let i = 0; i < ones; i++) { p.ball(x0 + bx * 44 + 11 + i * 22, y - 27 + dl, 9.5, ink.orange); p.text('1', x0 + bx * 44 + 11 + i * 22, y - 27 + dl, { bold: true, color: '#fff', size: 12 }); }
    for (let i = 0; i < right; i++) { const r = Math.floor(i / 6), n = Math.min(6, right - r * 6), x = cx + 170 - ((n - 1) * 22) / 2 + (i % 6) * 22; p.ball(x, y - 27 - r * 21 + dr, 9.5, ink.orange); p.text('1', x, y - 27 - r * 21 + dr, { bold: true, color: '#fff', size: 12 }); } p.text(eq, 320, 60, { bold: true, color: ink.text, size: 28 }); p.text(['სამი ყუთი და ორი ბურთულა 11 ბურთულას უდრის', 'სასწორი წონასწორობაშია, რადგან ორივე მხრიდან ერთნაირი რაოდენობა ავიღეთ', 'ერთ ყუთში 3 ბურთულაა'][v.s], 320, 298, { size: 15 });
  },
  note: 'განტოლება სასწორს ჰგავს: თუ ორივე მხარეს ერთსა და იმავე მოქმედებას შევასრულებთ, წონასწორობა არ დაირღვევა. მიზანი ის არის, რომ ერთ მხარეს მხოლოდ x დარჩეს.',
});
export const TwoLines = fig({
  h: 330, still: true, label: 'ორი განტოლების ამონახსნი წრფეების გადაკვეთის წერტილია', knobs: [{ key: 's', label: 'x + y =', min: 3, max: 9, step: 1, def: 6 }, { key: 'd', label: 'x − y =', min: -3, max: 3, step: 1, def: 2, show: (v) => minus(v) }],
  draw(p, _t, v) {
    const { X, Y } = grid(p, [60, 30, 390, 290], [0, 0, 10, 10], [2, 2]), x = (v.s + v.d) / 2, y = (v.s - v.d) / 2; line(p, (q) => v.s - q, X, Y, 0, 10, 0, 10, ink.orange); line(p, (q) => q - v.d, X, Y, 0, 10, 0, 10, ink.minus); p.line(X(x), Y(0), X(x), Y(y), { color: ink.green, dash: [5, 4] }); p.line(X(0), Y(y), X(x), Y(y), { color: ink.green, dash: [5, 4] }); p.ball(X(x), Y(y), 8, ink.green);
    p.rect(424, 40, 200, 240, '#fff', ink.line, 8); p.text(`x + y = ${v.s}`, 524, 72, { bold: true, color: '#a35f17', size: 19 }); p.text(`x − y = ${minus(v.d)}`, 524, 104, { bold: true, color: ink.minus, size: 19 }); p.text('შევკრიბოთ:', 524, 144, { size: 15 }); p.text(`2x = ${v.s + v.d}`, 524, 168, { size: 18, color: ink.text }); p.text(`x = ${sig(x)}`, 524, 208, { bold: true, color: ink.green, size: 20 }); p.text(`y = ${sig(y)}`, 524, 238, { bold: true, color: ink.green, size: 20 });
  },
  note: 'თითოეულ წრფეს რიცხვების ის წყვილები ქმნის, რომლებიც შესაბამის განტოლებას აკმაყოფილებს. ორივე განტოლებას ერთდროულად მხოლოდ გადაკვეთის წერტილი აკმაყოფილებს.',
});
export const roots2 = (a: number, b: number, c: number) => { const D = b * b - 4 * a * c; return { D, x: D < 0 ? [] : D === 0 ? [-b / (2 * a)] : [(-b - Math.sqrt(D)) / (2 * a), (-b + Math.sqrt(D)) / (2 * a)].sort((p, q) => p - q) }; };
export const Parabola = fig({
  h: 340, still: true, label: 'კვადრატული განტოლების ფესვები პარაბოლაზე', knobs: [{ key: 'b', label: 'b', min: -4, max: 4, step: 1, def: -2, show: (v) => minus(v) }, { key: 'c', label: 'c', min: -5, max: 5, step: 1, def: -3, show: (v) => minus(v) }],
  draw(p, _t, v) {
    const { X, Y } = grid(p, [40, 28, 380, 310], [-5, -9, 5, 9], [1, 3]), r = roots2(1, v.b, v.c); line(p, (x) => x * x + v.b * x + v.c, X, Y, -5, 5, -9, 9, ink.green); r.x.forEach((x) => p.ball(X(x), Y(0), 7.5, ink.orange)); const s = (k: number, t: string) => (k ? ` ${k < 0 ? '−' : '+'} ${Math.abs(k) === 1 && t ? '' : Math.abs(k)}${t}` : '');
    p.rect(414, 40, 214, 236, '#fff', ink.line, 8); p.text(`x²${s(v.b, 'x')}${s(v.c, '')} = 0`, 521, 72, { bold: true, color: ink.green, size: 18 }); p.text(`D = b² − 4c = ${minus(r.D)}`, 521, 116, { size: 16.5, color: ink.text }); p.text(r.D > 0 ? 'ორი ამონახსნი' : r.D === 0 ? 'ერთი ამონახსნი' : 'ამონახსნი არ არის', 521, 152, { bold: true, color: r.D < 0 ? ink.plus : ink.text, size: 16 }); r.x.forEach((x, i) => p.text(`x${r.x.length > 1 ? '₁₂'[i] : ''} ${Math.abs(x * 100 - Math.round(x * 100)) < 1e-9 ? '=' : '≈'} ${minus(Number(x.toFixed(2)))}`, 521, 192 + i * 32, { bold: true, color: '#a35f17', size: 19 }));
  },
  note: 'განტოლების ამონახსნები ის წერტილებია, სადაც პარაბოლა ჰორიზონტალურ ღერძს კვეთს. c შეცვალე და მნიშვნელობა იპოვე, რომლის დროსაც ორი წერტილი ერთმანეთს ემთხვევა.',
});

/* ---------- გეომეტრია და ტრიგონომეტრია ---------- */
export const Radian = fig({
  h: 320, still: true, label: 'კუთხე გრადუსებსა და რადიანებში', knobs: [{ key: 'a', label: 'კუთხე', min: 0, max: 360, step: 1, def: 57, show: (v) => `${v}°` }],
  draw(p, _t, v) {
    const cx = 170, cy = 165, R = 115, a = (v.a * Math.PI) / 180; p.ring(cx, cy, R, R, { color: ink.line, w: 2.5 }); p.line(cx, cy, cx + R, cy, { color: ink.minus, w: 4 }); p.line(cx, cy, cx + R * Math.cos(a), cy - R * Math.sin(a), { color: ink.text, w: 3 }); if (v.a) { p.ring(cx, cy, R, R, { color: ink.orange, w: 6 }, -a, 0); p.ring(cx, cy, 30, 30, { color: ink.green, w: 3 }, -a, 0); } p.ball(cx, cy, 5, ink.text); p.text('r', cx + R / 2, cy + 17, { bold: true, color: ink.minus, size: 17 });
    p.text(`${v.a}°`, 480, 60, { bold: true, color: ink.green, size: 26 }); p.text(`${a.toFixed(2)} რადიანი`, 480, 98, { bold: true, color: ink.text, size: 21 }); p.text(`= ${(v.a / 180).toFixed(3).replace(/\.?0+$/, '')} · π`, 480, 128, { size: 17 }); p.text('რამდენი რადიუსი ეტევა რკალზე?', 480, 180, { size: 14.5 }); for (let i = 0; i < 7; i++) { const w = Math.max(0, Math.min(1, a - i)); p.rect(364 + i * 34, 200, 32, 18, '#fff', ink.line, 2, 1.4); if (w > 0.01) p.rect(364 + i * 34, 200, 32 * w, 18, ink.orange, undefined, 2); } p.text(`${a.toFixed(2)}`, 480, 244, { bold: true, color: '#a35f17', size: 19 });
  },
  note: 'რადიანი გვიჩვენებს, რკალის სიგრძე რადიუსს რამდენჯერ აღემატება. 57° დააყენე და დაინახავ, რომ რკალის სიგრძე თითქმის ზუსტად რადიუსის ტოლია. სრულ წრეწირზე დაახლოებით 6,28 რადიუსი ეტევა.',
});
export const Shadow = fig({
  h: 310, still: true, label: 'ხის სიმაღლის გაზომვა ჩრდილით', knobs: [{ key: 'a', label: 'მზის სიმაღლე ჰორიზონტიდან', min: 25, max: 65, step: 1, def: 40, show: (v) => `${v}°` }],
  draw(p, _t, v) {
    const g = 262, k = Math.tan((v.a * Math.PI) / 180), H = 180, h = 36, L = H / k, l = h / k, x1 = 80, x2 = x1 + H / Math.tan((25 * Math.PI) / 180) * 0 + L + 70; p.line(20, g, 630, g, { color: ink.soft, w: 3 }); p.shape([[x1, g], [x1, g - H], [x1 + L, g]], ink.orange, 0.16); p.rect(x1 - 7, g - H + 60, 14, H - 60, '#9a7348', undefined, 2); p.shape([[x1 - 40, g - 60], [x1, g - H], [x1 + 40, g - 60]], ink.green, 0.8); p.line(x1, g - H, x1 + L, g, { color: ink.orange, w: 2.4, dash: [7, 5] });
    const ok = x2 + l < 632, x = ok ? x2 : x1 + L * 0.42; p.shape([[x, g], [x, g - h], [x + l, g]], ink.orange, 0.3); p.line(x, g, x, g - h, { color: ink.minus, w: 5 }); p.ball(x, g - h - 5, 6, ink.minus); p.line(x, g - h, x + l, g, { color: ink.orange, w: 2.4, dash: [7, 5] }); const s = 1.5 / h; p.text(`ხის ჩრდილი ${(L * s).toFixed(1)} m`, x1 + L / 2, g + 18, { size: 14, color: '#a35f17' }); p.text(`შენი ჩრდილი ${(l * s).toFixed(1)} m`, Math.min(560, Math.max(x + l / 2, x1 + L / 2 + (ok ? 60 : 0))), ok ? g + 38 : g + 38, { size: 14, color: ink.minus });
    p.rect(380, 18, 246, 104, '#fff', ink.line, 8); p.text('შენი სიმაღლე 1,5 m', 503, 42, { size: 15, color: ink.minus }); p.text(`1.5 · ${(L * s).toFixed(1)} / ${(l * s).toFixed(1)} ≈ ${(H * s).toFixed(1)} m`, 503, 72, { bold: true, color: ink.text, size: 17 }); p.text('ხის სიმაღლე', 503, 100, { size: 14 });
  },
  note: 'მზის სხივები პარალელურია, ამიტომ შენი და ხის სამკუთხედები მსგავსია. მზის მდებარეობის შეცვლისას ორივე ჩრდილი იცვლება, ხოლო მათი ფარდობა არა.',
});
export const PythagorasSquares = fig({
  h: 360, still: true, label: 'კათეტებზე აგებული კვადრატების ფართობების ჯამი ჰიპოტენუზაზე აგებული კვადრატის ფართობის ტოლია', knobs: [{ key: 'a', label: 'კათეტი a', min: 1, max: 5, step: 1, def: 3 }, { key: 'b', label: 'კათეტი b', min: 1, max: 5, step: 1, def: 4 }],
  draw(p, _t, v) {
    const k = 27, ox = 150, oy = 215, a = v.a * k, b = v.b * k; const A: P2 = [ox, oy - a], B: P2 = [ox + b, oy]; p.shape([[ox, oy], [ox - a, oy], [ox - a, oy - a], [ox, oy - a]], ink.orange, 0.35); p.shape([[ox, oy], [ox, oy + b], [ox + b, oy + b], [ox + b, oy]], ink.minus, 0.3); const n: P2 = [a, -b]; const C: P2 = [B[0] + n[0], B[1] + n[1]], D: P2 = [A[0] + n[0], A[1] + n[1]]; p.shape([A, B, C, D], ink.green, 0.28); p.curve([A, B, [ox, oy], A], { color: ink.text, w: 3 });
    p.text(`${v.a * v.a}`, ox - a / 2, oy - a / 2, { bold: true, color: '#a35f17', size: 19 }); p.text(`${v.b * v.b}`, ox + b / 2, oy + b / 2, { bold: true, color: ink.minus, size: 19 }); const c2 = v.a ** 2 + v.b ** 2, c = Math.sqrt(c2); p.text(`${c2}`, (A[0] + C[0]) / 2, (A[1] + C[1]) / 2, { bold: true, color: ink.green, size: 19 });
    p.text(`${v.a}² + ${v.b}² = ${v.a ** 2} + ${v.b ** 2} = ${c2}`, 505, 252, { bold: true, color: ink.text, size: 17 }); p.text(`c = √${c2} ${Number.isInteger(c) ? '=' : '≈'} ${Number(c.toFixed(2))}`, 505, 286, { bold: true, color: ink.green, size: 20 });
  },
  note: 'რიცხვები კვადრატების ფართობებია. შეარჩიე კათეტები 3 და 4: ჰიპოტენუზა მთელი რიცხვი, 5 იქნება. სცადე სხვა წყვილებიც და შეამოწმე, რომ ფართობების ჯამი ერთმანეთს ყოველთვის ემთხვევა.',
});
export const CircleSlices = fig({
  h: 330, still: true, label: 'წრის ნაჭრებისგან აგებული ფიგურა მართკუთხედს უახლოვდება', knobs: [{ key: 'n', label: 'ნაჭრების რაოდენობა', min: 6, max: 48, step: 2, def: 8 }],
  draw(p, _t, v) {
    const R = 88, cx = 120, cy = 130, n = v.n, w = TAU / n, col = (i: number) => (i % 2 ? '#8fb8e6' : '#f0b46c'); const slice = (x: number, y: number, dir: number, c: string) => { const q: P2[] = [[x, y]]; for (let j = 0; j <= 8; j++) { const a = dir - w / 2 + (w * j) / 8; q.push([x + R * Math.cos(a), y + R * Math.sin(a)]); } p.shape(q, c); p.curve([...q, [x, y]], { color: '#fff', w: 1 }); };
    for (let i = 0; i < n; i++) slice(cx, cy, i * w + w / 2, col(i)); const half = R * Math.sin(w / 2), hh = R * Math.cos(w / 2), W = (n / 2) * 2 * half, x0 = 290 + Math.max(0, (330 - W - half) / 2); for (let i = 0; i < n; i++) { const x = x0 + half + i * half; if (i % 2) slice(x, 86, Math.PI / 2, col(i)); else slice(x, 86 + hh, -Math.PI / 2, col(i)); }
    p.text('r', 276, 130, { bold: true, color: ink.text, size: 18 }); p.line(284, 86, 284, 86 + hh, { color: ink.text, w: 2 }); p.text('წრეწირის ნახევარი: πr', 450, 208, { bold: true, color: ink.text, size: 16 }); p.line(x0, 190, x0 + W, 190, { color: ink.text, w: 2 }); p.text('S ≈ πr · r = πr²', 320, 262, { bold: true, color: ink.green, size: 24 }); p.text(`ფიგურის ფართობი წრის ფართობის ტოლია ნებისმიერი დაყოფისას`, 320, 298, { size: 15 });
  },
  note: 'წრე ტოლ ნაჭრებად არის დაჭრილი და ნაჭრები რიგრიგობით არის გადალაგებული. რაც უფრო მეტია ნაჭერი, მით უფრო ემსგავსება მიღებული ფიგურა მართკუთხედს, რომლის სიმაღლე r-ია, ხოლო სიგრძე πr.',
});
export const TrigTriangle = fig({
  h: 340, still: true, label: 'სინუსი, კოსინუსი და ტანგენსი მართკუთხა სამკუთხედში', knobs: [{ key: 'a', label: 'კუთხე', min: 0, max: 85, step: 5, def: 30, show: (v) => `${v}°` }],
  draw(p, _t, v) {
    const a = (v.a * Math.PI) / 180, x0 = 56, y0 = 280, R = 220, c = Math.cos(a), s = Math.sin(a), x = x0 + R * c, y = y0 - R * s; p.ring(x0, y0, R, R, { color: ink.line, w: 2, dash: [6, 6] }, -Math.PI / 2, 0); p.line(x0, y0, x0 + R + 14, y0, { color: ink.line }); p.line(x0, y0, x0, y0 - R - 14, { color: ink.line }); p.line(x0, y0, x, y0, { color: ink.minus, w: 6 }); p.line(x, y0, x, y, { color: ink.orange, w: 6 }); p.line(x0, y0, x, y, { color: ink.text, w: 3.5 }); if (v.a) p.ring(x0, y0, 40, 40, { color: ink.green, w: 3 }, -a, 0); if (v.a > 8) { p.line(x - 13, y0, x - 13, y0 - 13, { color: ink.soft, w: 1.5 }); p.line(x - 13, y0 - 13, x, y0 - 13, { color: ink.soft, w: 1.5 }); }
    p.text('ჰიპოტენუზა 1', s > 0.55 ? x0 + R * c + 62 : x0 + (R * c) / 2 - 20 * s - 12, s > 0.55 ? y0 - R * s - 12 : y0 - (R * s) / 2 - 22 * c - 6, { size: 14, color: ink.text, bold: true }); p.text('cos α', x0 + (R * c) / 2, y0 + 20, { bold: true, color: ink.minus, size: 16 }); if (s > 0.12) p.text('sin α', Math.max(x + 30, x0 + R * Math.sqrt(1 - (s * s) / 4) + 30), y0 - (R * s) / 2, { bold: true, color: '#a35f17', size: 16 });
    const row = (Y: number, n: string, val: string, k: number, col: string) => { p.text(n, 398, Y, { bold: true, color: col, size: 17 }); p.rect(436, Y - 9, 110, 18, '#eef2f0', ink.line, 4); if (k > 0.005) p.rect(436, Y - 9, 110 * Math.min(1, k), 18, col, undefined, 4); p.text(val, 590, Y, { bold: true, color: ink.text, size: 17 }); }; row(70, 'sin', s.toFixed(3), s, ink.orange); row(116, 'cos', c.toFixed(3), c, ink.minus); row(162, 'tg', Math.tan(a).toFixed(3), Math.tan(a) / 4, ink.purple); p.text(`sin² + cos² = ${(s * s).toFixed(3)} + ${(c * c).toFixed(3)} = 1`, 486, 214, { size: 14.5 }); p.text(`α = ${v.a}°`, 486, 30, { bold: true, color: ink.green, size: 19 });
  },
  note: 'ჰიპოტენუზის სიგრძე ერთის ტოლია, ამიტომ ლურჯი კათეტი კოსინუსია, ხოლო ნარინჯისფერი სინუსი. კუთხის გაზრდისას სინუსი იზრდება, ხოლო კოსინუსი მცირდება. კუთხე იპოვე, რომლის დროსაც ისინი ტოლია.',
});
export const VectorAdd = fig({
  h: 330, still: true, label: 'ორი ვექტორის შეკრება', knobs: [{ key: 'a', label: 'ვექტორებს შორის კუთხე', min: 0, max: 180, step: 5, def: 90, show: (v) => `${v}°` }, { key: 'b', label: 'მეორე ვექტორის სიგრძე', min: 1, max: 5, step: 1, def: 3 }],
  draw(p, _t, v) {
    const k = 38, a = (v.a * Math.PI) / 180, O: P2 = [170, 262], A: P2 = [O[0] + 4 * k, O[1]], d: P2 = [v.b * k * Math.cos(a), -v.b * k * Math.sin(a)], S: P2 = [A[0] + d[0], A[1] + d[1]], c = Math.hypot(4 + v.b * Math.cos(a), v.b * Math.sin(a)); p.arrow(O[0], O[1], O[0] + d[0], O[1] + d[1], { color: ink.minus, w: 2, alpha: 0.35 }); p.line(O[0] + d[0], O[1] + d[1], S[0], S[1], { color: ink.grey, w: 1.5, dash: [5, 5] }); p.arrow(O[0], O[1], A[0], A[1], { color: ink.orange, w: 5 }); p.arrow(A[0], A[1], S[0], S[1], { color: ink.minus, w: 5 }); if (c > 0.05) p.arrow(O[0], O[1], S[0], S[1], { color: ink.green, w: 5 }); p.ball(O[0], O[1], 5, ink.text);
    p.text('4', (O[0] + A[0]) / 2, O[1] + 20, { bold: true, color: '#a35f17', size: 18 }); const lx = v.a < 20 ? A[0] + d[0] / 2 : (A[0] + S[0]) / 2 + 20 * Math.sin(a), ly = v.a < 20 ? O[1] + 20 : v.a > 160 ? O[1] - 24 : (A[1] + S[1]) / 2 + 20 * Math.cos(a); p.text(String(v.b), lx, ly, { bold: true, color: ink.minus, size: 18 }); p.rect(448, 40, 176, 170, '#fff', ink.line, 8); p.text('ჯამის სიგრძე', 536, 70, { size: 15 }); p.text(c.toFixed(2).replace(/\.?0+$/, '') || '0', 536, 102, { bold: true, color: ink.green, size: 26 }); p.text(`სიგრძეების ჯამი ${4 + v.b}`, 536, 142, { size: 14.5 }); p.text(v.a === 0 ? 'ვექტორები იკრიბება' : v.a === 180 ? 'ვექტორები აკლდება' : v.a === 90 ? 'პითაგორას თეორემა' : 'შუალედური სიგრძე', 536, 180, { bold: true, color: ink.text, size: 14 });
  },
  note: 'მეორე ვექტორი პირველის ბოლოდან არის გადაზომილი. მწვანე ისარი მათი ჯამია. ერთი და იგივე ვექტორების ჯამი კუთხის მიხედვით სხვადასხვა სიგრძისაა: ყველაზე გრძელი მაშინ არის, როდესაც ვექტორები ერთი მიმართულებისაა.',
});

/* ---------- ფუნქციები ---------- */
export const Slope = fig({
  h: 330, still: true, label: 'წრფივი ფუნქცია და მისი დახრა', knobs: [{ key: 'k', label: 'დახრა k', min: -2, max: 3, step: 0.5, def: 1.5, show: (v) => minus(v) }, { key: 'b', label: 'საწყისი მნიშვნელობა b', min: 0, max: 6, step: 1, def: 2 }],
  draw(p, _t, v) {
    const { X, Y } = grid(p, [60, 30, 390, 290], [0, -4, 8, 12], [1, 2]), f = (x: number) => v.k * x + v.b; line(p, f, X, Y, 0, 8, -4, 12, ink.green, 4); p.ball(X(0), Y(v.b), 7, ink.purple); const a = 1, c = 3; p.line(X(a), Y(f(a)), X(c), Y(f(a)), { color: ink.minus, w: 4 }); if (v.k) p.line(X(c), Y(f(a)), X(c), Y(f(c)), { color: ink.orange, w: 4 }); p.text('Δx', X(2), Y(f(a)) + (v.k >= 0 ? 16 : -16), { bold: true, color: ink.minus, size: 15 }); if (v.k) p.text('Δy', X(c) + 20, (Y(f(a)) + Y(f(c))) / 2, { bold: true, color: '#a35f17', size: 15 });
    p.rect(424, 40, 200, 220, '#fff', ink.line, 8); p.text(`y = ${minus(v.k)}x${v.b ? ` + ${v.b}` : ''}`, 524, 72, { bold: true, color: ink.green, size: 20 }); p.text('Δx = 3 − 1 = 2', 524, 112, { size: 16, color: ink.minus }); p.text(`Δy = ${minus(f(3) - f(1))}`, 524, 140, { size: 16, color: '#a35f17' }); p.text(`k = Δy/Δx = ${minus(v.k)}`, 524, 178, { bold: true, color: ink.text, size: 17 }); p.text(v.k > 0 ? 'ფუნქცია იზრდება' : v.k < 0 ? 'ფუნქცია მცირდება' : 'ფუნქცია არ იცვლება', 524, 226, { size: 15 });
  },
  note: 'იისფერი წერტილი საწყისი მნიშვნელობაა, როდესაც x = 0. დახრა გვიჩვენებს, რამდენით იცვლება y, როდესაც x ერთით იზრდება. წრფის ნებისმიერ მონაკვეთზე დახრა ერთნაირია.',
});
export const CircleWave = fig({
  h: 320, label: 'წრეწირზე მოძრავი წერტილი სინუსოიდას ხაზავს', knobs: [{ key: 'A', label: 'ამპლიტუდა', min: 0.4, max: 1, step: 0.1, def: 1 }, { key: 'f', label: 'სიხშირე', min: 0.2, max: 1, step: 0.1, def: 0.3, show: (v) => `${v} Hz` }],
  draw(p, _t, v) {
    const s = p.acc('s', v.f), a = s * TAU, R = 100 * v.A, cx = 125, cy = 150, x0 = 270; p.ring(cx, cy, R, R, { color: ink.line, w: 2.5 }); p.line(10, cy, 630, cy, { color: ink.line }); const x = cx + R * Math.cos(a), y = cy - R * Math.sin(a); p.line(cx, cy, x, y, { color: ink.text, w: 3 }); p.line(x, y, x, cy, { color: ink.orange, w: 4 }); p.line(x, y, x0, y, { color: ink.orange, w: 1.6, dash: [5, 5] }); p.ball(x, y, 7, ink.orange); const w: P2[] = []; for (let i = 0; i <= 350; i += 2) w.push([x0 + i, cy - R * Math.sin(a - (i / 350) * 6 * v.f * TAU)]); p.curve(w, { color: ink.green, w: 3 }); p.ball(x0, y, 7, ink.orange); const T = 350 / (6 * v.f); p.line(x0 + 4, 282, x0 + 4 + Math.min(346, T), 282, { color: ink.purple, w: 3 }); p.text(`პერიოდი T = ${sig(1 / v.f, 2)} s`, x0 + 175, 302, { bold: true, color: ink.purple, size: 15 }); p.text(`კუთხე ${Math.round(((a % TAU) * 180) / Math.PI)}°`, cx, 292, { size: 15 });
  },
  note: 'წერტილი წრეწირზე თანაბრად მოძრაობს. მისი სიმაღლე ყოველ მომენტში რადიუსისა და კუთხის სინუსის ნამრავლია. თუ სიმაღლეს დროის მიხედვით გადავზომავთ, სინუსოიდას მივიღებთ.',
});
export const Growth = fig({
  h: 320, still: true, label: 'წრფივი და ექსპონენტური ცვლილების შედარება', knobs: [{ key: 'm', label: 'პროცესი', min: 0, max: 1, def: 0, options: ['ზრდა', 'შემცირება'] }, { key: 'n', label: 'ნაბიჯი', min: 0, max: 8, step: 1, def: 4 }],
  draw(p, _t, v) {
    const lin = (i: number) => (v.m ? Math.max(0, 256 - 32 * i) : 1 + 24 * i), ex = (i: number) => (v.m ? 256 / 2 ** i : 2 ** i), Y = (u: number) => 262 - (u / 270) * 220; p.line(50, 262, 420, 262, { color: ink.soft }); for (let i = 0; i <= 8; i++) { const x = 60 + i * 40, on = i <= v.n; if (on) { p.rect(x, Y(lin(i)), 14, 262 - Y(lin(i)), '#8fb8e6', undefined, 2); p.rect(x + 16, Y(ex(i)), 14, 262 - Y(ex(i)), ink.orange, undefined, 2); } p.text(String(i), x + 15, 278, { size: 13, bold: i === v.n, color: i === v.n ? ink.text : ink.soft }); } p.text('ნაბიჯი', 236, 302, { size: 14 });
    p.rect(446, 40, 180, 216, '#fff', ink.line, 8); p.text('წრფივი', 536, 66, { bold: true, color: ink.minus, size: 16 }); p.text(v.m ? '−32 ყოველ ჯერზე' : '+24 ყოველ ჯერზე', 536, 90, { size: 14 }); p.text(sig(lin(v.n), 4), 536, 118, { bold: true, color: ink.text, size: 21 }); p.text('ექსპონენტური', 536, 164, { bold: true, color: '#a35f17', size: 16 }); p.text(v.m ? '÷2 ყოველ ჯერზე' : '×2 ყოველ ჯერზე', 536, 188, { size: 14 }); p.text(sig(ex(v.n), 4), 536, 216, { bold: true, color: ink.text, size: 21 });
  },
  note: (v) => v.m ? 'ექსპონენტური შემცირებისას ყოველი ნაბიჯი დარჩენილს ორჯერ ამცირებს. თავიდან ცვლილება სწრაფია, ხოლო შემდეგ ნელდება და მნიშვნელობა ნულს სრულად არასოდეს უტოლდება.' : 'თავდაპირველად ექსპონენტური ზრდა შეუმჩნეველია და წრფივი უსწრებს. საბოლოოდ კი გაორმაგება ყოველთვის იმარჯვებს.',
});
export const LogRuler = fig({
  h: 270, still: true, label: 'ჩვეულებრივი და ლოგარითმული სკალა', knobs: [{ key: 'v', label: 'რიცხვი', min: 0, max: 3, step: 0.05, def: 1, show: (v) => sig(10 ** v) }],
  draw(p, _t, v) {
    const n = 10 ** v.v, X = (u: number) => 50 + (u / 1000) * 540, L = (u: number) => 50 + (Math.log10(u) / 3) * 540; p.text('ჩვეულებრივი სკალა', 320, 24, { size: 15, bold: true }); p.line(50, 66, 590, 66, { color: ink.soft }); [0, 200, 400, 600, 800, 1000].forEach((u) => { p.line(X(u), 58, X(u), 74, { color: ink.soft }); p.text(String(u), X(u), 90, { size: 13 }); }); p.ball(X(n), 66, 8, ink.minus);
    p.text('ლოგარითმული სკალა', 320, 134, { size: 15, bold: true }); p.line(50, 176, 590, 176, { color: ink.soft }); for (let e = 0; e < 3; e++) for (let k = 2; k < 10; k++) p.line(L(k * 10 ** e), 171, L(k * 10 ** e), 181, { color: ink.line, w: 1.5 }); [1, 10, 100, 1000].forEach((u, i) => { p.line(L(u), 166, L(u), 186, { color: ink.soft }); p.text(String(u), L(u), 202, { size: 14, bold: true, color: ink.text }); p.text(`lg = ${i}`, L(u), 220, { size: 13 }); }); p.ball(L(n), 176, 8, ink.orange); p.text(`lg ${sig(n)} ${Number.isInteger(v.v) ? '=' : '≈'} ${Number(v.v.toFixed(2))}`, 320, 252, { bold: true, color: ink.text, size: 19 });
  },
  note: 'ჩვეულებრივ სკალაზე 1-დან 10-მდე რიცხვები თითქმის ერთ წერტილში თავსდება. ლოგარითმულ სკალაზე ათჯერ გაზრდას ყოველთვის ერთნაირი მანძილი შეესაბამება, ამიტომ მცირე რიცხვებიც კარგად ჩანს.',
});

/* ---------- კომბინატორიკა და ალბათობა ---------- */
export const ChoiceTree = fig({
  h: 330, still: true, label: 'არჩევანების ხე', knobs: [{ key: 'a', label: 'მაისურები', min: 1, max: 3, step: 1, def: 3 }, { key: 'b', label: 'შარვლები', min: 1, max: 4, step: 1, def: 2 }],
  draw(p, _t, v) {
    const cols = [ink.plus, ink.minus, ink.green], n = v.a * v.b, H = 290, Yb = (i: number) => 20 + ((i + 0.5) * H) / n, Ya = (i: number) => 20 + ((i + 0.5) * H) / v.a; for (let i = 0; i < v.a; i++) { p.line(60, 165, 205, Ya(i), { color: ink.line, w: 2.5 }); for (let j = 0; j < v.b; j++) { const y = Yb(i * v.b + j); p.line(205, Ya(i), 355, y, { color: ink.line, w: 2.5 }); p.rect(345, y - 8, 20, 16, ['#33475b', '#c9a24a', '#7a8f99', '#5c3d2e'][j], undefined, 3); } p.ball(205, Ya(i), 13, cols[i]); } p.ball(60, 165, 9, ink.text); p.text('დასაწყისი', 58, 214, { size: 13 });
    p.text('პირველი არჩევანი', 510, 70, { size: 15 }); p.text(String(v.a), 510, 96, { bold: true, color: ink.text, size: 22 }); p.text('მეორე არჩევანი', 510, 134, { size: 15 }); p.text(String(v.b), 510, 160, { bold: true, color: ink.text, size: 22 }); p.text(`${v.a} · ${v.b} = ${n}`, 510, 220, { bold: true, color: ink.green, size: 28 }); p.text('სხვადასხვა კომპლექტი', 510, 252, { size: 15 });
  },
  note: 'ყოველი ტოტი ერთ არჩევანს აღნიშნავს, ხოლო ხის ბოლოები ყველა შესაძლო კომპლექტს. თითოეულ მაისურთან ნებისმიერი შარვლის არჩევა შეგიძლია, ამიტომ რაოდენობები მრავლდება.',
});
export const DiceRun = fig({
  h: 320, label: 'კამათლის მრავალჯერ გაგორება', knobs: [{ key: 's', label: 'სიჩქარე', min: 0, max: 2, def: 1, options: ['ნელა', 'სწრაფად', 'ძალიან სწრაფად'] }],
  draw(p, _t, v) {
    const S = p.store as { n?: number; c?: number[]; part?: number; last?: number }; S.c ??= [0, 0, 0, 0, 0, 0]; S.n ??= 0; S.part = (S.part ?? 0) + p.dt * [2, 25, 900][v.s]; while (S.part >= 1 && S.n < 1e6) { S.part--; S.n++; S.last = Math.floor(rnd(S.n * 1.37 + 5.1) * 6); S.c[S.last]++; }
    const n = S.n; p.line(40, 262, 430, 262, { color: ink.soft }); const Y = (q: number) => 262 - q * 480; p.line(40, Y(1 / 6), 430, Y(1 / 6), { color: ink.plus, dash: [6, 5] }); p.text('1/6', 448, Y(1 / 6), { bold: true, color: ink.plus, size: 15 }); S.c.forEach((c, i) => { const q = n ? c / n : 0, x = 52 + i * 63; p.rect(x, Math.max(24, Y(q)), 44, 262 - Math.max(24, Y(q)), i === S.last ? ink.orange : '#8fb8e6', undefined, 3); p.text(String(i + 1), x + 22, 280, { bold: true, color: ink.text, size: 16 }); });
    p.rect(490, 40, 74, 74, '#fff', ink.text, 12, 3); const f = (S.last ?? 0) + 1, dot = (a: number, b: number) => p.ball(527 + a * 20, 77 + b * 20, 6.5, ink.text); if (f % 2) dot(0, 0); if (f > 1) { dot(-1, -1); dot(1, 1); } if (f > 3) { dot(1, -1); dot(-1, 1); } if (f === 6) { dot(-1, 0); dot(1, 0); } p.text('გაგორებები', 527, 152, { size: 15 }); p.text(n.toLocaleString('en').replace(/,/g, ' '), 527, 180, { bold: true, color: ink.text, size: 22 }); p.text('უდიდესი გადახრა', 527, 222, { size: 14 }); p.text(n ? `${(Math.max(...S.c.map((c) => Math.abs(c / n - 1 / 6))) * 100).toFixed(1)}%` : '', 527, 250, { bold: true, color: ink.green, size: 20 });
  },
  note: 'სვეტის სიმაღლე გვიჩვენებს, თითოეული რიცხვი გაგორებების რა ნაწილში მოვიდა. თავდაპირველად სვეტები ძლიერ განსხვავდება, ხოლო გაგორებების რაოდენობის ზრდასთან ერთად ყველა 1/6-ს უახლოვდება.',
});
