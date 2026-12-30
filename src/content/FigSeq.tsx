import { Figure, ink, type Pen } from '../ui/Figure';
import { flips } from '../engine/simulation';

const COLORS = [ink.plus, ink.minus, ink.green, ink.purple];
const lamp = (p: Pen, x: number, y: number, on: boolean, r = 15) => { if (on) p.glow(x, y, r * 2.3, '#ff9d6b', 0.8); p.ball(x, y, r, on ? ink.plus : '#d5dcd9'); p.text(on ? '1' : '0', x, y + 1, { size: r + 2, bold: true, color: on ? '#fff' : ink.soft }); };
/** საფეხურებიანი ხაზი: at(t) ბიტია t მომენტში, x0-დან x1-მდე [t0, t1] დრო ეტევა. */
export const trace = (p: Pen, name: string, y: number, at: (t: number) => number, [x0, x1]: [number, number], [t0, t1]: [number, number], color: string, till = t1) => { p.text(name, x0 - 12, y - 14, { align: 'right', size: 15, bold: true, color }); p.line(x0, y + 4, x1, y + 4, { color: ink.line, w: 1 }); const pts: [number, number][] = []; let was = -1; for (let x = x0; x <= x1; x += 0.5) { const t = t0 + ((x - x0) / (x1 - x0)) * (t1 - t0); if (t > till) break; const v = at(t); if (was >= 0 && v !== was) pts.push([x, y - was * 30]); pts.push([x, y - v * 30]); was = v; } p.curve(pts, { color, w: 3 }); };

/** კონტაქტის ვიბრაცია დაჭერისას: 10 ms-ზე ღილაკს აჭერენ. */
const MS = [0, 5, 10, 20];
export const pressEdges = (ms: number) => (ms ? 1 + flips(ms, 1).length / 2 : 1);
export const BounceFig = () => <Figure h={280} label="კონტაქტის ვიბრაცია და ლაჩი" knobs={[{ key: 'b', label: 'რამდენ ხანს გრძელდება ვიბრაცია', min: 0, max: 3, def: 2, options: MS.map((x) => `${x} ms`) }]}
  draw={(p, t, v) => {
    const ms = MS[Math.round(v.b)], f = flips(ms, 1), raw = (q: number) => (q < 10 ? 0 : f.filter((x) => q - 10 >= x).length % 2 && ms ? 0 : 1), clean = (q: number) => (q >= 10 ? 1 : 0), now = Math.min(60, ((t * 14) % 80)), X: [number, number] = [150, 520], n = (at: (q: number) => number) => { let c = 0, w = 0; for (let q = 0; q <= now; q += 0.05) { const z = at(q); if (z && !w) c++; w = z; } return c; };
    trace(p, 'კონტაქტი', 82, raw, X, [0, 60], ink.plus, now); trace(p, 'ლაჩი', 178, clean, X, [0, 60], ink.green, now); for (let q = 0; q <= 60; q += 10) { const x = 150 + q * (370 / 60); p.line(x, 205, x, 212, { w: 1.5 }); p.text(`${q}`, x, 224, { size: 13 }); } p.line(150, 205, 520, 205, { w: 1.5 }); p.text('ms', 546, 224, { size: 13 });
    const hx = 150 + 10 * (370 / 60); p.line(hx, 24, hx, 205, { color: ink.orange, w: 1.4, dash: [5, 5] }); p.text('დაჭერა', hx, 14, { size: 14, color: ink.orange }); p.text('დათვლილი', 585, 22, { size: 14 }); p.text('დაჭერა', 585, 38, { size: 14 }); p.text(String(n(raw)), 585, 72, { size: 32, bold: true, color: ink.plus }); p.text(String(n(clean)), 585, 166, { size: 32, bold: true, color: ink.green }); p.text(now >= 60 ? 'ღილაკს მხოლოდ ერთხელ დააჭირეს' : ' ', 335, 256, { size: 15 });
  }} note="ლაჩი პირველივე შეხებაზე გადაირთვება. შემდეგი წყვეტები მას ვეღარ ცვლის, რადგან ორივე შესავალზე 1-ის დროს ის ბოლო მნიშვნელობას ინახავს." />;

