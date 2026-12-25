import { eng } from '../model/library';
import { ink, Pen, rnd } from '../ui/Figure';
import { fig } from './FigDirect';

type P2 = [number, number];
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** ტეხილზე მოძრავი ელექტრონები. */
const flow = (p: Pen, path: P2[], n: number, s: number, r = 5) => { for (let i = 0; i < n; i++) { const [x, y] = Pen.on(path, i / n + s); p.electron(x, y, r); } };
const axes = (p: Pen, x0: number, y0: number, x1: number, y1: number) => { p.line(x0, y0, x1, y0, { color: ink.soft }); p.line(x0, y0, x0, y1, { color: ink.soft }); };

/* ---------- კონდენსატორის სახეობები ---------- */
export const CapInside = fig({
  h: 330, still: true, label: 'კერამიკული და ელექტროლიტური კონდენსატორის აგებულება', knobs: [{ key: 'k', label: 'სახეობა', min: 0, max: 1, def: 0, options: ['კერამიკული', 'ელექტროლიტური'] }, { key: 'n', label: 'შრეები ან ხვიები', min: 2, max: 10, step: 1, def: 6 }],
  draw(p, _t, v) {
    if (!v.k) {
      p.rect(70, 50, 260, 200, '#efe0bd', '#b79d5e', 4); p.rect(48, 50, 24, 200, '#c9ccd0', '#8d9499', 4); p.rect(328, 50, 24, 200, '#c9ccd0', '#8d9499', 4);
      const N = v.n + 1; for (let i = 0; i < N; i++) { const y = 50 + ((i + 1) * 200) / (N + 1), left = i % 2 === 0; p.line(left ? 72 : 96, y, left ? 304 : 328, y, { color: left ? ink.plus : ink.minus, w: 5 }); }
      p.text('+', 60, 34, { bold: true, color: ink.plus, size: 20 }); p.text('−', 340, 34, { bold: true, color: ink.minus, size: 20 }); p.text('კერამიკა ფირფიტებს შორის', 200, 272, { size: 15 });
      p.text(`${N} ფირფიტა`, 500, 90, { bold: true, color: ink.text, size: 20 }); p.text(`${v.n} პატარა კონდენსატორი`, 500, 122, { size: 16 }); p.text('პარალელურად', 500, 144, { size: 16 }); p.text(`C = ${v.n} · C₁`, 500, 188, { bold: true, color: ink.green, size: 24 });
    } else {
      p.ring(190, 150, 122, 122, { color: '#8d9499', w: 6 }); const spiral = (d: number): P2[] => { const c: P2[] = []; for (let a = 0; a <= v.n * 2 * Math.PI; a += 0.12) { const r = 14 + d + (a / (2 * Math.PI)) * (94 / v.n); c.push([190 + Math.cos(a) * r, 150 + Math.sin(a) * r]); } return c; }, s = 94 / v.n;
      p.curve(spiral(0), { color: ink.plus, w: 3 }); p.curve(spiral(s / 2), { color: ink.minus, w: 3 }); p.text('ლენტი ზემოდან, დახვეული', 190, 296, { size: 15 });
      const x = 390; p.rect(x, 60, 34, 150, '#c9ccd0', undefined, 0); p.rect(x + 34, 60, 10, 150, ink.plus, undefined, 0); p.rect(x + 44, 60, 70, 150, '#dfe8f5', undefined, 0); p.rect(x + 114, 60, 34, 150, '#c9ccd0', undefined, 0);
      for (let i = 0; i < 14; i++) p.ball(x + 52 + rnd(i) * 54, 70 + rnd(i + 30) * 130, 3.5, ink.minus); p.text('გადიდებული ჭრილი', x + 74, 34, { bold: true, color: ink.text, size: 16 });
      p.line(x + 17, 214, x + 17, 228, { color: ink.soft, w: 1.5 }); p.text('ალუმინი', x + 4, 240, { size: 14 }); p.line(x + 39, 56, x + 39, 49, { color: ink.plus, w: 1.5 }); p.text('ელექტროლიტი', x + 96, 240, { size: 14 }); p.text('წითელი: ოქსიდი, ნანომეტრები', x + 74, 270, { size: 14, color: ink.plus });
    }
  },
  note: (v) => (v.k ? 'მეორე ფირფიტის როლს ელექტროლიტი ასრულებს, რომლითაც ქაღალდია გაჟღენთილი და რომელიც ოქსიდს მჭიდროდ ეხება. მარჯვენა ალუმინის ფოლგა მხოლოდ მასთან ელექტრულ კონტაქტს უზრუნველყოფს.' : 'ფირფიტები მონაცვლეობით მარცხენა და მარჯვენა გამომყვანს უერთდება. თითოეული მეზობელი წყვილი ცალკე კონდენსატორია და მათი ტევადობები იკრიბება.'),
});
export const OxideFilm = fig({
  h: 310, label: 'ოქსიდის შრე ელექტროლიტურ კონდენსატორში სწორი და შებრუნებული ჩართვისას', knobs: [{ key: 'r', label: 'ჩართვა', min: 0, max: 1, def: 0, options: ['სწორი', 'შებრუნებული'] }],
  draw(p, t, v) {
    const W = p.ease('w', v.r ? 5 : 44, v.r ? 0.7 : 2), I = clamp((26 - W) / 20, 0, 1), heat = p.ease('h', I, 0.5), T = 50, B = 220;
    p.rect(60, T, 110, B - T, '#c9ccd0', undefined, 4); p.rect(170, T, 340, B - T, heat > 0.4 ? '#f3dcc8' : '#dfe8f5', undefined, 0); p.rect(510, T, 70, B - T, '#c9ccd0', undefined, 4); p.rect(170, T, W, B - T, '#e8a0a0', undefined, 0);
    p.text('ალუმინი', 115, 32, { size: 15 }); p.text('ელექტროლიტი', 350, 32, { size: 15 }); p.text('კონტაქტი', 545, 32, { size: 15 }); p.text(v.r ? '−' : '+', 40, 135, { bold: true, color: v.r ? ink.minus : ink.plus, size: 28 }); p.text(v.r ? '+' : '−', 604, 135, { bold: true, color: v.r ? ink.plus : ink.minus, size: 28 });
    for (let i = 0; i < 6; i++) { const y = T + 16 + i * 28; if (!v.r) { p.ball(156, y, 8, ink.plus, '+'); p.ball(170 + W + 12 + Math.sin(t * 2 + i) * 2, y, 8, ink.minus, '-'); } else { const q = p.acc(`q${i}`, I * (0.25 + rnd(i) * 0.12)); if (I > 0.05) p.electron(120 + ((q + rnd(i + 9)) % 1) * 400, y, 7); } }
    if (heat > 0.25) for (let i = 0; i < 9; i++) { const q = (t * 0.35 + rnd(i)) % 1; p.ring(230 + rnd(i + 5) * 250, B - 10 - q * (B - T - 25), 4 + q * 5, 4 + q * 5, { color: '#fff', w: 2.4 }); }
    p.text(v.r ? (I < 0.1 ? 'ოქსიდი იშლება' : 'დენი გადის, ჩნდება სითბო და აირი') : 'ოქსიდი დენს არ ატარებს: კონდენსატორი დამუხტულია', 320, 250, { bold: true, color: v.r ? ink.plus : ink.green, size: 17 }); p.text(`ოქსიდის სისქე: ${W < 26 ? 'ძალიან თხელი' : 'ნორმალური'}`, 320, 282, { size: 15 });
  },
  note: (v) => (v.r ? 'შებრუნებული ჩართვისას ქიმიური რეაქცია ოქსიდის შრეს შლის. იზოლატორი ქრება, დენი იზრდება, ელექტროლიტი დუღს და წნევის გამო კორპუსი სკდება.' : 'სწორი ჩართვისას ოქსიდის შრე თავისით აღდგება: გათხელებულ ადგილას სუსტი დენი ახალ ოქსიდს წარმოქმნის.'),
});

