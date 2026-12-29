import { Figure, ink, rnd, type Pen } from '../ui/Figure';
import { eng } from '../model/library';

const bits = (v: number, n = 4) => Array.from({ length: n }, (_, i) => (v >> i) & 1);
/** ციფრული სიგნალი: at(k) ბიტია k-ურ მონაკვეთში; off მონაკვეთების მცოცავი წანაცვლებაა. */
function wave(p: Pen, name: string, y: number, at: (k: number) => number, off: number, color: string, x0 = 90, x1 = 620, n = 12) {
  const w = (x1 - x0) / n, first = Math.floor(off), c = p.c; p.text(name, x0 - 14, y - 12, { align: 'right', size: 16, bold: true, color }); p.line(x0, y + 4, x1, y + 4, { color: ink.line, w: 1 });
  c.save(); c.beginPath(); c.rect(x0, y - 45, x1 - x0, 60); c.clip(); const pts: [number, number][] = []; for (let k = first; k <= first + n + 1; k++) { const x = x0 + (k - off) * w, v = at(k); pts.push([x, y - v * 28], [x + w, y - v * 28]); } p.curve(pts, { color, w: 3 }); c.restore();
}
const lamp = (p: Pen, x: number, y: number, on: boolean, t: string, color = ink.plus) => { if (on) p.glow(x, y, 30, '#ff9d6b', 0.8); p.ball(x, y, 13, on ? color : '#d5dcd9'); p.text(on ? '1' : '0', x, y + 1, { size: 15, bold: true, color: on ? '#fff' : ink.soft }); if (t) p.text(t, x, y + 28, { size: 15 }); };

const kinds = ['და', 'ან', 'და-არა', 'ან-არა', 'გამომრიცხავი-ან'], logic = [(a: number, b: number) => a & b, (a: number, b: number) => a | b, (a: number, b: number) => 1 - (a & b), (a: number, b: number) => 1 - (a | b), (a: number, b: number) => a ^ b];
export const gateOut = (kind: number, a: number, b: number) => logic[kind](a, b);
export const GateFig = () => <Figure h={270} label="ლოგიკური ელემენტის შესავლები და გამოსავალი" knobs={[{ key: 'g', label: 'ელემენტი', min: 0, max: 4, def: 0, options: kinds }]}
  draw={(p, t, v) => {
    const g = Math.round(v.g), A = (k: number) => (k >> 1) & 1, B = (k: number) => k & 1, off = t * 0.8, now = Math.floor(off + 6), a = A(now), b = B(now), y = gateOut(g, a, b);
    wave(p, 'A', 50, A, off, ink.plus, 60, 400); wave(p, 'B', 125, B, off, ink.minus, 60, 400); wave(p, 'Y', 215, (k) => gateOut(g, A(k), B(k)), off, ink.green, 60, 400); p.line(230, 10, 230, 232, { color: ink.orange, w: 2, dash: [5, 5] });
    lamp(p, 460, 80, !!a, 'A'); lamp(p, 460, 165, !!b, 'B', ink.minus); p.rect(505, 82, 74, 82, ink.pale, ink.text); p.text(['&', '≥1', '&', '≥1', '=1'][g], 542, 123, { size: 25, bold: true, color: ink.text }); if (g === 2 || g === 3) p.ring(585, 123, 6, 6, { w: 2.5 }); p.line(473, 80, 490, 80); p.line(490, 80, 490, 102); p.line(490, 102, 505, 102); p.line(473, 165, 490, 165); p.line(490, 165, 490, 145); p.line(490, 145, 505, 145); p.line(g === 2 || g === 3 ? 591 : 579, 123, 604, 123); lamp(p, 617, 123, !!y, 'Y', ink.green);
  }} note={(v) => ['გამოსავალზე 1 მხოლოდ მაშინ ჩნდება, როდესაც A-ზეც და B-ზეც 1-ია.', 'გამოსავალზე 1 ჩნდება, თუ ერთ-ერთ შესავალზე მაინც 1-ია.', '„და“ ელემენტის საპირისპირო პასუხი: გამოსავალზე 0 მხოლოდ ორი ერთიანის დროს ჩნდება.', '„ან“ ელემენტის საპირისპირო პასუხი: გამოსავალზე 1 მხოლოდ ორი ნულის დროს ჩნდება.', 'გამოსავალზე 1 მაშინ ჩნდება, როდესაც შესავლები ერთმანეთისგან განსხვავდება.'][Math.round(v.g)]} />;

