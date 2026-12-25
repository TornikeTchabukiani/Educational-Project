import { eng, ntc } from '../model/library';
import { ink, Pen } from '../ui/Figure';
import { fig } from './FigDirect';

type P2 = [number, number];

/* ---------- თერმისტორი ---------- */
const kinds = [
  { name: 'NTC, 10 kΩ', color: ink.minus, r: (t: number) => ntc(10000, 3950, t) },
  { name: 'PTC, 100 Ω', color: ink.plus, r: (t: number) => 100 * 10 ** (3.6 / (1 + Math.exp((95 - t) / 5))) },
  { name: 'პლატინა, 1 kΩ', color: ink.green, r: (t: number) => 1000 * (1 + 0.00385 * t) },
];
export const TempCurves = fig({
  h: 330, still: true, label: 'NTC და PTC თერმისტორების და პლატინის წინაღობა ტემპერატურის მიხედვით', knobs: [{ key: 'T', label: 'ტემპერატურა', min: -20, max: 120, step: 1, def: 25, show: (v) => `${v} °C` }],
  draw(p, _t, v) {
    const X = (t: number) => 90 + (t + 20) * 2.5, Y = (r: number) => 270 - (Math.log10(r) - 1.5) * 58; for (let e = 2; e <= 5; e++) { p.line(90, Y(10 ** e), 440, Y(10 ** e), { color: ink.line, w: 1.2 }); p.text(eng(10 ** e, 'Ω'), 80, Y(10 ** e), { size: 14, align: 'right' }); }
    for (const t of [0, 25, 50, 75, 100]) { p.line(X(t), 270, X(t), 276, { color: ink.soft, w: 1.5 }); p.text(`${t}`, X(t), 289, { size: 14 }); } p.line(90, 270, 440, 270, { color: ink.soft }); p.text('ტემპერატურა, °C', 265, 312, { size: 15 });
    p.line(X(v.T), 45, X(v.T), 270, { color: ink.soft, dash: [4, 5], w: 1.5 });
    kinds.forEach((k, i) => { const c: P2[] = []; for (let t = -20; t <= 120; t++) c.push([X(t), Y(k.r(t))]); p.curve(c, { color: k.color, w: 3.4 }); p.ball(X(v.T), Y(k.r(v.T)), 6.5, k.color); p.text(k.name, 468, 74 + i * 76, { bold: true, color: k.color, align: 'left', size: 16 }); p.text(eng(Number(k.r(v.T).toPrecision(3)), 'Ω'), 468, 100 + i * 76, { bold: true, color: ink.text, align: 'left', size: 20 }); });
  },
  note: 'წინაღობის სკალა ლოგარითმულია. გათბობისას NTC თერმისტორის წინაღობა მრავალჯერ მცირდება, პლატინისა კი თითქმის წრფივად და მცირედ იზრდება. PTC თერმისტორის წინაღობა გარკვეულ ტემპერატურამდე თითქმის უცვლელია, შემდეგ კი დაახლოებით ათ გრადუსში ათასჯერ იზრდება.',
});
export const Inrush = fig({
  h: 320, label: 'ძრავის ჩართვის დენი ჩვეულებრივი სადენითა და NTC თერმისტორით', knobs: [{ key: 'm', label: 'ძრავასთან მიმდევრობით', min: 0, max: 1, def: 1, options: ['არაფერი', 'NTC თერმისტორი'] }],
  draw(p, _t, v) {
    if (p.store.m !== v.m) Object.assign(p.store, { m: v.m, q: 0, T: 25, w: 0, c: [] }); const s = p.store;
    s.q += p.dt; if (s.q > 7.5) Object.assign(s, { q: 0, T: 25, w: 0, c: [] });
    // მარტივი მოდელი: 24 V ძრავა 2 Ω გრაგნილით; უკუ-ძაბვა სიჩქარის პროპორციულია
    const run = s.q > 0.8, N = 10; let I = 0, R = 0; for (let i = 0; i < N; i++) { const h = p.dt / N; R = v.m ? ntc(10, 2800, s.T) : 0; I = run ? (24 - 20 * s.w) / (2 + R) : 0; s.w += ((I * 1.05 - 2 * s.w) / 2.2) * h * 1.3; s.T += (I * I * R * 14 - (s.T - 25) * 0.55) * h; s.T = Math.min(s.T, 210); }
    if (p.dt && s.c.length < 700) s.c.push([s.q, I]);
    const path: P2[] = [[70, 60], [300, 60], [300, 190], [70, 190], [70, 60]]; p.curve(path, { color: ink.copper, w: 4 }); 
    const go = p.acc('go', I * 0.035); for (let i = 0; i < 16; i++) { const [x, y] = Pen.on(path, i / 16 + go); if (I > 0.02) p.ball(x, y, 4.5, ink.minus); }
    p.rect(46, 96, 48, 58, '#fff', ink.text, 6); p.text('24 V', 70, 125, { bold: true, color: ink.text, size: 16 });
    if (v.m) { const k = Math.min(1, (s.T - 25) / 130); p.glow(185, 60, 60, '#ff5a1f', k * 0.8); p.ring(185, 60, 24, 24, { color: ink.text, w: 2 }); p.ball(185, 60, 23, k > 0.5 ? '#c96a4a' : k > 0.2 ? '#8b6f5a' : '#2f5f4a'); p.text(`${Math.round(s.T)} °C, ${R.toFixed(1)} Ω`, 185, 20, { bold: true, color: ink.text, size: 16 }); }
    p.ball(300, 125, 34, '#dfe5e2'); p.ring(300, 125, 34, 34, { color: ink.text, w: 2.5 }); const a = p.acc('a', s.w * 14); for (let i = 0; i < 3; i++) p.line(300, 125, 300 + Math.cos(a + i * 2.094) * 26, 125 + Math.sin(a + i * 2.094) * 26, { color: ink.green, w: 5 }); p.text('ძრავა', 300, 212, { bold: true, color: ink.text, size: 15 });
    const X = (t: number) => 400 + t * 28, Y = (i: number) => 230 - i * 13.5; p.line(400, 230, 612, 230, { color: ink.soft }); p.line(400, 230, 400, 56, { color: ink.soft }); for (const i of [4, 8, 12]) { p.line(396, Y(i), 612, Y(i), { color: ink.line, w: 1 }); p.text(`${i} A`, 388, Y(i), { size: 14, align: 'right' }); }
    p.curve((s.c as number[][]).map(([t, i]) => [X(t), Y(i)] as P2), { color: ink.plus, w: 3 }); p.text('დენი დროში', 506, 38, { bold: true, color: ink.text, size: 16 }); p.text(`${I.toFixed(1)} A`, 506, 258, { bold: true, color: ink.plus, size: 21 });
    p.text(!run ? 'გამორთულია' : s.w > 0.85 ? 'ძრავა დატრიალდა' : 'ძრავა მოძრაობას იწყებს', 185, 258, { bold: true, color: ink.text, size: 16 });
  },
  note: 'უძრავი ძრავის დენს მხოლოდ გრაგნილის მცირე წინაღობა ზღუდავს, ამიტომ ჩართვის მომენტში ის ძალიან დიდია. ცივი NTC თერმისტორი ამ დენს ამცირებს. შემდეგ თერმისტორი იმავე დენის გავლენით თბება, მისი წინაღობა მცირდება და ძრავის მუშაობაზე თითქმის აღარ მოქმედებს.',
});
/* ---------- ფოტოდიოდი ---------- */
export const PhotoJunction = fig({
  h: 320, label: 'სინათლე p-n გადასასვლელზე: ველი ელექტრონსა და ხვრელს აცალკევებს',
  knobs: [{ key: 'L', label: 'განათება', min: 0, max: 1, def: 0.6, show: (v) => (v < 0.05 ? 'სიბნელე' : v < 0.4 ? 'სუსტი' : v < 0.75 ? 'საშუალო' : 'ძლიერი') }, { key: 'u', label: 'ჩართვა', min: 0, max: 1, def: 1, options: ['წყაროს გარეშე', 'უკუღმა, 5 V'] }],
  draw(p, _t, v) {
    const W = p.ease('W', v.u ? 92 : 42, 4), C = 320, T = 64, B = 214; p.rect(80, T, 480, B - T, '#f6e3e1', undefined, 4); p.rect(C, T, 240, B - T, '#dfe8f5', undefined, 4); p.rect(C - W, T, 2 * W, B - T, '#eef0ee', undefined, 0); p.line(C, T, C, B, { color: ink.soft, dash: [5, 5], w: 1.5 });
    p.rect(66, T, 14, B - T, ink.copper, undefined, 2); p.rect(560, T, 14, B - T, ink.copper, undefined, 2); for (let i = 0; i < 4; i++) { p.text('−', C - W * 0.72, T + 24 + i * 36, { bold: true, color: ink.minus, size: 20 }); p.text('+', C + W * 0.72, T + 24 + i * 36, { bold: true, color: ink.plus, size: 20 }); }
    p.text('p', 104, T + 20, { bold: true, color: ink.plus, size: 21 }); p.text('n', 536, T + 20, { bold: true, color: ink.minus, size: 21 }); p.arrow(C + W * 0.6, B + 18, C - W * 0.6, B + 18, { color: ink.purple, w: 3 }); p.text('ველი', C + W * 0.6 + 34, B + 18, { bold: true, color: ink.purple, size: 15 });
    type Q = { x: number; h: number; y: number; ok: boolean; a: number }; const s: Q[] = (p.store.s ??= []), f: { x: number; y: number; k: number }[] = (p.store.f ??= []); p.store.n = (p.store.n ?? 0) + v.L * 5.5 * p.dt;
    if (p.store.n > 1) { p.store.n = 0; f.push({ x: 120 + Math.random() * 400, y: T + 20 + Math.random() * 110, k: 0 }); }
    for (const q of f) { q.k += p.dt * 2.6; const d = (1 - Math.min(1, q.k)) * 170, c: P2[] = []; for (let r = 0; r <= 26; r += 2) c.push([q.x + Math.sin(r * 0.6) * 5, q.y - d - 34 + r]); p.curve(c, { color: ink.yellow, w: 2.6 }); p.head(q.x, q.y - d, Math.PI / 2, { color: ink.yellow }, 8); if (q.k >= 1) s.push({ x: q.x, h: q.x, y: q.y, a: 0, ok: Math.abs(q.x - C) < W + 24 }); } p.store.f = f.filter((q) => q.k < 1);
    for (const q of s) { q.a += p.dt; if (q.ok) { q.x = Math.min(556, q.x + 150 * p.dt); q.h = Math.max(84, q.h - 105 * p.dt); } else { q.x += Math.sin(q.a * 9) * 20 * p.dt; q.h -= Math.sin(q.a * 9) * 20 * p.dt; } const gone = q.ok ? 0 : Math.max(0, q.a - 0.7); if (gone < 0.5) { if (!q.ok || q.h > 85) p.hole(q.h, q.y + 7, 7 - gone * 6); if (!q.ok || q.x < 555) p.electron(q.x, q.y - 7, 7 - gone * 6); } if (q.ok && !(q as any).c && q.x >= 555) { (q as any).c = 1; p.store.I = (p.store.I ?? 0) + 1; } }
    p.store.s = s.filter((q) => (q.ok ? q.x < 555 || q.h > 85 : q.a < 1.2)); const I = p.ease('i', v.L * (v.u ? 1 : 0.62) * 70, 2);
    p.curve([[66, 180], [40, 180], [40, 284], [600, 284], [600, 180], [574, 180]], { color: ink.copper, w: 3 }); if (v.u) { p.rect(150, 268, 62, 32, '#fff', ink.text, 6); p.text('5 V', 181, 284, { bold: true, color: ink.text, size: 16 }); p.text('−', 138, 270, { bold: true, color: ink.minus }); p.text('+', 224, 270, { bold: true, color: ink.plus }); }
    p.rect(388, 268, 108, 32, '#fff', ink.text, 6); p.text(`${I < 0.5 ? 0 : Math.round(I)} µA`, 442, 284, { bold: true, color: ink.plus, size: 17 });
    p.text('p-n გადასასვლელი', C, 14, { size: 15 });
  },
  note: (v) => `გადასასვლელში წარმოქმნილ წყვილს ველი მაშინვე აცალკევებს: ელექტრონი n მხარეს გადადის, ხვრელი კი p მხარეს, რის შედეგადაც გარე წრედში დენი ჩნდება. გადასასვლელისგან შორს წარმოქმნილი წყვილის უმეტესობა კი ისევ ერთდება და დენში წვლილი არ შეაქვს. ${v.u ? 'უკუძაბვა გაღარიბებულ ფენას აფართოებს, ამიტომ მეტი ფოტონი გამოიყენება და მუხტიც უფრო სწრაფად გადის.' : 'წყაროს გარეშე გაღარიბებული ფენა ვიწროა, თუმცა დენი მაინც გადის, რადგან ენერგიას სინათლე იძლევა.'}`,
});
const IV = (u: number, L: number) => 0.0004 * (Math.exp(u / 0.045) - 1) - L * 70;
export const PhotoCurve = fig({
  h: 330, still: true, label: 'ფოტოდიოდის ვოლტ-ამპერული მახასიათებელი სხვადასხვა განათებაზე', knobs: [{ key: 'E', label: 'განათება', min: 0, max: 1000, step: 20, def: 600, show: (v) => `${v} lx` }],
  draw(p, _t, v) {
    const X = (u: number) => (u < 0 ? 400 + u * 58 : 400 + u * 260), Y = (i: number) => 110 - i * 1.9, L = v.E / 1000; p.rect(X(-5.2), Y(0), X(0) - X(-5.2), 150, '#e8eff9', undefined, 0); p.rect(X(0), Y(0), X(0.62) - X(0), 150, '#fdf3d6', undefined, 0);
    p.line(X(-5.2), Y(0), X(0.7), Y(0), { color: ink.soft }); p.line(X(0), 28, X(0), 262, { color: ink.soft }); for (const u of [-5, -4, -3, -2, -1]) { p.line(X(u), Y(0) - 4, X(u), Y(0) + 4, { color: ink.soft, w: 1.5 }); p.text(`${u}`.replace('-', '−'), X(u), Y(0) - 16, { size: 14 }); } for (const u of [0.25, 0.5]) { p.line(X(u), Y(0) - 4, X(u), Y(0) + 4, { color: ink.soft, w: 1.5 }); p.text(`${u}`, X(u) - (u === 0.5 ? 14 : 0), Y(0) - 16, { size: 14 }); }
    const draw = (l: number, color: string, w: number) => { const c: P2[] = []; for (let u = -5.2; u <= 0.62; u += u < 0 ? 0.1 : 0.004) { const i = IV(u, l); if (i > 40) break; c.push([X(u), Y(i)]); } p.curve(c, { color, w }); }; for (const l of [0, 0.25, 0.5, 0.75, 1]) draw(l, '#c4cfca', 1.6); draw(L, ink.orange, 4);
    p.text('ძაბვა, V', 596, Y(0) + 20, { size: 14 }); p.text('დენი, µA', 398, 16, { size: 14 }); for (const i of [-20, -40, -60]) p.text(`${i}`.replace('-', '−'), X(-5.2) - 8, Y(i), { size: 14, align: 'right' });
    p.text('უკუჩართვისას დენი განათების პროპორციულია', X(-2.6), 282, { bold: true, color: ink.minus, size: 14 }); p.text('მზის ელემენტი', X(0.36), 282, { bold: true, color: '#9a6b00', size: 14 });
    p.text(`ფოტოდენი ${Math.round(L * 70)} µA`, X(-5.2), 312, { bold: true, color: ink.text, align: 'left', size: 17 }); const uoc = 0.045 * Math.log((L * 70) / 0.0004 + 1); p.text(`ღია წრედის ძაბვა ${uoc.toFixed(2)} V`, 606, 312, { bold: true, color: ink.text, align: 'right', size: 17 });
  },
  note: 'განათება დიოდის მახასიათებელს მთლიანად ქვემოთ ანაცვლებს. მარცხენა, ლურჯ არეში დენი ძაბვაზე თითქმის აღარ არის დამოკიდებული და მხოლოდ განათებით განისაზღვრება. ყვითელ არეში ძაბვა დადებითია, დენი კი უარყოფითი, ანუ დიოდი წრედს ენერგიას გადასცემს. ღერძის დადებითი ნაწილი თვალსაჩინოებისთვის გაჭიმულია.',
});
export const Optocoupler = fig({
  h: 270, label: 'ოპტოწყვილი: სიგნალი ერთი წრედიდან მეორეში მხოლოდ სინათლით გადადის', knobs: [{ key: 'f', label: 'გადაცემის სიჩქარე', min: 0.6, max: 3, def: 1.2, show: (v) => (v < 1.4 ? 'ნელი' : v < 2.2 ? 'საშუალო' : 'სწრაფი') }],
  draw(p, _t, v) {
    const s = p.acc('s', v.f), bits = [1, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0, 1, 1, 0, 1, 0], bit = (q: number) => bits[((Math.floor(q) % 16) + 16) % 16], lit = bit(s) === 1, k = p.ease('k', lit ? 1 : 0, 30);
    p.rect(205, 24, 230, 132, '#2b3036', undefined, 10); p.rect(312, 24, 16, 132, '#4a525a', undefined, 0); p.text('იზოლაცია', 320, 172, { bold: true, size: 14 });
    p.glow(262, 90, 60, '#ff2413', k * 0.9); p.shape([[244, 72], [280, 72], [262, 100]], lit ? '#ff6b5c' : '#8a4a45'); p.line(244, 102, 280, 102, { color: '#fff', w: 3 }); p.line(262, 24, 262, 72, { color: '#c9ccd0', w: 2.5 }); p.line(262, 102, 262, 156, { color: '#c9ccd0', w: 2.5 });
    p.shape([[360, 106], [396, 106], [378, 78]], '#7ea6ff'); p.line(360, 76, 396, 76, { color: '#fff', w: 3 }); p.line(378, 24, 378, 76, { color: '#c9ccd0', w: 2.5 }); p.line(378, 106, 378, 156, { color: '#c9ccd0', w: 2.5 });
    if (k > 0.3) for (const y of [80, 98]) { const c: P2[] = []; for (let r = 0; r <= 44; r += 2) c.push([290 + r, y + Math.sin(r * 0.6 - s * 6) * 4]); p.curve(c, { color: ink.yellow, w: 2.4 }); p.head(346, y, 0, { color: ink.yellow }, 9); }
    const g = (x: number, c: string, d: number) => { const q: P2[] = []; for (let r = 0; r <= 150; r += 1.5) q.push([x + r, 120 - bit(s - d - (150 - r) / 32) * 52]); p.curve(q, { color: c, w: 3 }); p.line(x, 128, x + 150, 128, { color: ink.line, w: 1.5 }); }; g(30, ink.plus, 0); g(462, ink.minus, 0.05);
    p.text('მიკროკონტროლერი', 105, 34, { bold: true, color: ink.plus, size: 14 }); p.text('5 V', 105, 150, { size: 15 }); p.text('220 V ქსელის მხარე', 537, 34, { bold: true, color: ink.minus, size: 14 }); p.text('საერთო სადენი არ არსებობს', 320, 208, { bold: true, color: ink.text, size: 17 }); p.text('გადადის მხოლოდ სინათლე', 320, 234, { size: 16 });
  },
  note: 'შავ კორპუსში შუქდიოდი და ფოტოდიოდი ერთმანეთის პირისპირ არის მოთავსებული. მათ შორის ელექტრული კავშირი არ არსებობს, ამიტომ ერთი წრედის დაზიანება მეორეზე არ გადადის.',
});

