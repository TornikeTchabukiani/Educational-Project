import { eng } from '../model/library';
import { ink, rnd, type Pen } from '../ui/Figure';
import { fig } from './FigDirect';

type P2 = [number, number];
const N = '#c62f2f', S = '#2463b5', SKIN = '#e8bf9b', TAU = Math.PI * 2;
/** სადენის განივი კვეთი: წერტილი ჩვენკენ მიმართული დენია, ჯვარი ჩვენგან. */
const mark = (p: Pen, x: number, y: number, out: boolean) => { p.ball(x, y, 12, ink.copper); if (out) p.ball(x, y, 3.8, ink.text); else { p.line(x - 5, y - 5, x + 5, y + 5, { w: 2.6 }); p.line(x + 5, y - 5, x - 5, y + 5, { w: 2.6 }); } };
/** მუხტის ნიშნები მოცემულ წერტილებში: დადებითი რიცხვი პლუსებია, უარყოფითი ელექტრონები. */
const signs = (p: Pen, at: P2[], n: number) => { for (let i = 0; i < Math.min(at.length, Math.abs(Math.round(n))); i++) if (n > 0) p.ball(at[i][0], at[i][1], 7, ink.plus, '+'); else p.electron(at[i][0], at[i][1], 7); };

/* ---------- ელექტროსკოპი ---------- */
/** საფეხური: [ჯოხის ბოლო, ბურთულის მუხტი, ფურცლების მუხტი, თითი]. */
const WAYS: [tip: number, knob: number, leaves: number, finger: boolean][][] = [
  [[190, 0, 0, false], [350, 3, -3, false], [379, -2, -4, false], [190, -2, -4, false]],
  [[190, 0, 0, false], [350, 3, -3, false], [350, 3, 0, true], [350, 3, 0, false], [190, 1, 2, false]],
];
export const ChargeWays = fig({
  h: 330, label: 'ელექტროსკოპის დამუხტვა შეხებით და გავლენით', knobs: [{ key: 'm', label: 'დამუხტვის ხერხი', min: 0, max: 1, def: 1, options: ['შეხებით', 'გავლენით'] }, { key: 's', label: 'ნაბიჯი', min: 0, max: 4, step: 1, def: 1 }],
  link: (v) => ({ ...v, s: Math.min(v.s, WAYS[v.m].length - 1) }),
  draw(p, t, v) {
    const [goal, knob, leaves, finger] = WAYS[v.m][Math.min(v.s, WAYS[v.m].length - 1)], tip = p.ease('tip', goal, 5), a = p.ease('leaf', Math.abs(leaves) * 0.145, 5), hand = p.ease('hand', finger ? 0 : 130, 6), X = 400;
    // ქილა, იზოლატორი, ღერო და ფურცლები
    p.ring(X, 216, 74, 70, { color: '#b9cdd6', w: 4 }); p.rect(X - 30, 284, 60, 12, '#7d8a86', undefined, 4); p.rect(X - 15, 138, 30, 20, '#e4b04a', '#a97c22', 4); p.line(X, 90, X, 190, { color: ink.grey, w: 7 });
    for (const k of [-1, 1]) p.line(X, 190, X + k * Math.sin(a) * 62, 190 + Math.cos(a) * 62, { color: '#d9a83a', w: 5 }); p.ball(X, 80, 22, '#c4ccd0');
    signs(p, [[X, 80], [X - 13, 72], [X + 13, 72]], knob); signs(p, [-1, 1, -1, 1].map((k, i): P2 => [X + k * (Math.sin(a) * (i < 2 ? 58 : 36) + 11), 190 + Math.cos(a) * (i < 2 ? 58 : 36)]), leaves);
    // ებონიტის ჯოხი
    p.rect(tip - 210, 68, 210, 24, '#2b2f36', '#14171b', 11); for (let i = 0; i < 7; i++) p.electron(tip - 16 - i * 27, 80, 7);
    if (v.m === 0 && v.s === 2) for (let i = 0; i < 3; i++) { const k = (t * 0.6 + i / 3) % 1; p.electron(tip - 8 + k * 30, 80 + (k > 0.8 ? (k - 0.8) * 120 : 0), 5); }
    if (hand < 120) { const x = X + 24 + hand; p.rect(x, 66, 120, 26, SKIN, '#b98a62', 13); p.rect(x + 78, 54, 76, 56, SKIN, '#b98a62', 16); p.rect(x + 77, 68, 14, 22, SKIN, undefined, 4); if (finger) for (let i = 0; i < 3; i++) p.electron(x + 8 + ((t * 45 + i * 34) % 102), 79, 5); }
    p.text('უარყოფითად დამუხტული ჯოხი', 10, 118, { size: 15, align: 'left' }); p.text('ელექტროსკოპი', X, 314, { size: 15 });
    const total = knob + leaves; p.text(`ელექტროსკოპის მუხტი: ${total ? `${total > 0 ? '+' : '−'}${Math.abs(total)}e` : '0'}`, 320, 26, { bold: true, size: 16, color: total > 0 ? ink.plus : total < 0 ? ink.minus : ink.green });
  },
  note: (v) => (v.m === 0
    ? ['ელექტროსკოპი ნეიტრალურია, ამიტომ ფურცლები ერთმანეთს ეხება.', 'ჯოხი ახლოსაა, მაგრამ არ ეხება. ელექტრონები ბურთულიდან ფურცლებში გადავიდა. საერთო მუხტი ისევ ნულია.', 'ჯოხი ბურთულას ეხება და ელექტრონების ნაწილი ელექტროსკოპზე გადადის.', 'ჯოხი მოშორდა, მიღებული ელექტრონები კი დარჩა. ელექტროსკოპს ჯოხის ნიშნის მუხტი აქვს.']
    : ['ელექტროსკოპი ნეიტრალურია, ამიტომ ფურცლები ერთმანეთს ეხება.', 'ჯოხი ახლოსაა, მაგრამ არ ეხება. ელექტრონები ბურთულიდან ფურცლებში გადავიდა. საერთო მუხტი ისევ ნულია.', 'თითი ბურთულას ეხება. ჯოხისგან განზიდული ელექტრონები სხეულის გავლით მიწაში გადის, ამიტომ ფურცლები იკეცება.', 'თითი ჯოხზე ადრე მოვაშორეთ. ელექტრონებს უკან დასაბრუნებელი გზა აღარ აქვს.', 'ჯოხი მოშორდა და დადებითი მუხტი მთელ ელექტროსკოპზე გადანაწილდა. მისი ნიშანი ჯოხისას საპირისპიროა.'])[Math.min(v.s, WAYS[v.m].length - 1)],
});