export const BusFig = () => <Figure h={250} label="ორი ბუფერი საერთო სადენზე" knobs={[{ key: 'm', label: 'რომელია ჩართული', min: 0, max: 3, def: 0, options: ['პირველი', 'მეორე', 'არცერთი', 'ორივე'] }]}
  draw={(p, t, v) => {
    const m = Math.round(v.m), a = Math.floor(t) % 2, b = Math.floor(t / 2) % 2, on = [m === 0 || m === 3, m === 1 || m === 3], clash = m === 3 && a !== b;
    [[70, a, ink.plus], [180, b, ink.minus]].forEach(([y, x, c], i) => { lamp(p, 60, y as number, !!x, '', c as string); p.line(75, y as number, 170, y as number, { color: c as string, w: 3 }); p.shape([[170, (y as number) - 32], [170, (y as number) + 32], [232, y as number]], on[i] ? ink.pale : '#eef1f0'); p.curve([[170, (y as number) - 32], [170, (y as number) + 32], [232, y as number], [170, (y as number) - 32]], { color: on[i] ? ink.green : ink.grey, w: 2.5 }); const gap = on[i] ? 0 : 26; p.line(232, y as number, 300 - gap, (y as number) - gap * 0.6, { color: on[i] ? (c as string) : ink.grey, w: 3 }); p.ball(300, y as number, 5, ink.text); p.line(300, y as number, 380, y as number, { w: 3 }); p.text(`ბუფერი ${i + 1}: ${on[i] ? 'ჩართულია' : 'გათიშულია'}`, 200, (y as number) + 48, { size: 14 }); });
    p.line(380, 40, 380, 215, { w: 5, color: clash ? ink.plus : ink.text }); p.text('საერთო სადენი', 380, 232, { size: 15 }); p.line(380, 125, 500, 125, { w: 3 });
    const z = m === 2, y = m === 0 ? a : m === 1 ? b : a; if (clash) { p.glow(380, 125, 46, '#ff5a3c', 0.5 + 0.4 * Math.sin(t * 12)); p.text('მოკლე ჩართვა!', 540, 125, { bold: true, color: ink.plus }); } else if (z) p.text('ძაბვა განუსაზღვრელია', 555, 150, { size: 15 }), p.ball(525, 125, 13, '#fff'), p.ring(525, 125, 13, 13, { w: 2, dash: [4, 4] }); else lamp(p, 525, 125, !!y, 'მიმღები', ink.green);
  }} note={(v) => ['სადენზე მხოლოდ პირველი ბუფერის სიგნალი გადის, მეორე კი თითქოს მოხსნილია.', 'ახლა სადენს მეორე ბუფერი იკავებს.', 'არცერთი ბუფერი არ მუშაობს, ამიტომ სადენის ძაბვას არავინ განსაზღვრავს. ასეთ დროს რეზისტორი გვეხმარება.', 'როდესაც სიგნალები ერთმანეთისგან განსხვავდება, ერთი ბუფერი სადენს პლიუსს უერთებს, მეორე კი მინუსს და მათში დიდი დენი გადის.'][Math.round(v.m)]} />;

