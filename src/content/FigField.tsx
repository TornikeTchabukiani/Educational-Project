import { eng } from '../model/library';
import { ink, Pen, rnd } from '../ui/Figure';
import { fig } from './FigDirect';

type P2 = [number, number];
const N = '#c62f2f', S = '#2463b5';

/* ---------- კონდენსატორი ---------- */
export const CapPlates = fig({
  h: 280, label: 'კონდენსატორის ფირფიტები, მუხტი და ველი მათ შორის', knobs: [{ key: 's', label: 'ფართობი', min: 1, max: 3, step: 1, def: 2, show: (v) => `${v} S₀` }, { key: 'd', label: 'მანძილი', min: 1, max: 3, step: 1, def: 2, show: (v) => `${v} d₀` }, { key: 'k', label: 'ფირფიტებს შორის', min: 0, max: 1, def: 0, options: ['ჰაერი', 'დიელექტრიკი, ε = 3'] }],
  draw(p, t, v) {
    const h = v.s * 62, g = v.d * 42, x0 = 235 - g / 2, x1 = 235 + g / 2, y0 = 130 - h / 2, C = (v.s / v.d) * (v.k ? 3 : 1), n = Math.round(C * 6);
    if (v.k) { p.rect(x0 + 2, y0 - 4, g - 4, h + 8, '#eef0ec', ink.line, 2); const c = Math.max(1, Math.floor(g / 34)), r = Math.floor(h / 30); for (let i = 0; i < c; i++) for (let j = 0; j < r; j++) { const x = x0 + (g * (i + 0.5)) / c, y = y0 + (h * (j + 0.5)) / r; p.ring(x, y, 13, 8, { color: ink.grey, w: 1.3 }); p.electron(x - 6, y, 4.5); p.ball(x + 6, y, 4.5, N, '+'); } }
    else for (let i = 0; i < Math.min(12, Math.max(2, Math.round(n * 0.6))); i++) { const m = Math.min(12, Math.max(2, Math.round(n * 0.6))), y = y0 + (h * (i + 0.5)) / m; p.arrow(x0 + 4, y, x1 - 4, y, { color: '#9db0a9', w: 1.7 }); }
    p.line(60, 130, x0 - 50, 130, { w: 3 }); p.line(x1 + 50, 130, 410, 130, { w: 3 }); p.rect(x0 - 50, y0, 50, h, '#dfe3e6', ink.grey, 2); p.rect(x1, y0, 50, h, '#dfe3e6', ink.grey, 2);
    const per = Math.floor((h - 4) / 12); for (let i = 0; i < n; i++) { const col = Math.floor(i / per), y = y0 + (h * ((i % per) + 0.5)) / Math.min(per, Math.max(1, n - col * per)); p.ball(x0 - 6 - col * 12, y, 5, N, '+'); p.electron(x1 + 6 + col * 12, y, 5); } void t;
    p.rect(470, 230 - C * 21, 70, C * 21, ink.orange, undefined, 3); p.line(450, 230, 560, 230, { color: ink.soft }); p.text(`C = ${Number(C.toFixed(2))} · C₀`, 505, 252, { bold: true, color: ink.text }); p.text('ძაბვა უცვლელია', 235, 262, { size: 15 });
  },
  note: (v) => `${v.k ? 'დიელექტრიკის მოლეკულები ველის გავლენით მობრუნდა და ფირფიტების ველს ნაწილობრივ აბათილებს. შედეგად, იმავე ძაბვის დროს ფირფიტებზე სამჯერ მეტი მუხტი გროვდება.' : 'დიდი ფართობის ფირფიტაზე მეტი მუხტი თავსდება. ფირფიტების მიახლოებისას საპირისპირო მუხტები ერთმანეთს უფრო ძლიერად იზიდავს, ამიტომ მუხტი ამ შემთხვევაშიც იზრდება.'}`,
});
export const RcCharge = fig({
  h: 300, label: 'კონდენსატორის დამუხტვა და განმუხტვა დროში', knobs: [{ key: 'm', label: 'ჩამრთველი', min: 0, max: 1, def: 0, options: ['დამუხტვა', 'განმუხტვა'] }, { key: 'R', label: 'წინაღობა', min: 0.5, max: 2, step: 0.5, def: 1, show: (v) => `${v} R₀` }],
  draw(p, _t, v) {
    if (p.store.m !== v.m || p.store.R !== v.R) { p.store.m = v.m; p.store.R = v.R; p.store.t0 = 0; p.store.u0 = p.store.u ?? 0; } const tau = 1.6 * v.R, t = (p.store.t0 += p.dt), goal = v.m ? 0 : 1, u = (p.store.u = goal + (p.store.u0 - goal) * Math.exp(-t / tau)), i = (goal - u) / v.R; if (t > tau * 7) { p.store.t0 = 0; p.store.u0 = v.m ? 1 : 0; }
    const path: P2[] = v.m ? [[250, 65], [250, 215], [160, 215], [160, 65], [250, 65]] : [[50, 215], [50, 65], [250, 65], [250, 215], [50, 215]]; p.curve([[50, 215], [50, 65], [250, 65], [250, 215], [50, 215]], { color: ink.line, w: 4 }); p.curve([[160, 65], [160, 215]], { color: ink.line, w: 4 }); p.curve(path, { color: ink.copper, w: 6 });
    const s = p.acc('s', i * 0.22); for (let k = 0; k < 14; k++) { const q = Pen.on(path, s + k / 14); if (q[0] > 240 && Math.abs(q[1] - 140) < 18) continue; p.ball(...q, 5, N, '+', 0.35 + Math.min(0.65, Math.abs(i))); }
    p.rect(26, 110, 48, 60, '#dfe3e1', ink.grey); p.text('U', 50, 141, { bold: true }); p.rect(180, 50, 50, 30, '#fff', ink.text, 3); p.text('R', 205, 66, { bold: true });
    p.rect(212, 116, 76, 14, '#dfe3e6', ink.grey, 1); p.rect(212, 150, 76, 14, '#dfe3e6', ink.grey, 1); const n = Math.round(u * 8); for (let k = 0; k < n; k++) { p.ball(220 + k * 8.6, 124.5, 4, N, '+'); p.electron(220 + k * 8.6, 155.5, 4); }
    const X = (q: number) => 345 + (q / (6.4)) * 270, Y = (q: number) => 215 - q * 150; p.line(345, 215, 625, 215, { color: ink.soft }); p.line(345, 215, 345, 50, { color: ink.soft }); p.line(345, Y(1), 620, Y(1), { color: ink.line, dash: [5, 5] }); p.text('U', 330, Y(1)); p.text('დრო', 600, 235, { size: 15 });
    const c: P2[] = [], d: P2[] = []; for (let q = 0; q <= 6.4; q += 0.1) { const e = goal + (p.store.u0 - goal) * Math.exp(-q / tau); c.push([X(q), Y(e)]); d.push([X(q), Y((Math.abs(goal - e) / v.R) * 0.95)]); } p.curve(c, { color: ink.green, w: 3 }); p.curve(d, { color: ink.orange, w: 2.5, dash: [7, 5] });
    if (t < 6.4) { p.ball(X(t), Y(u), 6, ink.green); p.ball(X(t), Y(Math.abs(i) * 0.95), 5, ink.orange); } p.line(X(tau), 215, X(tau), Y(1), { color: ink.purple, dash: [3, 5] }); p.text('τ', X(tau), 232, { color: ink.purple, bold: true }); p.text(`კონდენსატორი: ${Math.round(u * 100)}%`, 150, 275, { bold: true, color: ink.green }); p.text(`დენი: ${Math.round(Math.abs(i) * 100)}%`, 480, 275, { bold: true, color: ink.orange });
  },
  note: 'მწვანე მრუდი კონდენსატორზე ძაბვას გვიჩვენებს, ხოლო ნარინჯისფერი დენს. როგორც ვხედავთ, ძაბვის ზრდასთან ერთად დენი მცირდება.',
});
export const CapPairs = fig({
  h: 240, still: true, label: 'კონდენსატორების პარალელური და მიმდევრობითი შეერთება', knobs: [{ key: 'k', label: 'შეერთება', min: 0, max: 1, def: 0, options: ['პარალელური', 'მიმდევრობითი'] }],
  draw(p, _t, v) {
    const plate = (x: number, y: number, w: number, up: boolean) => { p.rect(x, y, w, 18, '#dfe3e6', ink.grey, 2); const n = Math.round(w / 20); for (let i = 0; i < n; i++) if (up) p.ball(x + 10 + i * 20, y + 11, 6, N, '+'); else p.electron(x + 10 + i * 20, y + 7, 6); };
    if (!v.k) { p.curve([[120, 78], [120, 40], [250, 40], [250, 78]], { w: 3 }); p.curve([[120, 150], [120, 195], [250, 195], [250, 150]], { w: 3 }); for (const x of [70, 200]) { plate(x, 78, 100, true); plate(x, 132, 100, false); } p.text('=', 345, 114, { size: 34, bold: true }); plate(400, 78, 200, true); plate(400, 132, 200, false); p.text('ფართობი ჯამდება: 2C', 500, 205, { bold: true, color: ink.green }); }
    else { p.line(180, 15, 180, 35, { w: 3 }); p.line(180, 88, 180, 125, { w: 3 }); p.line(180, 178, 180, 210, { w: 3 }); for (const y of [35, 125]) { plate(130, y, 100, true); plate(130, y + 35, 100, false); } p.ring(180, 106, 84, 46, { color: ink.orange, dash: [5, 5] }); p.text('ჯამი 0', 300, 106, { color: ink.orange }); p.text('=', 365, 106, { size: 34, bold: true }); plate(430, 55, 100, true); plate(430, 139, 100, false); p.text('მანძილი ჯამდება: C/2', 480, 205, { bold: true, color: ink.green }); }
  },
  note: (v) => v.k ? 'შუა ორი ფირფიტა და მათი შემაერთებელი სადენი წრედის დანარჩენი ნაწილისგან იზოლირებულია, ამიტომ მათი ჯამური მუხტი ნულის ტოლი რჩება. სწორედ ამის გამო ორივე კონდენსატორზე ერთნაირი მუხტი გროვდება.' : 'ორივე კონდენსატორზე ერთნაირი ძაბვაა მოდებული და თითოეული საკუთარ მუხტს აგროვებს. ერთად ისინი ერთი კონდენსატორის ტოლფასია, რომლის ფირფიტების ფართობი ორჯერ მეტია.',
});