/* ---------- შედგენილი ტრანზისტორი ---------- */
/** სიმბოლო: ბაზა მარცხნივ (x − 26), ზედა და ქვედა კონტაქტი (x + 16, y ± 36). */
function bjt(p: Pen, x: number, y: number, name: string, pnp = false, color = ink.text) {
  p.ball(x, y, 28, '#fff'); p.ring(x, y, 28, 28, { color, w: 2 }); p.line(x - 26, y, x - 8, y, { color, w: 3 }); p.line(x - 8, y - 16, x - 8, y + 16, { color, w: 5 }); p.line(x - 8, y - 7, x + 16, y - 24, { color, w: 3 }); p.line(x - 8, y + 7, x + 16, y + 24, { color, w: 3 }); p.line(x + 16, y - 24, x + 16, y - 36, { color, w: 3 }); p.line(x + 16, y + 24, x + 16, y + 36, { color, w: 3 });
  if (pnp) p.head(x - 1, y - 12, Math.PI - 0.62, { color }, 11); else p.head(x + 11, y + 20.5, 0.62, { color }, 11); p.text(name, x + 50, y - 4, { bold: true, color, size: 15 });
}
export const GainChain = fig({
  h: 320, label: 'დენის გაძლიერება ორ ტრანზისტორში თანმიმდევრობით', knobs: [{ key: 'b', label: 'თითოეულის β', min: 20, max: 300, step: 10, def: 100 }, { key: 'i', label: 'შემავალი დენი', min: 0, max: 5, step: 0.1, def: 2, show: (v) => `${v.toFixed(1)} µA` }],
  draw(p, _t, v) {
    const ib = v.i * 1e-6, i1 = ib * v.b, b2 = ib * (v.b + 1), i2 = b2 * v.b, all = i1 + i2, w = (i: number) => (i <= 0 ? 0 : Math.max(1.5, 2.4 * (Math.log10(i) + 6.4))), flow = (key: string, path: P2[], i: number) => {
      p.curve(path, { color: ink.copper, w: 3 }); if (i <= 0) return; const r = Math.min(8, w(i) * 0.75 + 1), s = p.acc(key, 0.28), n = Math.max(3, Math.round(path.slice(1).reduce((q, a, k) => q + Math.hypot(a[0] - path[k][0], a[1] - path[k][1]), 0) / 34)); for (let k = 0; k < n; k++) { const [x, y] = Pen.on(path, (k / n + s) % 1); p.ball(x, y, r, ink.plus); }
    };
    flow('a', [[40, 130], [174, 130]], ib); flow('b', [[216, 40], [216, 94]], i1); flow('c', [[216, 166], [216, 214], [334, 214]], b2); flow('d', [[376, 40], [376, 178]], i2); flow('e', [[376, 250], [376, 300]], all + ib); p.line(216, 40, 376, 40, { color: ink.copper, w: 3 }); p.line(376, 40, 376, 16, { color: ink.copper, w: 3 });
    bjt(p, 200, 130, 'Q1'); bjt(p, 360, 214, 'Q2'); const say = (t: string, i: number, x: number, y: number, a: CanvasTextAlign = 'left') => { p.text(t, x, y, { size: 14, align: a }); p.text(eng(Number(i.toPrecision(3)), 'A'), x, y + 21, { bold: true, color: ink.plus, size: 18, align: a }); };
    say('Q1-ის ბაზა', ib, 40, 88); say('Q2-ის ბაზა', b2, 70, 212); say('Q1-ის კოლექტორი', i1, 76, 30); say('სულ კოლექტორებში', all, 440, 60); p.text('გაძლიერება', 440, 136, { size: 15, align: 'left' }); p.text(`${v.b} · ${v.b} + 2 · ${v.b}`, 440, 160, { bold: true, align: 'left', size: 15, color: ink.text }); p.text(`= ${(v.b * v.b + 2 * v.b).toLocaleString('en').replace(/,/g, ' ')}`, 440, 184, { bold: true, align: 'left', size: 20, color: ink.green });
  },
  note: 'პირველი ტრანზისტორის ემიტერის დენი მთლიანად მეორის ბაზაში შედის. ბურთულების ზომა დენს ლოგარითმული სკალით გვიჩვენებს, რადგან რეალური თანაფარდობა ნახაზზე ვერ დაეტეოდა.',
});
export const PairTypes = fig({
  h: 340, still: true, label: 'ერთი ტრანზისტორი, დარლინგტონისა და შიკლაის წყვილი', knobs: [{ key: 'k', label: 'წრედი', min: 0, max: 2, def: 1, options: ['ერთი ტრანზისტორი', 'დარლინგტონი', 'შიკლაი'] }],
  draw(p, _t, v) {
    const w = (path: P2[], color: string = ink.text) => p.curve(path, { color, w: 3 }), pin = (n: string, x: number, y: number, dx = 0, dy = 0) => { p.ball(x, y, 5, ink.text); p.text(n, x + dx, y + dy, { bold: true, color: ink.text }); };
    if (v.k === 0) { w([[60, 160], [174, 160]]); w([[216, 124], [216, 40]]); w([[216, 196], [216, 290]]); bjt(p, 200, 160, 'Q1'); pin('B', 60, 160, 0, -20); pin('C', 216, 40, 20); pin('E', 216, 290, 20); p.line(120, 176, 200, 206, { color: ink.plus, w: 2, dash: [5, 4] }); p.text('0.7 V', 128, 204, { bold: true, color: ink.plus, size: 16 }); }
    if (v.k === 1) { w([[40, 120], [94, 120]]); w([[136, 84], [136, 60], [266, 60], [266, 174]]); w([[136, 156], [136, 210], [224, 210]]); w([[266, 246], [266, 290]]); w([[266, 60], [266, 34]]); bjt(p, 120, 120, 'Q1'); bjt(p, 250, 210, 'Q2'); pin('B', 40, 120, 0, -20); pin('C', 266, 34, 20); pin('E', 266, 290, 20); p.ball(266, 60, 5, ink.text); p.text('0.7 V', 88, 168, { bold: true, color: ink.plus, size: 16 }); p.text('0.7 V', 200, 254, { bold: true, color: ink.plus, size: 16 }); }
    if (v.k === 2) { w([[40, 200], [94, 200]]); w([[136, 164], [136, 120], [224, 120]]); w([[136, 236], [136, 262], [266, 262], [266, 156]]); w([[266, 84], [266, 34]]); w([[266, 262], [266, 290]]); bjt(p, 120, 200, 'Q1'); bjt(p, 250, 120, 'Q2', true); pin('B', 40, 200, 0, -20); pin('C', 266, 34, 20); pin('E', 266, 290, 20); p.ball(266, 262, 5, ink.text); p.text('0.7 V', 80, 246, { bold: true, color: ink.plus, size: 16 }); }
    const rows: [string, string, number, number][] = [['იხსნება ძაბვით', ['0.7 V', '1.4 V', '0.7 V'][v.k], [0.5, 1, 0.5][v.k], 62], ['გაჯერებულზე რჩება', ['0.1 V', '0.8 V', '0.8 V'][v.k], [0.12, 1, 1][v.k], 142], ['გაძლიერება', ['100', '10 200', '10 100'][v.k], [0.5, 1, 1][v.k], 222]];
    for (const [a, b, k, y] of rows) { p.text(a, 372, y, { size: 16, align: 'left' }); p.text(b, 604, y, { bold: true, color: ink.text, size: 18, align: 'right' }); p.rect(372, y + 16, 232, 14, '#eef2f0', ink.line, 6); p.rect(372, y + 16, 232 * k, 14, y > 200 ? ink.green : ink.orange, undefined, 6); }
    p.text(['ერთი npn', 'ორი npn', 'npn და pnp'][v.k], 488, 284, { bold: true, color: ink.text }); p.text('თითოეულის β = 100', 488, 308, { size: 15 });
  },
  note: (v) => ['ერთი ტრანზისტორი 0.7 V-ზე იხსნება და გაჯერებულ მდგომარეობაში მასზე ძაბვა მცირეა, თუმცა მისი გაძლიერების კოეფიციენტი ზომიერია.', 'დარლინგტონის წყვილში დენი ბაზიდან ემიტერამდე ორ გადასასვლელს გადის, ამიტომ წყვილი 1.4 V-ზე იხსნება.', 'შიკლაის წყვილში მეორე ტრანზისტორი pnp ტიპისაა. ბაზასა და ემიტერს შორის მხოლოდ ერთი გადასასვლელია, ამიტომ გასახსნელად 0.7 V საკმარისია.'][v.k],
});
