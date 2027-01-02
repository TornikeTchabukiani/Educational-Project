import { Figure, ink, type Pen } from '../ui/Figure';
import { FLOATS, moistCurve } from '../model/library';

const dec = (x: number, d: number) => x.toFixed(d).replace('.', ',');
const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/* ---------- 1. ტევადური სენსორი: ფირფიტებს შორის წყალი ტევადობას ზრდის ---------- */
/** სენსორის ძაბვა, V; x ტენიანობაა 0-დან 1-მდე. */
export const soilVolts = (x: number) => 2.8 - 1.6 * moistCurve(x);
export const SoilFig = () => <Figure h={290} label="ნიადაგის ტენიანობა ცვლის ტევადობას" still knobs={[{ key: 'x', label: 'ნიადაგის ტენიანობა', min: 0, max: 100, def: 20, step: 5, show: (x) => `${x} %` }]}
  note={(v) => `ტევადობა ${dec(1 + 3.2 * moistCurve(v.x / 100), 1)}-ჯერ მეტია, ვიდრე მშრალ მიწაში. სენსორის ძაბვაა ${dec(soilVolts(v.x / 100), 2)} V, analogRead კი ${Math.round((soilVolts(v.x / 100) * 1024) / 5)}-ს აბრუნებს.`}
  draw={(p, _, v) => {
    const x = v.x / 100, wet = moistCurve(x), mix = (a: number[], b: number[]) => `rgb(${a.map((q, i) => Math.round(q + (b[i] - q) * wet)).join()})`; p.rect(20, 46, 330, 220, mix([196, 158, 118], [86, 56, 36]), undefined, 10);
    for (let i = 0; i < 90; i++) { const a = 30 + rnd(i) * 310, b = 56 + rnd(i + 0.5) * 200; if (a > 138 && a < 232) continue; p.ball(a, b, 3 + 5 * rnd(i * 3), mix([170, 130, 92], [66, 42, 27])); if (rnd(i * 7) < x) p.ball(a + 7, b + 3, 3.4, '#4aa3df'); }
    p.rect(146, 20, 78, 226, '#15181b', undefined, 6); p.rect(158, 62, 20, 172, '#c9a24d', undefined, 3); p.rect(192, 62, 20, 172, '#c9a24d', undefined, 3); p.text('+', 168, 46, { size: 18, bold: true, color: '#ff8a7c' }); p.text('−', 202, 46, { size: 18, bold: true, color: '#8fb8ff' });
    const n = 3 + Math.round(6 * wet); for (let i = 0; i < n; i++) { const y = 74 + (i * 150) / Math.max(1, n - 1), far = 26 + 16 * (i % 2); for (const s of [-1, 1]) p.curve(Array.from({ length: 25 }, (_, k): [number, number] => { const a = (k / 24) * Math.PI; return [185 - 17 * Math.cos(a) * (1 + Math.sin(a)) + (s * 0), y + s * far * Math.sin(a) * 0.4]; }), { color: '#ffd24a', w: 1.8, alpha: 0.9 }); }
    const X = (q: number) => 408 + q * 210, Y = (u: number) => 236 - ((u - 1) / 2) * 190; for (const u of [1, 2, 3]) { p.line(408, Y(u), 618, Y(u), { color: ink.line, w: 1.2 }); p.text(`${u} V`, 396, Y(u), { size: 13.5, align: 'right' }); } p.curve(Array.from({ length: 41 }, (_, k): [number, number] => [X(k / 40), Y(soilVolts(k / 40))]), { color: ink.minus, w: 3.5 }); p.ball(X(x), Y(soilVolts(x)), 7, ink.orange); p.text('მშრალი', 412, 260, { size: 14, align: 'left' }); p.text('სველი', 618, 260, { size: 14, align: 'right' }); p.text('სენსორის ძაბვა', 513, 24, { size: 15, bold: true, color: ink.text });
  }} />;