/** დაყენებისა და დაყოვნების დრო: D ფრონტის მიმართ dt ნანოწამით იცვლება. */
export const SETUP = 20, HOLD = 3;
export const captured = (dt: number) => (dt <= -SETUP ? 1 : dt >= HOLD ? 0 : undefined);
export const SetupFig = () => <Figure h={270} label="დაყენების და დაყოვნების დრო" knobs={[{ key: 'd', label: 'როდის იცვლება D ფრონტის მიმართ', min: -60, max: 40, def: -40, step: 1, show: (x) => (x ? `${Math.abs(x)} ns-ით ${x < 0 ? 'ადრე' : 'გვიან'}` : 'ზუსტად ფრონტზე') }]}
  draw={(p, t, v) => {
    const d = Math.round(v.d), X: [number, number] = [90, 610], T: [number, number] = [-80, 80], at = (q: number) => 90 + ((q + 80) / 160) * 520, r = captured(d);
    p.shape([[at(-SETUP), 20], [at(0), 20], [at(0), 226], [at(-SETUP), 226]], ink.orange, 0.2); p.shape([[at(0), 20], [at(HOLD), 20], [at(HOLD), 226], [at(0), 226]], ink.purple, 0.35); p.text('დაყენების დრო', at(-SETUP) - 6, 242, { size: 14, color: ink.orange, align: 'right' }); p.text('დაყოვნების დრო', at(HOLD) + 6, 242, { size: 14, color: ink.purple, align: 'left' });
    trace(p, 'D', 70, (q) => (q >= d ? 1 : 0), X, T, ink.minus); trace(p, 'CLK', 145, (q) => (q >= 0 ? 1 : 0), X, T, ink.orange); trace(p, 'Q', 220, (q) => (q < 14 ? 0 : r ?? (q > 60 ? 0.5 : 0.5 + 0.2 * Math.sin(q * 0.9 + t * 9))), X, T, r === undefined ? ink.plus : ink.green); if (r === undefined) p.text('?', at(72), 186, { size: 26, bold: true, color: ink.plus });
  }} note={(v) => { const r = captured(Math.round(v.d)); return r === 1 ? 'D დროულად დამყარდა, ამიტომ ტრიგერმა 1 დაიმახსოვრა.' : r === 0 ? 'D ფრონტის შემდეგ შეიცვალა. ტრიგერმა ძველი მნიშვნელობა, 0, დაიმახსოვრა.' : 'D აკრძალულ მონაკვეთში იცვლება. გამოსავალი შეიძლება ცოტა ხნით 0-სა და 1-ს შორის გაჩერდეს, შემდეგ კი შემთხვევით ერთ-ერთი აირჩიოს.'; }} />;

