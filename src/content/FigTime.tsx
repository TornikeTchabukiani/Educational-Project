import { eng } from '../model/library';
import { Figure, ink } from '../ui/Figure';
import { trace } from './FigSeq';

/** 74HC14-ის გადართვის ზღვრები კვების ძაბვის ნაწილად და მათგან მიღებული პერიოდი RC-ს ერთეულებში. */
export const LOW = 0.32, HIGH = 0.55;
export const schmittPeriod = (r: number, c: number) => r * c * Math.log((HIGH * (1 - LOW)) / (LOW * (1 - HIGH)));
const CAPS = [1e-6, 1e-5, 4.7e-5];
export const SchmittFig = () => <Figure h={300} label="მულტივიბრატორი შმიტის ინვერტორით" knobs={[{ key: 'r', label: 'რეზისტორი', min: 10, max: 220, def: 100, step: 10, show: (x) => `${x} kΩ` }, { key: 'c', label: 'კონდენსატორი', min: 0, max: 2, def: 1, options: CAPS.map((x) => eng(x, 'F')) }]}
  draw={(p, t, v) => {
    const rc = v.r * 1e3 * CAPS[Math.round(v.c)], up = rc * Math.log((1 - LOW) / (1 - HIGH)), T = schmittPeriod(v.r * 1e3, CAPS[Math.round(v.c)]), span = 6, x0 = 92, x1 = 610, z = (s: number) => ((s % T) + T) % T, on = (s: number) => z(s) < up, u = (s: number) => (on(s) ? 1 - (1 - LOW) * Math.exp(-z(s) / rc) : HIGH * Math.exp(-(z(s) - up) / rc)), Y = (k: number) => 176 - k * 146, now = t * 0.8;
    ([[0, '0'], [LOW, 'დაბალი ზღვარი'], [HIGH, 'მაღალი ზღვარი'], [1, '5 V']] as const).forEach(([k, s]) => { const lim = k === LOW || k === HIGH; p.line(x0, Y(k), x1, Y(k), { color: lim ? ink.orange : ink.line, w: 1.4, dash: lim ? [6, 5] : [] }); if (!lim) p.text(s, x0 - 10, Y(k), { align: 'right', size: 14 }); else p.text(`${(k * 5).toFixed(1)} V`, x0 - 10, Y(k), { align: 'right', size: 14, color: ink.orange }); });
    const a: [number, number][] = [], b: [number, number][] = []; for (let x = x0; x <= x1; x += T < 0.2 ? 0.25 : 1) { const s = now + ((x - x1) / (x1 - x0)) * span; a.push([x, Y(u(s))]); b.push([x, 268 - (on(s) ? 46 : 0)]); }
    p.curve(a, { color: ink.minus, w: 2.6 }); p.curve(b, { color: ink.green, w: 2.6 }); p.text('გამოსავალი', x0 + 6, 206, { align: 'left', size: 14, color: ink.green }); p.text('კონდენსატორის ძაბვა', x0 + 6, 14, { align: 'left', size: 14, color: ink.minus }); p.ball(x1, Y(u(now)), 6, ink.minus); if (on(now)) p.glow(x1, 222, 22, '#ff9d6b', 0.9);
  }} note={(v) => { const T = schmittPeriod(v.r * 1e3, CAPS[Math.round(v.c)]); return `ერთი პერიოდი ${eng(T, 's')}-ია, ხოლო სიხშირე ${eng(1 / T, 'Hz')}. კონდენსატორი ყოველთვის ორ ზღვარს შორის მოძრაობს, რეზისტორი და ტევადობა მხოლოდ სიჩქარეს ცვლის.`; }} />;