/* ---------- 2. ტივტივა: მაგნიტი და გერკონი ---------- */
export const FloatFig = () => <Figure h={286} label="წყალი ტივტივას წევს, მაგნიტი კი კონტაქტს კრავს" still knobs={[{ key: 'x', label: 'წყლის დონე', min: 0, max: 100, def: 20, step: 2, show: (x) => `${x} %` }]}
  note={(v) => (v.x / 100 >= FLOATS ? 'მაგნიტი კონტაქტის გვერდითაა: ფირფიტები ერთმანეთს ეხება და დენი გადის.' : 'მაგნიტი დაბლა დგას: ფირფიტებს შორის ღრეჩოა და წრედი გაწყვეტილია.')}
  draw={(p, _, v) => {
    const x = v.x / 100, on = x >= FLOATS, top = 262 - x * 210, lift = Math.min(1, Math.max(0, (x - 0.28) / (FLOATS - 0.28))), y = 218 - 66 * lift; p.rect(60, 20, 250, 246, undefined, ink.grey, 8, 3); p.rect(62, top, 246, 264 - top, 'rgba(79,168,220,.35)', undefined, 4); p.line(62, top, 308, top, { color: '#2f86bf', w: 2.5 });
    p.rect(172, 24, 26, 226, '#eef1f0', ink.grey, 6, 2); p.rect(160, 246, 50, 9, '#dfe4e2', ink.grey, 3, 2); p.rect(138, y - 32, 94, 64, '#fbfbf8', ink.grey, 9, 2.5); for (const s of [0, 1]) { p.rect(146 + s * 60, y - 14, 18, 14, '#d8463a', undefined, 2); p.rect(146 + s * 60, y, 18, 14, '#2f69b3', undefined, 2); } p.rect(172, y - 34, 26, 68, 'rgba(238,241,240,.9)');
    p.rect(176, 104, 18, 92, 'rgba(190,225,240,.7)', '#7fb2c9', 8, 1.5); p.line(185, 96, 185, 112, { color: ink.grey, w: 3 }); p.line(185, 204, 185, 188, { color: ink.grey, w: 3 }); p.curve([[185, 112], [on ? 185.5 : 180, 154]], { color: '#7b858a', w: 4 }); p.curve([[185, 188], [on ? 184.5 : 190, 146]], { color: '#7b858a', w: 4 });
    p.line(185, 30, 185, 96, { color: '#3b9a55', w: 3 }); p.line(185, 204, 185, 240, { color: ink.grey, w: 2 }); if (on) p.glow(185, 150, 22, '#ffb13d', 0.8);
    p.rect(237, y - 12, 70, 24, '#fff', undefined, 5); p.text('ტივტივა', 272, y, { size: 14.5 }); p.text('კონტაქტი', 400, 64, { size: 15, bold: true, color: ink.text }); const a = on ? 0 : -0.5; p.ball(430 - 70, 130, 5, ink.text); p.ball(510, 130, 5, ink.text); p.line(330, 130, 360, 130, { w: 3 }); p.line(510, 130, 545, 130, { w: 3 }); p.line(360, 130, 360 + 148 * Math.cos(a), 130 + 148 * Math.sin(a), { w: 4, color: on ? ink.green : ink.plus }); p.text(on ? 'შეკრულია: D2 ფეხზე LOW' : 'გახსნილია: D2 ფეხზე HIGH', 436, 178, { size: 16, bold: true, color: on ? ink.green : ink.plus });
  }} />;

/* ---------- 3. ტუმბოს დენი ჩართვისას ---------- */
/** ტუმბოს დენი და ბრუნვა ჩართვიდან t მილიწამის შემდეგ, როგორც სიმულაციაში: R = 5,35 Ω, საპირისპირო ემძ 74 %. */
export function starting(u: number, t: number) { const k = 0.74 * (1 - Math.exp(-t / 60)); return { i: (u * (1 - k)) / 5.35, turn: k / 0.74 }; }
export const PumpFig = () => <Figure h={272} label="ტუმბოს დენი ჩართვის წამს" still knobs={[{ key: 'u', label: 'კვების ძაბვა', min: 3, max: 6, def: 3.7, step: 0.1, show: (x) => `${dec(x, 1)} V` }, { key: 't', label: 'დრო ჩართვიდან', min: 0, max: 400, def: 0, step: 10, show: (x) => `${x} მწმ` }]}
  note={(v) => { const q = starting(v.u, v.t); return `${v.t === 0 ? 'ძრავა ჯერ დგას, ამიტომ დენს მხოლოდ გრაგნილის წინაღობა ზღუდავს' : q.turn < 0.95 ? 'ძრავა სიჩქარეს კრეფს და დენი მცირდება' : 'სიჩქარე დამყარდა'}: ${Math.round(q.i * 1000)} mA.`; }}
  draw={(p, _, v) => {
    const X = (t: number) => 60 + (t / 400) * 560, Y = (i: number) => 226 - (i / 1.2) * 196; for (const i of [0, 0.4, 0.8, 1.2]) { p.line(60, Y(i), 620, Y(i), { color: ink.line, w: 1.2 }); p.text(`${dec(i, 1)}`, 50, Y(i), { size: 13.5, align: 'right' }); } p.text('A', 30, 16, { size: 14 }); for (const t of [0, 100, 200, 300, 400]) p.text(`${t}`, X(t), 246, { size: 13.5 }); p.text('მილიწამი', 590, 262, { size: 13.5 });
    const pts = Array.from({ length: 81 }, (_, k): [number, number] => [X(k * 5), Y(starting(v.u, k * 5).i)]); p.curve([[X(0), Y(0)], ...pts], { color: ink.minus, w: 3.5 }); const q = starting(v.u, v.t); p.line(X(v.t), 30, X(v.t), 226, { color: ink.orange, w: 2, dash: [6, 5] }); p.ball(X(v.t), Y(q.i), 7, ink.orange);
    p.ring(540, 74, 34, 34, { color: ink.text, w: 3 }); for (let k = 0; k < 4; k++) { const a = q.turn * 9 + (k * Math.PI) / 2; p.line(540, 74, 540 + 28 * Math.cos(a), 74 + 28 * Math.sin(a), { color: ink.green, w: 6 }); } p.text(`ბრუნვა ${Math.round(q.turn * 100)} %`, 540, 124, { size: 14.5 });
  }} />;

