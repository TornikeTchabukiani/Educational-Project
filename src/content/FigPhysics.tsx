import { eng } from '../model/library';
import { ink, Pen, rnd } from '../ui/Figure';
import { fig } from './FigDirect';

type P2 = [number, number];
const axes = (p: Pen, x0: number, y0: number, x1: number, y1: number) => { p.line(x0, y0, x1, y0, { color: ink.soft }); p.line(x0, y0, x0, y1, { color: ink.soft }); };
const n1 = (v: number) => v.toFixed(1), K = 8.99e9;

/* ---------- კულონის კანონი ---------- */
export const Torsion = fig({
  h: 330, label: 'გრეხითი სასწორი: მუხტების განზიდვა ძაფს გრეხს', knobs: [{ key: 'q', label: 'თითოეული მუხტი', min: 10, max: 40, step: 5, def: 20, show: (v) => `${v} nC` }, { key: 'r', label: 'მანძილი', min: 3, max: 12, step: 0.5, def: 5, show: (v) => `${v} cm` }],
  draw(p, t, v) {
    const F = (K * (v.q * 1e-9) ** 2) / (v.r / 100) ** 2, f = F * 1e3, cx = 160, cy = 165, R = 110, turn = Math.min(14, 0.2 + f * 0.85), wob = Math.sin(t * 2) * 0.012, a = -0.2 + wob, gap = (v.r / 12) * 1.45;
    p.ring(cx, cy, R + 24, R + 24, { color: ink.line, w: 3 }); for (let i = 0; i < 36; i++) { const b = (i / 36) * 2 * Math.PI; p.line(cx + Math.cos(b) * (R + 18), cy + Math.sin(b) * (R + 18), cx + Math.cos(b) * (R + 24), cy + Math.sin(b) * (R + 24), { color: ink.grey, w: 1.5 }); }
    const E: P2 = [cx + Math.cos(a) * R, cy + Math.sin(a) * R], O: P2 = [cx - Math.cos(a) * R, cy - Math.sin(a) * R], G: P2 = [cx + Math.cos(a + gap) * R, cy + Math.sin(a + gap) * R]; p.line(...O, ...E, { w: 5, color: ink.copper }); p.rect(O[0] - 9, O[1] - 9, 18, 18, ink.grey, undefined, 3); p.ball(...G, 14, ink.plus, '+'); p.ball(...E, 14, ink.plus, '+');
    const spin: P2[] = []; for (let i = 0; i <= 80; i++) { const b = (-turn * i) / 80; spin.push([cx + Math.cos(b) * (16 + i * 0.26), cy + Math.sin(b) * (16 + i * 0.26)]); } p.curve(spin, { color: ink.orange, w: 3 }); p.ball(cx, cy, 6, ink.text); p.text('ძაფი (ხედი ზემოდან)', cx, 316, { size: 14 });
    const X = (r: number) => 370 + (r - 2) * 23, Y = (m: number) => 250 - Math.min(1.04, m / 18) * 190; axes(p, 370, 250, 612, 46); const c: P2[] = []; for (let r = 2; r <= 12.3; r += 0.1) { const m = ((K * (v.q * 1e-9) ** 2) / (r / 100) ** 2) * 1e3; if (m < 18.4) c.push([X(r), Y(m)]); } p.curve(c, { color: ink.green, w: 3 }); if (f < 18.4) p.ball(X(v.r), Y(f), 8, ink.plus); for (const r of [4, 8, 12]) p.text(`${r}`, X(r), 268, { size: 14 }); p.text('მანძილი, cm', 540, 290, { size: 14 }); p.text('ძალა', 372, 28, { size: 14 });
    p.text(`F = ${f.toFixed(2)} mN`, 510, 78, { bold: true, color: ink.text, size: 20 });
  },
  note: 'ჰორიზონტალური ღერო თხელ ძაფზეა ჩამოკიდებული. მუხტები ერთმანეთს განიზიდავს, ღერო ბრუნდება და ძაფი იგრიხება. კულონი ძაფის ზედა ბოლოს საპირისპიროდ ატრიალებდა, სანამ მუხტებს შორის საჭირო მანძილი არ აღდგებოდა, და გრეხის კუთხით ძალას ზომავდა. ნარინჯისფერი სპირალი გრეხის კუთხეს გვიჩვენებს. ორჯერ მცირე მანძილზე ის ოთხჯერ იზრდება.',
});
export const InverseSquare = fig({
  h: 320, label: 'მუხტის მოქმედება მანძილთან ერთად მზარდ ფართობზე ნაწილდება', knobs: [{ key: 'n', label: 'მანძილი', min: 1, max: 3, step: 1, def: 2, show: (v) => (v === 1 ? 'r' : `${v}r`) }],
  draw(p, _t, v) {
    const x0 = 60, y0 = 172, d = 170, s = 34, sk = 0.35, corner = (n: number, a: number, b: number): P2 => [x0 + n * d + (a - 0.5) * n * s * sk * 2, y0 + (b - 0.5) * n * s * 1.9 - (a - 0.5) * n * s * 0.6];
    for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) p.line(x0, y0, ...corner(3.1, a, b), { color: ink.line, w: 1.6 });
    for (let n = 1; n <= 3; n++) { const on = n === v.n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => corner(n, a / n, b / n)); p.shape(q, on ? ink.yellow : ink.pale, on ? 0.75 / n + 0.12 : 0.55); p.curve([...q, q[0]], { color: on ? ink.orange : ink.grey, w: on ? 2.4 : 1.4 }); } p.text(n === 1 ? 'r' : `${n}r`, x0 + n * d, 304, { bold: on, color: on ? ink.text : ink.soft }); }
    const s1 = p.acc('s', 0.35); for (let i = 0; i < 30; i++) { const k = (rnd(i) + s1) % 1, n = k * 3.05, [x, y] = corner(n, rnd(i + 50), rnd(i + 90)); p.ball(x, y, 3.4, ink.orange, '', n <= v.n ? 0.9 : 0.25); }
    p.ball(x0, y0, 20, ink.plus, '+'); p.text(`ფართობი ${v.n * v.n} S`, 130, 24, { bold: true, color: ink.text, size: 18 }); p.text(v.n === 1 ? 'S ფართობზე მთელი ნაწილი მოდის' : `S ფართობზე ${v.n * v.n}-ჯერ ნაკლები მოდის`, 400, 24, { bold: true, color: ink.green, size: 17 });
  },
  note: 'მუხტის მოქმედება სივრცეში სწორხაზობრივად ვრცელდება. ორჯერ მეტ მანძილზე იგივე სხივები ოთხჯერ დიდ ფართობს კვეთს, ხოლო სამჯერ მეტ მანძილზე ცხრაჯერ დიდს. ამიტომ ძალა მანძილის კვადრატის უკუპროპორციულად მცირდება.',
});
export const ForceSum = fig({
  h: 320, still: true, label: 'ორი მუხტის ძალების ვექტორული შეკრება მესამე მუხტზე', knobs: [{ key: 's', label: 'მეორე მუხტი', min: 0, max: 1, def: 1, options: ['+', '−'] }, { key: 'x', label: 'მდებარეობა x', min: 120, max: 520, step: 10, def: 320, show: (v) => `${(v / 40).toFixed(1)} cm` }, { key: 'y', label: 'სიმაღლე', min: 30, max: 190, step: 5, def: 110, show: (v) => `${((250 - v) / 40).toFixed(1)} cm` }],
  draw(p, _t, v) {
    const A: P2 = [200, 250], B: P2 = [440, 250], q = v.s ? -1 : 1, f = ([a, b]: P2, k: number): P2 => { const dx = v.x - a, dy = v.y - b, r = Math.hypot(dx, dy), m = Math.min(120, 1.5e6 / (r * r)) * k; return [(dx / r) * m, (dy / r) * m]; }, F1 = f(A, 1), F2 = f(B, q), S: P2 = [F1[0] + F2[0], F1[1] + F2[1]];
    p.line(...A, v.x, v.y, { color: ink.line, w: 1.6, dash: [5, 5] }); p.line(...B, v.x, v.y, { color: ink.line, w: 1.6, dash: [5, 5] }); p.ball(...A, 20, ink.plus, '+'); p.ball(...B, 20, v.s ? ink.minus : ink.plus, v.s ? '-' : '+'); p.text('q₁', A[0], 288); p.text('q₂', B[0], 288);
    const at = (F: P2): P2 => [v.x + F[0], v.y + F[1]]; p.line(...at(F1), ...at(S), { color: ink.grey, w: 1.6, dash: [4, 4] }); p.line(...at(F2), ...at(S), { color: ink.grey, w: 1.6, dash: [4, 4] });
    p.arrow(v.x, v.y, ...at(F1), { color: ink.orange, w: 4 }); p.arrow(v.x, v.y, ...at(F2), { color: ink.purple, w: 4 }); p.arrow(v.x, v.y, ...at(S), { color: ink.green, w: 6 }); p.ball(v.x, v.y, 13, ink.plus, '+');
    p.text('F⃗₁', 40, 36, { bold: true, color: ink.orange, align: 'left' }); p.text('F⃗₂', 40, 62, { bold: true, color: ink.purple, align: 'left' }); p.text('F⃗ = F⃗₁ + F⃗₂', 40, 88, { bold: true, color: ink.green, align: 'left' });
  },
  note: 'თითოეული მუხტი მესამეზე ისე მოქმედებს, თითქოს სხვა მუხტები არ არსებობდეს. საერთო ძალას ვექტორების შეკრებით ვიპოვით: ის ორ ძალაზე აგებული პარალელოგრამის დიაგონალია.',
});

