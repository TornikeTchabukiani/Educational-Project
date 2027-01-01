import { eng } from '../model/library';
import { ink, type Pen, rnd } from '../ui/Figure';
import { fig } from './FigDirect';

type P2 = [number, number];
const TAU = 2 * Math.PI;
/** ჰაერის ნაწილაკები, რომლებიც ადგილზე ირხევა; phase წყაროსთან რხევის ფაზაა. */
function air(p: Pen, x0: number, x1: number, y0: number, y1: number, phase: number, amp: number, k: number, dir = 1) {
  const step = 11, rows = Math.floor((y1 - y0) / 13);
  for (let i = 0; i * step < x1 - x0; i++) for (let j = 0; j <= rows; j++) {
    const x = x0 + i * step + (rnd(i * 31 + j) - 0.5) * 7, away = dir > 0 ? x - x0 : x1 - x, d = amp * Math.sin(phase - k * away), mark = i === 14 && j === 4;
    p.ball(x + dir * d, y0 + j * 13 + (rnd(i + j * 57) - 0.5) * 6, mark ? 5 : 2.4, mark ? ink.plus : ink.grey);
  }
}
const graph = (p: Pen, x: number, y: number, w: number, h: number, f: (s: number) => number, color: string, name: string) => {
  p.line(x, y, x + w, y, { color: ink.line, w: 1.5 }); const c: P2[] = []; for (let s = 0; s <= w; s += 2) c.push([x + s, y - f(s / w) * h]); p.curve(c, { color, w: 3 });
  p.ball(c[c.length - 1][0], c[c.length - 1][1], 6, color); p.text(name, x - 12, y, { bold: true, align: 'right', color: ink.text, size: 16 });
};

