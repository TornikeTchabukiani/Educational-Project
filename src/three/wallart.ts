import type { Pen, Sketch, Theme } from './room';

/* პროექტების ოთახის კედლები: დაფები, სენსორები, მექანიზმები და მცენარეები. ერთეული სანტიმეტრია, y ზემოთ იზრდება. */
const TAU = 2 * Math.PI;
const box = (p: Pen, x: number, y: number, w: number, h: number, r = 1.2) => { p.c.beginPath(); p.c.roundRect(x, -y - h, w, h, r); p.c.stroke(); };
const mid = (p: Pen, text: string, x: number, y: number, size: number) => { p.c.textAlign = 'center'; p.say(text, x, y, size); p.c.textAlign = 'left'; };
const axes = (p: Pen, w: number, h: number, x: string, y: string) => { p.arrow(0, 0, w, 0); p.arrow(0, 0, 0, h); p.say(x, w - 1.5, -3.4, 2.8); p.say(y, -3.8, h - 2, 2.8); };
const gear = (p: Pen, x: number, y: number, r: number, n: number, turn = 0) => { p.curve((u) => { const a = u * TAU + turn, k = Math.sin(a * n), q = r + (k > 0.15 ? r * 0.19 : k < -0.15 ? 0 : r * 0.095); return [x + q * Math.cos(a), y + q * Math.sin(a)]; }, 260); p.dot(x, y, r * 0.3); };
const leaf = (p: Pen, x: number, y: number, a: number, l: number) => { const c = Math.cos(a), s = Math.sin(a), at = (u: number, v: number): [number, number] => [x + u * c - v * s, y + u * s + v * c]; p.curve((u) => at(u * l, l * 0.2 * Math.sin(u * Math.PI))); p.curve((u) => at(u * l, -l * 0.2 * Math.sin(u * Math.PI))); p.line(...at(0, 0), ...at(l * 0.86, 0)); };
const drop = (p: Pen, x: number, y: number, r: number) => p.curve((u) => { const a = u * TAU, s = Math.sin(a); return [x + r * Math.cos(a) * (s > 0 ? Math.pow(1 - s, 0.55) : 1), y + r * s * (s > 0 ? 1.7 : 1)]; });
const dash = (p: Pen, f: () => void) => { p.c.setLineDash([0.9, 0.9]); f(); p.c.setLineDash([]); };
const resistor = (p: Pen, x: number, y: number, w: number) => { const n = 6, k = w / (n + 2); p.line(x, y, x + k, y, ...Array.from({ length: n }, (_, i) => [x + k * (i + 1.5), y + (i % 2 ? -1.5 : 1.5)]).flat(), x + w - k, y, x + w, y); };