/* ---------- კონტაქტი ---------- */
const jumps = [5, 5.6, 7, 7.8, 8.9, 9.9, 10.4, 28];
/** შეკრულია თუ არა კონტაქტი t მილიწამზე. */
export const closed = (t: number) => { let n = 0; for (const j of jumps) if (t >= j) n++; return n % 2 === 1; };
export function bounce(rc: number, to = 40, h = 0.02) { const x: number[] = [], raw: number[] = [], soft: number[] = []; let u = 5, n = 0, m = 0; for (let t = 0; t <= to; t += h) { const c = closed(t), was = raw[raw.length - 1] ?? 5, old = u; u += ((c ? 0 : 5) - u) * (1 - Math.exp(-h / (c ? rc * 0.01 : rc))); raw.push(c ? 0 : 5); soft.push(u); x.push(t); if (was > 2.5 && c) n++; if (old > 2.5 && u <= 2.5) m++; } return { x, raw, soft, n, m }; }
const plain = bounce(1e-4), filtered = bounce(10);
export const ContactBounce = fig({
  h: 330, label: 'კონტაქტის ვიბრაცია დაჭერისას და ძაბვა გამოსავალზე', knobs: [{ key: 'f', label: 'კონდენსატორი', min: 0, max: 1, def: 0, options: ['არ არის', 'RC = 10 ms'] }],
  draw(p, _t, v) {
    p.store.q = ((p.store.q ?? 0) + p.dt * (p.store.q > 4 && p.store.q < 12 ? 2.2 : 8)) % 40; const q = p.store.q, on = closed(q), near = q > 4.4 && q < 28.4, gap = on ? 0 : near ? 9 : 34;
    p.rect(40, 214, 90, 16, '#8d9499', undefined, 3); p.ball(180, 214, 9, ink.copper); p.line(180, 222, 180, 262, { color: ink.copper, w: 5 }); p.line(60, 214, 60, 262, { color: ink.copper, w: 5 }); p.line(60, 206, 184, 205 - gap, { color: ink.text, w: 6 }); p.ball(180, 202 - gap, 9, ink.copper); if (q > 4 && q < 28) p.arrow(150, 80, 150, 150, { color: ink.green, w: 5 }); p.text(q > 4 && q < 28 ? 'თითი აჭერს' : 'აშვებულია', 120, 58, { bold: true, color: ink.text, size: 16 }); p.text(on ? 'შეკრულია' : 'გაწყვეტილია', 120, 288, { bold: true, color: on ? ink.green : ink.plus, size: 16 });
    const d = v.f ? filtered : plain, y = v.f ? d.soft : d.raw, X = (t: number) => 270 + t * 8.6, Y = (u: number) => 230 - u * 30; axes(p, 270, 230, 616, 66); p.line(270, Y(2.5), 616, Y(2.5), { color: ink.plus, dash: [5, 5], w: 1.5 }); p.text('5 V', 262, Y(5), { size: 14, align: 'right' }); p.text('0', 262, Y(0), { size: 14, align: 'right' }); for (const t of [0, 10, 20, 30, 40]) p.text(`${t}`, X(t), 247, { size: 14 }); p.text('დრო, ms', 443, 268, { size: 14 });
    const c: P2[] = [], g: P2[] = []; d.x.forEach((t, i) => { if (t <= q) c.push([X(t), Y(y[i])]); g.push([X(t), Y(d.raw[i])]); }); if (v.f) p.curve(g, { color: ink.line, w: 1.6 }); p.curve(c, { color: ink.green, w: 3 }); if (c.length) p.ball(...c[c.length - 1], 5.5, ink.green);
    p.text(`მიკროსქემა დაითვლის: ${v.f ? d.m : d.n}`, 443, 300, { bold: true, color: (v.f ? d.m : d.n) > 1 ? ink.plus : ink.green, size: 18 });
  },
  note: (v) => (v.f ? 'კონდენსატორი კონტაქტის ვიბრაციის მოკლე შუალედებში დამუხტვას ვერ ასწრებს, ამიტომ ძაბვა ზღვარს (წყვეტილი ხაზი) მხოლოდ ერთხელ კვეთს.' : 'ღილაკს ერთხელ დავაჭირეთ, კონტაქტი კი რამდენჯერმე შეიკრა და გაწყდა. წყვეტილი ხაზი ის ზღვარია, რომლის გადაკვეთასაც მიკროსქემა დაჭერად აღიქვამს. ვიბრაციის მონაკვეთი თვალსაჩინოებისთვის შენელებულია.'),
});
export const ButtonInside = fig({
  h: 300, label: 'ღილაკის აგებულება ჭრილში და ფეხების წყვილები ზემოდან', knobs: [{ key: 'd', label: 'დაჭერის ძალა', min: 0, max: 1, def: 0.2, show: (v) => (v > 0.6 ? 'ჩხაკუნი!' : v > 0.05 ? 'საკმარისი არ არის' : 'არ აჭერთ') }],
  draw(p, _t, v) {
    const on = v.d > 0.6, sag = p.ease('s', on ? 34 : v.d * 14, 14), top = 62 + sag * 0.8; p.rect(60, 100, 240, 108, '#3a4046', undefined, 8); p.rect(78, 112, 204, 84, '#eceff0', undefined, 4); p.rect(140, top, 80, 62, '#c62f2f', undefined, 5);
    const c: P2[] = []; for (let x = -76; x <= 76; x += 4) { const k = 1 - (x / 76) ** 2; c.push([180 + x, 186 - k * 48 + sag * k * k * 1.3]); } p.curve(c, { color: ink.copper, w: 5 }); p.rect(164, 184, 32, 9, ink.copper, undefined, 2); p.rect(88, 188, 24, 7, ink.copper, undefined, 0); p.rect(248, 188, 24, 7, ink.copper, undefined, 0);
    p.line(98, 195, 98, 246, { color: '#8d9499', w: 6 }); p.line(180, 195, 180, 246, { color: '#8d9499', w: 6 }); if (v.d > 0.02) p.arrow(180, 14, 180, 14 + v.d * 38, { color: ink.green, w: 5 }); p.text('ჭრილი', 180, 276, { size: 15 });
    if (on) { const s = p.acc('e', 0.35), path: P2[] = [[98, 246], [98, 190], [130, 166], [180, 178], [180, 246]]; flow(p, path, 9, s); }
    p.rect(420, 90, 120, 120, '#3a4046', undefined, 10); p.ball(480, 150, 32, ink.plus); for (const [x, y] of [[420, 112], [420, 188], [540, 112], [540, 188]] as P2[]) p.rect(x === 420 ? 380 : 540, y - 6, 40, 12, '#8d9499', undefined, 2);
    for (const x of [400, 560]) p.line(x, 112, x, 188, { color: on ? ink.green : x === 400 ? ink.plus : ink.minus, w: 5 }); if (on) p.line(400, 150, 560, 150, { color: ink.green, w: 5 }); p.text('1', 362, 150, { bold: true, color: ink.text, size: 20 }); p.text('2', 598, 150, { bold: true, color: ink.text, size: 20 }); p.text('ზემოდან', 480, 246, { size: 15 }); p.text(on ? 'ოთხივე ფეხი შეერთებულია' : 'ორი ცალკე წყვილი', 480, 276, { bold: true, color: on ? ink.green : ink.text, size: 16 });
  },
  note: 'დაჭერისას ლითონის გუმბათი უეცრად იღუნება და კონტაქტებს აერთებს. სწორედ ამ უეცარი გადასვლის გამო გვესმის ტკაცუნი. ერთ მხარეს მდებარე ორი ფეხი ყოველთვის ერთმანეთთან არის შეერთებული.',
});

