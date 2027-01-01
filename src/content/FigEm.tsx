import { eng } from '../model/library';
import { ink, Pen, rnd } from '../ui/Figure';
import { fig } from './FigDirect';

type P2 = [number, number];
const N = '#c62f2f', TAU = 2 * Math.PI, minus = (s: string | number) => String(s).replace('-', '−'), sig = (v: number, n = 3) => minus(Number(v.toPrecision(n)));

/* ---------- დიელექტრიკი ---------- */
export const Dipoles = fig({
  h: 330, label: 'დიელექტრიკის მოლეკულები ორ დამუხტულ ფირფიტას შორის', knobs: [{ key: 'm', label: 'მოლეკულები', min: 0, max: 1, def: 0, options: ['პოლარული', 'არაპოლარული'] }, { key: 'e', label: 'ფირფიტების ველი', min: 0, max: 1, step: 0.05, def: 0.8, show: (v) => (v ? `${Math.round(v * 100)}%` : 'არ არის') }],
  draw(p, t, v) {
    const e = p.ease('e', v.e), x0 = 70, x1 = 420, y0 = 28, y1 = 218; p.rect(x0 - 26, y0, 22, y1 - y0, '#dfe3e6', ink.grey, 2); p.rect(x1 + 4, y0, 22, y1 - y0, '#dfe3e6', ink.grey, 2); p.rect(x0 + 10, y0, x1 - x0 - 20, y1 - y0, '#eef3f0', ink.line, 4);
    const n = Math.round(e * 9); for (let i = 0; i < n; i++) { const y = y0 + ((y1 - y0) * (i + 0.5)) / n; p.ball(x0 - 15, y, 7, N, '+'); p.electron(x1 + 15, y, 7); }
    for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) {
      const id = i * 4 + j, x = x0 + 44 + i * 52.5, y = y0 + 26 + j * 46;
      if (v.m) { const s = 9 * e; p.ring(x, y, 17, 13, { color: ink.grey, w: 1.4 }); p.ball(x + s, y, 9.5, N); p.ball(x - s, y, 6, ink.minus, '-'); }
      else { const a = (rnd(id * 3 + 1) * TAU - Math.PI) * (1 - Math.min(1, e * 1.05)) + Math.sin(t * 5 + id * 1.7) * 0.22 * (1 - e * 0.6), c = Math.cos(a) * 11, s = Math.sin(a) * 11; p.line(x - c, y - s, x + c, y + s, { color: ink.grey, w: 9, alpha: 0.35 }); p.ball(x + c, y + s, 7, N, '+'); p.electron(x - c, y - s, 7); }
    }
    const bar = (y: number, w: number, c: string, s: string, dir = 1) => { p.text(s, 545, y - 18, { size: 14 }); if (w > 0.03) p.arrow(545 - dir * 62 * w, y, 545 + dir * 62 * w, y, { color: c, w: 5 }); else p.ball(545, y, 3, c); };
    bar(62, e, ink.green, 'ფირფიტების ველი'); bar(128, e * 0.667, ink.orange, 'მოლეკულების ველი', -1); bar(194, e / 3, ink.text, 'საერთო ველი');
    p.text(e > 0.03 ? 'ზედაპირებზე გაუბათილებელი მუხტი დარჩა' : 'მოლეკულების მუხტები ერთმანეთს აბათილებს', 245, 246, { size: 15 }); p.text('ამ დიელექტრიკში ველი სამჯერ სუსტდება: ε = 3', 320, 290, { bold: true, color: ink.text, size: 16 });
  },
  note: (v) => v.m ? 'არაპოლარულ მოლეკულაში დადებითი და უარყოფითი მუხტის ცენტრები ერთმანეთს ემთხვევა. ველი მათ საპირისპირო მხარეს წაანაცვლებს და მოლეკულა დიპოლად იქცევა. ნახაზზე წანაცვლება ძალიან გადიდებულია.' : 'პოლარულ მოლეკულებს დადებითი და უარყოფითი ბოლო ველის გარეშეც აქვს, თუმცა სითბური მოძრაობის გამო ისინი სხვადასხვა მხარეს არის მიმართული. ველი მათ აბრუნებს. სინამდვილეში სრული წესრიგი ძალიან ძლიერ ველშიც არ მიიღწევა.',
});

/* ---------- კონდენსატორის ენერგია ---------- */
export const EnergyArea = fig({
  h: 320, still: true, label: 'კონდენსატორის ენერგია ძაბვისა და მუხტის გრაფიკზე', knobs: [{ key: 'u', label: 'ძაბვა', min: 0, max: 10, step: 0.5, def: 6, show: (v) => `${v} V` }, { key: 'c', label: 'ტევადობა', min: 50, max: 200, step: 50, def: 100, show: (v) => `${v} µF` }],
  draw(p, _t, v) {
    const X = (q: number) => 65 + (q / 2) * 330, Y = (u: number) => 262 - (u / 10) * 215, q = (v.c * v.u) / 1000; p.arrow(65, 262, 412, 262, { color: ink.soft, w: 1.8 }); p.arrow(65, 262, 65, 30, { color: ink.soft, w: 1.8 });
    for (let i = 1; i <= 4; i++) p.text(String(i * 0.5), X(i * 0.5), 277, { size: 12.5 }); for (let i = 2; i <= 10; i += 2) p.text(String(i), 55, Y(i), { size: 12.5, align: 'right' }); p.text('მუხტი q, mC', 330, 300, { size: 14 }); p.text('U, V', 92, 32, { size: 14 });
    p.line(X(0), Y(0), X(v.c / 100), Y(10), { color: ink.line, w: 3 }); if (q) { p.shape([[X(0), Y(0)], [X(q), Y(v.u)], [X(q), Y(0)]], ink.orange, 0.35); const n = 12; for (let i = 1; i < n; i++) p.line(X((q * i) / n), Y(0), X((q * i) / n), Y((v.u * i) / n), { color: ink.orange, w: 1.2, alpha: 0.7 }); p.line(X(0), Y(v.u), X(q), Y(v.u), { color: ink.grey, dash: [5, 5], w: 1.5 }); }
    p.line(X(0), Y(0), X(q), Y(v.u), { color: ink.green, w: 4 }); p.ball(X(q), Y(v.u), 7, ink.green);
    p.rect(436, 50, 190, 196, '#fff', ink.line, 8); p.text(`q = CU = ${sig(q)} mC`, 531, 80, { size: 16, color: ink.text }); p.text('მართკუთხედი', 531, 114, { size: 14 }); p.text(`qU = ${sig(q * v.u)} mJ`, 531, 136, { size: 16, color: ink.text }); p.text('სამკუთხედი', 531, 174, { size: 14 }); p.text('W = qU/2', 531, 197, { size: 16, color: '#a35f17', bold: true }); p.text(`= ${sig((q * v.u) / 2)} mJ`, 531, 223, { size: 19, color: '#a35f17', bold: true });
  },
  note: 'თითოეული ვიწრო ზოლი მუხტის მცირე ნაწილის გადასატანად საჭირო მუშაობას გამოსახავს. ყველა ზოლი ერთად სამკუთხედს ქმნის, რომლის ფართობიც დაგროვილი ენერგიაა. ძაბვა გააორმაგე და ნახე, რამდენჯერ გაიზრდება ენერგია.',
});