/* ---------- მაგნიტი ---------- */
const poles = (x: number, y: number, L: number): [number, number, number][] => Array.from({ length: 7 }, (_, i): [number, number, number][] => [[x + L / 2 - 8, y - 24 + i * 8, 1], [x - L / 2 + 8, y - 24 + i * 8, -1]]).flat();
const bOf = (qs: [number, number, number][], x: number, y: number): P2 => { let a = 0, b = 0; for (const [u, w, q] of qs) { const dx = x - u, dy = y - w, r = Math.hypot(dx, dy) + 0.5; a += (q * dx) / r ** 3; b += (q * dy) / r ** 3; } return [a, b]; };
const bar = poles(320, 150, 200), barLines = [8, 22, 38, 56, 76, 98, 122, 148].flatMap((d) => [d, -d]).map((d) => { const r = (d * Math.PI) / 180; let x = 412 + Math.cos(r) * 44, y = 150 - Math.sin(r) * 44; const l: P2[] = [[x, y]]; for (let i = 0, u = x, w = y; i < 40 && (Math.abs(u - 320) > 99 || Math.abs(w - 150) > 31); i++) { const [a, b] = bOf(bar, u, w), e = Math.hypot(a, b); u -= (a / e) * 2; w -= (b / e) * 2; l.unshift([u, w]); } for (let i = 0; i < 6000 && x > 320; i++) { const [a, b] = bOf(bar, x, y), e = Math.hypot(a, b), h = Math.max(2.5, Math.hypot(x - 320, y - 150) / 60); x += (a / e) * h; y += (b / e) * h; if (Math.hypot(x, y) > 9000) break; l.push([x, y]); } return l; });
const compass = (p: Pen, x: number, y: number, a: number, r = 15) => { p.ball(x, y, r, '#fff'); p.ring(x, y, r, r, { color: ink.grey, w: 1.6 }); const c = Math.cos(a), s = Math.sin(a), q = r * 0.78, w = r * 0.28; p.shape([[x + c * q, y + s * q], [x - s * w, y + c * w], [x + s * w, y - c * w]], N); p.shape([[x - c * q, y - s * q], [x - s * w, y + c * w], [x + s * w, y - c * w]], '#9aa8a2'); };
export const BarMagnet = fig({
  h: 300, label: 'ზოლოვანი მაგნიტის ველი და კომპასი', knobs: [{ key: 'v', label: 'რას ვხედავთ', min: 0, max: 1, def: 0, options: ['ძალწირები', 'კომპასები'] }],
  draw(p, t, v) {
    if (v.v) { for (let i = 0; i < 11; i++) for (let j = 0; j < 6; j++) { const x = 30 + i * 58, y = 25 + j * 50; if (Math.abs(x - 320) < 118 && Math.abs(y - 150) < 46) continue; const [a, b] = bOf(bar, x, y); compass(p, x, y, Math.atan2(b, a), 17); } }
    else for (const l of barLines) { const m = l.map(([x, y]): P2 => [640 - x, y]); p.curve(l, { color: '#7f938c', w: 1.8 }); p.curve(m, { color: '#7f938c', w: 1.8 }); let i = 0, L = 0; while (i < l.length - 2 && L < 62) { L += Math.hypot(l[i + 1][0] - l[i][0], l[i + 1][1] - l[i][1]); i++; } const [a, b] = [l[i], l[i + 1]], q = Math.atan2(b[1] - a[1], b[0] - a[0]); p.head(b[0], b[1], q, { color: '#5c7069' }, 11); p.head(m[i][0], m[i][1], -q, { color: '#5c7069' }, 11); }
    p.rect(220, 118, 100, 64, S, undefined, 3); p.rect(320, 118, 100, 64, N, undefined, 3); p.text('S', 270, 151, { size: 30, bold: true, color: '#fff' }); p.text('N', 370, 151, { size: 30, bold: true, color: '#fff' });
    if (!v.v) { for (const y of [135, 165]) p.arrow(262, y, 330, y, { color: '#ffffffaa', w: 2 }); const a = t * 0.35, x = 320 + Math.cos(a) * 230, y = 150 + Math.sin(a) * 118, [bx, by] = bOf(bar, x, y); compass(p, x, y, Math.atan2(by, bx), 20); }
  },
  note: (v) => v.v ? 'თითოეული კომპასის წითელი ბოლო ველის მიმართულებას გვიჩვენებს. ყველა ერთად ძალწირების სურათს ქმნის, ისევე როგორც ქაღალდზე დაყრილი რკინის ნაქლიბი.' : 'მაგნიტის გარეთ ძალწირი N პოლუსიდან S პოლუსისკენ არის მიმართული, ხოლო მაგნიტის შიგნით S-დან N-ისკენ გრძელდება. ამიტომ ძალწირი ჩაკეტილია და არც დასაწყისი აქვს, არც დასასრული. კომპასის ისარი ნებისმიერ წერტილში ძალწირის გასწვრივ დგება.',
});
export const Domains = fig({
  h: 240, label: 'რკინის დომენები გარე ველში', knobs: [{ key: 'b', label: 'გარე ველი', min: 0, max: 1, def: 0, show: (v) => (v < 0.05 ? 'არ არის' : v < 0.5 ? 'სუსტი' : 'ძლიერი') }],
  draw(p, _t, v) {
    p.rect(110, 25, 420, 170, '#e9edf0', ink.grey, 6); let sum = 0;
    for (let i = 0; i < 10; i++) for (let j = 0; j < 4; j++) { const id = i * 4 + j, a0 = rnd(id * 3 + 2) * 2 * Math.PI - Math.PI, a = p.ease(`a${id}`, a0 * (1 - Math.min(1, v.b * (0.75 + rnd(id) * 0.7))), 3), x = 131 + i * 42, y = 46 + j * 42; sum += Math.cos(a); p.rect(x - 20, y - 20, 40, 40, `hsl(${a > 0 ? 215 : 5} ${Math.round(Math.abs(a) * 16)}% 90%)`, ink.line, 1, 1); p.arrow(x - Math.cos(a) * 15, y - Math.sin(a) * 15, x + Math.cos(a) * 15, y + Math.sin(a) * 15, { color: ink.text, w: 2 }); }
    const m = sum / 40; if (v.b > 0.03) for (const y of [70, 110, 150]) { p.arrow(15, y, 15 + 80 * (0.35 + 0.65 * v.b), y, { color: ink.purple }); p.arrow(545, y, 545 + 80 * (0.35 + 0.65 * v.b), y, { color: ink.purple }); } p.text(`დამაგნიტება: ${Math.max(0, Math.round(m * 100))}%`, 320, 218, { bold: true, color: ink.text });
  },
  note: 'რკინის თითოეული უბანი, რომელსაც დომენი ეწოდება, მცირე მაგნიტია. როდესაც დომენები სხვადასხვა მიმართულებისაა, მათი ველები ერთმანეთს აბათილებს და რკინა დამაგნიტებული არ არის. გარე ველი დომენებს ერთი მიმართულებით აბრუნებს და მათი ველები იკრიბება.',
});
/** სწორი სადენების ველი სიბრტყეში: დენი ჩვენკენ (+) ან ჩვენგან (−). */
type W = [x: number, y: number, i: number];
const wires = (ws: W[], x: number, y: number): P2 => { let a = 0, b = 0; for (const [u, w, i] of ws) { const dx = x - u, dy = y - w, r = dx * dx + dy * dy + 1; a += (i * dy) / r; b -= (i * dx) / r; } return [a, b]; };
const loopLine = (ws: W[], x0: number, y0: number, lim = 1600) => { const half = (dir: number) => { let x = x0, y = y0; const l: P2[] = [[x, y]]; for (let i = 0; i < lim; i++) { let [a, b] = wires(ws, x, y), e = Math.hypot(a, b) || 1; const mx = x + (dir * a * 1.5) / e, my = y + (dir * b * 1.5) / e; [a, b] = wires(ws, mx, my); e = Math.hypot(a, b) || 1; x += (dir * a * 3) / e; y += (dir * b * 3) / e; l.push([x, y]); if (i > 20 && Math.hypot(x - x0, y - y0) < 3) return { l, closed: true }; if (x < -260 || x > 900 || y < -260 || y > 580) break; } return { l, closed: false }; }; const f = half(1); if (f.closed) return f.l; return [...half(-1).l.reverse(), ...f.l]; };
const ring2: W[] = [[320, 85, 1], [320, 215, -1]], ringLines = [92, 100, 112, 128, 150, 172, 188, 200, 208].map((y) => loopLine(ring2, 320, y));
const turns = 11, sol: W[] = Array.from({ length: turns }, (_, i): W[] => [[170 + i * 30, 95, 1], [170 + i * 30, 205, -1]]).flat(), solLines = [105, 117, 130, 150, 170, 183, 195].map((y) => loopLine(sol, 320, y));
const mark = (p: Pen, x: number, y: number, out: boolean) => { p.ball(x, y, 11, ink.copper); if (out) p.ball(x, y, 3.6, ink.text); else { p.line(x - 5, y - 5, x + 5, y + 5, { w: 2.6 }); p.line(x + 5, y - 5, x - 5, y + 5, { w: 2.6 }); } };
export const RingField = fig({
  h: 300, label: 'დენიანი ხვიის მაგნიტური ველი განივ ჭრილში', knobs: [{ key: 'd', label: 'დენის მიმართულება', min: 0, max: 1, def: 0, options: ['პირველი', 'შებრუნებული'] }],
  draw(p, t, v) {
    const s = v.d ? -1 : 1; for (const l of ringLines) { p.curve(l, { color: '#7f938c', w: 1.8 }); const q = Pen.on(l, s * t * 0.02 + 0.5), r = Pen.on(l, s * t * 0.02 + 0.5 + s * 0.004); p.head(q[0], q[1], Math.atan2(r[1] - q[1], r[0] - q[0]), { color: '#5c7069' }, 12); }
    p.ring(320, 150, 20, 65, { color: ink.copper, w: 4, dash: [6, 6], alpha: 0.6 }); mark(p, 320, 85, s > 0); mark(p, 320, 215, s < 0); p.arrow(320 - s * 50, 150, 320 + s * 62, 150, { color: ink.purple, w: 5 }); p.text('B⃗', 320 + s * 88, 127, { bold: true, color: ink.purple, size: 22 });
  },
  note: 'სურათზე ხვიის განივი ჭრილია გამოსახული. წერტილი ჩვენკენ მიმართულ დენს აღნიშნავს, ხოლო ჯვარი ჩვენგან მიმართულს. ხვიის შიგნით ზედა და ქვედა მონაკვეთების ველები ერთნაირად არის მიმართული და იკრიბება.',
});
export const Solenoid = fig({
  h: 338, label: 'სოლენოიდის მაგნიტური ველი განივ ჭრილში', knobs: [{ key: 'i', label: 'დენი', min: -2, max: 2, step: 0.5, def: 1, show: (v) => `${v} A` }, { key: 'c', label: 'გულარი', min: 0, max: 1, def: 0, options: ['ჰაერი', 'რკინა'] }],
  draw(p, t, v) {
    const s = Math.sign(v.i), a = Math.abs(v.i); if (v.c) p.rect(150, 112, 340, 76, '#c4cbd0', ink.grey, 3);
    if (a) for (const [k, l] of solLines.entries()) { if (a < 1 && k % 2) continue; p.curve(l, { color: v.c ? '#4f6a8f' : '#7f938c', w: 1.1 + a * 0.6 + (v.c ? 1.4 : 0) }); for (const o of [0.2, 0.5, 0.8]) { const u = (((o + s * t * 0.012) % 1) + 1) % 1, q = Pen.on(l, u), r = Pen.on(l, u + s * 0.002); if (Math.hypot(r[0] - q[0], r[1] - q[1]) < 40) p.head(q[0], q[1], Math.atan2(r[1] - q[1], r[0] - q[0]), { color: '#43566b' }, 11); } }
    for (const [x, y, i] of sol) mark(p, x, y, a ? i * s > 0 : true); if (!a) for (const [x, y] of sol) p.ball(x, y, 11, ink.copper);
    if (a) { p.ball(122, 151, 19, '#fff'); p.ball(518, 151, 19, '#fff'); p.text(s > 0 ? 'S' : 'N', 122, 151, { size: 30, bold: true, color: s > 0 ? S : N }); p.text(s > 0 ? 'N' : 'S', 518, 151, { size: 30, bold: true, color: s > 0 ? N : S }); }
    for (const [x, y] of [[590, 151], [50, 151], [320, 285], [320, 24]] as P2[]) { const [bx, by] = a ? wires(sol, x, y) : [0, -1]; compass(p, x, y, Math.atan2(by * (s || 1), bx * (s || 1)), 19); } if (v.c || !a) p.rect(100, 311, 440, 27, '#fff'); p.text(v.c ? 'ველი ასჯერ და მეტად ძლიერია' : a ? '' : 'დენი არ გადის: ველი არ არის', 320, 325, { bold: true, color: ink.purple });
  },
  note: 'სოლენოიდის შიგნით ყველა ხვიის ველი ერთნაირად არის მიმართული და იკრიბება, ამიტომ ძალწირები მჭიდრო და თითქმის პარალელურია. გარეთ ველი სუსტია და ზოლოვანი მაგნიტის ველს ჰგავს. დენის მიმართულების შეცვლისას პოლუსებიც ადგილს იცვლის.',
});

