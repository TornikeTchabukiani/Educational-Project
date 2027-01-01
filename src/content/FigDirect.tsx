import { eng } from '../model/library';
import { Figure, ink, Pen, rnd, type Scene } from '../ui/Figure';

export const fig = (s: Scene) => () => <Figure {...s} />;
type P2 = [number, number];
const n1 = (v: number) => v.toFixed(1), int = (v: number) => String(Math.round(v));

/* ---------- მუხტი ---------- */
export const Atom = fig({
  h: 250, label: 'ატომის მოდელი: ბირთვში პროტონები და ნეიტრონები, მის გარშემო ელექტრონები', knobs: [{ key: 'e', label: 'ელექტრონები', min: 3, max: 9, step: 1, def: 6 }],
  draw(p, t, v) {
    for (const r of [48, 98]) p.ring(320, 125, r * 1.35, r, { color: ink.line, dash: [5, 6] });
    for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 4.2 * Math.sqrt(i) * 1.7; p.ball(320 + Math.cos(a) * r, 125 + Math.sin(a) * r, 8.5, i % 2 ? ink.plus : ink.grey, i % 2 ? '+' : ''); }
    for (let i = 0; i < v.e; i++) { const inner = i < 2, k = inner ? 2 : v.e - 2, a = (i / k) * 2 * Math.PI + t * (inner ? 1.5 : -0.8), r = inner ? 48 : 98; p.electron(320 + Math.cos(a) * r * 1.35, 125 + Math.sin(a) * r, 8); }
    p.text('პროტონი', 47, 40, { align: 'left' }); p.ball(29, 40, 8.5, ink.plus, '+'); p.text('ნეიტრონი', 47, 70, { align: 'left' }); p.ball(29, 70, 8.5, ink.grey); p.text('ელექტრონი', 47, 100, { align: 'left' }); p.electron(29, 100, 8);
    const q = 6 - v.e; p.text(q === 0 ? 'მუხტი: 0' : `მუხტი: ${q > 0 ? '+' : '−'}${Math.abs(q)}e`, 560, 125, { size: 22, bold: true, color: q === 0 ? ink.green : q > 0 ? ink.plus : ink.minus });
  },
  note: (v) => v.e === 6 ? 'ნახშირბადის ატომი: 6 პროტონი და 6 ელექტრონი. დადებითი და უარყოფითი მუხტები ერთმანეთის ტოლია, ამიტომ ატომი ნეიტრალურია.' : v.e < 6 ? `ატომს ${6 - v.e} ელექტრონი აკლია, ამიტომ ის დადებით იონად გარდაიქმნა. პროტონების რაოდენობა ამ დროს არ შეცვლილა.` : `ატომს ${v.e - 6} ჭარბი ელექტრონი აქვს, ამიტომ ის უარყოფით იონად გარდაიქმნა.`,
});
export const Rubbing = fig({
  h: 230, still: true, label: 'სავარცხლისა და თმის დამუხტვა ხახუნით', knobs: [{ key: 'n', label: 'სავარცხელზე გადასული ელექტრონები', min: 0, max: 8, step: 1, def: 5 }],
  draw(p, _t, v) {
    p.rect(60, 60, 230, 34, '#e9d9b0', '#b79d5e', 8); for (let i = 0; i < 15; i++) p.rect(68 + i * 15, 92, 7, 60, '#e9d9b0', '#b79d5e', 2, 1);
    p.ring(480, 205, 110, 95, { color: '#8a5a3a', w: 10 }, Math.PI, 2 * Math.PI); for (let i = 0; i < 13; i++) { const a = Math.PI * (1.08 + i * 0.07), up = 25 + v.n * 6, x = 480 + Math.cos(a) * 105, y = 205 + Math.sin(a) * 90; p.curve([[x, y], [x + Math.cos(a) * up * 0.6, y - up * 0.6], [x + Math.cos(a) * up * 1.3, y + Math.sin(a) * up]], { color: '#8a5a3a', w: 3 }); }
    for (let i = 0; i < 8; i++) { p.ball(82 + i * 27, 77, 8, ink.plus, '+'); p.electron(95 + i * 27, 77 + (i % 2 ? 0 : 0), 7); const a = Math.PI * (1.13 + i * 0.106), x = 480 + Math.cos(a) * 78, y = 200 + Math.sin(a) * 66; p.ball(x, y, 8, ink.plus, '+'); if (i >= v.n) p.electron(x + 12, y + 7, 7); else p.electron(76 + i * 30, 118 + (i % 2) * 16, 7); }
    p.text(v.n ? `სავარცხელი: −${v.n}e` : 'სავარცხელი: 0', 175, 32, { bold: true, color: v.n ? ink.minus : ink.text }); p.text(v.n ? `თმა: +${v.n}e` : 'თმა: 0', 480, 32, { bold: true, color: v.n ? ink.plus : ink.text });
  },
  note: (v) => <>ორი სხეულის საერთო მუხტი ნულის ტოლი რჩება: {v.n ? `−${v.n}e + ${v.n}e = 0` : '0 + 0 = 0'}. ელექტრონები მხოლოდ ერთი სხეულიდან მეორეზე გადადის. თმის ღერები ერთნაირი ნიშნის მუხტით არის დამუხტული, ამიტომ ისინი ერთმანეთს განიზიდავს.</>,
});
export const Polarize = fig({
  h: 210, label: 'დამუხტული სავარცხელი ნეიტრალურ ქაღალდს იზიდავს', knobs: [{ key: 'd', label: 'მანძილი', min: 0, max: 1, def: 0.35, show: (v) => (v < 0.33 ? 'ახლოს' : v < 0.7 ? 'საშუალო' : 'შორს') }],
  draw(p, t, v) {
    const x = 60 + (1 - v.d) * 130; p.rect(x, 75, 170, 46, '#e9d9b0', '#b79d5e', 10); for (let i = 0; i < 7; i++) p.electron(x + 22 + i * 21, 98 + Math.sin(t * 2 + i) * 2, 8);
    const s = 15 * (1 - v.d) ** 1.5; p.rect(430, 40, 150, 116, '#fff', ink.grey, 3);
    for (let i = 0; i < 12; i++) { const a = 460 + (i % 4) * 31, b = 62 + Math.floor(i / 4) * 36; p.ring(a, b, 14, 10, { color: ink.line, w: 1.5 }); p.ball(a - s * 0.4, b, 6, ink.plus, '+'); p.electron(a + s * 0.6, b, 6); }
    const f = 90 * (1 - v.d) ** 2; if (f > 6) { p.arrow(425, 98, 425 - f, 98, { color: ink.orange, w: 4 }); p.text('მიზიდვა', 380, 130, { color: ink.orange }); }
    p.text('ქაღალდი, საერთო მუხტი 0', 505, 180); p.text('სავარცხელი', x + 85, 150);
  },
  note: 'ქაღალდში ელექტრონები ატომს ვერ ტოვებს, თუმცა სავარცხლისგან ოდნავ შორდება. შედეგად, სავარცხელთან უფრო ახლოს დადებითი მხარე აღმოჩნდება და მიზიდვა განზიდვაზე ძლიერი ხდება. ამ მოვლენას პოლარიზაცია ეწოდება.',
});