/* ---------- ველის ტრანზისტორი ---------- */
const KP = 0.15, VT = 2.1;
export const drainCurrent = (g: number, d: number, vt = VT, k = KP) => { const on = g - vt; return on <= 0 ? 0 : d < on ? k * (on * d - (d * d) / 2) : (k / 2) * on * on; };
export const ChannelField = fig({
  h: 345, label: 'ველის ტრანზისტორის ჭრილი: ჩამკეტის ძაბვა არხს აჩენს', knobs: [{ key: 'g', label: 'ძაბვა ჩამკეტზე', min: 0, max: 5, step: 0.1, def: 3.5, show: (v) => `${v.toFixed(1)} V` }, { key: 'd', label: 'ძაბვა ჩამდენზე', min: 0, max: 5, step: 0.1, def: 1, show: (v) => `${v.toFixed(1)} V` }],
  draw(p, t, v) {
    const on = Math.max(0, v.g - VT), a = p.ease('a', on * 11, 8), b = p.ease('b', Math.max(0, on - v.d) * 11, 8), I = drainCurrent(v.g, v.d);
    p.rect(60, 130, 520, 150, '#f8e8e6', undefined, 6); p.rect(70, 130, 140, 62, '#dfe8f5', undefined, 4); p.rect(430, 130, 140, 62, '#dfe8f5', undefined, 4); p.rect(205, 118, 230, 12, ink.yellow, undefined, 0); p.rect(205, 88, 230, 30, '#a9b0b5', undefined, 3); p.rect(105, 106, 70, 24, ink.copper, undefined, 3); p.rect(465, 106, 70, 24, ink.copper, undefined, 3);
    if (a > 0.5) p.shape([[208, 130], [432, 130], [432, 130 + b], [208, 130 + a]], '#9fc0ec');
    p.text('სათავე, 0 V', 140, 88, { bold: true, color: ink.text, size: 15 }); p.text(`ჩამკეტი, ${v.g.toFixed(1)} V`, 320, 68, { bold: true, color: ink.text, size: 15 }); p.text(`ჩამდენი, ${v.d.toFixed(1)} V`, 516, 88, { bold: true, color: ink.text, size: 14 }); p.text('n', 88, 176, { bold: true, color: ink.minus, size: 19 }); p.text('n', 552, 176, { bold: true, color: ink.minus, size: 19 }); p.text('p', 88, 260, { bold: true, color: ink.plus, size: 19 });
    for (let i = 0; i < 6; i++) { if (v.g > i * 0.8 + 0.4) p.ball(228 + i * 37, 104, 7, ink.plus, '+'); } for (let i = 0; i < 12; i++) p.hole(222 + (i % 6) * 38 + (i > 5 ? 18 : 0), Math.min(264, 168 + (i > 5 ? 52 : 0) + v.g * 9 + Math.sin(t * 1.3 + i) * 3), 6.5);
    const s = p.acc('s', I > 0 ? 0.06 + Math.min(0.5, I * 1.4) : 0); for (let i = 0; i < 5; i++) { p.electron(100 + rnd(i) * 95, 144 + rnd(i + 7) * 36, 6); p.electron(446 + rnd(i + 3) * 90, 144 + rnd(i + 11) * 36, 6); }
    if (on > 0.05) for (let i = 0; i < 9; i++) { const k = (s + i / 9) % 1; p.electron(205 + k * 230, 131 + Math.max(4, (a + (b - a) * k) * 0.5), 5.5); }
    p.text(on <= 0 ? 'არხი არ არის, დენი ნულია' : v.d >= on ? 'არხი ბოლოში ვიწროვდება: დენი აღარ იზრდება' : 'არხი გახსნილია', 320, 304, { bold: true, color: on > 0 ? ink.green : ink.plus, size: 17 }); p.text(`დენი: ${I ? eng(I, 'A') : '0'}`, 320, 330, { bold: true, color: ink.text, size: 17 });
  },
  note: 'ჩამკეტსა და კრისტალს შორის იზოლატორის შრეა (ყვითელი). დადებითი ძაბვის დროს ჩამკეტი ხვრელებს განიზიდავს, ელექტრონებს კი იზიდავს. 2.1 V-ის ზემოთ ელექტრონებისგან არხი წარმოიქმნება (ლურჯი), რომელიც ორ n ტიპის არეს ერთმანეთთან აკავშირებს.',
});
export const MosCurves = fig({
  h: 340, still: true, label: 'ველის ტრანზისტორის გამოსავალი მახასიათებლები და დატვირთვის წრფე', knobs: [{ key: 'g', label: 'ძაბვა ჩამკეტზე', min: 1.5, max: 4.5, step: 0.1, def: 3, show: (v) => `${v.toFixed(1)} V` }],
  draw(p, _t, v) {
    const X = (u: number) => 80 + u * 72, Y = (i: number) => 270 - i * 880; axes(p, 80, 270, 450, 40); for (const u of [1, 2, 3, 4, 5]) p.text(`${u}`, X(u), 287, { size: 14 }); for (const i of [50, 100, 150, 200, 250]) { p.line(80, Y(i / 1e3), 445, Y(i / 1e3), { color: ink.line, w: 1 }); p.text(`${i}`, 70, Y(i / 1e3), { size: 14, align: 'right' }); } p.text('ძაბვა ტრანზისტორზე, V', 262, 312, { size: 15 }); p.text('დენი, mA', 80, 22, { size: 14 });
    const line = (g: number, s: { color: string; w: number }) => { const c: P2[] = []; for (let u = 0; u <= 5; u += 0.05) { const i = drainCurrent(g, u); if (i > 0.262) break; c.push([X(u), Y(i)]); } p.curve(c, s); }; for (const g of [2.5, 3, 3.5, 4]) line(g, { color: '#b8c9c2', w: 1.8 }); line(v.g, { color: ink.green, w: 4 }); p.line(X(0), Y(0.2), X(5), Y(0), { color: ink.orange, dash: [7, 5], w: 2.6 });
    let lo = 0, hi = 5; for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (drainCurrent(v.g, m) > (5 - m) / 25) hi = m; else lo = m; } const u = lo, i = (5 - u) / 25; p.ball(X(u), Y(i), 8, ink.plus);
    p.text(u > 4.95 ? 'ჩაკეტილია' : u < v.g - VT ? 'ბოლომდე ღიაა' : 'ნახევრად ღიაა', 546, 70, { bold: true, color: ink.text, size: 17 }); p.text(`U = ${u.toFixed(2)} V`, 546, 112, { size: 17 }); p.text(`I = ${Math.round(i * 1e3)} mA`, 546, 142, { size: 17 }); p.text(`სითბო ${Math.round(u * i * 1e3)} mW`, 546, 172, { bold: true, color: ink.plus, size: 17 }); p.text('წყვეტილი: 25 Ω', 546, 222, { size: 14, color: '#a35f17' }); p.text('დატვირთვა, 5 V', 546, 242, { size: 14, color: '#a35f17' });
  },
  note: 'წრედის სამუშაო წერტილი ტრანზისტორის მახასიათებლისა და დატვირთვის წრფის გადაკვეთაზე მდებარეობს. ყველაზე მეტი სითბო შუალედურ მდგომარეობაში გამოიყოფა, უკიდურეს მდგომარეობებში კი თითქმის არაფერი. ამიტომ ჩამრთველის როლში ტრანზისტორი ან სრულად ჩაკეტილი უნდა იყოს, ან სრულად გახსნილი.',
});

/* ---------- სამაკეტო დაფა ---------- */
export const BoardInside = fig({
  h: 345, still: true, label: 'სამაკეტო დაფის ხვრელები და მათ ქვეშ დამალული ზამბარები', knobs: [{ key: 'v', label: 'ხედი', min: 0, max: 1, def: 0, options: ['ზემოდან', 'პლასტმასის ქვეშ'] }, { key: 's', label: 'სად ვდებთ ფეხს', min: 0, max: 3, def: 0, options: ['a–e', 'f–j', '+ ზოლი', '− ზოლი'] }, { key: 'n', label: 'სვეტი', min: 1, max: 14, step: 1, def: 5 }],
  draw(p, _t, v) {
    const X = (i: number) => 74 + i * 38, rows: [number, number][] = [[34, 2], [56, 3], [96, 1], [118, 1], [140, 1], [162, 1], [184, 1], [222, 0], [244, 0], [266, 0], [288, 0], [310, 0]]; p.rect(30, 14, 580, 318, v.v ? '#e4e1d6' : '#f7f5ee', '#c9c4b2', 10); p.rect(40, 200, 560, 8, '#d8d3c3', undefined, 3); p.text('+', 46, 34, { bold: true, color: ink.plus }); p.text('−', 46, 56, { bold: true, color: ink.minus });
    const hit = (kind: number, i: number) => kind === v.s && (kind > 1 || i === v.n - 1); if (v.v) { for (let i = 0; i < 14; i++) for (const [k, y0, y1] of [[1, 96, 184], [0, 222, 310]] as const) p.rect(X(i) - 9, y0 - 11, 18, y1 - y0 + 22, hit(k, i) ? '#9ad6b4' : '#b9bfc3', '#8d9499', 4, 1); for (const [k, y] of [[2, 34], [3, 56]] as const) p.rect(62, y - 9, 520, 18, k === v.s ? '#9ad6b4' : '#b9bfc3', '#8d9499', 4, 1); }
    rows.forEach(([y, k]) => { for (let i = 0; i < 14; i++) { const h = hit(k, i); p.rect(X(i) - 6, y - 6, 12, 12, h ? ink.green : v.v ? '#5d666b' : '#3a4046', undefined, 2); } }); 'jihgf'.split('').forEach((c, i) => p.text(c, 52, 96 + i * 22, { size: 14 })); 'edcba'.split('').forEach((c, i) => p.text(c, 52, 222 + i * 22, { size: 14 }));
    const y = [310, 96, 34, 56][v.s]; p.ring(X(v.n - 1), y, 11, 11, { color: ink.orange, w: 4 });
  },
  note: (v) => (v.s < 2 ? 'ერთი სვეტის ხუთი ხვრელი ერთ ზამბარასთან არის დაკავშირებული. შუა ღარი სვეტს ორ ნაწილად ყოფს, რათა მიკროსქემის მოპირდაპირე ფეხები ერთმანეთს არ შეუერთდეს.' : 'კვების ზოლის მთელ სიგრძეზე ერთი ზამბარაა. ზოგიერთ დიდ დაფაზე ის შუაში გაწყვეტილია და ორივე ნახევარს კვება ცალ-ცალკე უნდა მიუერთო.'),
});
export const ClipGrip = fig({
  h: 290, label: 'ზამბარა ფეხს ორი მხრიდან აჭერს და დენი შეხების წერტილებში გადის', knobs: [{ key: 'i', label: 'დენი', min: 0, max: 3, step: 0.1, def: 0.5, show: (v) => eng(v, 'A') }, { key: 'w', label: 'ზამბარა', min: 0, max: 1, def: 0, options: ['ახალი, 20 mΩ', 'დაღლილი, 300 mΩ'] }],
  draw(p, t, v) {
    const R = v.w ? 0.3 : 0.02, P = v.i * v.i * R, hot = clamp(P / 1.2, 0, 1), g = v.w ? 15 : 10; p.rect(120, 40, 400, 26, '#f7f5ee', '#c9c4b2', 3); p.rect(300, 36, 40, 34, '#fff', undefined, 0); p.rect(310, 8, 20, 180, '#c9ccd0', '#8d9499', 4);
    for (const s of [-1, 1]) { const c: P2[] = []; for (let y = 84; y <= 230; y += 3) { const k = Math.exp(-(((y - 138) / 26) ** 2)); c.push([320 + s * (g + 32 - 32 * k), y]); } p.curve([...c, [320 + s * 40, 240], [320, 240]], { color: ink.copper, w: 7 }); p.glow(320 + s * g, 138, 40, '#ff5a1f', hot); p.ball(320 + s * g, 138, 4, hot > 0.4 ? ink.plus : ink.orange); }
    const q = p.acc('q', v.i * 0.22); if (v.i > 0) for (const s of [-1, 1]) flow(p, [[320, 14], [320, 130], [320 + s * g, 138], [320 + s * 34, 190], [320 + s * 40, 238]], 7, q, 5);
    p.text('ფეხი', 270, 18, { size: 15 }); p.text('შეხების წერტილი', 180, 138, { size: 15 }); p.text('ზამბარა', 440, 210, { size: 15 }); p.text(`დანაკარგი: ${eng(v.i * R, 'V')}`, 160, 268, { bold: true, color: ink.text, size: 17 }); p.text(`სითბო: ${eng(P, 'W')}`, 480, 268, { bold: true, color: P > 0.5 ? ink.plus : ink.text, size: 17 }); void t;
  },
  note: 'ლითონის ზედაპირები ერთმანეთს მხოლოდ რამდენიმე მცირე წერტილში ეხება. ვინაიდან მთელი დენი ამ წერტილებში გადის, კონტაქტს საკუთარი წინაღობა აქვს.',
});