/** კვარცის პატარა კამერტონი: რხევის ამპლიტუდა მიწოდებული სიხშირის მიხედვით. */
export const F0 = 32768, QUALITY = 20000;
export const forkAmp = (df: number) => 1 / Math.hypot(1, (2 * QUALITY * df) / F0);
export const ForkFig = () => <Figure h={300} label="კვარცის კამერტონი" knobs={[{ key: 'f', label: 'მიწოდებული სიხშირე', min: -8, max: 8, def: -5, step: 0.5, show: (x) => `${(F0 + x).toLocaleString('ka').replace(/[ ,]/g, ' ')} Hz` }]}
  draw={(p, t, v) => {
    const a = p.ease('a', forkAmp(v.f)), w = Math.sin(t * 9), bend = 26 * a * w, X = 150, prong = (s: 1 | -1) => { const pts: [number, number][] = [], back: [number, number][] = []; for (let y = 0; y <= 150; y += 6) { const d = s * bend * (y / 150) ** 2; pts.push([X + s * 14 + d, 200 - y]); back.push([X + s * 40 + d, 200 - y]); } p.shape([...pts, ...back.reverse()], '#dfeaf2', 1); p.curve([...pts, ...back, pts[0]], { color: ink.minus, w: 2 }); };
    prong(1); prong(-1); p.rect(X - 40, 198, 80, 44, '#dfeaf2', ink.minus, 6); p.line(X - 18, 242, X - 18, 268, { color: ink.copper, w: 4 }); p.line(X + 18, 242, X + 18, 268, { color: ink.copper, w: 4 }); const sign = Math.sin(t * 9 + 1.5) > 0; p.text(sign ? '+' : '−', X - 18, 282, { size: 20, bold: true, color: sign ? ink.plus : ink.minus }); p.text(sign ? '−' : '+', X + 18, 282, { size: 20, bold: true, color: sign ? ink.minus : ink.plus });
    const GX = (d: number) => 450 + d * 19, GY = (k: number) => 220 - k * 170, c: [number, number][] = []; for (let d = -8; d <= 8; d += 0.05) c.push([GX(d), GY(forkAmp(d))]); p.line(290, 220, 612, 220, { w: 2 }); p.curve(c, { color: ink.green, w: 3 }); p.ball(GX(v.f), GY(forkAmp(v.f)), 7, ink.orange); p.line(GX(0), 220, GX(0), 40, { color: ink.line, dash: [5, 5], w: 1.4 }); p.text('32 768 Hz', GX(0), 238, { size: 14, bold: true, color: ink.text }); p.text('−8 Hz', GX(-8), 238, { size: 13 }); p.text('+8 Hz', GX(8), 238, { size: 13 }); p.text('რხევის ამპლიტუდა', 450, 24, { size: 14, color: ink.green });
  }} note={(v) => (Math.abs(v.f) < 0.6 ? 'მიწოდებული სიხშირე კამერტონის საკუთარ სიხშირეს ემთხვევა. ეს რეზონანსია და კვარცი უდიდესი ამპლიტუდით ირხევა.' : `სიხშირე საკუთარი სიხშირისგან მხოლოდ ${Math.abs(v.f)} Hz-ით განსხვავდება, რხევა კი უკვე ${(1 / forkAmp(v.f)).toFixed(1)}-ჯერ უფრო სუსტია. ამიტომ წრედი სხვა სიხშირეზე უბრალოდ ვერ იმუშავებს.`)} />;