const data = (k: number) => (rnd(Math.floor(k * 0.77) + 3) > 0.5 ? 1 : 0);
/** ტრიგერი ფრონტზე იმახსოვრებს, საკეტი კი მაღალი დონის დროს შესავალს იმეორებს. */
export const FlipFig = () => <Figure h={270} label="ტრიგერის სიგნალები დროში" knobs={[{ key: 'k', label: 'რა დევს სქემაზე', min: 0, max: 1, def: 0, options: ['ტრიგერი', 'საკეტი'] }]}
  draw={(p, t, v) => {
    const latch = v.k > 0.5, off = t * 1.5, D = (k: number) => data(k), C = (k: number) => (((k % 4) + 4) % 4 >= 2 ? 1 : 0), edge = (k: number) => k - ((((k - 2) % 4) + 4) % 4), Q = (k: number) => (latch ? (C(k) ? D(k) : D(edge(k) + 1)) : D(edge(k) - 1));
    wave(p, 'D', 60, D, off, ink.minus, 90, 620, 24); wave(p, latch ? 'E' : 'CLK', 145, C, off, ink.orange, 90, 620, 24); wave(p, 'Q', 235, Q, off, ink.green, 90, 620, 24);
    const w = 530 / 24; for (let k = Math.floor(off); k < off + 25; k++) if (((k % 4) + 4) % 4 === 2) { const x = 90 + (k - off) * w; if (x < 92 || x > 618) continue; if (latch) p.shape([[x, 25], [Math.min(620, x + 2 * w), 25], [Math.min(620, x + 2 * w), 240], [x, 240]], ink.orange, 0.1); else p.line(x, 25, x, 240, { color: ink.orange, w: 1.4, dash: [4, 5] }); }
  }} note={(v) => (v.k > 0.5 ? 'ფერად მონაკვეთებში საკეტი გახსნილია და Q შესავალ D-ს იმეორებს. დაკეტვის შემდეგ ბოლო მნიშვნელობა ინახება.' : 'D ნებისმიერ დროს იცვლება, Q კი მხოლოდ წყვეტილ ხაზებზე, ანუ CLK სიგნალის აღმავალი ფრონტის დროს.')} />;

export const ShiftFig = () => <Figure h={230} label="ბიტები წანაცვლების რეგისტრში" knobs={[{ key: 's', label: 'იმპულსების სიხშირე', min: 0.4, max: 2, def: 0.8, step: 0.1, show: (x) => eng(x, 'Hz') }]}
  draw={(p, _, v) => {
    const n = p.acc('n', v.s), k = Math.floor(n), f = Math.min(1, (n - k) * 3), bit = (i: number) => (rnd(i + 11) > 0.5 ? 1 : 0), x0 = 130, w = 78;
    p.text('ახალი ბიტი', 62, 60, { size: 15 }); for (let i = 0; i < 6; i++) { p.rect(x0 + i * w, 80, w - 8, 60, '#fff', ink.text); p.text(`Q${'ABCDEF'[i]}`, x0 + i * w + 35, 162, { size: 16, bold: true, color: ink.text }); }
    for (let i = -1; i < 6; i++) { const on = !!bit(k - i), x = x0 + (i - 1 + f) * w + 35; if (x > x0 + 6 * w - 30) continue; p.ball(Math.max(58, x), 110, 19, on ? ink.plus : '#d5dcd9'); p.text(on ? '1' : '0', Math.max(58, x), 111, { size: 19, bold: true, color: on ? '#fff' : ink.soft }); }
    p.text('CLK', 90, 205, { size: 15, bold: true, color: ink.orange }); p.curve([[130, 212], [130 + 230, 212], [130 + 230, 188], [130 + 300, 188], [130 + 300, 212], [598, 212]], { color: ink.orange, w: 2.5, alpha: n - k < 0.33 ? 1 : 0.35 }); p.text(`იმპულსი № ${k}`, 520, 30, { size: 16 });
  }} note="ყოველ იმპულსზე ყველა ბიტი ერთდროულად ერთი უჯრით გადაინაცვლებს, თავისუფალ პირველ უჯრას კი ახალი ბიტი იკავებს." />;

