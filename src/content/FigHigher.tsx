import { ink } from '../ui/Figure';
import { fig } from './FigDirect';
import { grid, line } from './FigMath';

type P2 = [number, number];
const TAU = 2 * Math.PI, RAD = Math.PI / 180, minus = (s: string | number) => String(s).replace('-', '−'), n1 = (v: number, k = 1) => minus((Math.abs(v) < 0.5 * 10 ** -k ? 0 : v).toFixed(k)), deg = (v: number) => `${minus(v)}°`;
const angle = (x0: number, y0: number, r: number, a: number): P2[] => Array.from({ length: 31 }, (_, i) => [x0 + r * Math.cos((a * i) / 30), y0 - r * Math.sin((a * i) / 30)]);

/* ---------- ვექტორების ნამრავლი ---------- */
export const DotFig = fig({
  h: 330, still: true, label: 'სკალარული ნამრავლი: ერთი ვექტორის გეგმილი მეორეზე',
  knobs: [{ key: 'a', label: 'კუთხე ვექტორებს შორის', min: 0, max: 180, step: 5, def: 50, show: deg }, { key: 'b', label: 'b ვექტორის მოდული', min: 1, max: 5, step: 0.5, def: 4 }],
  draw(p, _t, v) {
    const x0 = 270, y0 = 250, k = 36, A = 5, a = v.a * RAD, bx = v.b * Math.cos(a), x = x0 + bx * k, y = y0 - v.b * Math.sin(a) * k, col = bx >= 0 ? ink.green : ink.plus;
    p.line(40, y0, 500, y0, { color: ink.line, w: 1.5 }); if (Math.abs(bx) > 0.05) p.line(x0, y0 + 9, x, y0 + 9, { color: col, w: 9, alpha: 0.75 }); p.line(x, y, x, y0, { color: ink.soft, dash: [5, 5] });
    p.arrow(x0, y0, x0 + A * k, y0, { color: ink.minus, w: 5 }); p.arrow(x0, y0, x, y, { color: ink.orange, w: 5 }); p.curve(angle(x0, y0, 34, a), { color: ink.purple, w: 2.4 });
    p.text('a\u20d7', x0 + A * k + 16, y0, { color: ink.minus, bold: true, size: 20 }); p.text('b\u20d7', x + (bx >= 0 ? 16 : -16), y - 12, { color: '#a35f17', bold: true, size: 20 }); p.text(`გეგმილი: ${n1(bx)}`, Math.max(100, (x0 + x) / 2), y0 + 34, { color: col, bold: true, size: 16 });
    p.rect(480, 20, 146, 128, '#fff', ink.line, 8); p.text('a = 5', 553, 44, { size: 16 }); p.text(`cos ${v.a}° = ${n1(Math.cos(a), 2)}`, 553, 72, { size: 16 }); p.text('a\u20d7 · b\u20d7 =', 553, 102, { size: 17 }); p.text(n1(A * bx), 553, 128, { bold: true, size: 22, color: col });
  },
  note: (v) => v.a === 90 ? 'ვექტორები მართობულია: გეგმილის სიგრძე ნულია, ამიტომ სკალარული ნამრავლიც ნულია.' : v.a > 90 ? 'კუთხე 90°-ზე მეტია, ამიტომ გეგმილი საპირისპირო მხარესაა და ნამრავლი უარყოფითია.' : 'მწვანე ზოლი b⃗ ვექტორის გეგმილია a⃗ ვექტორის მიმართულებაზე. სკალარული ნამრავლი ამ გეგმილისა და a⃗ ვექტორის მოდულის ნამრავლია.',
});
export const CrossFig = fig({
  h: 340, still: true, label: 'ვექტორული ნამრავლი: პარალელოგრამის ფართობი და მართობული მიმართულება',
  knobs: [{ key: 'a', label: 'კუთხე a-დან b-მდე', min: -180, max: 180, step: 10, def: 60, show: deg }, { key: 'b', label: 'b ვექტორის მოდული', min: 1, max: 4, step: 0.5, def: 3 }],
  draw(p, _t, v) {
    const x0 = 210, y0 = 172, k = 38, A = 4, a = v.a * RAD, dx = v.b * Math.cos(a) * k, dy = -v.b * Math.sin(a) * k, s = A * v.b * Math.sin(a), up = s > 0.01, down = s < -0.01, col = up ? ink.green : down ? ink.plus : ink.soft;
    p.shape([[x0, y0], [x0 + A * k, y0], [x0 + A * k + dx, y0 + dy], [x0 + dx, y0 + dy]], col, 0.2); p.line(x0 + dx, y0 + dy, x0 + A * k + dx, y0 + dy, { color: ink.soft, dash: [5, 5] }); p.line(x0 + A * k, y0, x0 + A * k + dx, y0 + dy, { color: ink.soft, dash: [5, 5] });
    p.arrow(x0, y0, x0 + A * k, y0, { color: ink.minus, w: 5 }); p.arrow(x0, y0, x0 + dx, y0 + dy, { color: ink.orange, w: 5 }); const arc = angle(x0, y0, 32, a); p.curve(arc, { color: ink.purple, w: 2.4 }); if (Math.abs(a) > 0.3) { const [e, f] = [arc[30], arc[27]]; p.head(e[0], e[1], Math.atan2(e[1] - f[1], e[0] - f[0]), { color: ink.purple }, 9); }
    p.text('a\u20d7', x0 + A * k + (Math.abs(v.a) < 20 && v.b > 3.5 ? 30 : 16), y0 + (v.a >= 0 ? 16 : -16), { color: ink.minus, bold: true, size: 20 }); p.text('b\u20d7', x0 + dx * 1.12 - (Math.abs(dx) < 20 ? 18 : 0), y0 + dy * 1.12 + (Math.abs(dy) < 20 ? -18 : 0), { color: '#a35f17', bold: true, size: 20 });
    p.rect(480, 20, 146, 300, '#fff', ink.line, 8); p.text('ფართობი', 553, 46, { size: 15 }); p.text(n1(Math.abs(s)), 553, 74, { bold: true, size: 24, color: ink.text }); p.text('a\u20d7 × b\u20d7', 553, 124, { size: 19, bold: true, color: col });
    if (up || down) { p.ring(553, 190, 32, 32, { color: col, w: 4 }); if (up) p.ball(553, 190, 7, col); else { p.line(536, 173, 570, 207, { color: col, w: 4 }); p.line(570, 173, 536, 207, { color: col, w: 4 }); } p.text(up ? 'ეკრანიდან' : 'ეკრანის', 553, 250, { size: 15 }); p.text(up ? 'ჩვენკენ' : 'სიღრმეში', 553, 270, { size: 15 }); } else p.text('ნულოვანი', 553, 190, { size: 16 });
  },
  note: 'შეფერადებული პარალელოგრამის ფართობი ვექტორული ნამრავლის მოდულია. თუ წრეში წერტილია, ნამრავლი ჩვენკენ არის მიმართული, ხოლო თუ ჯვარია, ჩვენგან. თუ კუთხის ნიშანს შეცვლი, მიმართულება შებრუნდება.',
});

