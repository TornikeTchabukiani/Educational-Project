import { eng } from '../model/library';
import { ink, Pen } from '../ui/Figure';
import { fig } from './FigDirect';

type P2 = [number, number];
const axes = (p: Pen, x0: number, y0: number, x1: number, y1: number) => { p.line(x0, y0, x1, y0, { color: ink.soft }); p.line(x0, y0, x0, y1, { color: ink.soft }); };
/** მოძრავი მუხტები ჩაკეტილ კონტურზე. */
const flow = (p: Pen, path: P2[], n: number, s: number, color = ink.orange) => { for (let i = 0; i < n; i++) { const [x, y] = Pen.on(path, i / n + s); p.ball(x, y, 5, color); } };

/* ---------- იდეალური და რეალური წყაროები ---------- */
export const IdealSources = fig({
  h: 330, label: 'იდეალური ძაბვის წყარო და იდეალური დენის წყარო ცვლადი დატვირთვით',
  knobs: [{ key: 'k', label: 'წყარო', min: 0, max: 1, def: 0, options: ['ძაბვის წყარო, 6 V', 'დენის წყარო, 20 mA'] }, { key: 'r', label: 'დატვირთვის წინაღობა', min: 100, max: 500, step: 10, def: 200, show: (v) => eng(v, 'Ω') }],
  draw(p, _t, v) {
    const U = v.k ? 0.02 * v.r : 6, I = v.k ? 0.02 : 6 / v.r, L = 70, R = 330, T = 60, B = 250, path: P2[] = [[L, B], [L, T], [R, T], [R, B], [L, B]];
    p.curve(path, { w: 3 }); flow(p, path, 18, p.acc('s', I * 3.2));
    p.c.fillStyle = '#fff'; p.c.beginPath(); p.c.arc(L, 155, 32, 0, 7); p.c.fill(); p.ring(L, 155, 32, 32, { w: 3 });
    if (v.k) p.arrow(L, 175, L, 135, { color: ink.green, w: 4 }); else { p.text('+', L, 140, { bold: true, color: ink.plus, size: 24 }); p.text('−', L, 170, { bold: true, color: ink.minus, size: 24 }); }
    p.rect(R - 17, 110, 34, 90, '#fff', ink.text, 3, 3); p.text('R', R, 155, { bold: true, color: ink.text, size: 18 }); p.text(eng(v.r, 'Ω'), 270, 155, { size: 16 });
    for (const [i, name, val, k, fixed] of [[0, 'ძაბვა', eng(U, 'V'), U / 10, !v.k], [1, 'დენი', eng(I, 'A'), I / 0.06, !!v.k]] as const) {
      const x = 430 + i * 125, h = 170 * Math.min(1, k); p.rect(x - 34, 70, 68, 170, '#f4f6f5', ink.line, 4); p.rect(x - 34, 240 - h, 68, h, fixed ? ink.green : ink.orange, undefined, 4);
      p.text(name, x, 48, { bold: true, color: ink.text, size: 17 }); p.text(val, x, 264, { bold: true, color: ink.text, size: 18 }); p.text(fixed ? 'უცვლელია' : 'იცვლება', x, 290, { size: 14, color: fixed ? ink.green : '#a35f17' });
    }
    p.text(v.k ? 'დენს წყარო განსაზღვრავს' : 'ძაბვას წყარო განსაზღვრავს', 200, 306, { size: 15 });
  },
  note: (v) => v.k ? 'დენის წყარო დატვირთვის ნებისმიერი წინაღობის შემთხვევაში 20 mA დენს ინარჩუნებს. წინაღობის გაზრდისას ის გამოსავალ ძაბვას ზრდის, რადგან U = I · R.' : 'ძაბვის წყარო დატვირთვაზე ყოველთვის 6 V ძაბვას ინარჩუნებს. წინაღობის შემცირებისას დენი იზრდება, რადგან I = U / R.',
});
export const RealSources = fig({
  h: 345, still: true, label: 'რეალური წყაროს ძაბვის დამოკიდებულება დენზე, იდეალურ წყაროსთან შედარებით',
  knobs: [{ key: 'k', label: 'წყარო', min: 0, max: 1, def: 0, options: ['ძაბვის წყარო', 'დენის წყარო'] }, { key: 'q', label: 'შიდა წინაღობა', min: 0, max: 4, step: 0.05, def: 1.5, show: (v) => eng(Number((10 ** v).toPrecision(2)), 'Ω') }, { key: 'r', label: 'დატვირთვა', min: 60, max: 300, step: 5, def: 120, show: (v) => eng(v, 'Ω') }],
  draw(p, _t, v) {
    const r = Number((10 ** v.q).toPrecision(2)), X = (i: number) => 80 + i * 3400, Y = (u: number) => 280 - u * 33, E = 6, I0 = 0.02;
    axes(p, 80, 280, 445, 40); for (const u of [2, 4, 6]) { p.line(80, Y(u), 440, Y(u), { color: ink.line, w: 1 }); p.text(`${u}`, 70, Y(u), { size: 14, align: 'right' }); } for (const i of [20, 40, 60, 80, 100]) p.text(`${i}`, X(i / 1e3), 298, { size: 14 }); p.text('ძაბვა, V', 82, 24, { size: 14 }); p.text('დენი, mA', 400, 322, { size: 14 });
    if (v.k) p.line(X(I0), 280, X(I0), 44, { color: ink.grey, dash: [6, 5], w: 2.6 }); else p.line(80, Y(E), 440, Y(E), { color: ink.grey, dash: [6, 5], w: 2.6 });
    if (v.k) { const top = Math.min(7, I0 * r); p.line(X(I0), 280, X(I0 - top / r), Y(top), { color: ink.green, w: 4 }); } else { const end = Math.min(0.105, E / r); p.line(80, Y(E), X(end), Y(E - end * r), { color: ink.green, w: 4 }); }
    const m = Math.min(0.105, 7 / v.r); p.line(80, 280, X(m), Y(m * v.r), { color: ink.orange, w: 2.8, dash: [2, 6] });
    const I = v.k ? (I0 * r) / (r + v.r) : E / (r + v.r), U = I * v.r, ideal = v.k ? I0 * v.r : E; p.ball(X(I), Y(U), 9, ink.plus);
    p.text(`U = ${eng(U, 'V')}`, 545, 70, { bold: true, color: ink.text, size: 20 }); p.text(`I = ${eng(I, 'A')}`, 545, 102, { bold: true, color: ink.text, size: 20 }); p.text('იდეალურისგან', 545, 146, { size: 15 }); p.text(`განსხვავდება ${Math.round((1 - U / ideal) * 100)}%-ით`, 545, 168, { size: 15 });
    p.text('ნაცრისფერი: იდეალური', 545, 222, { size: 13.5 }); p.text('მწვანე: რეალური', 545, 244, { size: 13.5, color: ink.green }); p.text('წერტილოვანი: დატვირთვა', 545, 266, { size: 13.5, color: '#a35f17' });
  },
  note: (v) => v.k ? 'დენის წყაროს შიდა წინაღობა მისი პარალელურად არის ჩართული. რაც მეტია ის დატვირთვის წინაღობასთან შედარებით, მით უფრო უახლოვდება მწვანე წრფე იდეალურ, ვერტიკალურ წრფეს.' : 'ძაბვის წყაროს შიდა წინაღობა მასთან მიმდევრობით არის ჩართული. რაც ნაკლებია ის დატვირთვის წინაღობასთან შედარებით, მით უფრო უახლოვდება მწვანე წრფე იდეალურ, ჰორიზონტალურ წრფეს.',
});