export const CountFig = () => <Figure h={320} label="ორობითი მთვლელის გამოსავლები"
  draw={(p, t) => {
    const off = t * 2, now = Math.floor(off + 16), C = (k: number) => 1 - (k & 1), N = (k: number) => (((k >> 1) % 16) + 16) % 16;
    wave(p, 'CLK', 48, C, off, ink.orange, 80, 480, 32); ['QA', 'QB', 'QC', 'QD'].forEach((q, i) => wave(p, q, 108 + i * 58, (k) => bits(N(k))[i], off, [ink.plus, ink.minus, ink.green, ink.purple][i], 80, 480, 32)); p.line(280, 10, 280, 292, { color: ink.text, w: 1.6, dash: [5, 5] });
    const n = N(now); bits(n).forEach((b, i) => lamp(p, 540, 98 + i * 58, !!b, '', [ink.plus, ink.minus, ink.green, ink.purple][i])); [1, 2, 4, 8].forEach((x, i) => p.text(`· ${x}`, 578, 98 + i * 58, { size: 17 })); p.text(`= ${n}`, 560, 36, { size: 30, bold: true, color: ink.text });
  }} note="ყოველი შემდეგი გამოსავალი ორჯერ უფრო ნელა იცვლება. თუ ერთიანებს 1, 2, 4 და 8 წონებით შევკრებთ, იმპულსების რაოდენობას მივიღებთ." />;

export const MuxFig = () => <Figure h={270} label="მულტიპლექსორი ოთხი არხიდან ერთს ირჩევს" knobs={[{ key: 'n', label: 'არჩეული არხი', min: 0, max: 3, def: 1, step: 1, show: (x) => `${x} (B = ${x >> 1}, A = ${x & 1})` }]}
  draw={(p, t, v) => {
    const n = Math.round(v.n), y = p.ease('y', n), color = [ink.plus, ink.minus, ink.green, ink.purple], Y = (i: number) => 45 + i * 56, sig = (i: number, x: number) => (Math.sin(x * (0.05 + 0.035 * i) - t * (3 + i)) > 0 ? 1 : 0), line = (i: number, a: number, b: number, y0: number) => { const pts: [number, number][] = []; for (let x = a; x <= b; x += 2) pts.push([x, y0 - 12 * sig(i, x)]); p.curve(pts, { color: color[i], w: 2.6 }); };
    for (let i = 0; i < 4; i++) { p.text(`C${i}`, 28, Y(i) - 5, { size: 16, bold: true, color: color[i] }); line(i, 50, 250, Y(i)); p.ball(262, Y(i) - 5, 5, ink.text); }
    p.curve([[250, 12], [370, 50], [370, 208], [250, 242], [250, 12]], { w: 2.5 }); p.ball(352, 129, 5, ink.text); p.line(262, 45 + y * 56 - 5, 352, 129, { color: color[n], w: 4 }); line(n, 372, 600, 135); p.text('Y', 616, 130, { size: 17, bold: true, color: color[n] });
  }} note="A და B არჩევის შესავლები გადამრთველს მართავს: გამოსავალზე მხოლოდ არჩეული არხის სიგნალი გადადის." />;