/* ---------- ცირკულაცია ---------- */
type Wire = [number, number, number];
const field = (ws: Wire[], x: number, y: number): P2 => { let a = 0, b = 0; for (const [u, w, i] of ws) { const dx = x - u, dy = y - w, r = dx * dx + dy * dy + 40; a += (i * dy) / r; b -= (i * dx) / r; } return [a, b]; };
const loopOf = (k: number): P2[] => Array.from({ length: 181 }, (_, i): P2 => { const a = (-i / 180) * TAU; return k === 0 ? [150 + 78 * Math.cos(a), 150 + 78 * Math.sin(a)] : k === 1 ? [152 + (74 + 26 * Math.cos(3 * a)) * Math.cos(a), 150 + (74 + 26 * Math.cos(3 * a)) * Math.sin(a) * 1.05] : k === 2 ? [225 + 185 * Math.cos(a), 150 + 98 * Math.sin(a)] : [226 + 38 * Math.cos(a), 150 + 100 * Math.sin(a)]; });
const loops = [0, 1, 2, 3].map(loopOf);
/** ველის ჯამი ჩაკეტილი წირის გასწვრივ, μ₀-ის ერთეულებში (ერთეულოვანი დენისთვის 1). */
export const circulation = (k: number, i2: number, upto = 180) => { const ws: Wire[] = [[150, 150, 2], [300, 150, i2]], l = loops[k]; let s = 0; for (let i = 0; i < upto; i++) { const [a, b] = [l[i], l[i + 1]]; let q = 0, w = 0; for (const [u, z, c] of ws) { const x = (a[0] + b[0]) / 2 - u, y = (a[1] + b[1]) / 2 - z, r = x * x + y * y; q += (c * y) / r; w -= (c * x) / r; } s += (q * (b[0] - a[0]) + w * (b[1] - a[1])) / TAU; } return s; };
export const Circulation = fig({
  h: 330, label: 'მაგნიტური ველის ცირკულაცია ჩაკეტილ წირზე', knobs: [{ key: 'k', label: 'ჩაკეტილი წირი', min: 0, max: 3, def: 0, options: ['წრე', 'არასწორი', 'ორივე სადენი', 'სადენის გარეშე'] }, { key: 'i', label: 'მეორე დენი', min: -3, max: 3, step: 1, def: 1, show: (v) => `${minus(v)} A` }],
  draw(p, _t, v) {
    if (p.store.k !== v.k || p.store.i !== v.i) { p.store.k = v.k; p.store.i = v.i; p.store.s = 0; } const T = (p.store.s = p.store.s + p.dt * 42), n = Math.min(180, Math.floor(T)); if (T > 330) p.store.s = 0;
    const ws: Wire[] = [[150, 150, 2], [300, 150, v.i]], l = loops[v.k]; for (let i = 0; i < 11; i++) for (let j = 0; j < 7; j++) { const x = 22 + i * 41, y = 24 + j * 42; if (Math.hypot(x - 150, y - 150) < 24 || Math.hypot(x - 300, y - 150) < 24) continue; const [a, b] = field(ws, x, y), e = Math.hypot(a, b) || 1, L = Math.min(15, 5 + e * 420); if (e < 2e-4) continue; p.arrow(x - (a / e) * L * 0.5, y - (b / e) * L * 0.5, x + (a / e) * L * 0.5, y + (b / e) * L * 0.5, { color: '#a9b8b2', w: 1.6 }); }
    p.curve(l, { color: ink.purple, w: 2.5, dash: [7, 6], alpha: 0.6 }); p.curve(l.slice(0, n + 1), { color: ink.purple, w: 5 }); for (const [x, y, c] of ws) { p.ball(x, y, 15, ink.copper); if (c > 0) p.ball(x, y, 5, ink.text); else if (c < 0) { p.line(x - 6, y - 6, x + 6, y + 6, { w: 3 }); p.line(x + 6, y - 6, x - 6, y + 6, { w: 3 }); } } p.text('2 A', 150, 182, { bold: true, color: ink.text, size: 15 }); p.text(`${Math.abs(v.i)} A`, 300, 182, { bold: true, color: ink.text, size: 15 });
    const q = l[n], [a, b] = field(ws, ...q), e = Math.hypot(a, b) || 1, sum = circulation(v.k, v.i, n), all = circulation(v.k, v.i); p.ball(q[0], q[1], 7, ink.purple); if (e > 2e-4) p.arrow(q[0], q[1], q[0] + (a / e) * 34, q[1] + (b / e) * 34, { color: ink.green, w: 4 });
    p.rect(462, 34, 170, 228, '#fff', ink.line, 8); p.text('შეკრებილი ჯამი', 547, 60, { size: 14.5 }); p.text(minus((Math.abs(sum) < 0.005 ? 0 : sum).toFixed(2)), 547, 90, { bold: true, color: ink.purple, size: 25 }); p.text('× μ₀', 547, 116, { size: 14 }); p.text('წირის შიგნით', 547, 160, { size: 14.5 }); p.text('დენების ჯამი', 547, 180, { size: 14.5 }); p.text(`${minus(Math.round(all))} A`, 547, 212, { bold: true, color: ink.text, size: 25 }); p.text(n >= 180 ? 'წირი შეიკრა' : '', 547, 244, { size: 14, color: ink.green, bold: true });
    p.text('წერტილი ჩვენკენ მიმართულ დენს აღნიშნავს, ჯვარი ჩვენგან მიმართულს', 320, 312, { size: 13 });
  },
  note: 'იისფერი წერტილი წირს გარს უვლის და გზადაგზა ველის იმ ნაწილს კრებს, რომელიც მოძრაობის გასწვრივ არის მიმართული. შემოვლის ბოლოს ჯამი მხოლოდ წირის შიგნით გამავალ დენებზეა დამოკიდებული. წირის ფორმა და გარე დენი შედეგს არ ცვლის.',
});

