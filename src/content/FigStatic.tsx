import { ink, Pen, rnd } from '../ui/Figure';
import { fig } from './FigDirect';

type P2 = [number, number];
const POS = '#c62f2f', TAU = 2 * Math.PI, num = (v: number, n = 0) => v.toFixed(n).replace('-', '−');
const comb = (p: Pen, x: number, y: number, dir: number, h = 26, color = '#b08d3c') => { p.line(x, y - h / 2, x, y + h / 2, { color, w: 3 }); for (let k = -2; k <= 2; k++) p.line(x, y + (k * h) / 4.4, x + dir * 9, y + (k * h) / 4.4, { color, w: 1.8 }); };
const earth = (p: Pen, x: number, y: number) => { for (let k = 0; k < 3; k++) p.line(x - 14 + k * 5, y + k * 5, x + 14 - k * 5, y + k * 5, { color: ink.text, w: 2.4 }); };

/* ---------- წვეტი ---------- */
export const TipField = fig({
  h: 320, label: 'დამუხტული გამტარი, რომლის ერთი ბოლო ბლაგვია, ხოლო მეორე წვეტიანი', knobs: [{ key: 'r', label: 'მარჯვენა ბოლოს რადიუსი', min: 1, max: 10, step: 1, def: 10, show: (v) => `${v} mm` }],
  draw(p, t, v) {
    const R = 86, r = p.ease('r', v.r) * 8.6, y = 160, x1 = 170, tip = 460, x2 = tip - r, a = Math.acos((R - r) / Math.max(1, x2 - x1)), edge: { at: P2; n: P2; big: boolean }[] = [];
    const arc = (cx: number, rad: number, from: number, to: number, n: number) => { for (let i = 0; i <= n; i++) { const f = from + ((to - from) * i) / n; edge.push({ at: [cx + rad * Math.cos(f), y + rad * Math.sin(f)], n: [Math.cos(f), Math.sin(f)], big: rad === R }); } };
    arc(x1, R, a, TAU - a, 40); arc(x2, r, -a, a, 20); p.shape(edge.map((e) => e.at), '#dfe4e7'); p.curve([...edge.map((e) => e.at), edge[0].at], { color: ink.grey, w: 2.5 });
    const k = Math.min(4.2, (R / r) ** 0.62), hot = v.r <= 1;
    for (const f of [0, 0.42, -0.42, 0.9, -0.9]) { const g = f * (a / 1.2), c = Math.cos(g), s = Math.sin(g), len = 24 * k * (1 - (k > 1.2 ? 0.28 : 0) * Math.abs(f)), X = x2 + (r + 5) * c, Y = y + (r + 5) * s; p.arrow(X, Y, X + len * c, Y + len * s, { color: ink.green, w: 3 }); }
    for (let i = 0; i < 7; i++) { const g = a + ((TAU - 2 * a) * (i + 0.5)) / 7, c = Math.cos(g), s = Math.sin(g); p.arrow(x1 + (R + 6) * c, y + (R + 6) * s, x1 + (R + 30) * c, y + (R + 30) * s, { color: ink.green, w: 3 }); }
    const room = Math.max(3, Math.round((9 * r * k) / R)); for (let i = 0; i < room; i++) { const g = -a * 0.95 + (1.9 * a * i) / (room - 1), rr = Math.max(2, r - 9); p.ball(x2 + rr * Math.cos(g) - (r < 20 ? 6 : 0), y + rr * Math.sin(g), 6, POS, '+'); } for (let i = 0; i < 9; i++) { const g = a + ((TAU - 2 * a) * (i + 0.5)) / 9; p.ball(x1 + (R - 11) * Math.cos(g), y + (R - 11) * Math.sin(g), 6, POS, '+'); }
    if (hot) { p.glow(tip + 10, y, 46 + 5 * Math.sin(t * 17), '#7b6cff', 0.75); for (let i = 0; i < 9; i++) { const q = (t * 0.55 + i / 9) % 1, f = (rnd(i) - 0.5) * 1.1; p.ball(tip + 14 + 120 * q, y + 120 * q * f, 4.5, POS, '+', 1 - q); } }
    p.text('E⃗', 598, 60, { bold: true, color: ink.green }); p.text(v.r < 10 ? `მარჯვენა ბოლოსთან ველი დაახლოებით ${num(10 / v.r, v.r === 1 || v.r === 5 || v.r === 2 ? 0 : 1)}-ჯერ ძლიერია` : 'ორივე ბოლოსთან ველი ერთნაირია', 320, 300, { size: 15 });
  },
  note: (v) => (v.r >= 10 ? 'ორივე ბოლო ერთნაირია, ამიტომ მუხტი თანაბრად ნაწილდება. რადიუსი თანდათან შეამცირე და ისრებს დააკვირდი.' : v.r > 1 ? 'ბოლო გამახვილდა. იქ მუხტები უფრო ხშირად განლაგდა და ველიც გაძლიერდა. რიცხვი ორი სფეროს მოდელით არის გამოთვლილი: მოდელში ველი რადიუსის უკუპროპორციულია.' : 'წვეტთან ველმა გარღვევის ზღვარს გადააჭარბა. ჰაერის იონები წვეტიდან შორდება და გამტარს მუხტს ნაპერწკლის გარეშე აცლის. ამ მოვლენას გვირგვინი ეწოდება.'),
});