/* ---------- დინამიკი ---------- */
export const SpeakerCone = fig({
  h: 330, label: 'დინამიკის ჭრილი: დენიანი კოჭა კონუსს არხევს და ჰაერში ტალღას ქმნის',
  knobs: [{ key: 'm', label: 'დენი', min: 0, max: 1, def: 0, options: ['ცვლადი', 'მუდმივი'] }, { key: 'a', label: 'დენის ამპლიტუდა', min: 0, max: 1, def: 0.7, show: (v) => `${Math.round(v * 60)} mA` }, { key: 'f', label: 'სიხშირე', min: 0.5, max: 1.6, def: 0.8, show: (v) => (v < 0.85 ? 'დაბალი ბგერა' : v < 1.25 ? 'საშუალო ბგერა' : 'მაღალი ბგერა') }],
  draw(p, _t, v) {
    const ac = v.m === 0, ph = p.acc('ph', TAU * v.f), on = p.ease('on', ac ? 1 : 0, 3), dc = p.ease('dc', ac ? 0 : v.a, 4), i = on * v.a * Math.sin(ph) + dc, d = i * 16, heat = p.ease('heat', ac ? 0 : v.a, 0.6);
    p.rect(34, 50, 46, 200, '#8d949a', undefined, 4); p.rect(80, 124, 84, 52, '#8d949a', undefined, 2); p.rect(80, 50, 78, 36, '#8d949a', undefined, 2); p.rect(80, 214, 78, 36, '#8d949a', undefined, 2);
    p.text('N', 112, 150, { bold: true, color: '#fff' }); p.text('S', 112, 68, { bold: true, color: '#fff' }); p.text('S', 112, 232, { bold: true, color: '#fff' });
    for (const x of [90, 176]) { p.arrow(x, 122, x, 90, { color: ink.purple, w: 1.6, alpha: 0.55 }); p.arrow(x, 178, x, 210, { color: ink.purple, w: 1.6, alpha: 0.55 }); }
    p.glow(140 + d, 105, 46, '#ff5a1f', heat * 0.9); p.glow(140 + d, 195, 46, '#ff5a1f', heat * 0.9);
    p.line(118 + d, 116, 186 + d, 116, { color: ink.soft, w: 2 }); p.line(118 + d, 184, 186 + d, 184, { color: ink.soft, w: 2 });
    for (const [y, s] of [[105, 1], [195, -1]]) for (let k = 0; k < 4; k++) { const x = 124 + k * 12 + d; p.ball(x, y, 5.4, ink.copper); if (Math.abs(i) > 0.06) { if (i * s < 0) p.ball(x, y, 1.9, '#fff'); else { p.line(x - 2.4, y - 2.4, x + 2.4, y + 2.4, { color: '#fff', w: 1.5 }); p.line(x - 2.4, y + 2.4, x + 2.4, y - 2.4, { color: '#fff', w: 1.5 }); } } }
    p.line(158, 50, 262, 34, { color: '#5d656b', w: 4 }); p.line(158, 250, 262, 266, { color: '#5d656b', w: 4 });
    p.curve([[186 + d, 184], [246 + d, 252], [262, 262]], { color: ink.text, w: 4 }); p.curve([[186 + d, 116], [246 + d, 48], [262, 38]], { color: ink.text, w: 4 });
    const cap: P2[] = []; for (let q = -1; q <= 1.01; q += 0.1) cap.push([188 + d + 15 * (1 - q * q), 150 + q * 36]); p.curve(cap, { color: ink.text, w: 3 });
    if (Math.abs(i) > 0.05) p.arrow(212 + d, 150, 212 + d + i * 46, 150, { color: ink.green, w: 4 });
    air(p, 290, 620, 44, 252, ph, on * v.a * 10, 0.055 * v.f);
    p.text('მაგნიტი', 96, 24, { bold: true, color: ink.text, size: 15 }); p.text('კონუსი', 226, 14, { bold: true, color: ink.text, size: 15 }); p.text('ჰაერი', 455, 20, { bold: true, color: ink.text, size: 15 });
    graph(p, 130, 300, 470, 20, (s) => on * v.a * Math.sin(ph - (1 - s) * 12) + dc, ink.minus, 'კოჭის დენი');
  },
  note: (v) => (v.m === 0 ? 'წერტილი და ჯვარი კოჭის ხვიებში დენის მიმართულებას გვიჩვენებს, ხოლო მწვანე ისარი ძალას. დენის მიმართულების შეცვლისას ძალის მიმართულებაც იცვლება. ყურადღება მიაქციე წითელ ნაწილაკს: ის ტალღასთან ერთად არ მიდის და ერთ ადგილზე ირხევა. რხევა რომ კარგად ჩანდეს, სურათზე ის მრავალჯერ გაზრდილი და შენელებულია.' : 'მუდმივი დენის დროს კონუსი ერთ მხარეს გადაიწევა და იქვე რჩება. ჰაერი აღარ ირხევა და ხმა არ ისმის, თუმცა კოჭა ცხელდება.'),
});
export const WaveSize = fig({
  h: 270, still: true, label: 'ბგერის ტალღის სიგრძე ადამიანთან და დინამიკთან შედარებით', knobs: [{ key: 'k', label: 'სიხშირე', min: 1.95, max: 3.7, def: 2.3, show: (v) => eng(Number((10 ** v).toPrecision(2)), 'Hz') }],
  draw(p, _t, v) {
    const f = Number((10 ** v.k).toPrecision(2)), L = 343 / f, M = 140, X = 40, Y = 130, w = L * M;
    const c: P2[] = []; for (let x = 0; x <= 410; x += Math.min(2, w / 14)) c.push([X + x, Y - Math.sin((x / w) * TAU) * 46]); p.curve(c, { color: ink.minus, w: w < 24 ? 1.6 : 3 });
    if (w <= 430) { p.line(X, 196, X, 214, { color: ink.plus }); p.line(X + w, 196, X + w, 214, { color: ink.plus }); p.line(X, 205, X + w, 205, { color: ink.plus, w: 3 }); }
    p.text(`ტალღის სიგრძე ${L >= 1 ? `${L.toFixed(1)} m` : `${(L * 100).toFixed(L < 0.1 ? 1 : 0)} cm`}`, X, 238, { bold: true, color: ink.plus, align: 'left' });
    const hx = 545, foot = 240, H = 1.7 * M; p.ball(hx, foot - H + 16, 15, '#b9c4bf'); p.rect(hx - 17, foot - H + 35, 34, 92, '#b9c4bf', undefined, 13); p.rect(hx - 15, foot - 118, 13, 118, '#b9c4bf', undefined, 5); p.rect(hx + 2, foot - 118, 13, 118, '#b9c4bf', undefined, 5); p.text('1.7 m', hx, 256, { bold: true });
    const s = 0.16 * M; p.rect(495 - 8, 180 - s / 2, 8, s, ink.text, undefined, 2); p.shape([[487, 180 - 5], [487, 180 + 5], [474, 180 + 9], [474, 180 - 9]], '#5d656b'); p.text('16 cm', 482, 212, { size: 14 });
  },
  note: 'ბგერის ტალღა, ადამიანი და 16-სანტიმეტრიანი დინამიკი ერთსა და იმავე მასშტაბშია დახატული. დაბალი ბგერის ტალღის სიგრძე დინამიკის ზომაზე გაცილებით მეტია, ამიტომ ჰაერი პატარა კონუსს გვერდიდან უვლის და წნევა კონუსის ორივე მხარეს თანაბრდება. ამიტომ დაბალ ბგერას დიდი კონუსი და დახურული ყუთი სჭირდება.',
});