/** წრიული და ჯონსონის მთვლელი ოთხ ტრიგერზე. */
export const ringState = (k: number, johnson: boolean) => { let s = johnson ? [0, 0, 0, 0] : [1, 0, 0, 0]; for (let i = 0; i < k; i++) s = [johnson ? 1 - s[3] : s[3], ...s.slice(0, 3)]; return s; };
export const RingFig = () => <Figure h={290} label="წრედ შეკრული წანაცვლების რეგისტრი" knobs={[{ key: 'j', label: 'რა ბრუნდება დასაწყისში', min: 0, max: 1, def: 0, options: ['ბოლო ბიტი', 'ბოლო ბიტის ინვერსია'] }]}
  draw={(p, t, v) => {
    const j = Math.round(v.j) === 1, n = j ? 8 : 4, k = Math.floor(t * 1.1) % n, s = ringState(k, j), X = (i: number) => 130 + i * 110; p.curve([[X(3) + 34, 80], [600, 80], [600, 150], [60, 150], [60, 80], [X(0) - 34, 80]], { color: j ? ink.orange : ink.text, w: 2.6 }); p.arrow(80, 80, X(0) - 34, 80, { color: j ? ink.orange : ink.text, w: 2.6 });
    if (j) { p.shape([[352, 134], [352, 166], [322, 150]], '#fff'); p.curve([[352, 134], [352, 166], [322, 150], [352, 134]], { color: ink.orange, w: 2.6 }); p.ring(316, 150, 5, 5, { color: ink.orange, w: 2.4 }); }
    s.forEach((b, i) => { p.rect(X(i) - 34, 48, 68, 64, '#fff', ink.text, 8); lamp(p, X(i), 80, !!b, 18); p.text(`Q${i}`, X(i), 30, { size: 15, bold: true, color: ink.text }); if (i) p.arrow(X(i - 1) + 35, 80, X(i) - 35, 80, { w: 2.4 }); });
    const w = Math.min(120, 560 / n); for (let q = 0; q < n; q++) { const x = 320 + (q - (n - 1) / 2) * w; p.rect(x - w / 2 + 4, 196, w - 8, 34, q === k ? ink.green : ink.pale, undefined, 6); p.text(ringState(q, j).join(''), x, 214, { size: 17, bold: true, color: q === k ? '#fff' : ink.text }); } p.text(`${n} მდგომარეობა`, 320, 258, { size: 16 });
  }} note={(v) => (Math.round(v.j) ? 'ჯონსონის მთვლელში ჯერ ერთიანები შემოდის ერთმანეთის მიყოლებით, შემდეგ კი ნულები. ოთხი ტრიგერი რვა მდგომარეობას იძლევა და ყოველ ნაბიჯზე მხოლოდ ერთი ბიტი იცვლება.' : 'წრიულ მთვლელში ერთადერთი ერთიანი წრეზე მოძრაობს, ამიტომ ოთხ ტრიგერს ოთხი მდგომარეობა აქვს.')} />;

/** 7-დან 8-ზე გადასვლა: რიგით მთვლელში ბიტები ერთმანეთის მიყოლებით იცვლება. */
export const rippleStep = (ns: number, sync: boolean) => [0, 1, 2, 3].reduce((s, i) => s | ((ns >= (sync ? 20 : 20 * (i + 1)) ? (i === 3 ? 1 : 0) : i === 3 ? 0 : 1) << i), 0);
export const RippleCountFig = () => <Figure h={300} label="მთვლელი 7-დან 8-ზე გადადის" knobs={[{ key: 's', label: 'მთვლელი', min: 0, max: 1, def: 0, options: ['რიგითი', 'სინქრონული'] }]}
  draw={(p, t, v) => {
    const sync = Math.round(v.s) === 1, now = Math.min(120, (t * 16) % 150), n = rippleStep(now, sync), X: [number, number] = [90, 470], at = (q: number) => 90 + (q / 120) * 380; trace(p, 'CLK', 44, (q) => (q > 60 ? 0 : 1), X, [0, 120], ink.orange, now); for (let i = 0; i < 4; i++) trace(p, ['QA', 'QB', 'QC', 'QD'][i], 98 + i * 50, (q) => (rippleStep(q, sync) >> i) & 1, X, [0, 120], COLORS[i], now);
    for (let q = 0; q <= 120; q += 20) p.text(String(q), at(q), 272, { size: 13 }); p.text('ns', 494, 272, { size: 13 }); p.line(at(now), 10, at(now), 258, { color: ink.text, w: 1.3, dash: [4, 4] }); p.text('გამოსავალზე წერია', 562, 90, { size: 14 }); p.text(String(n), 562, 138, { size: 54, bold: true, color: n === 7 || n === 8 ? ink.green : ink.plus }); p.text(n === 7 ? 'ძველი რიცხვი' : n === 8 ? 'ახალი რიცხვი' : 'ყალბი რიცხვი', 562, 184, { size: 15, color: n === 7 || n === 8 ? ink.green : ink.plus });
  }} note={(v) => (Math.round(v.s) ? 'ყველა ტრიგერი ერთსა და იმავე ფრონტს ხედავს, ამიტომ 7-ის შემდეგ პირდაპირ 8 ჩნდება.' : 'ყოველი ტრიგერი წინას 20 ns-ის დაგვიანებით მიჰყვება. 7-სა და 8-ს შორის გამოსავალზე ცოტა ხნით 6, 4 და 0 იწერება.')} />;