export const carries = (a: number, b: number) => { const s: number[] = [], c = [0]; for (let i = 0; i < 4; i++) { const x = ((a >> i) & 1) + ((b >> i) & 1) + c[i]; s.push(x & 1); c.push(x >> 1); } return { s, c }; };
export const AddFig = () => <Figure h={260} still label="ორობითი შეკრება თანრიგების მიხედვით" knobs={[{ key: 'a', label: 'A', min: 0, max: 15, def: 11, step: 1 }, { key: 'b', label: 'B', min: 0, max: 15, def: 6, step: 1 }]}
  draw={(p, _, v) => {
    const a = Math.round(v.a), b = Math.round(v.b), { s, c } = carries(a, b), X = (i: number) => 420 - i * 85, row = (y: number, t: string, list: (number | undefined)[], color: string, bold = false) => { p.text(t, 30, y, { align: 'left', size: 17, color: ink.text }); list.forEach((q, i) => { if (q === undefined) return; if (q) p.rect(X(i) - 20, y - 18, 40, 36, bold ? ink.green : ink.pale); p.text(String(q), X(i), y + 1, { size: 24, bold: true, color: q && bold ? '#fff' : color }); }); };
    [8, 4, 2, 1].forEach((w, k) => p.text(String(w), X(3 - k), 18, { size: 14 })); p.text('16', X(4), 18, { size: 14 });
    row(52, 'გადატანა', c.map((q, i) => (i ? q : undefined)), ink.orange); row(102, 'A', bits(a), ink.plus); row(150, 'B', bits(b), ink.minus); p.line(50, 176, 470, 176, { w: 2 }); row(208, 'ჯამი', [...s, c[4]], ink.text, true); for (let i = 0; i < 4; i++) if (c[i + 1]) p.arrow(X(i) - 8, 88, X(i + 1) + 22, 60, { color: ink.orange, w: 2 }); p.text(`= ${a}`, 540, 102, { size: 22, bold: true, color: ink.plus }); p.text(`= ${b}`, 540, 150, { size: 22, bold: true, color: ink.minus }); p.text(`= ${a + b}`, 540, 208, { size: 26, bold: true, color: ink.green });
  }} note={(v) => { const n = carries(Math.round(v.a), Math.round(v.b)).c.filter(Boolean).length; return n ? `ამ შეკრებაში ერთიანი შემდეგ თანრიგში ${n}-ჯერ გადადის. ყველაზე მარცხენა ერთიანი 16-ს აღნიშნავს.` : 'არცერთ თანრიგში ორი ერთიანი არ შეხვედრია, ამიტომ გადატანა არ არის.'; }} />;

/** 555-ის ასტაბილური რეჟიმი: მაღალი და დაბალი დონის ხანგრძლივობა, s. */
export const timer = (r1: number, r2: number, c: number) => ({ high: Math.LN2 * (r1 + r2) * c, low: Math.LN2 * r2 * c });
export const TimerFig = () => <Figure h={300} label="555 ტაიმერის კონდენსატორის ძაბვა და გამოსავალი" knobs={[{ key: 'a', label: 'R₁', min: 1, max: 100, def: 10, step: 1, show: (x) => `${x} kΩ` }, { key: 'b', label: 'R₂', min: 5, max: 100, def: 40, step: 1, show: (x) => `${x} kΩ` }]}
  draw={(p, t, v) => {
    const q = timer(v.a * 1e3, v.b * 1e3, 1e-5), T = q.high + q.low, span = 3, x0 = 80, x1 = 620, u = (s: number) => { const z = ((s % T) + T) % T; return z < q.high ? 1 - (2 / 3) * 2 ** (-z / q.high) : (2 / 3) * 2 ** (-(z - q.high) / q.low); }, on = (s: number) => ((s % T) + T) % T < q.high, Y = (x: number) => 165 - x * 140, now = t * 0.7;
    [[0, '0'], [1 / 3, 'U/3'], [2 / 3, '2U/3'], [1, 'U']].forEach(([k, s]) => { p.line(x0, Y(k as number), x1, Y(k as number), { color: k === 1 / 3 || k === 2 / 3 ? ink.orange : ink.line, w: 1.4, dash: k === 1 / 3 || k === 2 / 3 ? [6, 5] : [] }); p.text(s as string, x0 - 10, Y(k as number), { align: 'right', size: 15 }); });
    const a: [number, number][] = [], b: [number, number][] = []; for (let x = x0; x <= x1; x += 1.5) { const s = now + ((x - x1) / (x1 - x0)) * span; a.push([x, Y(u(s))]); b.push([x, 265 - (on(s) ? 48 : 0)]); } p.curve(a, { color: ink.minus, w: 3 }); p.curve(b, { color: ink.green, w: 3 }); p.text('OUT', x0 - 10, 242, { align: 'right', size: 15, bold: true, color: ink.green }); p.text('კონდენსატორი', x0 + 6, 14, { align: 'left', size: 14, color: ink.minus }); p.ball(x1, Y(u(now)), 6, ink.minus); if (on(now)) p.glow(x1, 217, 24, '#ff9d6b', 0.9);
    p.text(on(now) ? 'კონდენსატორი R₁ და R₂ რეზისტორებით იმუხტება' : 'კონდენსატორი R₂ რეზისტორით განიმუხტება', 350, 288, { size: 15 });
  }} note={(v) => { const q = timer(v.a * 1e3, v.b * 1e3, 1e-5); return `კონდენსატორი 10 µF-ია. გამოსავალი ${eng(q.high, 's')} ჩართულია და ${eng(q.low, 's')} გამორთული, ამიტომ სიხშირე ${eng(1 / (q.high + q.low), 'Hz')}-ია.`; }} />;