/* ---------- ველი და გაუსის თეორემა ---------- */
export const Plates = fig({
  h: 250, label: 'ერთგვაროვანი ველი დამუხტულ ფირფიტებს შორის', knobs: [{ key: 'q', label: 'ფირფიტების მუხტი', min: 1, max: 5, step: 1, def: 2, show: (v) => (v === 1 ? 'q' : `${v}q`) }],
  draw(p, _t, v) {
    const n = v.q * 3; p.rect(130, 30, 14, 180, ink.plus, undefined, 3); p.rect(496, 30, 14, 180, ink.minus, undefined, 3);
    for (let i = 0; i < n; i++) { const y = 34 + ((i + 0.5) * 172) / n; p.arrow(148, y, 492, y, { color: '#7f938c', w: 1.7 }); p.text('+', 114, y, { color: ink.plus, bold: true, size: 17 }); p.text('−', 526, y, { color: ink.minus, bold: true, size: 17 }); }
    const s = p.acc('s', 0.12 * Math.sqrt(v.q)) % 1; for (const [y, k] of [[62, 0], [120, 0.35], [178, 0.7]]) { const x = 165 + ((s + k) % 1) * 250; p.arrow(x, y, x + 18 + v.q * 11, y, { color: ink.orange, w: 4 }); p.ball(x, y, 9, ink.orange, '+'); }
    p.text(v.q === 1 ? 'დაძაბულობა E' : `დაძაბულობა ${v.q}E`, 320, 234, { bold: true, color: ink.text });
  },
  note: 'სასინჯ მუხტზე მოქმედი ძალა ფირფიტებს შორის ნებისმიერ წერტილში ერთნაირია. ფირფიტების მუხტის გაზრდისას ძალწირების რაოდენობა და დაძაბულობა ერთნაირად იზრდება.',
});
export const Flux = fig({
  h: 290, still: true, label: 'ელექტრული ველის ნაკადი დახრილ ზედაპირში', knobs: [{ key: 'a', label: 'კუთხე ველსა და ნორმალს შორის', min: 0, max: 90, step: 5, def: 30, show: (v) => `${v}°` }, { key: 'e', label: 'დაძაბულობა', min: 1, max: 3, step: 1, def: 2, show: (v) => (v === 1 ? 'E' : `${v}E`) }],
  draw(p, _t, v) {
    const a = (v.a * Math.PI) / 180, H = 90, cx = 270, cy = 145, n = v.e * 7, top: P2 = [cx - Math.sin(a) * H, cy - Math.cos(a) * H], bot: P2 = [cx + Math.sin(a) * H, cy + Math.cos(a) * H]; let hit = 0;
    for (let i = 0; i < n; i++) { const y = 26 + ((i + 0.5) * 238) / n, on = Math.abs(y - cy) < Math.cos(a) * H; if (on) hit++; p.arrow(40, y, 480, y, { color: on ? ink.orange : '#b9c6c0', w: on ? 2.4 : 1.6 }); }
    p.line(...top, ...bot, { color: ink.green, w: 8 }); p.arrow(cx, cy, cx + Math.cos(a) * 90, cy - Math.sin(a) * 90, { color: ink.purple, w: 4 }); p.ball(cx + Math.cos(a) * 106, cy - Math.sin(a) * 106, 11, '#fff'); p.text('n⃗', cx + Math.cos(a) * 106, cy - Math.sin(a) * 106, { bold: true, color: ink.purple, size: 20 });
    p.text('ზედაპირს კვეთს', 562, 70, { size: 15 }); p.text(`${hit}`, 562, 104, { bold: true, color: ink.orange, size: 34 }); p.text('ძალწირი', 562, 136, { size: 15 }); p.text(`cos α = ${Math.cos(a).toFixed(2)}`, 562, 190, { bold: true, color: ink.text, size: 17 });
  },
  note: 'ნორმალი n⃗ ზედაპირის მართობული მიმართულებაა. როდესაც ზედაპირი ველის მართობულია (α = 0°), მას ყველაზე მეტი ძალწირი კვეთს. დახრისას ნაკადი მცირდება, ხოლო როდესაც ზედაპირი ველის პარალელურია (α = 90°), ნაკადი ნულის ტოლია.',
});
const inBox = (k: number, x: number, y: number) => (k ? Math.abs(x - 320) < 105 && Math.abs(y - 150) < 105 : Math.hypot(x - 320, y - 150) < 110);
export const GaussBox = fig({
  h: 330, still: true, label: 'ჩაკეტილ ზედაპირში გამავალი ძალწირების დათვლა', knobs: [{ key: 'q', label: 'მუხტი', min: 0, max: 3, def: 0, options: ['+q შიგნით', '+2q შიგნით', '−q შიგნით', '+q გარეთ'] }, { key: 'k', label: 'ზედაპირი', min: 0, max: 1, def: 0, options: ['სფერო', 'კუბი'] }, { key: 'x', label: 'მუხტის წანაცვლება', min: -70, max: 70, step: 10, def: 0, show: (v) => (v ? `${v > 0 ? 'მარჯვნივ' : 'მარცხნივ'}` : 'ცენტრში') }],
  draw(p, _t, v) {
    const out = v.q === 3, q = [1, 2, -1, 1][v.q], cx = out ? 130 + v.x * 0.5 : 320 + v.x, cy = 150, N = 12 * Math.abs(q); let go = 0, come = 0;
    if (v.k) p.rect(215, 45, 210, 210, '#eaf4ef', ink.green, 4, 3); else { p.ring(320, 150, 110, 110, { color: ink.green, w: 3 }); p.c.globalAlpha = 1; p.c.fillStyle = '#eaf4ef'; p.c.beginPath(); p.c.arc(320, 150, 108, 0, 7); p.c.fill(); }
    for (let i = 0; i < N; i++) { const a = ((i + 0.5) / N) * 2 * Math.PI, dx = Math.cos(a), dy = Math.sin(a); let L = 18; while (L < 700 && cx + dx * L > 8 && cx + dx * L < 632 && cy + dy * L > 8 && cy + dy * L < 292) L += 2; const e: P2 = [cx + dx * L, cy + dy * L]; p.line(cx, cy, ...e, { color: '#8fa29b', w: 1.7 }); const m = 0.86 * L; p.head(cx + dx * m, cy + dy * m, q > 0 ? a : a + Math.PI, { color: '#5c7069' }, 10);
      let was = inBox(v.k, cx, cy); for (let r = 0; r <= L; r += 1) { const now = inBox(v.k, cx + dx * r, cy + dy * r); if (now !== was) { const leave = was === q > 0; if (leave) go++; else come++; p.ball(cx + dx * r, cy + dy * r, 6, leave ? ink.orange : ink.purple); } was = now; } }
    p.ball(cx, cy, 18, q > 0 ? ink.plus : ink.minus, q > 0 ? '+' : '-'); p.text(`გადის: ${go}`, 110, 312, { bold: true, color: '#a35f17' }); p.text(`შედის: ${come}`, 260, 312, { bold: true, color: ink.purple }); p.text(`სხვაობა: ${go - come}`, 470, 312, { bold: true, color: ink.green, size: 19 });
  },
  note: (v) => (v.q === 3 ? 'მუხტი ზედაპირის გარეთ არის. ყოველი ძალწირი, რომელიც ზედაპირის შიგნით შედის, იქიდან გარეთაც გადის, ამიტომ საერთო ნაკადი ნულის ტოლია.' : 'ზედაპირის ფორმა და მუხტის მდებარეობა შეცვალე. სხვაობა უცვლელი რჩება, რადგან შიგნით მოთავსებული მუხტის ყველა ძალწირი ზედაპირს ერთხელ მაინც კვეთს. საერთო ნაკადი მხოლოდ მუხტის სიდიდესა და ნიშანზეა დამოკიდებული.'),
});
export const Symmetry = fig({
  h: 320, still: true, label: 'წერტილოვანი მუხტის, დამუხტული სადენისა და სიბრტყის ველი', knobs: [{ key: 'k', label: 'დამუხტული სხეული', min: 0, max: 2, def: 0, options: ['წერტილი', 'გრძელი სადენი', 'დიდი სიბრტყე'] }, { key: 'r', label: 'მანძილი', min: 1, max: 5, step: 0.25, def: 2, show: (v) => `${v} cm` }],
  draw(p, _t, v) {
    const cx = 150, cy = 150, r = v.r * 22, g = ['1/r²', '1/r', 'მუდმივი'][v.k], f = (x: number) => [1 / (x * x), 1 / x, 0.55][v.k];
    if (v.k === 0) { for (let i = 0; i < 12; i++) { const a = ((i + 0.5) / 12) * 6.2832; p.arrow(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18, cx + Math.cos(a) * 128, cy + Math.sin(a) * 128, { color: '#8fa29b', w: 1.7 }); } p.ring(cx, cy, r, r, { color: ink.green, w: 3.4 }); p.ball(cx, cy, 16, ink.plus, '+'); }
    if (v.k === 1) { p.rect(cx - 6, 18, 12, 264, ink.plus, undefined, 5); for (let i = 0; i < 6; i++) { const y = 42 + i * 43; p.arrow(cx + 8, y, cx + 125, y, { color: '#8fa29b', w: 1.7 }); p.arrow(cx - 8, y, cx - 125, y, { color: '#8fa29b', w: 1.7 }); } p.rect(cx - r, 86, 2 * r, 128, undefined, ink.green, 0, 3.4); p.ring(cx, 86, r, Math.min(20, r * 0.2), { color: ink.green, w: 2.4 }); p.ring(cx, 214, r, Math.min(20, r * 0.2), { color: ink.green, w: 2.4 }); }
    if (v.k === 2) { p.rect(cx - 6, 14, 12, 272, ink.plus, undefined, 0); for (let i = 0; i < 9; i++) { const y = 28 + i * 30.5; p.arrow(cx + 8, y, cx + 130, y, { color: '#8fa29b', w: 1.7 }); p.arrow(cx - 8, y, cx - 130, y, { color: '#8fa29b', w: 1.7 }); } p.rect(cx - r, 104, 2 * r, 92, undefined, ink.green, 0, 3.4); }
    const X = (q: number) => 360 + q * 48, Y = (q: number) => 250 - Math.min(1, q) * 190; axes(p, 360, 250, 612, 40); const c: P2[] = []; for (let q = v.k === 2 ? 0 : 1; q <= 5.1; q += 0.05) c.push([X(q), Y(f(q))]); p.curve(c, { color: ink.orange, w: 3.6 }); p.ball(X(v.r), Y(f(v.r)), 8, ink.plus); for (const q of [1, 2, 3, 4, 5]) p.text(`${q}`, X(q), 268, { size: 14 }); p.text('მანძილი, cm', 548, 292, { size: 14 }); p.text('E', 344, 50, { bold: true }); p.text(v.k === 2 ? 'E მანძილზე არ არის დამოკიდებული' : `E პროპორციულია ${g}-ის`, 490, 26, { bold: true, color: ink.text, size: 15.5 });
  },
  note: 'მწვანე ხაზი გაუსის ზედაპირია. მას ისეთ ფორმას ვაძლევთ, რომ ველი ზედაპირის ყველა წერტილში ერთნაირი ან ზედაპირის პარალელური იყოს. ამ შემთხვევაში ნაკადი უბრალო გამრავლებით გამოითვლება.',
});