/* ---------- ფერომაგნეტიზმი ---------- */
const HC = [0.06, 0.45], SW = [0.28, 0.13];
/** დამაგნიტება ზრდის (1) და შემცირების (−1) დროს; b0 გარე ველია პირობით ერთეულებში. */
export const magnetise = (hard: number, b0: number, dir: number, top: number) => { const f = (x: number, d: number) => Math.tanh((x - d * HC[hard]) / SW[hard]), end = (f(top, 1) + f(top, -1)) / 2; return Math.max(-end, Math.min(end, f(b0, dir))); };
export const Hysteresis = fig({
  h: 330, label: 'ჰისტერეზისის მარყუჟი', knobs: [{ key: 'h', label: 'მასალა', min: 0, max: 1, def: 0, options: ['რბილი რკინა', 'მაგნიტის შენადნობი'] }, { key: 'a', label: 'კოჭის დენის ამპლიტუდა', min: 0.6, max: 1, step: 0.1, def: 1, show: (v) => `${Math.round(v * 100)}%` }],
  draw(p, _t, v) {
    const a = p.acc('a', 1.1), b0 = v.a * Math.sin(a), dir = Math.cos(a) >= 0 ? 1 : -1, M = (x: number, d: number) => magnetise(v.h, x, d, v.a), m = M(b0, dir), X = (x: number) => 205 + x * 160, Y = (y: number) => 152 - y * 112;
    p.arrow(28, 152, 392, 152, { color: ink.soft, w: 1.8 }); p.arrow(205, 285, 205, 20, { color: ink.soft, w: 1.8 }); p.text('კოჭის ველი', 345, 172, { size: 14 }); p.text('დამაგნიტება', 262, 22, { size: 14 });
    const up: P2[] = [], dn: P2[] = []; for (let x = -v.a; x <= v.a + 1e-9; x += v.a / 60) { up.push([X(x), Y(M(x, 1))]); dn.push([X(x), Y(M(x, -1))]); } p.shape([...up, ...dn.slice().reverse()], ink.orange, 0.18); p.curve(up, { color: ink.orange, w: 3 }); p.curve(dn, { color: ink.orange, w: 3 });
    const br = M(0, -1); p.ball(X(0), Y(br), 5, ink.purple); if (v.h) p.text('დარჩენილი', X(0) - 12, Y(br) - 14, { size: 13.5, color: ink.purple, bold: true, align: 'right' }); p.ball(X(b0), Y(m), 8, ink.green);
    for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { const id = i * 3 + j, r = rnd(id * 5 + 2), g = p.ease(`d${id}`, Math.max(-1, Math.min(1, m * 1.35 + (r - 0.5) * 0.7 * (1 - Math.abs(m)))), 9), q = Math.acos(g) * (r > 0.5 ? 1 : -1), x = 452 + i * 48, y = 78 + j * 48; p.rect(x - 23, y - 23, 46, 46, g > 0 ? '#f9e5e5' : '#e4ecf8', ink.line, 1, 1); p.arrow(x - Math.cos(q) * 16, y - Math.sin(q) * 16, x + Math.cos(q) * 16, y + Math.sin(q) * 16, { w: 2.4 }); }
    p.text('დომენები გულარში', 524, 36, { size: 14.5 }); p.text(`დამაგნიტება ${minus(Math.round(m * 100))}%`, 524, 222, { bold: true, color: ink.green, size: 16 }); p.text(Math.abs(b0) < 0.09 ? 'დენი თითქმის ნულია' : b0 > 0 ? 'დენი ერთი მხარესაა' : 'დენი მეორე მხარესაა', 524, 250, { size: 14 }); p.text('მარყუჟის ფართობი: ერთ ციკლში დაკარგული ენერგია', 320, 312, { size: 14, color: '#a35f17', bold: true });
  },
  note: (v) => v.h ? 'მუდმივი მაგნიტის შენადნობში დენის გამორთვის შემდეგ დამაგნიტება თითქმის არ იცვლება. მის მოსახსნელად საპირისპირო მიმართულების ძლიერი ველია საჭირო.' : 'რბილ რკინაში მარყუჟი ვიწროა. დენის გამორთვისას დამაგნიტების დიდი ნაწილი ქრება, ხოლო გადამაგნიტებაზე ცოტა ენერგია იხარჯება.',
});