export const squareSum = (x: number, n: number) => { let s = 0; for (let k = 1; k <= n; k++) s += (4 / Math.PI) * (Math.sin((2 * k - 1) * x) / (2 * k - 1)); return s; };
export const HarmonicsFig = () => <Figure h={280} label="მართკუთხა სიგნალი სინუსოიდების ჯამად" knobs={[{ key: 'n', label: 'რამდენ სინუსოიდას ვკრებთ', min: 1, max: 12, def: 3, step: 1 }]}
  draw={(p, t, v) => {
    const n = Math.round(v.n), ph = t * 0.9, Y = (y: number) => 110 - y * 62, pts: [number, number][] = [], one: [number, number][][] = Array.from({ length: Math.min(n, 3) }, () => []);
    for (let x = 20; x <= 370; x += 1.5) { const a = (x / 350) * 4 * Math.PI - ph; pts.push([x, Y(squareSum(a, n))]); one.forEach((l, k) => l.push([x, Y((4 / Math.PI) * (Math.sin((2 * k + 1) * a) / (2 * k + 1)))])); } p.line(20, Y(0), 370, Y(0), { color: ink.line }); one.forEach((l, k) => p.curve(l, { color: [ink.plus, ink.minus, ink.purple][k], w: 1.3, alpha: 0.6 })); p.curve(pts, { color: ink.green, w: 3 }); p.text('სიგნალი დროში', 195, 225, { size: 15 });
    p.line(410, 195, 625, 195, { w: 2 }); for (let k = 0; k < 12; k++) { const h = (150 * (k < n ? 1 : 0)) / (2 * k + 1), x = 420 + k * 17; p.rect(x - 5, 195 - h, 10, h, [ink.plus, ink.minus, ink.purple][k] ?? ink.green, undefined, 2); if (k % 2 === 0) p.text(String(2 * k + 1), x, 209, { size: 13 }); } p.text('სპექტრი: რომელი სიხშირეებია', 517, 232, { size: 15 });
  }} note={(v) => `იკრიბება 1, 3, 5… ნომრის ${Math.round(v.n)} სინუსოიდა. რაც მეტია მათი რაოდენობა, ჯამი მით უფრო ჰგავს მართკუთხა სიგნალს.`} />;