/* ---------- ძალა, ძრავა ---------- */
const field = (p: Pen, y0: number, y1: number, x0 = 130, x1 = 510) => { for (let y = y0; y <= y1; y += 30) p.arrow(x0, y, x1, y, { color: '#c5b5d3', w: 1.7 }); };
export const WireForce = fig({
  h: 270, label: 'მაგნიტურ ველში მოთავსებულ დენიან სადენზე მოქმედი ძალა', knobs: [{ key: 'i', label: 'დენი', min: -3, max: 3, step: 1, def: 2, show: (v) => (v ? `${Math.abs(v)} A, ${v > 0 ? 'ჩვენკენ' : 'ჩვენგან'}` : '0 A') }, { key: 'b', label: 'მაგნიტი', min: 1, max: 2, step: 1, def: 1, show: (v) => (v > 1 ? 'ძლიერი' : 'სუსტი') }],
  draw(p, _t, v) {
    p.rect(20, 60, 100, 150, N, undefined, 4); p.rect(520, 60, 100, 150, S, undefined, 4); p.text('N', 70, 136, { size: 34, bold: true, color: '#fff' }); p.text('S', 570, 136, { size: 34, bold: true, color: '#fff' }); for (let y = 72; y <= 200; y += v.b > 1 ? 18 : 32) p.arrow(126, y, 514, y, { color: '#c5b5d3', w: 1.8 });
    const F = v.i * v.b, y = 135 - p.ease('y', F * 6, 5); p.line(320, 0, 320, y - 14, { color: ink.grey, w: 1.5, dash: [4, 5] }); if (F) p.arrow(320, y, 320, y - Math.sign(F) * (18 + Math.abs(F) * 5), { color: ink.orange, w: 6 }); if (v.i) mark(p, 320, y, v.i > 0); else p.ball(320, y, 11, ink.copper); p.text(F ? `F = B · I · l   (${Math.abs(F)} პირობითი ერთეული)` : 'დენი არ არის, ძალაც არ არის', 320, 248, { bold: true, color: ink.orange });
  },
  note: 'იისფერი ხაზები მაგნიტის ველს აღნიშნავს, ხოლო სპილენძისფერი წრე სადენის განივ კვეთს. ძალა ველისა და დენის მართობულია, ამიტომ სადენი მაგნიტისკენ კი არ მიიზიდება, არამედ ზემოთ ან ქვემოთ გადაიხრება.',
});
export const Motor = fig({
  h: 302, label: 'მუდმივი დენის ძრავა: ჩარჩო მაგნიტურ ველში ბრუნავს', knobs: [{ key: 'i', label: 'დენი', min: 0, max: 3, step: 0.5, def: 1.5, show: (v) => `${v} A` }, { key: 'k', label: 'კოლექტორი', min: 0, max: 1, def: 1, options: ['არ არის', 'არის'] }],
  draw(p, _t, v) {
    p.rect(20, 50, 90, 180, N, undefined, 4); p.rect(530, 50, 90, 180, S, undefined, 4); p.text('N', 65, 141, { size: 34, bold: true, color: '#fff' }); p.text('S', 575, 141, { size: 34, bold: true, color: '#fff' }); field(p, 65, 215, 116, 524);
    // a: ჩარჩოს კუთხე; ეკრანზე დადებითი მიმართულება საათის ისრისაა
    const s = p.store, sideOut = (a: number) => (v.k ? Math.cos(a) < 0 : true); s.a ??= 0.6; s.w ??= 0; const torque = v.k ? Math.abs(Math.cos(s.a)) : -Math.cos(s.a); s.w += (torque * v.i * 7 - s.w * 1.3) * p.dt; s.a += s.w * p.dt;
    const R = 88, x = Math.cos(s.a) * R, y = Math.sin(s.a) * R, ax = 320, ay = 140; p.line(ax - x, ay - y, ax + x, ay + y, { color: ink.grey, w: 7 }); p.ball(ax, ay, 11, '#5c7069');
    for (const [px, py, a] of [[x, y, s.a], [-x, -y, s.a + Math.PI]] as const) { const out = v.k ? sideOut(a) : a === s.a; mark(p, ax + px, ay + py, out); if (v.i) p.arrow(ax + px, ay + py + (out ? -13 : 13), ax + px, ay + py + (out ? -1 : 1) * (20 + v.i * 7), { color: ink.orange, w: 5 }); }
    p.text(v.k ? `ბრუნვა: ${Math.round((s.w / (2 * Math.PI)) * 60)} ბრ/წთ (შენელებულად)` : 'ჩარჩო ირხევა და ჩერდება', 320, 285, { bold: true, color: ink.text });
  },
  note: (v) => v.k ? 'ჩარჩოს მარცხენა გვერდზე ძალა ზემოთ მოქმედებს, ხოლო მარჯვენაზე ქვემოთ, ამიტომ ჩარჩო ბრუნავს. ყოველი ნახევარი ბრუნის შემდეგ კოლექტორი დენის მიმართულებას ცვლის, ამიტომ ბრუნვა ყოველთვის ერთი მიმართულებით გრძელდება.' : 'კოლექტორის გარეშე ვერტიკალური მდგომარეობის გავლის შემდეგ ძალები ჩარჩოს უკან აბრუნებს. შედეგად, ჩარჩო ამ მდგომარეობის მახლობლად ირხევა და ბოლოს ჩერდება.',
});
export const Lorentz = fig({
  h: 260, label: 'დამუხტული ნაწილაკის წრიული მოძრაობა მაგნიტურ ველში', knobs: [{ key: 'v', label: 'სიჩქარე', min: 1, max: 3, step: 0.5, def: 2 }, { key: 'b', label: 'ველი', min: 1, max: 3, step: 0.5, def: 1.5 }],
  draw(p, _t, v) {
    for (let i = 0; i < 14; i++) for (let j = 0; j < 6; j++) { const x = 25 + i * 45, y = 22 + j * 43; p.line(x - 5, y - 5, x + 5, y + 5, { color: '#cdbfd9', w: 2 }); p.line(x + 5, y - 5, x - 5, y + 5, { color: '#cdbfd9', w: 2 }); }
    // ველი ჩვენგანაა მიმართული, მუხტი დადებითია: ბრუნვა საათის ისრის საწინააღმდეგოდ
    const r = (v.v / v.b) * 42, a = p.acc('a', v.b * 1.3), x = 320 + Math.cos(a) * r, y = 130 - Math.sin(a) * r; p.ring(320, 130, r, r, { color: ink.line, w: 2, dash: [5, 6] }); p.arrow(x, y, x - Math.sin(a) * 24 * v.v, y - Math.cos(a) * 24 * v.v, { color: ink.green, w: 4 }); p.arrow(x, y, x - Math.cos(a) * 12 * v.v * Math.sqrt(v.b), y + Math.sin(a) * 12 * v.v * Math.sqrt(v.b), { color: ink.orange, w: 4 }); p.ball(x, y, 11, N, '+');
    p.rect(505, 44, 130, 62, '#ffffffee'); p.rect(478, 194, 160, 32, '#ffffffee'); p.text('სიჩქარე v⃗', 566, 60, { color: ink.green, bold: true }); p.text('ძალა F⃗', 566, 90, { color: ink.orange, bold: true }); p.text(`რადიუსი: ${Number((v.v / v.b).toFixed(2))}`, 560, 210, { bold: true, color: ink.text });
  },
  note: 'ჯვრები ჩვენგან მიმართულ ველს აღნიშნავს. ძალა ყოველთვის სიჩქარის მართობულია, ამიტომ სიჩქარის სიდიდეს არ ცვლის და მხოლოდ მის მიმართულებას ცვლის. სწრაფი ნაწილაკი დიდი რადიუსის წრეს შემოწერს, ხოლო ძლიერ ველში რადიუსი მცირდება.',
});