/* ---------- მუშაობა და პოტენციალი ---------- */
const routes: P2[][] = [[[130, 200], [510, 90]], [[130, 200], [510, 200], [510, 90]], Array.from({ length: 41 }, (_, i): P2 => { const k = i / 40; return [130 + 380 * k, 200 - 110 * k - Math.sin(k * Math.PI) * 75 + Math.sin(k * Math.PI * 4) * 22]; })];
export const WorkPath = fig({
  h: 320, label: 'ერთგვაროვან ველში შესრულებული მუშაობა გზის ფორმაზე არ არის დამოკიდებული', knobs: [{ key: 'k', label: 'გზა', min: 0, max: 2, def: 0, options: ['სწორხაზობრივი', 'ტეხილი', 'მრუდი'] }],
  draw(p, _t, v) {
    for (let i = 0; i < 7; i++) p.arrow(40, 40 + i * 32, 600, 40 + i * 32, { color: '#c3cfca', w: 1.5 }); const way = routes[v.k], s = Math.min(1, (p.acc('s', 0.24) % 1) * 1.25); p.curve(way, { color: ink.purple, w: 3, dash: [8, 6] });
    const len = way.slice(1).map((q, i) => Math.hypot(q[0] - way[i][0], q[1] - way[i][1])), L = len.reduce((a, b) => a + b, 0); let left = s * L, at = way[way.length - 1]; for (let i = 0; i < len.length; i++) { if (left <= len[i]) { const k = left / len[i]; at = [way[i][0] + (way[i + 1][0] - way[i][0]) * k, way[i][1] + (way[i + 1][1] - way[i][1]) * k]; break; } left -= len[i]; }
    p.ball(130, 200, 7, ink.text); p.ball(510, 90, 7, ink.text); p.text('A', 112, 216, { bold: true, color: ink.text, size: 20 }); p.text('B', 534, 88, { bold: true, color: ink.text, size: 20 }); p.arrow(at[0], at[1], at[0] + 46, at[1], { color: ink.orange, w: 4 }); p.ball(at[0], at[1], 12, ink.plus, '+');
    const w = (at[0] - 130) / 380; p.rect(130, 268, 380, 20, '#f4f6f5', ink.line, 4); if (w > 0.01) p.rect(130, 268, 380 * w, 20, ink.green, undefined, 4); p.text('მუშაობა', 82, 278, { size: 15 }); p.text(`${(w * 100).toFixed(0)}%`, 545, 278, { bold: true, color: ink.green }); p.text(`გავლილი გზა: ${(L / 100).toFixed(1)} cm, გადაადგილება ველის გასწვრივ: 3,8 cm`, 320, 308, { size: 14.5 });
  },
  note: 'ელექტრული ძალა მარჯვნივ მოქმედებს. ვერტიკალური გადაადგილებისას ძალა მოძრაობის მართობულია და მუშაობას არ ასრულებს. ამიტომ სამივე გზაზე მუშაობა ერთნაირია და მხოლოდ საწყისი და საბოლოო წერტილების მდებარეობაზეა დამოკიდებული.',
});
export const PairEnergy = fig({
  h: 335, still: true, label: 'ორი მუხტის ურთიერთქმედების ენერგია მანძილის მიხედვით', knobs: [{ key: 's', label: 'მუხტების ნიშანი', min: 0, max: 1, def: 0, options: ['ერთნაირი', 'სხვადასხვა'] }, { key: 'r', label: 'მანძილი', min: 2, max: 14, step: 0.5, def: 5, show: (v) => `${v} cm` }],
  draw(p, _t, v) {
    const q = v.s ? -1 : 1, W = (r: number) => (q * K * 1e-14) / (r / 100) * 1e3, X = (r: number) => 70 + r * 26, y0 = v.s ? 90 : 290, Y = (w: number) => y0 - w * 44; axes(p, 70, y0, 450, v.s ? 300 : 90); p.line(70, y0, 450, y0, { color: ink.soft }); const c: P2[] = []; for (let r = 2; r <= 14.4; r += 0.1) c.push([X(r), Y(W(r))]); p.curve(c, { color: ink.green, w: 3.6 });
    p.ball(X(v.r), Y(W(v.r)), 9, ink.orange); for (const r of [4, 8, 12]) p.text(`${r}`, X(r), v.s ? y0 - 15 : y0 + 17, { size: 14 }); p.text('მანძილი, cm', 390, v.s ? y0 - 34 : y0 + 34, { size: 14 }); p.text('ენერგია', 44, v.s ? 312 : 78, { size: 14 });
    const x1 = 110, x2 = x1 + v.r * 20, y = 34, L = Math.min(v.s ? v.r * 9 : 60, 14 + 90 / (v.r * v.r) * 5); p.ball(x1, y, 14, ink.plus, '+'); p.ball(x2, y, 14, v.s ? ink.minus : ink.plus, v.s ? '-' : '+'); if (!v.s || v.r > 3) p.arrow(x2 + (v.s ? -16 : 16), y, x2 + (v.s ? -16 - Math.max(8, Math.min(L, v.r * 20 - 40)) : 16 + L), y, { color: ink.orange, w: 4 });
    p.text(`W = ${W(v.r).toFixed(2)} mJ`, 545, 150, { bold: true, color: ink.text, size: 21 }); p.text(v.s ? 'მიიზიდავს' : 'განიზიდავს', 545, 186, { size: 16 }); p.text(v.s ? 'დასაშორებლად' : 'მისაახლოებლად', 545, 224, { size: 14.5 }); p.text('ენერგიაა საჭირო', 545, 244, { size: 14.5 });
  },
  note: (v) => (v.s ? 'სხვადასხვა ნიშნის მუხტების ენერგია უარყოფითია. ეს ნიშნავს, რომ მათ დასაშორებლად მუშაობა უნდა შევასრულოთ. ელექტრონი ატომის ბირთვთან სწორედ ასე არის დაკავშირებული.' : 'ერთნაირი ნიშნის მუხტების ენერგია დადებითია და მიახლოებისას იზრდება. თუ მუხტებს გავათავისუფლებთ, ეს ენერგია მათ მოძრაობად გარდაიქმნება.'),
});
const maps: [number, number, number][][] = [[[320, 150, 1]], [[210, 150, 1], [430, 150, -1]], [[210, 150, 1], [430, 150, 1]]];
const phi = (k: number, x: number, y: number) => maps[k].reduce((s, [a, b, q]) => s + (q * 9000) / Math.max(12, Math.hypot(x - a, y - b)), 0);
export const PotentialMap = fig({
  h: 320, still: true, label: 'პოტენციალის რუკა: ეკვიპოტენციური წირები და ველის მიმართულება', knobs: [{ key: 'k', label: 'მუხტები', min: 0, max: 2, def: 1, options: ['+', '+ და −', '+ და +'] }, { key: 'x', label: 'წერტილი x', min: 30, max: 610, step: 5, def: 320, show: (v) => `${(v / 10).toFixed(1)} cm` }, { key: 'y', label: 'წერტილი y', min: 20, max: 280, step: 5, def: 80, show: (v) => `${((300 - v) / 10).toFixed(1)} cm` }],
  draw(p, _t, v) {
    // ერთი ფერის ზოლი 15 ვოლტს შეესაბამება, ხოლო ზოლების საზღვარი ეკვიპოტენციური წირია
    const c = p.c, S = 2.5; for (let y = 0; y < 300; y += S) for (let x = 0; x < 640; x += S) { const u = Math.max(-150, Math.min(150, Math.round(phi(v.k, x + S / 2, y + S / 2) / 15) * 15)), a = Math.abs(u) / 150; c.globalAlpha = 1; c.fillStyle = u >= 0 ? `rgb(${255 - 20 * a},${250 - 150 * a},${246 - 160 * a})` : `rgb(${246 - 170 * a},${250 - 110 * a},${255 - 20 * a})`; c.fillRect(x, y, S + 0.6, S + 0.6); }
    for (const [x, y, q] of maps[v.k]) p.ball(x, y, 16, q > 0 ? ink.plus : ink.minus, q > 0 ? '+' : '-'); const h = 1, ex = -(phi(v.k, v.x + h, v.y) - phi(v.k, v.x - h, v.y)) / 2, ey = -(phi(v.k, v.x, v.y + h) - phi(v.k, v.x, v.y - h)) / 2, e = Math.hypot(ex, ey), L = Math.min(80, 22 + e * 45);
    if (e > 0.004) p.arrow(v.x, v.y, v.x + (ex / e) * L, v.y + (ey / e) * L, { color: ink.text, w: 4 }); p.ball(v.x, v.y, 8, ink.yellow); p.ring(v.x, v.y, 8, 8, { color: ink.text, w: 2 });
    p.text(`φ = ${Math.round(phi(v.k, v.x, v.y))} V`, 190, 311, { bold: true, color: ink.text, size: 17 }); p.text(`E = ${eng(Number((e * 1000).toPrecision(2)), 'V/m')}`, 450, 311, { bold: true, color: ink.text, size: 17 });
  },
  note: 'ერთი ფერის ზოლში პოტენციალი თითქმის ერთნაირია, ხოლო ორი ზოლის საზღვარი ეკვიპოტენციური წირია. შავი ისარი ველის მიმართულებას გვიჩვენებს. ის ყოველთვის ზოლების მართობულია და პოტენციალის შემცირებისკენ არის მიმართული. სადაც ზოლები ვიწროა, ველი ძლიერია. თითოეული მუხტი 1 nC-ია.',
});