/* ---------- მილიკენი ---------- */
/** წვეთის წონა 3.03·10⁻¹⁴ N; ველი kV/m-ში. */
const WEIGHT = 3.03e-14, E0 = 1.602e-19;
export const MillikanDrop = fig({
  h: 320, label: 'ზეთის დამუხტული წვეთი ორ ფირფიტას შორის', knobs: [{ key: 'E', label: 'ველის დაძაბულობა', min: 0, max: 200, step: 1, def: 0, show: (v) => `${v} kV/m` }, { key: 'n', label: 'წვეთზე ჭარბი ელექტრონები', min: 1, max: 4, step: 1, def: 2 }],
  draw(p, _t, v) {
    const up = (v.n * E0 * v.E * 1e3) / WEIGHT, net = Math.abs(1 - up) < 0.012 ? 0 : 1 - up, s = p.store; s.y = (s.y ?? 120) + net * 46 * p.dt; if (s.y > 200) s.y = 78; if (s.y < 78) s.y = v.E ? 200 : 78;
    p.rect(60, 42, 340, 18, v.E ? '#e6b3b3' : '#cfd6d3', ink.grey, 3); p.rect(60, 262, 340, 18, v.E ? '#b3c8e6' : '#cfd6d3', ink.grey, 3); if (v.E) for (let i = 0; i < 9; i++) { p.ball(84 + i * 36, 51, 6.5, ink.plus, '+'); p.electron(84 + i * 36, 271, 6.5); }
    if (v.E) for (let i = 0; i < 6; i++) p.arrow(92 + i * 55, 70, 92 + i * 55, 252, { color: '#c9b9d6', w: 1.4 + v.E / 160 });
    for (let i = 0; i < 9; i++) { const y = 76 + ((rnd(i) * 170 + p.acc(`d${i}`, 10 + rnd(i + 30) * 14)) % 172); p.ball(80 + rnd(i + 9) * 300, y, 2.6, '#c9a24a', '', 0.7); }
    p.ball(230, s.y, 17, '#e0b23c'); for (let i = 0; i < v.n; i++) { const a = (i / v.n) * TAU + 0.4; p.electron(230 + Math.cos(a) * (v.n > 1 ? 8 : 0), s.y + Math.sin(a) * (v.n > 1 ? 8 : 0), 5); }
    p.arrow(230, s.y + 18, 230, s.y + 58, { color: ink.text, w: 4 }); p.text('mg', 256, s.y + 44, { bold: true, color: ink.text }); if (up > 0.08) { const h = Math.min(up, 1.9) * 40; p.arrow(230, s.y - 18, 230, s.y - 18 - h, { color: ink.orange, w: 4 }); p.text('qE', 256, s.y - 14 - h * 0.6, { bold: true, color: ink.orange }); }
    p.text(net === 0 ? 'წვეთი გაჩერდა' : net > 0 ? 'წვეთი ეშვება' : 'წვეთი ადის', 526, 92, { bold: true, size: 19, color: net === 0 ? ink.green : ink.text }); p.text(`qE = ${up.toFixed(2)} mg`, 526, 128, { color: ink.orange, bold: true });
    if (net === 0) { p.text('q = mg/E', 526, 176, { bold: true, color: ink.text }); p.text(`q ≈ ${(WEIGHT / (v.E * 1e3) / 1e-19).toFixed(1)} · 10⁻¹⁹ C`, 526, 206, { bold: true, color: ink.minus }); } else p.text('ველი ისე შეარჩიე,', 526, 176, { size: 15 }), p.text('რომ წვეთი გაჩერდეს', 526, 198, { size: 15 });
    p.text('უარყოფითი ფირფიტა', 230, 302, { size: 15 }); p.text('დადებითი ფირფიტა', 230, 22, { size: 15 });
  },
  note: 'წვეთი უარყოფითად არის დამუხტული, ამიტომ ელექტრული ძალა მას ზემოთ ეწევა, სიმძიმის ძალა კი ქვემოთ. ელექტრონების რაოდენობა შეცვალე და გამაწონასწორებელი ველი თავიდან იპოვე. მიღებული მუხტები ერთი და იმავე რიცხვის ჯერადი აღმოჩნდება.',
});