/* ---------- 4. ეკრანის მეხსიერება: ერთი ბაიტი რვა წერტილია ---------- */
export const PixelFig = () => <Figure h={300} label="როგორ იქცევა ბაიტი წერტილებად" still knobs={[{ key: 'c', label: 'სვეტი', min: 0, max: 15, def: 5, step: 1 }, { key: 'b', label: 'ბაიტი', min: 0, max: 255, def: 0b01111110, step: 1 }]}
  note={(v) => { const on = [0, 1, 2, 3, 4, 5, 6, 7].filter((k) => (v.b >> k) & 1); return `${v.b} ორობითად ${v.b.toString(2).padStart(8, '0')}-ია. ${on.length ? `სვეტში ${on.length} წერტილი ანათებს.` : 'სვეტში არცერთი წერტილი არ ანათებს.'} ნულოვანი ბიტი ყველაზე ზემოთაა.`; }}
  draw={(p, _, v) => {
    const S = 24, x0 = 30, y0 = 50, glyph = [0, 0, 124, 130, 130, 0, 0, 254, 16, 16, 224, 0, 0, 0, 0, 0]; p.rect(x0 - 8, y0 - 8, 16 * S + 16, 8 * S + 16, '#05070a', undefined, 8); for (let c = 0; c < 16; c++) for (let r = 0; r < 8; r++) { const b = c === v.c ? v.b : glyph[c], on = (b >> r) & 1; p.rect(x0 + c * S + 1.5, y0 + r * S + 1.5, S - 3, S - 3, on ? '#eaf4ff' : '#1b222b', undefined, 2); }
    p.rect(x0 + v.c * S - 1, y0 - 3, S + 2, 8 * S + 6, undefined, ink.orange, 4, 3); p.text('ერთი გვერდი: რვა სტრიქონი', x0 + 8 * S, 24, { size: 15, bold: true, color: ink.text }); p.text('სვეტები 0, 1, 2 …', x0 + 8 * S, 272, { size: 14 });
    for (let r = 0; r < 8; r++) { const on = (v.b >> r) & 1; p.text(`ბიტი ${r}`, 492, y0 + r * S + 12, { size: 14, align: 'right' }); p.rect(506, y0 + r * S + 1, 38, S - 3, on ? '#0b6b4f' : '#e4e9e7', undefined, 4); p.text(String(on), 525, y0 + r * S + 12, { size: 15, bold: true, color: on ? '#fff' : ink.soft }); } p.text('ბაიტი', 525, 24, { size: 15, bold: true, color: ink.text });
  }} />;