/* ---------- ატომი ---------- */
const lines: [number, string][] = [[380, '#7a3fd0'], [450, '#3558d8'], [495, '#1f9e9e'], [570, '#3aa844'], [590, '#d9b420'], [620, '#e07b1f'], [750, '#cf2a27']];
export const lightColor = (nm: number) => (nm < 380 || nm > 750 ? '#8b9791' : lines.find(([m]) => nm <= m)?.[1] ?? '#cf2a27');
export const StandingWave = fig({
  h: 320, label: 'ელექტრონის ტალღა ბირთვის გარშემო: მხოლოდ მთელი რაოდენობის ტალღა იკვრება', knobs: [{ key: 'n', label: 'ტალღების რაოდენობა ორბიტაზე', min: 2, max: 7, step: 0.25, def: 4, show: (v) => `${v}` }],
  draw(p, t, v) {
    const ok = Number.isInteger(v.n), cx = 210, cy = 160, R = 100, A = 20, osc = Math.cos(t * 3.2), amp = p.ease('a', ok ? 1 : 0.35, 4), c: P2[] = []; p.ring(cx, cy, R, R, { color: ink.line, w: 1.8, dash: [6, 6] });
    if (!ok) for (let turn = 1; turn < 4; turn++) { const g: P2[] = []; for (let i = 0; i <= 240; i++) { const a = (i / 240) * 6.2832, r = R + A * osc * Math.sin(v.n * (a + turn * 6.2832)) * 0.9; g.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } p.curve(g, { color: ink.grey, w: 1.5, alpha: 0.55 }); }
    for (let i = 0; i <= 360; i++) { const a = (i / 360) * 6.2832, r = R + A * osc * Math.sin(v.n * a) * (ok ? amp : 0.9); c.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } p.curve(c, { color: ok ? ink.green : ink.plus, w: 4 }); p.ball(cx, cy, 15, ink.plus, '+');
    p.text(ok ? 'ტალღა იკვრება' : 'ტალღა ვერ იკვრება', 490, 110, { bold: true, color: ok ? ink.green : ink.plus, size: 19 }); p.text(ok ? 'ასეთი მდგომარეობა' : 'გარბენები ერთმანეთს', 490, 150, { size: 16 }); p.text(ok ? 'ნებადართულია' : 'აქრობს', 490, 173, { size: 16 }); p.text(`${v.n} ტალღა ორბიტაზე`, 490, 220, { size: 16, color: ink.text });
  },
  note: 'ელექტრონს ატომში ტალღის თვისებებიც აქვს. თუ ორბიტის სიგრძეზე ტალღების მთელი რაოდენობა ეტევა, ყოველი ახალი გარბენი წინას ემთხვევა და ტალღა მდგრადია. სხვა შემთხვევაში გარბენები ერთმანეთს აბათილებს. ეს სურათი გამარტივებულია: სინამდვილეში ელექტრონი ბირთვის გარშემო სივრცეშია განაწილებული და ზუსტი ორბიტა არ აქვს.',
});
/** გამოსხივებისას საბოლოო დონე ყოველთვის საწყისზე დაბალია, ხოლო შთანთქმისას მაღალი. */
export const linkLevels = (v: Record<string, number>, key: string) => {
  const up = v.m === 1; let { a, b } = v; if (key === 'm') [a, b] = [b, a];
  if (key === 'b') { b = up ? Math.max(2, b) : Math.min(5, b); a = up ? Math.min(a, b - 1) : Math.max(a, b + 1); } else { a = up ? Math.min(5, a) : Math.max(2, a); b = up ? Math.max(b, a + 1) : Math.min(b, a - 1); }
  return { ...v, a, b };
};
const EH = (n: number) => -13.6 / (n * n), levelY = (n: number) => 40 + Math.pow(1 / (n * n), 0.55) * 260;
const ladder = (p: Pen, bold: number[]) => { for (let n = 1; n <= 6; n++) { const on = bold.includes(n); p.line(165, levelY(n), 340, levelY(n), { color: on ? ink.text : ink.grey, w: on ? 3.4 : 2 }); if (n < 5) { p.text(`n = ${n}`, 36, levelY(n), { size: 15 }); p.text(`${EH(n).toFixed(1)} eV`, 112, levelY(n), { size: 14 }); } } p.text('n = 5, 6', 112, levelY(6) - 6, { size: 13 }); };
const packet = (p: Pen, x: number, y: number, nm: number, color: string) => { const d = Math.max(6, Math.min(20, nm / 45)), w: P2[] = []; for (let i = 0; i <= 60; i++) w.push([x + i, y + Math.sin((i / d) * 6.2832) * 9 * Math.sin((i / 60) * Math.PI)]); p.curve(w.filter(([q]) => q > 236 && q < 632), { color, w: 3.4 }); };
export const Levels = fig({
  h: 350, label: 'წყალბადის ატომის ენერგეტიკული დონეები, სინათლის გამოსხივება და შთანთქმა', link: linkLevels,
  knobs: [{ key: 'm', label: 'მოვლენა', min: 0, max: 1, def: 0, options: ['გამოსხივება', 'შთანთქმა'] }, { key: 'a', label: 'საწყისი დონე', min: 1, max: 6, step: 1, def: 3 }, { key: 'b', label: 'საბოლოო დონე', min: 1, max: 6, step: 1, def: 2 }],
  draw(p, _t, v) {
    const from = levelY(v.a), to = levelY(v.b), dE = Math.abs(EH(v.a) - EH(v.b)), nm = 1240 / dE, col = lightColor(nm), s = p.acc('s', 0.42) % 1, my = (from + to) / 2; ladder(p, [v.a, v.b]);
    const at = v.m ? 0.5 : 0.3, k = s < at ? 0 : s < at + 0.15 ? (s - at) / 0.15 : 1;
    if (v.m) { if (s < 0.5) packet(p, 580 - s * 690, from, nm, col); p.arrow(300, from - 5, 300, to + 5, { color: ink.grey, w: 2 }); } else { if (s > 0.42) packet(p, 250 + (s - 0.42) * 560, my, nm, col); p.arrow(300, from + 5, 300, to - 5, { color: ink.grey, w: 2 }); }
    p.electron(225, from + (to - from) * k, 10);
    p.rect(440, 200, 176, 98, '#fff', ink.line, 8); p.text(`ΔE = ${dE.toFixed(2)} eV`, 528, 224, { bold: true, color: ink.text, size: 17 }); p.text(`λ = ${Math.round(nm)} nm`, 528, 250, { bold: true, color: col, size: 17 }); p.text(nm < 380 ? 'ულტრაიისფერი' : nm > 750 ? 'ინფრაწითელი' : 'ხილული სინათლე', 528, 276, { size: 14.5 });
  },
  note: (v) => v.m ? 'შთანთქმისას ატომზე დაცემული ფოტონი ქრება, ხოლო მისი ენერგია ელექტრონს გადაეცემა და ის უფრო მაღალ დონეზე გადადის. ამიტომ საბოლოო დონე საწყისზე ყოველთვის მაღალია. აირჩიე გადასვლა 2 → 3 და შეადარე გამოსხივებას 3 → 2: ფოტონის ენერგია ორივე შემთხვევაში ერთნაირია.' : 'გამოსხივებისას ელექტრონი უფრო დაბალ დონეზე გადადის, ხოლო ენერგიათა სხვაობას ერთი ფოტონის სახით გასცემს. ამიტომ საბოლოო დონე საწყისზე ყოველთვის დაბალია. აირჩიე გადასვლა 3 → 2: სწორედ ის იძლევა წყალბადის წითელ სინათლეს.',
});
const shots = [9, 10.2, 11.5, 12.09, 15];
/** რა ემართება ფოტონს: დონის ნომერი, 0 თუ გაივლის, Infinity თუ ელექტრონს მოწყვეტს. */
export const absorbs = (e: number) => (e >= 13.6 ? Infinity : [2, 3, 4, 5, 6].find((n) => Math.abs(EH(n) - EH(1) - e) < 0.02) ?? 0);
export const PhotonHit = fig({
  h: 350, label: 'რომელ ფოტონს შთანთქავს წყალბადის ატომი', knobs: [{ key: 'k', label: 'ფოტონის ენერგია', min: 0, max: 4, def: 1, options: shots.map((e) => `${e} eV`) }],
  draw(p, _t, v) {
    const e = shots[v.k], n = absorbs(e), s = p.acc('s', 0.36) % 1, y1 = levelY(1), top = n === Infinity ? -20 : n ? levelY(n) : y1, hit = 0.42, k = s < hit || !n ? 0 : Math.min(1, (s - hit) / 0.16), x = 580 - s * 770; ladder(p, n && n !== Infinity ? [1, n] : [1]);
    p.line(165, 24, 340, 24, { color: ink.orange, w: 1.6, dash: [6, 5] }); p.text('0 eV', 112, 20, { size: 13, color: '#a35f17' });
    const want = levelY(1 / Math.sqrt(Math.max(1e-4, 1 - e / 13.6))); if (!n) { p.line(300, y1 - 4, 300, want, { color: ink.plus, w: 2, dash: [5, 5] }); p.line(285, want, 315, want, { color: ink.plus, w: 3 }); } else p.arrow(300, y1 - 5, 300, Math.max(16, top + 5), { color: ink.green, w: 2.4 });
    if (n ? s < hit : true) { const w: P2[] = []; for (let i = 0; i <= 60; i++) w.push([x + i, y1 + Math.sin((i / 8) * 6.2832) * 9 * Math.sin((i / 60) * Math.PI)]); p.curve(w.filter(([q]) => q < 632 && q > 20), { color: ink.purple, w: 3.4 }); } p.electron(225, y1 + (top - y1) * k, 10);
    const [a, b] = n === Infinity ? ['ელექტრონი ატომს', 'ტოვებს'] : n ? ['ფოტონი', 'შთაინთქა'] : ['ფოტონმა ატომი', 'გაიარა']; p.text(a, 500, 110, { bold: true, color: n ? ink.green : ink.plus, size: 18 }); p.text(b, 500, 134, { bold: true, color: n ? ink.green : ink.plus, size: 18 });
    p.text(n === Infinity ? `კინეტიკური ენერგია ${(e - 13.6).toFixed(1)} eV` : n ? `გადასვლა 1 → ${n}` : 'ასეთი დონე არ არსებობს', 500, 172, { size: 15.5 });
  },
  note: (v) => { const n = absorbs(shots[v.k]); return n === Infinity ? 'თუ ფოტონის ენერგია 13,6 eV-ს აღემატება, ელექტრონი ატომს სრულად წყდება. ამ მოვლენას იონიზაცია ეწოდება. ზედმეტი ენერგია ელექტრონს კინეტიკური ენერგიის სახით რჩება.' : n ? `ფოტონის ენერგია პირველ და მე-${n} დონეებს შორის სხვაობას ზუსტად ემთხვევა, ამიტომ ატომი მას შთანთქავს.` : 'წითელი ხაზი გვიჩვენებს, ელექტრონი ამ ენერგიით რა სიმაღლეზე ავიდოდა. იქ დონე არ არის, ამიტომ ატომი ფოტონს ვერ შთანთქავს და სინათლე გაივლის.'; },
});
const atoms: [string, number[]][] = [['წყალბადი', [1]], ['ნახშირბადი', [2, 4]], ['ნეონი', [2, 8]], ['ალუმინი', [2, 8, 3]], ['სილიციუმი', [2, 8, 4]], ['სპილენძი', [2, 8, 18, 1]]];
export const Shells = fig({
  h: 330, label: 'ელექტრონების განაწილება შრეებზე', knobs: [{ key: 'k', label: 'ატომი', min: 0, max: 5, def: 5, options: atoms.map((a) => a[0]) }],
  draw(p, t, v) {
    const [name, sh] = atoms[v.k], cx = 210, cy = 165, last = sh.length - 1; sh.forEach((n, i) => { const R = 44 + i * 33, out = i === last; p.ring(cx, cy, R, R, { color: out ? ink.orange : ink.line, w: out ? 2.6 : 1.8 }); for (let k = 0; k < n; k++) { const a = (k / n) * 6.2832 + t * (0.5 - i * 0.09); p.ball(cx + Math.cos(a) * R, cy + Math.sin(a) * R, 6.5, out ? ink.orange : ink.minus, '-'); } });
    p.ball(cx, cy, 24, ink.plus); p.text(`+${sh.reduce((a, b) => a + b, 0)}`, cx, cy, { bold: true, color: '#fff', size: 18 }); p.text(name, 490, 60, { bold: true, color: ink.text, size: 22 }); sh.forEach((n, i) => p.text(`შრე ${i + 1}: ${n} ელექტრონი (მაქს. ${2 * (i + 1) ** 2})`, 490, 104 + i * 28, { size: 15.5, color: i === last ? '#a35f17' : ink.soft, bold: i === last }));
    p.text(`სავალენტო ელექტრონი: ${sh[last]}`, 490, 250, { bold: true, color: '#a35f17', size: 17 });
  },
  note: (v) => ['წყალბადს მხოლოდ ერთი ელექტრონი აქვს.', 'ნახშირბადის გარე შრეში ოთხი ელექტრონია. მეზობელ ატომებთან ბმებს სწორედ ისინი ქმნის.', 'ნეონის გარე შრე სრულად შევსებულია, ამიტომ ის სხვა ატომებთან თითქმის არ ურთიერთქმედებს.', 'ალუმინის სამი გარე ელექტრონი ბირთვთან სუსტად არის დაკავშირებული, ამიტომ ალუმინი კარგი გამტარია.', 'სილიციუმის ოთხი გარე ელექტრონი მეზობელ ატომებთან ბმებში მონაწილეობს.', 'სპილენძის შიგა შრეებში 28 ელექტრონია, რომლებიც ბირთვის მუხტის დიდ ნაწილს ეკრანირებს. ერთადერთი გარე ელექტრონი ატომს ადვილად წყდება, ამიტომ სპილენძი შესანიშნავი გამტარია.'][v.k],
});