/** გენერატორის ცდომილება: რამდენი წამით აირევა საათი ერთ დღეში. */
export const CLOCKS = [{ name: 'RC', err: 0.02 }, { name: 'კერამიკული', err: 0.003 }, { name: 'კვარცის', err: 2e-5 }];
export const drift = (kind: number, days: number) => CLOCKS[kind].err * 86400 * days;
const span = (s: number) => (s < 60 ? `${s < 10 ? s.toFixed(1) : Math.round(s)} წამით` : s < 5400 ? `${Math.round(s / 60)} წუთით` : `${(s / 3600).toFixed(1)} საათით`);
export const ClockFig = () => <Figure h={270} label="რამდენად აირევა საათი" knobs={[{ key: 'k', label: 'გენერატორი', min: 0, max: 2, def: 0, options: CLOCKS.map((x) => x.name) }, { key: 'd', label: 'რამდენი დღე გავიდა', min: 1, max: 30, def: 1, step: 1 }]}
  draw={(p, t, v) => {
    const off = p.ease('o', drift(Math.round(v.k), v.d)), face = (cx: number, s: number, name: string, color: string) => { p.ring(cx, 125, 92, 92, { color: ink.text, w: 4 }); for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; p.line(cx + 80 * Math.sin(a), 125 - 80 * Math.cos(a), cx + 87 * Math.sin(a), 125 - 87 * Math.cos(a), { w: i % 3 ? 2 : 4 }); } const hand = (turn: number, l: number, w: number, c: string) => p.line(cx, 125, cx + l * Math.sin(turn * 2 * Math.PI), 125 - l * Math.cos(turn * 2 * Math.PI), { w, color: c }); hand(s / 43200, 46, 6, ink.text); hand(s / 3600, 68, 4, ink.text); hand(Math.floor(s) / 60, 74, 1.8, ink.plus); p.ball(cx, 125, 5, ink.text); p.text(name, cx, 242, { size: 16, bold: true, color }); };
    const base = 10 * 3600 + 8 * 60 + (t % 3600); face(180, base, 'ნამდვილი დრო', ink.green); face(460, base + off, 'ჩვენი საათი', ink.minus);
  }} note={(v) => { const k = Math.round(v.k), c = CLOCKS[k]; return `${c.name} გენერატორის ტიპური ცდომილება ${c.err >= 1e-3 ? `${(c.err * 100).toFixed(1)}%-ია` : `${(c.err * 1e6).toFixed(0)} მემილიონედია`}. საათი ${Math.round(v.d)} დღეში ${span(drift(k, v.d))} აირევა.`; }} />;

/** მონოსტაბილური ტაიმერი: იმპულსი ღილაკის დაჭერიდან იწყება. */
export const pulse = (r: number, c: number) => Math.log(3) * r * c;
export const MonoFig = () => <Figure h={300} label="ერთჯერადი იმპულსი" knobs={[{ key: 'r', label: 'რეზისტორი', min: 10, max: 220, def: 100, step: 10, show: (x) => `${x} kΩ` }, { key: 'c', label: 'კონდენსატორი', min: 10, max: 100, def: 47, step: 1, show: (x) => `${x} µF` }]}
  draw={(p, t, v) => {
    const rc = v.r * 1e3 * v.c * 1e-6, T = pulse(v.r * 1e3, v.c * 1e-6), all = Math.max(4, T * 1.5 + 1), X: [number, number] = [120, 600], at = (s: number) => 120 + (s / all) * 480, now = Math.min(all, (t % 9) * (all / 7)), Y = (k: number) => 190 - k * 108;
    trace(p, 'ღილაკი', 54, (s) => (s > 0.8 && s < 1.05 ? 0 : 1), X, [0, all], ink.orange, now); p.line(120, Y(2 / 3), 600, Y(2 / 3), { color: ink.orange, w: 1.4, dash: [6, 5] }); p.text('2U/3', 110, Y(2 / 3), { align: 'right', size: 14, color: ink.orange }); p.line(120, Y(0), 600, Y(0), { color: ink.line, w: 1 }); p.text('კონდენსატორი', 108, Y(0) - 14, { align: 'right', size: 13, bold: true, color: ink.minus });
    const pts: [number, number][] = []; for (let s = 0; s <= now; s += all / 600) pts.push([at(s), Y(s < 0.8 || s > 0.8 + T ? 0 : 1 - Math.exp(-(s - 0.8) / rc))]); p.curve(pts, { color: ink.minus, w: 3 }); trace(p, 'OUT', 266, (s) => (s >= 0.8 && s <= 0.8 + T ? 1 : 0), X, [0, all], ink.green, now); if (now >= 0.8 && now <= 0.8 + T) p.glow(at(now), 236, 22, '#ff9d6b', 0.9);
  }} note={(v) => `ღილაკს მხოლოდ წამით დავაჭირეთ, გამოსავალი კი ${eng(pulse(v.r * 1e3, v.c * 1e-6), 's')} ჩართული დარჩა. ამ დროს მხოლოდ რეზისტორი და კონდენსატორი განსაზღვრავს.`} />;