/* ---------- ორი დენიანი სადენი ---------- */
export const TwoWires = fig({
  h: 320, label: 'ორი პარალელური დენიანი სადენის ურთიერთქმედება', knobs: [{ key: 'i', label: 'მეორე სადენის დენი', min: -20, max: 20, step: 5, def: 20, show: (v) => (v ? `${Math.abs(v)} A, ${v > 0 ? 'ჩვენკენ' : 'ჩვენგან'}` : '0 A') }, { key: 'd', label: 'მანძილი', min: 2, max: 10, step: 1, def: 5, show: (v) => `${v} cm` }],
  draw(p, _t, v) {
    const f = (2e-7 * 20 * v.i) / (v.d / 100), half = p.ease('d', v.d * 17, 6), a = 320 - half, b = 320 + half, y = 150, pull = Math.sign(v.i), L = f ? 22 + Math.min(80, Math.abs(f) * 2.2e4) : 0;
    for (const r of [34, 66, 110, 170, 250]) p.ring(a, y, r, r, { color: '#c9b9d6', w: 1.7, dash: [6, 6], alpha: r > half * 2 + 60 ? 0.35 : 1 }); { const r = half * 2; p.ring(a, y, r, r, { color: ink.purple, w: 2, alpha: 0.75 }, -0.42, 0.42); p.arrow(b, y + 26, b, y - 74, { color: ink.purple, w: 4 }); p.text('B₁', b + 20, y - 62, { bold: true, color: ink.purple }); }
    // ძალის ისრები სადენებს ერთმანეთისკენ ან ერთმანეთისგან მიმართავს
    if (f) for (const [x, k] of [[a, pull], [b, -pull]] as const) { const from = x + k * 15, to = from + k * Math.min(L, pull > 0 ? Math.max(20, half - 20) : 120); p.arrow(from, y, to, y, { color: ink.orange, w: 6 }); }
    mark(p, a, y, true); if (v.i) mark(p, b, y, v.i > 0); else p.ball(b, y, 12, ink.copper); p.text('20 A', a, y + 32, { bold: true, color: ink.text, size: 15 }); p.text(`${Math.abs(v.i)} A`, b, y + 46, { bold: true, color: ink.text, size: 15 });
    p.rect(100, 250, 440, 66, '#ffffff', undefined, 8);
    p.text(!f ? 'მეორე სადენში დენი არ არის და ძალაც არ არის' : f > 0 ? 'ერთი მიმართულების დენები ერთმანეთს მიიზიდავს' : 'საპირისპირო დენები ერთმანეთს განიზიდავს', 320, 268, { bold: true, color: ink.text }); if (f) p.text(`ძალა სადენის ყოველ მეტრზე: ${eng(Math.abs(f), 'N')}`, 320, 298, { color: ink.orange, bold: true });
  },
  note: 'სადენებს ბოლოდან ვუყურებთ. იისფერი ისარი პირველი სადენის ველს აღნიშნავს იმ ადგილას, სადაც მეორე სადენი დგას. ამ ველში მოთავსებულ დენზე ამპერის ძალა მოქმედებს. მეორე სადენის ველიც პირველზე ზუსტად ასეთივე, საპირისპიროდ მიმართული ძალით მოქმედებს.',
});