/* ---------- ლორენცის ძალა ---------- */
export const Helix = fig({
  h: 300, label: 'მუხტის ხვეული ტრაექტორია მაგნიტურ ველში', knobs: [{ key: 'a', label: 'კუთხე სიჩქარესა და ველს შორის', min: 0, max: 90, step: 5, def: 60, show: (v) => `${v}°` }, { key: 'b', label: 'ველი', min: 1, max: 3, step: 0.5, def: 1.5, show: (v) => `${v} B₀` }],
  draw(p, _t, v) {
    const a = (v.a * Math.PI) / 180, r = (92 * Math.sin(a)) / v.b, w = 1.9 * v.b, vx = 95 * Math.cos(a), span = vx > 1 ? 470 / vx : 6; if (p.store.a !== v.a || p.store.b !== v.b) { p.store.a = v.a; p.store.b = v.b; p.store.s = 0; } const s = (p.store.s += p.dt); if (s > span + 0.6) p.store.s = 0; const T = Math.min(s, span);
    for (const y of [40, 95, 150, 205]) p.arrow(25, y, 610, y, { color: '#cdbfd9', w: 2 }); p.text('B⃗', 600, 24, { color: ink.purple, bold: true, size: 18 });
    const x0 = vx > 1 ? 70 : 320, at = (q: number): P2 => { const f = q * w; return [x0 + vx * q + r * 0.6 * Math.sin(f), 122 - r * Math.cos(f)]; }, path: P2[] = [], full: P2[] = []; for (let q = 0; q <= span; q += 0.02) { full.push(at(q)); if (q <= T) path.push(at(q)); } p.curve(full, { color: ink.line, w: 2, dash: [4, 6] }); p.curve(path, { color: ink.orange, w: 3.5 });
    const c = at(T), f = T * w; if (r > 2) p.arrow(c[0], c[1], c[0] - r * 0.6 * Math.sin(f) * 0.6, c[1] + r * Math.cos(f) * 0.6, { color: ink.green, w: 4 }); p.ball(c[0], c[1], 10, N, '+'); p.text(v.a === 0 ? 'სწორი ხაზი: ძალა არ მოქმედებს' : v.a === 90 ? 'წრეწირი: ველის გასწვრივ მოძრაობა არ არის' : 'ხვეული: ბრუნვა და წინსვლა ერთად', 320, 252, { bold: true, color: ink.text, size: 16 }); p.text(`რადიუსი ${sig(Math.sin(a) / v.b, 2)} · mv/(qB₀)`, 320, 280, { size: 14.5 });
  },
  note: 'სიჩქარე ორ ნაწილად იშლება. ველის მართობული ნაწილი მუხტს წრეწირზე აბრუნებს, ხოლო ველის გასწვრივ მიმართული ნაწილი უცვლელად წინ მიჰყავს. მწვანე ისარი ძალას აღნიშნავს.',
});
export const Selector = fig({
  h: 300, label: 'სიჩქარის ფილტრი: ელექტრული და მაგნიტური ველი ერთად', knobs: [{ key: 'v', label: 'ნაწილაკის სიჩქარე', min: 0.4, max: 1.6, step: 0.1, def: 0.7, show: (v) => `${v.toFixed(1)} · E/B` }],
  draw(p, _t, v) {
    if (p.store.v !== v.v) { p.store.v = v.v; p.store.s = 0; } const s = (p.store.s += p.dt * (0.6 + v.v * 0.5)), L = 400, d = (v.v - 1) / v.v ** 2, y = (x: number) => 130 - (d * 62 * Math.min(x, L) ** 2) / L ** 2 * 1.35 - (x > L ? ((d * 62 * 2 * 1.35) / L) * (x - L) : 0), lim = 58;
    p.rect(110, 44, L, 18, '#f6dcdc', N, 3); p.rect(110, 198, L, 18, '#dce6f6', ink.minus, 3); for (let i = 0; i < 12; i++) { p.ball(130 + i * 32.7, 53, 6, N, '+'); p.electron(130 + i * 32.7, 207, 6); } for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const x = 134 + i * 44, q = 88 + j * 42; p.line(x - 5, q - 5, x + 5, q + 5, { color: '#b79ccb', w: 2 }); p.line(x + 5, q - 5, x - 5, q + 5, { color: '#b79ccb', w: 2 }); }
    p.rect(552, 40, 14, 78, '#8a959a', undefined, 2); p.rect(552, 142, 14, 78, '#8a959a', undefined, 2); const path: P2[] = [[30, 130]]; let hit = false; const end = s * 190; for (let x = -80; x <= Math.min(end - 80, 500); x += 4) { const h = x < 0 ? 130 : y(x); if (Math.abs(h - 130) > lim && x < L) { hit = true; break; } if (x > 436 && Math.abs(h - 130) > 11) { hit = true; break; } path.push([110 + x, h]); } if (end > 760) p.store.s = 0;
    p.curve(path, { color: ink.orange, w: 3.5 }); const c = path[path.length - 1], inside = c[0] > 110 && c[0] < 510 && !hit; if (inside) { p.arrow(c[0], c[1], c[0], c[1] + 40, { color: ink.minus, w: 4 }); p.arrow(c[0], c[1], c[0], c[1] - 40 * v.v, { color: ink.purple, w: 4 }); } p.ball(c[0], c[1], 9, N, '+'); if (hit) p.glow(c[0], c[1], 26, '#ff9d3b', 0.8);
    const ok = Math.abs(v.v - 1) < 0.01; p.text('qE⃗', 55, 238, { bold: true, color: ink.minus }); p.text('ელექტრული ძალა', 150, 238, { size: 14.5 }); p.text('qv⃗×B⃗', 316, 238, { bold: true, color: ink.purple }); p.text('მაგნიტური ძალა', 420, 238, { size: 14.5 }); p.text(ok ? 'ძალები ტოლია და ნაწილაკი ხვრეტში გადის' : v.v < 1 ? 'ნელ ნაწილაკზე ელექტრული ძალა სჭარბობს' : 'სწრაფ ნაწილაკზე მაგნიტური ძალა სჭარბობს', 320, 275, { bold: true, color: ok ? ink.green : ink.text, size: 16 });
  },
  note: 'ელექტრული ძალა სიჩქარეზე არ არის დამოკიდებული, ხოლო მაგნიტური მისი პროპორციულია. სიჩქარე იპოვე, რომლის დროსაც ეს ძალები ერთმანეთს აბათილებს და ნაწილაკი სწორ ხაზზე მოძრაობს.',
});