/* ---------- ელექტრული ველი ---------- */
type Q = [x: number, y: number, q: number];
export function fieldAt(qs: Q[], x: number, y: number): P2 { let ex = 0, ey = 0; for (const [a, b, q] of qs) { const dx = x - a, dy = y - b, r = Math.hypot(dx, dy) + 1e-6; ex += (q * dx) / r ** 3; ey += (q * dy) / r ** 3; } return [ex, ey]; }
function trace(qs: Q[], x: number, y: number, dir: 1 | -1, stop: (x: number, y: number) => boolean) { const pts: P2[] = [[x, y]]; for (let i = 0; i < 700; i++) { const [ex, ey] = fieldAt(qs, x, y), e = Math.hypot(ex, ey) || 1; x += (dir * ex * 4) / e; y += (dir * ey * 4) / e; pts.push([x, y]); if (x < -120 || x > 760 || y < -140 || y > 460 || stop(x, y)) break; } return pts; }
const layouts: Q[][] = [[[320, 160, 1]], [[320, 160, -1]], [[220, 160, 1], [420, 160, -1]], [[220, 160, 1], [420, 160, 1]]];
const linesOf = layouts.map((qs) => qs.flatMap(([x, y, q], k) => (q < 0 && qs.length > 1 ? [] : Array.from({ length: 16 }, (_, i) => { const a = ((i + 0.5) / 16) * 2 * Math.PI; const l = trace(qs, x + Math.cos(a) * 18, y + Math.sin(a) * 18, q > 0 ? 1 : -1, (u, w) => qs.some(([m, n], j) => j !== k && Math.hypot(u - m, w - n) < 16)); return q > 0 ? l : l.reverse(); }))));
export const FieldLines = fig({
  h: 320, label: 'ელექტრული ველის ძალწირები და სასინჯი მუხტის მოძრაობა', knobs: [{ key: 'k', label: 'მუხტები', min: 0, max: 3, def: 2, options: ['+', '−', '+ და −', '+ და +'] }],
  draw(p, _t, v) {
    const qs = layouts[v.k];
    for (const l of linesOf[v.k]) { p.curve(l, { color: '#7f938c', w: 1.7 }); const i = Math.min(l.length - 2, Math.max(8, Math.floor(Math.min(l.length, 90) * 0.45))), [a, b] = [l[i], l[i + 1]]; if (b) p.head(b[0], b[1], Math.atan2(b[1] - a[1], b[0] - a[0]), { color: '#5c7069' }, 10); }
    for (const [x, y, q] of qs) p.ball(x, y, 19, q > 0 ? ink.plus : ink.minus, q > 0 ? '+' : '-');
    // სასინჯი მუხტები ველის გასწვრივ მოძრაობს; ძლიერ ველში უფრო სწრაფად
    const s = (p.store[`c${v.k}`] ??= Array.from({ length: 6 }, (_, i) => ({ x: 60 + rnd(i + v.k * 9) * 520, y: 30 + rnd(i * 7 + 3 + v.k) * 260, age: rnd(i) * 3 })));
    for (const q of s) {
      const [ex, ey] = fieldAt(qs, q.x, q.y), e = Math.hypot(ex, ey), sp = Math.min(150, 25 + e * 9e5); q.x += (ex / e) * sp * p.dt; q.y += (ey / e) * sp * p.dt; q.age += p.dt;
      if (q.x < 5 || q.x > 635 || q.y < 5 || q.y > 315 || qs.some(([a, b, c]) => c < 0 && Math.hypot(a - q.x, b - q.y) < 24) || q.age > 9) { const c = qs.find((z) => z[2] > 0); q.age = 0; const a = Math.random() * 7; if (c && Math.random() < 0.75) { q.x = c[0] + Math.cos(a) * 34; q.y = c[1] + Math.sin(a) * 34; } else { q.x = 40 + Math.random() * 560; q.y = 20 + Math.random() * 280; } }
      const L = Math.min(46, 10 + e * 5e4); p.arrow(q.x, q.y, q.x + (ex / e) * L, q.y + (ey / e) * L, { color: ink.orange, w: 3 }); p.ball(q.x, q.y, 7, ink.orange, '+');
    }
  },
  note: (v) => <>ნაცრისფერი წირები ძალწირებია, ხოლო ნარინჯისფერი ბურთულები დადებით სასინჯ მუხტებს აღნიშნავს. ისარი მათზე მოქმედ ძალას გვიჩვენებს. {['დადებითი მუხტის ველი მისგან გარეთ არის მიმართული.', 'უარყოფითი მუხტის ველი მისკენ არის მიმართული.', 'ძალწირები დადებითი მუხტიდან იწყება და უარყოფითზე მთავრდება. მუხტებს შორის ისინი ყველაზე ხშირია, რადგან იქ ველი ყველაზე ძლიერია.', 'მუხტებს შორის მონაკვეთის შუა წერტილში ველი ნულის ტოლია, რადგან ორი მუხტის ველი იქ სიდიდით ტოლია და საპირისპიროდ არის მიმართული.'][v.k]}</>,
});
export const UniformField = fig({
  h: 270, label: 'ერთგვაროვანი ველი ორ დამუხტულ ფირფიტას შორის', knobs: [{ key: 'u', label: 'ძაბვა', min: 2, max: 12, step: 1, def: 6, show: (v) => `${v} V` }, { key: 'd', label: 'მანძილი', min: 4, max: 10, step: 1, def: 8, show: (v) => `${v} cm` }],
  draw(p, _t, v) {
    const L = v.d * 44, x0 = 320 - L / 2, x1 = 320 + L / 2, E = v.u / v.d; p.rect(x0 - 16, 30, 14, 180, ink.plus, undefined, 3); p.rect(x1 + 2, 30, 14, 180, ink.minus, undefined, 3);
    for (let i = 0; i < 6; i++) { p.text('+', x0 - 28, 45 + i * 30, { color: ink.plus, bold: true, size: 20 }); p.text('−', x1 + 28, 45 + i * 30, { color: ink.minus, bold: true, size: 20 }); }
    const n = Math.round(3 + E * 3); for (let i = 0; i < n; i++) { const y = 36 + ((i + 0.5) * 168) / n; p.arrow(x0 + 4, y, x1 - 4, y, { color: '#9db0a9', w: 1.6 }); }
    for (let k = 0; k <= 4; k++) { const x = x0 + (L * k) / 4; if (k && k < 4) p.line(x, 30, x, 210, { color: ink.purple, w: 1.6, dash: [6, 6] }); p.text(`${Number((v.u * (1 - k / 4)).toFixed(1))} V`, x, 230, { color: ink.purple, size: 15 }); }
    const a = E * 60, T = Math.sqrt((2 * L) / a), q = p.acc('t', 1) % (T + 0.6), s = Math.min(1, (q * q) / (T * T)), x = x0 + 10 + s * (L - 20); p.ball(x, 120, 11, ink.orange, '+'); p.arrow(x + 12, 120, x + 16 + E * 32, 120, { color: ink.orange, w: 4 });
    p.text(`E = U/d = ${v.u} V / ${(v.d / 100).toFixed(2)} m = ${int((v.u / v.d) * 100)} V/m`, 320, 256, { bold: true, color: ink.text });
  },
  note: 'ფირფიტებს შორის ველი ყველგან ერთნაირია, ამიტომ ძალწირები პარალელურია. იისფერი წყვეტილი ხაზები ერთნაირი პოტენციალის წერტილებს აერთებს. ველი დადებით მუხტს მაღალი პოტენციალიდან დაბალი პოტენციალის მიმართულებით აჩქარებს.',
});