/* ---------- ელემენტები ---------- */
const cells = [
  { name: 'AA', k: 1, cap: 2.5, y: [1.6, 1.42, 1.33, 1.27, 1.23, 1.19, 1.15, 1.1, 1.03, 0.93, 0.75], end: 0.9 }, { name: '9 V', k: 1, cap: 0.5, y: [9.5, 8.5, 8, 7.65, 7.4, 7.15, 6.9, 6.6, 6.2, 5.6, 4.6], end: 5.4 },
  { name: 'CR2032', k: 1, cap: 0.22, y: [3.2, 3, 2.97, 2.95, 2.93, 2.91, 2.88, 2.84, 2.77, 2.6, 2], end: 2 }, { name: 'ლითიუმ-იონი', k: 1, cap: 2.5, y: [4.2, 4.06, 3.95, 3.86, 3.78, 3.72, 3.68, 3.64, 3.58, 3.45, 3], end: 3 },
];
const level = (y: number[], q: number) => { const i = Math.min(9, Math.floor(q * 10)); return y[i] + (y[i + 1] - y[i]) * (q * 10 - i); };
export const DischargeCurve = fig({
  h: 330, still: true, label: 'ელემენტის ძაბვა დაცლის მიხედვით', knobs: [{ key: 'k', label: 'ელემენტი', min: 0, max: 3, def: 0, options: cells.map((c) => c.name) }, { key: 'q', label: 'დახარჯულია', min: 0, max: 100, step: 1, def: 40, show: (v) => `${v}%` }],
  draw(p, _t, v) {
    const c = cells[v.k], top = Math.ceil(c.y[0] * 1.1), X = (q: number) => 230 + q * 370, Y = (u: number) => 260 - (u / top) * 215, q = v.q / 100, u = level(c.y, q); const left = 1 - q; p.rect(78, 40, 34, 14, '#8d9499', undefined, 3); p.rect(55, 52, 80, 196, '#fff', ink.text, 10); p.rect(61, 58 + q * 184, 68, 184 * left, left > 0.3 ? '#7fc7a0' : '#e6a15a', undefined, 6); p.text(`${Math.round(left * 100)}%`, 95, 150, { bold: true, color: ink.text, size: 20 }); p.text(`${eng(c.cap * left, 'Ah')}`, 95, 276, { bold: true, color: ink.text, size: 17 });
    axes(p, 230, 260, 606, 40); for (let i = 0; i <= 4; i++) { const g = (top * i) / 4; if (i) p.line(230, Y(g), 604, Y(g), { color: ink.line, w: 1 }); p.text(`${Number(g.toFixed(2))}`, 222, Y(g), { size: 14, align: 'right' }); } for (const x of [0, 50, 100]) p.text(`${x}%`, X(x / 100), 277, { size: 14 }); p.text('დახარჯული ტევადობა', 415, 302, { size: 15 }); p.text('V', 230, 24, { size: 14 });
    p.line(230, Y(c.end), 604, Y(c.end), { color: ink.plus, dash: [6, 5], w: 1.6 }); const g: P2[] = []; for (let x = 0; x <= 1.0001; x += 0.02) g.push([X(x), Y(level(c.y, Math.min(1, x)))]); p.curve(g, { color: ink.green, w: 3.6 }); p.ball(X(q), Y(u), 7, ink.orange); p.text(`${u.toFixed(2)} V`, 560, 24, { bold: true, color: ink.text, size: 20 });
  },
  note: (v) => ['ტუტე ელემენტის ძაბვა დაცლისას თანდათან მცირდება, ამიტომ დარჩენილი ენერგიის შეფასება ვოლტმეტრითაც არის შესაძლებელი. წყვეტილი ხაზი დაცლილი ელემენტის ძაბვას აღნიშნავს.', 'მიმდევრობით ჩართული ექვსი ელემენტი ერთდროულად იცლება, ამიტომ ბატარეის ტევადობა ერთი მცირე ელემენტის ტევადობის ტოლია.', 'ძაბვა დაცლის თითქმის ბოლომდე 2.9–3 V-ის ფარგლებშია, შემდეგ კი მკვეთრად ეცემა. ამის გამო დაცლის წინასწარ შემჩნევა ვოლტმეტრით რთულია.', 'სრულად დამუხტული აკუმულატორის ძაბვა 4.2 V-ია. 3 V-ზე ქვემოთ დაცლა მას აზიანებს, ამიტომ დაცვის სქემა ამ დროს დენს წყვეტს.'][v.k],
});
export const PulseLoad = fig({
  h: 320, label: 'ღილაკიანი ელემენტი მოკლე იმპულსური დატვირთვით', knobs: [{ key: 'c', label: 'პარალელურად', min: 0, max: 1, def: 0, options: ['არაფერი', '220 µF კონდენსატორი'] }],
  draw(p, _t, v) {
    const s = p.store; if (s.m !== v.c) Object.assign(s, { m: v.c, t: 0, u: 3, h: [] }); const N = 20, dt = p.dt * 12; let i = 0; for (let k = 0; k < N; k++) { s.t += dt / N; const q = s.t % 30; i = q > 6 && q < 8 ? 0.03 : 0; const goal = 3 - i * 30; s.u = v.c ? s.u + (goal - s.u) * (1 - Math.exp(-dt / N / 6.6)) : goal; } if (p.dt) { s.h.push([s.t, s.u, i]); while (s.h.length && s.h[0][0] < s.t - 60) s.h.shift(); }
    const X = (t: number) => 610 - (s.t - t) * 8.6, U = (u: number) => 170 - (u - 1.9) * 105; p.line(90, 170, 612, 170, { color: ink.soft }); for (const u of [2, 2.5, 3]) { p.line(90, U(u), 612, U(u), { color: ink.line, w: 1 }); p.text(`${u} V`, 80, U(u), { size: 14, align: 'right' }); } p.line(90, U(2.2), 612, U(2.2), { color: ink.plus, dash: [6, 5], w: 1.8 }); p.text('ამის ქვემოთ მიკროსქემა ითიშება', 350, 186, { size: 14, color: ink.plus });
    p.curve(s.h.map(([t, u]: number[]) => [X(t), U(u)] as P2), { color: ink.green, w: 3.2 }); p.curve(s.h.map(([t, , a]: number[]) => [X(t), 268 - a * 1500] as P2), { color: ink.orange, w: 3 }); p.text('30 mA', 80, 223, { size: 14, align: 'right' }); p.text('0', 80, 268, { size: 14, align: 'right' }); p.text('ძაბვა', 60, 34, { bold: true, color: ink.green, size: 15 }); p.text('დენი', 60, 246, { bold: true, color: '#a35f17', size: 15 });
    p.text(v.c ? 'იმპულსს კონდენსატორი კვებავს' : '3 V − 30 mA · 30 Ω = 2.1 V', 350, 300, { bold: true, color: v.c ? ink.green : ink.plus, size: 17 });
  },
  note: 'რადიომოდული მონაცემებს 2 ms-ის განმავლობაში აგზავნის და ამ დროს 30 mA დენს მოიხმარს. ნახევრად დაცლილი CR2032 ელემენტის შიდა წინაღობა კი დაახლოებით 30 Ω-ია.',
});
export const LithiumRock = fig({
  h: 330, label: 'ლითიუმის იონები გრაფიტსა და ოქსიდს შორის მოძრაობს', knobs: [{ key: 'm', label: 'რეჟიმი', min: 0, max: 1, def: 1, options: ['დამუხტვა', 'განმუხტვა'] }],
  draw(p, t, v) {
    const s = (p.store.s = clamp((p.store.s ?? 0.75) + p.dt * (v.m ? -0.09 : 0.09), 0, 1)), done = v.m ? s <= 0 : s >= 1; for (let i = 0; i < 5; i++) { p.line(90, 118 + i * 36, 230, 118 + i * 36, { color: '#4b5257', w: 6 }); p.line(410, 118 + i * 36, 550, 118 + i * 36, { color: ink.purple, w: 6 }); } p.rect(60, 104, 22, 172, ink.copper, undefined, 3); p.rect(558, 104, 22, 172, '#c9ccd0', undefined, 3); p.line(320, 104, 320, 276, { color: ink.soft, dash: [4, 7], w: 3 });
    const N = 16; for (let i = 0; i < N; i++) { const k = clamp(s * (N + 4) - i, 0, 4) / 4, row = i % 4, col = Math.floor(i / 4), y = 136 + row * 36, x0 = 432 + col * 32, x1 = 208 - col * 32, x = x0 + (x1 - x0) * k; p.ball(x, y + (k > 0 && k < 1 ? Math.sin(t * 4 + i) * 4 : 0), 8, ink.green, '+'); }
    const path: P2[] = [[71, 104], [71, 50], [569, 50], [569, 104]], q = p.acc('q', done ? 0 : v.m ? 0.12 : -0.12); p.curve(path, { color: ink.copper, w: 4 }); flow(p, path, 14, q, 6); p.rect(256, 30, 128, 40, '#fff', ink.text, 8); p.text(v.m ? 'დატვირთვა' : 'დამტენი', 320, 51, { bold: true, color: ink.text, size: 16 });
    p.text('გრაფიტი', 160, 298, { bold: true, color: ink.text, size: 16 }); p.text('−', 38, 190, { bold: true, color: ink.minus, size: 26 }); p.text('ლითონის ოქსიდი', 480, 298, { bold: true, color: ink.text, size: 16 }); p.text('+', 602, 190, { bold: true, color: ink.plus, size: 26 }); p.text('მემბრანა', 320, 298, { size: 14 }); p.text(`მუხტი: ${Math.round(s * 100)}%`, 320, 90, { bold: true, color: s < 0.15 ? ink.plus : ink.green, size: 17 });
  },
  note: (v) => (v.m ? 'განმუხტვისას იონები ელექტროლიტში ოქსიდის მიმართულებით მოძრაობს. მემბრანა ელექტრონებს არ ატარებს, ამიტომ ისინი გარე წრედში გადის და დატვირთვას ენერგიას გადასცემს.' : 'დამუხტვისას პროცესი საპირისპირო მიმართულებით მიმდინარეობს: დამტენი ელექტრონებს გრაფიტისკენ ამოძრავებს და იონებიც იქ ბრუნდება.'),
});

