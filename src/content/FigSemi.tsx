import { eng } from '../model/library';
import { ink, Pen, rnd } from '../ui/Figure';
import { fig } from './FigDirect';

type P2 = [number, number];
const mod = (a: number, b: number) => ((a % b) + b) % b;
const wave = (p: Pen, x: number, y: number, a: number, L: number, color: string, tight = 1) => { const c: P2[] = []; for (let s = 0; s <= L; s += 1.5) { const q = Math.sin(s * 0.55 * tight) * 5; c.push([x + Math.cos(a) * s - Math.sin(a) * q, y + Math.sin(a) * s + Math.cos(a) * q]); } p.curve(c, { color, w: 2.4 }); p.head(x + Math.cos(a) * (L + 9), y + Math.sin(a) * (L + 9), a, { color }, 9); };

/* ---------- სინათლე და მინარევი ---------- */
export const LightPairs = fig({
  h: 290, label: 'სინათლე ნახევარგამტარში ელექტრონებსა და ხვრელებს ათავისუფლებს', knobs: [{ key: 'L', label: 'განათება', min: 0, max: 1, def: 0.5, show: (v) => `${Number((0.1 * 10 ** (v * 4)).toPrecision(2))} lx, ${v < 0.2 ? 'სიბნელე' : v < 0.55 ? 'ბინდი' : v < 0.85 ? 'განათებული ოთახი' : 'ღრუბლიანი დღე'}` }],
  draw(p, t, v) {
    p.rect(90, 70, 390, 180, '#e6e9f2', ink.line); for (let i = 0; i < 8; i++) for (let j = 0; j < 4; j++) p.ball(118 + i * 48, 94 + j * 44, 9, '#b9c2da');
    p.rect(74, 70, 16, 180, ink.copper, undefined, 2); p.rect(480, 70, 16, 180, ink.copper, undefined, 2); p.text('+', 50, 160, { size: 26, bold: true, color: ink.plus }); p.text('−', 520, 160, { size: 26, bold: true, color: ink.minus });
    type Q = { x: number; y: number; a: number; hx: number; vy: number }; const s: Q[] = (p.store.s ??= []), rate = 0.15 + v.L * 7; p.store.next = (p.store.next ?? 0) + rate * p.dt; const f: { x: number; y: number; k: number }[] = (p.store.f ??= []);
    if (p.store.next > 1) { p.store.next = 0; f.push({ x: 130 + Math.random() * 310, y: 105 + Math.random() * 120, k: 0 }); }
    for (const q of f) { q.k += p.dt * 2.4; const L = 190, d = (1 - Math.min(1, q.k)) * L; wave(p, q.x - d * 0.35 - 20, q.y - d - 44, 1.22, 28, ink.yellow); if (q.k >= 1) s.push({ x: q.x, y: q.y, a: 0, hx: q.x, vy: (Math.random() - 0.5) * 14 }); } p.store.f = f.filter((q) => q.k < 1);
    for (const q of s) { q.a += p.dt; q.x -= 62 * p.dt; q.hx += 24 * p.dt; q.y += q.vy * p.dt; if (q.hx < 474) p.hole(q.hx, q.y + 8, 7); if (q.x > 96) p.electron(q.x, q.y - 6, 7); } p.store.s = s.filter((q) => q.a < 5 && (q.x > 90 || q.hx < 478));
    const g = p.ease('g', v.L, 3), R = 10000 * (0.01 * 10 ** (g * 4)) ** -0.7, h = 165 - g * 145; p.rect(560, 235 - h, 36, h, ink.orange, undefined, 3); p.line(545, 235, 612, 235, { color: ink.soft }); p.text(eng(R, 'Ω'), 578, 222 - h, { bold: true, color: ink.text, size: 16 }); p.text('წინაღობა', 575, 256, { bold: true, size: 16 }); p.text(`თავისუფალი წყვილი: ${s.length}`, 285, 272, { bold: true, color: ink.text });
  },
  note: 'ფოტონი ბმას წყვეტს და ელექტრონს ათავისუფლებს. გათავისუფლებული ელექტრონი პლიუსისკენ მოძრაობს, ხვრელი კი მინუსისკენ, და ორივე ერთი მიმართულების დენს ქმნის. რაც უფრო ძლიერია განათება, მით მეტი წყვილი ჩნდება და მით ნაკლებია წინაღობა. სვეტის სკალა ლოგარითმულია, ანუ განათების ათჯერ გაზრდა მის სიმაღლეს ყოველთვის ერთნაირად ამცირებს.',
});
export const Doping = fig({
  h: 300, label: 'სილიციუმის კრისტალი მინარევის გარეშე და მინარევით', knobs: [{ key: 'k', label: 'კრისტალი', min: 0, max: 2, def: 1, options: ['სუფთა', 'ფოსფორით (n)', 'ბორით (p)'] }, { key: 'e', label: 'ძაბვა', min: 0, max: 1, def: 0, options: ['არ არის', 'მოდებულია'] }],
  draw(p, t, v) {
    const X = (i: number) => 75 + i * 70, Y = (j: number) => 40 + j * 62, special = (i: number, j: number) => v.k > 0 && ((i === 2 && j === 1) || (i === 5 && j === 2));
    if (p.store.k !== v.k) { p.store.k = v.k; p.store.free = [[X(2) + 22, Y(1) - 20, 0], [X(5) + 20, Y(2) + 20, 2]]; p.store.h = [{ i: 1, j: 1, k: 1, fi: 1, fj: 1 }, { i: 5, j: 2, k: 1, fi: 5, fj: 2 }]; }
    const hs: { i: number; j: number; k: number; fi: number; fj: number }[] = p.store.h, gone = (i: number, j: number) => v.k === 2 && hs.some((h) => h.i === i && h.j === j);
    for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) {
      if (i < 7) { p.line(X(i) + 16, Y(j) - 5, X(i + 1) - 16, Y(j) - 5, { color: ink.line, w: 2 }); p.line(X(i) + 16, Y(j) + 5, X(i + 1) - 16, Y(j) + 5, { color: ink.line, w: 2 }); p.electron(X(i) + 27 + Math.sin(t * 5 + i * 3 + j) * 1.5, Y(j) - 5, 5); if (!gone(i, j)) p.electron(X(i) + 43 + Math.sin(t * 5 + i + j * 4) * 1.5, Y(j) + 5, 5); }
      if (j < 3) { for (const s of [-5, 5]) { p.line(X(i) + s, Y(j) + 16, X(i) + s, Y(j + 1) - 16, { color: ink.line, w: 2 }); p.electron(X(i) + s, Y(j) + 31 + s + Math.sin(t * 5 + i * 2 + j + s) * 1.5, 5); } }
    }
    if (v.k === 1) for (const f of p.store.free as number[][]) { if (Math.random() < p.dt * 3) f[2] = Math.random() * 7; f[0] += (Math.cos(f[2]) * 60 - (v.e ? 55 : 0)) * p.dt; f[1] += Math.sin(f[2]) * 60 * p.dt; f[0] = mod(f[0] - 60, 520) + 60; f[1] = Math.max(30, Math.min(236, f[1])); p.glow(f[0], f[1], 24, ink.yellow, 0.9); p.electron(f[0], f[1], 9); }
    if (v.k === 2) for (const h of hs) {
      h.k += p.dt * 1.4; if (h.k > 1.5) { h.fi = h.i; h.fj = h.j; const r = Math.random(); let [a, b] = r < 0.25 && !v.e ? [-1, 0] : r < 0.75 ? [1, 0] : [0, Math.random() < 0.5 ? 1 : -1]; if (h.i + a > 6) { h.i = 0; h.fi = 0; a = 0; } if (h.i + a < 0) a = 1; if (h.j + b < 0 || h.j + b > 3) b = -b; if (!hs.some((q) => q !== h && q.i === h.i + a && q.j === h.j + b)) { h.i += a; h.j += b; } h.k = 0; }
      const k = Math.min(1, h.k), x0 = X(h.i) + 43, y0 = Y(h.j) + 5, x1 = X(h.fi) + 43, y1 = Y(h.fj) + 5; p.hole(x0, y0, 9); if (k < 1 && (h.i !== h.fi || h.j !== h.fj)) p.electron(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k - Math.sin(k * Math.PI) * 14, 6);
    }
    for (let j = 0; j < 4; j++) for (let i = 0; i < 8; i++) { const q = special(i, j); p.ball(X(i), Y(j), 16, q ? (v.k === 1 ? ink.purple : ink.orange) : '#8f9cb8'); p.text(q ? (v.k === 1 ? 'P' : 'B') : 'Si', X(i), Y(j) + 1, { size: 14, bold: true, color: '#fff' }); }
    if (v.e) { p.text('+', 28, 133, { size: 26, bold: true, color: ink.plus }); p.text('−', 612, 133, { size: 26, bold: true, color: ink.minus }); } p.text(['ყველა ელექტრონი ბმაშია', 'მეხუთე ელექტრონი თავისუფალია', 'ერთ ბმას ელექტრონი აკლია'][v.k], 320, 278, { bold: true, color: ink.text });
  },
  note: (v) => ['სილიციუმის თითოეული ატომი ოთხ მეზობელ ატომს უკავშირდება და თითოეულ ბმაში ორი ელექტრონი მონაწილეობს. თავისუფალი მუხტი თითქმის არ არის.', 'ფოსფორს ხუთი სავალენტო ელექტრონი აქვს. ოთხი მათგანი ბმებში მონაწილეობს, მეხუთე კი კრისტალში თავისუფლად მოძრაობს. ფოსფორის ადგილას უძრავი დადებითი იონი რჩება.', 'ბორს მხოლოდ სამი სავალენტო ელექტრონი აქვს, ამიტომ ერთ ბმაში თავისუფალი ადგილი, ანუ ხვრელი რჩება. მას მეზობელი ელექტრონი იკავებს, რის შედეგადაც ხვრელი საპირისპირო მიმართულებით ინაცვლებს.'][v.k],
});