/* ---------- გამტარი, იზოლატორი, ნახევარგამტარი ---------- */
export const ThreeMaterials = fig({
  h: 270, label: 'ელექტრონების ქცევა გამტარში, ნახევარგამტარსა და იზოლატორში', knobs: [{ key: 'on', label: 'ძაბვა', min: 0, max: 1, def: 1, options: ['არ არის', 'მოდებულია'] }],
  draw(p, t, v) {
    (['გამტარი', 'ნახევარგამტარი', 'იზოლატორი'] as const).forEach((name, m) => {
      const x0 = 12 + m * 210, W = 196; p.rect(x0, 40, W, 170, [ink.metal, '#e6e9f2', '#eef0ec'][m], ink.line); p.text(name, x0 + W / 2, 20, { bold: true, color: ink.text });
      for (let i = 0; i < 12; i++) { const x = x0 + 28 + (i % 4) * 47, y = 70 + Math.floor(i / 4) * 55; p.ion(x, y, 11); if (m) for (let k = 0; k < 2; k++) { const a = t * 2.2 + i + k * Math.PI, dx = v.on && m === 2 ? -4 : 0; if (!(m === 1 && i % 6 === 2 && k === 0)) p.electron(x + dx + Math.cos(a) * 18, y + Math.sin(a) * 16, 4.5); } }
      const c = [16, 2, 0][m], s = (p.store[`m${m}`] ??= Array.from({ length: c }, (_, i) => ({ x: rnd(i + m) * W, y: rnd(i * 3 + 1) * 160, a: i * 1.3 })));
      for (const q of s) { if (Math.random() < p.dt * 4) q.a = Math.random() * 7; q.x += (Math.cos(q.a) * 55 - (v.on ? 40 : 0)) * p.dt; q.y += Math.sin(q.a) * 55 * p.dt; q.x = (q.x + W) % W; q.y = Math.max(4, Math.min(160, q.y)); p.electron(x0 + Math.max(6, Math.min(W - 6, q.x)), 44 + q.y, 6); }
      p.text(['10²⁸–10²⁹ თავისუფალი', '10¹⁶ თავისუფალი', 'თითქმის 0'][m], x0 + W / 2, 228, { size: 15 }); p.text('ელექტრონი 1 m³-ში', x0 + W / 2, 248, { size: 14 });
    });
  },
  note: (v) => v.on ? 'წყაროს პლიუსი მარცხნივ არის მიერთებული. გამტარში ყველა თავისუფალი ელექტრონი მისკენ მოძრაობს. ნახევარგამტარში თავისუფალი ელექტრონების რაოდენობა მცირეა. იზოლატორში კი ელექტრონი ატომს ვერ ტოვებს და მხოლოდ ოდნავ ინაცვლებს.' : 'ძაბვის გარეშე თავისუფალი ელექტრონები ქაოსურად მოძრაობს და დენი ნულის ტოლია.',
});
export const Shield = fig({
  h: 264, label: 'ლითონი ელექტრულ ველში: შიგნით ველი ნულდება', knobs: [{ key: 'm', label: 'ველში მოთავსებულია', min: 0, max: 1, def: 0, options: ['ლითონი', 'იზოლატორი'] }],
  draw(p, t, v) {
    const k = p.ease('k', v.m ? 0 : 1, 2), ys = [30, 62, 94, 125, 156, 188, 220];
    ys.forEach((y, i) => { const inside = y > 55 && y < 195; if (!inside) p.arrow(20, y, 620, y, { color: '#9db0a9', w: 2 }); else { p.arrow(20, y, 206, y, { color: '#9db0a9', w: 2 }); p.arrow(434, y, 620, y, { color: '#9db0a9', w: 2 }); if (v.m && i % 2) p.arrow(225, y, 415, y, { color: '#9db0a9', w: 2 }); } });
    p.rect(210, 50, 220, 150, v.m ? '#eef0ec' : ink.metal, ink.grey, 10);
    for (let i = 0; i < 5; i++) { const y = 68 + i * 28; if (!v.m) { p.ball(420, y, 9, ink.plus, '+', k); p.electron(318 - 97 * k + Math.sin(t * 3 + i) * 2, y, 8); } else for (let j = 0; j < 4; j++) { const x = 240 + j * 53; p.ball(x + 6, y, 6, ink.plus, '+'); p.electron(x - 6, y, 6); } }
    p.text(v.m ? 'შიგნით ველი შემცირდა' : 'E = 0', 320, v.m ? 248 : 125, { bold: true, size: v.m ? 17 : 24, color: ink.green }); p.text('გარე ველი', 80, 14, { size: 15 });
  },
  note: (v) => v.m ? 'იზოლატორში მუხტები მხოლოდ უმნიშვნელოდ ინაცვლებს, ანუ იზოლატორი პოლარიზდება. ამის შედეგად მის შიგნით ველი სუსტდება, მაგრამ არ ქრება.' : 'თავისუფალი ელექტრონები ველის საპირისპირო მიმართულებით გადაადგილდება და მანამ გროვდება, სანამ მათი ველი გარე ველს სრულად არ გააბათილებს. ამიტომ ლითონის შიგნით ველი ნულის ტოლია. ავტომობილის კორპუსი მგზავრებს მეხისგან ამავე მიზეზით იცავს.',
});
export const Thermal = fig({
  h: 250, label: 'სილიციუმის კრისტალი სხვადასხვა ტემპერატურაზე', knobs: [{ key: 'T', label: 'ტემპერატურა', min: 0, max: 100, def: 30, show: (v) => (v < 10 ? 'ძალიან დაბალი' : `დაახლოებით ${Math.round(v * 1.6 - 20)} °C`) }],
  draw(p, t, v) {
    const n = Math.round((Math.max(0, v.T - 10) / 90) ** 1.6 * 15), A = 1 + v.T / 22;
    for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) {
      const id = r * 9 + c, x = 72 + c * 62 + Math.sin(t * 13 + id * 2) * A * 0.7, y = 35 + r * 60 + Math.cos(t * 11 + id * 3) * A * 0.7;
      if (c < 8) { p.line(x + 12, y - 4, x + 50, y - 4, { color: ink.line }); p.line(x + 12, y + 4, x + 50, y + 4, { color: ink.line }); const broken = Math.floor(rnd(id + 5) * 24) < n; if (broken) p.hole(x + 24, y, 7); else p.electron(x + 24, y, 5); p.electron(x + 38, y, 5); }
      if (r < 3) { p.line(x - 4, y + 12, x - 4, y + 48, { color: ink.line }); p.line(x + 4, y + 12, x + 4, y + 48, { color: ink.line }); p.electron(x, y + 24, 5); p.electron(x, y + 37, 5); }
    }
    const s = (p.store.f ??= Array.from({ length: 24 }, (_, i) => ({ x: rnd(i) * 600, y: rnd(i + 40) * 220, a: i })));
    let k = 0; for (let id = 0; id < 36; id++) if (id % 9 < 8 && Math.floor(rnd(id + 5) * 24) < n && k < 24) { const q = s[k++]; if (Math.random() < p.dt * 3) q.a = Math.random() * 7; q.x = (q.x + Math.cos(q.a) * 80 * p.dt + 600) % 600; q.y = (q.y + Math.sin(q.a) * 80 * p.dt + 220) % 220; p.ball(20 + q.x, 15 + q.y, 7.5, ink.orange, '-'); }
    for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) { const id = r * 9 + c, x = 72 + c * 62 + Math.sin(t * 13 + id * 2) * A * 0.7, y = 35 + r * 60 + Math.cos(t * 11 + id * 3) * A * 0.7; p.ball(x, y, 13, '#7d8fb3'); p.text('Si', x, y + 1, { size: 13, color: '#fff', bold: true }); }
  },
  note: 'ატომებს შორის ხაზები ბმებს აღნიშნავს, რომელთაგან თითოეულს ორი ელექტრონი ქმნის. სითბოს გავლენით ბმების ნაწილი წყდება: ელექტრონი თავისუფლდება (ნარინჯისფერი), ხოლო მის ადგილას ხვრელი რჩება (წითელი რგოლი). რაც მეტია ტემპერატურა, მით მეტია თავისუფალი მუხტი. სურათი პირობითია, რადგან სინამდვილეში ელექტრონს ატომების მხოლოდ ძალიან მცირე ნაწილი კარგავს.',
});