/* ---------- წრედები ---------- */
export const solveLoops = (e1: number, e2: number, r1: number, r2: number, r3: number) => { const u = (e1 / r1 + e2 / r2) / (1 / r1 + 1 / r2 + 1 / r3); return { u, i1: (e1 - u) / r1, i2: (e2 - u) / r2, i3: u / r3 }; };
export const TwoLoops = fig({
  h: 385, label: 'ორკონტურიანი წრედი და პოტენციალის ცვლილება კონტურის შემოვლისას', knobs: [{ key: 'a', label: 'ℰ₁', min: 0, max: 10, step: 0.5, def: 5, show: (v) => `${v} V` }, { key: 'b', label: 'ℰ₂', min: 0, max: 10, step: 0.5, def: 3, show: (v) => `${v} V` }],
  draw(p, _t, v) {
    const { u, i1, i2, i3 } = solveLoops(v.a, v.b, 1, 1, 2), T = 40, B = 190, L = 70, M = 320, R = 570, w = { w: 2.8 }; p.curve([[L, B], [L, T], [R, T], [R, B], [L, B]], w); p.line(M, T, M, B, w);
    const run = (path: P2[], i: number, k: string, col: string) => { const s = p.acc(k, i * 0.05); for (let n = 0; n < 9; n++) { const q = (((n / 9 + s) % 1) + 1) % 1, len = path.slice(1).map((b, j) => Math.hypot(b[0] - path[j][0], b[1] - path[j][1])); let left = q * len.reduce((a, b) => a + b, 0), j = 0; while (j < len.length - 1 && left > len[j]) left -= len[j++]; const f = left / len[j]; p.ball(path[j][0] + (path[j + 1][0] - path[j][0]) * f, path[j][1] + (path[j + 1][1] - path[j][1]) * f, 5, col); } };
    run([[M, B], [L, B], [L, T], [M, T]], i1, 's1', ink.orange); run([[M, B], [R, B], [R, T], [M, T]], i2, 's2', ink.purple); run([[M, T], [M, B]], i3, 's3', ink.green);
    for (const [x, e, n] of [[L, v.a, '₁'], [R, v.b, '₂']] as const) { p.rect(x - 24, 98, 48, 34, '#fff', undefined, 0); p.line(x - 22, 106, x + 22, 106, { w: 3 }); p.line(x - 12, 122, x + 12, 122, { w: 5 }); p.text('+', x - 32, 96, { bold: true, color: ink.plus, size: 18 }); p.text(`ℰ${n} = ${e} V`, x + (x === L ? 66 : -66), 114, { size: 15, bold: true, color: ink.text }); }
    for (const [x, y, t, vert] of [[195, T, 'R₁ 1 kΩ', 0], [445, T, 'R₂ 1 kΩ', 0], [M, 115, 'R₃ 2 kΩ', 1]] as const) { if (vert) { p.rect(x - 12, y - 30, 24, 60, '#fff', ink.text, 2, 2.6); p.text(t, x + 52, y, { size: 14.5, color: ink.text }); } else { p.rect(x - 30, y - 12, 60, 24, '#fff', ink.text, 2, 2.6); p.text(t, x, y + 28, { size: 14.5, color: ink.text }); } }
    const mA = (i: number) => `${i.toFixed(2)} mA`; p.text(`I₁ = ${mA(i1)}`, 195, 14, { bold: true, color: '#a35f17', size: 16 }); p.text(`I₂ = ${mA(i2)}`, 445, 14, { bold: true, color: ink.purple, size: 16 }); p.text(`I₃ = ${mA(i3)}`, M, 212, { bold: true, color: ink.green, size: 16 }); p.ball(M, T, 6, ink.text); p.ball(M, B, 6, ink.text);
    // პირველი კონტურის შემოვლა
    const y0 = 360, S = 11, pts: P2[] = [[80, 0], [170, 0], [170, v.a], [310, v.a], [310, u], [450, u], [450, 0], [560, 0]].map(([x, q]) => [x, y0 - q * S]); axes(p, 80, y0, 580, 236); p.curve(pts, { color: ink.orange, w: 3.4 }); p.text('φ', 64, 246, { bold: true }); if (v.a > 1.9) p.text('ℰ₁', 150, y0 - v.a * S * 0.5, { size: 15 }); if (Math.abs(v.a - u) > 1.9) p.text('I₁R₁', 336, y0 - (v.a + u) * S * 0.5, { size: 15 }); if (u > 1.9) p.text('I₃R₃', 476, y0 - u * S * 0.5, { size: 15 }); p.text('პირველი კონტური', 500, 246, { size: 14.5 });
  },
  note: (v) => { const { i1, i2, i3 } = solveLoops(v.a, v.b, 1, 1, 2); return <>კვანძში I₁ + I₂ = {i1.toFixed(2)} + ({i2.toFixed(2)}) = {i3.toFixed(2)} mA = I₃. {i2 < -0.004 ? 'I₂ უარყოფითია, ანუ მეორე წყაროს დენი არჩეული მიმართულების საპირისპიროდ გადის: ის ენერგიას იღებს, თითქოს იმუხტება.' : i1 < -0.004 ? 'I₁ უარყოფითია, ანუ დენი პირველ წყაროში საპირისპირო მიმართულებით გადის.' : 'ორივე წყარო წრედს ენერგიას აწვდის.'} ქვედა გრაფიკზე პირველი კონტურის შემოვლისას პოტენციალი საწყის მნიშვნელობას უბრუნდება.</>; },
});
export const PotSeries = fig({
  h: 300, label: 'პოტენციომეტრი, როგორც ორი მიმდევრობით ჩართული რეზისტორი', knobs: [{ key: 'k', label: 'სახელური', min: 0, max: 100, step: 5, def: 40, show: (v) => `${v}%` }],
  draw(p, _t, v) {
    const k = p.ease('k', v.k / 100), x0 = 120, x1 = 520, x = x0 + (x1 - x0) * k, y = 90; p.line(40, y, x0, y, { w: 3 }); p.line(x1, y, 600, y, { w: 3 }); if (k > 0.004) p.rect(x0, y - 16, x - x0, 32, ink.orange, undefined, 0); if (k < 0.996) p.rect(x, y - 16, x1 - x, 32, ink.purple, undefined, 0); p.rect(x0, y - 16, x1 - x0, 32, undefined, ink.text, 2, 2.6); p.arrow(x, 30, x, y - 18, { w: 5 }); p.text('W', x, 18, { bold: true, color: ink.text }); p.text('1', 32, y, { bold: true, color: ink.text }); p.text('2', 610, y, { bold: true, color: ink.text });
    const s = p.acc('s', 0.09); for (let i = 0; i < 14; i++) p.ball(44 + ((i / 14 + s) % 1) * 552, y, 5, ink.yellow);
    const a = (v.k / 100) * 10, U = (v.k / 100) * 6; for (const [cx, n, r, u, c] of [[180, '1–W', a, U, '#a35f17'], [460, 'W–2', 10 - a, 6 - U, ink.purple]] as const) { p.text(`${n} = ${n1(r)} kΩ`, cx, 140, { bold: true, color: c, size: 17 }); p.text(`U = ${u.toFixed(2)} V`, cx, 166, { bold: true, color: c, size: 17 }); }
    p.rect(120, 200, 400, 30, undefined, ink.text, 2); if (U > 0.03) p.rect(120, 200, (400 * U) / 6, 30, ink.orange, undefined, 0); if (U < 5.97) p.rect(120 + (400 * U) / 6, 200, 400 - (400 * U) / 6, 30, ink.purple, undefined, 0); p.text('სრული ძაბვა 6 V', 320, 252, { size: 16 }); p.text('სრული წინაღობა 10 kΩ, დენი 0,6 mA', 320, 280, { bold: true, color: ink.green, size: 16.5 });
  },
  note: 'მცოცი კონტაქტი გამტარ შრეს ორ მიმდევრობით რეზისტორად ყოფს. სახელურის ტრიალისას ერთი ნაწილი იზრდება, ხოლო მეორე იმდენითვე მცირდება. სრული წინაღობა და დენი უცვლელია, იცვლება მხოლოდ ძაბვის განაწილება.',
});