/* ---------- გალვანომეტრი ---------- */
export const Galvano = fig({
  h: 330, label: 'გალვანომეტრის აგებულება: კოჭა მაგნიტის პოლუსებს შორის', knobs: [{ key: 'i', label: 'დენი', min: -100, max: 100, step: 10, def: 60, show: (v) => `${v} µA` }],
  draw(p, _t, v) {
    const cx = 320, cy = 232, s = p.store; s.a ??= 0; s.w ??= 0; s.w += (((v.i / 100) * 0.78 - s.a) * 70 - s.w * 9) * p.dt; s.a += s.w * p.dt; const a = s.a, R = 196;
    for (let k = -5; k <= 5; k++) { const q = -Math.PI / 2 + (k / 5) * 0.78, l = k % 5 ? 10 : 16; p.line(cx + Math.cos(q) * R, cy + Math.sin(q) * R, cx + Math.cos(q) * (R - l), cy + Math.sin(q) * (R - l), { color: ink.soft, w: 2 }); if (k % 5 === 0) p.text(String(k * 20), cx + Math.cos(q) * (R + 15), cy + Math.sin(q) * (R + 15), { size: 15 }); } p.ring(cx, cy, R, R, { color: ink.soft, w: 2 }, -Math.PI / 2 - 0.78, -Math.PI / 2 + 0.78);
    // პოლუსები გულარს ეხვევა, ამიტომ ღრეჩოში ველი ყველგან ერთნაირია
    p.rect(118, cy - 62, 100, 124, N, undefined, 6); p.rect(422, cy - 62, 100, 124, S, undefined, 6); p.ball(cx, cy, 104, '#fff'); p.ring(cx, cy, 104, 104, { color: N, w: 5 }, Math.PI - 0.62, Math.PI + 0.62); p.ring(cx, cy, 104, 104, { color: S, w: 5 }, -0.62, 0.62); p.text('N', 158, cy, { size: 30, bold: true, color: '#fff' }); p.text('S', 484, cy, { size: 30, bold: true, color: '#fff' });
    for (const k of [-2, -1, 0, 1, 2]) { const q = k * 0.25; p.arrow(cx - Math.cos(q) * 99, cy + Math.sin(q) * 99, cx - Math.cos(q) * 64, cy + Math.sin(q) * 64, { color: '#c5b5d3', w: 1.8 }); p.arrow(cx + Math.cos(q) * 64, cy + Math.sin(q) * 64, cx + Math.cos(q) * 98, cy + Math.sin(q) * 98, { color: '#c5b5d3', w: 1.8 }); }
    p.ball(cx, cy, 58, '#9ba6a4'); p.line(cx, cy, cx + Math.sin(a) * (R - 22), cy - Math.cos(a) * (R - 22), { color: ink.text, w: 4 });
    const x = Math.cos(a) * 80, y = Math.sin(a) * 80; p.line(cx - x, cy - y, cx + x, cy + y, { color: ink.copper, w: 9 }); mark(p, cx - x, cy - y, v.i > 0); mark(p, cx + x, cy + y, v.i <= 0); if (!v.i) { p.ball(cx - x, cy - y, 12, ink.copper); p.ball(cx + x, cy + y, 12, ink.copper); } else for (const k of [-1, 1]) { const L = (v.i / 100) * 44 * k; p.arrow(cx + k * x, cy + k * y + Math.sign(L) * 14, cx + k * x, cy + k * y + Math.sign(L) * 14 + L, { color: ink.orange, w: 4.5 }); }
    p.curve(Array.from({ length: 90 }, (_, i): P2 => { const q = (i / 89) * TAU * 3 + a * (1 - i / 89), r = 5 + (i / 89) * 25; return [cx + Math.cos(q) * r, cy + Math.sin(q) * r]; }), { color: '#e4c04c', w: 2.2 });
    [['კოჭა', ink.copper], ['ზამბარა', '#e4c04c'], ['ძალა', ink.orange], ['მაგნიტური ველი', '#c5b5d3']].forEach(([name, color], i) => { p.line(24, 34 + i * 26, 48, 34 + i * 26, { color, w: 6 }); p.text(name, 58, 34 + i * 26, { size: 15, align: 'left' }); }); p.text(`${v.i} µA`, 320, 316, { bold: true, color: ink.text });
  },
  note: 'კოჭის ორ მხარეზე ამპერის ძალა საპირისპირო მიმართულებით მოქმედებს და კოჭას აბრუნებს, სპირალური ზამბარა კი უკან ეწევა. ისარი იქ ჩერდება, სადაც ეს ორი მოქმედება გაწონასწორდება. დენის მიმართულების შეცვლისას ისარი მეორე მხარეს იხრება.',
});

