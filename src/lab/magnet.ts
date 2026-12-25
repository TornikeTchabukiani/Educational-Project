import { local, rad, shapes, place, gap } from './physics';
import { MAG, type LabItem } from './types';

export const MU0 = 4e-7 * Math.PI;
/** ფერიტის ზოლოვანი მაგნიტის პოლუსის სიძლიერე, A·m, და დამაგნიტება, A/m. */
export const POLE_G = 120, MAGNET_M = 3e5;
/** დედამიწის ველის ჰორიზონტალური ნაწილი, T. ჩრდილოეთი მაგიდის შორეულ კიდესთანაა. */
export const EARTH = 2.5e-5;
const CM = 0.01;
export const par = (q: LabItem, key: string, def: number) => q.p?.[key] ?? def;
export const isMagnetic = (q: LabItem) => ['magnet', 'iron', 'wire', 'coil', 'compass', 'hall'].includes(q.def);

/** მაგნიტური პოლუსი (g), დენიანი სადენი (i) ან რკინაში აღძრული დიპოლი (mx, mz). ადგილი მეტრებშია. */
export interface MSource { owner: string; x: number; z: number; g?: number; i?: number; mx?: number; mz?: number }
/** სხეული, რომლის შიგნითაც დამაგნიტება ველს ემატება: ასე ველის წირი ჩაკეტილი რჩება. */
interface Body { q: LabItem; half: number; wide: number; m: number }
export interface Magnetics { list: MSource[]; bodies: Body[] }
export const coilOn = (q: LabItem) => q.def === 'coil' && !!q.p?.mode;

export function magnetics(items: LabItem[]): Magnetics {
  const list: MSource[] = [], bodies: Body[] = [], poles = (q: LabItem, half: number, wide: number, g: number, n: number) => { for (const s of [1, -1]) for (let i = 0; i < n; i++) { const [x, z] = local(q, s * half, wide * (((i + 0.5) / n) * 2 - 1)); list.push({ owner: q.uuid, x: x * CM, z: z * CM, g: (s * g) / n }); } };
  for (const q of items) {
    if (q.def === 'magnet') { poles(q, MAG.half - 0.4, 0.8, POLE_G, 3); bodies.push({ q, half: MAG.half - 0.4, wide: 1, m: MAGNET_M }); }
    else if (q.def === 'wire') list.push({ owner: q.uuid, x: q.x * CM, z: q.z * CM, i: par(q, 'current', 10) });
    else if (coilOn(q)) { const m = (par(q, 'turns', 300) * par(q, 'current', 1)) / (2 * MAG.coilL * CM); poles(q, MAG.coilL, MAG.coilR * 0.85, m * Math.PI * (MAG.coilR * CM) ** 2, 5); bodies.push({ q, half: MAG.coilL, wide: MAG.coilR, m }); }
  }
  const field = { list, bodies }, iron = items.filter((q) => q.def === 'iron').map((q): MSource => ({ owner: q.uuid, x: q.x * CM, z: q.z * CM, mx: 0, mz: 0 })); list.push(...iron);
  // რკინის ბურთულის დიპოლი გარე ველს მიჰყვება; ორი ბურთულა ერთმანეთსაც ამაგნიტებს
  for (let k = 0; k < (iron.length > 1 ? 4 : 1); k++) for (const s of iron) { const [bx, bz] = bAt(field, s.x, s.z, s.owner), c = (4 * Math.PI * (MAG.iron * CM) ** 3) / MU0, b = Math.hypot(bx, bz), sat = Math.min(1, 0.6 / (b || 1)); s.mx = c * bx * sat; s.mz = c * bz * sat; }
  return field;
}
/** მაგნიტური ინდუქცია მაგიდის სიბრტყეში, T. დედამიწის ველი ცალკე ემატება. */
export function bAt({ list, bodies }: Magnetics, x: number, z: number, skip?: string): [number, number] {
  let bx = 0, bz = 0;
  for (const s of list) {
    if (s.owner === skip) continue; const dx = x - s.x, dz = z - s.z, d2 = Math.max(dx * dx + dz * dz, s.i !== undefined ? 9e-6 : 3.6e-5), d = Math.sqrt(d2);
    if (s.g !== undefined) { const k = (1e-7 * s.g) / (d2 * d); bx += k * dx; bz += k * dz; }
    // დენი ზემოთაა მიმართული: ველის წირები მის გარშემო წრეებია
    else if (s.i !== undefined) { const k = (2e-7 * s.i) / d2; bx += k * dz; bz -= k * dx; }
    else { const e2 = Math.max(d2, (MAG.iron * CM) ** 2), e = Math.sqrt(e2), dot = (s.mx! * dx + s.mz! * dz) / e2, k = 1e-7 / (e2 * e); bx += k * (3 * dot * dx - s.mx!); bz += k * (3 * dot * dz - s.mz!); }
  }
  for (const { q, half, wide, m } of bodies) if (q.uuid !== skip) { const [u, v] = local({ ...q, x: 0, z: 0, rot: -q.rot }, x / CM - q.x, z / CM - q.z); if (Math.abs(u) < half && Math.abs(v) < wide) { const a = rad(q.rot); bx += MU0 * m * Math.cos(a); bz += MU0 * m * Math.sin(a); } }
  return [bx, bz];
}
export const withEarth = (f: Magnetics, x: number, z: number, skip?: string): [number, number] => { const [a, b] = bAt(f, x, z, skip); return [a, b - EARTH]; };