/* ---------- pn გადასასვლელი ---------- */
export const Junction = fig({
  h: 340, label: 'pn გადასასვლელი და ენერგეტიკული ბარიერი', knobs: [{ key: 'U', label: 'ძაბვა p-სა და n-ს შორის', min: -3, max: 0.75, step: 0.05, def: 0, show: (v) => `${v.toFixed(2)} V` }],
  draw(p, t, v) {
    const w = p.ease('w', 14 + 34 * Math.sqrt(Math.max(0.02, (0.8 - v.U) / 0.8)), 4), flow = p.ease('f', v.U < 0.5 ? 0 : Math.min(1, (v.U - 0.5) / 0.2), 4), C = 320;
    p.rect(60, 24, 260, 130, '#fbe9e4', undefined, 0); p.rect(320, 24, 260, 130, '#e4ecf8', undefined, 0); p.rect(C - w, 24, 2 * w, 130, '#f4f4f0', undefined, 0); p.rect(60, 24, 520, 130, undefined, ink.grey, 3);
    p.text('p', 80, 12, { bold: true, color: ink.plus }); p.text('n', 560, 12, { bold: true, color: ink.minus }); p.line(20, 89, 60, 89, { w: 3 }); p.line(580, 89, 620, 89, { w: 3 }); if (v.U) { p.text(v.U > 0 ? '+' : '−', 30, 70, { size: 24, bold: true, color: v.U > 0 ? ink.plus : ink.minus }); p.text(v.U > 0 ? '−' : '+', 610, 70, { size: 24, bold: true, color: v.U > 0 ? ink.minus : ink.plus }); }
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const y = 42 + j * 32, a = 76 + i * 28, b = 340 + i * 28; if (a < 318) { p.ring(a, y, 8, 8, { color: a > C - w ? ink.minus : '#dfb9ad', w: 1.6 }, 0, 6.3); if (a > C - w) p.line(a - 4, y, a + 4, y, { color: ink.minus }); } if (b < 575) { p.ring(b, y, 8, 8, { color: b < C + w ? ink.plus : '#b5c6e2', w: 1.6 }, 0, 6.3); if (b < C + w) { p.line(b - 4, y, b + 4, y, { color: ink.plus }); p.line(b, y - 4, b, y + 4, { color: ink.plus }); } } }
    const s = p.acc('s', flow * 0.32), room = 250 - w;
    for (let i = 0; i < 16; i++) { const y = 36 + rnd(i) * 106 + Math.sin(t * 2 + i) * 5, k = mod(rnd(i + 40) + s, 1), L = flow > 0.03 ? 255 : room, jig = Math.sin(t * 1.7 + i * 2) * 6; p.hole(66 + k * (L - 8) + jig * (1 - k), y, 6.5); p.electron(574 - k * (L - 8) + jig * (1 - k), 150 - (y - 28), 6.5); if (flow > 0.1 && k > 0.95) p.glow(C, y, 16, ink.yellow, 0.8 * flow); }
    const H = p.ease('h', 20 + Math.max(0, (0.75 - v.U)) * 23, 5), base = 306, Y = (x: number) => base - H * (x < C - w ? 1 : x > C + w ? 0 : (1 + Math.cos(((x - C + w) / (2 * w)) * Math.PI)) / 2); const c: P2[] = []; for (let x = 60; x <= 580; x += 4) c.push([x, Y(x)]); p.curve(c, { color: ink.green, w: 3 });
    for (let i = 0; i < 12; i++) { const k = mod(rnd(i + 70) + s, 1), x = flow > 0.03 ? 574 - k * 500 : 574 - rnd(i + 70) * (room - 6) + Math.sin(t * 2 + i) * 5; p.electron(x, Y(x) - 8, 6); } p.text('ელექტრონის ენერგია', 160, 178, { size: 15 }); p.text('ბარიერი', C + w + 45, base - H / 2 - 20, { size: 15, color: ink.green });
    const I = 2.5e-9 * (Math.exp(v.U / (1.75 * 0.02587)) - 1); p.text(`I = ${v.U <= 0.05 ? 'თითქმის 0' : eng(I, 'A')}`, 520, 178, { bold: true, color: ink.text });
  },
  note: (v) => v.U < -0.05 ? 'უკუმიმართულებით ჩართვისას გარე ძაბვა მუხტებს საზღვრიდან აშორებს. გაღარიბებული ფენა ფართოვდება, ბარიერი მაღლდება და დენი თითქმის არ გადის.' : v.U < 0.5 ? 'საზღვართან ელექტრონები და ხვრელები ერთმანეთს შეუერთდა და მხოლოდ უძრავი იონები დარჩა. ამ იონების ველი ახალ მუხტებს საზღვრის გადაკვეთის საშუალებას აღარ აძლევს. ასე წარმოიქმნება გაღარიბებული ფენა.' : 'პირდაპირი ჩართვისას გარე ძაბვა ბარიერს ადაბლებს, რის შედეგადაც ელექტრონები და ხვრელები საზღვარს კვეთს და ერთმანეთს უერთდება. ძაბვის მცირე ზრდა დენს მრავალჯერ ზრდის.',
});

