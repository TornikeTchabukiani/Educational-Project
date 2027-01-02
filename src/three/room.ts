/** ლაბორატორიის ოთახი: ოთხი დახატული კედელი, ჭერი, იატაკი და მაგიდის ფეხები. ფერები საათს მიჰყვება, გაფორმება კი ლაბორატორიის თემას. */
import * as THREE from 'three';
import { box, mesh, std } from './kit';
import { projects, robotics, waterworks } from './wallart';

type C = CanvasRenderingContext2D;
const S = 8, W = 440, L = 320, TOP = 165, BOT = -74, X = (x: number) => (x + W / 2) * S, Y = (y: number) => (TOP - y) * S;
const rect = (c: C, x: number, y: number, w: number, h: number, f: string | CanvasGradient, r = 0) => { c.fillStyle = f; c.beginPath(); c.roundRect(X(x), Y(y + h), w * S, h * S, r * S); c.fill(); };
const grad = (c: C, y0: number, y1: number, ...s: string[]) => { const g = c.createLinearGradient(0, Y(y0), 0, Y(y1)); s.forEach((q, i) => g.addColorStop(i / (s.length - 1), q)); return g; };
const across = (c: C, x0: number, x1: number, ...s: string[]) => { const g = c.createLinearGradient(X(x0), 0, X(x1), 0); s.forEach((q, i) => g.addColorStop(i / (s.length - 1), q)); return g; };
const glow = (c: C, x: number, y: number, r: number, color: string, a: number) => { const g = c.createRadialGradient(X(x), Y(y), 0, X(x), Y(y), r * S), h = Math.round(a * 255).toString(16).padStart(2, '0'); g.addColorStop(0, color + h); g.addColorStop(1, color + '00'); c.fillStyle = g; c.fillRect(X(x - r), Y(y + r), 2 * r * S, 2 * r * S); };

/** დღის ფერები. საათებს შორის ფერი თანდათან იცვლება. */
const names = ['wallTop', 'wallLow', 'skyTop', 'skyMid', 'skyLow', 'far', 'near', 'frame', 'shelf', 'floor', 'line', 'sun', 'leaf'] as const;
export type Tones = Record<(typeof names)[number], string> & { light: number; lamp: number };
const night = ['#56657f', '#4b5970', '#101a34', '#1d2c50', '#3a4a70', '#2b3a5e', '#1b2744', '#cdc9c0', '#7d6a5a', '#48505f', '#8fa0bb', '#ffe6c6', '#5c8577'], noon = ['#e6eeea', '#dbe6e2', '#6fb1e2', '#b4daf0', '#e9f3f4', '#a9c4c6', '#7fa887', '#fbfbf8', '#d8c2a4', '#c9cbc4', '#9db8b4', '#fff6e6', '#7db094'];
const stops: [number, string[], number, number][] = [
  [0, night, 1.55, 1], [5, night, 1.55, 1],
  [7, ['#f5e4e1', '#ecd8d5', '#86a9d4', '#f0c6b6', '#ffe2bd', '#bda9b8', '#8c9c98', '#fffaf5', '#d6b99c', '#cfc3bd', '#d0a9a6', '#ffe6cd', '#84ad95'], 1.8, 0.2],
  [10, noon, 1.9, 0], [16, noon, 1.9, 0],
  [18.7, ['#f4e0cd', '#ead1bd', '#5d74ad', '#e59a80', '#ffcd88', '#97788f', '#5f647c', '#fbf0e2', '#cba98a', '#c7b5a6', '#cfa88c', '#ffdcb0', '#7ba088'], 1.78, 0.45],
  [21, night, 1.55, 1], [24, night, 1.55, 1],
];
export function tones(hour: number): Tones {
  const i = Math.max(1, stops.findIndex(([h]) => h >= hour)), [h0, a, l0, m0] = stops[i - 1], [h1, b, l1, m1] = stops[i], k = (hour - h0) / (h1 - h0), out = { light: l0 + (l1 - l0) * k, lamp: m0 + (m1 - m0) * k } as Tones;
  names.forEach((n, j) => { const p = parseInt(a[j].slice(1), 16), q = parseInt(b[j].slice(1), 16); out[n] = '#' + [16, 8, 0].map((s) => Math.round(((p >> s) & 255) * (1 - k) + ((q >> s) & 255) * k).toString(16).padStart(2, '0')).join(''); });
  return out;
}