/** აწონილი გარდამქმნელი, რომლის უფროსი ბიტის რეზისტორი არაზუსტია. */
export const weighted = (n: number, err: number) => ((n & 7) + (n & 8 ? 8 / (1 + err / 100) : 0)) * (5 / 16);
export const TolFig = () => <Figure h={290} still label="უფროსი ბიტის ცდომილება" knobs={[{ key: 'e', label: 'უფროსი ბიტის რეზისტორის გადახრა', min: -20, max: 20, def: 15, step: 1, show: (x) => `${x > 0 ? '+' : ''}${x}%` }]}
  draw={(p, _, v) => {
    const X = (n: number) => 70 + n * 33.5, Y = (u: number) => 240 - u * 36, step = (e: number) => { const c: [number, number][] = []; for (let n = 0; n < 16; n++) c.push([X(n), Y(weighted(n, e))], [X(n + 1), Y(weighted(n, e))]); return c; }; for (let u = 0; u <= 6; u++) { p.line(70, Y(u), 606, Y(u), { color: ink.line, w: 1 }); p.text(`${u} V`, 60, Y(u), { align: 'right', size: 13 }); }
    p.curve(step(0), { color: '#aab8b2', w: 2, dash: [5, 4] }); p.curve(step(v.e), { color: weighted(8, v.e) <= weighted(7, v.e) ? ink.plus : ink.green, w: 3 }); for (let n = 0; n < 16; n++) p.text(String(n), X(n + 0.5), 256, { size: 13, bold: n === 7 || n === 8, color: n === 7 || n === 8 ? ink.text : ink.soft }); p.text('შესავალზე ჩაწერილი რიცხვი', 338, 278, { size: 14 });
  }} note={(v) => { const d = weighted(8, v.e) - weighted(7, v.e); return d <= 0 ? `7-დან 8-ზე გადასვლისას ძაბვა ${eng(-d, 'V')}-ით შემცირდა, თუმცა რიცხვი გაიზარდა. ასეთი გარდამქმნელი არ გამოდგება.` : `7-დან 8-ზე გადასვლისას ძაბვა ${eng(d, 'V')}-ით იზრდება, ხოლო უნდა იზრდებოდეს ${eng(5 / 16, 'V')}-ით.`; }} />;

/** ანალოგურ-ციფრული გარდაქმნის სამი გზა ოთხ ბიტზე: საცდელი ძაბვა ყოველ ნაბიჯზე. */
export const tries = (kind: number, n: number): number[] => (kind === 0 ? [n] : kind === 1 ? Array.from({ length: n + 1 }, (_, i) => i) : [8, 4, 2, 1].reduce<{ code: number; list: number[] }>((s, b) => { const q = s.code | b; return { code: q <= n ? q : s.code, list: [...s.list, q] }; }, { code: 0, list: [] }).list);
export const AdcFig = () => <Figure h={300} label="გარდაქმნის სამი გზა" knobs={[{ key: 'k', label: 'გარდამქმნელი', min: 0, max: 2, def: 2, options: ['პარალელური', 'მთვლელით', 'თანდათანობითი'] }, { key: 'u', label: 'გასაზომი ძაბვა', min: 0.1, max: 4.9, def: 3.3, step: 0.1, show: (x) => `${x.toFixed(1)} V` }]}
  draw={(p, t, v) => {
    const kind = Math.round(v.k), n = Math.min(15, Math.floor((v.u / 5) * 16)), list = tries(kind, n), go = Math.min(list.length, Math.floor((t * (kind === 1 ? 3 : 1.3)) % (list.length + 4)) + 1), X = (i: number) => 80 + i * 32, Y = (u: number) => 230 - u * 40;
    for (let u = 0; u <= 5; u++) { p.line(80, Y(u), 606, Y(u), { color: ink.line, w: 1 }); p.text(`${u} V`, 70, Y(u), { align: 'right', size: 13 }); } p.line(80, Y(v.u), 606, Y(v.u), { color: ink.plus, w: 2.4 }); p.text('გასაზომი', 604, Y(v.u) - 11, { align: 'right', size: 14, bold: true, color: ink.plus });
    if (kind === 0) { for (let i = 1; i < 16; i++) { const on = i <= n; p.ball(X(0.6), Y((i * 5) / 16), 6, on ? ink.green : '#c6d0cb'); } p.text('15 კომპარატორი ერთდროულად', X(1.4), Y(0.35), { align: 'left', size: 14, color: ink.green }); }
    else { const c: [number, number][] = []; list.slice(0, go).forEach((q, i) => c.push([X(i), Y((q * 5) / 16)], [X(i + 1), Y((q * 5) / 16)])); p.curve(c, { color: ink.minus, w: 3 }); if (kind === 2) list.slice(0, go).forEach((q, i) => p.text(q <= n ? '1' : '0', X(i + 0.5), Y((q * 5) / 16) - 12, { size: 16, bold: true, color: q <= n ? ink.green : ink.plus })); }
    p.text(`ნაბიჯი ${go} / ${list.length}`, 150, 262, { size: 15 }); if (go === list.length) p.text(`შედეგი: ${n} = ${n.toString(2).padStart(4, '0')}`, 430, 262, { size: 18, bold: true, color: ink.text });
  }} note={(v) => ['ყოველ საფეხურს საკუთარი კომპარატორი აქვს, ამიტომ პასუხი ერთ ნაბიჯში მიიღება. რვა ბიტისთვის უკვე 255 კომპარატორია საჭირო.', 'მთვლელი ნულიდან ითვლის, სანამ საცდელი ძაბვა გასაზომს არ გადააჭარბებს. რაც მეტია ძაბვა, მით მეტი ნაბიჯია საჭირო.', 'ყოველ ნაბიჯზე ერთი ბიტი მოწმდება, უფროსიდან დაწყებული. ოთხ ბიტს ოთხი ნაბიჯი ჰყოფნის, ხოლო რვას რვა.'][Math.round(v.k)]} />;