/* ---------- გამმართველი ---------- */
export const RectWave = fig({
  h: 300, label: 'ცვლადი ძაბვის გამართვა', knobs: [{ key: 'k', label: 'წრედი', min: 0, max: 2, def: 0, options: ['ერთი დიოდი', 'ხიდი, ოთხი დიოდი', 'ხიდი და კონდენსატორი'] }],
  draw(p, _t, v) {
    const x0 = 40, W = 380, P = 95, s = p.acc('x', 45) % 285, Yi = (u: number) => 80 - u * 48, Yo = (u: number) => 250 - u * 85, f = (x: number) => Math.sin((x / P) * 2 * Math.PI), d = v.k ? 0.12 : 0.07;
    let u = v.k === 2 ? 0.7 : 0; const out: P2[] = []; for (let x = -P * 2; x <= W; x++) { const g = Math.max(0, (v.k ? Math.abs(f(x)) : f(x)) - d); u = v.k === 2 ? Math.max(g, u * Math.exp(-1 / 260)) : g; if (x >= 0) { out.push([x0 + x, Yo(u)]); const up = f(x) > 0, on = v.k === 2 ? g >= u - 1e-9 && g > 0 : g > 0; if (on) p.line(x0 + x, 150, x0 + x, 156, { color: up ? ink.plus : ink.minus, w: 2 }); } }
    p.line(x0, 80, x0 + W, 80, { color: ink.line }); p.line(x0, 250, x0 + W, 250, { color: ink.soft }); const a: P2[] = [], ref: P2[] = []; for (let x = 0; x <= W; x += 2) { a.push([x0 + x, Yi(f(x))]); ref.push([x0 + x, Yo(Math.abs(f(x)))]); } p.curve(a, { color: ink.orange, w: 3 }); if (v.k === 2) p.curve(ref, { color: ink.line, w: 2, dash: [4, 5] }); p.curve(out, { color: ink.green, w: 3.5 });
    const i = Math.floor(s); p.line(x0 + s, 28, x0 + s, 255, { color: ink.grey, dash: [4, 5], w: 1.5 }); p.ball(x0 + s, Yi(f(s)), 6, ink.orange); p.ball(...out[i], 6, ink.green); p.text('შესავალი', 95, 16, { size: 15, color: ink.orange, bold: true }); p.text('გამოსავალი', 95, 278, { size: 15, color: ink.green, bold: true }); p.text('ზოლი: დიოდი ატარებს', 330, 278, { size: 14 });
    const up = f(s) > 0, g = (v.k ? Math.abs(f(s)) : f(s)) > d, cx = 535, cy = 145; const dio = (ax: number, ay: number, bx: number, by: number, on: boolean) => { const q = Math.atan2(by - ay, bx - ax), mx = (ax + bx) / 2, my = (ay + by) / 2, col = on ? ink.plus : ink.grey; p.line(ax, ay, bx, by, { color: col, w: on ? 4 : 2 }); p.head(mx + Math.cos(q) * 9, my + Math.sin(q) * 9, q, { color: col }, 19); p.line(mx + Math.cos(q) * 9 - Math.sin(q) * 10, my + Math.sin(q) * 9 + Math.cos(q) * 10, mx + Math.cos(q) * 9 + Math.sin(q) * 10, my + Math.sin(q) * 9 - Math.cos(q) * 10, { color: col, w: 3 }); };
    if (!v.k) { dio(470, 145, 600, 145, g); p.text(g ? 'ღიაა' : 'ჩაკეტილია', cx, 185, { bold: true, color: g ? ink.plus : ink.soft }); }
    else { dio(cx - 70, cy, cx, cy - 70, g && up); dio(cx + 70, cy, cx, cy - 70, g && !up); dio(cx, cy + 70, cx + 70, cy, g && up); dio(cx, cy + 70, cx - 70, cy, g && !up); p.text('+', cx, cy - 86, { bold: true, size: 22, color: ink.plus }); p.text('−', cx, cy + 86, { bold: true, size: 22, color: ink.minus }); p.text('~', cx - 84, cy, { bold: true, size: 24, color: ink.orange }); p.text('~', cx + 84, cy, { bold: true, size: 24, color: ink.orange }); }
  },
  note: (v) => ['დიოდი ძაბვის მხოლოდ დადებით ნახევარპერიოდს ატარებს. უარყოფითი ნახევარპერიოდის დროს გამოსავალი ძაბვა ნულის ტოლია, ამიტომ სიგნალის ნახევარი გამოუყენებელი რჩება.', 'ხიდში დიოდები წყვილ-წყვილად იხსნება. წითლად მონიშნული ორი დიოდი დენს ისე ატარებს, რომ გამოსავლის პლიუსი ყოველთვის ზედა მხარესაა.', 'კონდენსატორი ძაბვის პიკზე იმუხტება, მომდევნო პიკამდე კი დატვირთვას თავად კვებავს. ამის გამო დიოდები მხოლოდ მცირე დროის განმავლობაშია გახსნილი.'][v.k],
});