/* ---------- ტრანსფორმატორი ---------- */
export const TransformerLoad = fig({
  h: 310, label: 'დატვირთული ტრანსფორმატორის ძაბვები და დენები', knobs: [{ key: 'k', label: 'N₂ : N₁', min: 0, max: 4, def: 1, options: ['1 : 10', '1 : 5', '1 : 2', '1 : 1', '2 : 1'] }, { key: 'r', label: 'დატვირთვა', min: 10, max: 100, step: 10, def: 20, show: (v) => `${v} Ω` }],
  draw(p, t, v) {
    const k = [0.1, 0.2, 0.5, 1, 2][v.k], u1 = 220, u2 = u1 * k, i2 = u2 / v.r, i1 = i2 * k, s = Math.sin(t * 3), n1 = 10, n2 = Math.max(1, Math.round(10 * k)); p.rect(215, 40, 210, 180, '#aab3b8', ink.soft, 4); p.rect(258, 84, 124, 92, '#fff', ink.soft, 2);
    p.curve([[60, 66], [208, 66]], { color: ink.copper, w: 4 }); p.curve([[60, 194], [208, 194]], { color: ink.copper, w: 4 }); p.curve([[432, 66], [580, 66], [580, 194], [432, 194]], { color: ink.copper, w: 4 });
    for (const [x, n, col] of [[236, n1, ink.orange], [404, Math.min(20, n2), ink.green]] as const) for (let i = 0; i < n; i++) p.line(x - 28, 130 + (i - (n - 1) / 2) * (n > 12 ? 6 : 12), x + 28, 130 + (i - (n - 1) / 2) * (n > 12 ? 6 : 12), { color: col, w: n > 12 ? 4 : 6 });
    p.ring(60, 130, 22, 22, { color: ink.soft, w: 2.5 }); p.curve(Array.from({ length: 21 }, (_, i): P2 => [48 + i * 1.2, 130 - 8 * Math.sin((i / 20) * TAU)]), { color: ink.soft, w: 2.5 }); p.line(60, 66, 60, 108, { color: ink.copper, w: 4 }); p.line(60, 152, 60, 194, { color: ink.copper, w: 4 }); p.rect(567, 102, 26, 56, '#fff', ink.text, 3);
    const flow = (y: number, x0: number, x1: number, i: number, c: string) => { const L = Math.min(52, 9 + Math.sqrt(i) * 14) * s; if (Math.abs(L) > 13) p.arrow((x0 + x1) / 2 - L / 2, y, (x0 + x1) / 2 + L / 2, y, { color: c, w: 4 }); }; flow(46, 80, 200, i1, ink.orange); flow(46, 440, 560, i2, ink.green); for (const y of [62, 198]) if (Math.abs(s) > 0.3) p.arrow(320 - 34 * s * (y === 62 ? 1 : -1), y, 320 + 34 * s * (y === 62 ? 1 : -1), y, { color: ink.purple, w: 3, alpha: 0.8 });
    p.text(`U₁ = ${u1} V`, 132, 240, { bold: true, color: '#a35f17' }); p.text(`I₁ = ${eng(i1, 'A')}`, 132, 264, { color: '#a35f17' }); p.text(`U₂ = ${sig(u2)} V`, 508, 240, { bold: true, color: ink.green }); p.text(`I₂ = ${eng(i2, 'A')}`, 508, 264, { color: ink.green }); p.text(`P = ${eng(u2 * i2, 'W')} ორივე მხარეს`, 320, 292, { bold: true, color: ink.text, size: 16 });
  },
  note: 'დატვირთვის წინაღობის შემცირებისას მეორადი დენი იზრდება. მასთან ერთად პირველადი დენიც იზრდება, თუმცა კოჭებს შორის სადენი არ არის. ნახაზზე იდეალური ტრანსფორმატორია ნაჩვენები, რომელსაც დანაკარგი არ აქვს.',
});
export const PowerLine = fig({
  h: 300, label: 'ელექტროგადამცემი ხაზის დანაკარგი სხვადასხვა ძაბვის დროს', knobs: [{ key: 'u', label: 'ხაზის ძაბვა', min: 0, max: 4, def: 0, options: ['1 kV', '2 kV', '5 kV', '10 kV', '35 kV'] }],
  draw(p, t, v) {
    const U = [1, 2, 5, 10, 35][v.u] * 1000, P = 1e5, R = 4, I = P / U, loss = I * I * R, q = loss / P; p.rect(20, 118, 92, 92, '#dfe3e1', ink.grey); p.text('სადგური', 66, 150, { size: 14 }); p.text('100 kW', 66, 176, { bold: true, color: ink.text, size: 16 }); for (const x of [150, 490]) { p.rect(x - 18, 146, 36, 48, '#aab3b8', ink.soft, 3); for (let i = 0; i < 5; i++) p.line(x - 23, 154 + i * 8, x + 23, 154 + i * 8, { color: ink.copper, w: 3 }); }
    const sag = (x0: number, x1: number, y: number): P2[] => Array.from({ length: 21 }, (_, i): P2 => { const s = i / 20; return [x0 + (x1 - x0) * s, y + 14 * Math.sin(s * Math.PI)]; }); for (const x of [235, 320, 405]) { p.line(x, 70, x - 14, 214, { color: ink.soft, w: 3 }); p.line(x, 70, x + 14, 214, { color: ink.soft, w: 3 }); p.line(x - 24, 82, x + 24, 82, { color: ink.soft, w: 3 }); }
    const hot = Math.min(1, q * 2.5), col = hot > 0.6 ? '#e0452b' : hot > 0.15 ? ink.orange : ink.copper; for (const [a, b, ya] of [[150, 235, 0], [235, 320, 1], [320, 405, 1], [405, 490, 2]] as const) { const l: P2[] = ya === 0 ? [[150, 146], [235, 82]] : ya === 2 ? [[405, 82], [490, 146]] : sag(a, b, 82); if (hot > 0.05) for (let i = 0; i < l.length; i += 2) p.glow(l[i][0], l[i][1], 22, '#ff7a3b', hot * (0.35 + 0.1 * Math.sin(t * 4 + i))); p.curve(l, { color: col, w: 4 }); }
    p.shape([[548, 142], [586, 112], [624, 142]], '#b98d6a'); p.rect(556, 142, 60, 68, '#f0e4d3', ink.grey, 2); p.rect(574, 158, 24, 22, '#f2c230', ink.grey, 2); p.line(112, 170, 130, 170, { color: ink.copper, w: 4 }); p.line(512, 170, 556, 170, { color: ink.copper, w: 4 }); p.line(20, 214, 624, 214, { color: ink.soft });
    p.text(`დენი ხაზში ${eng(I, 'A')}`, 150, 246, { bold: true, color: ink.text, size: 16 }); p.text(`სითბოდ იკარგება ${eng(loss, 'W')}`, 455, 246, { bold: true, color: hot > 0.15 ? N : ink.green, size: 16 }); p.rect(110, 268, 420, 16, '#dcebe3', ink.line, 4); p.rect(110, 268, Math.max(2, 420 * q), 16, N, undefined, 4); p.text(`${sig(q * 100, 2)}%`, 570, 276, { bold: true, color: N, size: 16 });
  },
  note: 'სადგურიდან ყოველთვის 100 kW გადაიცემა, ხოლო სადენების საერთო წინაღობა 4 Ω-ია. ძაბვის ათჯერ გაზრდისას დენი ათჯერ მცირდება, ხოლო დანაკარგი ასჯერ.',
});
export const EddyCore = fig({
  h: 270, label: 'გრიგალური დენები მთლიან და ფირფიტოვან გულარში', knobs: [{ key: 'k', label: 'გულარი', min: 0, max: 1, def: 0, options: ['მთლიანი', 'ფირფიტებისგან აწყობილი'] }],
  draw(p, t, v) {
    const x0 = 90, y0 = 24, w = 300, h = 190, n = v.k ? 10 : 1, s = Math.sin(t * 2.4), g = v.k ? 3 : 0; p.rect(x0 - 4, y0 - 4, w + 8, h + 8, v.k ? '#fff' : '#aab3b8', ink.soft, 3);
    for (let i = 0; i < n; i++) { const a = x0 + (i * w) / n + g / 2, b = w / n - g; p.rect(a, y0, b, h, '#aab3b8', undefined, 1); for (const f of v.k ? [0.62] : [0.9, 0.62, 0.32]) { const rx = (b / 2) * f, ry = (h / 2 - 6) * (v.k ? 0.94 : f), cx = a + b / 2, cy = y0 + h / 2; p.ring(cx, cy, rx, ry, { color: N, w: v.k ? 1.6 : 4, alpha: (0.25 + 0.75 * Math.abs(s)) * (v.k ? 0.45 : 1) }); if (!v.k && Math.abs(s) > 0.15) { p.head(cx + 8 * Math.sign(s), cy - ry, s > 0 ? 0 : Math.PI, { color: N }, 14); p.head(cx - 8 * Math.sign(s), cy + ry, s > 0 ? Math.PI : 0, { color: N }, 14); } } }
    if (!v.k) p.glow(x0 + w / 2, y0 + h / 2, 94, '#ff7a3b', 0.3); const heat = v.k ? 0.01 : 1; p.text('გაცხელება', 515, 56, { size: 15 }); p.rect(490, 76, 50, 130, '#eef0ef', ink.line, 4); p.rect(490, 206 - 130 * Math.max(0.02, heat), 50, 130 * Math.max(0.02, heat), v.k ? ink.green : N, undefined, 4); p.text(v.k ? '1%' : '100%', 515, 228, { bold: true, color: v.k ? ink.green : N }); p.text('ველი გვერდის სიბრტყის მართობულია და იცვლება', 240, 246, { size: 14 });
  },
  note: (v) => v.k ? 'ერთმანეთისგან იზოლირებულ ფირფიტებში დენს გავლა მხოლოდ ვიწრო კონტურებში შეუძლია. ამ მაგალითში ათი ფირფიტაა და დანაკარგი დაახლოებით ასჯერ შემცირდა.' : 'მთლიანი გულარი ერთ სქელ, მოკლედ ჩართულ ხვიას ჰგავს. ცვლადი ნაკადი მასში დიდ დენებს აღძრავს, რომლებიც გულარს აცხელებს.',
});