/* ---------- ელვა ---------- */
const jag = (a: P2, b: P2, n: number, seed: number, amp: number): P2[] => Array.from({ length: n + 1 }, (_, i) => { const k = i / n, w = i === 0 || i === n ? 0 : amp; return [a[0] + (b[0] - a[0]) * k + (rnd(seed + i * 3) - 0.5) * w, a[1] + (b[1] - a[1]) * k + (rnd(seed + i * 5 + 1) - 0.5) * w * 0.12]; });
export const Storm = fig({
  h: 360, label: 'ელვის წარმოქმნა ღრუბელსა და მიწას შორის', knobs: [{ key: 'k', label: 'ღრუბლის ქვეშ', min: 0, max: 2, def: 0, options: ['მარტო მდგომი ხე', 'სახლი', 'სახლი მეხამრიდით'] }],
  draw(p, t, v) {
    const T = 7, s = t % T, G = 318, seed = 11 + v.k * 40 + (Math.floor(t / T) % 3) * 100, top: P2 = v.k === 0 ? [330, 196] : v.k === 1 ? [330, 222] : [330, 178], flash = s > 3.4 && s < 4.3 ? (Math.floor(s * 14) % 3 ? 1 : 0.25) : 0;
    p.rect(0, 0, 640, G, flash ? '#cfd3ee' : '#dfe6ea', undefined, 0); p.rect(0, G, 640, 42, '#c9b48f', undefined, 0);
    for (const [x, y, r] of [[190, 58, 42], [250, 44, 50], [320, 40, 54], [392, 46, 50], [450, 60, 40], [320, 74, 46], [240, 80, 36], [400, 80, 36]]) p.ball(x, y + 16, r * 0.92, '#8d99a6');
    for (let i = 0; i < 9; i++) p.ball(200 + i * 30, 32 + (i % 2) * 14, 7, POS, '+'); const left = flash || s > 4.3 ? 4 : 11; for (let i = 0; i < left; i++) p.electron(190 + ((i * 7) % 11) * 26, 88 + (i % 2) * 14, 7); for (let i = 0; i < (s > 4.3 ? 4 : 11); i++) p.ball(70 + i * 50, G + 14, 7, POS, '+');
    if (v.k === 0) { p.rect(322, 250, 16, G - 250, '#7a5537', undefined, 3); for (const [x, y, r] of [[330, 218, 22], [308, 240, 24], [352, 240, 24], [330, 246, 26]]) p.ball(x, y, r, '#4f8a4d'); }
    else { p.rect(270, 262, 120, G - 262, '#efe3cb', '#a98f63', 2); p.shape([[258, 264], [330, 222], [402, 264]], '#a5523a'); p.rect(318, 282, 24, G - 282, '#7a5537', undefined, 2); p.rect(284, 276, 20, 18, '#9fc2d4', '#a98f63', 2); if (v.k === 2) { p.curve([[330, 178], [330, 222], [402, 262], [412, 266], [412, G + 30]], { color: '#b8722c', w: 4 }); earth(p, 412, G + 28); } }
    const meet: P2 = [top[0], top[1] - 28], path = jag([318, 106], meet, 9, seed, 62), grow = Math.min(1, Math.max(0, s - 0.6) / 2.6), n = Math.floor(grow * 9); // ლიდერი საფეხურებად ეშვება
    if (s > 0.6 && s < 3.4) { p.curve(path.slice(0, n + 1), { color: '#6a5cd8', w: 3 }); for (let i = 2; i <= n; i += 2) { const [x, y] = path[i], d = rnd(seed + i) > 0.5 ? 1 : -1; p.curve(jag([x, y], [x + d * 48, y + 34], 3, seed + i * 9, 18), { color: '#8b80e0', w: 1.8, alpha: 0.8 }); } if (n) p.glow(...path[n], 20, '#8b7bff', 0.8); if (grow > 0.8) p.line(top[0], top[1], top[0], top[1] - 28 * Math.min(1, (grow - 0.8) * 5), { color: '#d0559a', w: 3 }); }
    if (flash) { const all = [...path, top], w = v.k === 0 ? [[330, 250], [330, G]] as P2[] : v.k === 1 ? jag(top, [345, G], 5, seed + 7, 20).slice(1) : []; p.curve([...all, ...w], { color: '#7a6bff', w: 13, alpha: 0.4 * flash }); p.curve([...all, ...w], { color: '#ffffff', w: 5, alpha: flash }); if (v.k === 2) p.curve([[330, 178], [330, 222], [402, 262], [412, 266], [412, G + 26]], { color: '#fff6b0', w: 5, alpha: flash }); else p.glow(330, 260, 70, '#ff8a3a', 0.7 * flash); }
    p.text(s < 0.6 ? 'მუხტები განცალკევებულია' : s < 2.8 ? 'ლიდერი საფეხურებად ეშვება' : s < 3.4 ? 'მიწიდან შემხვედრი არხი იზრდება' : s < 4.3 ? 'მთავარი განმუხტვა' : 'ველი შესუსტდა', 190, 350, { bold: true, color: ink.text, size: 16 });
  },
  note: (v) => ['ხე გარემოზე მაღალია და მის თავზე ველი ძლიერია, ამიტომ შემხვედრი არხი სწორედ მისგან იზრდება. ხის წვენი მყისიერად ორთქლდება და ხე შეიძლება აფეთქდეს. ამიტომ ჭექა-ქუხილის დროს ხის ქვეშ დგომა საშიშია.', 'მუხტი მიწამდე სახლის კედლებით, მილებითა და გაყვანილობით გადის. ეს მასალები ცხელდება და ხანძარი შეიძლება გაჩნდეს.', 'შემხვედრი არხი ღეროდან იზრდება. მუხტი სქელი სპილენძის გამტარით პირდაპირ მიწაში გადის და სახლი დაუზიანებელი რჩება.'][v.k],
});
export const RollingSphere = fig({
  h: 330, still: true, label: 'მეხამრიდის დაცული არე, რომელსაც წარმოსახვითი სფერო განსაზღვრავს', knobs: [{ key: 'h', label: 'ღეროს სიმაღლე h', min: 5, max: 60, step: 5, def: 20, show: (v) => `${v} m` }, { key: 'R', label: 'სფეროს რადიუსი R', min: 0, max: 3, def: 2, options: ['20 m', '30 m', '45 m', '60 m'] }],
  draw(p, _t, v) {
    const R = [20, 30, 45, 60][v.R], k = 2.05, G = 292, x0 = 240, h = Math.min(v.h, R), d = Math.sqrt(2 * R * h - h * h); p.rect(0, G, 640, 38, '#dcd0b6', undefined, 0);
    const side = (dir: number): P2[] => [[x0, G], [x0, G - h * k], ...Array.from({ length: 31 }, (_, i): P2 => { const x = (d * i) / 30; return [x0 + dir * x * k, G - (R - Math.sqrt(Math.max(0, R * R - (d - x) ** 2))) * k]; }), [x0 + dir * d * k, G]]; for (const dir of [-1, 1]) p.shape(side(dir), '#8fd0b2', 0.55);
    p.ring(x0 + d * k, G - R * k, R * k, R * k, { color: ink.purple, w: 2, dash: [7, 5] }); p.line(x0 + d * k, G - R * k, x0, G - h * k, { color: ink.purple, w: 2 }); p.text('R', x0 + (d * k) / 2 + 8, G - ((R + h) / 2) * k - 12, { color: ink.purple, bold: true }); p.ball(x0 + d * k, G - R * k, 4, ink.purple); p.line(x0 + d * k, G - R * k, x0 + d * k, G, { color: ink.purple, w: 1.6, dash: [4, 4] });
    p.line(x0, G, x0, G - v.h * k, { color: '#b8722c', w: 6 }); p.text('h', x0 - 16, G - (Math.min(v.h, R) * k) / 2, { bold: true, color: '#8a4f17' }); p.arrow(x0 + 4, G + 14, x0 + d * k - 2, G + 14, { color: ink.text, w: 2.4 }); p.text(`x = ${num(d, 1)} m`, x0 + Math.max(60, (d * k) / 2), G + 30, { bold: true, color: ink.text, size: 15 });
  },
  note: (v) => { const R = [20, 30, 45, 60][v.R]; return v.h > R ? 'ღერო სფეროს რადიუსზე მაღალია. ასეთ ღეროს ელვა გვერდიდანაც შეიძლება დაეცეს, ამიტომ დაცული არე სიმაღლესთან ერთად აღარ იზრდება.' : `მწვანე არეს სფერო ვერ ეხება. ${v.h} m სიმაღლის ღერო მიწაზე ${num(Math.sqrt(2 * R * v.h - v.h ** 2), 1)} m რადიუსის წრეს იცავს.`; },
});