/* ---------- ინდუქცია ---------- */
export const MagnetCoil = fig({
  h: 290, label: 'მაგნიტის მოძრაობა კოჭაში და გალვანომეტრი', knobs: [{ key: 'w', label: 'მოძრაობის სისწრაფე', min: 0, max: 2, step: 0.25, def: 1, show: (v) => (v ? `${v}×` : 'დგას') }, { key: 'n', label: 'ხვიები', min: 2, max: 8, step: 1, def: 5 }],
  draw(p, _t, v) {
    const a = p.acc('a', v.w * 1.5), pos = Math.sin(a), x = 190 + pos * 110, d = (x + 70 - 360) / 90, flux = 1 / (1 + d * d) ** 1.5, slope = (-3 * d) / (1 + d * d) ** 2.5 / 90, emf = -slope * v.w * 1.5 * Math.cos(a) * 110 * (v.n / 5);
    for (let i = 0; i < v.n; i++) p.ring(360 - (v.n - 1) * 8 + i * 16, 110, 13, 62, { color: ink.copper, w: 6 }, Math.PI / 2, 1.5 * Math.PI); p.rect(x - 70, 86, 70, 48, S, undefined, 3); p.rect(x, 86, 70, 48, N, undefined, 3); p.text('S', x - 35, 111, { size: 24, bold: true, color: '#fff' }); p.text('N', x + 35, 111, { size: 24, bold: true, color: '#fff' }); for (const k of [-0.5, 0, 0.5]) p.curve(Array.from({ length: 12 }, (_, i): P2 => [x + 74 + i * 11, 110 + k * (28 + i * i * 0.75)]), { color: '#b8a5cb', w: 1.8, dash: [6, 5] });
    for (let i = 0; i < v.n; i++) p.ring(360 - (v.n - 1) * 8 + i * 16, 110, 13, 62, { color: ink.copper, w: 6 }, -Math.PI / 2, Math.PI / 2);
    const V = Math.cos(a) * v.w; if (Math.abs(V) > 0.12) p.arrow(x, 66, x + V * 55, 66, { color: ink.text }); p.curve([[360 - (v.n - 1) * 8, 172], [360 - (v.n - 1) * 8, 235], [500, 235]], { color: ink.copper, w: 4 }); p.curve([[360 + (v.n - 1) * 8, 172], [360 + (v.n - 1) * 8, 205], [500, 205]], { color: ink.copper, w: 4 });
    p.ball(550, 210, 58, '#fff'); p.ring(550, 210, 58, 58, { color: ink.grey, w: 3 }); for (let i = -4; i <= 4; i++) { const q = -Math.PI / 2 + i * 0.24; p.line(550 + Math.cos(q) * 50, 228 + Math.sin(q) * 50, 550 + Math.cos(q) * 58, 228 + Math.sin(q) * 58, { color: ink.soft, w: 2 }); } const q = -Math.PI / 2 + Math.max(-1, Math.min(1, emf * 0.75)); p.line(550, 238, 550 + Math.cos(q) * 56, 238 + Math.sin(q) * 56, { color: ink.plus, w: 4 }); p.text('ნაკადი', 60, 215, { size: 15, align: 'left' }); p.rect(60, 228, 180, 14, '#eef2f0', ink.line, 4); p.rect(60, 228, 180 * flux, 14, ink.purple, undefined, 4); p.text('0', 550, 161, { size: 13 });
    if (Math.abs(emf) > 0.12) { const near = emf < 0; p.text(near ? 'N' : 'S', 330 - v.n * 8 + 4, 28, { bold: true, color: near ? N : S, size: 22 }); p.text('კოჭის მარცხენა ბოლო', 330 - v.n * 8 - 105, 28, { size: 14 }); }
  },
  note: (v) => v.w === 0 ? 'მაგნიტი უძრავია. კოჭაში ნაკადი არსებობს, თუმცა არ იცვლება, ამიტომ ხელსაწყოს ისარი ნულზეა.' : 'ისარი მხოლოდ მაშინ იხრება, როდესაც ნაკადი იცვლება: მაგნიტის მიახლოებისას ერთ მხარეს, ხოლო დაშორებისას მეორე მხარეს. მოახლოებულ N პოლუსს კოჭა საკუთარი N პოლუსით ხვდება და განიზიდავს. ამ კანონზომიერებას ლენცის წესი ეწოდება.',
});
export const Generator = fig({
  h: 270, label: 'გენერატორი: მაგნიტურ ველში მბრუნავი ჩარჩო სინუსოიდურ ძაბვას ქმნის', knobs: [{ key: 'f', label: 'ბრუნვის სიხშირე', min: 0.2, max: 1, step: 0.1, def: 0.4, show: (v) => `${v.toFixed(1)} ბრ/წმ` }],
  draw(p, _t, v) {
    p.rect(10, 60, 46, 130, N, undefined, 3); p.rect(244, 60, 46, 130, S, undefined, 3); p.text('N', 33, 126, { size: 24, bold: true, color: '#fff' }); p.text('S', 267, 126, { size: 24, bold: true, color: '#fff' }); for (let y = 75; y < 190; y += 25) p.arrow(60, y, 240, y, { color: '#c5b5d3', w: 1.6 });
    // a: ჩარჩოს სიბრტყის კუთხე ველთან; a = 0-ზე ნაკადი ნულია და ძაბვა უდიდესი
    const a = p.acc('a', v.f * 2 * Math.PI), x = Math.cos(a) * 58, y = Math.sin(a) * 58, e = Math.cos(a); p.line(150 - x, 125 - y, 150 + x, 125 + y, { color: ink.copper, w: 7 }); p.ball(150 - x, 125 - y, 9, ink.copper); p.ball(150 + x, 125 + y, 9, ink.copper); p.ball(150, 125, 6, ink.soft); p.ring(150, 125, 74, 74, { color: ink.line, dash: [4, 6] });
    const h = (p.store.h ??= [] as P2[]); if (p.dt) h.push([p.acc('T', 1), e * v.f]); while (h.length > 2 && h[0][0] < h[h.length - 1][0] - 5) h.shift(); const now = h.length ? h[h.length - 1][0] : 0; if (h.some((q: P2) => q[0] > now + 0.01)) p.store.h = []; p.line(330, 125, 630, 125, { color: ink.soft }); p.line(330, 30, 330, 220, { color: ink.soft });
    p.curve(h.filter((q: P2) => q[0] <= now && q[0] > now - 5).map((q: P2): P2 => [625 - (now - q[0]) * 58, 125 - q[1] * 85]), { color: ink.green, w: 3 }); p.ball(625, 125 - e * v.f * 85, 6, ink.green); p.text('ძაბვა', 366, 24, { bold: true, color: ink.green }); p.text('დრო', 600, 222, { size: 15 }); p.text(`ნაკადი ${Math.round(Math.abs(Math.sin(a)) * 100)}%   ძაბვა ${Math.round(Math.abs(e) * 100)}%`, 150, 235, { bold: true, size: 15, color: ink.text });
  },
  note: 'როდესაც ჩარჩო ველის გასწვრივ არის განლაგებული, ნაკადი ნულის ტოლია, თუმცა ყველაზე სწრაფად იცვლება, ამიტომ ძაბვა მაქსიმალურია. როდესაც ჩარჩო ველის მართობულია, ნაკადი მაქსიმალურია, ხოლო ძაბვა ნულის ტოლი. ბრუნვის სიჩქარის გაზრდისას იზრდება როგორც სიხშირე, ისე ამპლიტუდა.',
});
export const Transformer = fig({
  h: 280, label: 'ტრანსფორმატორი: საერთო გულარზე ორი კოჭა', knobs: [{ key: 'a', label: 'N₁', min: 2, max: 10, step: 1, def: 4 }, { key: 'b', label: 'N₂', min: 2, max: 10, step: 1, def: 8 }],
  draw(p, t, v) {
    const s = Math.sin(t * 2.4), c = Math.cos(t * 2.4), k = v.b / v.a; p.rect(200, 40, 240, 190, '#aab3b8', ink.soft, 4); p.rect(250, 90, 140, 90, '#fff', ink.soft, 2); const fl: P2[] = [[225, 65], [415, 65], [415, 205], [225, 205], [225, 65]]; const m = p.acc('m', c * 0.18); for (let i = 0; i < 10; i++) { const q = Pen.on(fl, m + i / 10), r = Pen.on(fl, m + i / 10 + 0.004 * Math.sign(c)); p.head(q[0], q[1], Math.atan2(r[1] - q[1], r[0] - q[0]), { color: ink.purple, alpha: 0.25 + Math.abs(c) * 0.75 }, 13); }
    for (const [x, n, col] of [[225, v.a, ink.orange], [415, v.b, ink.green]] as const) for (let i = 0; i < n; i++) { const y = 135 + (i - (n - 1) / 2) * 10; p.line(x - 31, y, x + 31, y, { color: col, w: 6 }); }
    const wave = (x: number, amp: number, col: string) => { p.line(x, 135, x + 130, 135, { color: ink.line }); p.curve(Array.from({ length: 66 }, (_, i): P2 => [x + i * 2, 135 - amp * Math.sin(t * 2.4 - (65 - i) * 0.12)]), { color: col, w: 3 }); }; wave(20, 28, ink.orange); wave(492, Math.min(100, 28 * k), ink.green); void s; p.text('U₁ = 10 V', 85, 30, { bold: true, color: ink.orange }); p.text(`U₂ = ${Number((10 * k).toFixed(1))} V`, 557, 22, { bold: true, color: ink.green }); p.text(`U₂/U₁ = N₂/N₁ = ${v.b}/${v.a}`, 320, 258, { bold: true, color: ink.text });
  },
  note: 'პირველადი კოჭის ცვლადი დენი გულარში ცვლად ნაკადს ქმნის (იისფერი ისრები). ეს ნაკადი მეორადი კოჭის თითოეულ ხვიაში ერთნაირ ძაბვას აღძრავს, ამიტომ ხვიების რაოდენობის გაზრდისას გამოსავალი ძაბვა იზრდება. კოჭები ერთმანეთთან სადენით არ არის შეერთებული.',
});
export const CoilGrowth = fig({
  h: 290, label: 'კოჭაში დენის ზრდა და მისი გაწყვეტა', knobs: [{ key: 'L', label: 'ინდუქტივობა', min: 0.5, max: 2, step: 0.5, def: 1, show: (v) => `${v} L₀` }],
  draw(p, _t, v) {
    const tau = 0.9 * v.L, T = p.acc('t', 1) % 8, on = T < 6, i = on ? 1 - Math.exp(-T / tau) : Math.exp(-(T - 6) / 0.05) * (1 - Math.exp(-6 / tau)), spark = !on && T < 6.35; const path: P2[] = [[50, 210], [50, 60], [270, 60], [270, 210], [50, 210]];
    p.curve(path, { color: ink.copper, w: 5 }); const s = p.acc('s', i * 0.13); if (i > 0.02) for (let k = 0; k < 12; k++) p.ball(...Pen.on(path, s + k / 12), 5, N, '+'); p.rect(26, 105, 48, 60, '#dfe3e1', ink.grey); p.text('U', 50, 136, { bold: true }); p.rect(125, 40, 70, 40, '#fff'); if (on) p.line(135, 60, 185, 60, { color: ink.copper, w: 5 }); else p.line(135, 60, 178, 34, { color: ink.copper, w: 5 }); if (spark) { p.glow(182, 50, 46, '#7fd0ff', 1); p.curve([[178, 34], [186, 44], [177, 50], [186, 60]], { color: '#1f7fff', w: 3 }); }
    for (let k = 1; k <= 4; k++) if (i > k * 0.2) for (const sgn of [1]) p.ring(270, 135, 26 + k * 13 * i * sgn, 40 + k * 10 * i, { color: ink.purple, w: 1.8, alpha: 0.7, dash: [6, 5] }); p.rect(262, 95, 16, 80, '#fff'); for (let k = 0; k < 7; k++) p.ring(270, 101 + k * 11.5, 15, 6, { color: ink.copper, w: 4 });
    const X = (q: number) => 390 + q * 29; p.line(390, 210, 630, 210, { color: ink.soft }); p.line(390, 210, 390, 50, { color: ink.soft }); p.text('დენი', 420, 38, { bold: true, color: ink.green }); const c: P2[] = []; for (let q = 0; q <= Math.min(T, 6); q += 0.05) c.push([X(q), 210 - (1 - Math.exp(-q / tau)) * 140]); if (!on) { c.push([X(6.1), 210], [X(T), 210]); } p.curve(c, { color: ink.green, w: 3 }); p.line(X(tau), 210, X(tau), 70, { color: ink.purple, dash: [3, 5] }); p.text('τ', X(tau), 228, { bold: true, color: ink.purple });
    p.text(on ? (i > 0.97 ? 'დენი აღარ იცვლება, კოჭა ჩვეულებრივი სადენივით იქცევა' : 'კოჭა დენის ზრდას ეწინააღმდეგება') : 'დენი უეცრად წყდება და ნაპერწკალი ჩნდება', 320, 266, { bold: true, color: on ? ink.text : ink.plus });
  },
  note: 'იისფერი წირები კოჭის მაგნიტურ ველს აღნიშნავს, რომელიც დენთან ერთად იზრდება და ენერგიას აგროვებს. ჩამრთველის გახსნისას ეს ენერგია ძალიან მცირე დროში გამოიყოფა და კონტაქტებს შორის ნაპერწკალს ქმნის.',
});
export const RelayCut = fig({
  h: 280, label: 'რელეს მუშაობა ჭრილში', knobs: [{ key: 'on', label: 'კოჭის დენი', min: 0, max: 1, def: 0, options: ['გამორთული', 'ჩართული'] }],
  draw(p, _t, v) {
    const k = p.ease('k', v.on, 9); p.rect(60, 225, 330, 14, ink.grey, undefined, 2); p.rect(120, 120, 44, 105, '#aab3b8'); for (let i = 0; i < 8; i++) { p.line(108, 130 + i * 12, 176, 130 + i * 12, { color: ink.copper, w: 7 }); } if (v.on) { for (const q of [30, 52, 74]) p.ring(142, 175, q, 68 + q * 0.35, { color: ink.purple, w: 1.8, dash: [6, 5], alpha: k }); p.text('N', 142, 112, { bold: true, color: N, size: 18 }); }
    const y = 84 + k * 14; p.rect(58, 80, 12, 150, ink.grey, undefined, 2); p.line(64, 82, 230, y, { color: '#6e7a80', w: 11 }); p.line(230, y, 330, y + 4 + k * 16, { color: ink.copper, w: 5 }); p.ball(330, y + 4 + k * 16, 7, ink.yellow); p.ball(330, 74, 8, k < 0.5 ? ink.purple : ink.grey); p.line(330, 74, 400, 74, { color: ink.copper, w: 5 }); p.text('NC', 420, 74, { bold: true, color: ink.purple }); p.ball(330, 128, 8, k > 0.9 ? ink.green : ink.grey); p.line(330, 128, 470, 128, { color: ink.copper, w: 5 }); p.text('NO', 372, 146, { bold: true, color: ink.green });
    p.line(64, 82, 64, 30, { color: ink.copper, w: 5 }); p.line(64, 30, 560, 30, { color: ink.copper, w: 5 }); p.text('C', 82, 48, { bold: true }); p.curve([[560, 30], [560, 95]], { color: ink.copper, w: 5 }); p.curve([[560, 160], [560, 205], [470, 205], [470, 128]], { color: ink.copper, w: 5 }); p.rect(538, 95, 44, 34, '#dfe3e1', ink.grey); p.text('220 V', 560, 113, { size: 13, bold: true }); p.line(560, 129, 560, 160, { color: ink.copper, w: 5 }); p.glow(515, 205, 60, '#ffc400', k > 0.9 ? 0.95 : 0); p.ball(515, 205, 18, k > 0.9 ? '#ffd84d' : '#e5e8e6'); p.ring(515, 205, 18, 18, { color: ink.grey });
    const I = v.on ? 1 : 0, w: P2[] = [[108, 214], [30, 214], [30, 262], [240, 262], [240, 130], [176, 130]]; p.curve(w, { color: ink.copper, w: 4 }); if (I) for (let i = 0; i < 9; i++) p.ball(...Pen.on(w, p.acc('s', 0.02) + i / 9), 4.5, N, '+'); p.text('5 V, სუსტი დენი', 330, 262, { bold: true, size: 15, color: ink.orange });
  },
  note: (v) => v.on ? 'გულარი დამაგნიტდა და რკინის ღუზა მიიზიდა. მოძრავი კონტაქტი NC-ს მოშორდა და NO-ს შეეხო, ამიტომ მძლავრი წრედი შეიკრა.' : 'კოჭაში დენი არ გადის, ამიტომ ღუზას ზამბარა ზედა მდგომარეობაში აკავებს. C და NC კონტაქტები შეერთებულია, ხოლო ნათურის წრედი გაწყვეტილია.',
});