export const PhaseFig = () => <Figure h={270} label="ძაბვისა და დენის ფაზები" knobs={[{ key: 'k', label: 'კომპონენტი', min: 0, max: 2, def: 0, options: ['რეზისტორი', 'კონდენსატორი', 'კოჭა'] }, { key: 'r', label: 'დანაკარგის წინაღობა', min: 0, max: 1, def: 0, step: 0.05, show: (x) => `${Math.round(x * 100)}% რეაქტიულის` }]}
  draw={(p, t, v) => {
    const k = Math.round(v.k), ideal = Math.atan2(1, v.r), phi = k === 0 ? 0 : k === 1 ? ideal : -ideal, f = p.ease('f', phi), w = t * 2.2, U: [number, number][] = [], I: [number, number][] = []; for (let x = 20; x <= 400; x += 2) { const a = (x / 380) * 3.4 * Math.PI - w; U.push([x, 130 - 72 * Math.sin(-a)]); I.push([x, 130 - 52 * Math.sin(-a + f)]); }
    p.line(20, 130, 400, 130, { color: ink.line }); p.curve(U, { color: ink.plus, w: 3 }); p.curve(I, { color: ink.minus, w: 3 }); p.text('ძაბვა', 60, 30, { color: ink.plus, bold: true, size: 16 }); p.text('დენი', 130, 30, { color: ink.minus, bold: true, size: 16 });
    p.ring(525, 130, 85, 85, { color: ink.line, w: 1.5 }); const a = -(w - Math.PI / 2) * 0.35; p.arrow(525, 130, 525 + 82 * Math.cos(a), 130 + 82 * Math.sin(a), { color: ink.plus, w: 4 }); p.arrow(525, 130, 525 + 62 * Math.cos(a - f), 130 + 62 * Math.sin(a - f), { color: ink.minus, w: 4 }); p.text(`${Math.round((Math.abs(f) * 180) / Math.PI)}°`, 525, 240, { size: 19, bold: true, color: ink.text });
  }} note={(v) => (Math.round(v.k) === 0 ? 'რეზისტორში ძაბვა და დენი ერთდროულად იცვლება.' : `${Math.round(v.k) === 1 ? 'კონდენსატორში დენი ძაბვას უსწრებს' : 'კოჭაში დენი ძაბვას ჩამორჩება'}. დანაკარგის გარეშე კუთხე 90°-ია, დანაკარგი კი მას ამცირებს.`)} />;

export const SpreadFig = () => <Figure h={270} label="რეზისტორების განაწილება ტოლერანსის ფარგლებში" knobs={[{ key: 't', label: 'ტოლერანსი', min: 0, max: 3, def: 2, options: ['±1%', '±2%', '±5%', '±10%'] }]}
  draw={(p, t, v) => {
    const tol = [1, 2, 5, 10][Math.round(v.t)], n = Math.min(420, Math.floor((t % 16) * 34)), bins = 44, count = new Array(bins).fill(0), X = (r: number) => 320 + ((r - 1000) / 110) * 280; let last = 0;
    for (let i = 0; i < n; i++) { let z = 0; for (let k = 0; k < 6; k++) z += rnd(i * 7 + k * 131 + tol) - 0.5; const r = 1000 + 10 * tol * Math.max(-1, Math.min(1, z / 2)); count[Math.min(bins - 1, Math.floor(((r - 890) / 220) * bins))]++; last = r; }
    const top = Math.max(18, ...count); count.forEach((c, i) => { const x = X(890 + (i / bins) * 220); p.rect(x + 1, 205 - (c / top) * 165, 560 / bins - 2, (c / top) * 165, ink.green, undefined, 1); }); p.line(40, 205, 600, 205, { w: 2 }); [900, 950, 1000, 1050, 1100].forEach((r) => p.text(String(r), X(r), 222, { size: 14 })); for (const s of [-1, 1]) p.line(X(1000 + s * 10 * tol), 25, X(1000 + s * 10 * tol), 205, { color: ink.plus, w: 2, dash: [6, 5] }); if (n && n < 420) p.ball(X(last), 14 + ((t * 5) % 1) * 20, 6, ink.orange); p.text(`გაზომილია ${n} რეზისტორი, ნომინალი 1000 Ω`, 320, 250, { size: 15 });
  }} note="წითელი ხაზები ტოლერანსის ზღვრებია. ეგზემპლარების უმეტესობა ნომინალთან ახლოსაა, ზღვართან კი იშვიათად ხვდება." />;