/* ---------- შუქდიოდი ---------- */
const gaps = [{ n: 'სილიციუმი', e: 1.1, c: '#b08a7a', out: 'სითბო' }, { n: 'წითელი', e: 1.9, c: '#e0321f', out: '650 nm' }, { n: 'მწვანე', e: 2.3, c: '#1fa845', out: '540 nm' }, { n: 'ლურჯი', e: 2.7, c: '#2a6bff', out: '460 nm' }];
export const LedGap = fig({
  h: 305, label: 'ელექტრონი ენერგიას კარგავს და ფოტონს ასხივებს', knobs: [{ key: 'm', label: 'ნივთიერება', min: 0, max: 3, def: 1, options: gaps.map((g) => g.n) }],
  draw(p, t, v) {
    const g = gaps[v.m], y1 = 235, gap = p.ease('g', g.e * 58, 4), y0 = y1 - gap; p.rect(60, y0 - 40, 330, 40, '#e4ecf8', ink.minus, 2); p.rect(60, y1, 330, 34, '#fbe9e4', ink.plus, 2); p.text('თავისუფალი ელექტრონები', 225, y0 - 52, { size: 15 }); p.text('კავშირები, ხვრელებით', 225, y1 + 48, { size: 15 });
    p.arrow(36, y1 - 2, 36, y0 + 2, { color: ink.text, w: 2 }); p.rect(8, (y0 + y1) / 2 - 12, 58, 24, '#fff'); p.text(`${g.e} eV`, 37, (y0 + y1) / 2, { size: 15, bold: true, color: ink.text });
    for (let i = 0; i < 7; i++) { const T = 2.8, k = mod(t / T + i / 7, 1), x = 90 + i * 45; if (k < 0.5) { p.electron(x + Math.sin(t * 2 + i) * 6, y0 - 16, 7); p.hole(x, y1 + 16, 7.5); } else if (k < 0.62) { const q = (k - 0.5) / 0.12; p.line(x, y0, x, y0 + gap * q, { color: ink.minus, dash: [3, 5], w: 1.5 }); p.electron(x, y0 - 16 + (gap + 32) * q * q, 7); p.hole(x, y1 + 16, 7.5); } else { const q = (k - 0.62) / 0.38; if (v.m) wave(p, x + 20 + q * 520, (y0 + y1) / 2 + (rnd(i) - 0.5) * gap * 0.6, 0, 42, g.c, g.e / 2); else for (let j = 0; j < 5; j++) p.glow(x + Math.cos(j * 1.3) * q * 40, (y0 + y1) / 2 + Math.sin(j * 1.3) * q * 40, 15, '#d9822b', 0.5 * (1 - q)); } }
    p.text(v.m ? 'სინათლე' : 'სითბო', 520, 50, { bold: true, color: g.c, size: 20 }); if (v.m) p.text(`λ ≈ ${g.out}`, 520, 74, { color: ink.text });
  },
  note: (v) => v.m ? 'ელექტრონი ხვრელს უერთდება, დაბალ ენერგეტიკულ დონეზე გადადის და ენერგიათა სხვაობას ფოტონის სახით გასცემს. რაც მეტია ეს სხვაობა, მით მეტია ფოტონის ენერგია და მით უფრო ახლოსაა სინათლის ფერი ლურჯთან.' : 'სილიციუმში ელექტრონისა და ხვრელის შეერთებისას ენერგია ძირითადად კრისტალის რხევას, ანუ სითბოს გადაეცემა. ამიტომ ჩვეულებრივი დიოდი სინათლეს არ ასხივებს.',
});