/* ---------- ზღვრის გაფართოება ---------- */
const RG = 1000, IG = 1e-4;
export const MeterRange = fig({
  h: 300, label: 'ხელსაწყოს ზღვრის გაფართოება შუნტითა და დამატებითი რეზისტორით', knobs: [{ key: 'k', label: 'ხელსაწყო', min: 0, max: 1, def: 0, options: ['ამპერმეტრი', 'ვოლტმეტრი'] }, { key: 'n', label: 'ზღვარი იზრდება', min: 1, max: 4, step: 1, def: 1, show: (v) => `${(10 ** v).toLocaleString('en').replace(',', ' ')}-ჯერ` }],
  draw(p, _t, v) {
    const n = 10 ** v.n, meter = (x: number, y: number) => { p.ball(x, y, 34, '#fff'); p.ring(x, y, 34, 34, { color: ink.text, w: 3 }); p.text('G', x, y + 10, { bold: true, size: 18, color: ink.text }); p.ring(x, y + 8, 26, 26, { color: ink.soft, w: 1.5 }, -Math.PI * 0.8, -Math.PI * 0.2); p.line(x, y + 2, x + 15, y - 17, { color: ink.plus, w: 2.6 }); }, res = (x: number, y: number) => { p.rect(x - 46, y - 14, 92, 28, '#fff', ink.text, 3, 3); }, W = { w: 3.4, color: ink.text };
    if (v.k === 0) {
      p.line(40, 140, 180, 140, W); p.line(460, 140, 600, 140, W); p.curve([[180, 140], [180, 74], [460, 74], [460, 140]], W); p.curve([[180, 140], [180, 206], [460, 206], [460, 140]], W); p.ball(180, 140, 5, ink.text); p.ball(460, 140, 5, ink.text); meter(320, 74); res(320, 206);
      const s = p.acc('s', 46), dots = (path: P2[], c: string, r: number, L: number, step: number) => { for (let d = s % step; d < L; d += step) { let left = d; for (let i = 0; i + 1 < path.length; i++) { const l = Math.hypot(path[i + 1][0] - path[i][0], path[i + 1][1] - path[i][1]); if (left <= l) { const k = left / l, x = path[i][0] + (path[i + 1][0] - path[i][0]) * k, y = path[i][1] + (path[i + 1][1] - path[i][1]) * k; if (!(x > 270 && x < 370)) p.ball(x, y, r, c); break; } left -= l; } } };
      dots([[40, 140], [180, 140], [180, 206], [460, 206], [460, 140], [600, 140]], ink.orange, 5.5, 692, 34); dots([[180, 140], [180, 74], [460, 74], [460, 140]], ink.orange, 3.4, 412, 92);
      p.text(`I = ${eng(IG * n, 'A')}`, 100, 112, { bold: true, color: ink.orange }); p.text('100 µA', 232, 50, { bold: true, color: ink.orange, size: 15 }); p.text('1 kΩ', 390, 50, { size: 15 }); p.text(eng(IG * (n - 1), 'A'), 232, 232, { bold: true, color: ink.orange, size: 15 }); p.text(`შუნტი ${eng(RG / (n - 1), 'Ω')}`, 390, 232, { bold: true, color: ink.text, size: 15 });
      p.text(`გალვანომეტრში დენის 1/${n.toLocaleString('en').replace(',', ' ')} ნაწილი გადის`, 320, 278, { bold: true, color: ink.text });
    } else {
      p.line(40, 120, 600, 120, W); meter(200, 120); res(420, 120); const s = p.acc('s', 26); for (let d = s % 52; d < 560; d += 52) { const x = 40 + d; if (!(x > 160 && x < 240) && !(x > 368 && x < 472)) p.ball(x, 120, 4.4, ink.orange); }
      p.text('100 µA', 88, 94, { bold: true, color: ink.orange, size: 15 }); p.text('1 kΩ', 200, 66, { size: 15 }); p.text(eng(RG * (n - 1), 'Ω'), 420, 84, { bold: true, color: ink.text, size: 15 }); p.text('დამატებითი რეზისტორი', 420, 152, { size: 15 });
      p.arrow(262, 190, 142, 190, { color: ink.purple, w: 2.5 }); p.arrow(142, 190, 262, 190, { color: ink.purple, w: 2.5 }); p.text('0.1 V', 200, 212, { bold: true, color: ink.purple, size: 16 }); p.arrow(500, 190, 340, 190, { color: ink.purple, w: 2.5 }); p.arrow(340, 190, 500, 190, { color: ink.purple, w: 2.5 }); p.text(eng(RG * IG * (n - 1), 'V'), 420, 212, { bold: true, color: ink.purple, size: 16 });
      p.text(`სრული ძაბვა ${eng(RG * IG * n, 'V')}`, 320, 262, { bold: true, color: ink.text });
    }
  },
  note: (v) => (v.k ? 'დამატებითი რეზისტორი გალვანომეტრთან მიმდევრობით ირთვება და ძაბვის უმეტეს ნაწილს თავის თავზე იღებს. რაც მეტია ის, მით მეტ ძაბვას გაზომავს ხელსაწყო.' : 'შუნტი გალვანომეტრის პარალელურად ირთვება და დენის უმეტეს ნაწილს თავის თავში ატარებს. რაც ნაკლებია მისი წინაღობა, მით მეტ დენს გაზომავს ხელსაწყო.'),
});