/* ---------- PWM ---------- */
export const PwmWave = fig({
  h: 335, label: 'PWM სიგნალი, მისი საშუალო მნიშვნელობა და შუქდიოდის სიკაშკაშე',
  knobs: [{ key: 'd', label: 'შევსების კოეფიციენტი D', min: 0, max: 100, step: 5, def: 30, show: (v) => `${v}%` }, { key: 'f', label: 'სიხშირე', min: 0, max: 7, step: 1, def: 0, show: (v) => eng([1, 2, 5, 10, 25, 50, 100, 200][v], 'Hz') }],
  draw(p, _t, v) {
    const d = v.d / 100, f = [1, 2, 5, 10, 25, 50, 100, 200][v.f], s = p.acc('s', Math.min(f, 3)), n = [2, 2.5, 3, 4, 5, 6, 7, 8][v.f], W = 400, x0 = 60, lo = 230, hi = 70, Y = (u: number) => lo - (u / 5) * (lo - hi), step: P2[] = [];
    for (let x = 0; x <= W; x++) { const a = (((x / W) * n + s) % 1 + 1) % 1; step.push([x0 + x, a < d ? hi : lo]); }
    for (let x = 0; x < W; x++) if (step[x][1] === hi) p.rect(x0 + x, hi, 1.4, lo - hi, '#fbe3c8', undefined, 0);
    axes(p, x0, lo, x0 + W + 10, 45); p.curve(step, { color: ink.orange, w: 3 }); p.line(x0, Y(5 * d), x0 + W, Y(5 * d), { color: ink.green, w: 3.4, dash: [9, 6] });
    p.text('5 V', 50, hi, { size: 14, align: 'right' }); p.text('0', 50, lo, { size: 14, align: 'right' }); p.text('დრო', x0 + W - 6, lo + 18, { size: 14 });
    p.text(`საშუალო ძაბვა ${(5 * d).toFixed(2)} V`, 260, 268, { bold: true, color: ink.green, size: 18 }); p.text(`T = ${eng(1 / f, 's')},  t = ${eng(d / f, 's')}`, 260, 300, { size: 16 });
    const now = ((s + n) % 1 + 1) % 1 < d ? 1 : 0, mix = Math.max(0, Math.min(1, (f - 10) / 30)), b = now * (1 - mix) + d * mix, cx = 555, cy = 130;
    p.glow(cx, cy, 78, '#ff5a3c', b * 0.95); p.c.globalAlpha = 1; p.ball(cx, cy, 24, '#5a2620'); p.ball(cx, cy, 24, '#ff5a3c', '', b); p.text('შუქდიოდი', cx, 226, { bold: true, color: ink.text, size: 15 }); p.text(d === 0 ? 'გამორთულია' : d === 1 ? 'სრულად ანათებს' : f < 25 ? 'ციმციმებს' : 'უწყვეტად ანათებს', cx, 250, { size: 14 });
  },
  note: 'დაბალ სიხშირეზე თვალი თითოეულ ჩართვას ცალკე ამჩნევს. სიხშირის გაზრდისას ციმციმი შეუმჩნეველი ხდება და შუქდიოდი უწყვეტად ანათებს, ხოლო მისი სიკაშკაშე შევსების კოეფიციენტის პროპორციულია. ამიტომ სიკაშკაშის შესაცვლელად ძაბვის შემცირება საჭირო აღარ არის. მაღალი სიხშირის სიგნალი გრაფიკზე შენელებულია.',
});
export const Buck = fig({
  h: 372, label: 'ძაბვის დამწევი იმპულსური გარდამქმნელი: ტრანზისტორი, დიოდი, კოჭა და კონდენსატორი',
  knobs: [{ key: 'd', label: 'შევსების კოეფიციენტი D', min: 20, max: 80, step: 5, def: 40, show: (v) => `${v}%` }],
  draw(p, _t, v) {
    const d = v.d / 100, s = p.acc('s', 0.28), a = s % 1, on = a < d, T = 60, B = 200, xs = 60, sw = 165, xd = 240, xl0 = 275, xl1 = 365, xc = 420, xr = 520;
    const wire = { w: 2.6, color: '#8b9791' }, U = 12 * d;
    p.curve([[xs, B], [xs, T], [sw - 25, T]], wire); p.curve([[sw + 25, T], [xl0, T]], wire); p.curve([[xl1, T], [xr, T], [xr, B], [xs, B]], wire); p.line(xd, T, xd, B, wire); p.line(xc, T, xc, B, wire);
    const loop: P2[] = on ? [[xs, B], [xs, T], [xr, T], [xr, B], [xs, B]] : [[xd, B], [xd, T], [xr, T], [xr, B], [xd, B]]; flow(p, loop, on ? 22 : 16, p.acc('q', 0.18), on ? ink.orange : ink.purple);
    p.c.fillStyle = '#fff'; p.c.beginPath(); p.c.arc(xs, 130, 24, 0, 7); p.c.fill(); p.ring(xs, 130, 24, 24, { w: 2.6 }); p.text('12 V', xs, 130, { bold: true, color: ink.text, size: 14 });
    p.rect(sw - 25, T - 16, 50, 32, '#fff', undefined, 0); p.line(sw - 25, T, on ? sw + 25 : sw + 18, on ? T : T - 20, { w: 4, color: on ? ink.green : ink.plus }); p.ball(sw - 25, T, 4.5, ink.text); p.ball(sw + 25, T, 4.5, ink.text); p.text('ტრანზისტორი', sw, T - 34, { size: 14 });
    p.rect(xd - 13, 116, 26, 30, '#fff', undefined, 0); p.shape([[xd - 12, 143], [xd + 12, 143], [xd, 120]], on ? '#c9d2ce' : ink.purple); p.line(xd - 12, 119, xd + 12, 119, { w: 3, color: on ? '#9aa8a2' : ink.purple }); p.text('დიოდი', xd - 20, 166, { size: 14, align: 'right' });
    p.rect(xl0, T - 14, xl1 - xl0, 28, '#fff', undefined, 0); const c: P2[] = []; for (let i = 0; i <= 80; i++) { const k = i / 80; c.push([xl0 + k * 90, T - Math.abs(Math.sin(k * Math.PI * 5)) * 15]); } p.curve(c, { w: 3.4, color: '#a35f17' }); p.text('კოჭა', 320, T - 34, { size: 14 });
    p.rect(xc - 14, 122, 28, 14, '#fff', undefined, 0); p.line(xc - 16, 122, xc + 16, 122, { w: 4 }); p.line(xc - 16, 136, xc + 16, 136, { w: 4 }); p.rect(xr - 14, 98, 28, 64, '#fff', ink.text, 3, 2.6); p.text(`${U.toFixed(1)} V`, xr + 58, 130, { bold: true, color: ink.green, size: 19 }); p.text('დატვირთვა', xr + 64, 160, { size: 14 });
    // კოჭის დენი: ჩართვისას იზრდება, გამორთვისას მცირდება
    const x0 = 70, W = 500, top = 262, bot = 330, n = 4, y = (q: number) => { const k = ((q % 1) + 1) % 1; return k < d ? k / d : 1 - (k - d) / (1 - d); }; axes(p, x0, bot, x0 + W, 240); const g: P2[] = []; for (let x = 0; x <= W; x += 2) { const q = (x / W) * n; if (((q % 1) + 1) % 1 < d) p.rect(x0 + x, top, 2.4, bot - top, '#eaf4ef', undefined, 0); g.push([x0 + x, bot - 24 - y(q) * 34]); } p.curve(g, { w: 3, color: '#a35f17' }); const q = (Math.floor(s) % n) + a; p.ball(x0 + (q / n) * W, bot - 24 - y(q) * 34, 7, ink.plus);
    p.text('კოჭის დენი', x0 + 4, 226, { size: 14, align: 'left' }); p.text(on ? 'ტრანზისტორი ღიაა, კოჭა ენერგიას აგროვებს' : 'ტრანზისტორი ჩაკეტილია, კოჭა ენერგიას გასცემს', 320, 354, { bold: true, color: ink.text, size: 15.5 });
  },
  note: (v) => `ტრანზისტორი პერიოდის ${v.d}%-ის განმავლობაში ღიაა. ამ დროს დენი წყაროდან მოდის და კოჭაში იზრდება. ჩაკეტვის შემდეგ კოჭა დენს ინარჩუნებს და ის დიოდის გავლით იკვრება. გამოსავალი ძაბვა საშუალო მნიშვნელობის ტოლია: ${v.d / 100} · 12 = ${(0.12 * v.d).toFixed(1)} V.`,
});