/** ყოველ ოთახს კედლის საკუთარი ელფერი აქვს. */
const tinted = (t: Tones, c?: string): Tones => (c ? { ...t, wallTop: hex(mix(t.wallTop, c, 0.3 * (1 - 0.6 * t.lamp))), wallLow: hex(mix(t.wallLow, c, 0.42 * (1 - 0.6 * t.lamp))), line: hex(mix(t.line, '#8d6b3a', 0.7 * (1 - t.lamp))) } : t);
const hex = (v: string) => `#${v.match(/\d+/g)!.slice(0, 3).map((n) => (+n).toString(16).padStart(2, '0')).join('')}`;
/** რბილი ხმაური ღრუბლებისთვის. */
const hash = (x: number, y: number) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); };
const noise = (x: number, y: number) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };
const fbm = (x: number, y: number) => { let s = 0, k = 0.5; for (let i = 0; i < 5; i++) { s += k * noise(x, y); x *= 2.03; y *= 2.03; k *= 0.5; } return s; };
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a: string, b: string, k: number) => { const p = rgb(a), q = rgb(b); return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * k)).join()})`; };
/** ფანჯრის მიღმა ცა, ღრუბლები და შორეული მთებია. ყველაფერი ოდნავ ბუნდოვანია, რადგან შორსაა. */
function outside(t: Tones, w: number, h: number, at = 0) {
  const k = document.createElement('canvas'), n = 4; k.width = w * n; k.height = h * n; const c = k.getContext('2d')!, g = c.createLinearGradient(0, 0, 0, k.height * 0.86); g.addColorStop(0, t.skyTop); g.addColorStop(0.55, t.skyMid); g.addColorStop(1, t.skyLow); c.fillStyle = g; c.fillRect(0, 0, k.width, k.height);
  const d = c.getImageData(0, 0, k.width, k.height), lit = rgb(t.lamp > 0.8 ? '#5a6a90' : t.lamp > 0.1 ? '#ffe3cf' : '#ffffff'); for (let y = 0; y < k.height; y++) for (let x = 0; x < k.width; x++) { const v = y / k.height, q = Math.max(0, fbm(x / 62 + 3 + at, y / 24 + 9) - 0.47) * 4.2 * (1 - v * 0.6), a = Math.min(t.lamp > 0.8 ? 0.35 : 0.88, q), i = 4 * (y * k.width + x); for (let j = 0; j < 3; j++) d.data[i + j] += (lit[j] * (1 - 0.1 * v) - d.data[i + j]) * a; } c.putImageData(d, 0, 0);
  if (t.lamp > 0.8) { for (let i = 0; i < 46; i++) { c.fillStyle = `rgba(255,255,255,${0.25 + 0.6 * hash(i, 1)})`; c.fillRect(hash(i, 2) * k.width, hash(i, 3) * k.height * 0.6, 1.4, 1.4); } c.fillStyle = '#f4efdd'; c.beginPath(); c.arc(k.width * 0.76, k.height * 0.4, 7, 0, 7); c.fill(); }
  c.filter = 'blur(1px)'; for (let m = 0; m < 4; m++) { const q = m / 3; c.fillStyle = mix(t.skyLow, m < 2 ? t.far : t.near, 0.35 + q * 0.65); c.beginPath(); c.moveTo(0, k.height); for (let x = 0; x <= k.width; x++) c.lineTo(x, k.height * (0.72 + m * 0.065) - (fbm(x / (74 - m * 13) + m * 7.7 + at, m * 3.1) - 0.5) * (76 - m * 15) - (m === 3 ? 3 * noise(x / 3.2, 5) : 0)); c.lineTo(k.width, k.height); c.fill(); }
  if (t.lamp > 0.3) for (let i = 0; i < 40; i++) { c.fillStyle = `rgba(255,214,140,${(0.35 + 0.6 * hash(i, 7)) * t.lamp})`; c.fillRect(hash(i, 8) * k.width, k.height * (0.86 + 0.12 * hash(i, 9)), 1.7, 1.7); }
  return k;
}
function view(c: C, t: Tones, x: number, y: number, w: number, h: number, at = 0) {
  const D = 3.2, dark = t.lamp > 0.8; c.filter = 'blur(6px)'; rect(c, x - 5, y - 6, w + 11, h + 10, '#00000026'); c.filter = 'none';
  // კედლის ღრმული, მინა და მისი მიღმა ხედი
  rect(c, x - 4.5, y - 4.5, w + 9, h + 9, t.frame, 0.4); rect(c, x - 4.5, y - 4.5, w + 9, h + 9, across(c, x - 4.5, x + w + 4.5, '#00000024', '#00000008', '#ffffff18')); rect(c, x - D, y - D, w + 2 * D, h + 2 * D, '#00000030'); rect(c, x - D + 0.5, y - D + 0.5, w + 2 * D - 1, h + 2 * D - 1, t.frame, 0.2);
  c.imageSmoothingQuality = 'high'; c.drawImage(outside(t, w, h, at), X(x), Y(y + h), w * S, h * S);
  c.save(); c.beginPath(); c.rect(X(x), Y(y + h), w * S, h * S); c.clip(); c.filter = 'blur(5px)'; c.fillStyle = `rgba(255,255,255,${dark ? 0.045 : 0.13})`; for (const [a, b] of [[0.02, 13], [0.3, 5], [0.6, 16]]) { c.beginPath(); c.moveTo(X(x + w * a), Y(y)); c.lineTo(X(x + w * a + b), Y(y)); c.lineTo(X(x + w * a + b + h * 0.45), Y(y + h)); c.lineTo(X(x + w * a + h * 0.45), Y(y + h)); c.fill(); } if (dark) { const g = c.createRadialGradient(X(x + w * 0.3), Y(y + h * 0.2), 0, X(x + w * 0.3), Y(y + h * 0.2), 22 * S); g.addColorStop(0, '#ffdca034'); g.addColorStop(1, '#ffdca000'); c.fillStyle = g; c.fillRect(X(x), Y(y + h), w * S, h * S); } c.filter = 'none'; c.restore();
  // ჩარჩოს ჩრდილი მინაზე და ორი ფრთა
  const bar = (a: number, b: number, p: number, q: number) => { rect(c, a, b, p, q, t.frame); if (p < q) { rect(c, a, b, 0.35, q, '#ffffff80'); rect(c, a + p - 0.45, b, 0.45, q, '#0000002b'); } else { rect(c, a, b + q - 0.35, p, 0.35, '#ffffff80'); rect(c, a, b, p, 0.45, '#0000002b'); } };
  rect(c, x, y + h - 1.6, w, 1.6, '#00000026'); rect(c, x, y, 1.1, h, '#00000022'); for (const [a, p] of [[x, w / 2], [x + w / 2, w / 2]]) { bar(a, y, 2.2, h); bar(a + p - 2.2, y, 2.2, h); bar(a, y, p, 2.4); bar(a, y + h - 2.4, p, 2.4); } rect(c, x + w / 2 - 0.12, y, 0.24, h, '#00000055'); rect(c, x + w / 2 + 1.1, y + 12, 0.9, 6.5, '#9aa0a2', 0.45);
  rect(c, x - 7.5, y - 6.4, w + 15, 2.6, t.frame, 0.5); rect(c, x - 7.5, y - 4.1, w + 15, 0.35, '#ffffff90'); rect(c, x - 7.5, y - 6.4, w + 15, 0.6, '#0000001f');
}
function plant(c: C, t: Tones, x: number, y: number, h: number) {
  for (let i = 0; i < 9; i++) { const a = (i / 8 - 0.5) * 1.9, l = h * (0.78 + 0.22 * Math.cos(a * 1.4)), ex = x + Math.sin(a) * l * 0.8, ey = y + 6 + Math.cos(a) * l, nx = Math.cos(a) * h * 0.1, ny = -Math.sin(a) * h * 0.1, mx = (x + ex) / 2, my = (y + 6 + ey) / 2 + 1; c.fillStyle = t.leaf; c.globalAlpha = i % 2 ? 0.82 : 1; c.beginPath(); c.moveTo(X(x), Y(y + 6)); c.quadraticCurveTo(X(mx - nx), Y(my - ny), X(ex), Y(ey)); c.quadraticCurveTo(X(mx + nx), Y(my + ny), X(x), Y(y + 6)); c.fill(); } c.globalAlpha = 1;
  c.fillStyle = t.frame; c.beginPath(); c.moveTo(X(x - 4), Y(y + 7)); c.lineTo(X(x + 4), Y(y + 7)); c.lineTo(X(x + 3), Y(y)); c.lineTo(X(x - 3), Y(y)); c.fill();
}

export type Pen = { c: C; line: (...p: number[]) => void; curve: (f: (u: number) => [number, number], n?: number) => void; dot: (x: number, y: number, r: number, full?: boolean) => void; arrow: (x: number, y: number, u: number, v: number) => void; say: (text: string, x: number, y: number, size?: number) => void };
/** ხელით ნახატივით ხაზები სანტიმეტრებში. „F⃗“-ში ისარს ასოს თავზე ვხატავთ. */
function pen(c: C): Pen {
  const line = (...p: number[]) => { c.beginPath(); for (let i = 0; i < p.length; i += 2) c[i ? 'lineTo' : 'moveTo'](p[i], -p[i + 1]); c.stroke(); };
  return { c, line, curve: (f, n = 60) => line(...Array.from({ length: n + 1 }, (_, i) => f(i / n)).flat()), dot: (x, y, r, full) => { c.beginPath(); c.arc(x, -y, r, 0, 7); if (full) c.fill(); else c.stroke(); },
    arrow: (x, y, u, v) => { const a = Math.atan2(v - y, u - x); line(x, y, u, v); line(u - 1.1 * Math.cos(a - 0.45), v - 1.1 * Math.sin(a - 0.45), u, v, u - 1.1 * Math.cos(a + 0.45), v - 1.1 * Math.sin(a + 0.45)); },
    say: (text, x, y, size = 3.6) => { c.font = `italic ${size}px Georgia, "Times New Roman", serif`; const parts = text.split('\u20d7'), all = parts.join(''); c.fillText(all, x, -y); let s = ''; for (const q of parts.slice(0, -1)) { s += q; const b = x + c.measureText(s).width, a = b - c.measureText(s.slice(-1)).width, h = y + size * 0.8; line(a + 0.1, h, b + 0.2, h); line(b - 0.45, h + 0.4, b + 0.2, h, b - 0.45, h - 0.4); } } };
}
export const TAU = 2 * Math.PI;
export const axes = (p: Pen, w: number, h: number, x: string, y: string) => { p.arrow(0, 0, w, 0); p.arrow(0, 0, 0, h); p.say(x, w - 1.5, -3.4, 2.8); p.say(y, -3.6, h - 2, 2.8); };
/** შპალერის ნახატები. თითოეული დაახლოებით 34 × 20 სმ ადგილს იკავებს. */
const sketches: ((p: Pen) => void)[] = [
  (p) => { axes(p, 30, 17, 't', 'U'); p.curve((u) => [u * 27, 13 * (1 - Math.exp(-4.2 * u))]); p.c.setLineDash([0.9, 0.9]); p.line(0, 13, 28, 13); p.c.setLineDash([]); p.say('U = ℰ(1 − e⁻ᵗ/ᴿᶜ)', 8, 4.5, 2.9); },
  (p) => { p.say('F⃗ = qE⃗ + q v⃗ × B⃗', 0, 9, 4.6); },
  (p) => { for (const a of [22, 46, 70, 94, 116, 134]) { const g = (a * Math.PI) / 180, r = 6 / Math.sin(g); for (const k of [1, -1]) p.curve((u) => [15 + r * Math.sin((2 * u - 1) * g), 9 + k * r * (Math.cos((2 * u - 1) * g) - Math.cos(g))]); } p.dot(9, 9, 1.7); p.dot(21, 9, 1.7); p.line(8.2, 9, 9.8, 9); p.line(9, 8.2, 9, 9.8); p.line(20.2, 9, 21.8, 9); },
  (p) => { p.say('F = k q₁q₂ / r²', 0, 11, 4.4); p.dot(4, 3, 1.5); p.dot(24, 3, 1.5); p.arrow(6, 3, 11, 3); p.arrow(22, 3, 17, 3); p.say('r', 13.3, 4.4, 2.8); },
  (p) => { p.arrow(0, 9, 33, 9); p.curve((u) => [u * 30, 9 + 6.5 * Math.sin(u * 2 * TAU)], 90); p.curve((u) => [u * 30 + 1.8 * Math.sin(u * 2 * TAU), 9 - 2.6 * Math.sin(u * 2 * TAU)], 90); for (let i = 0; i < 16; i++) { const u = i / 16, k = Math.sin(u * 2 * TAU); p.line(u * 30, 9, u * 30, 9 + 6.5 * k); } p.say('E⃗', 5.6, 16.4, 3); p.say('B⃗', 11.6, 12.8, 2.8); p.say('c', 32, 10.4, 2.8); },
  (p) => { p.line(4, 10.5, 4, 16, 9, 16, 9.7, 17.6, 11.1, 14.4, 12.5, 17.6, 13.9, 14.4, 15.3, 17.6, 16, 16, 24, 16, 24, 10); p.line(4, 9, 4, 3, 24, 3, 24, 8.6); p.line(1.4, 10.5, 6.6, 10.5); p.line(2.6, 9, 5.4, 9); p.line(21.2, 10, 26.8, 10); p.line(21.2, 8.6, 26.8, 8.6); p.say('R', 11.5, 19, 2.9); p.say('C', 28, 8.2, 2.9); p.say('ℰ', -1.8, 8.8, 3); },
  (p) => { p.say('Φ = B⃗ · S⃗', 0, 10, 4.4); p.say('ℰ = − ΔΦ / Δt', 1, 3, 4); },
  (p) => { p.arrow(0, 9, 29, 9); p.arrow(14.5, 0, 14.5, 18.5); const g = (k: number, d: number) => (u: number): [number, number] => [14.5 + (u - 0.5) * 24, 9 + 7.4 * Math.tanh(((u - 0.5) * 24 + k) / 3.4) * d]; p.curve(g(3, 1)); p.curve(g(-3, 1)); p.say('H', 27.5, 5.4, 2.8); p.say('B', 15.8, 16.6, 2.8); },
  (p) => { for (let i = 0; i < 9; i++) { p.c.beginPath(); p.c.ellipse(6 + i * 2.3, -9, 1.7, 5, 0, 0, 7); p.c.stroke(); } p.arrow(0, 9, 31, 9); p.line(4.3, 9, 4.3, 1); p.line(26.1, 9, 26.1, 1); p.say('B⃗', 30, 11, 3); p.say('B = μ₀ n I', 8, -1, 3.2); },
  (p) => { axes(p, 27, 17, 'U', 'I'); p.line(0, 0, 23, 14); p.curve((u) => [u * 21, 0.18 * (Math.exp(4.4 * u) - 1)]); p.say('I = U / R', 8, 12.5, 3); },
  (p) => { p.line(0, 15, 24, 15); p.line(0, 3, 24, 3); for (let i = 0; i < 7; i++) p.arrow(2 + i * 3.4, 14.4, 2 + i * 3.4, 3.6); p.say('+  +  +  +  +', 2.4, 16, 2.8); p.say('−  −  −  −  −', 2.4, 0.2, 2.8); p.say('E = U / d', 26, 8, 3.1); },
  (p) => { p.say('∮ B⃗ · dl⃗ = μ₀ I', 0, 10, 4.2); p.dot(8, 2.5, 0.6, true); p.dot(8, 2.5, 2.4); p.dot(8, 2.5, 4.3); },
];
/** თემა შპალერს ხატავს. ახალ ლაბორატორიას აქ მხოლოდ საკუთარი ნახატები დაემატება. */
export type Sketch = (p: Pen) => void;
/** დიდი ნახატი ერთ კედელზე. wall: 0 მაგიდის უკან, 1 კართან, 2 მარჯვნივ, 3 მოპირდაპირე. (x, y) მარცხენა ქვედა კუთხეა. */
export interface Poster { wall: number; x: number; y: number; w: number; h: number; k?: number; draw: Sketch }
export type Theme = Sketch[] & { /** ჩარჩოებში ჩასმული ნახატები. */ frames?: [number, number, number]; posters?: Poster[]; /** კედლის ფერის ელფერი. */ tint?: string };
export const themes: Record<'electromagnetism' | 'projects' | 'waterworks' | 'robotics', Theme> = { electromagnetism: sketches, projects, waterworks, robotics };
type Box = [number, number, number, number];
/** ხელისშემშლელი ნივთის ადგილას (busy) ნახატი არ იხატება, რომ ფორმულა შუაზე არ გადაიჭრას. */
function paper(c: C, t: Tones, list: Theme, half: number, busy: Box[], cols: number[], first: number, wall: number) {
  const own = (list.posters ?? []).filter((q) => q.wall === wall); busy = [...busy, ...own.map((q): Box => [q.x - 3, q.y - 2, q.x + q.w + 3, q.y + q.h + 2])]; c.save(); c.strokeStyle = c.fillStyle = t.line; c.lineCap = c.lineJoin = 'round'; let n = first;
  [5, 30, 55, 80, 105, 130, -20, -45].forEach((row, j) => { n = first + j * 5; cols.forEach((col, i) => {
    const x = col + 2.5 * hash(i + first, j), y = row + 1.5 * hash(j, i + 4); if (x < 3 - half || x + 36 > half || busy.some(([a, b, p, q]) => x < p && x + 34 > a && y < q && y + 19 > b)) return;
    c.save(); c.translate(X(x), Y(y)); c.scale(S, S); c.rotate((hash(i + 3 + first, j) - 0.5) * 0.13); c.lineWidth = 0.26; c.globalAlpha = 0.5; list[n++ % list.length](pen(c)); c.restore();
  }); });
  for (const q of own) { c.save(); c.translate(X(q.x), Y(q.y)); c.scale(S * (q.k ?? 1), S * (q.k ?? 1)); c.lineWidth = 0.32; c.globalAlpha = 0.72; q.draw(pen(c)); c.restore(); }
  c.restore();
}
const row = (from: number, n: number) => Array.from({ length: n }, (_, i) => from + i * 43);
function ledge(c: C, t: Tones, x: number, y: number, w: number) { rect(c, x, y - 2, w, 2, t.shelf, 0.4); rect(c, x, y - 6, w, 4, grad(c, y - 2, y - 6, '#0000001c', '#00000000')); }
/** ლაბორატორიის კარი შიგნიდან. */
function door(c: C, t: Tones, x: number) {
  const w = 88, h = 196, y = BOT, paint = mix('#6f8cad', t.wallLow, 0.35), shade = (a: number, b: number, p: number, q: number) => { rect(c, a, b, p, q, '#0000000f', 0.8); rect(c, a, b + q - 0.5, p, 0.5, '#0000002a'); rect(c, a, b, 0.5, q, '#0000001c'); rect(c, a, b, p, 0.5, '#ffffff38'); rect(c, a + p - 0.5, b, 0.5, q, '#ffffff28'); };
  c.filter = 'blur(5px)'; rect(c, x - 9, y, w + 19, h + 8, '#0000001f'); c.filter = 'none'; rect(c, x - 8, y, w + 16, h + 8, t.frame, 0.6); rect(c, x - 1, y, w + 2, h + 1, '#00000045'); rect(c, x, y, w, h, paint, 0.4);
  shade(x + 13, y + 104, w - 26, 78); rect(c, x + 15, y + 106, w - 30, 74, mix('#eef4f5', t.wallTop, 0.4)); c.save(); c.beginPath(); c.rect(X(x + 15), Y(y + 180), (w - 30) * S, 74 * S); c.clip(); c.fillStyle = '#ffffff30'; c.beginPath(); c.moveTo(X(x + 22), Y(y + 106)); c.lineTo(X(x + 36), Y(y + 106)); c.lineTo(X(x + 66), Y(y + 180)); c.lineTo(X(x + 52), Y(y + 180)); c.fill(); c.restore();
  shade(x + 13, y + 14, 28, 76); shade(x + w - 41, y + 14, 28, 76); rect(c, x + 5, y + 88, 4.4, 17, '#3a4145', 2); rect(c, x + 6, y + 98, 12, 2.4, '#3a4145', 1.2);
}
/** ჩარჩოში ჩასმული ნახატი: ლაბორატორიის თემას მოპირდაპირე კედელზე დიდად აჩვენებს. */
function framed(c: C, t: Tones, list: Theme, k: number, x: number, y: number) {
  const w = 62, h = 44; c.filter = 'blur(4px)'; rect(c, x - 1, y - 3, w + 3, h + 3, '#00000024'); c.filter = 'none'; rect(c, x, y, w, h, t.shelf, 0.5); rect(c, x + 1.6, y + 1.6, w - 3.2, h - 3.2, mix('#fdfcf8', t.wallTop, 0.35)); rect(c, x + 6, y + 6, w - 12, h - 12, mix('#f4f6f3', t.wallLow, 0.45));
  c.save(); c.strokeStyle = c.fillStyle = mix(t.line, '#33434a', 0.35); c.lineCap = c.lineJoin = 'round'; c.lineWidth = 0.26; c.globalAlpha = 0.85; c.translate(X(x + 11.5), Y(y + 11)); c.scale(S * 1.2, S * 1.2); list[k % list.length](pen(c)); c.restore();
}

type Side = { w: number; at: [number, number]; turn: number; scale: number; draw: (c: C, t: Tones, list: Theme) => void };
const SHELF = 1.5;
/** კედლები მათი სიგანით. x კედლის შუიდან ითვლება, y კი მაგიდის ზედაპირიდან. */
const walls = (zw: number): Side[] => [
  { w: W, at: [0, zw], turn: 0, scale: 0.85, draw: (c, t, list) => {
    paper(c, t, list, W / 2, [[-66, 3, 24, 96], [11, -7, 53, 26]], [-103, 58, 101, -146, -60, -16, 144, -189, 187], 0, 0);
    if (t.lamp < 0.9) glow(c, -28, 40, 130, '#ffffff', 0.4 * (1 - t.lamp)); if (t.lamp) { glow(c, 62, 14, 100, '#ffdfae', 0.3 * t.lamp); glow(c, -100, 14, 60, '#ffdfae', 0.22 * t.lamp); }
    view(c, t, -56, 12, 70, 74); plant(c, t, 27, SHELF, 15); ledge(c, t, 15, SHELF, 34);
  } },
  { w: L, at: [-W / 2, zw + L / 2], turn: Math.PI / 2, scale: 0.6, draw: (c, t, list) => {
    paper(c, t, list, L / 2, [[22, BOT, 126, 131]], row(-150, 7), 4, 1); if (t.lamp) glow(c, -60, 30, 110, '#ffdfae', 0.26 * t.lamp); door(c, t, 30);
  } },
  { w: L, at: [W / 2, zw + L / 2], turn: -Math.PI / 2, scale: 0.6, draw: (c, t, list) => {
    paper(c, t, list, L / 2, [[-62, 0, 62, 96], [70, -16, 122, 26]], [-105, 69, 112, -148, -62, -19, 24], 7, 2); if (t.lamp < 0.9) glow(c, 0, 50, 140, '#ffffff', 0.4 * (1 - t.lamp)); if (t.lamp) glow(c, 80, 20, 100, '#ffdfae', 0.28 * t.lamp); view(c, t, -52, 12, 104, 74, 21.3); plant(c, t, 96, -8, 20); ledge(c, t, 76, -8, 40);
  } },
  { w: W, at: [0, zw + L], turn: Math.PI, scale: 0.6, draw: (c, t, list) => {
    paper(c, t, list, W / 2, [[-112, 6, 112, 72], [-150, -24, -108, 26]], [-189, -146, -103, -60, -17, 26, 69, 114, 157], 2, 3); if (t.lamp) glow(c, 0, 45, 150, '#ffdfae', 0.3 * t.lamp); const [f0, f1, f2] = list.frames ?? [2, 4, 7]; framed(c, t, list, f0, -107, 14); framed(c, t, list, f1, -31, 14); framed(c, t, list, f2, 45, 14);
  } },
];

export class Room {
  private box = new THREE.Group(); private ground = canvas(1536, 1024); private legs = std('#94663f', 0.6); private hour = -1; private sun?: THREE.DirectionalLight; private sides: (Side & { c: C; t: THREE.CanvasTexture })[] = []; private todo: (() => void)[] = []; private roof = new THREE.MeshBasicMaterial({ toneMapped: false }); private lamp = new THREE.MeshBasicMaterial({ toneMapped: false });
  /** scale: პროექტების ოთახი მილიმეტრებში იხატება. */
  constructor(private scene: THREE.Scene, half: number, private theme?: Theme, scale = 1) {
    const zw = -half - 13; this.sun = scene.children.find((o) => (o as THREE.DirectionalLight).isDirectionalLight) as THREE.DirectionalLight;
    if (theme) {
      // კედლებს მხოლოდ შიდა მხარე აქვს: კამერა ოთახს გარედანაც რომ უყურებდეს, მაგიდა არ დაიფარება
      for (const q of walls(zw)) { const k = canvas(Math.round(q.w * S * q.scale), Math.round((TOP - BOT) * S * q.scale)), m = new THREE.Mesh(new THREE.PlaneGeometry(q.w, TOP - BOT), new THREE.MeshBasicMaterial({ map: k.t, toneMapped: false })); m.position.set(q.at[0], (TOP + BOT) / 2, q.at[1]); m.rotation.y = q.turn; this.box.add(m); this.sides.push({ ...q, ...k }); }
      const top = new THREE.Mesh(new THREE.PlaneGeometry(W, L).rotateX(Math.PI / 2), this.roof), ring = new THREE.Mesh(new THREE.CircleGeometry(34, 48).rotateX(Math.PI / 2), this.lamp); top.position.set(0, TOP, zw + L / 2); ring.position.set(0, TOP - 1, zw + L / 2); this.box.add(top, ring);
      for (const x of [-1, 1]) for (const z of [-1, 1]) this.box.add(mesh(box(5, 70, 5), this.legs, x * 55, -38, z * (half - 5)));
    }
    const f = new THREE.Mesh(new THREE.PlaneGeometry(theme ? W : 900, theme ? L : 700).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: this.ground.t, toneMapped: false })); f.position.set(0, theme ? BOT : -30, theme ? zw + L / 2 : 0); this.box.add(f); this.box.scale.setScalar(scale); scene.add(this.box);
  }
  /** თითო კადრში თითო კედელი იხატება, რომ ცდა არ შეყოვნდეს. */
  step() { this.todo.shift()?.(); }
  /** ფერებს მხოლოდ მაშინ ვხატავთ თავიდან, როცა დრო საგრძნობლად შეიცვალა. */
  set(hour: number) {
    if (Math.abs(hour - this.hour) < 0.15) return; const fresh = this.hour < 0; this.hour = hour; const { theme } = this, t = theme ? tinted(tones(hour), theme.tint) : tones(12), g = this.ground.c;
    if (!theme) { this.scene.background = new THREE.Color('#e9e4d8'); const q = g.createRadialGradient(768, 512, 40, 768, 512, 760); q.addColorStop(0, '#d4ccbb'); q.addColorStop(0.24, '#ddd6c7'); q.addColorStop(0.5, '#e9e4d8'); q.addColorStop(1, '#e9e4d8'); g.fillStyle = q; g.fillRect(0, 0, 1536, 1024); this.ground.t.needsUpdate = true; return; }
    const rest = () => {
      this.scene.background = new THREE.Color(t.wallLow); this.legs.color.set(t.shelf); this.roof.color.set(mix(t.wallTop, '#ffffff', 0.35 * (1 - t.lamp))); this.lamp.color.set(mix(mix(t.wallTop, '#ffffff', 0.7), '#ffe9c4', t.lamp)); if (this.sun) { this.sun.color.set(t.sun); this.sun.intensity = t.light; }
      // იატაკი ერთფეროვანია, მხოლოდ მაგიდის რბილი ჩრდილი ჩანს
      g.fillStyle = t.floor; g.fillRect(0, 0, 1536, 1024); const q = g.createRadialGradient(768, 153, 60, 768, 153, 600); q.addColorStop(0, '#1c202a50'); q.addColorStop(0.55, '#1c202a28'); q.addColorStop(1, '#1c202a00'); g.fillStyle = q; g.fillRect(0, 0, 1536, 1024); this.ground.t.needsUpdate = true;
    };
    const paint = this.sides.map((k) => () => {
      const { c, w } = k; c.setTransform(k.scale, 0, 0, k.scale, (-(W - w) / 2) * S * k.scale, 0); c.filter = 'none'; rect(c, -w / 2, BOT, w, TOP - BOT, grad(c, TOP, BOT, t.wallTop, t.wallLow)); k.draw(c, t, theme);
      // კუთხეები და ჭერთან ახლო ზოლი ოდნავ ჩაბნელებულია, რომ ოთახის მოცულობა იგრძნობოდეს
      rect(c, -w / 2, BOT, 46, TOP - BOT, across(c, -w / 2, 46 - w / 2, '#1c202a20', '#1c202a00')); rect(c, w / 2 - 46, BOT, 46, TOP - BOT, across(c, w / 2 - 46, w / 2, '#1c202a00', '#1c202a20')); rect(c, -w / 2, TOP - 26, w, 26, grad(c, TOP, TOP - 26, '#1c202a18', '#1c202a00'));
      if (w === W || k.turn < 0) rect(c, -w / 2, BOT, w, 9, t.frame); else { rect(c, -w / 2, BOT, 22 + w / 2, 9, t.frame); rect(c, 126, BOT, w / 2 - 126, 9, t.frame); } k.t.needsUpdate = true;
    });
    this.todo = [paint[0], rest, ...paint.slice(1)]; if (fresh) { this.step(); this.step(); }
  }
}
function canvas(w: number, h: number) { const k = document.createElement('canvas'); k.width = w; k.height = h; const t = new THREE.CanvasTexture(k); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return { c: k.getContext('2d')!, t }; }