/** მაგნიტური ძალა (N) და მაგნიტზე მოქმედი მომენტი (N·m) სხვა საგნების მხრიდან. */
export function mForce(f: Magnetics, q: LabItem): { x: number; z: number; turn: number } {
  let x = 0, z = 0, turn = 0;
  for (const s of f.list) if (s.owner === q.uuid) {
    if (s.g !== undefined) { const [bx, bz] = bAt(f, s.x, s.z, q.uuid), fx = s.g * bx, fz = s.g * bz; x += fx; z += fz; turn += (s.x - q.x * CM) * fz - (s.z - q.z * CM) * fx; }
    else if (s.i !== undefined) { const [bx, bz] = bAt(f, s.x, s.z, q.uuid), l = MAG.wire * CM; x += s.i * l * bz; z -= s.i * l * bx; }
    else { const h = 1e-3, l = Math.hypot(s.mx!, s.mz!) || 1, ux = (s.mx! / l) * h, uz = (s.mz! / l) * h, p = bAt(f, s.x + ux, s.z + uz, q.uuid), m = bAt(f, s.x - ux, s.z - uz, q.uuid); x += (l * (p[0] - m[0])) / (2 * h); z += (l * (p[1] - m[1])) / (2 * h); }
  }
  return { x, z, turn };
}
/** ხახუნის ძალა, რომელიც მაგნიტს ან რკინას ადგილზე აკავებს, N. */
export const GRIP = { magnet: 0.35, iron: 0.05 };
/** თავისუფალი მაგნიტი და რკინა მაგიდაზე სრიალებს, როცა მაგნიტური ძალა ხახუნს აჭარბებს. held: საგანი, რომელიც ხელში გვიჭირავს. */
export function slide(items: LabItem[], dt: number, held?: string): LabItem[] {
  if (!items.some((q) => q.def === 'magnet' || coilOn(q)) || items.filter((q) => q.def === 'magnet' || q.def === 'iron' || coilOn(q)).length < 2) return items; let list = items; const n = Math.max(1, Math.ceil(Math.min(dt, 0.05) / 0.01)), step = Math.min(dt, 0.05) / n;
  for (let k = 0; k < n; k++) { const before = list;
  for (const id of items.filter((q) => (q.def === 'magnet' || q.def === 'iron') && q.uuid !== held && !q.p?.fixed).map((q) => q.uuid)) {
    const q = list.find((o) => o.uuid === id)!, others = list.filter((o) => o !== q), f = mForce(magnetics(list), q), grip = GRIP[q.def as 'magnet' | 'iron'], hold = grip * 0.01, size = Math.hypot(f.x, f.z), go = size > grip ? Math.min(0.5, Math.min(60, ((size - grip) / grip) * 14) * step) / size : 0, spin = q.def === 'magnet' && Math.abs(f.turn) > hold ? Math.sign(f.turn) * Math.min(260, ((Math.abs(f.turn) - hold) / hold) * 60) * step : 0;
    if (!go && !spin) continue;
    // ნაბიჯი მიიღება მხოლოდ მაშინ, როცა ველის მუშაობა ხახუნის დაძლევას ყოფნის: ასე შეერთებული მაგნიტები თავისით ვეღარ იმოძრავებს
    for (const [a, b] of [[1, 1], [0.4, 0.4], [0.1, 0.1], [0, 0.2], [0, 0.03]]) {
      if (!(a * go) && !(b * spin)) continue; const spot = place({ ...q, x: q.x + f.x * go * a, z: q.z + f.z * go * a, rot: q.rot + spin * b }, others), dx = spot.x - q.x, dz = spot.z - q.z, far = Math.hypot(dx, dz), da = rad(spot.rot - q.rot);
      if (far > go * size * a + 0.3 || (far < 0.004 && Math.abs(da) < 1e-3) || others.some((o) => gap(spot, o, false) < -0.3)) continue; const next = list.map((o) => (o === q ? spot : o)), e = mForce(magnetics(next), spot);
      if ((((f.x + e.x) * dx + (f.z + e.z) * dz) * CM + (f.turn + e.turn) * da) / 2 <= (grip * far * CM) / 2 + (hold * Math.abs(da)) / 2) continue; list = next; break;
    }
  }
  if (list === before) break; }
  return list;
}

/* ---------- ინდუქცია ---------- */
const smooth = (x: number) => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
/**
 * მაგნიტური ნაკადი კოჭის ერთ ხვიაში, საშუალოდ, Wb. პოლუსის ნაკადი წრეში იმ სივრცული კუთხით ითვლება, რომლითაც პოლუსიდან ხვია ჩანს.
 * როცა ხვია მაგნიტის შუაშია, ემატება მაგნიტის შიგნით გამავალი ნაკადი, ამიტომ შედეგი უწყვეტია.
 */