/** რომელ სიხშირედ ჩანს f სიხშირის სიგნალი fs სინჯის დროს. */
export const seenAs = (f: number, fs: number) => Math.abs(f - Math.round(f / fs) * fs);
export const NyquistFig = () => <Figure h={270} still label="სიგნალი და მისი სინჯები" knobs={[{ key: 'f', label: 'სიგნალის სიხშირე', min: 1, max: 11, def: 3, step: 0.5, show: (x) => `${x} kHz` }]}
  draw={(p, _, v) => {
    const fs = 10, k = Math.round(v.f / fs), X = (t: number) => 50 + t * 275, wv = (f: number) => { const c: [number, number][] = []; for (let t = 0; t <= 2; t += 0.004) c.push([X(t), 110 - 70 * Math.sin(2 * Math.PI * f * t + 0.6)]); return c; }, bad = v.f > fs / 2; p.line(50, 110, 600, 110, { color: ink.line, w: 1 }); p.curve(wv(v.f), { color: '#9db4c9', w: 2 }); p.curve(wv(v.f - k * fs), { color: bad ? ink.plus : ink.green, w: 3 }); for (let i = 0; i <= 20; i++) p.ball(X(i / fs), 110 - 70 * Math.sin((2 * Math.PI * v.f * i) / fs + 0.6), 5.5, ink.orange);
    p.text('სინჯების სიხშირე: 10 kHz', 170, 222, { size: 15, color: ink.orange, bold: true }); p.text(`ჩანაწერში ჩანს: ${seenAs(v.f, fs)} kHz`, 460, 222, { size: 16, bold: true, color: bad ? ink.plus : ink.green });
  }} note={(v) => (v.f < 5 ? 'ერთ პერიოდზე ორზე მეტი სინჯი მოდის, ამიტომ ჩანაწერიდან ნამდვილი სიგნალი აღდგება.' : v.f === 5 ? 'ზუსტად ზღვარზე ვართ: ერთ პერიოდზე ორი სინჯი მოდის. ამპლიტუდას სწორად უკვე ვეღარ გავზომავთ.' : 'ნარინჯისფერ წერტილებზე დაბალი სიხშირის ტალღაც ზუსტად გადის. კომპიუტერში სწორედ ეს ტალღა ჩაიწერება, თუმცა სინამდვილეში ის არ არსებობს.')} />;