/* ---------- ძაბვა ---------- */
export const ChargeLift = fig({
  h: 290, label: 'პოტენციალის გორა: წყარო მუხტს მაღლა ადის, ხოლო დატვირთვაში ის ენერგიას გასცემს', knobs: [{ key: 'u', label: 'წყაროს ძაბვა', min: 2, max: 12, step: 1, def: 6, show: (v) => `${v} V` }],
  draw(p, _t, v) {
    const base = 245, top = base - v.u * 16, path: P2[] = [[110, base], [110, top], [330, top], [500, base], [110, base]];
    p.shape([[110, base + 12], [110, top + 12], [330, top + 12], [500, base + 12]], ink.pale); p.rect(82, top - 6, 56, base - top + 24, '#dfe3e1', ink.grey); p.text('წყარო', 110, base + 32, { bold: true }); p.text('დატვირთვა', 440, base + 32, { bold: true });
    p.curve([[138, top + 12], [330, top + 12], [500, base + 12], [600, base + 12]], { color: ink.green, w: 3 });
    const heat = v.u / 12; p.glow(428, (top + base) / 2 + 8, 80, '#ff8a00', heat * 0.75);
    for (let i = 0; i < 7; i++) { const [x, y] = Pen.on(path, p.acc('s', 0.018 * (0.6 + v.u / 12)) + i / 7); p.ball(x, y - 1, 11, ink.plus, '+'); }
    for (let k = 0; k <= v.u; k += 2) { p.line(52, base + 12 - k * 16, 62, base + 12 - k * 16, { color: ink.soft }); p.text(`${k}`, 38, base + 12 - k * 16, { size: 14 }); } p.text('φ, V', 38, base - v.u * 16 - 14, { size: 15 });
    p.arrow(560, base + 8, 560, top + 14, { color: ink.purple, w: 3 }); p.text(`U = ${v.u} V`, 560, top - 6, { color: ink.purple, bold: true });
  },
  note: (v) => <>სურათზე სიმაღლე პოტენციალს შეესაბამება. წყარო თითოეულ კულონ მუხტს {v.u} J ენერგიას აძლევს და მაღალ პოტენციალზე გადაჰყავს. დატვირთვაში გავლისას მუხტი ზუსტად იმავე ენერგიას გასცემს. ნაჩვენებია დადებითი მუხტი, რომელიც დენის მიღებული მიმართულებით მოძრაობს.</>,
});
export const WaterPump = fig({
  h: 260, label: 'წყლის წრედი: ტუმბო წნევათა სხვაობას ქმნის, ონკანი დინებას წყვეტს', knobs: [{ key: 'on', label: 'ონკანი', min: 0, max: 1, def: 1, options: ['დაკეტილი', 'ღია'] }, { key: 'u', label: 'ტუმბოს წნევა', min: 1, max: 5, step: 1, def: 3 }],
  draw(p, t, v) {
    const loop: P2[] = [[120, 210], [120, 50], [520, 50], [520, 210], [120, 210]]; p.curve(loop, { color: '#8fb7d6', w: 30 }); p.curve(loop, { color: '#cfe4f3', w: 22 });
    const a = p.acc('s', v.on ? v.u * 0.018 : 0); for (let i = 0; i < 26; i++) { const [x, y] = Pen.on(loop, a + i / 26); p.ball(x, y, 5, '#3d86bd'); }
    p.ball(120, 130, 38, '#fff'); p.ring(120, 130, 38, 38, { color: ink.green, w: 4 }); const r = p.acc('r', v.u * 1.2); for (let i = 0; i < 4; i++) p.line(120, 130, 120 + Math.cos(r + i * 1.57) * 28, 130 + Math.sin(r + i * 1.57) * 28, { color: ink.green, w: 5 }); p.text('ტუმბო = წყარო', 120, 245, { bold: true });
    p.rect(486, 100, 68, 60, ink.metal, ink.copper); for (let i = 0; i < 8; i++) p.ball(497 + (i % 4) * 15, 118 + Math.floor(i / 4) * 24, 5, ink.copper); p.text('კენჭები = წინაღობა', 520, 245, { bold: true });
    const g = v.on ? Math.PI / 2 : 0; p.ball(320, 50, 21, '#dfe3e1'); p.line(320 - Math.sin(g) * 18, 50 - Math.cos(g) * 18, 320 + Math.sin(g) * 18, 50 + Math.cos(g) * 18, { color: ink.plus, w: 7 }); p.text('ონკანი = ჩამრთველი', 320, 92);
    p.text(`წნევათა სხვაობა: ${v.u}`, 320, 140, { size: 20, bold: true, color: ink.purple }); p.text(v.on ? 'დინება არის' : 'დინება არ არის, ხოლო წნევა არის', 320, 168, { color: v.on ? ink.green : ink.plus });
  },
  note: 'წნევათა სხვაობა ძაბვას შეესაბამება, ხოლო წყლის დინება დენს. ონკანის დაკეტვისას დინება წყდება, თუმცა ტუმბოს მიერ შექმნილი წნევათა სხვაობა რჩება. ანალოგიურად, ძაბვა გაწყვეტილ წრედშიც არსებობს. ეს შედარება სრული არ არის: გადაჭრილი მილიდან წყალი იღვრება, ხოლო გაწყვეტილი სადენიდან მუხტი არ გამოდის.',
});