const list: Sketch[] = [
  (p) => { box(p, 7, 3, 18, 11); for (let i = 0; i < 6; i++) { p.line(9 + i * 2.8, 14, 9 + i * 2.8, 17); p.line(9 + i * 2.8, 3, 9 + i * 2.8, 0); } p.dot(9.4, 5.4, 0.8); mid(p, 'ATmega', 16.6, 7.3, 3); },
  (p) => { gear(p, 9, 8.5, 6.4, 11); gear(p, 24.2, 11.6, 6.4, 11, 0.28); p.say('n₁ z₁ = n₂ z₂', 6, -2.4, 2.9); },
  (p) => { p.line(15, 0, 15, 15); leaf(p, 15, 4, 0.5, 11); leaf(p, 15, 6.5, 2.6, 11); leaf(p, 15, 10, 0.75, 9); leaf(p, 15, 12, 2.3, 8); leaf(p, 15, 14.6, 1.5, 5); p.curve((u) => [4 + 22 * u, 0.5 * Math.sin(u * 20)]); p.say('H₂O', 27, 3, 3); p.arrow(26.4, 2.4, 20, -1.6); },
  (p) => { p.say('if (t < 35) {', 0, 13, 3.7); p.say('digitalWrite(3, HIGH);', 3, 7.6, 3.1); p.say('}', 0, 2.4, 3.7); },
  (p) => { axes(p, 31, 16, 't', 'U'); for (let i = 0; i < 4; i++) { const w = [1.4, 2.8, 4.4, 5.8][i], x = i * 7; p.line(x, 0, x, 11, x + w, 11, x + w, 0, x + 7, 0); } p.say('PWM', 13, 13.4, 3); },
  (p) => { axes(p, 31, 17, 't', 'm'); p.curve((u) => { const x = u * 28, k = (x % 7) / 7; return [x, k > 0.84 ? 4 + (9 * (k - 0.84)) / 0.16 : 13 - (9 * k) / 0.84]; }, 400); dash(p, () => { p.line(0, 13, 29, 13); p.line(0, 4, 29, 4); }); },
  (p) => { p.line(12, 0, 12, 5); p.line(12, 12, 12, 17); p.line(8, 5, 8, 12); p.line(9.4, 4.4, 9.4, 7); p.line(9.4, 7.4, 9.4, 9.8); p.line(9.4, 10.2, 9.4, 12.6); p.line(9.4, 11.4, 12, 11.4, 12, 12); p.line(9.4, 5.6, 12, 5.6, 12, 5); p.arrow(13, 8.6, 9.8, 8.6); p.line(12, 8.6, 12, 5.6); p.line(2, 6, 8, 6); p.say('G', 2, 7, 2.7); p.say('D', 13, 15, 2.7); p.say('S', 13, 1, 2.7); p.say('I_D', 18, 8, 3); },
  (p) => { p.line(2, 4, 8, 4, 12, 4, 30, 4); box(p, 8, 4, 4, 3); box(p, 20, 1, 7, 12, 3.4); p.line(23.5, 13, 23.5, 16); p.curve((u) => [23.5 - 9 * u, 16 + 2 * Math.sin(u * Math.PI)]); for (let i = 0; i < 3; i++) drop(p, 14.2, 12.6 - i * 4, 0.9); p.say('Q = V / t', 0, 10, 3.2); },
  (p) => { for (const [k, y] of [[0, 12], [1, 4]] as const) { const pts: number[] = []; for (let i = 0; i < 8; i++) { const on = k ? [1, 0, 1, 1, 0, 0, 1, 0][i] : 1; if (k) pts.push(4 + i * 3.4, y + on * 4, 4 + (i + 1) * 3.4, y + on * 4); else pts.push(4 + i * 3.4, y, 4 + i * 3.4 + 1.7, y, 4 + i * 3.4 + 1.7, y + 4, 4 + (i + 1) * 3.4, y + 4, 4 + (i + 1) * 3.4, y); } p.line(...pts); } p.say('SCL', -5, 12.6, 2.6); p.say('SDA', -5, 4.6, 2.6); },
  (p) => { p.line(3, 2, 3, 11, 15, 18, 27, 11, 27, 2, 3, 2); box(p, 12.2, 2, 5.6, 7.4, 0.3); box(p, 20, 6, 4, 4, 0.2); for (const r of [2, 3.6, 5.2]) p.curve((u) => [15 + r * Math.cos(0.8 + u * 1.5), 11.5 + r * Math.sin(0.8 + u * 1.5)]); p.dot(15, 11.5, 0.5, true); },
  (p) => { p.dot(6, 9, 4.4); p.dot(26, 9, 4.4); p.curve((u) => [10 + 12 * u, 11.4 + 3.4 * Math.sin(u * Math.PI)]); p.arrow(21, 12.6, 22, 11.4); p.curve((u) => [22 - 12 * u, 6.6 - 3.4 * Math.sin(u * Math.PI)]); p.arrow(11, 5.4, 10, 6.6); mid(p, '0', 6, 7.8, 3.4); mid(p, '1', 26, 7.8, 3.4); },
  (p) => { box(p, 2, 1, 20, 4, 1); p.dot(6, 3, 2.8); p.dot(18, 3, 2.8); p.line(7, 5, 10, 11, 20, 14, 26, 10); p.dot(10, 11, 1); p.dot(20, 14, 1); p.line(26, 10, 29, 11.4); p.line(26, 10, 28.6, 7.6); p.curve((u) => [7 + 4.4 * Math.cos(1.1 * u), 5 + 4.4 * Math.sin(1.1 * u)]); p.say('α', 12, 6.4, 2.8); },
  (p) => { p.say('P = U · I', 2, 11, 4.3); p.say('E = P · t', 2, 4, 4.3); },
  (p) => { p.line(0, 4, 5, 4); resistor(p, 5, 4, 12); p.line(17, 4, 21, 4); p.line(21, 1.4, 21, 6.6, 25.6, 4, 21, 1.4); p.line(25.6, 1.4, 25.6, 6.6); p.line(25.6, 4, 31, 4); p.arrow(24, 7.6, 26.6, 10.6); p.arrow(26.4, 7, 29, 10); p.say('R = (U − U_d) / I', 2, 11, 3); },
];