/* ---------- მაქსველი ---------- */
export const Displacement = fig({
  h: 320, label: 'კონდენსატორის დამუხტვა და მაგნიტური ველი ფირფიტებს შორის', knobs: [{ key: 'i', label: 'დამუხტვის დენი', min: -2, max: 2, step: 0.5, def: 1, show: (v) => (v ? `${minus(v)} I₀` : 'არ გადის') }],
  draw(p, _t, v) {
    let q = (p.store.q ?? 0.2) + p.dt * v.i * 0.16; if (q > 1) q = 0.15; if (q < 0.12) q = 0.95; p.store.q = q; const y = 140; p.line(20, y, 235, y, { color: ink.copper, w: 9 }); p.line(405, y, 620, y, { color: ink.copper, w: 9 });
    const s = p.acc('s', v.i * 0.5); for (let k = 0; k < 6; k++) { const f = (((s + k) % 6) + 6) % 6; p.ball(25 + f * 35, y, 6, N, '+'); p.ball(420 + f * 33, y, 6, N, '+'); } p.rect(235, 40, 20, 200, '#dfe3e6', ink.grey, 2); p.rect(385, 40, 20, 200, '#dfe3e6', ink.grey, 2);
    const n = Math.round(q * 11); for (let i = 0; i < n; i++) { const h = 40 + (200 * (i + 0.5)) / n; p.ball(245, h, 6, N, '+'); p.electron(395, h, 6); p.arrow(262, h, 380, h, { color: ink.minus, w: 2, alpha: 0.75 }); }
    if (v.i) { const c = ink.purple, a = 0.35 + Math.abs(v.i) * 0.3; for (const [x, r] of [[95, 58], [170, 58], [320, 74], [470, 58], [545, 58]] as const) { p.ring(x, y, 15, r, { color: c, w: 3, alpha: a }); p.head(x + 15, y + (v.i > 0 ? 6 : -6), v.i > 0 ? Math.PI / 2 : -Math.PI / 2, { color: c, alpha: a }, 14); } }
    p.text('E⃗', 320, 26, { bold: true, color: ink.minus, size: 18 }); p.text('B⃗', 95, 66, { bold: true, color: ink.purple, size: 18 }); p.text(v.i ? 'მუხტი მოძრაობს' : 'მუხტი დგას', 95, 268, { size: 14.5 }); p.text(v.i ? 'აქ ელექტრული ველი იცვლება' : 'აქ ველი უცვლელია', 320, 268, { size: 14.5, color: ink.minus, bold: true }); p.text(v.i ? 'მაგნიტური ველი ყველგანაა, ფირფიტებს შორისაც' : 'დენი არ გადის, ამიტომ მაგნიტური ველიც არ არის', 320, 299, { bold: true, color: ink.text, size: 16 });
  },
  note: 'ფირფიტებს შორის მუხტი არ გადადის, თუმცა მაგნიტური ველი იქაც არსებობს. მას ელექტრული ველის ცვლილება ქმნის. დენი ნულამდე შეამცირე: ელექტრული ველი დარჩება, ხოლო მაგნიტური გაქრება.',
});
export const FourLaws = fig({
  h: 300, label: 'მაქსველის ოთხი განტოლება სურათებად', knobs: [{ key: 'k', label: 'განტოლება', min: 0, max: 3, def: 0, options: ['1. მუხტი', '2. პოლუსი', '3. ფარადეი', '4. ამპერი და მაქსველი'] }],
  draw(p, t, v) {
    const cx = 320, cy = 128; if (v.k === 0) for (const [x, sg] of [[200, 1], [440, -1]] as const) { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU, c = Math.cos(a), s = Math.sin(a), f = 34 + ((t * 26 + i * 7) % 54), r = sg > 0 ? f : 122 - f; p.line(x + c * 22, cy + s * 22, x + c * 98, cy + s * 98, { color: '#b9cbe4', w: 2 }); p.head(x + c * r, cy + s * r, sg > 0 ? a : a + Math.PI, { color: ink.minus }, 12); } if (sg > 0) p.ball(x, cy, 18, N, '+'); else p.electron(x, cy, 18); }
    if (v.k === 1) { const line = (k: number): P2[] => Array.from({ length: 61 }, (_, i): P2 => { const a = (i / 60) * TAU; return [cx + 55 * k * 1.55 * Math.sin(a), cy - (28 + 32 * (k - 1)) * (1 - Math.cos(a))]; }); for (const m of [1, -1]) for (const k of [1, 1.7, 2.4]) { const l = line(k).map(([x, y]): P2 => [x, cy + m * (cy - y) * 0.75 + m * 4]); p.curve(l, { color: '#c6b0d6', w: 2 }); for (let j = 0; j < 4; j++) { const q = Pen.on(l, t * 0.07 + j / 4), r = Pen.on(l, t * 0.07 + j / 4 + 0.01); p.head(r[0], r[1], Math.atan2(r[1] - q[1], r[0] - q[0]), { color: ink.purple }, 12); } } p.rect(cx - 70, cy - 20, 70, 40, '#2463b5', undefined, 3); p.rect(cx, cy - 20, 70, 40, N, undefined, 3); p.text('S', cx - 35, cy + 1, { color: '#fff', bold: true, size: 20 }); p.text('N', cx + 35, cy + 1, { color: '#fff', bold: true, size: 20 }); }
    if (v.k >= 2) { const inner = v.k === 2 ? ink.purple : ink.minus, outer = v.k === 2 ? ink.minus : ink.purple, s = Math.sin(t * 1.7), rate = Math.cos(t * 1.7), dir = (v.k === 2 ? -1 : 1) * Math.sign(rate); for (let i = -1; i <= 1; i++) { const L = 80 * s; if (Math.abs(L) > 5) p.arrow(cx + i * 34, cy + L / 2, cx + i * 34, cy - L / 2, { color: inner, w: 5 }); } for (const r of [95, 140, 185]) { p.ring(cx, cy, r, r * 0.36, { color: outer, w: 3, alpha: 0.15 + 0.85 * Math.abs(rate) }); if (Math.abs(rate) > 0.12) p.head(cx + 9 * dir, cy + r * 0.36, dir > 0 ? 0 : Math.PI, { color: outer, alpha: Math.abs(rate) }, 15); } p.text(v.k === 2 ? 'B⃗ იცვლება' : 'E⃗ იცვლება', 85, 60, { bold: true, color: inner }); p.text(v.k === 2 ? 'E⃗ ჩნდება' : 'B⃗ ჩნდება', 560, 60, { bold: true, color: outer }); }
    p.text(['ელექტრული ძალწირი მუხტზე იწყება ან მთავრდება', 'მაგნიტური ძალწირი ყოველთვის ჩაკეტილია', 'მაგნიტური ველის ცვლილება ელექტრულ ველს ქმნის', 'დენი და ელექტრული ველის ცვლილება მაგნიტურ ველს ქმნის'][v.k], cx, 276, { bold: true, color: ink.text, size: 16 });
  },
  note: (v) => ['მუხტის გარშემო ნებისმიერი ჩაკეტილი ზედაპირი წარმოიდგინე. დადებითი მუხტიდან ძალწირები გამოდის, ხოლო უარყოფითზე მთავრდება.', 'მაგნიტური მუხტი არ არსებობს. ზედაპირიდან რამდენი ძალწირიც გამოდის, მასში იმდენივე შედის.', 'მაგნიტური ველი ზემოთ და ქვემოთ ირხევა. ყველაზე ძლიერი ელექტრული ველი მაშინ ჩნდება, როდესაც მაგნიტური ველი ყველაზე სწრაფად იცვლება.', 'აქ როლები შებრუნებულია: ცვლადი ელექტრული ველის გარშემო მაგნიტური ველი ჩნდება. ჩვეულებრივი დენიც ასეთივე ჩაკეტილ ძალწირებს ქმნის.'][v.k],
});