/* ---------- დენი ---------- */
export const CountCharge = fig({
  h: 230, label: 'გამტარის განივ კვეთში წამში გასული მუხტის დათვლა', knobs: [{ key: 'i', label: 'დენი', min: 0.2, max: 2, step: 0.2, def: 1, show: (v) => `${n1(v)} A` }],
  draw(p, _t, v) {
    p.rect(30, 50, 580, 100, ink.metal, ink.copper, 50); for (let i = 0; i < 18; i++) p.ion(70 + (i % 9) * 62, 78 + Math.floor(i / 9) * 44, 8);
    const s = p.acc('s', v.i * 60); for (let i = 0; i < 30; i++) { const x = (((i * 97.3 - s) % 580) + 580) % 580; p.electron(30 + x, 64 + rnd(i) * 72, 6); }
    p.line(320, 34, 320, 166, { color: ink.orange, w: 4 }); p.ring(320, 100, 12, 62, { color: ink.orange, w: 2, dash: [5, 5] });
    let q = p.acc('q', v.i), T = p.acc('t', 1); if (T > 10) { p.store.q = p.store.t = q = T = 0; }
    p.text(`t = ${n1(T)} s`, 130, 200, { size: 22, bold: true, color: ink.text }); p.text(`q = ${n1(q)} C`, 320, 200, { size: 22, bold: true, color: ink.orange }); p.text(T > 0.3 ? `I = q / t = ${n1(q / T)} A` : 'I = q / t', 510, 200, { size: 22, bold: true, color: ink.green });
    p.arrow(400, 24, 480, 24, { color: ink.green }); p.text('დენი', 520, 24, { color: ink.green }); p.arrow(240, 24, 160, 24, { color: ink.minus }); p.text('ელექტრონები', 85, 24, { color: ink.minus });
  },
  note: 'ნარინჯისფერი ხაზი სადენის განივ კვეთს აღნიშნავს. დენის ძალის გამოსათვლელად მასში გასულ მუხტს დროზე ვყოფთ. თითოეული ბურთულა ელექტრონების ძალიან დიდ რაოდენობას შეესაბამება, რადგან ერთი კულონი 6,24 · 10¹⁸ ელექტრონის მუხტის ტოლია.',
});
export const Domino = fig({
  h: 210, label: 'ჩართვისას ყველა ელექტრონი თითქმის ერთდროულად იძვრება', 
  draw(p) {
    const T = p.acc('t', 1) % 7, on = T > 1.5, path: P2[] = [[70, 160], [70, 50], [570, 50], [570, 160], [70, 160]]; p.curve(path, { color: ink.copper, w: 20 }); p.curve(path, { color: ink.metal, w: 15 });
    const s = on ? (T - 1.5) * 0.011 : 0; for (let i = 0; i < 34; i++) { const [x, y] = Pen.on(path, i / 34 - s); p.ball(x, y, 6, i === 9 ? ink.orange : ink.minus, '-'); }
    p.rect(40, 80, 60, 52, '#dfe3e1', ink.grey); p.text('+', 56, 92, { color: ink.plus, bold: true, size: 20 }); p.text('−', 56, 120, { color: ink.minus, bold: true, size: 20 }); p.glow(570, 105, 55, '#ffc400', on ? 0.9 : 0); p.ball(570, 105, 20, on ? '#ffd84d' : '#e5e8e6'); p.ring(570, 105, 20, 20, { color: ink.grey });
    p.text(on ? 'ჩართულია: ნათურა მაშინვე აინთო' : 'გამორთულია', 320, 105, { bold: true, color: on ? ink.green : ink.soft, size: 20 }); if (on) p.text(`ნარინჯისფერმა ელექტრონმა ჯერ მხოლოდ მცირე გზა გაიარა`, 320, 195, { size: 16 });
  },
  note: 'სადენში ელექტრონები ჩართვამდეც არის, ისევე როგორც წყალი სავსე მილში. ჩართვისას ველი მთელ წრედში თითქმის სინათლის სისწრაფით ვრცელდება და ყველა ელექტრონი მიმართულ მოძრაობას პრაქტიკულად ერთდროულად იწყებს.',
});

/* ---------- წინაღობა ---------- */
export const Scattering = fig({
  h: 240, label: 'ელექტრონის გაბნევა კრისტალის რხევებზე', knobs: [{ key: 'T', label: 'ტემპერატურა', min: 0, max: 1, def: 0.35, show: (v) => (v < 0.05 ? 'აბსოლუტურ ნულთან' : v < 0.45 ? 'ოთახის' : v < 0.8 ? 'ცხელი' : 'გავარვარებული') }],
  draw(p, t, v) {
    p.rect(10, 20, 620, 180, ink.metal, ink.copper, 10); const A = v.T * 13;
    const at = (c: number, r: number): P2 => [45 + c * 61 + Math.sin(t * 14 + c * 5 + r * 3) * A, 50 + r * 60 + Math.cos(t * 12 + c * 3 + r * 7) * A];
    for (let c = 0; c < 10; c++) for (let r = 0; r < 3; r++) p.ion(...at(c, r), 11 + v.T * 5);
    const s = (p.store.e ??= { x: 620, y: 80, vx: -60, vy: 25, trail: [] as P2[], hits: [] as [number, number, number][], n: 0 });
    s.vx -= 95 * p.dt; s.x += s.vx * p.dt; s.y += s.vy * p.dt; if (s.y < 28 || s.y > 192) { s.vy = -s.vy; s.y = Math.max(28, Math.min(192, s.y)); }
    if (Math.random() < p.dt * (0.25 + v.T * 4.5)) { const a = Math.random() * 7; s.vx = Math.cos(a) * 85; s.vy = Math.sin(a) * 85; s.hits.push([s.x, s.y, t]); }
    s.trail.push([s.x, s.y]); if (s.trail.length > 240) s.trail.shift(); if (s.x < 14) { s.x = 624; s.y = 40 + Math.random() * 140; s.vx = -60; s.vy = 25; s.trail = []; s.hits = []; }
    if (s.x > 628) { s.x = 628; s.vx = -Math.abs(s.vx); }
    p.curve(s.trail, { color: ink.minus, w: 2, alpha: 0.55 }); s.hits = s.hits.filter((h: number[]) => t - h[2] < 1.2 && t >= h[2]); for (const [x, y, h] of s.hits) p.glow(x, y, 30, '#ff8a00', 0.9 * (1 - (t - h) / 1.2)); p.electron(s.x, s.y, 9);
    p.text('+', 24, 222, { color: ink.plus, bold: true, size: 22 }); p.text('−', 616, 222, { color: ink.minus, bold: true, size: 22 }); p.text('ყოველი გაბნევისას ელექტრონი ენერგიას კრისტალს გადასცემს', 320, 222, { size: 16 });
  },
  note: 'ელექტრული ველი ელექტრონს პლიუსის მიმართულებით აჩქარებს, თუმცა ის მალე კრისტალის რხევაზე იბნევა და მიმართულებას იცვლის. რაც მეტია ლითონის ტემპერატურა, მით უფრო ხშირია გაბნევა და ამიტომ მით მეტია წინაღობა.',
});
export const WireShape = fig({
  h: 210, still: true, label: 'წინაღობის დამოკიდებულება სიგრძესა და განივ კვეთზე', knobs: [{ key: 'l', label: 'სიგრძე', min: 1, max: 4, step: 1, def: 2, show: (v) => `${v} m` }, { key: 's', label: 'განივი კვეთი', min: 1, max: 4, step: 1, def: 1, show: (v) => `${v} mm²` }],
  draw(p, _t, v) {
    const L = v.l * 95, r = 14 * Math.sqrt(v.s), x = 70, y = 80; p.rect(x, y - r, L, 2 * r, ink.copper, undefined, 0); p.ring(x, y, r * 0.4, r, { color: '#8a5a2c' }); const c = p.c; c.fillStyle = '#e4b27f'; c.beginPath(); c.ellipse(x + L, y, r * 0.4, r, 0, 0, 7); c.fill(); p.ring(x + L, y, r * 0.4, r, { color: '#8a5a2c' });
    for (let i = 1; i < v.l; i++) p.line(x + i * 95, y - r, x + i * 95, y + r, { color: '#8a5a2c', w: 1.5, dash: [4, 4] });
    p.arrow(x, y + r + 18, x + L, y + r + 18, { color: ink.soft, w: 2 }); p.text('l', x + L / 2, y + r + 32); const R = v.l / v.s; p.rect(490, 180 - R * 36, 60, R * 36, ink.orange); p.line(470, 180, 570, 180, { color: ink.soft }); p.text(`R = ${Number(R.toFixed(2))} · R₀`, 520, 197, { bold: true, color: ink.text });
  },
  note: (v) => `R₀ არის 1 m სიგრძისა და 1 mm² განივი კვეთის სადენის წინაღობა. ${v.l > 1 ? `სიგრძის ${v.l}-ჯერ გაზრდისას წინაღობაც ${v.l}-ჯერ იზრდება.` : ''} ${v.s > 1 ? `განივი კვეთის ${v.s}-ჯერ გაზრდა ${v.s} ერთნაირი სადენის გვერდიგვერდ შეერთების ტოლფასია, ამიტომ წინაღობა ${v.s}-ჯერ მცირდება.` : ''}`,
});