/** მთელი სისტემა ერთი უწყვეტი წრეა: გაზომვა, გადაწყვეტილება, მოქმედება. */
const loop = (what = 'ტენიანობა', from = 'A0', to = 'D3'): Sketch => (p) => {
  const at: [string, string, number, number][] = [['სენსორი', what, 0, 32], ['დაფა', 'გადაწყვეტილება', 44, 32], ['ტრანზისტორი', 'დენის ჩართვა', 44, 6], ['ტუმბო', 'წყალი', 0, 6]]; for (const [a, b, x, y] of at) { box(p, x, y, 30, 14, 2); mid(p, a, x + 15, y + 8, 3.7); mid(p, b, x + 15, y + 3, 2.7); }
  p.arrow(30.6, 39, 43.4, 39); p.arrow(59, 31.4, 59, 20.6); p.arrow(43.4, 13, 30.6, 13); p.arrow(15, 20.6, 15, 31.4); mid(p, from, 37, 40.6, 2.6); mid(p, to, 62.4, 25, 2.6); drop(p, 20, 25.6, 1.4); drop(p, 24, 26.6, 1.1);
};
/** მდგომარეობების მანქანა. */
const states: Sketch = (p) => {
  const S: [string, number, number][] = [['ლოდინი', 11, 36], ['მორწყვა', 47, 36], ['შეწოვა', 47, 9], ['ავზი ცარიელია', 11, 9]]; for (const [t, x, y] of S) { p.c.beginPath(); p.c.ellipse(x, -y, 11.5, 6.4, 0, 0, TAU); p.c.stroke(); mid(p, t, x, y - 1, 2.8); }
  p.curve((u) => [22.4 + 13 * u, 37.4 + 2.6 * Math.sin(u * Math.PI)]); p.arrow(34.4, 38.6, 36, 37.4); mid(p, 't < 35 %', 29, 42, 2.6); p.arrow(50, 29.4, 50, 15.8); p.say('3 წმ', 51.6, 22, 2.6); p.arrow(44, 15.8, 44, 29.4); p.say('t < 60 %', 33.2, 24, 2.4); p.arrow(36.6, 13, 19, 30.4); p.arrow(9, 29.4, 9, 15.8); p.arrow(13, 15.8, 13, 29.4); p.say('წყალი გათავდა', -11, 22, 2.4);
};
/** Nano-ს ფეხები. */
const pinout: Sketch = (p) => {
  box(p, 24, 0, 24, 66, 2); box(p, 30, 60, 12, 9, 0.8); mid(p, 'USB', 36, 63, 2.8); p.c.save(); p.c.translate(36, -30); p.c.rotate(-Math.PI / 4); p.c.strokeRect(-5.4, -5.4, 10.8, 10.8); p.c.restore(); mid(p, '328P', 36, 29, 2.8); box(p, 32.6, 42, 6.8, 5, 0.8);
  const a = ['D13', '3V3', 'REF', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', '5V', 'RST', 'GND', 'VIN'], b = ['D12', 'D11', 'D10', 'D9', 'D8', 'D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'GND', 'RST', 'RX', 'TX'];
  a.forEach((t, i) => { const y = 57 - i * 3.9; p.dot(26.2, y + 0.9, 0.8); p.line(24, y + 0.9, 20, y + 0.9); p.c.textAlign = 'right'; p.say(t, 19, y, 2.5); p.c.textAlign = 'left'; p.dot(45.8, y + 0.9, 0.8); p.line(48, y + 0.9, 52, y + 0.9); p.say(`${/^(D3|D5|D6|D9|D10|D11)$/.test(b[i]) ? '~' : ''}${b[i]}`, 53, y, 2.5); }); p.say('SDA', 7.4, 57 - 7 * 3.9, 2.3); p.say('SCL', 7.4, 57 - 8 * 3.9, 2.3);
};
/** ჰისტერეზისი: ორი ზღვარი. */
const limits = (unit = '%', top = '60 %', low = '35 %'): Sketch => (p) => {
  axes(p, 66, 40, 't', unit); const f = (x: number) => { const k = (x % 17) / 17; return k > 0.8 ? 12 + (18 * (k - 0.8)) / 0.2 : 30 - (18 * k) / 0.8; }; p.curve((u) => [u * 60, f(u * 60)], 700); dash(p, () => { p.line(0, 30, 62, 30); p.line(0, 12, 62, 12); }); p.say(top, 63, 29, 2.7); p.say(low, 63, 11, 2.7); for (let i = 0; i < 3; i++) { const x = (i + 0.8) * 17; p.line(x, 0, x, 4, x + 3.4, 4, x + 3.4, 0); } p.say('ტუმბო', 22, 1.2, 2.6);
};
/** მცენარე და წყლის გზა. */
const garden: Sketch = (p) => {
  p.line(0, 14, 0, 0, 62, 0, 62, 14); p.curve((u) => [1 + 60 * u, 12.4 + 0.5 * Math.sin(u * 40)], 200); for (const x of [13, 31, 49]) { p.line(x, 12, x, 33); leaf(p, x, 17, 0.5, 10); leaf(p, x, 20, 2.65, 10); leaf(p, x, 25, 0.8, 8.4); leaf(p, x, 27, 2.3, 8.4); leaf(p, x, 32, 1.5, 6); for (const a of [-2.3, -1.9, -1.57, -1.2, -0.8]) p.curve((u) => [x + 9 * u * Math.cos(a) + 0.5 * Math.sin(u * 7), 12 + 9 * u * Math.sin(a)]); }
  p.line(-4, 18.4, 60, 18.4); for (const x of [17, 35, 53]) for (let i = 0; i < 2; i++) drop(p, x, 16.4 - i * 2.4, 0.7); for (const x of [8, 26, 44]) p.curve((u) => [x + 1.4 * Math.sin(u * 9), 37 + 8 * u]); p.say('აორთქლება', 47, 41, 2.9); p.dot(66, 46, 4.6); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; p.line(66 + 6 * Math.cos(a), 46 + 6 * Math.sin(a), 66 + 8.6 * Math.cos(a), 46 + 8.6 * Math.sin(a)); }
};
/** რობოტის მანიპულატორი. */
const arm: Sketch = (p) => {
  box(p, 4, 0, 24, 7, 1.4); p.dot(16, 9.6, 3.6); p.line(14, 12.6, 20, 31); p.line(18.6, 12, 24.6, 29.6); p.dot(22.4, 31, 3); p.line(25, 33, 46, 38.6); p.line(25.6, 29.4, 46.4, 34.6); p.dot(48, 36.6, 2.5); p.line(50, 38, 56, 41.6, 60, 39.4); p.line(50, 35, 55.6, 32.4, 60, 34.6); box(p, 62, 33.6, 7, 7, 0.6); dash(p, () => { p.curve((u) => [16 + 15 * Math.cos(1.28 * u), 9.6 + 15 * Math.sin(1.28 * u)]); p.line(16, 9.6, 36, 9.6); }); p.say('α', 31, 15, 3.2); p.say('β', 30, 26, 3.2); dash(p, () => p.curve((u) => [22.4 + 11 * Math.cos(1.25 - 1 * u), 31 + 11 * Math.sin(1.25 - 1 * u)])); p.say('x = l₁ cos α + l₂ cos β', 32, 3, 3);
};
/** ტრანზისტორი და ტუმბო: მცირე სიგნალი დიდ დენს მართავს. */
const drive = (pin = 'D3'): Sketch => (p) => {
  p.line(0, 10, 6, 10); resistor(p, 6, 10, 12); p.line(18, 10, 24, 10); p.line(24, 6.4, 24, 13.6); p.line(25.6, 6, 25.6, 8.6); p.line(25.6, 8.9, 25.6, 11.1); p.line(25.6, 11.4, 25.6, 14); p.line(25.6, 12.8, 31, 12.8, 31, 20); p.line(25.6, 7.2, 31, 7.2, 31, 0); p.arrow(30.6, 10, 26, 10); p.dot(31, 25, 5); mid(p, 'M', 31, 23.5, 4); p.line(31, 30, 31, 38, 0, 38); p.line(31, 33, 43, 33, 43, 27.4); p.line(40, 22.6, 46, 22.6, 43, 27.4, 40, 22.6); p.line(40, 27.4, 46, 27.4); p.line(43, 22.6, 43, 17, 31, 17); p.line(26, 0, 36, 0); p.line(28, -1.4, 34, -1.4); p.line(30, -2.8, 32, -2.8); p.say(pin, -5.4, 9, 2.9); p.say('220 Ω', 7.6, 13, 2.8); p.say('3,7 V', 0, 39.4, 2.9); p.say('0,17 A', 34, 36, 2.8);
};

