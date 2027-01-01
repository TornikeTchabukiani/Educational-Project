import { Figure, ink, type Pen } from '../ui/Figure';
import { digits, SEGMENTS, segmentShapes } from '../model/segments';
import { body } from './FigLogic';

const hot = (on: unknown) => (on ? ink.plus : ink.minus);
const tag = (p: Pen, x: number, y: number, on: unknown) => { p.ball(x, y, 12, on ? ink.plus : '#d5dcd9'); p.text(on ? '1' : '0', x, y + 1, { size: 15, bold: true, color: on ? '#fff' : ink.soft }); };
const wave = (x: number, i: number, t: number) => (Math.sin(x * (0.05 + 0.03 * i) - t * (3 + i)) > 0 ? 1 : 0);
const COLORS = [ink.plus, ink.minus, ink.green, ink.purple];

/** დეკოდერი 2-დან 4-ზე: ოთხი „და“ ელემენტი ოთხ კომბინაციას ამოიცნობს. */
export const DecFig = () => <Figure h={330} still label="დეკოდერის შიგთავსი" knobs={[{ key: 'n', label: 'რიცხვი შესავალზე', min: 0, max: 3, def: 2, options: ['00', '01', '10', '11'] }]}
  draw={(p, _, v) => {
    const n = Math.round(v.n), A = n & 1, B = n >> 1, rails: [number, string, number][] = [[70, 'B', B], [110, 'B̅', 1 - B], [160, 'A', A], [200, 'A̅', 1 - A]];
    for (const [x, name, on] of rails) { p.text(name, x, 16, { size: 17, bold: true, color: hot(on) }); p.line(x, 30, x, 322, { color: hot(on), w: 3 }); }
    for (let k = 0; k < 4; k++) { const y = 36 + k * 74, b = k >> 1 ? 0 : 1, a = k & 1 ? 2 : 3, on = k === n; for (const [r, q] of [[b, 12], [a, 38]]) { const [x, , z] = rails[r]; p.line(x, y + q, 296, y + q, { color: hot(z), w: 2.4 }); p.ball(x, y + q, 4.5, hot(z)); } body(p, 0, 320, y); p.line(412, y + 25, 500, y + 25, { color: hot(on), w: 3 }); if (on) p.glow(520, y + 25, 34, '#ff9d6b', 0.9); tag(p, 520, y + 25, on); p.text(`Y${k}`, 446, y + 10, { size: 16, bold: true, color: ink.text }); p.text(['B̅ · A̅', 'B̅ · A', 'B · A̅', 'B · A'][k], 548, y + 25, { align: 'left', size: 17, color: on ? ink.text : ink.soft, bold: on }); }
  }} note={(v) => { const n = Math.round(v.n); return `შესავალზე ორობითი ${n.toString(2).padStart(2, '0')}, ანუ ${n}, წერია. ორივე ერთიანი მხოლოდ Y${n} ელემენტთან მიდის, ხოლო დანარჩენ სამთან ერთი ნული მაინც არის.`; }} />;

/** მულტიპლექსორი, ერთი სადენი და დემულტიპლექსორი. */
export const LinkFig = () => <Figure h={290} label="ოთხი სიგნალი ერთ სადენში" knobs={[{ key: 'n', label: 'არჩეული არხი', min: 0, max: 3, def: 1, options: ['0', '1', '2', '3'] }]}
  draw={(p, t, v) => {
    const n = Math.round(v.n), y = p.ease('y', n), Y = (i: number) => 38 + i * 48, line = (i: number, a: number, b: number, y0: number, on = 1) => { const pts: [number, number][] = []; for (let x = a; x <= b; x += 2) pts.push([x, y0 + 9 - 18 * (on ? wave(x, i, t) : 0)]); p.curve(pts, { color: on ? COLORS[i] : ink.grey, w: on ? 2.6 : 2 }); };
    for (let i = 0; i < 4; i++) { p.text(`${i}`, 18, Y(i), { size: 16, bold: true, color: COLORS[i] }); line(i, 34, 176, Y(i)); p.ball(192, Y(i), 5, ink.text); p.ball(448, Y(i), 5, ink.text); line(i, 464, 606, Y(i), i === n ? 1 : 0); p.text(`${i}`, 624, Y(i), { size: 16, bold: true, color: COLORS[i] }); }
    p.curve([[180, 12], [254, 48], [254, 172], [180, 208], [180, 12]], { w: 2.5 }); p.curve([[460, 12], [386, 48], [386, 172], [460, 208], [460, 12]], { w: 2.5 });
    for (const [a, b] of [[192, 242], [448, 398]]) { p.line(a, 38 + y * 48, b, 110, { color: COLORS[n], w: 4 }); p.ball(b, 110, 5, ink.text); } line(n, 256, 384, 110); p.text('ერთი სადენი', 320, 78, { size: 15 });
    p.text('მულტიპლექსორი', 180, 264, { size: 15, bold: true, color: ink.text }); p.text('დემულტიპლექსორი', 460, 264, { size: 15, bold: true, color: ink.text }); for (const x of [217, 423]) p.arrow(x, 232, x, 196, { w: 2 }); p.line(217, 232, 423, 232, { w: 2 }); p.text(`არჩევის ბიტები: ${n.toString(2).padStart(2, '0')}`, 320, 220, { size: 15 });
  }} note="ორივე მხარეს ერთი და იგივე ნომერი მიდის, ამიტომ არჩეული სიგნალი სწორედ თავის ადგილას გამოდის. დანარჩენ სამ გამოსავალზე ამ დროს 0-ია." />;