/* ---------- ომის კანონი და სიმძლავრე ---------- */
const loop: P2[] = [[90, 190], [90, 50], [550, 50], [550, 190], [90, 190]];
export const OhmLoop = fig({
  h: 250, label: 'წრედი, სადაც ელექტრონების სიჩქარე ძაბვასა და წინაღობაზეა დამოკიდებული', knobs: [{ key: 'u', label: 'ძაბვა U', min: 1, max: 10, step: 1, def: 5, show: (v) => `${v} V` }, { key: 'r', label: 'წინაღობა R', min: 1, max: 10, step: 1, def: 5, show: (v) => `${v} Ω` }],
  draw(p, _t, v) {
    const I = v.u / v.r; p.curve(loop, { color: ink.copper, w: 22 }); p.curve(loop, { color: ink.metal, w: 17 }); const a = p.acc('s', -0.011 * I); for (let i = 0; i < 36; i++) { const [x, y] = Pen.on(loop, a + i / 36); p.electron(x, y, 5.5); }
    p.rect(58, 80, 64, 80, '#dfe3e1', ink.grey); for (let i = 0; i < v.u; i++) p.rect(66, 150 - i * 7, 48, 5, ink.green, undefined, 1); p.text(`${v.u} V`, 28, 120, { bold: true, color: ink.green });
    p.glow(550, 120, 90, '#ff6a00', Math.min(0.85, (I * I * v.r) / 60)); p.rect(526, 75, 48, 90, '#fff', ink.text, 4); for (let i = 0; i < v.r * 2; i++) p.ball(534 + (i % 4) * 11, 84 + Math.floor(i / 4) * 17, 3.6, ink.copper); p.text(`${v.r} Ω`, 606, 120, { bold: true, color: ink.copper });
    p.text(`I = U / R = ${v.u} / ${v.r} = ${Number(I.toFixed(2))} A`, 320, 120, { size: 23, bold: true, color: ink.text }); p.text('ელექტრონების სიჩქარე დენის პროპორციულია', 320, 230, { size: 16 });
  },
  note: 'ჯერ მხოლოდ ძაბვა გააორმაგე, შემდეგ კი მხოლოდ წინაღობა. ბოლოს ორივე სიდიდე ერთდროულად გააორმაგე და ახსენი, რატომ არ შეიცვალა დენი.',
});
export const EnergyCarriers = fig({
  h: 270, label: 'მუხტები წყაროდან დატვირთვამდე ენერგიას ეზიდება', knobs: [{ key: 'u', label: 'ძაბვა', min: 2, max: 12, step: 1, def: 6, show: (v) => `${v} V` }, { key: 'i', label: 'დენი', min: 0.5, max: 3, step: 0.5, def: 1, show: (v) => `${v} A` }],
  draw(p, _t, v) {
    const path: P2[] = [[100, 200], [100, 60], [540, 60], [540, 200], [100, 200]]; p.curve(path, { color: ink.line, w: 26 }); const a = p.acc('s', 0.035 * v.i), P = v.u * v.i;
    for (let i = 0; i < 12; i++) { const s = (((a + i / 12) % 1) + 1) % 1, [x, y] = Pen.on(path, s), L = 2 * (440 + 140), d = s * L; const load = d < 140 ? d / 140 : d < 580 ? 1 : d < 720 ? 1 - (d - 580) / 140 : 0; if (load > 0.03) p.rect(x - 9, y - 13 - v.u * 2.4 * load, 18, v.u * 2.4 * load, ink.yellow, '#b58a00', 2, 1); p.ball(x, y, 10, ink.plus, '+'); }
    p.rect(66, 90, 68, 80, '#dfe3e1', ink.grey); p.text('წყარო', 100, 130, { bold: true, size: 15 }); p.glow(540, 130, 100, '#ff6a00', Math.min(0.95, P / 26)); p.rect(506, 90, 68, 80, '#fff', ink.text); p.text('ღუმელი', 540, 130, { bold: true, size: 13 });
    p.text(`P = U · I = ${v.u} · ${v.i} = ${P} W`, 320, 120, { size: 23, bold: true, color: ink.text }); p.text(`10 წუთში: ${eng(P * 600, 'J')}`, 320, 152, { color: ink.orange, bold: true }); p.text('ყვითელი სვეტი: ერთი კულონის ენერგია', 320, 240, { size: 16 });
  },
  note: 'სიმძლავრე ორ სიდიდეზეა დამოკიდებული: ძაბვა განსაზღვრავს, რა ენერგია გადააქვს თითოეულ კულონს, ხოლო დენი განსაზღვრავს, რამდენი კულონი გადის წამში. დატვირთვაში გავლისას მუხტი არ იკარგება, ის მხოლოდ ენერგიას გასცემს.',
});