/* ---------- ცვლადი დენი, ფილტრი ---------- */
export const Phasor = fig({
  h: 260, label: 'მბრუნავი ისარი და სინუსოიდა', knobs: [{ key: 'f', label: 'სიხშირე', min: 0.2, max: 1, step: 0.1, def: 0.4, show: (v) => `${v.toFixed(1)} Hz` }, { key: 'a', label: 'ამპლიტუდა', min: 2, max: 10, step: 1, def: 8, show: (v) => `${v} V` }],
  draw(p, _t, v) {
    const R = v.a * 9.5, a = p.acc('a', v.f * 2 * Math.PI), y = Math.sin(a) * R, px = 62; p.ring(130, 120, R, R, { color: ink.line, w: 2 }); p.line(20, 120, 240, 120, { color: ink.line }); p.arrow(130, 120, 130 + Math.cos(a) * R, 120 - y, { color: ink.orange, w: 5 }); p.line(130 + Math.cos(a) * R, 120 - y, 290, 120 - y, { color: ink.orange, w: 1.5, dash: [4, 5] }); p.line(290, 120, 630, 120, { color: ink.soft });
    p.curve(Array.from({ length: 171 }, (_, i): P2 => [290 + i * 2, 120 - Math.sin(a - ((i * 2) / px) * v.f * 2 * Math.PI) * R]), { color: ink.green, w: 3 }); p.ball(290, 120 - y, 7, ink.orange); const rms = R / Math.SQRT2; p.line(290, 120 - rms, 630, 120 - rms, { color: ink.purple, w: 1.8, dash: [7, 6] }); p.text(`წყვეტილი: RMS ${(v.a / Math.SQRT2).toFixed(1)} V`, 130, 238, { color: ink.purple, size: 16, bold: true });
    const L = px / v.f; if (L < 330) { p.arrow(300, 232, 300 + L, 232, { color: ink.soft, w: 2 }); p.arrow(300 + L, 232, 300, 232, { color: ink.soft, w: 2 }); p.text(`T = ${(1 / v.f).toFixed(1)} s`, 300 + L / 2, 249, { bold: true }); }
  },
  note: 'თანაბრად მბრუნავი ისრის წვერის სიმაღლე დროის მიხედვით სინუსოიდას შემოწერს. ისრის სიგრძე ამპლიტუდის ტოლია, ხოლო ერთი სრული ბრუნის დრო პერიოდის. ანალოგიურად ბრუნავს გენერატორის ჩარჩოც.',
});
export const AcDc = fig({
  h: 230, label: 'ელექტრონების მოძრაობა მუდმივი და ცვლადი დენის დროს',
  draw(p, t) {
    ([['მუდმივი დენი', 50, () => p.acc('d', 34)], ['ცვლადი დენი', 150, () => Math.sin(t * 3) * 16]] as const).forEach(([name, y, s]) => { const q = s(); p.rect(150, y - 26, 350, 52, ink.metal, ink.copper, 26); for (let i = 0; i < 11; i++) { const x = (((i * 31 - q) % 341) + 341) % 341; p.electron(155 + Math.max(4, Math.min(336, x)), y - 9 + (i % 3) * 9, 6.5); } p.text(name, 72, y, { bold: true, color: ink.text, size: 16 }); const heat = name[0] === 'მ' ? 0.7 : Math.abs(Math.cos(t * 3)) * 0.95; p.glow(565, y, 48, '#ff6a00', heat); p.rect(545, y - 15, 40, 30, '#fff', ink.text, 3); }); p.text('რეზისტორი ორივე შემთხვევაში თბება', 320, 208);
  },
  note: 'ცვლადი დენის დროს ელექტრონი ერთი ადგილის მახლობლად ირხევა და შორს არ გადაადგილდება, თუმცა ენერგია მაინც გადაეცემა. ანალოგიურად, ხელები ხახუნისას თბება, მიუხედავად იმისა, რომ მხოლოდ წინ და უკან მოძრაობს.',
});
export const FilterMix = fig({
  h: 290, label: 'ფილტრი დაბალი და მაღალი სიხშირის ჯამს ცვლის', knobs: [{ key: 'k', label: 'ფილტრი', min: 0, max: 1, def: 0, options: ['დაბალი სიხშირის გამტარი', 'მაღალი სიხშირის გამტარი'] }, { key: 'c', label: 'ზღვრული სიხშირე', min: 0, max: 1, def: 0.5, show: (v) => eng(Number((50 * 100 ** v).toPrecision(2)), 'Hz') }],
  draw(p, t, v) {
    const fc = 50 * 100 ** v.c, out = (f: number): [number, number] => { const x = f / fc, m = 1 / Math.hypot(1, x); return v.k ? [m * x, Math.PI / 2 - Math.atan(x)] : [m, -Math.atan(x)]; }, w = [[100, 34], [2000, 16]] as const, g = w.map(([f]) => out(f));
    const row = (y: number, name: string, f: (q: number) => number, col: string) => { p.line(150, y, 620, y, { color: ink.line }); p.curve(Array.from({ length: 471 }, (_, i): P2 => [150 + i, y - f(i * 0.031 + t * 1.6)]), { color: col, w: 2.6 }); p.text(name, 72, y, { bold: true, color: col }); };
    row(65, 'შესავალი', (q) => 34 * Math.sin(q) + 16 * Math.sin(q * 20), ink.soft); row(170, 'გამოსავალი', (q) => g[0][0] * 34 * Math.sin(q + g[0][1]) + g[1][0] * 16 * Math.sin(q * 20 + g[1][1]), ink.green);
    w.forEach(([f], i) => { const x = 90 + i * 300; p.text(eng(f, 'Hz'), x, 255, { bold: true }); p.rect(x + 42, 246, 120, 16, '#eef2f0', ink.line, 4); p.rect(x + 42, 246, 120 * g[i][0], 16, ink.green, undefined, 4); p.text(`${Math.round(g[i][0] * 100)}%`, x + 190, 255); });
  },
  note: 'ფილტრის შესავალზე ერთდროულად ორი სიგნალია: 100 Hz და 2 kHz. ფილტრი მათ სხვადასხვანაირად ასუსტებს. ისეთი ზღვრული სიხშირე იპოვე, რომლის დროსაც გამოსავალზე თითქმის მხოლოდ ერთი სიგნალი დარჩება.',
});