/* ---------- წარმოებული ---------- */
export const SecantFig = fig({
  h: 350, still: true, label: 'მკვეთი წრფე მხებს უახლოვდება', knobs: [{ key: 'x', label: 'x', min: 0, max: 2, step: 0.5, def: 1 }, { key: 'd', label: 'Δx', min: 0.05, max: 2, step: 0.05, def: 1.5, show: (v) => v.toFixed(2) }],
  draw(p, _t, v) {
    const { X, Y } = grid(p, [60, 40, 400, 310], [0, 0, 4, 12], [1, 2]), f = (x: number) => x * x, x = v.x, z = x + v.d, k = (f(z) - f(x)) / v.d; line(p, f, X, Y, 0, 3.46, 0, 12, ink.green);
    line(p, (q) => f(x) + 2 * x * (q - x), X, Y, 0, 4, 0, 12, '#c9b3d6', 2.4); line(p, (q) => f(x) + k * (q - x), X, Y, 0, 4, 0, 12, ink.orange, 2.6);
    const top = Math.min(12, f(z)); p.line(X(x), Y(f(x)), X(z), Y(f(x)), { color: ink.minus, w: 2.4, dash: [5, 4] }); p.line(X(z), Y(f(x)), X(z), Y(top), { color: ink.plus, w: 2.4, dash: [5, 4] }); p.ball(X(x), Y(f(x)), 6.5, ink.purple); if (f(z) <= 12) p.ball(X(z), Y(f(z)), 6.5, ink.orange);
    if (v.d > 0.4) p.text('Δx', (X(x) + X(z)) / 2, Y(f(x)) + (f(x) < 0.5 ? -12 : 15), { color: ink.minus, bold: true, size: 15 }); if (top - f(x) > 1.4) p.text('Δy', X(z) + (z > 3.6 ? -19 : 19), Y((f(x) + top) / 2), { color: ink.plus, bold: true, size: 15 });
    p.rect(430, 40, 196, 214, '#fff', ink.line, 8); p.text('y = x²', 528, 66, { bold: true, color: ink.green, size: 19 }); p.text(`Δy = ${n1(f(z) - f(x), 3)}`, 528, 102, { color: ink.plus, size: 16 }); p.text(`Δx = ${v.d.toFixed(2)}`, 528, 130, { color: ink.minus, size: 16 }); p.text(`Δy/Δx = ${n1(k, 2)}`, 528, 170, { bold: true, color: '#a35f17', size: 19 }); p.text(`მხების დახრა: ${n1(2 * x)}`, 528, 214, { color: ink.purple, bold: true, size: 16 });
  },
  note: 'ნარინჯისფერი წრფე მრუდის ორ წერტილზე გადის, ხოლო იისფერი მხებია. Δx შეამცირე და დააკვირდი: ნარინჯისფერი წრფე მხებს უახლოვდება, ხოლო ფარდობა Δy/Δx მხების დახრას.',
});
const family = [{ f: (x: number) => x * x * 0.5, d: (x: number) => x, name: 'y = x²/2', der: 'y′ = x' }, { f: (x: number) => 2 * Math.sin(x), d: (x: number) => 2 * Math.cos(x), name: 'y = 2 sin x', der: 'y′ = 2 cos x' }, { f: (x: number) => Math.exp(x) * 0.5 - 1, d: (x: number) => Math.exp(x) * 0.5, name: 'y = eˣ/2 − 1', der: 'y′ = eˣ/2' }];
export const DerivPair = fig({
  h: 430, label: 'ფუნქცია და მისი წარმოებული ერთმანეთის ქვეშ', knobs: [{ key: 'n', label: 'ფუნქცია', min: 0, max: 2, def: 1, options: ['x²/2', '2 sin x', 'eˣ/2 − 1'] }],
  draw(p, t, v) {
    const q = family[v.n], s = 1.95 * Math.sin(t * 0.5) * (v.n === 1 ? 1.55 : 1), A = grid(p, [60, 34, 450, 196], [-3.2, -2.4, 3.2, 2.4], [1, 1]), B = grid(p, [60, 250, 450, 412], [-3.2, -2.4, 3.2, 2.4], [1, 1], ['x', 'y′']); line(p, q.f, A.X, A.Y, -3.2, 3.2, -2.4, 2.4, ink.green); line(p, q.d, B.X, B.Y, -3.2, 3.2, -2.4, 2.4, ink.purple);
    const y = q.f(s), d = q.d(s), L = 62 / Math.hypot(61, d * 34); p.line(A.X(s) - 61 * L, A.Y(y) + d * 34 * L, A.X(s) + 61 * L, A.Y(y) - d * 34 * L, { color: ink.orange, w: 4 }); p.line(A.X(s), A.Y(y), B.X(s), B.Y(d), { color: ink.soft, dash: [4, 5], w: 1.4 }); p.ball(A.X(s), A.Y(y), 6.5, ink.orange); p.ball(B.X(s), B.Y(d), 6.5, ink.orange);
    p.text(q.name, 548, 70, { bold: true, color: ink.green, size: 18 }); p.text('მხების დახრა', 548, 126, { size: 15 }); p.text(n1(d, 2), 548, 154, { bold: true, color: '#a35f17', size: 23 }); p.text(q.der, 548, 290, { bold: true, color: ink.purple, size: 18 }); p.text(Math.abs(d) < 0.12 ? 'ზრდა შეჩერდა' : d > 0 ? 'ფუნქცია იზრდება' : 'ფუნქცია მცირდება', 560, 340, { size: 14 });
  },
  note: 'რამდენიცაა ზედა გრაფიკის მხების დახრა, იმდენია ქვედა გრაფიკის სიმაღლე. სადაც ზემოთ პიკია, მხები ჰორიზონტალურია, ხოლო ქვემოთ წარმოებული ნულია.',
});
export const SquareGrowth = fig({
  h: 330, still: true, label: 'კვადრატის ფართობის ნამატი ორი ზოლისა და მცირე კუთხისგან შედგება', knobs: [{ key: 'd', label: 'Δx', min: 0.05, max: 1.5, step: 0.05, def: 1, show: (v) => v.toFixed(2) }],
  draw(p, _t, v) {
    const k = 50, x = 3.6, w = x * k, d = v.d * k, l = 60, b = 306; p.rect(l, b - w, w, w, '#e0ece7', ink.green, 0, 2.5); p.rect(l + w, b - w, d, w, '#fbe7cd', ink.orange, 0, 2); p.rect(l, b - w - d, w, d, '#fbe7cd', ink.orange, 0, 2); p.rect(l + w, b - w - d, d, d, '#f3d2d2', ink.plus, 0, 2);
    p.text('x²', l + w / 2, b - w / 2, { bold: true, color: ink.green, size: 24 }); p.text('x', l - 16, b - w / 2, { size: 18 }); if (v.d >= 0.5) { p.text('x·Δx', l + w / 2, b - w - d / 2, { color: '#a35f17', bold: true, size: 15 }); p.text('(Δx)²', l + w + d / 2 + (v.d < 0.9 ? 50 : 0), b - w - d / 2, { color: ink.plus, bold: true, size: 14 }); }
    const two = 2 * x * v.d, c = v.d * v.d; p.rect(370, 60, 256, 204, '#fff', ink.line, 8); p.text(`ორი ზოლი: ${two.toFixed(2)}`, 498, 90, { color: '#a35f17', bold: true, size: 16 }); p.text(`კუთხე: ${c.toFixed(4)}`, 498, 124, { color: ink.plus, bold: true, size: 16 }); p.text('კუთხის წილი ნამატში', 498, 172, { size: 15 }); p.text(`${((100 * c) / (two + c)).toFixed(1)}%`, 498, 202, { bold: true, size: 23, color: ink.text }); p.text('Δx-ის შემცირებისას წილი ქრება', 498, 240, { size: 13.5 });
  },
  note: 'კვადრატის გვერდია x. თუ მას ოდნავ გავზრდით, ფართობს ორი x·Δx ზოლი და კუთხეში ერთი პაწაწინა კვადრატი დაემატება. როდესაც Δx მცირეა, პაწაწინა კვადრატი თითქმის აღარ ჩანს, ამიტომ ფართობი დაახლოებით 2x·Δx-ით იზრდება.',
});