/* ---------- მანქანები ---------- */
export const BeltMachine = fig({
  h: 380, label: 'ვან დე გრააფის გენერატორის აგებულება', knobs: [{ key: 's', label: 'ღვედის სიჩქარე', min: 0, max: 1, step: 0.1, def: 0.6, show: (v) => `${Math.round(v * 100)}%` }, { key: 'w', label: 'ჰაერი', min: 0, max: 1, def: 0, options: ['მშრალი', 'ტენიანი'] }],
  draw(p, t, v) {
    void t; const x = 230, y0 = 318, y1 = 118, R = 82, cy = 100, top = v.w ? 0.14 : 1, q = (p.store.q = Math.max(0, (p.store.q ?? 0) + (v.s * 0.32 - (p.store.q ?? 0) * (0.32 / top) * 0.9) * p.dt)), turn = p.acc('b', v.s * 90);
    p.rect(x - 70, y0 + 10, 140, 34, '#1f6f56', undefined, 6); p.rect(x - 26, cy + R - 10, 52, y0 - cy - R + 22, '#eef4f3', ink.line, 3); p.ring(x, cy, R, R, { color: '#8f9aa1', w: 7 }, Math.PI / 2 + 0.33, Math.PI / 2 - 0.33 + TAU);
    p.ball(x, y0, 13, '#6d757b'); p.ball(x, y1, 13, '#6d757b'); for (const k of [-1, 1]) p.line(x + k * 14, y0, x + k * 14, y1, { color: '#b4532a', w: 4 }); p.ring(x, y1, 14, 14, { color: '#b4532a', w: 4 }, Math.PI, TAU); p.ring(x, y0, 14, 14, { color: '#b4532a', w: 4 }, 0, Math.PI);
    comb(p, x - 34, y0 - 14, 1); p.line(x - 34, y0 - 14, x - 100, y0 - 14, { color: '#b08d3c', w: 3 }); p.rect(x - 158, y0 - 34, 58, 40, '#24303a', undefined, 5); p.text('+10 kV', x - 129, y0 - 13, { size: 14, color: '#fff', bold: true }); comb(p, x - 34, y1 + 14, 1); p.line(x - 34, y1 + 14, x - R + 6, y1 + 14, { color: '#b08d3c', w: 3 });
    if (v.s) { const L = y0 - 14 - (y1 + 14); for (let i = 0; i < 9; i++) { const k = (turn / L + i / 9) % 1; p.ball(x - 14, y0 - 14 - k * L, 5.5, POS, '+'); } for (let i = 0; i < 3; i++) { const k = (turn / 60 + i / 3) % 1; p.ball(x - 38 - k * 34, y1 + 14, 5, POS, '+'); } }
    const n = Math.round(q * 26); for (let i = 0; i < n; i++) { const f = -Math.PI / 2 + ((i % 2 ? 1 : -1) * Math.ceil(i / 2) * 5.6) / 26; p.ball(x + (R + 12) * Math.cos(f), cy + (R + 12) * Math.sin(f), 6, POS, '+'); }
    if (v.w) for (let i = 0; i < 4; i++) { const k = (turn / 160 + i / 4) % 1; if (v.s) p.ball(x + 33, cy + R + 8 + k * (y0 - cy - R - 14), 5, POS, '+', 0.75); }
    p.text('სავარცხელი', x - 158, y1 + 88, { size: 14 }); p.line(x - 118, y1 + 80, x - 38, y1 + 26, { color: ink.soft, w: 1.4 }); p.text('ღვედი', x + 66, 262, { size: 14 }); p.line(x + 42, 262, x + 18, 262, { color: ink.soft, w: 1.4 }); p.text('E = 0', x + 34, cy - 26, { bold: true, color: ink.green, size: 16 });
    p.rect(480, 60, 34, 250, '#eef2f0', ink.line, 4); p.rect(482, 308 - 246 * Math.min(1, q), 30, 246 * Math.min(1, q), ink.orange, undefined, 3); p.text('გუმბათის ძაბვა', 497, 40, { size: 15, bold: true, color: ink.text }); p.text(`${num(q * 150)} kV`, 497, 338, { bold: true, color: ink.text });
  },
  note: (v) => (!v.s ? 'ღვედი დგას. გუმბათი მუხტს აღარ იღებს და ძაბვა ნელა ეცემა.' : v.w ? 'ტენიან ჰაერში სვეტის ზედაპირი დენს ოდნავ ატარებს. მუხტი გუმბათიდან თითქმის ისევე სწრაფად ჩამოდის, როგორც ღვედს ააქვს, ამიტომ ძაბვა დაბალი რჩება.' : 'მუხტი გუმბათის შიგნით სავარცხელზე გადადის და მაშინვე გარე ზედაპირზე ნაწილდება. შიგნით ველი ნულია, ამიტომ ახალ მუხტს გუმბათში შესვლა არ უჭირს.'),
});
/** ვიმსჰერსტის ორი დისკო, გაშლილი ლენტებად: ერთი მარჯვნივ მოძრაობს, მეორე მარცხნივ. */
export const Influence = fig({
  h: 350, label: 'ვიმსჰერსტის მანქანის ორი დისკო ლენტების სახით', knobs: [{ key: 's', label: 'ბრუნვა', min: 0, max: 2, step: 0.5, def: 1, show: (v) => (v ? `${v} ბრუნი/წმ` : 'დგას') }],
  draw(p, t, v) {
    void t; const X = 80, L = 480, a = p.acc('a', v.s * 46), q = (p.store.q = Math.min(1, (p.store.q ?? 0.05) * Math.exp(0.42 * v.s * p.dt))), at = (i: number, dir: number) => ((((i * 40 + 20 + dir * a) % L) + L) % L), rows: [number, number, (x: number) => number][] = [[112, 1, (x) => (x > 120 && x < 360 ? -1 : 1)], [184, -1, (x) => (x < 240 ? 1 : -1)]];
    for (const [y, dir, sign] of rows) { p.rect(X - 18, y - 21, L + 36, 42, '#e3eef0', ink.line, 5); for (let i = 0; i < 12; i++) { const x = at(i, dir), s = sign(x), n = Math.max(1, Math.round(q * 3)); p.rect(X + x - 14, y - 15, 28, 30, '#c3ccd1', ink.grey, 3); for (let k = 0; k < n; k++) { const xx = X + x + (k - (n - 1) / 2) * 9, r = 3.5 + 2 * Math.min(1, q * 3); if (s > 0) p.ball(xx, y, r, POS, '+'); else p.electron(xx, y, r); } } p.arrow(dir > 0 ? X + L + 24 : X - 24, y, dir > 0 ? X + L + 62 : X - 62, y, { color: ink.soft, w: 3 }); }
    const bar = (y: number, off: number, xs: number[], label: string, move = 0) => { p.curve([[X + xs[0], y], [X + xs[0], y + off], [X + xs[1], y + off], [X + xs[1], y]], { color: '#b08d3c', w: 4 }); p.text(label, X + (xs[0] + xs[1]) / 2 + move, y + off + (off < 0 ? -14 : 17), { size: 14 }); }; bar(92, -34, [120, 360], 'გამანეიტრალებელი ღერო'); bar(204, 34, [240, 480], 'მეორე დისკოს ღერო', 45);
    const cup = (x: number, s: number) => { p.line(X + x, 204, X + x, 262, { color: s > 0 ? POS : ink.minus, w: 4 }); comb(p, X + x, 148, 1, 16); p.ball(X + x, 274, 14, s > 0 ? POS : ink.minus, s > 0 ? '+' : '-'); }; cup(60, 1); cup(300, -1);
    p.rect(X, 312, L, 14, '#eef2f0', ink.line, 4); p.rect(X + 1, 313, (L - 2) * q, 12, ink.orange, undefined, 3); p.text(`დისკოების მუხტი: ${num(q * 100)}%`, 320, 340, { size: 14 });
  },
  note: (v) => (v.s ? 'ღეროსთან მისვლისას სექტორი მოპირდაპირე დისკოს მუხტის გავლენას განიცდის და საპირისპირო მუხტს იღებს. იქ, სადაც ორივე დისკოს ერთნაირი ნიშანი აქვს, მუხტს სავარცხელი იღებს.' : 'ბრუნვის გარეშე ახალი მუხტი არ ჩნდება. დაცალკევებას მუშაობა სჭირდება, რომელსაც ხელი ასრულებს.'),
});