/** ოპერატიული მეხსიერების ერთი უჯრედი: ორი ინვერტორი და ორი გასაღები. */
export const CellFig = () => <Figure h={290} label="მეხსიერების ერთი უჯრედი" knobs={[{ key: 'm', label: 'რას ვაკეთებთ', min: 0, max: 3, def: 0, options: ['ვინახავთ', 'ვწერთ 1-ს', 'ვწერთ 0-ს', 'ვკითხულობთ'] }]}
  draw={(p, t, v) => {
    const m = Math.round(v.m), q: number = (p.store.bit = m === 1 ? 1 : m === 2 ? 0 : p.store.bit ?? 1), open = m > 0, col = (b: number) => (b ? ink.plus : ink.minus), inv = (x: number, y: number, d: 1 | -1) => { p.shape([[x - 22 * d, y - 20], [x - 22 * d, y + 20], [x + 16 * d, y]], '#fff'); p.curve([[x - 22 * d, y - 20], [x - 22 * d, y + 20], [x + 16 * d, y], [x - 22 * d, y - 20]], { w: 2.4 }); p.ring(x + 21 * d, y, 5, 5, { w: 2.2 }); };
    p.line(40, 34, 600, 34, { color: open ? ink.orange : '#aab8b2', w: 4 }); p.text('მისამართის ხაზი', 320, 16, { size: 14, color: open ? ink.orange : ink.soft, bold: open });
    for (const [x, b, name] of [[70, q, 'მონაცემი'], [570, 1 - q, 'ინვერსია']] as const) { p.line(x, 60, x, 250, { color: open ? col(b) : '#aab8b2', w: 4 }); p.text(name, x, 268, { size: 14 }); if (open) p.text(String(b), x, 48, { size: 18, bold: true, color: col(b) }); }
    p.line(225, 105, 225, 195, { color: col(q), w: 3 }); p.line(415, 105, 415, 195, { color: col(1 - q), w: 3 }); p.line(225, 105, 298, 105, { color: col(q), w: 3 }); p.line(346, 105, 415, 105, { color: col(1 - q), w: 3 }); p.line(225, 195, 294, 195, { color: col(q), w: 3 }); p.line(342, 195, 415, 195, { color: col(1 - q), w: 3 }); inv(320, 105, 1); inv(320, 195, -1);
    for (const [a, b, bit] of [[70, 225, q], [570, 415, 1 - q]] as const) { const c = (a + b) / 2, s = Math.sign(b - a); p.line(a, 150, c - s * 20, 150, { color: open ? col(bit) : '#aab8b2', w: 3 }); p.line(c + s * 20, 150, b, 150, { color: col(bit), w: 3 }); p.line(c - s * 20, 150, c + s * (open ? 20 : 16), open ? 150 : 132, { color: open ? ink.orange : ink.text, w: 4 }); p.line(c, 34, c, open ? 146 : 128, { color: open ? ink.orange : '#aab8b2', w: 1.6, dash: [5, 4] }); p.ball(c - s * 20, 150, 4, ink.text); p.ball(c + s * 20, 150, 4, ink.text);
      if (open) { const f = (t * 0.7) % 1, out = m === 3, from = out ? b : a, to = out ? a : b; p.ball(from + (to - from) * f, 150, 6, ink.yellow); } }
    p.text(String(q), 206, 105, { size: 24, bold: true, color: col(q) }); p.text(String(1 - q), 436, 105, { size: 24, bold: true, color: col(1 - q) });
  }} note={(v) => ['გასაღებები გათიშულია. ორი ინვერტორი ერთმანეთის მდგომარეობას ინარჩუნებს და ბიტი უცვლელი რჩება.', 'მისამართის ხაზი გასაღებებს რთავს. გარე ხაზი უჯრედზე ძლიერია და მასში 1-ს წერს.', 'გასაღებები ისევ ჩართულია, ხოლო ხაზებზე საპირისპირო მნიშვნელობებია. უჯრედში 0 ჩაიწერა.', 'გასაღებები ჩართულია, მაგრამ ახლა ხაზებზე ძაბვას თვითონ უჯრედი ქმნის. წაკითხვა ბიტს არ ცვლის.'][Math.round(v.m)]} />;