/** წყალსადენი კოშკი: ჭა, ტუმბო, ავზი და ონკანი. */
const tower: Sketch = (p) => {
  box(p, 0, 0, 24, 17, 0.6); p.curve((u) => [0.6 + 22.8 * u, 12 + 0.4 * Math.sin(u * 30)], 160); box(p, 5, 1, 9, 5, 2); p.line(11, 6, 11, 50, 13, 53, 27, 53, 29, 50); p.line(13, 6, 13, 49.4, 14.4, 51, 26, 51, 27, 49.4); p.line(30, 0, 30, 31); p.line(56, 0, 56, 31); p.line(30, 2, 56, 16, 30, 30); p.line(56, 2, 30, 16, 56, 30); p.line(27, 31, 59, 31); p.line(27, 33, 59, 33); box(p, 29, 33, 28, 17, 0.4);
  p.curve((u) => [29.4 + 27.2 * u, 43 + 0.35 * Math.sin(u * 34)], 160); p.line(57, 36, 62, 36, 62, 33.6); p.line(59.4, 36, 59.4, 38.6); p.line(57.6, 38.6, 61.2, 38.6); for (let i = 0; i < 4; i++) drop(p, 62, 30 - i * 5, 0.8); box(p, 56.8, 0, 11, 11, 0.6); p.curve((u) => [57 + 10.4 * u, 6.4 + 0.3 * Math.sin(u * 18)]); dash(p, () => { p.line(44, 43, 76, 43); p.line(60, 0, 76, 0); }); p.arrow(74, 20, 74, 42.4); p.arrow(74, 24, 74, 0.6); p.say('h', 75.4, 20, 3.6); p.say('P = ρ g h', 64, 50, 4); box(p, 38, 54, 10, 3.4, 0.6); for (const r of [3, 4.8]) p.curve((u) => [43 + r * Math.cos(-2.1 + 1.06 * u), 54.6 + r * Math.sin(-2.1 + 1.06 * u)]);
};
const towerStates: Sketch = (p) => {
  const S: [string, number, number][] = [['საკმარისია', 11, 36], ['ივსება', 50, 36], ['ხარვეზი', 50, 9], ['ჭა ცარიელია', 11, 9]]; for (const [t, x, y] of S) { p.c.beginPath(); p.c.ellipse(x, -y, 11.5, 6.4, 0, 0, TAU); p.c.stroke(); mid(p, t, x, y - 1, 2.8); }
  p.arrow(22.6, 38, 38, 38); mid(p, '< 4 სმ', 30.5, 40, 2.6); p.arrow(38, 34, 22.6, 34); mid(p, '≥ 8 სმ', 30.5, 29.6, 2.6); p.arrow(50, 29.4, 50, 15.8); p.say('10 წმ', 51.6, 22, 2.6); p.arrow(40.6, 31.6, 20.6, 13.6); p.arrow(11, 15.8, 11, 29.4); p.say('3 წმ', 2, 22, 2.6);
};
/** ულტრაბგერა და ექო. */
const echo: Sketch = (p) => {
  box(p, 0, 4, 4, 34, 0.6); box(p, 4, 7, 9, 11, 0.8); box(p, 4, 24, 9, 11, 0.8); mid(p, 'T', 8.6, 27.6, 4.4); mid(p, 'R', 8.6, 10.6, 4.4); p.line(58, 0, 58, 42); for (let i = 0; i < 9; i++) p.line(58, 2 + i * 4.8, 62, 5 + i * 4.8); for (const r of [6, 11, 16, 21]) p.curve((u) => [14 + r * Math.cos(-0.5 + u), 29.5 + r * Math.sin(-0.5 + u)]); dash(p, () => { for (const r of [7, 12, 17]) p.curve((u) => [57 - r * Math.cos(-0.5 + u), 12.5 + r * Math.sin(-0.5 + u)]); }); p.arrow(36, 33, 54, 33); p.arrow(38, 9, 20, 9); p.say('d = v · t / 2', 18, 45.6, 4); p.say('40 kHz', 36, 35.4, 2.8);
};