/* ---------- გრიგალური ელექტრული ველი ---------- */
export const VortexField = fig({
  h: 330, label: 'ცვლადი მაგნიტური ველის გარშემო გაჩენილი გრიგალური ელექტრული ველი', knobs: [{ key: 'k', label: 'მაგნიტური ველი', min: 0, max: 2, def: 0, options: ['ძლიერდება', 'არ იცვლება', 'სუსტდება'] }, { key: 'w', label: 'სადენის რგოლი', min: 0, max: 1, def: 0, options: ['არ არის', 'არის'] }],
  draw(p, _t, v) {
    const cx = 230, cy = 162, R = 78, dir = v.k === 0 ? 1 : v.k === 2 ? -1 : 0, s = p.store; s.b = (s.b ?? 0.45) + dir * p.dt * 0.16; if (s.b > 1) s.b = 0.15; if (s.b < 0.15) s.b = 1;
    p.ball(cx, cy, R, '#efe8f4'); p.ring(cx, cy, R, R, { color: '#b79fca', w: 2.5 }); for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if (Math.hypot(i, j) < 2.5) { p.ball(cx + i * 28, cy + j * 28, 3 + s.b * 6, ink.purple); }
    const turn = p.acc('e', dir * 0.55); if (dir) for (const [r, n] of [[54, 3], [100, 5], [138, 5]] as const) { p.ring(cx, cy, r, r, { color: '#7fbf9f', w: 1.6, dash: [5, 6] }); const L = (r < R ? r / R : R / r) * 0.62; for (let i = 0; i < n; i++) { const a = turn * (R / Math.max(r, R)) + (i / n) * TAU, end = a + dir * L; p.ring(cx, cy, r, r, { color: ink.green, w: 4 }, Math.min(a, end), Math.max(a, end)); p.head(cx + Math.cos(end + (dir * 8) / r) * r, cy + Math.sin(end + (dir * 8) / r) * r, end + (dir * Math.PI) / 2, { color: ink.green }, 13); } }
    if (v.w) { p.ring(cx, cy, 119, 119, { color: ink.copper, w: 9 }); const q = p.acc('q', -dir * 0.5); for (let i = 0; i < 16; i++) { const a = q + (i / 16) * TAU; p.electron(cx + Math.cos(a) * 119, cy + Math.sin(a) * 119, 5); } }
    p.text('მაგნიტური ველი', 516, 60, { size: 16 }); p.rect(446, 76, 140, 16, '#eef2f0', ink.line, 4); p.rect(446, 76, 140 * s.b, 16, ink.purple, undefined, 4); p.text(dir > 0 ? 'ძლიერდება' : dir < 0 ? 'სუსტდება' : 'უცვლელია', 516, 114, { bold: true, color: ink.purple });
    p.text('ელექტრული ველი', 516, 172, { size: 16 }); p.text(dir ? 'ჩაკეტილი წირებია' : 'არ არის', 516, 196, { bold: true, color: ink.green }); if (v.w) p.text(dir ? 'რგოლში დენი გადის' : 'დენი არ გადის', 516, 246, { bold: true, color: ink.copper });
  },
  note: (v) => (v.k === 1 ? 'მაგნიტური ველი უცვლელია, ამიტომ მის გარშემო ელექტრული ველი არ ჩნდება, რაც არ უნდა ძლიერი იყოს ის.' : v.w ? 'რგოლის ელექტრონებს ელექტრული ველი ეწევა. მუხტი უარყოფითია, ამიტომ ისინი მწვანე ისრების საპირისპიროდ მოძრაობს.' : 'იისფერი წერტილები ჩვენკენ მიმართული მაგნიტური ველია. მწვანე ისრები ელექტრულ ველს აღნიშნავს: ის არც მუხტზე იწყება და არც მუხტზე მთავრდება. რგოლის გარეშეც ეს ველი ზუსტად ასეთივეა.'),
});