/* ---------- მიკროფონი ---------- */
export const MicDynamic = fig({
  h: 330, label: 'დინამიკური მიკროფონი: ბგერა კოჭას არხევს და მაგნიტის ველში ძაბვას აღძრავს',
  knobs: [{ key: 'a', label: 'ხმამაღლობა', min: 0, max: 1, def: 0.7, show: (v) => (v < 0.05 ? 'სიჩუმე' : v < 0.4 ? 'ჩურჩული' : v < 0.75 ? 'საუბარი' : 'ყვირილი') }, { key: 'f', label: 'სიხშირე', min: 0.5, max: 1.5, def: 0.8, show: (v) => (v < 0.8 ? 'დაბალი ბგერა' : v < 1.2 ? 'საშუალო ბგერა' : 'მაღალი ბგერა') }],
  draw(p, _t, v) {
    const ph = p.acc('ph', TAU * v.f), k = 0.055 * v.f, X = 372, a = p.ease('a', v.a), at = ph - k * (X - 40), d = a * 12 * Math.sin(at), u = a * (v.f / 1.5) * Math.cos(at);
    air(p, 40, X - 22, 40, 196, ph, a * 10, k);
    p.rect(478, 28, 44, 184, '#8d949a', undefined, 4); p.rect(402, 96, 78, 48, '#8d949a', undefined, 2); p.rect(412, 28, 70, 32, '#8d949a', undefined, 2); p.rect(412, 180, 70, 32, '#8d949a', undefined, 2); p.text('N', 456, 120, { bold: true, color: '#fff' }); p.text('S', 456, 44, { bold: true, color: '#fff' }); p.text('S', 456, 197, { bold: true, color: '#fff' });
    const m: P2[] = []; for (let q = -1; q <= 1.01; q += 0.05) m.push([X + d * Math.min(1, (1 - Math.abs(q)) * 3) - 9 * (1 - q * q), 120 + q * 90]); p.curve(m, { color: ink.text, w: 4 }); p.ball(X, 30, 4, ink.text); p.ball(X, 210, 4, ink.text);
    for (const y of [88, 152]) { p.line(X + d - 2, y, X + 72 + d, y, { color: ink.soft, w: 2 }); for (let i = 0; i < 4; i++) p.ball(X + 36 + i * 11 + d, y + (y < 100 ? -9 : 9), 5, ink.copper); }
    p.arrow(330, 226, 330 + 40 * Math.sign(Math.cos(at)) * Math.min(1, a * 4) * Math.abs(Math.cos(at)), 226, { color: ink.green, w: 4 }); p.text('სიჩქარე', 370, 247, { size: 15, color: ink.green, bold: true });
    p.text('ბგერა', 190, 18, { bold: true, color: ink.text, size: 15 }); p.text('მემბრანა', X - 6, 12, { bold: true, color: ink.text, size: 15 });
    const g = p.ease('g', u, 40); p.ring(584, 120, 30, 30, { color: ink.text, w: 2.5 }); p.line(584, 120, 584 + Math.sin(g * 1.1) * 24, 120 - Math.cos(g * 1.1) * 24, { color: ink.plus, w: 3 }); p.text('mV', 584, 168, { bold: true }); p.line(522, 104, 555, 112, { color: ink.copper, w: 3 }); p.line(522, 136, 555, 128, { color: ink.copper, w: 3 });
    graph(p, 100, 293, 500, 24, (s) => a * (v.f / 1.5) * Math.cos(at - (1 - s) * 13), ink.plus, 'ძაბვა');
  },
  note: 'ეს მიკროფონი შებრუნებული დინამიკია: ჰაერი მემბრანას არხევს, მასზე დამაგრებული კოჭა მაგნიტის ველში მოძრაობს და ინდუქციის შედეგად ძაბვა აღიძვრება. ძაბვა მემბრანის სიჩქარის პროპორციულია: შუა მდებარეობაში ის მაქსიმალურია, უკიდურეს მდებარეობებში კი, სადაც მემბრანა წამიერად ჩერდება, ნულის ტოლია.',
});
export const MicElectret = fig({
  h: 320, label: 'ელექტრეტული მიკროფონი: დამუხტული კონდენსატორი, რომლის ფირფიტა ირხევა', knobs: [{ key: 'a', label: 'ხმამაღლობა', min: 0, max: 1, def: 0.7, show: (v) => (v < 0.05 ? 'სიჩუმე' : v < 0.4 ? 'ჩურჩული' : v < 0.75 ? 'საუბარი' : 'ყვირილი') }],
  draw(p, _t, v) {
    const ph = p.acc('ph', TAU * 0.7), a = p.ease('a', v.a), at = ph - 0.04 * 110, d = a * 13 * Math.sin(at), M = 172, B = 236;
    air(p, 24, M - 26, 50, 190, ph, a * 9, 0.04);
    const X = (q: number) => M + d * (1 - q * q), m: P2[] = []; for (let q = -1; q <= 1.01; q += 0.05) m.push([X(q), 120 + q * 84]); p.curve(m, { color: ink.text, w: 5 }); p.rect(B, 36, 12, 168, ink.copper, undefined, 2);
    for (let i = 0; i < 6; i++) { const q = -0.75 + i * 0.3, y = 120 + q * 84; p.ball(X(q) + 10, y, 6, ink.minus, '-'); p.ball(B - 9, y, 6, ink.plus, '+'); }
    p.arrow(M + 4 + d, 222, B - 2, 222, { color: ink.purple, w: 2.4 }); p.arrow(B - 2, 222, M + 4 + d, 222, { color: ink.purple, w: 2.4 }); p.text('d', (M + d + B) / 2, 240, { bold: true, color: ink.purple }); p.text('მემბრანა', M - 8, 20, { bold: true, color: ink.text, size: 15 }); p.text('ფირფიტა', B + 34, 20, { bold: true, color: ink.text, size: 15 });
    // კონდენსატორის ძაბვა და გამოსავალი
    const uc = 1 - d / (B - M), bar = (x: number, h: number, c: string, name: string) => { p.rect(x, 60, 30, 130, '#eef2f0', ink.line, 4); p.rect(x, 190 - h, 30, h, c, undefined, 4); p.text(name, x + 15, 44, { bold: true, color: ink.text, size: 15 }); };
    bar(312, 65 * uc, ink.purple, 'U = Q/C'); p.line(B + 12, 120, 306, 120, { color: ink.copper, w: 3 }); p.arrow(350, 120, 380, 120, { color: ink.soft, w: 2.5 });
    p.rect(384, 84, 124, 72, '#fff', ink.text, 10, 2.5); p.text('ტრანზისტორი', 446, 110, { bold: true, color: ink.text, size: 14 }); p.text('კაფსულაში', 446, 132, { size: 14 });
    p.arrow(511, 120, 542, 120, { color: ink.soft, w: 2.5 }); const out = -a * Math.sin(at); p.ring(580, 120, 32, 32, { color: ink.text, w: 2.5 }); p.line(580, 120, 580 + Math.sin(out * 1.1) * 25, 120 - Math.cos(out * 1.1) * 25, { color: ink.plus, w: 3 }); p.text('სიგნალი', 580, 172, { bold: true, color: ink.text, size: 15 });
    graph(p, 110, 285, 490, 22, (s) => -a * Math.sin(at - (1 - s) * 13), ink.plus, 'სიგნალი');
  },
  note: 'მემბრანას მუდმივი მუხტი დამზადებისას გადაეცემა. ბგერის გავლენით მემბრანა ფირფიტას უახლოვდება და შორდება, ამიტომ ტევადობა იცვლება. მუხტი უცვლელია, ამიტომ ძაბვა იცვლება. მას კაფსულაში მდებარე პატარა ტრანზისტორი აძლიერებს.',
});
export const Decibels = fig({
  h: 250, still: true, label: 'ბგერის დონე დეციბელებში, წნევა და მიკროფონის ძაბვა', knobs: [{ key: 'L', label: 'ბგერის დონე', min: 0, max: 120, step: 2, def: 60, show: (v) => `${v} dB` }],
  draw(p, _t, v) {
    const X = (L: number) => 45 + L * 4.55, c = v.L < 50 ? ink.green : v.L < 86 ? ink.yellow : ink.plus; p.rect(X(0), 92, 546, 22, '#eef2f0', ink.line, 6); if (v.L > 0) p.rect(X(0), 92, Math.max(8, v.L * 4.55), 22, c, undefined, 6);
    for (let L = 0; L <= 120; L += 20) { p.line(X(L), 114, X(L), 121, { color: ink.soft, w: 1.5 }); p.text(String(L), X(L), 133, { size: 14 }); }
    for (const [L, n, y] of [[0, 'სმენის ზღვარი', 68], [30, 'ჩურჩული', 44], [60, 'საუბარი', 68], [85, 'ქუჩის ხმაური', 44], [110, 'კონცერტი', 68]] as [number, string, number][]) { p.line(X(L), y + 10, X(L), 90, { color: ink.line, w: 1.5 }); p.text(n, L === 0 ? X(0) - 30 : X(L), y, { size: 14, color: Math.abs(v.L - L) < 6 ? ink.text : ink.soft, bold: Math.abs(v.L - L) < 6, align: L === 0 ? 'left' : 'center' }); }
    const pr = 20e-6 * 10 ** (v.L / 20); [['წნევის რხევა', eng(Number(pr.toPrecision(2)), 'Pa'), 125], ['მიკროფონის ძაბვა', eng(Number((pr * 0.01).toPrecision(2)), 'V'), 320], ['ზღვართან შედარებით', `×${Number((10 ** (v.L / 20)).toPrecision(2)).toLocaleString('en').replace(/,/g, ' ')}`, 520]].forEach(([a, b, x]) => { p.text(a as string, x as number, 178, { size: 15 }); p.text(b as string, x as number, 206, { bold: true, color: ink.text, size: 21 }); });
  },
  note: 'თუ დონე 20 dB-ით გაიზრდება, წნევის რხევა ათჯერ გაიზრდება, ამიტომ ჩვეულებრივ სკალაზე სუსტი ბგერა საერთოდ არ გამოჩნდებოდა. ძაბვა ისეთი მიკროფონისთვის გამოვთვალეთ, რომელიც 1 Pa წნევაზე 10 mV-ს იძლევა. ატმოსფერული წნევა 100 000 Pa-ია, ამიტომ მას ძალიან ძლიერი ხმაც მხოლოდ რამდენიმე ათიათასედით ცვლის.',
});