/* ---------- კვების ბლოკი ---------- */
export const PsuChain = fig({
  h: 350, label: 'კვების ბლოკის ოთხი საფეხური და ძაბვის ფორმა თითოეულის შემდეგ', knobs: [{ key: 'i', label: 'დატვირთვის დენი', min: 0, max: 1, step: 0.05, def: 0.4, show: (v) => eng(v, 'A') }],
  draw(p, _t, v) {
    const s = p.acc('s', 2.2), A = 12, rip = v.i * 2.4, col = (i: number) => 14 + i * 157, names = ['ტრანსფორმატორი', 'დიოდური ხიდი', 'კონდენსატორი', 'რეგულატორი'], sub = ['ძაბვის შემცირება', 'ძაბვის გამართვა', 'პულსაციის შემცირება', 'სტაბილური 5 V'];
    const wave = (i: number, x: number) => { const a = x / 11 + s; if (i === 0) return A * Math.sin(a); const r = Math.max(0, Math.abs(A * Math.sin(a)) - 1.4); if (i === 1) return r; if (i === 3) return 5; const d = (((a - Math.PI / 2) % Math.PI) + Math.PI) % Math.PI; return Math.max(r, A - 1.4 - (d / Math.PI) * rip); };
    for (let i = 0; i < 4; i++) { const x0 = col(i); p.rect(x0, 26, 141, 146, '#fff', ink.line, 6, 1.5); const z = 99; p.line(x0 + 6, z, x0 + 135, z, { color: ink.line, w: 1.5 }); const c: P2[] = []; for (let x = 6; x <= 135; x += 1.5) c.push([x0 + x, z - wave(i, x) * 5]); p.curve(c, { color: [ink.plus, ink.orange, ink.purple, ink.green][i], w: 3 }); p.rect(x0, 186, 141, 40, i === 3 && v.i > 0.6 ? '#f6d2c2' : ink.pale, undefined, 6); p.text(names[i], x0 + 70, 206, { bold: true, color: ink.text, size: i ? 14 : 12.5 }); p.text(sub[i], x0 + 70, 244, { size: 13 }); if (i < 3) p.arrow(x0 + 142, 206, x0 + 156, 206, { color: ink.soft, w: 2 }); }
    const mean = A - 1.4 - rip / 2, P = (mean - 5) * v.i; p.text(`პულსაცია კონდენსატორზე: ${rip.toFixed(1)} V`, 170, 286, { bold: true, color: ink.purple, size: 16 }); p.text(`გამოყოფილი სითბო: ${P.toFixed(1)} W`, 470, 286, { bold: true, color: P > 3 ? ink.plus : ink.text, size: 16 }); p.text(`დატვირთვის სიმძლავრე: ${(5 * v.i).toFixed(1)} W`, 320, 322, { size: 16 });
  },
  note: 'რაც მეტია დატვირთვის დენი, მით მეტად განიმუხტება კონდენსატორი ძაბვის ორ პიკს შორის და, შესაბამისად, მით მეტია პულსაცია. რეგულატორი პულსაციას აშორებს, შესავალი და გამოსავალი ძაბვების სხვაობა კი მასზე ეცემა და სითბოდ გარდაიქმნება.',
});
export const CvCc = fig({
  h: 345, still: true, label: 'კვების ბლოკის ძაბვა და დენი სხვადასხვა დატვირთვაზე', knobs: [{ key: 'r', label: 'დატვირთვა', min: 0, max: 2.5, step: 0.02, def: 1.7, show: (v) => eng(Number((10 ** v).toPrecision(2)), 'Ω') }, { key: 'l', label: 'დენის შეზღუდვა', min: 0.05, max: 0.5, step: 0.01, def: 0.2, show: (v) => eng(v, 'A') }],
  draw(p, _t, v) {
    const R = Number((10 ** v.r).toPrecision(2)), X = (i: number) => 80 + i * 620, Y = (u: number) => 280 - u * 40, cc = 5 / R > v.l, I = cc ? v.l : 5 / R, U = I * R; p.rect(80, Y(5), X(v.l) - 80, 200, ink.pale, undefined, 0); axes(p, 80, 280, 420, 48); for (const u of [1, 2, 3, 4, 5]) p.text(`${u}`, 70, Y(u), { size: 14, align: 'right' }); for (const i of [0.1, 0.2, 0.3, 0.4, 0.5]) p.text(`${i}`, X(i), 297, { size: 14 }); p.text('ძაბვა, V', 80, 30, { size: 14 }); p.text('დენი, A', 390, 322, { size: 14 });
    p.curve([[80, Y(5)], [X(v.l), Y(5)], [X(v.l), 280]], { color: ink.green, w: 4 }); const m = Math.min(5.6 / R, 0.54); p.line(80, 280, X(m), Y(m * R), { color: ink.orange, dash: [7, 5], w: 2.8 }); p.ball(X(I), Y(U), 9, ink.plus);
    p.rect(450, 54, 170, 52, cc ? '#f6d2c2' : '#cfe9db', undefined, 8); p.text(cc ? 'CC: დენი' : 'CV: ძაბვა', 535, 71, { bold: true, color: ink.text, size: 17 }); p.text('უცვლელია', 535, 93, { size: 14 }); p.text(`${U.toFixed(2)} V`, 535, 146, { bold: true, color: ink.text, size: 26 }); p.text(`${eng(I, 'A')}`, 535, 184, { bold: true, color: ink.text, size: 26 }); p.text('წყვეტილი: დატვირთვა', 535, 236, { size: 14, color: '#a35f17' }); p.text('მწვანე: კვების ბლოკი', 535, 260, { size: 14, color: ink.green });
  },
  note: 'წრედის სამუშაო წერტილი დატვირთვის წრფისა და კვების ბლოკის მახასიათებლის გადაკვეთაზე მდებარეობს. თუ დატვირთვის წინაღობა დიდია, ეს წერტილი ჰორიზონტალურ მონაკვეთზეა (CV), თუ მცირეა, ვერტიკალურზე (CC).',
});