export const left = (q: number) => { const x = [0, 5, 10, 25, 50, 75, 90, 100], y = [0.75, 0.98, 1.05, 1.15, 1.25, 1.35, 1.42, 1.5]; let k = 1; while (k < 7 && x[k] < q) k++; return y[k - 1] + ((y[k] - y[k - 1]) * (q - x[k - 1])) / (x[k] - x[k - 1]); };
export const DrainFig = () => <Figure h={270} label="ტუტე ელემენტის დაცლის მრუდი" knobs={[{ key: 'i', label: 'დენი', min: 10, max: 500, def: 100, step: 10, show: (x) => `${x} mA` }]}
  draw={(p, _, v) => {
    const q = 100 - (p.acc('q', v.i / 12) % 104), s = Math.max(0, q), X = (c: number) => 70 + (100 - c) * 3.9, Y = (u: number) => 215 - (u - 0.6) * 190, pts: [number, number][] = []; for (let c = 100; c >= 0; c -= 2) pts.push([X(c), Y(left(c))]); p.line(70, 215, 470, 215, { w: 2 }); p.line(70, 215, 70, 30, { w: 2 }); [0.8, 1, 1.2, 1.4].forEach((u) => { p.text(`${u} V`, 62, Y(u), { align: 'right', size: 14 }); p.line(70, Y(u), 460, Y(u), { color: ink.line, w: 1 }); }); p.curve(pts, { color: ink.minus, w: 3 }); p.ball(X(s), Y(left(s)), 8, ink.orange); p.text('გახარჯული მუხტი', 265, 238, { size: 15 });
    p.rect(520, 60, 70, 140, '#fff', ink.text, 8, 3); p.rect(543, 50, 24, 10, ink.text); const h = (s / 100) * 130; p.rect(525, 195 - h, 60, h, s > 25 ? ink.green : s > 10 ? ink.orange : ink.plus, undefined, 4); p.text(`${Math.round(s)}%`, 555, 130, { size: 20, bold: true, color: ink.text }); p.text(`${left(s).toFixed(2)} V`, 555, 222, { size: 17, bold: true, color: ink.text });
  }} note={(v) => `2500 mAh ტევადობის ელემენტი ${Math.round(v.i)} mA დენით დაახლოებით ${eng(2500 / v.i, '').trim()} საათს იმუშავებს. ძაბვა ჯერ სწრაფად ეცემა, შემდეგ ნელა მცირდება, ბოლოს კი ისევ სწრაფად ეცემა.`} />;

export const WarmFig = () => <Figure h={270} label="დიოდის მახასიათებელი სხვადასხვა ტემპერატურაზე" knobs={[{ key: 't', label: 'ტემპერატურა', min: -40, max: 125, def: 27, step: 1, show: (x) => `${Math.round(x)} °C` }]}
  draw={(p, _, v) => {
    const X = (u: number) => 70 + u * 560, Y = (i: number) => 220 - i * 9, curve = (T: number) => { const pts: [number, number][] = [], shift = -2e-3 * (T - 27), n = 0.045 * ((T + 273) / 300); for (let u = 0; u < 0.98; u += 0.004) { const i = 10 * Math.exp((u - 0.68 - shift) / n); if (i > 21) break; pts.push([X(u), Y(i)]); } return pts; }, T = p.ease('T', v.t), U = 0.68 - 2e-3 * (T - 27);
    p.line(70, 220, 630, 220, { w: 2 }); p.line(70, 220, 70, 20, { w: 2 }); [0.2, 0.4, 0.6, 0.8].forEach((u) => p.text(`${u} V`, X(u), 238, { size: 14 })); p.text('10 mA', 62, Y(10), { align: 'right', size: 14 }); p.line(70, Y(10), 600, Y(10), { color: ink.line, dash: [5, 5], w: 1.5 }); p.curve(curve(27), { color: ink.grey, w: 2, dash: [6, 5] }); p.curve(curve(T), { color: T > 27 ? ink.plus : ink.minus, w: 3.4 }); p.ball(X(U), Y(10), 7, ink.orange); p.text(`${U.toFixed(2)} V`, X(U) + 14, Y(10) - 16, { align: 'left', size: 17, bold: true, color: ink.text });
  }} note="წყვეტილი მრუდი 27 °C-ს შეესაბამება. ყოველ გრადუსზე იმავე დენისთვის საჭირო ძაბვა დაახლოებით 2 mV-ით მცირდება." />;