/* ---------- კომპლექსური რიცხვები ---------- */
export const ComplexPlane = fig({
  h: 350, label: 'კომპლექსური რიცხვი სიბრტყეზე და i-ზე გამრავლება', knobs: [{ key: 'a', label: 'ნამდვილი ნაწილი a', min: -4, max: 4, step: 1, def: 3, show: minus }, { key: 'b', label: 'წარმოსახვითი ნაწილი b', min: -4, max: 4, step: 1, def: 1, show: minus }, { key: 'n', label: 'გავამრავლოთ', min: 0, max: 3, def: 0, options: ['1-ზე', 'i-ზე', 'i²-ზე', 'i³-ზე'] }],
  draw(p, _t, v) {
    const cx = 200, cy = 175, k = 34; for (let i = -4; i <= 4; i++) { p.line(cx + i * k, cy - 4.4 * k, cx + i * k, cy + 4.4 * k, { color: ink.line, w: 1 }); p.line(cx - 4.4 * k, cy + i * k, cx + 4.4 * k, cy + i * k, { color: ink.line, w: 1 }); if (i) { p.text(minus(i), cx + i * k, cy + 13, { size: 12 }); p.text(`${i === 1 ? '' : i === -1 ? '−' : minus(i)}i`, cx - 14, cy + -i * k, { size: 12 }); } }
    p.arrow(cx - 4.5 * k, cy, cx + 4.8 * k, cy, { color: ink.soft, w: 1.8 }); p.arrow(cx, cy + 4.5 * k, cx, cy - 4.8 * k, { color: ink.soft, w: 1.8 });
    const r = Math.hypot(v.a, v.b), base = Math.atan2(v.b, v.a), turn = p.ease('t', v.n, 4) * (Math.PI / 2), end = base + turn, P = (q: number): P2 => [cx + r * Math.cos(q) * k, cy - r * Math.sin(q) * k]; let [a, b] = [v.a, v.b]; for (let i = 0; i < v.n; i++) [a, b] = [-b, a];
    if (r > 0) { if (v.n) { p.arrow(cx, cy, ...P(base), { color: '#e2b98a', w: 3.5 }); p.curve(Array.from({ length: 41 }, (_, i) => P(base + (turn * i) / 40)), { color: ink.purple, dash: [4, 5], w: 2 }); } p.arrow(cx, cy, ...P(end), { color: ink.green, w: 5 }); p.ball(...P(end), 5, ink.green); }
    const show = (x: number, y: number) => (y === 0 ? minus(x || 0) : `${x ? `${minus(x)} ${y < 0 ? '−' : '+'} ` : y < 0 ? '−' : ''}${Math.abs(y) === 1 ? '' : Math.abs(y)}i`), phi = Math.atan2(b, a) / RAD;
    p.rect(400, 50, 226, 226, '#fff', ink.line, 8); p.text(v.n ? 'შედეგი' : 'z', 513, 76, { size: 15 }); p.text(show(a, b), 513, 106, { bold: true, color: ink.green, size: 24 }); p.text(`მოდული: ${r.toFixed(2)}`, 513, 156, { size: 16 }); p.text(r > 0 ? `არგუმენტი: ${minus(Math.round(phi))}°` : 'არგუმენტი არ აქვს', 513, 188, { size: 16 }); p.text(v.n ? `მობრუნდა ${v.n * 90}°-ით` : '', 513, 236, { bold: true, color: ink.purple, size: 17 });
  },
  note: 'კომპლექსურ რიცხვს სიბრტყეზე ისრით ვხაზავთ. როცა მას i-ზე ვამრავლებთ, ისარი 90°-ით ბრუნდება, ხოლო სიგრძე არ იცვლება. ორი ასეთი შემობრუნება 180°-ია, ანუ −1-ზე გამრავლება.',
});
export const PhasorSum = fig({
  h: 330, label: 'ორი ფაზორის ჯამი და შესაბამისი სინუსოიდები', knobs: [{ key: 'm', label: 'ისრები', min: 0, max: 1, def: 0, options: ['ფაზორები', 'მბრუნავი'] }, { key: 'b', label: 'მეორის ამპლიტუდა', min: 0.5, max: 3, step: 0.5, def: 2 }, { key: 'f', label: 'ფაზათა სხვაობა', min: -180, max: 180, step: 15, def: 90, show: deg }],
  draw(p, t, v) {
    const A = 3, k = 25, cx = 150, cy = 158, spin = v.m > 0, w = spin ? p.acc('w', 0.9) : (p.store.w = 0), f = v.f * RAD, sx = A + v.b * Math.cos(f), sy = v.b * Math.sin(f), S = Math.hypot(sx, sy), g = Math.atan2(sy, sx); void t;
    const at = (r: number, q: number, o: P2 = [cx, cy]): P2 => [o[0] + r * k * Math.cos(q), o[1] - r * k * Math.sin(q)], a = at(A, w), b = at(v.b, w + f, a); p.ring(cx, cy, A * k, A * k, { color: ink.line, dash: [4, 5], w: 1.4 });
    if (spin) { const a0 = at(A, 0), b0 = at(v.b, f, a0); p.arrow(cx, cy, ...a0, { color: ink.minus, w: 3, alpha: 0.22 }); p.arrow(...a0, ...b0, { color: ink.orange, w: 3, alpha: 0.22 }); if (S > 0.05) p.arrow(cx, cy, ...b0, { color: ink.green, w: 4, alpha: 0.22 }); }
    p.arrow(cx, cy, ...a, { color: ink.minus, w: 4 }); p.arrow(...a, ...b, { color: ink.orange, w: 4 }); if (S > 0.05) p.arrow(cx, cy, ...b, { color: ink.green, w: 5 });
    const x0 = 325, X = (s: number) => x0 + s * 44, now = w % TAU, Y = (r: number, q: number, s: number) => cy - r * k * Math.sin(q + s), all = [[A, 0, ink.minus, 2.2], [v.b, f, ink.orange, 2.2], [S, g, ink.green, 4]] as const;
    p.arrow(x0, cy, 630, cy, { color: ink.soft, w: 1.4 }); p.line(x0, 18, x0, 298, { color: ink.soft, w: 1.4 }); p.text('t', 626, cy + 18, { size: 15 });
    for (const [r, q, c, h] of all) p.curve(Array.from({ length: 121 }, (_, i) => { const s = (i / 120) * TAU * 1.03; return [X(s), Y(r, q, s)] as P2; }), { color: c, w: h });
    if (now > 0.02) p.line(X(now), 24, X(now), 292, { color: ink.soft, w: 1.4, dash: [5, 5] }); for (const [r, q, c] of all) p.ball(X(now), Y(r, q, now), 5.5, c);
    p.text(`ჯამის ამპლიტუდა: ${n1(S, 2)}`, 150, 316, { bold: true, color: ink.green, size: 16 }); p.text(S > 0.05 ? `ფაზა: ${n1(g / RAD, 0)}°` : 'რხევები ერთმანეთს აბათილებს', 475, 316, { size: 15 });
  },
  note: (v) => (v.m ? 'სამივე ისარი ერთი და იმავე სიხშირით ბრუნავს, ამიტომ მათი სიგრძეები და მათ შორის კუთხეები არ იცვლება. მკრთალი ისრები ფაზორებია, ანუ მბრუნავი ისრების მდებარეობა t = 0 მომენტში. რა სიმაღლეზეც არის მწვანე ისრის ბოლო, იმავე სიმაღლეზეა ამ მომენტში მწვანე სინუსოიდა.' : 'ფაზორი უძრავია: მისი სიგრძე რხევის ამპლიტუდაა, ხოლო კუთხე საწყისი ფაზა. ლურჯისა და ნარინჯისფერის ჯამი მწვანე ფაზორია. მისი რხევა მწვანე სინუსოიდაა.'),
});
export const ImpedanceFig = fig({
  h: 340, still: true, label: 'მიმდევრობითი RLC წრედის კომპლექსური წინაღობა', knobs: [{ key: 'w', label: 'ω, rad/s', min: 400, max: 2500, step: 50, def: 1600, show: (v) => String(v) }, { key: 'R', label: 'R', min: 20, max: 200, step: 10, def: 100, show: (v) => `${v} Ω` }],
  draw(p, _t, v) {
    const L = v.w * 0.1, C = 1e5 / v.w, X = L - C, k = 0.6, x0 = 70, y0 = 172, x = x0 + v.R * k, Z = Math.hypot(v.R, X), f = Math.atan2(X, v.R) / RAD, top = y0 - L * k;
    p.arrow(40, y0, 400, y0, { color: ink.soft, w: 1.6 }); p.arrow(x0, 330, x0, 10, { color: ink.soft, w: 1.6 }); p.text('Re', 392, y0 + 18, { size: 14 }); p.text('Im', x0 - 24, 18, { size: 14 });
    p.arrow(x0, y0, x, y0, { color: ink.orange, w: 5 }); p.arrow(x - 7, y0, x - 7, Math.max(12, top), { color: ink.minus, w: 4 }); p.arrow(x + 7, Math.max(12, top), x + 7, Math.max(12, top) + C * k, { color: ink.purple, w: 4 }); p.arrow(x0, y0, x, y0 - X * k, { color: ink.green, w: 5 });
    p.text('R', (x0 + x) / 2, y0 + (X >= 0 ? 18 : -16), { color: '#a35f17', bold: true }); const wide = C < L / 2; p.text('ωL', x + (wide ? 32 : -30), wide ? y0 - (X * k) / 2 : top + (Math.min(C, L) * k) / 2, { color: ink.minus, bold: true, size: 16 }); p.text('1/ωC', x + 40, Math.max(12, top) + (C * k) / 2, { color: ink.purple, bold: true, size: 16 });
    p.rect(420, 40, 206, 236, '#fff', ink.line, 8); p.text(`Z = ${v.R} ${X < 0 ? '−' : '+'} ${Math.abs(X).toFixed(0)}i Ω`, 523, 70, { bold: true, color: ink.green, size: 17 }); p.text(`|Z| = ${Z.toFixed(0)} Ω`, 523, 112, { size: 17 }); p.text(`φ = ${n1(f, 0)}°`, 523, 144, { size: 17 }); p.text(`I = 10 V/|Z| = ${((10 / Z) * 1000).toFixed(0)} mA`, 523, 186, { size: 15.5 }); p.text(Math.abs(X) < 1 ? 'რეზონანსი' : X > 0 ? 'დენი ძაბვას ჩამორჩება' : 'დენი ძაბვას უსწრებს', 523, 234, { bold: true, color: ink.text, size: 14.5 });
  },
  note: 'L = 0,1 H და C = 10 μF. კოჭის ისარი ზემოთ არის მიმართული, ხოლო კონდენსატორისა ქვემოთ. როცა ω = 1000 rad/s, ისინი ერთმანეთს აბათილებს და მხოლოდ R რჩება.',
});