/* ---------- ტრანზისტორი ---------- */
export const Carriers = fig({
  h: 300, label: 'ელექტრონების გზა npn ტრანზისტორში', knobs: [{ key: 'b', label: 'ბაზის დენი', min: 0, max: 60, step: 5, def: 30, show: (v) => `${v} µA` }],
  draw(p, t, v) {
    const k = v.b / 60; p.rect(50, 50, 200, 150, '#e4ecf8', ink.grey, 2); p.rect(250, 50, 46, 150, '#fbe9e4', ink.grey, 2); p.rect(296, 50, 270, 150, '#eef3fb', ink.grey, 2); p.text('ემიტერი, n', 150, 30, { bold: true, color: ink.minus }); p.text('p', 273, 30, { bold: true, color: ink.plus }); p.text('კოლექტორი, n', 430, 30, { bold: true, color: ink.minus });
    p.line(10, 125, 50, 125, { w: 4 }); p.line(566, 125, 630, 125, { w: 4 }); p.line(273, 200, 273, 262, { w: 3 }); p.text('E', 20, 106, { bold: true }); p.text('C', 618, 106, { bold: true }); p.text('B', 292, 252, { bold: true });
    for (let i = 0; i < 4; i++) p.hole(273 + Math.sin(t * 1.5 + i * 2) * 10, 68 + i * 38, 6.5);
    if (!k) for (let i = 0; i < 26; i++) p.electron(66 + rnd(i) * 165 + Math.sin(t * 2 + i) * 5, 62 + rnd(i + 30) * 126 + Math.cos(t * 2.3 + i) * 5, 6);
    const s = p.acc('s', 0.2), n = Math.round(6 + 54 * k); if (k) for (let i = 0; i < n; i++) { const q = mod(s + rnd(i * 2 + 5), 1), y = 62 + rnd(i + 30) * 126 + Math.sin(t * 3 + i) * 3, x = 14 + q * 612, stop = i % 20 === 7; const Y = x < 60 || x > 556 ? 125 + (y - 125) * 0.03 : y; if (stop && x > 270) { const z = (x - 270) / 356; if (z < 0.12) p.glow(272, y, 18, ink.yellow, 0.9); else p.electron(273, Math.min(262, y + z * 160), 6); } else p.electron(x, Y, 6); }
    if (k) { p.arrow(236, 262, 262, 262, { color: ink.plus, w: 2 + k * 2 }); p.arrow(620, 160, 575, 160, { color: ink.plus, w: 3 + k * 9 }); } p.text(`IB = ${v.b} µA`, 160, 262, { bold: true, color: ink.plus }); p.text(`IC = ${eng(v.b * 200e-6, 'A')}`, 460, 262, { bold: true, color: ink.plus }); p.text(k ? 'წითელი ისარი დენის მიმართულებაა' : 'ბარიერი დაკეტილია', 400, 284, { size: 14 });
  },
  note: (v) => v.b ? 'ბაზის დენი ემიტერის ბარიერს ადაბლებს, რის შედეგადაც ელექტრონები ბაზაში შედის. ვინაიდან ბაზა ძალიან თხელია, მხოლოდ მცირე ნაწილი უერთდება ხვრელებს, დანარჩენს კი კოლექტორის ველი იტაცებს. ნახაზზე ბაზაში ყოველი მეოცე ელექტრონი რჩება, β = 200-ის შემთხვევაში კი დაახლოებით ყოველი ორმეასედი.' : 'ბაზის დენის გარეშე ემიტერის ელექტრონებს ბარიერი აჩერებს, ამიტომ კოლექტორში დენი არ გადის, მიუხედავად იმისა, რომ ძაბვა მოდებულია.',
});
export const AmpSwitch = fig({
  h: 300, label: 'ბაზის დენის სიგნალი და გაძლიერებული კოლექტორის დენი', knobs: [{ key: 'm', label: 'საშუალო ბაზის დენი', min: 0, max: 80, step: 5, def: 30, show: (v) => `${v} µA` }, { key: 'a', label: 'სიგნალის ამპლიტუდა', min: 5, max: 60, step: 5, def: 15, show: (v) => `${v} µA` }],
  draw(p, _t, v) {
    const s = p.acc('s', 1.6), X = 60, W = 520, ib = (x: number) => Math.max(0, v.m + v.a * Math.sin(x / 32 - s)), ic = (x: number) => Math.min(12, ib(x) * 0.2), A: P2[] = [], B: P2[] = [], C: P2[] = [];
    for (let x = 0; x <= W; x += 2) { A.push([X + x, 118 - ib(x) * 0.6]); B.push([X + x, 268 - ic(x) * 9]); C.push([X + x, Math.max(142, 268 - ib(x) * 0.2 * 9)]); }
    p.line(X, 118, X + W, 118, { color: ink.soft, w: 1.5 }); p.line(X, 268, X + W, 268, { color: ink.soft, w: 1.5 }); p.line(X, 160, X + W, 160, { color: ink.plus, dash: [6, 6], w: 1.5 }); p.text('წყვეტილი წითელი: უდიდესი დენი, 12 mA', 420, 286, { size: 14, color: ink.plus }); p.curve(A, { color: ink.orange, w: 3 }); p.curve(C, { color: ink.line, w: 2, dash: [4, 5] }); p.curve(B, { color: ink.green, w: 3.5 }); p.text('IB', 32, 90, { bold: true, color: ink.orange }); p.text('µA', 32, 112, { size: 13 }); p.text('IC', 32, 226, { bold: true, color: ink.green }); p.text('mA', 32, 248, { size: 13 });
    p.ball(A[A.length - 1][0], A[A.length - 1][1], 6, ink.orange); p.ball(B[B.length - 1][0], B[B.length - 1][1], 6, ink.green);
  },
  note: (v) => { const lo = v.m - v.a < 0, hi = v.m + v.a > 60; return lo && hi ? 'სიგნალი ორივე მხარეს იკვეთება, რადგან ტრანზისტორი ხან სრულად იკეტება, ხან კი სრულად იხსნება. ამ რეჟიმში ის ჩამრთველის როლს ასრულებს.' : lo ? 'სიგნალის ქვედა ნაწილი იკარგება, რადგან ბაზის დენი უარყოფითი ვერ იქნება და ტრანზისტორი იკეტება. შედეგად, ხმა მახინჯდება.' : hi ? 'სიგნალის ზედა ნაწილი იკვეთება, რადგან კოლექტორის დენს დატვირთვა ზღუდავს. ტრანზისტორის ამ მდგომარეობას გაჯერება ეწოდება.' : 'კოლექტორის დენი ბაზის დენის ფორმას ზუსტად იმეორებს, თუმცა 200-ჯერ მეტია. ამ რეჟიმს გაძლიერების რეჟიმი ეწოდება.'; },
});