/* ---------- შეერთებები ---------- */
export const PotTrack = fig({
  h: 260, still: true, label: 'ცვლადი წინაღობის აგებულება', knobs: [{ key: 'k', label: 'სახელური', min: 0, max: 1, def: 0.4, show: (v) => `${Math.round(v * 100)}%` }],
  draw(p, _t, v) {
    const cx = 230, cy = 145, R = 88, a0 = 0.8 * Math.PI, sp = 1.4 * Math.PI, a = a0 + sp * v.k; p.ring(cx, cy, R, R, { color: '#3b3f42', w: 26 }, a0, a0 + sp); p.ring(cx, cy, R, R, { color: ink.orange, w: 12 }, a0, a);
    p.line(cx, cy, cx + Math.cos(a) * R, cy + Math.sin(a) * R, { color: ink.grey, w: 9 }); p.ball(cx, cy, 15, ink.grey); p.ball(cx + Math.cos(a) * R, cy + Math.sin(a) * R, 8, '#fff');
    for (const [x, n] of [[cx + Math.cos(a0) * R, '1'], [cx - Math.cos(a0) * R, '2']] as const) { p.line(x, cy + Math.sin(a0) * R + 10, x, 245, { color: ink.grey, w: 5 }); p.text(n, x + 16, 238, { bold: true }); } p.line(cx, cy, cx, 245, { color: ink.grey, w: 5 }); p.text('W', cx + 18, 238, { bold: true });
    p.text(`R(1–W) = ${(10 * v.k).toFixed(1)} kΩ`, 500, 95, { bold: true, size: 21, color: ink.orange }); p.text(`R(W–2) = ${(10 * (1 - v.k)).toFixed(1)} kΩ`, 500, 135, { bold: true, size: 21, color: '#3b3f42' }); p.text('R(1–2) = 10.0 kΩ', 500, 175, { size: 21 });
  },
  note: 'შავი რკალი გამტარ შრეს აღნიშნავს, ხოლო ნაცრისფერი ისარი მცოც კონტაქტს. ნარინჯისფრად შრის ის ნაწილია გამოსახული, რომელშიც დენი 1 და W ფეხებს შორის გადის. ორი ნაწილის წინაღობების ჯამი ყოველთვის უცვლელია.',
});
export const SeriesStairs = fig({
  h: 297, label: 'პოტენციალის კიბე სამ მიმდევრობით რეზისტორზე', knobs: [{ key: 'a', label: 'R1', min: 1, max: 5, step: 1, def: 1, show: (v) => `${v} kΩ` }, { key: 'b', label: 'R2', min: 1, max: 5, step: 1, def: 2, show: (v) => `${v} kΩ` }, { key: 'c', label: 'R3', min: 1, max: 5, step: 1, def: 3, show: (v) => `${v} kΩ` }],
  draw(p, _t, v) {
    const R = [v.a, v.b, v.c], S = v.a + v.b + v.c, U = 6, I = U / S, y0 = 235, k = 28; let x = 90, u = U; const pts: P2[] = [[40, y0 - u * k], [90, y0 - u * k]];
    R.forEach((r, i) => { const d = (U * r) / S; p.shape([[x, y0], [x, y0 - u * k], [x + 100, y0 - (u - d) * k], [x + 100, y0]], [ink.pale, '#fdebd3', '#dfe8f5'][i]); p.text(`R${i + 1}: ${Number(d.toFixed(2))} V`, x + 50, y0 + 20, { bold: true, color: [ink.green, ink.orange, ink.minus][i] }); u -= d; pts.push([x + 100, y0 - u * k]); x += 100; if (i < 2) { pts.push([x + 50, y0 - u * k]); p.shape([[x, y0], [x, y0 - u * k], [x + 50, y0 - u * k], [x + 50, y0]], '#f4f6f5'); x += 50; } });
    pts.push([600, y0]); p.curve(pts, { color: ink.text, w: 3 }); p.line(30, y0, 610, y0, { color: ink.soft }); for (let i = 0; i < 9; i++) { const [a, b] = Pen.on(pts, p.acc('s', 0.05 * I) + i / 9); p.ball(a, b - 9, 8, ink.plus, '+'); }
    p.text('6 V', 22, y0 - 6 * k, { size: 15 }); p.text('0', 22, y0 - 2, { size: 15 }); p.text(`I = 6 V / ${S} kΩ = ${I.toFixed(2)} mA, ყველგან ერთი`, 320, 283, { bold: true, color: ink.text });
  },
  note: 'სურათზე სიმაღლე პოტენციალს შეესაბამება. თითოეულ რეზისტორზე გავლისას პოტენციალი მცირდება და რაც მეტია წინაღობა, მით მაღალია საფეხური. საფეხურების ჯამი ყოველთვის 6 V-ია, ხოლო დენი სამივე რეზისტორში ერთნაირია.',
});
export const DividerBars = fig({
  h: 270, still: true, label: 'ძაბვის გამყოფი: შუა წერტილის ძაბვა წინაღობების შეფარდებაზეა დამოკიდებული', knobs: [{ key: 'a', label: 'R1', min: 1, max: 10, step: 1, def: 2, show: (v) => `${v} kΩ` }, { key: 'b', label: 'R2', min: 1, max: 10, step: 1, def: 3, show: (v) => `${v} kΩ` }],
  draw(p, _t, v) {
    const U = 10, u2 = (U * v.b) / (v.a + v.b), H = 200, y0 = 235, m = y0 - (H * u2) / U; p.rect(230, y0 - H, 70, y0 - m > 0 ? m - (y0 - H) : 0, '#fdebd3', ink.orange, 3); p.rect(230, m, 70, y0 - m, ink.pale, ink.green, 3); p.text('R1', 265, (y0 - H + m) / 2, { bold: true }); p.text('R2', 265, (m + y0) / 2, { bold: true });
    p.line(150, y0 - H, 230, y0 - H, { w: 3 }); p.text('10 V', 120, y0 - H, { bold: true, color: ink.plus }); p.line(150, y0, 420, y0, { w: 3 }); p.text('0 V', 120, y0, { bold: true, color: ink.minus }); p.line(300, m, 420, m, { w: 3, color: ink.green }); p.ball(300, m, 6, ink.green);
    p.arrow(440, y0, 440, m, { color: ink.green, w: 4 }); p.text(`U₂ = ${Number(u2.toFixed(2))} V`, 535, (m + y0) / 2, { bold: true, size: 21, color: ink.green }); p.text(`U₁ = ${Number((U - u2).toFixed(2))} V`, 535, (y0 - H + m) / 2, { size: 19, color: ink.orange });
  },
  note: (v) => `R2 სრული წინაღობის ${v.b}/${v.a + v.b} ნაწილს შეადგენს, ამიტომ მასზე კვების ძაბვის ${v.b}/${v.a + v.b} ნაწილი ეცემა. თუ ორივე წინაღობას ერთნაირად გავზრდით, გამოსავალი ძაბვა არ შეიცვლება, ხოლო დენი შემცირდება.`,
});
export const Branches = fig({
  h: 280, label: 'დენის განშტოება ორ პარალელურ რეზისტორში', knobs: [{ key: 'a', label: 'R1', min: 1, max: 6, step: 1, def: 1, show: (v) => `${v} kΩ` }, { key: 'b', label: 'R2', min: 1, max: 6, step: 1, def: 3, show: (v) => `${v} kΩ` }],
  draw(p, _t, v) {
    const U = 6, i1 = U / v.a, i2 = U / v.b, up: P2[] = [[20, 140], [180, 140], [180, 60], [460, 60], [460, 140], [620, 140]], dn = up.map(([x, y]) => [x, y === 60 ? 220 : y] as P2); for (const l of [up, dn]) p.curve(l, { color: ink.copper, w: 20 }); for (const l of [up, dn]) p.curve(l, { color: ink.metal, w: 15 });
    const f = i1 / (i1 + i2), s = p.acc('s', 0.018 * Math.sqrt(i1 + i2)), N = 34; let acc = 0;
    for (let i = 0; i < N; i++) { acc += f; const first = Math.floor(acc) > Math.floor(acc - f), [x, y] = Pen.on(first ? up : dn, s + i / N); p.ball(x, y, 6.5, first ? ink.orange : ink.purple, '+'); }
    for (const [y, r, n, c] of [[60, v.a, 1, ink.orange], [220, v.b, 2, ink.purple]] as const) { p.rect(270, y - 22, 100, 44, '#fff', ink.text, 4); p.text(`R${n} = ${r} kΩ`, 320, y, { bold: true, size: 15, color: ink.text }); p.text(`I${n} = ${Number((U / r).toFixed(2))} mA`, 320, y === 60 ? 22 : 258, { bold: true, color: c }); }
    p.text('A', 152, 112, { bold: true, size: 20 }); p.text('B', 488, 112, { bold: true, size: 20 }); p.text(`I = I₁ + I₂ = ${Number((i1 + i2).toFixed(2))} mA`, 320, 140, { bold: true, size: 19, color: ink.text });
  },
  note: 'ორივე რეზისტორზე ერთნაირი, 6 V ძაბვაა მოდებული, ამიტომ მცირე წინაღობის რეზისტორში მეტი დენი გადის. A კვანძში შემავალი დენები B კვანძში ისევ ერთდება და მუხტი არსად გროვდება.',
});
export const Galvanic = fig({
  h: 290, label: 'გალვანური ელემენტი: თუთია და სპილენძი ხსნარში',
  draw(p, t) {
    p.rect(150, 90, 340, 180, '#dcebf5', ink.grey, 12); p.rect(210, 55, 34, 180, '#a9b0b5', ink.soft, 4); p.rect(396, 55, 34, 180, ink.copper, '#8a5a2c', 4); p.text('Zn', 227, 110, { bold: true, color: '#fff' }); p.text('Cu', 413, 110, { bold: true, color: '#fff' });
    const w: P2[] = [[227, 55], [227, 25], [413, 25], [413, 55]]; p.curve(w, { color: ink.copper, w: 5 }); p.glow(320, 25, 34, '#ffc400', 0.8); p.ball(320, 25, 13, '#ffd84d'); p.ring(320, 25, 13, 13, { color: ink.grey });
    for (let i = 0; i < 8; i++) p.electron(...Pen.on(w, t * 0.12 + i / 8), 6); for (let i = 0; i < 5; i++) { const a = (t * 0.16 + i / 5) % 1; p.ball(250 + a * 60, 130 + i * 24 + Math.sin(t + i) * 5, 9, ink.plus, '+', 1 - a * 0.7); p.ball(388 - (1 - a) * 60, 140 + i * 22 + Math.cos(t + i) * 5, 9, '#5b9c86', '+', 0.3 + a * 0.7); }
    p.text('−', 180, 70, { size: 28, bold: true, color: ink.minus }); p.text('+', 460, 70, { size: 28, bold: true, color: ink.plus }); p.text('თუთია იონებად', 74, 140, { size: 14 }); p.text('იხსნება და', 74, 160, { size: 14 }); p.text('ელექტრონს ტოვებს', 74, 180, { size: 14 }); p.text('იონები', 566, 140, { size: 14 }); p.text('ელექტრონებს', 566, 160, { size: 14 }); p.text('იღებს', 566, 180, { size: 14 });
  },
  note: 'თუთიის ატომები ხსნარში დადებითი იონების სახით გადადის, ხოლო ელექტრონები ფირფიტაზე რჩება და ის უარყოფითად იმუხტება. სპილენძის ფირფიტასთან ხსნარის იონები ელექტრონებს იერთებს. ამიტომ გარე წრედში ელექტრონები თუთიის ფირფიტიდან სპილენძისკენ მოძრაობს. როდესაც თუთია ან იონები გამოილევა, ელემენტი დაცლილია.',
});
export const CellStack = fig({
  h: 250, label: 'ელემენტების მიმდევრობითი და პარალელური შეერთება', knobs: [{ key: 'k', label: 'შეერთება', min: 0, max: 1, def: 0, options: ['მიმდევრობითი', 'პარალელური'] }, { key: 'n', label: 'ელემენტები', min: 1, max: 4, step: 1, def: 3 }],
  draw(p, _t, v) {
    const n = v.n, cell = (x: number, y: number) => { p.rect(x, y, 70, 34, '#2a2d31', undefined, 5); p.rect(x + 48, y, 22, 34, ink.copper, undefined, 5); p.rect(x + 70, y + 11, 6, 12, ink.grey, undefined, 1); p.text('1.5 V', x + 25, y + 18, { size: 13, color: '#fff' }); };
    if (!v.k) { const w = n * 78; for (let i = 0; i < n; i++) cell(190 - w / 2 + i * 78, 110); p.line(190 - w / 2 - 14, 127, 190 - w / 2, 127, { w: 4 }); } else { const h = n * 46; for (let i = 0; i < n; i++) { const y = 127 - h / 2 + i * 46; cell(150, y); p.line(128, y + 17, 150, y + 17, { w: 4 }); p.line(226, y + 17, 250, y + 17, { w: 4 }); } p.line(128, 127 - h / 2 + 17, 128, 127 - h / 2 + 17 + (n - 1) * 46, { w: 4 }); p.line(250, 127 - h / 2 + 17, 250, 127 - h / 2 + 17 + (n - 1) * 46, { w: 4 }); }
    const U = v.k ? 1.5 : 1.5 * n, Q = v.k ? 2 * n : 2; for (const [x, val, max, name, c] of [[440, U, 6, `${U} V`, ink.green], [550, Q, 8, `${Q} Ah`, ink.orange]] as const) { p.rect(x - 28, 200 - 160, 56, 160, '#f4f6f5', ink.line, 3); p.rect(x - 28, 200 - (160 * val) / max, 56, (160 * val) / max, c, undefined, 3); p.text(name, x, 22, { bold: true, color: ink.text }); } p.text('ძაბვა', 440, 222); p.text('ტევადობა', 550, 222);
  },
  note: (v) => v.k ? 'პარალელურად შეერთებულ ელემენტებს შორის დენი ნაწილდება, ამიტომ ძაბვა უცვლელია, ხოლო ტევადობები იკრიბება.' : 'მიმდევრობით შეერთებისას თითოეული ელემენტი მუხტს დამატებით ენერგიას აძლევს, ამიტომ ძაბვები იკრიბება. ყველა ელემენტში ერთი და იგივე მუხტი გადის, ამიტომ ტევადობა უცვლელია.',
});