/* ---------- უსაფრთხოება ---------- */
/** სხეულის წინაღობის მიახლოებითი სიდიდე ხელიდან ფეხამდე, Ω: მაღალ ძაბვაზე კანის წინაღობა ეცემა. */
export const bodyR = (u: number, wet: number) => (wet ? 1000 + 1000 * Math.exp(-u / 60) : 1200 + 3300 * Math.exp(-u / 60));
export const zoneOf = (mA: number) => (mA < 0.5 ? 0 : mA < 10 ? 1 : mA < 30 ? 2 : 3);
const zones: [string, string][] = [['ვერ ვგრძნობთ', '#5ba56f'], ['ვგრძნობთ, მაგრამ ხელს გავუშვებთ', '#d9b43a'], ['კუნთები იკუმშება, ხელს ვეღარ ვუშვებთ', '#e0812b'], ['სუნთქვა და გული საფრთხეშია', '#c62f2f']];
export const BodyCurrent = fig({
  h: 340, label: 'სხეულში გამავალი დენის შეფასება ომის კანონით', knobs: [{ key: 'u', label: 'ძაბვა', min: 0, max: 3, def: 3, options: ['1.5 V', '12 V', '50 V', '220 V'] }, { key: 'w', label: 'კანი', min: 0, max: 1, def: 0, options: ['მშრალი', 'სველი'] }, { key: 'f', label: 'დგას', min: 0, max: 1, def: 0, options: ['ნესტიან იატაკზე', 'მშრალი რეზინის ძირზე'] }],
  draw(p, t, v) {
    const U = [1.5, 12, 50, 220][v.u], Rb = bodyR(U, v.w), Rf = v.f ? 200000 : 200, i = (U / (Rb + Rf)) * 1000, z = zoneOf(i), path: P2[] = [[70, 250], [70, 60], [500, 60], [500, 250], [70, 250]]; p.curve(path, { w: 3 });
    const speed = Math.min(0.32, 0.012 + 0.03 * Math.log10(1 + i * 4)), a = p.acc('a', speed); for (let k = 0; k < 16; k++) { const [x, y] = Pen.on(path, a + k / 16); p.ball(x, y, 4.5, zones[z][1]); }
    p.rect(40, 128, 60, 56, '#24303a', undefined, 6); p.text(`${U} V`, 70, 157, { color: '#fff', bold: true, size: 15 }); const block = (x: number, y: number, w: number, h: number, a: string, b: string, c: string) => { p.rect(x, y, w, h, c, ink.text, 6); p.text(a, x + w / 2, y + h / 2 - 9, { size: 14, color: ink.text }); p.text(b, x + w / 2, y + h / 2 + 11, { size: 15, bold: true, color: ink.text }); };
    block(180, 36, 220, 48, 'კანი და სხეული', `≈ ${num(Rb / 1000, 1)} kΩ`, '#f6dcc4'); block(396, 128, 208, 54, v.f ? 'ძირი და იატაკი' : 'ნესტიანი იატაკი', v.f ? '≈ 200 kΩ' : '≈ 0.2 kΩ', '#e3e9e6');
    p.text(`I ≈ ${i < 1 ? num(i, i < 0.1 ? 3 : 2) : num(i, i < 10 ? 1 : 0)} mA`, 262, 158, { size: 24, bold: true, color: zones[z][1] }); p.text(zones[z][0], 262, 188, { size: 14 });
    const X = (m: number) => 60 + ((Math.log10(Math.max(0.005, m)) + 2.31) / 4.95) * 520, cut = [0.005, 0.5, 10, 30, 500]; for (let k = 0; k < 4; k++) p.rect(X(cut[k]), 288, X(cut[k + 1]) - X(cut[k]), 16, zones[k][1], undefined, 2); for (const m of [0.5, 10, 30, 300]) p.text(`${m}`, X(m), 320, { size: 14 }); p.text('mA', 598, 320, { size: 14 }); const mx = X(i) + Math.sin(t * 3) * 0; p.arrow(mx, 268, mx, 286, { color: ink.text, w: 3 });
  },
  note: (v) => `${['ელემენტის ძაბვა კანის წინაღობას ვერ სძლევს და დენს ვერც ვგრძნობთ.', '12 V მშრალი კანის შემთხვევაში უსაფრთხოდ ითვლება, მაგრამ სველ კანზე დენი უკვე საგრძნობია.', '50 V ცვლადი ძაბვის ზღვარია, რომლის ზემოთაც შეხება მშრალ გარემოშიც საშიშია.', 'ქსელის ძაბვა სხეულში სასიკვდილო დენს აჩენს.'][v.u]} ${v.f && v.u === 3 ? 'მშრალმა რეზინამ ამჯერად დენი შეამცირა, მაგრამ ამის იმედი არ უნდა გქონდეს: მეორე ხელით მილზე ან კედელზე შეხება საკმარისია, რომ დენმა ეს წინაღობა გვერდი აუაროს.' : 'რიცხვები მიახლოებითია, რადგან ყველა ადამიანის სხეული განსხვავებულია.'}`,
});
export const Fault = fig({
  h: 370, label: 'სარეცხი მანქანის დაზიანებული იზოლაცია და დაცვის სამი შემთხვევა', knobs: [{ key: 'k', label: 'დაცვა', min: 0, max: 2, def: 0, options: ['დამიწების გარეშე', 'დამიწება და ავტომატი', 'დიფერენციალური'] }],
  draw(p, t, v) {
    const s = t % 6, hit = s > 1.4, off = v.k === 1 ? s > 1.4 : v.k === 2 ? s > 2.9 : false, touch = s > (v.k === 1 ? 3 : 2.1), live = !off;
    // ქსელი და ამომრთველი
    p.rect(26, 110, 66, 74, '#24303a', undefined, 6); p.text('220 V', 59, 147, { color: '#fff', bold: true, size: 15 }); p.line(92, 124, 150, 124, { color: '#8a4f17', w: 4 }); p.line(92, 170, 330, 170, { color: ink.minus, w: 4 }); const box = v.k === 2 ? 'დიფერენციალური ამომრთველი' : 'ავტომატი'; p.rect(150, 98, 84, v.k === 2 ? 88 : 48, off ? '#f3e2da' : '#e8efec', ink.text, 6); p.text(box, 192, 80, { size: 14 }); p.line(158, 124, off ? 210 : 226, off ? 106 : 124, { color: '#8a4f17', w: 4 }); p.line(226, 124, 330, 124, { color: '#8a4f17', w: 4 }); if (v.k === 2) p.line(150, 170, 234, 170, { color: ink.minus, w: 4 });
    p.rect(330, 90, 130, 150, hit && live ? '#f6d6cd' : '#eef1f0', ink.text, 10, 3); p.ring(395, 176, 40, 40, { color: ink.grey, w: 5 }); p.rect(346, 102, 98, 16, '#dfe5e3', undefined, 4); p.line(330, 124, 372, 124, { color: '#8a4f17', w: 4 }); p.line(330, 170, 356, 170, { color: ink.minus, w: 4 }); if (hit) { p.line(352, 124, 346, 92, { color: '#8a4f17', w: 3 }); if (live) p.glow(346, 92, 22, '#ff7a3a', 0.8); }
    p.line(40, 318, 610, 318, { color: '#a98f63', w: 6 }); p.line(59, 184, 59, 318, { color: ink.minus, w: 3, dash: [6, 5] }); earth(p, 59, 326); if (v.k === 1) { p.line(440, 240, 440, 318, { color: '#3c9a4a', w: 5 }); earth(p, 440, 326); p.text('დამიწება', 392, 280, { size: 14 }); }
    // ადამიანი აქ მხოლოდ წინაღობაა
    p.line(565, 264, 565, 318, { w: 3 }); if (touch) p.curve([[565, 190], [565, 150], [460, 150]], { w: 3 }); else p.curve([[565, 190], [565, 150], [520, 134]], { w: 3 });
    const move = (path: P2[], n: number, speed: number, c: string) => { for (let k = 0; k < n; k++) { const [x, y] = Pen.on(path, t * speed + k / n); p.ball(x, y, 5, c); } }; if (live) { if (v.k === 1 && !hit) move([[92, 124], [372, 124]], 4, 0.4, ink.orange); else if (!hit) move([[92, 124], [372, 124]], 4, 0.4, ink.orange); if (hit && v.k !== 1) { move([[92, 124], [352, 124], [346, 92]], 5, 0.4, ink.orange); if (touch) move([[346, 92], [460, 150], [565, 150], [565, 318]], 7, 0.4, POS); } }
    const flash = v.k === 1 && hit && s < 1.75; if (flash) { p.curve([[92, 124], [352, 124], [346, 92], [440, 92], [440, 318]], { color: POS, w: 7, alpha: 0.75 }); p.glow(190, 124, 40, '#ffcf4a', 0.9); }
    p.rect(520, 190, 90, 74, '#f6dcc4', ink.text, 8); p.text('ადამიანი', 565, 218, { size: 14, color: ink.text }); p.text('1.2 kΩ', 565, 240, { size: 15, bold: true, color: ink.text });
    const word = !hit ? 'მანქანა გამართულად მუშაობს' : !v.k ? (touch ? 'სხეულში ≈ 170 mA გადის და არაფერი ითიშება' : 'კორპუსი ძაბვის ქვეშ აღმოჩნდა') : v.k === 1 ? (flash ? 'მოკლე ჩართვა: ≈ 200 A' : 'ავტომატმა ხაზი გათიშა') : off ? 'დენები განსხვავებულია: ხაზი 0,04 წამში გაითიშა' : touch ? 'დენის ნაწილი ადამიანში გადის' : 'კორპუსი ძაბვის ქვეშ აღმოჩნდა'; p.text(word, 320, 30, { bold: true, size: 17, color: hit && live ? POS : ink.text });
  },
  note: (v) => ['დაზიანებული სადენი კორპუსს ეხება, მაგრამ დენს მიწისკენ გზა არ აქვს და ავტომატი ვერაფერს „ხედავს“. გზას შემხები ადამიანი ქმნის. ავტომატი მხოლოდ 16 A-ზე მეტ დენზე რეაგირებს, ამიტომ ადამიანს ვერ იცავს.', 'დამიწების სადენის წინაღობა 1 Ω-ის რიგისაა. სადენის კორპუსზე შეხება მოკლე ჩართვას იწვევს და ავტომატი ხაზს ჯერ კიდევ მანამდე თიშავს, სანამ კორპუსს ვინმე შეეხება.', 'მოწყობილობა ორ სადენში გამავალ დენს ერთმანეთს ადარებს. თუ განსხვავება 30 mA-ს აღწევს, დენის ნაწილი სხვა გზით გადის და ხაზი წამის მეათედებში ითიშება. ნახაზზე დამიწება არ არის, რომ ყველაზე ცუდი შემთხვევა დავინახოთ. ცხადია, დამიწება აქაც საჭიროა: მაშინ ხაზი შეხებამდე გაითიშებოდა. ანიმაციაში დრო შენელებულია.'][v.k],
});