/* ---------- წრედები ---------- */
export const NightBars = fig({
  h: 280, still: true, label: 'განათება, ძაბვის გამყოფი და ნათურა', knobs: [{ key: 'L', label: 'განათება', min: 0, max: 3, step: 0.05, def: 1.2, show: (v) => eng(10 ** v, 'lx') }],
  draw(p, _t, v) {
    const R = 10000 * (10 ** v.L / 10) ** -0.7, free = (5 * R) / (R + 10000), ub = Math.min(0.72, free), on = Math.max(0, Math.min(1, (free - 0.62) / 0.2)), d = v.L / 3;
    p.rect(15, 20, 130, 220, `rgb(${Math.round(30 + d * 190)}, ${Math.round(42 + d * 185)}, ${Math.round(80 + d * 165)})`, undefined, 10); p.ball(80, 85, 30, d > 0.4 ? ink.yellow : '#e8ecf4'); if (d <= 0.4) p.ball(92, 78, 25, `rgb(${Math.round(30 + d * 190)}, ${Math.round(42 + d * 185)}, ${Math.round(80 + d * 165)})`); p.text(eng(10 ** v.L, 'lx'), 80, 205, { bold: true, color: d > 0.55 ? ink.text : '#fff' }); p.arrow(155, 130, 185, 130, { color: ink.soft });
    p.rect(205, 195 - Math.min(1, Math.log10(R / 300) / 2.4) * 140, 44, Math.min(1, Math.log10(R / 300) / 2.4) * 140, ink.orange, undefined, 3); p.line(192, 195, 262, 195, { color: ink.soft }); p.text(eng(R, 'Ω'), 227, 215, { bold: true, color: ink.text }); p.text('წინაღობა', 227, 238, { size: 14 }); p.arrow(272, 130, 302, 130, { color: ink.soft });
    const Y = (u: number) => 195 - u * 150; p.rect(330, Y(ub), 44, ub * 150, ink.minus, undefined, 3); p.line(315, 195, 390, 195, { color: ink.soft }); p.line(312, Y(0.65), 398, Y(0.65), { color: ink.plus, dash: [5, 4] }); p.text('0.65 V', 424, Y(0.65), { size: 14, color: ink.plus }); p.text(eng(ub, 'V'), 352, 215, { bold: true, color: ink.text }); p.text('ბაზის ძაბვა', 352, 238, { size: 14 }); p.arrow(412, 130, 442, 130, { color: ink.soft });
    p.glow(530, 120, 90, ink.yellow, on * 0.9); p.ball(530, 120, 28, on > 0.1 ? '#ffe89a' : '#dfe3e1'); p.ring(530, 120, 28, 28, { color: ink.grey }); p.rect(518, 148, 24, 16, ink.grey, undefined, 2); p.text(on > 0.5 ? 'ანათებს' : on > 0.05 ? 'ოდნავ ანათებს' : 'ჩამქრალია', 530, 215, { bold: true, color: on > 0.05 ? ink.orange : ink.soft });
  },
  note: 'სიბნელეში ფოტორეზისტორის წინაღობა იზრდება, რის გამოც ბაზაზე ძაბვა მატულობს, ტრანზისტორი იხსნება და ნათურა ინთება. განათება ნელა შეცვალე და დააკვირდი, რამდენად მკვეთრია ეს გადასვლა.',
});
export const DelayFill = fig({
  h: 280, label: 'კონდენსატორის დამუხტვა ტრანზისტორის გახსნის ზღვრამდე', knobs: [{ key: 'R', label: 'R2', min: 20, max: 150, step: 1, def: 47, show: (v) => `${v} kΩ` }],
  draw(p, _t, v) {
    if (p.store.R !== v.R) { p.store.R = v.R; p.store.q = 0; } const q = p.acc('q', 1), tau = v.R * 0.1, on = tau * Math.log(5 / 4.35); if (q > on + 2.5) p.store.q = 0; const f = (t: number) => Math.min(0.68, 5 * (1 - Math.exp(-t / tau))), u = f(q), lit = q > on;
    p.curve([[60, 50], [60, 220], [180, 220], [180, 50]], { w: 4, color: ink.grey }); const top = 220 - u * 215; p.rect(63, top, 114, 217 - top, '#9fc0ea', undefined, 0); p.line(50, 220 - 0.65 * 215, 190, 220 - 0.65 * 215, { color: ink.plus, dash: [6, 5] }); p.text('0.65 V', 215, 220 - 0.65 * 215, { size: 14, color: ink.plus }); if (!lit) for (let i = 0; i < 3; i++) p.ball(120, 20 + mod(q * 60 + i * 24, Math.max(24, top - 20)), 3.5 + 90 / v.R, ink.minus); p.text(`კონდენსატორი: ${u.toFixed(2)} V`, 120, 248, { bold: true, color: ink.minus });
    const X = (t: number) => 285 + t * 42, Y = (y: number) => 220 - y * 215; p.line(285, 220, 490, 220, { color: ink.soft }); p.line(285, 220, 285, 55, { color: ink.soft }); p.line(285, Y(0.65), 490, Y(0.65), { color: ink.plus, dash: [6, 5], w: 1.5 }); const c: P2[] = []; for (let t = 0; t <= 4.8; t += 0.04) c.push([X(t), Y(f(t))]); p.curve(c, { color: ink.minus, w: 3 }); p.line(X(on), 220, X(on), Y(0.65), { color: ink.purple, dash: [3, 5] }); p.text(`${on.toFixed(2)} s`, X(on), 238, { bold: true, color: ink.purple }); if (q < 4.8) p.ball(X(q), Y(u), 6, ink.minus);
    if (lit) p.glow(565, 130, 75, '#ff2413', 0.75); p.ball(565, 130, 24, lit ? '#ff6b5c' : '#ecd2cf'); p.ring(565, 130, 24, 24, { color: ink.grey }); p.text(lit ? 'ანათებს' : 'ელოდება', 565, 190, { bold: true, color: lit ? ink.plus : ink.soft });
  },
  note: 'რეზისტორი დენს ზღუდავს, კონდენსატორი კი თანდათან იმუხტება. სანამ ძაბვა წითელ ხაზს არ მიაღწევს, ტრანზისტორი ჩაკეტილია. გახსნის შემდეგ დენი ბაზაში გადის და ძაბვა აღარ იზრდება.',
});
export const BlinkTimeline = fig({
  h: 320, label: 'ორი ტრანზისტორის ბაზის ძაბვა და შუქდიოდები დროში', knobs: [{ key: 'c', label: 'C1', min: 50, max: 300, step: 10, def: 100, show: (v) => `${v} µF` }],
  draw(p, _t, v) {
    const RC1 = 0.01 * v.c, RC2 = 1, t2 = RC1 * Math.log(6.1 / 4.3), t1 = RC2 * Math.log(7 / 4.3), T = t1 + t2, s = p.acc('s', 0.35), X0 = 120, W = 500, k = 150, now = s + 1.9;
    const st = (t: number) => { const q = mod(t, T); return q < t2 ? { b1: 0.7, b2: 5 - 6.1 * Math.exp(-q / RC1), d: 2 } : { b1: 5 - 7 * Math.exp(-(q - t2) / RC2), b2: 0.7, d: 1 }; };
    const B1: P2[] = [], B2: P2[] = [], Y1 = (u: number) => 80 - u * 24, Y2 = (u: number) => 210 - u * 24; for (let x = 0; x <= 1.9 * k; x++) { const q = st(s + x / k); B1.push([X0 + x, Y1(q.b1)]); B2.push([X0 + x, Y2(q.b2)]); p.rect(X0 + x, q.d === 1 ? 282 : 296, 1.6, 10, q.d === 1 ? '#ff2413' : '#2a6bff', undefined, 0); }
    for (const [Y, n, b] of [[Y1, 'ბაზა Q1', B1], [Y2, 'ბაზა Q2', B2]] as [(u: number) => number, string, P2[]][]) { p.line(X0, Y(0), X0 + 290, Y(0), { color: ink.line, w: 1.5 }); p.line(X0, Y(0.7), X0 + 290, Y(0.7), { color: ink.plus, dash: [5, 5], w: 1.3 }); p.text(n, 58, Y(0) - 6, { bold: true, color: ink.text, size: 15 }); p.text('0.7 V', X0 - 6, Y(0.7) - 8, { size: 12, color: ink.plus, align: 'right' }); p.curve(b, { color: ink.green, w: 3 }); p.ball(b[b.length - 1][0], b[b.length - 1][1], 6, ink.green); }
    p.text('D1', 98, 287, { size: 13, color: '#ff2413', bold: true }); p.text('D2', 98, 301, { size: 13, color: '#2a6bff', bold: true }); const q = st(now); void W;
    ([['Q1', 'D1', '#ff2413', '#ff6b5c', 85, q.d === 1], ['Q2', 'D2', '#2a6bff', '#7ea6ff', 215, q.d === 2]] as [string, string, string, string, number, boolean][]).forEach(([a, b, c, l, y, lit]) => { if (lit) p.glow(478, y, 48, c, 0.8); p.ball(478, y, 21, lit ? l : '#e3e6e5'); p.ring(478, y, 21, 21, { color: ink.grey }); p.text(b, 478, y + 40, { bold: true }); p.text(`${a} ${lit ? 'ჩაკეტილია' : 'ღიაა'}`, 585, y, { size: 14, color: lit ? ink.soft : ink.green, bold: true }); });
    p.text(`პერიოდი: ${T.toFixed(2)} s`, 550, 292, { bold: true, color: ink.text });
  },
  note: 'ჩაკეტვის მომენტში ბაზის ძაბვა ნულს ქვემოთ ეცემა, შემდეგ კი კონდენსატორის დამუხტვასთან ერთად თანდათან იზრდება. 0.7 V-ის მიღწევისას ტრანზისტორი იხსნება და მეორეს კეტავს. C1 კონდენსატორი Q2-ის ჩაკეტილ მდგომარეობაში ყოფნის დროს განსაზღვრავს: მისი გაზრდისას D2 უფრო დიდხანს ანათებს.',
});