/* ---------- გენერატორი ---------- */
export const Dds = fig({
  h: 345, label: 'სიგნალის აწყობა ცხრილიდან: ფაზის ისარი, საფეხურები და ფილტრი', knobs: [{ key: 'm', label: 'ბიჯი M', min: 1, max: 6, step: 1, def: 2 }, { key: 'b', label: 'გარდამქმნელის ბიტები', min: 2, max: 8, step: 1, def: 4 }],
  draw(p, _t, v) {
    const s = p.store, L = 2 ** (v.b - 1) - 0.5; if (s.k !== v.m) Object.assign(s, { k: v.m, h: [], n: 0, a: 0 }); s.a += p.dt * 12; while (s.a > 1) { s.a -= 1; s.n++; s.h.push(s.n * v.m); if (s.h.length > 44) s.h.shift(); } const at = (n: number) => (n / 32) * 2 * Math.PI, q = (n: number) => (Math.floor(Math.sin(at(n)) * L + 1e-6) + 0.5) / L, now = s.n * v.m, cx = 120, cy = 160, R = 86;
    p.ring(cx, cy, R, R, { color: ink.line, w: 2 }); for (let i = 0; i < 32; i++) { const a = at(i), h = i % v.m === 0; p.ball(cx + Math.cos(a) * R, cy - Math.sin(a) * R, h ? 5 : 3, h ? ink.green : '#c4cfca'); } p.arrow(cx, cy, cx + Math.cos(at(now)) * (R - 8), cy - Math.sin(at(now)) * (R - 8), { color: ink.orange, w: 4 }); p.text('ფაზა', cx, 44, { bold: true, color: ink.text, size: 16 });
    const X0 = 250, W = 360, dx = W / 44; p.line(X0, cy, X0 + W, cy, { color: ink.line, w: 1.5 }); const st: P2[] = [], sm: P2[] = [], off = 44 - s.h.length; s.h.forEach((n: number, i: number) => { const x = X0 + (off + i) * dx; st.push([x, cy - q(n) * 80], [x + dx, cy - q(n) * 80]); }); if (s.h.length) for (let i = 0; i <= s.h.length; i += 0.25) sm.push([X0 + (off + i) * dx, cy - Math.sin(at(s.h[0] + (i - 0.5) * v.m)) * 80]); p.curve(sm, { color: ink.green, w: 2, dash: [6, 5] }); p.curve(st, { color: ink.orange, w: 3 }); p.text('გამოსავალი', X0 + W / 2, 44, { bold: true, color: ink.text, size: 16 });
    p.text(`f = ${v.m}/32 · fₜ`, cx, 288, { bold: true, color: ink.text, size: 19 }); p.text(`${2 ** v.b} შესაძლო დონე`, X0 + W / 2, 288, { bold: true, color: ink.text, size: 17 }); p.text('ნარინჯისფერი: გარდამქმნელი, მწვანე: ფილტრის შემდეგ', X0 + W / 2 - 60, 322, { size: 14 });
  },
  note: 'ყოველ ტაქტზე ისარი M წერტილით გადაინაცვლებს და შესაბამისი წერტილის სიმაღლე გამოსავალ ძაბვად გარდაიქმნება. დიდი ბიჯის შემთხვევაში ისარი სრულ წრეს უფრო სწრაფად გადის, ამიტომ სიხშირე მეტია.',
});

/* ---------- მულტიმეტრი ---------- */
export const DualSlope = fig({
  h: 340, label: 'ორმაგი ინტეგრირება: უცნობი ძაბვა დროდ იქცევა', knobs: [{ key: 'u', label: 'გასაზომი ძაბვა', min: 10, max: 199, step: 1, def: 120, show: (v) => `${v} mV` }],
  draw(p, _t, v) {
    const q = (p.store.q = ((p.store.q ?? 0) + p.dt * 0.62) % 3.2), k = v.u / 200, X = (t: number) => 60 + t * 175, Y = (u: number) => 240 - u * 175, shape = (t: number) => (t < 1 ? k * t : Math.max(0, k - (t - 1) * 0.72)), end = 1 + k / 0.72;
    axes(p, 60, 240, 480, 48); p.rect(X(0), 48, X(1) - X(0), 192, '#fbeee0', undefined, 0); p.rect(X(1), 48, X(Math.min(end, 2.4)) - X(1), 192, ink.pale, undefined, 0); p.text('უცნობი ძაბვა', X(0.5), 32, { bold: true, color: '#a35f17', size: 14 }); p.text('ცნობილი ძაბვა', X(1.62), 32, { bold: true, color: ink.green, size: 14 });
    const c: P2[] = []; for (let t = 0; t <= Math.min(q, end, 2.4); t += 0.01) c.push([X(t), Y(shape(t))]); p.curve(c, { color: ink.purple, w: 4 }); if (c.length) p.ball(...c[c.length - 1], 7, ink.purple); p.text('100 ms, ყოველთვის', X(0.5), 262, { size: 14 }); p.text('დრო იზომება', X(1.62), 262, { size: 14 }); p.text('კონდენსატორის ძაბვა', 270, 296, { size: 15, color: ink.purple });
    const n = q < 1 ? 0 : Math.min(v.u, ((q - 1) * 0.72 * 200)); p.rect(496, 100, 130, 62, '#c9d6bf', ink.text, 8); p.text(n.toFixed(1), 612, 132, { bold: true, color: '#16210f', align: 'right', size: 28 }); p.text(q < 1 ? 'იმუხტება' : n < v.u ? 'ითვლის' : 'მზადაა', 561, 186, { bold: true, color: ink.text, size: 16 }); p.text('mV', 561, 82, { size: 15 });
  },
  note: 'პირველ ეტაპზე კონდენსატორი უცნობი ძაბვით იმუხტება და ამას ყოველთვის ერთნაირი დრო ეთმობა. მეორე ეტაპზე ის ცნობილი ძაბვით განიმუხტება. რაც მეტია უცნობი ძაბვა, მით უფრო დიდხანს გრძელდება განმუხტვა და მით მეტ იმპულსს ითვლის მთვლელი.',
});
export const MeterModes = fig({
  h: 330, label: 'მულტიმეტრის შიდა გზა ძაბვის, დენისა და წინაღობის გაზომვისას', knobs: [{ key: 'm', label: 'რეჟიმი', min: 0, max: 2, def: 0, options: ['ძაბვა', 'დენი', 'წინაღობა'] }],
  draw(p, _t, v) {
    p.rect(250, 24, 366, 236, '#fbf7ea', '#b79d5e', 12); p.text('მულტიმეტრი', 433, 44, { bold: true, color: ink.text, size: 15 }); p.rect(476, 112, 128, 62, '#c9d6bf', ink.text, 8); p.text('0–200 mV', 540, 132, { size: 14, color: '#16210f' }); p.text('გარდამქმნელი', 540, 154, { size: 14, color: '#16210f' }); const wire = (...q: P2[]) => p.curve(q, { color: ink.text, w: 3 }), s = p.acc('s', [0.03, 0.2, 0.08][v.m]), r = (x: number, y: number, t: string, side = 1) => { p.rect(x - 11, y - 27, 22, 54, '#fff', ink.text, 2, 2.5); p.text(t, x + side * 22, y, { bold: true, color: ink.text, size: 15, align: side > 0 ? 'left' : 'right' }); };
    const L = 70; wire([L, 142], [L, 74], [340, 74], [340, 80]); wire([340, 238], [L, 238], [L, 142]); wire([482, 142], [420, 142], [420, 142]);
    let path: P2[]; if (v.m === 0) { r(340, 107, '9.9 MΩ'); wire([340, 134], [340, 150]); wire([340, 142], [482, 142]); r(340, 177, '100 kΩ'); wire([340, 204], [340, 238]); p.rect(L - 30, 116, 60, 52, '#fff', ink.text, 6); p.text('? V', L, 142, { bold: true, color: ink.text, size: 17 }); path = [[L, 74], [340, 74], [340, 238], [L, 238]]; }
    else if (v.m === 1) { wire([340, 80], [340, 130]); r(340, 156, '0.1 Ω'); wire([340, 183], [340, 238]); wire([340, 118], [482, 118]); p.rect(L - 38, 116, 76, 52, '#fff', ink.text, 6); p.text('წრედი', L, 142, { bold: true, color: ink.text, size: 15 }); path = [[L, 74], [340, 74], [340, 238], [L, 238]]; }
    else { wire([340, 80], [340, 238]); p.ball(340, 160, 26, '#fff'); p.ring(340, 160, 26, 26, { color: ink.text, w: 2.5 }); p.arrow(340, 176, 340, 144, { color: ink.green, w: 3 }); p.text('1 mA', 372, 186, { bold: true, color: ink.green, size: 15, align: 'left' }); wire([340, 118], [482, 118]); p.rect(L - 11, 115, 22, 54, '#fff', ink.text, 2, 2.5); p.text('R', L - 26, 142, { bold: true, color: ink.text, size: 17 }); path = [[340, 74], [L, 74], [L, 238], [340, 238]]; }
    wire([482, 166], [440, 166], [440, 238], [340, 238]); const all = [...path, path[0]] as P2[]; for (let i = 0; i < (v.m ? 14 : 6); i++) { const [x, y] = Pen.on(all, i / (v.m ? 14 : 6) + s); if (x > L + 1 || Math.abs(y - 142) > 32) p.ball(x, y, 4.5, ink.orange); }
    p.text(['ძაბვა ასჯერ იყოფა. დენი თითქმის არ მიდის.', 'მთელი დენი ხელსაწყოში გადის: U = I · 0.1 Ω', 'დენი ცნობილია, ამიტომ R = U/1 mA'][v.m], 320, 296, { bold: true, color: ink.text, size: 17 });
  },
  note: 'სამივე რეჟიმი ერთსა და იმავე გარდამქმნელს იყენებს. გადამრთველი მხოლოდ იმას ცვლის, რა გზით გარდაიქმნება გასაზომი სიდიდე მცირე ძაბვად. ნარინჯისფერი წერტილები დენის მიმართულებას გვიჩვენებს.',
});