/* ---------- 5. ულტრაბგერითი სენსორი: იმპულსი, ექო და ფეხების სიგნალები ---------- */
/** ექოს დრო მიკროწამებში; cm მანძილია. */
export const echoTime = (cm: number, v = 343) => (2 * cm * 1e4) / v;
const eyeOf = (p: Pen, x: number, y: number) => { p.rect(x - 10, y - 62, 10, 124, '#1b4fa3', undefined, 2); for (const [s, t] of [[-1, 'T'], [1, 'R']] as const) { p.rect(x, y + s * 31 - 22, 30, 44, '#cfd4d8', ink.grey, 3, 2); p.rect(x + 27, y + s * 31 - 19, 5, 38, '#2b2f32', undefined, 2); p.text(t, x + 13, y + s * 31, { size: 16, bold: true, color: ink.text }); } };
export const SonarFig = () => <Figure h={330} label="ულტრაბგერის იმპულსი და მისი ექო" knobs={[{ key: 'd', label: 'მანძილი საგნამდე', min: 5, max: 40, def: 20, step: 1, show: (x) => `${x} სმ` }]}
  note={(v) => `ბგერა ${v.d} სმ-ს გადის, აირეკლება და უკან ${v.d} სმ-ს მოძრაობს. ექოს დრო ${Math.round(echoTime(v.d))} მიკროწამია.`}
  draw={(p, t, v) => {
    const X = (cm: number) => 62 + cm * 12.6, Y = 92, far = X(v.d), total = echoTime(v.d), K = 2400, us = ((t * 620) % 3000) - 180; eyeOf(p, 30, Y); p.rect(far, 24, 15, 136, '#f4f5f2', ink.grey, 2, 2); p.line(62, 172, far, 172, { color: ink.soft, w: 1.5 }); p.head(far, 172, 0, { color: ink.soft }); p.head(62, 172, Math.PI, { color: ink.soft }); p.text(`${v.d} სმ`, (62 + far) / 2, 158, { size: 15, bold: true, color: ink.text });
    const run = us / total; if (us > 0 && run < 1) for (let k = 0; k < 4; k++) { const q = Math.max(0, run - k * 0.02), back = q > 0.5, s = back ? 2 - 2 * q : 2 * q, x = 62 + s * (far - 62), r = 14 + 40 * (back ? 2 * q - 1 : 2 * q); p.ring(back ? x + r * 0.8 : x - r * 0.8, Y + (back ? 22 - 44 * (1 - q) : -31 + 31 * q * 2), r, r, { color: back ? ink.minus : ink.orange, w: 3.4, alpha: 0.95 - k * 0.2 }, back ? Math.PI - 0.5 : -0.5, back ? Math.PI + 0.5 : 0.5); }
    const A = (u: number) => 96 + (u / K) * 520, row = (y: number, name: string, a: number, b: number, c: string) => { p.text(name, 84, y - 12, { size: 14.5, align: 'right', bold: true, color: ink.text }); p.curve([[A(-60), y], [A(a), y], [A(a), y - 26], [A(b), y - 26], [A(b), y], [A(K), y]], { color: c, w: 3 }); }; row(232, 'TRIG', -40, -6, ink.green); row(284, 'ECHO', 0, total, ink.plus);
    p.line(A(0), 296, A(total), 296, { color: ink.soft, w: 1.5 }); p.head(A(total), 296, 0, { color: ink.soft }); p.head(A(0), 296, Math.PI, { color: ink.soft }); p.text(`t = ${Math.round(total)} მკწმ`, Math.max(150, (A(0) + A(total)) / 2), 313, { size: 15, bold: true, color: ink.text }); if (us > -60) p.line(A(Math.min(us, K)), 198, A(Math.min(us, K)), 290, { color: ink.orange, w: 2, dash: [5, 5] });
  }} />;

/* ---------- 6. დახრილი ზედაპირი ექოს გვერდით აგზავნის ---------- */
export const SlopeFig = () => <Figure h={270} label="ექო დახრილი ზედაპირიდან" still knobs={[{ key: 'a', label: 'ზედაპირის დახრა', min: 0, max: 40, def: 0, step: 2, show: (x) => `${x}°` }]}
  note={(v) => (v.a <= 6 ? 'ექო სენსორისკენ ბრუნდება და მანძილი იზომება.' : `ექო ${2 * v.a}°-ით გადაიხარა და სენსორს გვერდი აუარა. პროგრამა საგანს ვერ ამჩნევს.`)}
  draw={(p, _, v) => {
    const a = (v.a * Math.PI) / 180, cx = 400, cy = 150, ok = v.a <= 6, L = 96, sx = 62; eyeOf(p, 30, cy); p.shape([[sx, cy - 31], [cx, cy - 31 - 46], [cx, cy - 31 + 46]], ink.orange, 0.1); const nx = Math.sin(a), ny = Math.cos(a), P = (k: number, e = 0): [number, number] => [cx + nx * k + ny * e, cy - 10 + ny * k - nx * e]; p.shape([P(-L), P(L), P(L, 13), P(-L, 13)], '#dfe4e2'); p.curve([P(-L), P(L)], { color: ink.text, w: 3 });
    const hit = P(0), from: [number, number] = [sx, cy - 31]; p.arrow(from[0], from[1], hit[0], hit[1], { color: ink.orange, w: 4 }); const dx = hit[0] - from[0], dy = hit[1] - from[1], dot = dx * ny - dy * nx, rx = dx - 2 * dot * ny, ry = dy + 2 * dot * nx, l = Math.hypot(rx, ry); let n = Math.min(338, rx < 0 ? 400 : 200); while (n > 20 && (hit[1] + (ry / l) * n < 14 || hit[1] + (ry / l) * n > 256)) n -= 4; p.arrow(hit[0], hit[1], hit[0] + (rx / l) * n, hit[1] + (ry / l) * n, { color: ok ? ink.minus : ink.plus, w: 4 });
    p.curve([hit, [hit[0] - ny * 74, hit[1] + nx * 74]], { color: ink.grey, w: 2, dash: [5, 5] }); p.text(ok ? 'ექო დაბრუნდა' : 'ექო დაიკარგა', 540, 40, { size: 17, bold: true, color: ok ? ink.green : ink.plus }); p.text('ზედაპირი', 530, 226, { size: 14.5 });
  }} />;