/** ხვრელის მოძრაობა: ყოველ ბიჯზე მეზობელი ბმის ელექტრონი ცარიელ ადგილს იკავებს. */
export const HoleWalk = fig({
  h: 270, label: 'ხვრელი მარჯვნივ მოძრაობს, რადგან ელექტრონები რიგრიგობით მარცხნივ გადადის', knobs: [{ key: 'E', label: 'ელექტრული ველი', min: 0, max: 1, def: 1, options: ['არ არის', 'მარცხნიდან მარჯვნივ'] }],
  draw(p, t, v) {
    const n = 8, x0 = 78, d = 60, y = 135, at = (k: number) => x0 + (k + 0.5) * d, s = v.E ? p.acc('s', 0.75) % n : 3, k = Math.floor(s), f = Math.max(0, Math.min(1, ((s - k) - 0.35) / 0.65)), last = k === n - 1;
    for (let i = 0; i <= n; i++) { const sh = Math.sin(t * 5 + i * 1.9) * 1.5; if (i < n) p.line(x0 + i * d + 16, y, x0 + (i + 1) * d - 16, y, { color: ink.line, w: 3 }); p.ball(x0 + i * d + sh, y + sh, 15, '#d6e2dd'); p.text('Si', x0 + i * d + sh, y + sh, { size: 14, color: ink.text }); }
    for (let i = 0; i < n; i++) { p.electron(at(i), y + 11, 5.5); if (i !== k && !(i === k + 1)) p.electron(at(i), y - 11, 5.5); }
    if (!last) { const x = at(k + 1) - d * f, up = Math.sin(f * Math.PI) * 26; p.electron(x, y - 11 - up, 5.5); p.hole(f < 0.5 ? at(k) : at(k + 1), y - 11, 7); } else p.hole(at(k), y - 11, 7);
    if (v.E) { p.rect(18, 70, 14, 130, ink.plus); p.rect(608, 70, 14, 130, ink.minus); p.text('+', 25, 52, { bold: true, color: ink.plus, size: 22 }); p.text('−', 615, 52, { bold: true, color: ink.minus, size: 22 }); p.arrow(250, 48, 390, 48, { color: ink.plus, w: 3 }); p.text('ხვრელი', 200, 48, { color: ink.plus, bold: true, size: 16 }); p.arrow(390, 222, 250, 222, { color: ink.minus, w: 3 }); p.text('ელექტრონები', 460, 222, { color: ink.minus, bold: true, size: 16 }); }
  },
  note: (v) => v.E ? 'წითელი რგოლი ბმაში არსებულ ცარიელ ადგილს, ანუ ხვრელს აღნიშნავს. პლიუსისკენ მოძრავი ელექტრონი მეზობელ ცარიელ ადგილს იკავებს, მის ძველ ადგილას კი ახალი ხვრელი ჩნდება. ელექტრონები მარცხნივ, ხვრელი კი მარჯვნივ მოძრაობს. ბოლოს ხვრელი მინუსთან მიდის, სადაც მას წყაროდან მოსული ელექტრონი ავსებს.' : 'ველის გარეშე ხვრელს განსაზღვრული მიმართულება არ აქვს. სიმარტივისთვის ის უძრავად არის ნაჩვენები, სინამდვილეში კი მეზობელი ელექტრონები მას შემთხვევით ხან ერთ, ხან მეორე მხარეს გადაანაცვლებს.',
});
/** თავისუფალი ელექტრონების კონცენტრაცია სუფთა სილიციუმში (1/m³). */
export const intrinsic = (c: number) => { const T = c + 273; return 5.2e21 * T ** 1.5 * Math.exp(-1.12 / (2 * 8.617e-5 * T)); };
const up = (n: number) => String(n).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]);
export const PureCarriers = fig({
  h: 300, label: 'სუფთა სილიციუმში თავისუფალი ელექტრონების რაოდენობა ტემპერატურასთან ერთად სწრაფად იზრდება', knobs: [{ key: 'T', label: 'ტემპერატურა', min: -50, max: 150, step: 5, def: 25, show: (v) => `${v} °C` }],
  draw(p, t, v) {
    const n = intrinsic(v.T), pairs = Math.round(Math.max(0, Math.log10(n) - 12.5) * 2.2), amp = 1.2 + (v.T + 50) / 45, c = 6, r = 4;
    for (let i = 0; i < c; i++) for (let j = 0; j < r; j++) { const x = 46 + i * 50, y = 52 + j * 58; if (i < c - 1) p.line(x, y, x + 50, y, { color: ink.line, w: 2.5 }); if (j < r - 1) p.line(x, y, x, y + 58, { color: ink.line, w: 2.5 }); }
    for (let i = 0; i < c; i++) for (let j = 0; j < r; j++) p.ball(46 + i * 50 + Math.sin(t * 9 + i * 2.1 + j) * amp, 52 + j * 58 + Math.cos(t * 8 + j * 1.7 + i) * amp, 10, '#cfdcd6');
    for (let k = 0; k < pairs; k++) { const i = Math.floor(rnd(k + 3) * 5), j = Math.floor(rnd(k + 41) * r); p.hole(46 + i * 50 + 25, 52 + j * 58, 5.5); const a = t * (0.5 + rnd(k) * 0.5) + k * 2.4; p.electron(171 + Math.sin(a * 1.3 + k) * 125, 139 + Math.cos(a + k * 1.7) * 92, 5); }
    const x0 = 420, top = 40, bot = 248, Y = (e: number) => bot - ((e - 12) / 18) * (bot - top); p.line(x0, bot, 620, bot, { color: ink.soft }); [15, 20, 25, 30].forEach((e) => { p.line(x0, Y(e), 620, Y(e), { color: ink.line, w: 1 }); p.text(`10${up(e)}`, x0 - 22, Y(e), { size: 13 }); });
    const e = Math.log10(n); p.rect(446, Y(e), 60, bot - Y(e), ink.green, undefined, 3); p.rect(540, Y(28.93), 60, bot - Y(28.93), ink.copper, undefined, 3); p.text('სილიციუმი', 474, 268, { size: 13.5 }); p.text('სპილენძი', 572, 268, { size: 13.5 }); p.text('ელექტრონი 1 m³-ში', 520, 18, { size: 14 }); const m = Math.floor(e); p.text(`${(n / 10 ** m).toFixed(1)}·10${up(m)}`, 476, Y(e) - 13, { size: 14, bold: true, color: ink.green });
  },
  note: 'მარცხნივ სილიციუმის კრისტალია: გათბობისას რხევა ძლიერდება, მეტი ბმა წყდება და ელექტრონისა და ხვრელის ახალი წყვილები ჩნდება. მარჯვნივ თავისუფალი ელექტრონების რაოდენობაა ნაჩვენები. სკალის ყოველი დანაყოფი წინაზე ასი ათასჯერ მეტს ნიშნავს. სილიციუმში ელექტრონების რაოდენობა იზრდება, სპილენძში კი უცვლელი რჩება.',
});