export function flux(f: Magnetics, coil: LabItem): number {
  const a = MAG.coilR * CM, turns = [-3.2, -1.6, 0, 1.6, 3.2]; let sum = 0;
  const inside = (rho: number) => 1 - smooth((rho / a - 0.75) / 0.5), see = (g: number, s: number, rho: number) => { const w = inside(rho), near = 1 - Math.abs(s) / Math.hypot(s, a), far = (a * a * Math.abs(s)) / (2 * Math.pow(s * s + rho * rho, 1.5) + 1e-12); return ((MU0 * g) / 2) * Math.sign(s) * (w * near + (1 - w) * Math.min(1, far)); };
  for (const { q, half, m } of f.bodies) if (q.uuid !== coil.uuid) {
    const g = q.def === 'magnet' ? POLE_G : m * Math.PI * a * a, [n, p] = [half, -half].map((k) => { const [x, z] = local(q, k, 0); return local({ ...coil, x: 0, z: 0, rot: -coil.rot }, x - coil.x, z - coil.z).map((v) => v * CM); });
    for (const k of turns) { const at = k * CM, sn = at - n[0], sp = at - p[0]; sum += see(g, sn, Math.abs(n[1])) + see(-g, sp, Math.abs(p[1])); if (sn * sp < 0) { const w = Math.abs(sp) / (Math.abs(sn) + Math.abs(sp)); sum += MU0 * g * Math.sign(n[0] - p[0]) * inside(Math.abs(p[1] + (n[1] - p[1]) * w)); } }
  }
  const c = Math.cos(rad(coil.rot)), s = Math.sin(rad(coil.rot));
  for (const p of f.list) if (p.i !== undefined) for (const k of turns) for (const u of [-0.8, -0.4, 0, 0.4, 0.8]) { const [x, z] = local(coil, k, u * MAG.coilR), dx = x * CM - p.x, dz = z * CM - p.z, d2 = Math.max(9e-6, dx * dx + dz * dz); sum += (((2e-7 * p.i) / d2) * (dz * c - dx * s) * Math.PI * a * a) / 5; }
  return sum / turns.length;
}

/* ---------- ველის წირები ---------- */
export function bLines(f: Magnetics, items: LabItem[], density: number, limit: [number, number]): [number, number][][] {
  const out: [number, number][][] = [], go = (x: number, z: number, own: string, closed: boolean) => {
    const line: [number, number][] = [[x, z]]; for (let i = 0; i < 1400; i++) {
      const [a, b] = bAt(f, x * CM, z * CM), n = Math.hypot(a, b); if (n < 1e-9) break; const h = 0.35, mx = x + (a / n) * h / 2, mz = z + (b / n) * h / 2, [c, d] = bAt(f, mx * CM, mz * CM), m = Math.hypot(c, d); if (m < 1e-9) break; x += (c / m) * h; z += (d / m) * h; line.push([x, z]);
      if (Math.abs(x) > limit[0] * 1.5 || Math.abs(z) > limit[1] * 1.7) break; if (closed && i > 8 && Math.hypot(x - line[0][0], z - line[0][1]) < 0.4) break;
      if (!closed && i > 12 && f.bodies.some(({ q, half, wide }) => { const [u, v] = local({ ...q, x: 0, z: 0, rot: -q.rot }, x - q.x, z - q.z); return u < -half + 0.6 && u > -half - 0.4 && Math.abs(v) < wide + 0.5; })) break;
    } if (line.length > 6) out.push(line); void own;
  };
  for (const { q, half, wide, m } of f.bodies) { const n = density, side = m < 0 ? -1 : 1; for (let i = 0; i < n; i++) { const a = (((i + 0.5) / n) * 2 - 1) * 1.9, [x, z] = local(q, side * (half + 0.5 * Math.cos(a)), (wide + 0.25) * Math.sin(a / 1.9 * 1.57) * 1.05); go(x, z, q.uuid, false); } }
  const rings = [1.2, 2.2, 3.6, 5.5, 8, 11.5, 16].slice(0, Math.max(3, Math.round(density / 3)));
  for (const q of items) if (q.def === 'wire' && Math.abs(par(q, 'current', 10)) > 0.01) for (const r of rings) { const wires = items.filter((o) => o.def === 'wire'); if (wires.some((o) => o !== q && Math.hypot(o.x - q.x, o.z - q.z) < r * 1.05) && r > 3.6) continue; go(q.x, q.z + r, q.uuid, true); }
  return out;
}
/** უახლოესი მაგნიტური წყარო სენსორისთვის: სადენი, მაგნიტის ცენტრი ან კოჭა. */
export function nearestSource(q: LabItem, items: LabItem[]): { r: number; item: LabItem } | undefined { let best: { r: number; item: LabItem } | undefined; for (const o of items) if (o.def === 'wire' || o.def === 'magnet' || coilOn(o)) { const r = Math.hypot(o.x - q.x, o.z - q.z); if (!best || r < best.r) best = { r, item: o }; } return best; }
export { shapes };