/* ---------- ელექტრომაგნიტური ტალღა ---------- */
export const EmWave = fig({
  h: 320, label: 'ელექტრომაგნიტური ტალღა: ელექტრული და მაგნიტური ველი', knobs: [{ key: 'l', label: 'ტალღის სიგრძე', min: 120, max: 360, step: 40, def: 240, show: (v) => `${v / 120} λ₀` }, { key: 'v', label: 'რას ვხედავთ', min: 0, max: 2, def: 0, options: ['ორივე ველი', 'ელექტრული', 'მაგნიტური'] }],
  draw(p, _t, v) {
    const x0 = 60, y0 = 150, s = p.acc('s', 70), f = (x: number) => Math.sin(((x - s) / v.l) * TAU), dx = 0.55, dy = 0.42, A = 92, e: P2[] = [[x0, y0]], b: P2[] = [[x0, y0]];
    for (let x = 0; x <= 500; x += 4) { const q = f(x) * A; e.push([x0 + x, y0 - q]); b.push([x0 + x - q * dx, y0 + q * dy]); } e.push([x0 + 500, y0]); b.push([x0 + 500, y0]);
    if (v.v !== 1) { p.shape(b, ink.minus, 0.13); p.curve(b.slice(1, -1), { color: ink.minus, w: 3 }); for (let x = 10; x <= 500; x += 20) { const q = f(x) * A; if (Math.abs(q) > 9) p.arrow(x0 + x, y0, x0 + x - q * dx, y0 + q * dy, { color: ink.minus, w: 1.8 }); } } if (v.v !== 2) { p.shape(e, N, 0.1); p.curve(e.slice(1, -1), { color: N, w: 3 }); for (let x = 0; x <= 500; x += 20) { const q = f(x) * A; if (Math.abs(q) > 9) p.arrow(x0 + x, y0, x0 + x, y0 - q, { color: N, w: 1.8 }); } }
    p.arrow(20, y0, 615, y0, { color: ink.text, w: 2.5 }); p.text('c⃗', 612, y0 + 22, { bold: true, color: ink.text, size: 18 }); if (v.v !== 2) p.text('E⃗', 34, 50, { bold: true, color: N, size: 20 }); if (v.v !== 1) p.text('B⃗', 34, 212, { bold: true, color: ink.minus, size: 20 }); p.line(150, 266, 150 + v.l, 266, { color: ink.purple, w: 3 }); p.line(150, 259, 150, 273, { color: ink.purple, w: 3 }); p.line(150 + v.l, 259, 150 + v.l, 273, { color: ink.purple, w: 3 }); p.text('λ', 150 + v.l / 2, 288, { bold: true, color: ink.purple, size: 18 });
  },
  note: 'ელექტრული ველი ვერტიკალურად ირხევა, ხოლო მაგნიტური ჰორიზონტალურად, ჩვენკენ და ჩვენგან. ორივე ველი პიკს ერთდროულად აღწევს, ხოლო ტალღა ორივე მათგანის მართობულად ვრცელდება.',
});
const bands: [from: number, name: string, use: string, color: string][] = [[3, 'რადიოტალღა', 'რადიო, რაცია, ნავიგაცია', '#8fb8e6'], [8.5, 'მიკროტალღა', 'Wi-Fi, მობილური კავშირი, რადარი', '#7fcbbd'], [11.5, 'ინფრაწითელი', 'სითბური გამოსხივება, პულტი', '#e8a08e'], [14.6, 'ხილული სინათლე', 'სინათლე, რომელსაც თვალი ხედავს', '#f2c230'], [14.88, 'ულტრაიისფერი', 'მზის გარუჯვა, დეზინფექცია', '#b79ccb'], [16.5, 'რენტგენის სხივი', 'მედიცინა, აეროპორტის კონტროლი', '#9aa8b8'], [19.3, 'გამა სხივი', 'ატომის ბირთვის გამოსხივება', '#8a8f98']];
const hz = (k: number) => { const i = Math.min(6, Math.floor(k / 3)); return `${sig(10 ** (k - 3 * i))} ${['', 'k', 'M', 'G', 'T', 'P', 'E'][i]}Hz`; };
export const bandOf = (k: number) => bands.filter((b) => k >= b[0]).pop()!;
export const Spectrum = fig({
  h: 300, still: true, label: 'ელექტრომაგნიტური ტალღების სკალა', knobs: [{ key: 'k', label: 'სიხშირე', min: 4, max: 20, step: 0.05, def: 9.4, show: hz }],
  draw(p, _t, v) {
    const X = (k: number) => 30 + ((k - 3) / 18) * 580, f = 10 ** v.k, l = 3e8 / f, b = bandOf(v.k), eV = 4.136e-15 * f; bands.forEach(([a, , , c], i) => { const e = bands[i + 1]?.[0] ?? 21; if (i === 3) { const w = X(e) - X(a); ['#c62f2f', '#e08a2b', '#f2d230', '#2f9f45', '#2463b5', '#7a3f98'].forEach((q, j) => p.rect(X(a) + (w * j) / 6, 60, w / 6 + 0.6, 44, q, undefined, 0)); } else p.rect(X(a), 60, X(e) - X(a), 44, c, undefined, 0); });
    for (let k = 3; k <= 21; k += 3) { p.line(X(k), 104, X(k), 111, { color: ink.soft }); p.text(`10${String(k).replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d])}`, X(k), 124, { size: 13 }); } p.text('სიხშირე, Hz', 320, 146, { size: 13.5 }); p.shape([[X(v.k), 60], [X(v.k) - 9, 44], [X(v.k) + 9, 44]], ink.text); p.line(X(v.k), 58, X(v.k), 106, { w: 2.5 });
    p.text(b[1], 320, 22, { bold: true, color: ink.text, size: 20 }); p.text(b[2], 320, 176, { size: 16 }); p.text('ტალღის სიგრძე', 170, 216, { size: 14.5 }); const sup = (n: number) => String(n).replace('-', '⁻').replace(/\d/g, (d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d]), pw = (u: number, unit: string) => { if (u >= 1e-12 && u < 1e6) return eng(u, unit).replace(/(\d+\.\d)\d*/, '$1'); const e = Math.floor(Math.log10(u)); return `${sig(u / 10 ** e, 2)} · 10${sup(e)} ${unit}`; }; p.text(pw(l, 'm'), 170, 244, { bold: true, color: ink.purple, size: 22 }); p.text('ფოტონის ენერგია', 470, 216, { size: 14.5 }); p.text(pw(eV, 'eV'), 470, 244, { bold: true, color: '#a35f17', size: 22 }); p.text(eV > 10 ? 'ატომიდან ელექტრონის მოწყვეტა შეუძლია' : 'ატომიდან ელექტრონს ვერ მოწყვეტს', 320, 282, { size: 14, color: eV > 10 ? N : ink.green, bold: true });
  },
  note: 'სკალაზე ერთი დანაყოფი სიხშირის ათასჯერ გაზრდას ნიშნავს. ყველა ეს ტალღა ერთი და იმავე ბუნებისაა და ვაკუუმში ერთნაირი სიჩქარით ვრცელდება. უბნებს შორის საზღვრები მიახლოებითია.',
});