/** რამდენი ხანი ანათებდა k-ური ციფრი ბოლო w წამის განმავლობაში, 0-დან 1-მდე. */
export const seen = (k: number, f: number, t: number, w = 0.04) => { const I = (x: number) => Math.floor(x) / 4 + Math.min(0.25, Math.max(0, x - Math.floor(x) - k / 4)); return (I(f * t) - I(f * (t - w))) / (f * w); };
const RATES = [1, 2, 100];
export const ScanFig = () => <Figure h={270} label="ოთხი ციფრი რიგრიგობით ინთება" knobs={[{ key: 'f', label: 'რამდენჯერ ინთება თითოეული ციფრი წამში', min: 0, max: 2, def: 0, options: RATES.map(String) }]}
  draw={(p, t, v) => {
    const f = RATES[Math.round(v.f)], { bars } = segmentShapes(48, 38, 9), now = Math.floor(((f * t) % 1) * 4);
    for (let k = 0; k < 4; k++) {
      const cx = 200 + k * 108, on = Math.max(0, seen(k, f, t + 1)) ** 0.35, d = [1, 2, 3, 5][k]; p.rect(cx - 44, 14, 88, 118, '#262c30', undefined, 8);
      for (const s of SEGMENTS.slice(0, 7)) { const q = bars[s].map(([x, y]): [number, number] => [cx + x, 73 - y]); p.shape(q, '#4a5257'); if (digits[d].includes(s)) p.shape(q, '#ff5a3c', on); }
      for (let i = 0; i < 4; i++) { p.line(cx - 24 + i * 16, 132, cx - 24 + i * 16, 158 + i * 7, { color: ink.minus, w: 1.8 }); p.ball(cx - 24 + i * 16, 158 + i * 7, 2.6, ink.minus); }
      const hit = f > 10 || k === now; p.line(cx + 34, 132, cx + 34, 214, { color: hit ? ink.plus : ink.grey, w: 3 }); p.text(`COM${k + 1}`, cx + 34, 228, { size: 14, bold: true, color: hit ? ink.plus : ink.soft });
    }
    for (let i = 0; i < 4; i++) p.line(120, 158 + i * 7, 560, 158 + i * 7, { color: ink.minus, w: 1.8 }); p.text('სეგმენტების', 112, 158, { align: 'right', size: 14, color: ink.minus }); p.text('სადენები', 112, 178, { align: 'right', size: 14, color: ink.minus }); p.text(f > 10 ? 'ციმციმს თვალი ვეღარ ამჩნევს' : `ახლა მხოლოდ ${['პირველი', 'მეორე', 'მესამე', 'მეოთხე'][now]} ციფრია ჩართული`, 360, 256, { size: 15 });
  }} note={(v) => (Math.round(v.f) === 2 ? 'ყოველი ციფრი დროის მხოლოდ მეოთხედში ანათებს, მაგრამ თვალი ოთხივეს ერთდროულად ხედავს. სამაგიეროდ ციფრები უფრო მკრთალია.' : 'ნახაზზე რვა სადენიდან ოთხია ნაჩვენები. სეგმენტების სადენები ყველა ციფრისთვის საერთოა, ამიტომ დროის ნებისმიერ მომენტში მხოლოდ ერთი ციფრი უნდა იყოს ჩართული.')} />;