/* ---------- ოსცილოსკოპი ---------- */
const screen = (p: Pen, x: number, y: number, w: number, h: number) => { p.rect(x, y, w, h, '#0f1d18', undefined, 8); for (let i = 1; i < 10; i++) p.line(x + (w * i) / 10, y + 4, x + (w * i) / 10, y + h - 4, { color: '#24392f', w: 1 }); for (let i = 1; i < 6; i++) p.line(x + 4, y + (h * i) / 6, x + w - 4, y + (h * i) / 6, { color: i === 3 ? '#5d8073' : '#24392f', w: 1 }); };
export const TriggerDemo = fig({
  h: 330, label: 'ოსცილოსკოპის ეკრანი სინქრონიზაციით და მის გარეშე', knobs: [{ key: 'on', label: 'სინქრონიზაცია', min: 0, max: 1, def: 0, options: ['გამორთული', 'ჩართული'] }, { key: 'l', label: 'დონე', min: -1.4, max: 1.4, step: 0.05, def: 0.5, show: (v) => `${v.toFixed(2)} V` }],
  draw(p, _t, v) {
    const s = p.store; s.w = (s.w ?? 0) + p.dt; if (s.w > 0.14 || s.a === undefined) { s.w = 0; s.old = s.a; s.a = rnd((s.n = (s.n ?? 0) + 1)) * 2 * Math.PI; } const ok = v.on && Math.abs(v.l) < 1, X = 40, W = 560, T = 20, H = 230, mid = T + H / 2; screen(p, X, T, W, H);
    const run = (a: number, alpha: number) => { const c: P2[] = []; for (let x = 0; x <= W; x += 3) c.push([X + x, mid - Math.sin(x / 34 + a) * 76.7]); p.curve(c, { color: '#5ff0a8', w: 3, alpha }); }; if (ok) run(Math.asin(v.l), 1); else { run(s.a, 1); if (s.old !== undefined) run(s.old, 0.4); }
    if (v.on) { p.line(X + 4, mid - v.l * 76.7, X + W - 4, mid - v.l * 76.7, { color: '#ffb454', dash: [6, 6], w: 1.8 }); if (ok) p.ball(X, mid - v.l * 76.7, 7, '#ffb454'); }
    p.text(ok ? 'ყოველი კადრი იმავე წერტილიდან იწყება' : v.on ? 'სიგნალი ამ დონეს ვერ აღწევს' : 'კადრი შემთხვევით მომენტში იწყება', 320, 282, { bold: true, color: ok ? ink.green : ink.plus, size: 18 });
  },
  note: 'ოსცილოსკოპი ეკრანზე გამოსახულებას წამში ათობითჯერ აახლებს. თუ ყოველი კადრი სხვადასხვა ადგილიდან იწყება, სურათი არასტაბილურია. სინქრონიზაციის დროს ხელსაწყო იცდის, სანამ სიგნალი არჩეულ დონეს გადაკვეთს, და გამოსახულებას მხოლოდ ამის შემდეგ იწყებს.',
});
export const Aliasing = fig({
  h: 330, still: true, label: 'სინჯები და მოჩვენებითი დაბალი სიხშირე', knobs: [{ key: 'f', label: 'სიგნალის სიხშირე', min: 0.5, max: 11, step: 0.1, def: 2, show: (v) => `${v.toFixed(1)} kHz` }],
  draw(p, _t, v) {
    const X = (t: number) => 40 + t * 280, T = 20, H = 200, mid = T + H / 2, fs = 10, k = Math.round(v.f / fs), fa = v.f - k * fs; screen(p, 40, T, 560, H); const wave = (f: number) => { const c: P2[] = []; for (let t = 0; t <= 2; t += 0.004) c.push([X(t), mid - Math.sin(2 * Math.PI * f * t + 0.5) * 78]); return c; }; p.curve(wave(v.f), { color: '#7d968b', w: 1.6 }); p.curve(wave(fa), { color: '#ffb454', w: 3 }); for (let i = 0; i <= 20; i++) p.ball(X(i / fs), mid - Math.sin((2 * Math.PI * v.f * i) / fs + 0.5) * 78, 5.5, '#5ff0a8');
    p.text(`სინჯები: ${fs} kHz`, 130, 246, { size: 15, color: ink.green, bold: true }); p.text(`ეკრანზე ჩანს: ${Math.abs(fa).toFixed(1)} kHz`, 440, 246, { size: 17, color: ink.text, bold: true }); p.text(v.f <= fs / 2 ? 'სინჯები საკმარისია, სურათი სწორია' : 'სურათი გვატყუებს!', 320, 288, { bold: true, color: v.f <= fs / 2 ? ink.green : ink.plus, size: 18 });
  },
  note: 'ოსცილოსკოპი სიგნალს მხოლოდ მწვანე წერტილებში ზომავს, ნარინჯისფერი წირი კი ამ წერტილებზე გავლებული ყველაზე დაბალი სიხშირის ტალღაა. 5 kHz-ის ზემოთ ერთსა და იმავე წერტილებზე ორი სხვადასხვა ტალღა გადის და ხელსაწყო დაბალი სიხშირის ტალღას გვიჩვენებს.',
});

