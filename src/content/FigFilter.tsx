import { eng } from '../model/library';
import { ink, type Pen } from '../ui/Figure';
import { fig } from './FigDirect';

type P2 = [number, number];
const TAU = 2 * Math.PI, sig = (v: number, n = 3) => Number(v.toPrecision(n));
const wave = (p: Pen, x0: number, x1: number, y: number, f: (s: number) => number, color: string, w = 2.8) => p.curve(Array.from({ length: Math.round((x1 - x0) / 2) + 1 }, (_, i): P2 => [x0 + i * 2, y - f((i * 2) / (x1 - x0))]), { color, w });

/** სიგნალის გზა სამ საფეხურში: კოეფიციენტები მრავლდება, ხოლო დეციბელები იკრიბება. */
export const DecibelChain = fig({
  h: 260, label: 'სამი მიმდევრობითი საფეხურის გაძლიერება დეციბელებში', still: true,
  knobs: [{ key: 'a', label: 'წინა გამაძლიერებელი', min: 0, max: 60, step: 2, def: 40, show: (v) => `+${v} dB` }, { key: 'b', label: 'კაბელი', min: -40, max: 0, step: 2, def: -6, show: (v) => `${String(v).replace('-', '−')} dB` }, { key: 'c', label: 'გამაძლიერებელი', min: 0, max: 40, step: 2, def: 20, show: (v) => `+${v} dB` }],
  draw(p, _t, v) {
    const g = [v.a, v.b, v.c], names = ['წინა გამაძლ.', 'კაბელი', 'გამაძლიერებელი']; let u = 2e-3; const X = [40, 215, 390, 565];
    X.forEach((x, i) => { p.text(eng(sig(u), 'V'), x + (i === 3 ? 10 : 0), 62, { bold: true, color: ink.text, size: 16 }); p.ball(x, 95, 6, ink.green); if (i < 3) { p.line(x + 6, 95, x + 34, 95, { color: ink.soft }); p.rect(x + 34, 68 + 4, 108, 48, '#fff', g[i] < 0 ? ink.orange : ink.green, 8, 2.4); p.text(`${g[i] > 0 ? '+' : ''}${g[i]} dB`.replace('-', '−'), x + 88, 96, { bold: true, color: g[i] < 0 ? '#a35f17' : ink.green, size: 17 }); p.text(names[i], x + 88, 138, { size: 13.5 }); p.arrow(x + 142, 95, X[i + 1] - 7, 95, { color: ink.soft, w: 2 }); p.text(`×${sig(10 ** (g[i] / 20))}`, x + 88, 160, { size: 14, color: ink.text }); u *= 10 ** (g[i] / 20); } });
    const s = g[0] + g[1] + g[2]; p.text(`${g[0]} ${g[1] < 0 ? '−' : '+'} ${Math.abs(g[1])} + ${g[2]} = ${String(s).replace('-', '−')} dB`, 320, 200, { bold: true, color: ink.text, size: 19 }); p.text(`სულ ×${sig(10 ** (s / 20)).toLocaleString('en').replace(/,/g, ' ')}`, 320, 230, { size: 16 });
  },
  note: 'შესავალი სიგნალი 2 mV-ია. ყოველი საფეხურის კოეფიციენტი წინა საფეხურისას უნდა გავამრავლოთ, ხოლო დეციბელები უბრალოდ იკრიბება. კაბელი სიგნალს ასუსტებს, ამიტომ მისი მნიშვნელობა უარყოფითია.',
});
/** კოჭაზე ძაბვა და დენი: სიხშირის ზრდისას დენი მცირდება და ყოველთვის 90°-ით ჩამორჩება. */
export const CoilLag = fig({
  h: 300, label: 'კოჭაზე დენი ძაბვას მეოთხედი პერიოდით ჩამორჩება', knobs: [{ key: 'f', label: 'სიხშირე', min: 1, max: 5, step: 0.5, def: 1, show: (v) => `${v * 50} Hz` }],
  draw(p, t, v) {
    const n = v.f, w = t * 1.4, A = 78 / n; p.line(60, 105, 470, 105, { color: ink.line }); wave(p, 60, 470, 105, (s) => 62 * Math.sin(TAU * n * s - w * n), ink.orange); p.text('ძაბვა', 34, 60, { bold: true, color: '#a35f17', size: 15 });
    p.line(60, 235, 470, 235, { color: ink.line }); wave(p, 60, 470, 235, (s) => A * 0.7 * Math.sin(TAU * n * s - w * n - Math.PI / 2) , ink.minus); p.text('დენი', 34, 195, { bold: true, color: ink.minus, size: 15 });
    p.rect(492, 60, 136, 180, '#fff', ink.line, 8); p.text('L = 1 H', 560, 86, { size: 15 }); p.text('ინდუქციური', 560, 116, { size: 14 }); p.text('წინაღობა', 560, 134, { size: 14 }); p.text(eng(sig(TAU * 50 * n), 'Ω'), 560, 158, { bold: true, color: ink.text, size: 18 }); p.text('დენი 1 V-ზე', 560, 192, { size: 14 }); p.text(eng(sig(1 / (TAU * 50 * n)), 'A'), 560, 216, { bold: true, color: ink.minus, size: 18 });
  },
  note: 'ძაბვის ამპლიტუდა უცვლელია. როდესაც ძაბვა მაქსიმალურია, დენი ყველაზე სწრაფად იცვლება, თუმცა იმ მომენტში ნულის ტოლია. დენი მაქსიმუმს მეოთხედი პერიოდით გვიან აღწევს. სიხშირის გაზრდისას ინდუქციური წინაღობა იზრდება და დენი მცირდება.',
});
/** თავისუფალი რხევა: ენერგია კონდენსატორიდან კოჭაში გადადის და უკან ბრუნდება. */
export const LcSwing = fig({
  h: 330, label: 'ენერგიის გადასვლა კონდენსატორსა და კოჭას შორის', knobs: [{ key: 'd', label: 'წრედის წინაღობა', min: 0, max: 2, def: 1, options: ['ნული', 'მცირე', 'დიდი'] }],
  draw(p, t, v) {
    const T = 4, per = [14, 14, 9][v.d], s = p.acc('s', 1) % per, k = [0, 0.16, 0.6][v.d], e = Math.exp(-k * s), a = (s / T) * TAU, q = e * Math.cos(a), i = -e * Math.sin(a); void t;
    p.curve([[110, 60], [330, 60], [330, 100]], { color: ink.text, w: 3 }); p.curve([[110, 60], [110, 128]], { color: ink.text, w: 3 }); p.curve([[110, 152], [110, 240], [330, 240], [330, 200]], { color: ink.text, w: 3 });
    p.line(76, 128, 144, 128, { color: ink.text, w: 5 }); p.line(76, 152, 144, 152, { color: ink.text, w: 5 }); const n = Math.round(Math.abs(q) * 5); for (let j = 0; j < n; j++) { const x = 110 + (j - (n - 1) / 2) * 14; p.ball(x, 114, 5.5, q > 0 ? ink.plus : ink.minus, q > 0 ? '+' : '-'); p.ball(x, 166, 5.5, q > 0 ? ink.minus : ink.plus, q > 0 ? '-' : '+'); }
    for (let j = 0; j < 4; j++) p.ring(330, 112 + j * 25, 13, 12.5, { color: ink.copper, w: 4 }, -Math.PI / 2, Math.PI / 2); p.glow(330, 150, 74, ink.purple, Math.abs(i) * 0.5); if (Math.abs(i) > 0.12) { const L = 22 * Math.abs(i) + 12, m = i > 0 ? -1 : 1; p.arrow(220 - m * L, 60, 220 + m * L, 60, { color: ink.minus, w: 4 }); p.arrow(220 + m * L, 240, 220 - m * L, 240, { color: ink.minus, w: 4 }); }
    p.text('C', 58, 140, { bold: true, size: 17 }); p.text('L', 374, 150, { bold: true, size: 17 });
    const bar = (x: number, h: number, c: string, name: string) => { p.rect(x, 70, 44, 150, '#eef2f0', ink.line, 5); if (h > 0.01) p.rect(x, 220 - 150 * h, 44, 150 * h, c, undefined, 5); p.text(name, x + 22, 238, { size: 13.5 }); }; bar(420, q * q, ink.orange, 'ელექტრ.'); bar(495, i * i, ink.purple, 'მაგნიტ.'); bar(570, 1 - e * e, ink.grey, 'სითბო'); p.text('ენერგია', 517, 48, { bold: true, color: ink.text, size: 16 });
    p.line(40, 292, 600, 292, { color: ink.line }); p.curve(Array.from({ length: 141 }, (_, j): P2 => { const u = (j / 140) * per; return [40 + j * 4, 292 - 26 * Math.exp(-k * u) * Math.cos((u / T) * TAU)]; }), { color: ink.orange, w: 2.2 }); p.ball(40 + (s / per) * 560, 292 - 26 * q, 6, ink.text);
  },
  note: (v) => v.d === 0 ? 'წინაღობის გარეშე ენერგია კონდენსატორსა და კოჭას შორის უსასრულოდ გადადიოდა. ქვედა გრაფიკზე კონდენსატორის ძაბვაა ნაჩვენები.' : 'ლურჯი ისარი დენის მიმართულებას გვიჩვენებს. ყოველი რხევისას ენერგიის ნაწილი წინაღობაზე სითბოდ გარდაიქმნება, ამიტომ რხევა ქრება. რაც მეტია წინაღობა, მით უფრო სწრაფად ქრება.',
});
/** იძულებითი რხევა მიმდევრობით RLC წრედში; სიხშირე რეზონანსულის ნაწილებშია. */
export const rlcParts = (x: number, r: number) => { const xl = x, xc = 1 / x, z = Math.hypot(r, xl - xc); return { ur: r / z, ul: xl / z, uc: xc / z }; };
export const RlcArrows = fig({
  h: 340, label: 'ძაბვები RLC წრედის კომპონენტებზე სხვადასხვა სიხშირის დროს', still: true, knobs: [{ key: 'x', label: 'სიხშირე', min: -0.5, max: 0.5, step: 0.02, def: 0, show: (v) => `${sig(10 ** v, 3)} · f₀` }, { key: 'r', label: 'წინაღობა', min: 0, max: 2, def: 1, options: ['დიდი', 'საშუალო', 'მცირე'] }],
  draw(p, _t, v) {
    const r = [1, 0.5, 0.25][v.r], q = rlcParts(10 ** v.x, r), K = [90, 60, 34][v.r], x0 = 90, y0 = 170; p.line(50, y0, 300, y0, { color: ink.line }); p.line(x0, 24, x0, 316, { color: ink.line });
    p.arrow(x0, y0, x0 + q.ur * K, y0, { color: ink.green, w: 4 }); p.arrow(x0, y0, x0, y0 - q.ul * K, { color: ink.purple, w: 4 }); p.arrow(x0, y0, x0, y0 + q.uc * K, { color: ink.orange, w: 4 });
    p.text('კოჭა', x0 - 44, y0 - Math.max(24, q.ul * K * 0.7), { color: ink.purple, bold: true, size: 14 }); p.text('კონდ.', x0 - 44, y0 + Math.max(24, q.uc * K * 0.7), { color: '#a35f17', bold: true, size: 14 });
    const d = (q.ul - q.uc) * K; p.arrow(x0, y0, x0 + q.ur * K, y0 - d, { color: ink.text, w: 3 }); p.line(x0 + q.ur * K, y0, x0 + q.ur * K, y0 - d, { color: ink.grey, w: 1.6, dash: [5, 4] }); p.text('წყარო', x0 + q.ur * K + 36, y0 - d - (d >= 0 ? 12 : -14), { bold: true, color: ink.text, size: 14 }); if (Math.abs(d) > 14 || true) p.text('რეზისტორი', x0 + 128, y0 + (d > 8 ? 18 : -14) * (d > 8 ? 1 : d < -8 ? 1 : -1.4), { bold: true, color: ink.green, size: 14 });
    const bar = (y: number, u: number, c: string, name: string) => { p.text(name, 330, y - 15, { size: 14.5, align: 'left' }); p.rect(330, y - 4, 230, 16, '#eef2f0', ink.line, 4); p.rect(330, y - 4, Math.max(3, Math.min(230, u * 54)), 16, c, undefined, 4); p.text(`${sig(u, 2)}`, 592, y + 4, { bold: true, color: ink.text, size: 16 }); };
    p.text('ძაბვა წყაროს ძაბვასთან შედარებით', 470, 42, { size: 15, bold: true, color: ink.text }); bar(92, q.ur, ink.green, 'რეზისტორი'); bar(154, q.ul, ink.purple, 'კოჭა'); bar(216, q.uc, ink.orange, 'კონდენსატორი'); p.text(Math.abs(v.x) < 0.011 ? 'რეზონანსი: დენი მაქსიმალურია' : v.x < 0 ? 'კონდენსატორის გავლენა მეტია' : 'კოჭის გავლენა მეტია', 460, 280, { bold: true, color: Math.abs(v.x) < 0.011 ? ink.green : ink.soft, size: 16 });
  },
  note: 'კოჭისა და კონდენსატორის ძაბვები ყოველ მომენტში საპირისპირო ნიშნისაა, ამიტომ ისინი ერთმანეთს აკლდება. შავი ისარი წყაროს ძაბვაა, რომლის სიგრძე ყოველთვის ერთნაირია. რეზონანსის დროს კოჭისა და კონდენსატორის ძაბვები ერთმანეთს სრულად აბათილებს და წყაროს მთელი ძაბვა რეზისტორზე ეცემა.',
});
/** 10 V მუდმივი ძაბვა 3 V ამპლიტუდის 1 kHz პულსაციით; დატვირთვა 100 Ω, ორივე ფილტრის ზღვარი 100 Hz. */
export const ripple = (lc: boolean) => (lc ? { dc: 10, ac: 3 / (100 - 1) } : { dc: 5, ac: 3 / 2 / Math.hypot(1, 10) });
export const LcRipple = fig({
  h: 300, label: 'კვების ძაბვის პულსაცია RC და LC ფილტრის შემდეგ', knobs: [{ key: 'k', label: 'ფილტრი', min: 0, max: 1, def: 1, options: ['RC', 'LC'] }],
  draw(p, t, v) {
    const g = ripple(!!v.k), Y = (u: number) => 236 - u * 14.5; p.line(70, 236, 440, 236, { color: ink.soft }); p.line(70, 236, 70, 30, { color: ink.soft }); [5, 10].forEach((u) => { p.line(70, Y(u), 440, Y(u), { color: ink.line, w: 1.2 }); p.text(`${u} V`, 44, Y(u), { size: 14 }); });
    wave(p, 70, 440, 0, (s) => -Y(10 + 3 * Math.sin(TAU * 4 * s - t * 3)), ink.grey, 2); wave(p, 70, 440, 0, (s) => -Y(p.ease('d', g.dc, 5) + g.ac * Math.sin(TAU * 4 * s - t * 3 - 2.8)), ink.green, 4); p.text('შესავალი', 130, 24, { color: ink.soft, size: 14 }); p.text('დრო', 440, 256, { size: 14 });
    p.rect(464, 60, 160, 160, '#fff', ink.line, 8); p.text('გამოსავალი', 544, 84, { bold: true, color: ink.green, size: 15 }); p.text('საშუალო ძაბვა', 544, 114, { size: 14 }); p.text(`${g.dc} V`, 544, 138, { bold: true, color: ink.text, size: 19 }); p.text('პულსაციის ამპლიტუდა', 544, 172, { size: 12.5 }); p.text(eng(sig(g.ac, 2), 'V'), 544, 198, { bold: true, color: ink.text, size: 19 }); p.text(v.k ? 'ძაბვა კოჭაზე თითქმის არ იკარგება' : 'ძაბვის ნახევარი რეზისტორზე ეცემა', 255, 280, { bold: true, color: v.k ? ink.green : ink.plus, size: 15 });
  },
  note: 'შესავალზე 10 V მუდმივი ძაბვაა, რომელსაც 1 kHz სიხშირის პულსაცია ემატება. ორივე ფილტრის ზღვრული სიხშირე 100 Hz-ია, ხოლო დატვირთვა 100 Ω. RC ფილტრის რეზისტორის წინაღობაც 100 Ω-ია, ამიტომ მასზე ძაბვის ნახევარი იკარგება. LC ფილტრი პულსაციას უფრო მეტად ასუსტებს და მუდმივ ძაბვას თითქმის არ ამცირებს.',
});