export const projects: Theme = Object.assign(list, {
  tint: '#f2e3c4', frames: [0, 9, 11] as [number, number, number],
  posters: [
    { wall: 0, x: -139, y: 24, w: 62, h: 48, draw: states }, { wall: 0, x: 62, y: 28, w: 78, h: 50, draw: loop() },
    { wall: 1, x: -136, y: 4, w: 64, h: 72, draw: pinout, k: 1.05 }, { wall: 1, x: -58, y: 18, w: 66, h: 46, draw: drive(), k: 1.3 },
    { wall: 2, x: -148, y: 20, w: 76, h: 46, draw: limits(), k: 1.05 }, { wall: 2, x: 74, y: 42, w: 74, h: 50, draw: arm },
    { wall: 3, x: -206, y: 18, w: 84, h: 62, draw: garden, k: 1.08 }, { wall: 3, x: 122, y: 18, w: 78, h: 50, draw: arm, k: 1.08 },
  ],
});
/** იგივე ოთახი წყალსადენი კოშკის ნახატებით. */
export const waterworks: Theme = Object.assign([...list], {
  tint: projects.tint, frames: projects.frames,
  posters: [
    { wall: 0, x: -139, y: 24, w: 62, h: 48, draw: towerStates }, { wall: 0, x: 62, y: 28, w: 78, h: 50, draw: loop('წყლის დონე', 'D8', 'D9') },
    { wall: 1, x: -136, y: 4, w: 64, h: 72, draw: pinout, k: 1.05 }, { wall: 1, x: -58, y: 18, w: 66, h: 46, draw: drive('D9'), k: 1.3 },
    { wall: 2, x: -148, y: 20, w: 76, h: 46, draw: limits('სმ', '8 სმ', '4 სმ'), k: 1.05 }, { wall: 2, x: 74, y: 42, w: 74, h: 50, draw: echo },
    { wall: 3, x: -206, y: 18, w: 84, h: 62, draw: tower, k: 1.08 }, { wall: 3, x: 122, y: 18, w: 78, h: 50, draw: arm, k: 1.08 },
  ],
});