/** სრული შემკრები ლოგიკური ელემენტებით. */
export const FullFig = () => <Figure h={300} still label="სრული შემკრები" knobs={(['a', 'b', 'c'] as const).map((key, i) => ({ key, label: ['A', 'B', 'C, წინა თანრიგიდან'][i], min: 0, max: 1, def: i < 2 ? 1 : 0, options: ['0', '1'] }))}
  draw={(p, _, v) => {
    const [A, B, C] = [v.a, v.b, v.c].map(Math.round), x = A ^ B, s = x ^ C, m = x & C, n = A & B, o = m | n, w = (on: number, ...pts: [number, number][]) => p.curve(pts, { color: hot(on), w: 3 }), d = (on: number, a: number, b: number) => p.ball(a, b, 5, hot(on));
    w(A, [44, 52], [126, 52]); w(A, [104, 52], [104, 232], [326, 232]); d(A, 104, 52); w(B, [44, 78], [126, 78]); w(B, [82, 78], [82, 258], [326, 258]); d(B, 82, 78); w(C, [44, 120], [292, 120]); w(C, [326, 91], [292, 91], [292, 178], [326, 178]); d(C, 292, 120); w(x, [242, 65], [326, 65]); w(x, [262, 65], [262, 152], [326, 152]); d(x, 262, 65);
    w(m, [442, 165], [448, 165], [448, 192], [456, 192]); w(n, [442, 245], [448, 245], [448, 218], [456, 218]); w(s, [442, 78], [586, 78]); w(o, [572, 205], [586, 205]);
    body(p, 5, 150, 40); body(p, 5, 350, 53); body(p, 0, 350, 140); body(p, 0, 350, 220); body(p, 1, 480, 180);
    [['A', 52, A], ['B', 78, B], ['C', 120, C]].forEach(([q, y, on]) => { p.text(q as string, 14, y as number, { bold: true, color: ink.text }); tag(p, 38, y as number, on); }); tag(p, 598, 78, s); tag(p, 598, 205, o); p.text('ჯამი S', 590, 50, { size: 15, bold: true, color: ink.text }); p.text('გადატანა', 590, 232, { size: 15, bold: true, color: ink.text });
  }} note={(v) => { const l = [v.a, v.b, v.c].map(Math.round), n = l[0] + l[1] + l[2]; return `${l.join(' + ')} = ${n}, ორობითად ${n.toString(2).padStart(2, '0')}. უფროსი ბიტი გადატანაა, ხოლო უმცროსი ჯამი.`; }} />;

/** რიგით შემკრებში გადატანა თანრიგიდან თანრიგში ვრცელდება. */
export const RippleFig = () => <Figure h={230} label="გადატანის გავრცელება შემკრებში" knobs={[{ key: 'k', label: 'შემკრები', min: 0, max: 1, def: 0, options: ['რიგითი', 'გადატანის წინასწარ გამოთვლით'] }]}
  draw={(p, t, v) => {
    const fast = Math.round(v.k) === 1, step = Math.floor(((t * 1.4) % 13)), done = (i: number) => (fast ? step >= 3 : step > i), X = (i: number) => 560 - i * 66; let sum = 0;
    for (let i = 0; i < 8; i++) { const ok = done(i), c = i > 0 && (fast ? step >= 2 : step >= i), b = i < 7 ? (ok ? 0 : 1) : ok ? 1 : 0, wait = i > 0 && !c; sum += b << i; p.rect(X(i) - 26, 74, 52, 52, ok ? '#dcefe6' : c || !i ? '#ffe9d2' : ink.pale, ok ? ink.green : c || !i ? ink.orange : ink.line, 8, 2.4); p.text(i < 7 ? '1' : '0', X(i), 34, { size: 19, bold: true, color: ink.text }); p.text(i ? '0' : '1', X(i), 56, { size: 19, bold: true, color: ink.text }); p.text(String(b), X(i), 101, { size: 25, bold: true, color: ok ? ink.green : ink.soft }); if (i) p.arrow(X(i - 1) - 28, 100, X(i) + 28, 100, { color: wait ? ink.line : ink.orange, w: 3 }); }
    p.text('127', 46, 34, { size: 17, bold: true, color: ink.text }); p.text('+ 1', 46, 56, { size: 17, bold: true, color: ink.text }); const all = Array.from({ length: 8 }, (_, i) => done(i)).every(Boolean), ns = Math.min(step, fast ? 3 : 8) * 20;
    p.text(`გასული დრო: ${ns} ns`, 200, 160, { size: 17, color: ink.text }); p.text(`გამოსავალზე წერია: ${sum}`, 450, 160, { size: 17, bold: true, color: all ? ink.green : ink.plus }); p.text(all ? 'პასუხი მზადაა' : 'პასუხის წაკითხვა ჯერ არ შეიძლება', 320, 198, { size: 16, color: all ? ink.green : ink.orange });
  }} note="ყოველ ელემენტს პასუხამდე 20 ns სჭირდება. რიგით შემკრებში უფროსი თანრიგი წინა თანრიგების გადატანას ელოდება. თუ გადატანას ცალკე წრედი წინასწარ ითვლის, ლოდინის დრო თანრიგების რაოდენობასთან ერთად თითქმის აღარ იზრდება." />;