/* ---------- მათემატიკა: ფართობი გრაფიკის ქვეშ ---------- */
const shapes: [name: string, f: (x: number) => number, exact: number, text: string][] = [['წრფე', (x) => x, 8, 'სამკუთხედი: 4 · 4 / 2'], ['პარაბოლა', (x) => (x * x) / 4, 16 / 3, 'მართკუთხედის მესამედი'], ['წრის ნაწილი', (x) => Math.sqrt(Math.max(0, 16 - x * x)), 4 * Math.PI, 'წრის მეოთხედი: π · 4² / 4']];
/** ზოლების ფართობების ჯამი; ზოლის სიმაღლე მის მარჯვენა კიდეზე აღებული მნიშვნელობაა. */
export const strips = (k: number, n: number) => { let s = 0; for (let i = 1; i <= n; i++) s += shapes[k][1]((4 * i) / n) * (4 / n); return s; };
export const AreaUnder = fig({
  h: 330, still: true, label: 'გრაფიკის ქვეშ ფართობი ვიწრო ზოლების ჯამის სახით', knobs: [{ key: 'k', label: 'ფუნქცია', min: 0, max: 2, def: 0, options: shapes.map((s) => s[0]) }, { key: 'n', label: 'ზოლების რაოდენობა', min: 2, max: 60, step: 1, def: 6 }],
  draw(p, _t, v) {
    const [, f, exact, text] = shapes[v.k], X = (x: number) => 60 + x * 80, Y = (y: number) => 288 - y * 62, s = strips(v.k, v.n); for (let i = 1; i <= v.n; i++) { const a = (4 * (i - 1)) / v.n, b = (4 * i) / v.n, y = f(b); p.shape([[X(a), Y(0)], [X(a), Y(y)], [X(b), Y(y)], [X(b), Y(0)]], '#f0b46c', 0.65); p.curve([[X(a), Y(0)], [X(a), Y(y)], [X(b), Y(y)], [X(b), Y(0)]], { color: '#b8772e', w: v.n > 30 ? 0.6 : 1.4 }); }
    const l: P2[] = []; for (let x = 0; x <= 4.0001; x += 0.02) l.push([X(x), Y(f(x))]); p.arrow(60, 288, 402, 288, { color: ink.soft, w: 1.8 }); p.arrow(60, 288, 60, 22, { color: ink.soft, w: 1.8 }); p.curve(l, { color: ink.green, w: 4 }); for (let i = 1; i <= 4; i++) { p.text(String(i), X(i), 304, { size: 13 }); p.text(String(i), 48, Y(i), { size: 13 }); }
    p.rect(424, 40, 202, 226, '#fff', ink.line, 8); p.text('ზოლების ჯამი', 525, 70, { size: 14.5 }); p.text(s.toFixed(3), 525, 98, { bold: true, color: '#a35f17', size: 24 }); p.text('ზუსტი ფართობი', 525, 140, { size: 14.5 }); p.text(exact.toFixed(3), 525, 168, { bold: true, color: ink.green, size: 24 }); p.text(text, 525, 194, { size: 13 }); p.text(`ცდომილება ${((Math.abs(s - exact) / exact) * 100).toFixed(1)}%`, 525, 238, { bold: true, color: ink.text, size: 15.5 });
  },
  note: 'ზოლების რაოდენობა გაზარდე და ცდომილებას დააკვირდი. რაც უფრო ვიწროა ზოლი, მით უფრო ზუსტად მიჰყვება ის მრუდს და ჯამი ნამდვილ ფართობს უახლოვდება.',
});