/** სერვოძრავის იმპულსი: ხანგრძლივობა კუთხეს უთითებს. */
const pulse: Sketch = (p) => { for (const [y, w, t] of [[40, 4, '0°'], [24, 8, '90°'], [8, 13, '180°']] as const) { p.line(0, y, 4, y, 4, y + 8, 4 + w, y + 8, 4 + w, y, 42, y, 42, y + 8, 42 + Math.min(6, w), y + 8); p.dot(62, y + 2, 4.5); const a = { '0°': 0, '90°': Math.PI / 2, '180°': Math.PI }[t]; p.line(62, y + 2, 62 + 9 * Math.cos(a), y + 2 + 9 * Math.sin(a)); p.say(t, 70, y - 1, 3); } p.arrow(4, 2, 42, 2); p.arrow(42, 2, 4, 2); p.say('20 ms', 18, 3.4, 2.8); };
/** მაბრუნი მომენტი: იგივე ტვირთი ახლოს და შორს. */
const torque: Sketch = (p) => { box(p, 0, 16, 10, 16, 1); p.dot(5, 28, 3); p.line(8, 28, 62, 28); p.line(58, 28, 58, 18); box(p, 53, 8, 10, 10, 0.8); mid(p, 'm', 58, 11.6, 3.6); dash(p, () => { p.line(5, 25, 5, 2); p.line(58, 8, 58, 2); }); p.arrow(5, 4, 58, 4); p.arrow(58, 4, 5, 4); p.say('l', 30, 5.4, 3.4); p.say('M = m · l', 18, 36, 4.4); };
export const robotics: Theme = Object.assign([...list], {
  tint: '#dfe9f1', frames: projects.frames,
  posters: [
    { wall: 0, x: -139, y: 24, w: 62, h: 48, draw: pulse }, { wall: 0, x: 62, y: 28, w: 78, h: 50, draw: arm },
    { wall: 1, x: -136, y: 4, w: 64, h: 72, draw: pinout, k: 1.05 }, { wall: 1, x: -58, y: 18, w: 66, h: 46, draw: torque, k: 1.2 },
    { wall: 2, x: -148, y: 20, w: 76, h: 46, draw: torque, k: 1.05 }, { wall: 2, x: 74, y: 42, w: 74, h: 50, draw: pulse },
    { wall: 3, x: -206, y: 18, w: 84, h: 62, draw: arm, k: 1.08 }, { wall: 3, x: 122, y: 18, w: 78, h: 50, draw: pulse, k: 1.08 },
  ],
});