/* ---------- როგორ ითვლის პროგრამა ---------- */
export const NodeBalance = fig({
  h: 335, still: true, label: 'კვანძის ძაბვის პოვნა: შემომავალი და გამავალი დენი უნდა გაუტოლდეს', knobs: [{ key: 'u', label: 'ვივარაუდოთ, რომ კვანძის ძაბვაა', min: 0, max: 5, step: 0.01, def: 1.5, show: (v) => `${v.toFixed(2)} V` }],
  draw(p, _t, v) {
    const a = 5 - v.u, b = v.u / 2, c = v.u / 3, d = a - b - c, ok = Math.abs(d) < 0.03, wire = (...q: P2[]) => p.curve(q, { color: ink.text, w: 3 }), box = (x: number, y: number, t: string, flat = false) => { if (flat) p.rect(x - 32, y - 13, 64, 26, '#fff', ink.text, 2, 2.5); else p.rect(x - 13, y - 32, 26, 64, '#fff', ink.text, 2, 2.5); p.text(t, flat ? x : x + 22, flat ? y - 30 : y + 14, { bold: true, color: ink.text, size: 16, align: flat ? 'center' : 'left' }); };
    wire([50, 90], [148, 90]); box(180, 90, '1 kΩ', true); wire([212, 90], [440, 90], [440, 138]); wire([290, 90], [290, 138]); box(290, 170, '2 kΩ'); box(440, 170, '3 kΩ'); wire([290, 202], [290, 240]); wire([440, 202], [440, 240]); wire([270, 240], [460, 240]); p.text('0 V', 365, 258, { size: 15 }); p.ball(50, 90, 7, ink.plus); p.text('5 V', 50, 66, { bold: true, color: ink.plus, size: 17 }); p.ball(290, 90, 9, ok ? ink.green : ink.orange); p.text(`${v.u.toFixed(2)} V`, 290, 60, { bold: true, color: ok ? ink.green : '#a35f17', size: 20 });
    const ar = (x1: number, y1: number, x2: number, y2: number, i: number, color: string) => { if (i > 0.02) p.arrow(x1, y1, x2, y2, { color, w: 2 + i * 1.6 }); }; ar(222, 112, 272, 112, a, ink.plus); ar(262, 112 + 36, 262, 112 + 84, b, ink.minus); ar(412, 148, 412, 196, c, ink.minus); p.text(`${a.toFixed(2)} mA`, 212, 134, { size: 15, color: ink.plus, bold: true }); p.text(`${b.toFixed(2)} mA`, 252, 216, { size: 15, color: ink.minus, bold: true, align: 'right' }); p.text(`${c.toFixed(2)} mA`, 402, 216, { size: 15, color: ink.minus, bold: true, align: 'right' });
    p.text('შემოდის', 556, 70, { size: 15 }); p.text(a.toFixed(2), 556, 94, { bold: true, color: ink.plus, size: 21 }); p.text('გადის', 556, 134, { size: 15 }); p.text((b + c).toFixed(2), 556, 158, { bold: true, color: ink.minus, size: 21 }); p.text(ok ? 'დაბალანსებულია: ეს არის პასუხი' : d > 0 ? `ზედმეტია ${d.toFixed(2)} mA: ძაბვა უნდა გაიზარდოს` : `აკლია ${(-d).toFixed(2)} mA: ძაბვა უნდა შემცირდეს`, 320, 300, { bold: true, color: ok ? ink.green : ink.plus, size: 18 });
  },
  note: 'კირხჰოფის პირველი კანონი კვანძის ძაბვის მხოლოდ ერთი მნიშვნელობისთვის სრულდება. სცადე ამ ძაბვის პოვნა სახელურის საშუალებით. პროგრამა იმავე პასუხს განტოლების ამოხსნით პირდაპირ იღებს.',
});
const IS = 2.5e-9, NV = 1.75 * 0.02585;
export const newton = (steps: number, u0 = 0.76, U = 5, R = 330) => { const list = [u0]; for (let k = 0; k < steps; k++) { const u = list[k], i = IS * (Math.exp(u / NV) - 1), g = (i + IS) / NV; list.push((U / R - i + g * u) / (g + 1 / R)); } return list; };
export const NewtonDiode = fig({
  h: 345, still: true, label: 'ნიუტონის მეთოდი დიოდის წრედში: მრუდი ყოველ ნაბიჯზე მხებით იცვლება', knobs: [{ key: 'k', label: 'ნაბიჯი', min: 0, max: 5, step: 1, def: 0 }],
  draw(p, _t, v) {
    const X = (u: number) => 80 + (u - 0.55) * 1500, Y = (i: number) => 280 - i * 4300, f = (u: number) => IS * (Math.exp(u / NV) - 1), all = newton(v.k + 1), u = all[v.k], i = f(u), g = (i + IS) / NV, next = all[v.k + 1]; axes(p, 80, 280, 420, 40); for (const q of [0.55, 0.6, 0.65, 0.7, 0.75]) p.text(`${q}`, X(q), 297, { size: 14 }); for (const q of [10, 20, 30, 40, 50]) p.text(`${q}`, 70, Y(q / 1e3), { size: 14, align: 'right' }); p.text('ძაბვა დიოდზე, V', 250, 322, { size: 14 }); p.text('დენი, mA', 80, 22, { size: 14 });
    const c: P2[] = []; for (let q = 0.55; q < 0.78; q += 0.002) if (f(q) < 0.056) c.push([X(q), Y(f(q))]); p.curve(c, { color: ink.green, w: 3.5 }); p.line(X(0.55), Y((5 - 0.55) / 330), X(0.775), Y((5 - 0.775) / 330), { color: ink.orange, dash: [7, 5], w: 2.6 }); const x0 = Math.max(0.55, u - i / g), x1 = Math.min(0.775, u + 0.012); p.line(X(x0), Y(i + g * (x0 - u)), X(x1), Y(Math.min(0.056, i + g * (x1 - u))), { color: ink.purple, w: 2.4 }); p.ball(X(u), Y(i), 7, ink.purple); p.ball(X(next), Y((5 - next) / 330), 6, ink.plus);
    p.text(`ნაბიჯი ${v.k}`, 528, 60, { bold: true, color: ink.text, size: 18 }); p.text(`U = ${u.toFixed(4)} V`, 528, 94, { bold: true, color: ink.purple, size: 17 }); p.text('შემდეგი ვარაუდი:', 528, 134, { size: 15 }); p.text(`${next.toFixed(4)} V`, 528, 158, { bold: true, color: ink.plus, size: 17 }); p.text('ცვლილება:', 528, 198, { size: 15 }); p.text(Math.abs(next - u) < 5e-5 ? 'თითქმის ნული' : eng(Math.abs(next - u), 'V'), 528, 222, { bold: true, color: ink.text, size: 17 });
  },
  note: 'მწვანე მრუდი დიოდის მახასიათებელია, წყვეტილი წრფე კი 330 Ω რეზისტორსა და 5 V წყაროს შეესაბამება. პროგრამა მრუდს მხები წრფით ცვლის (იისფერი), ორი წრფის გადაკვეთის წერტილს პოულობს (წითელი) და გამოთვლას ამ წერტილიდან იმეორებს. რამდენიმე ნაბიჯის შემდეგ პასუხი აღარ იცვლება.',
});
export const AnalysisKinds = fig({
  h: 335, still: true, label: 'SPICE-ის ოთხი ანალიზი ერთ RC წრედზე', knobs: [{ key: 'k', label: 'ანალიზი', min: 0, max: 3, def: 1, options: ['.op', '.tran', '.ac', '.dc'] }],
  draw(p, _t, v) {
    const wire = (...q: P2[]) => p.curve(q, { color: ink.text, w: 3 }); wire([60, 120], [60, 80], [110, 80]); p.rect(110, 68, 60, 24, '#fff', ink.text, 2, 2.5); wire([170, 80], [230, 80], [230, 142]); p.line(212, 142, 248, 142, { w: 4 }); p.line(212, 154, 248, 154, { w: 4 }); wire([230, 154], [230, 220], [60, 220], [60, 172]); p.ring(60, 146, 26, 26, { color: ink.text, w: 2.5 }); p.text(['5 V', '5 V', '∼', '0–5 V'][v.k], 60, 146, { bold: true, color: ink.text, size: 14 }); p.text('1 kΩ', 140, 50, { size: 15 }); p.text('1 µF', 192, 149, { size: 15, align: 'right' }); p.ball(230, 80, 6, ink.green); p.text('OUT', 232, 58, { bold: true, color: ink.green, size: 15 });
    const x0 = 330, y0 = 230, x1 = 610, y1 = 50; if (v.k === 0) { p.rect(350, 80, 230, 110, '#fff', ink.line, 8); p.text('V(OUT)', 370, 112, { align: 'left', size: 17 }); p.text('5 V', 560, 112, { align: 'right', size: 17, bold: true, color: ink.text }); p.text('I(R1)', 370, 156, { align: 'left', size: 17 }); p.text('0 A', 560, 156, { align: 'right', size: 17, bold: true, color: ink.text }); }
    else { axes(p, x0, y0, x1, y1); const c: P2[] = []; for (let q = 0; q <= 1.0001; q += 0.01) { const y = v.k === 1 ? 1 - Math.exp(-q * 5) : v.k === 3 ? q : (() => { const f = 10 ** (q * 4), g = 1 / Math.hypot(1, f / 159); return 1 + (20 * Math.log10(g)) / 40; })(); c.push([x0 + q * (x1 - x0), y0 - y * 165]); } p.curve(c, { color: ink.green, w: 3.6 }); p.text(['', 'დრო, 0–5 ms', 'სიხშირე, 1 Hz–10 kHz', 'წყაროს ძაბვა, 0–5 V'][v.k], 470, 250, { size: 15 }); p.text(['', 'V', 'dB', 'V'][v.k], x0, 32, { size: 15 }); }
    p.text(['ერთი წონასწორული წერტილი', 'რა ხდება დროში', 'როგორ გადის სხვადასხვა სიხშირე', 'რა მოჰყვება წყაროს ძაბვის ცვლილებას'][v.k], 320, 300, { bold: true, color: ink.text, size: 18 });
  },
  note: 'ანალიზის ოთხი სახე ერთი და იმავე წრედის შესახებ ოთხ სხვადასხვა კითხვას პასუხობს. ამიტომ ანალიზის არჩევისას ჯერ უნდა განვსაზღვროთ, რისი გაგება გვსურს.',
});
export const SameNet = fig({
  h: 320, still: true, label: 'ერთი წრედი სქემაზე და სამაკეტო დაფაზე: ერთი და იგივე კვანძი ორივეზე ერთნაირადაა მონიშნული', knobs: [{ key: 'n', label: 'კვანძი', min: 0, max: 2, def: 1, options: ['პლიუსი', 'რეზისტორი და შუქდიოდი', 'მინუსი'] }],
  draw(p, _t, v) {
    const tone = (n: number) => (n === v.n ? ink.orange : ink.text), w = (n: number, ...q: P2[]) => p.curve(q, { color: tone(n), w: n === v.n ? 6 : 3 }); w(0, [60, 120], [60, 70], [110, 70]); p.rect(110, 58, 60, 24, '#fff', ink.text, 2, 2.5); w(1, [170, 70], [230, 70], [230, 124]); w(2, [230, 156], [230, 230], [60, 230], [60, 152]); p.line(38, 126, 82, 126, { w: 3.5 }); p.line(48, 146, 72, 146, { w: 6 }); p.line(60, 120, 60, 126, { w: 3 }); p.line(60, 146, 60, 152, { w: 3 }); p.text('+', 32, 108, { bold: true, color: ink.plus }); p.shape([[214, 126], [246, 126], [230, 152]], ink.text); p.line(212, 154, 248, 154, { w: 4 }); p.text('R1', 140, 40, { bold: true, color: ink.text, size: 16 }); p.text('D1', 268, 140, { bold: true, color: ink.text, size: 16 }); p.text('სქემა', 145, 272, { bold: true, color: ink.text, size: 17 });
    const X = (i: number) => 344 + i * 22, Y = (r: number) => [196, 218, 60, 82, 104, 126, 148][r]; p.rect(322, 34, 296, 204, '#f7f5ee', '#c9c4b2', 8); const net = (i: number, r: number) => (r === 0 ? 0 : r === 1 ? 2 : i === 2 ? 0 : i === 7 ? 1 : i === 8 ? 2 : -1); for (let i = 0; i < 12; i++) for (let r = 0; r < 7; r++) { const n = net(i, r); p.rect(X(i) - 4.5, Y(r) - 4.5, 9, 9, n === v.n ? ink.orange : '#3a4046', undefined, 2); }
    p.text('+', 332, 196, { size: 14, bold: true, color: ink.plus }); p.text('−', 332, 218, { size: 14, bold: true, color: ink.minus }); p.line(X(2), Y(6), X(2), Y(0), { color: ink.plus, w: 5 }); p.line(X(8), Y(6), X(8), Y(1), { color: ink.text, w: 5 }); p.line(X(2), Y(3), X(7), Y(3), { color: '#9aa8a2', w: 3 }); p.rect(X(3), Y(3) - 9, 66, 18, '#e9d2a8', '#b79d5e', 7); p.ball((X(7) + X(8)) / 2, 50, 15, ink.plus); p.line(X(7), 60, X(7), Y(2), { color: '#9aa8a2', w: 3 }); p.line(X(8), 60, X(8), Y(2), { color: '#9aa8a2', w: 3 }); p.text('დაფა', 470, 272, { bold: true, color: ink.text, size: 17 });
  },
  note: 'სქემაზე კვანძს ერთმანეთთან შეერთებული სადენები ქმნის, დაფაზე კი ერთი ზამბარის ხვრელები და მათი შემაერთებელი სადენები. გარეგნულად ისინი განსხვავდება, ელექტრული შეერთება კი ერთნაირია. ღილაკი „შემოწმება“ სწორედ ამ შეერთებებს ადარებს.',
});
