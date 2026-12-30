import { setupOf } from './kit';
import { MU0, par } from './magnet';
import type { LabItem } from './types';

export const E_CHARGE = 1.602e-19, E_MASS = 9.109e-31, GRAVITY = 9.81;

/* ---------- ელექტრონების კონა ---------- */
/** ორი კოჭის ველი მილის შუაში, T ერთ ამპერზე: N = 130 ხვია, რადიუსი 15 cm. */
export const COIL_B = ((4 / 5) ** 1.5 * MU0 * 130) / 0.15;
/** მილის რადიუსი, სმ. */
export const BULB = 8.5;
export function beam(q: LabItem) { const u = par(q, 'volt', 250), i = par(q, 'current', 1.5) * setupOf(q).sign, b = COIL_B * i, v = Math.sqrt((2 * E_CHARGE * u) / E_MASS), r = Math.abs(b) < 1e-7 ? Infinity : ((E_MASS * v) / (E_CHARGE * Math.abs(b))) * 100; return { u, b, v, r }; }
/** კონის გზა მილის სიბრტყეში, სმ: ქვემოდან მარჯვნივ გამოდის და მაგნიტური ველი ზემოთ ღუნავს. */
export function beamPath(q: LabItem): { points: [number, number][]; closed: boolean } {
  if (!setupOf(q).sign) return { points: [], closed: false }; const { r, b } = beam(q), up = b >= 0 ? 1 : -1, y0 = -4.2, points: [number, number][] = [], step = 0.25;
  for (let i = 0; i < 400; i++) { const s = i * step, a = Number.isFinite(r) ? s / r : 0, x = Number.isFinite(r) ? r * Math.sin(a) : s, y = y0 + (Number.isFinite(r) ? up * r * (1 - Math.cos(a)) : 0); if (Math.hypot(x, y) > BULB - 0.3) return { points, closed: false }; points.push([x, y]); if (a > 2 * Math.PI) return { points, closed: true }; }
  return { points, closed: false };
}

/* ---------- მაგნიტი მილში ---------- */
export const materials = [{ name: 'სპილენძი', sigma: 5.96e7, color: '#c77b43' }, { name: 'ალუმინი', sigma: 3.6e7, color: '#c5ccd1' }, { name: 'თითბერი', sigma: 1.6e7, color: '#d1b04a' }, { name: 'პლასტმასა', sigma: 0, color: '#dfe7ee' }];
export const PIPE_H = 0.4, DROP = { m: 0.0085, p: 1.02, a: 0.0085 };
/** გრიგალური დენის წინააღმდეგობის კოეფიციენტი, N·s/m. თხელკედლიანი მილის ფორმულა; ჭრილი წრიულ დენს წყვეტს. */
export const drag = (q: LabItem) => ((45 * (MU0 * DROP.p) ** 2 * materials[par(q, 'stuff', 3)].sigma * par(q, 'wall', 1.5) * 1e-3) / (1024 * DROP.a ** 4)) * (par(q, 'slit', 0) ? 0.12 : 1);
/** რა მანძილი გაიარა მაგნიტმა t წამში, მ. */
export function fallen(q: LabItem, t: number): number { const c = drag(q) / DROP.m; if (c * t < 1e-3) return (GRAVITY * t * t) / 2; const v = GRAVITY / c; return v * t - (v / c) * (1 - Math.exp(-c * t)); }
export function fallTime(q: LabItem): number { let a = 0, b = 60; for (let i = 0; i < 50; i++) { const m = (a + b) / 2; if (fallen(q, m) < PIPE_H) a = m; else b = m; } return (a + b) / 2; }

/* ---------- მილიკენის ცდა ---------- */
/** ფირფიტებს შორის მანძილი, მ; ზეთისა და ჰაერის სიმკვრივეების სხვაობა, kg/m³; ჰაერის სიბლანტე, Pa·s. */
export const OIL = { d: 5e-3, rho: 874, eta: 1.82e-5 };
export interface Droplet { id: number; /** რადიუსი, მ. */ r: number; /** ელემენტარული მუხტების რაოდენობა. */ n: number; /** ადგილი მხედველობის არეში, მმ; y ზემოთაა. */ x: number; y: number }
export const VIEW = { w: 2.4, h: 1.8 };
const weight = (r: number) => (4 / 3) * Math.PI * r ** 3 * OIL.rho * GRAVITY, stokes = (r: number) => 6 * Math.PI * OIL.eta * r;
/** სიჩქარე ზემოთ, m/s. ძაბვა დადებითია, როცა ზედა ფირფიტა დადებითადაა დამუხტული, წვეთი კი უარყოფითია. */
export const dropSpeed = (o: Droplet, u: number) => ((o.n * E_CHARGE * u) / OIL.d - weight(o.r)) / stokes(o.r);
/** რადიუსი ძაბვის გარეშე ვარდნის სიჩქარით, მუხტი კი შემაჩერებელი ძაბვით. */
export function dropCharge(v: number, u: number) { const r = Math.sqrt((9 * OIL.eta * v) / (2 * OIL.rho * GRAVITY)); return { r, q: (weight(r) * OIL.d) / u }; }
let serial = 0;
export function newDroplet(rnd: () => number = Math.random, y?: number): Droplet {
  for (;;) { const r = (0.42 + 0.42 * rnd()) * 1e-6, n = 1 + Math.floor(rnd() * 5), stop = (weight(r) * OIL.d) / (n * E_CHARGE); if (stop > 70 && stop < 480) return { id: ++serial, r, n, x: (rnd() - 0.5) * VIEW.w * 0.86, y: y ?? (rnd() - 0.3) * VIEW.h * 0.8 }; }
}
/** წვეთების მოძრაობა: მცირე ბროუნის რხევაც ჩანს. კადრიდან გასული წვეთის ადგილას ახალი ჩნდება, არჩეული კი უკან ბრუნდება. */
export function floatDrops(list: Droplet[], u: number, dt: number, chosen?: number): void {
  list.forEach((o, i) => { o.y += dropSpeed(o, u) * 1000 * dt; const j = Math.sqrt((2 * 1.38e-23 * 295) / stokes(o.r)) * 1000 * Math.sqrt(dt); o.x += (Math.random() - 0.5) * 2 * j; o.y += (Math.random() - 0.5) * 2 * j; const top = VIEW.h / 2 + 0.05; if (Math.abs(o.y) < top) return; if (o.id === chosen) o.y = o.y > 0 ? -top + 0.06 : top - 0.06; else list[i] = newDroplet(Math.random, o.y > 0 ? -top + 0.1 : top - 0.1); });
}
/** რამდენად ემთხვევა მუხტები არჩეული საფეხურის მთელ ჯერადებს: საშუალო გადახრა საფეხურის წილად. შემთხვევითი საფეხურისთვის ≈ 0.25. */
export const misfit = (charges: number[], step: number) => charges.reduce((a, q) => a + Math.abs(q / step - Math.max(1, Math.round(q / step))), 0) / Math.max(1, charges.length);