/* ---------- თავისუფალი, მილევადი და იძულებითი რხევა ---------- */
export const Swings = fig({
  h: 290, label: 'კონტურის თავისუფალი, მილევადი და იძულებითი რხევა', knobs: [{ key: 'k', label: 'რხევა', min: 0, max: 2, def: 1, options: ['წინაღობის გარეშე', 'წინაღობით', 'წყაროსთან ერთად'] }],
  draw(p, _t, v) {
    const x0 = 60, W = 540, y = 142, A = 92, T = 7, s = (p.acc('t', 0.09) % 1.25), env = (q: number) => (v.k === 0 ? 1 : v.k === 1 ? Math.exp(-q * 3.2) : 1 - Math.exp(-q * 3.2)), f = (q: number) => env(q) * (v.k === 2 ? Math.sin(q * T * TAU) : Math.cos(q * T * TAU)), n = 420, end = Math.min(1, s);
    p.arrow(x0, y, x0 + W + 18, y, { color: ink.grey, w: 2 }); p.arrow(x0, 250, x0, 28, { color: ink.grey, w: 2 }); p.text('U', x0 - 18, 36, { bold: true }); p.text('t', x0 + W + 16, y + 20, { bold: true });
    if (v.k) for (const k of [-1, 1]) p.curve(Array.from({ length: 80 }, (_, i): P2 => [x0 + (i / 79) * W, y - k * A * env(i / 79)]), { color: ink.orange, w: 1.8, dash: [7, 6] });
    p.curve(Array.from({ length: Math.max(2, Math.round(n * end)) }, (_, i): P2 => [x0 + (i / n) * W, y - A * f(i / n)]), { color: ink.green, w: 3 }); p.ball(x0 + end * W, y - A * f(end), 6, ink.green); p.text(['თავისუფალი რხევა', 'მილევადი რხევა', 'იძულებითი რხევა'][v.k], 330, 272, { bold: true, color: ink.text });
  },
  note: (v) => ['წინაღობის გარეშე ენერგია არსად იკარგება და რხევა უსასრულოდ გაგრძელდებოდა. ასეთი კონტური მხოლოდ წარმოსახვითია, თუმცა ზეგამტარი მას ძალიან უახლოვდება.', 'წინაღობა ენერგიას სითბოდ აქცევს, ამიტომ ყოველი შემდეგი პიკი წინაზე დაბალია. ნარინჯისფერი წირი პიკების შემცირებას აჩვენებს.', 'წყარო დაკარგულ ენერგიას ავსებს. რხევა ჯერ იზრდება, შემდეგ კი უცვლელი ხდება, რადგან დაკარგული და მიღებული ენერგია ერთმანეთს უტოლდება.'][v.k],
});
