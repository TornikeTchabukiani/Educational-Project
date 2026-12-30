import { closest, fieldAt, forceOn, isInsulator, isMetal, K, local, restAngle, settle, shapes, solve, stepArm, type Angles, type Arm, type Shape } from './physics';
import { fallTime, floatDrops, newDroplet, type Droplet } from './devices';
import { flux, magnetics, par, slide, withEarth, type Magnetics } from './magnet';
import { kits, seated, setupOf, tidy, working } from './kit';
import { isRig, paramOf, rigs, type RigState } from './rigs';
import { SIZE as S, TABLE, type LabItem } from './types';

export interface Swing { x: number; z: number; vx: number; vz: number; touch: string[] }
/** თავისუფალი ნაწილაკის ფრენა; ადგილი სანტიმეტრებშია. */
export interface Flight { x: number; z: number; vx: number; vz: number; trail: [number, number][]; over: boolean; hit?: string }
/** ქაღალდის ნაგლეჯი: თეფშზე დევს, საგნისკენ მიფრინავს, მასზეა მიკრული ან ვარდება. */
export interface Bit { mode: 'rest' | 'up' | 'stuck' | 'down'; t: number; x: number; y: number; z: number; from: [number, number, number]; to: [number, number, number]; on?: string; lx: number; lz: number; wait: number }
/** კოჭა გალვანომეტრით: ნაკადი ერთ ხვიაში, ძაბვა ვოლტებში და მისი ბოლო პიკი. run: მაგნიტის ავტომატური გატარება. */
export interface Induction { flux?: number; emf: number; peak: number; run?: { id: string; at: number; from: number; speed: number; done: boolean } }
export interface Motion { arms: Record<string, Arm>; swings: Record<string, Swing>; flights: Record<string, Flight>; bits: Record<string, Bit[]>; /** კომპასის ისრები, გრადუსი. */ needles: Record<string, { angle: number; speed: number }>; coils: Record<string, Induction>; /** რამდენი წამია, რაც მაგნიტი მილში ვარდება. */ falls: Record<string, { t: number; done: boolean }>; oil: Record<string, { drops: Droplet[]; chosen?: number }>; /** დამოუკიდებელი ხელსაწყოების მდგომარეობა. */ rigs: Record<string, RigState> }
export const still = (): Motion => ({ arms: {}, swings: {}, flights: {}, bits: {}, needles: {}, coils: {}, falls: {}, oil: {}, rigs: {} });
export const pose = (m: Motion): Angles => ({ ...Object.fromEntries(Object.entries(m.arms).map(([k, a]) => [k, a.angle])), ...Object.fromEntries(Object.entries(m.swings).map(([k, s]): [string, [number, number]] => [k, [s.x, s.z]])) });

/** დაკიდებული ბურთულის მასა, კგ. */
export const BALL_MASS = 1e-4;
const G = 981, STEP = 0.008;
const dot = (x: number, z: number, r: number): Shape => ({ a: [x, z], b: [x, z], r, high: true });

/** დაკიდებული ბურთულის ერთი ნაბიჯი: ელექტრული ძალა, სიმძიმე, ძაფის დაჭიმულობა, ჰაერის წინააღმდეგობა და შეჯახება. */
function swing(q: LabItem, items: LabItem[], m: Motion, h: number): { items: LabItem[]; moving: boolean } {
  const s = (m.swings[q.uuid] ??= { x: 0, z: 0, vx: 0, vz: 0, touch: [] }); if (!Number.isFinite(s.x + s.z + s.vx + s.vz)) Object.assign(s, { x: 0, z: 0, vx: 0, vz: 0, touch: [] }); const was = pose(m), { sources } = solve(items, was), [fx, fz] = forceOn(sources, q.uuid), back = G / Math.sqrt(Math.max(20, S.thread ** 2 - s.x * s.x - s.z * s.z)), drag = Math.exp(-1.1 * h);
  s.vx = (s.vx + ((fx / BALL_MASS) * 100 - back * s.x) * h) * drag; s.vz = (s.vz + ((fz / BALL_MASS) * 100 - back * s.z) * h) * drag; const fast = Math.hypot(s.vx, s.vz); if (fast > 250) { s.vx *= 250 / fast; s.vz *= 250 / fast; }
  const touch: string[] = [];
  // სწრაფი ბურთულა თხელ ფირფიტას რომ არ გადაახტეს, გზას ნახევარსანტიმეტრიან მონაკვეთებად ვყოფთ
  const parts = Math.max(1, Math.ceil((Math.hypot(s.vx, s.vz) * h) / 0.5)), at = pose(m), walls = items.flatMap((o) => shapes(o, at).map((w) => ({ o, w })));
  for (let i = 0; i < parts; i++) { s.x += (s.vx * h) / parts; s.z += (s.vz * h) / parts; const far = Math.hypot(s.x, s.z); if (far > 18) { s.x *= 18 / far; s.z *= 18 / far; s.vx = s.vz = 0; }
  for (const { o, w } of walls) {
    if (!w.high || (o === q && w.soft)) continue; const [nx, nz, d] = closest(dot(q.x + s.x, q.z + s.z, S.hung), w), over = S.hung + w.r - d; if (over < -0.05) continue; if (o !== q && !touch.includes(o.uuid)) touch.push(o.uuid); if (over <= 0) continue;
    s.x += nx * over; s.z += nz * over; const vn = s.vx * nx + s.vz * nz; if (vn < 0) { s.vx -= 1.45 * vn * nx; s.vz -= 1.45 * vn * nz; }
  } }
  let list = items; const fresh = touch.filter((id) => !s.touch.includes(id) && items.some((o) => o.uuid === id && (isMetal(o) || isInsulator(o)))); s.touch = touch; if (fresh.length) list = settle(items, items, pose(m), was);
  return { items: list, moving: Math.hypot(s.vx, s.vz) > 0.05 || Math.hypot((fx / BALL_MASS) * 100 - back * s.x, (fz / BALL_MASS) * 100 - back * s.z) > 1.5 && !touch.length };
}

/** ნაწილაკები: მუხტის ფარდობა მასასთან, C/kg. */
export const RATIO = { electron: 1.7588e11, proton: 9.5788e7 };
/** ეკრანზე აჩქარება ველის პროპორციულია; დრო იმდენჯერ არის შენელებული, რომ ფრენა თვალით ჩანდეს. ტრაექტორიის ფორმა ამისგან არ იცვლება. */
const SHOW = 1e-5;
export const isElectron = (q: LabItem) => q.q < 0;
export const slowdown = (q: LabItem) => Math.sqrt((isElectron(q) ? RATIO.electron : RATIO.proton) / SHOW);
export const topSpeed = (q: LabItem) => (isElectron(q) ? 30 : 0.7);
export function launch(q: LabItem): Flight { const v = (((q.speed ?? 0) * 1e6) / slowdown(q)) * 100, [x, z] = local({ ...q, x: 0, z: 0 }, 1, 0); return { x: q.x, z: q.z, vx: v * x, vz: v * z, trail: [[q.x, q.z]], over: false }; }
/** ნაწილაკის ნამდვილი სიჩქარე, m/s. */
export const speedOf = (q: LabItem, f: Flight) => (Math.hypot(f.vx, f.vz) / 100) * slowdown(q);
export function fly(q: LabItem, f: Flight, items: LabItem[], angles: Angles, dt: number): void {
  const { sources } = solve(items, angles), n = Math.max(1, Math.ceil(dt / 0.002)), h = dt / n, k = SHOW * 100 * (isElectron(q) ? -1 : 1);
  const walls = items.filter((o) => o !== q && o.def !== 'particle').flatMap((o) => shapes(o, angles).filter((w) => w.high).map((w) => ({ w, id: o.uuid })));
  for (let i = 0; i < n && !f.over; i++) {
    const [ex, ez] = fieldAt(sources, f.x / 100, f.z / 100); f.vx += (ex * k * h) / 2; f.vz += (ez * k * h) / 2; f.x += f.vx * h; f.z += f.vz * h; const [gx, gz] = fieldAt(sources, f.x / 100, f.z / 100); f.vx += (gx * k * h) / 2; f.vz += (gz * k * h) / 2;
    const l = f.trail[f.trail.length - 1]; if (Math.hypot(f.x - l[0], f.z - l[1]) > 0.35 && f.trail.length < 3000) f.trail.push([f.x, f.z]);
    const hit = f.trail.length > 3 ? walls.find(({ w }) => closest(dot(f.x, f.z, 0.2), w)[2] < w.r + 0.2) : undefined; if (hit || Math.abs(f.x) > TABLE.w || Math.abs(f.z) > TABLE.d) { f.over = true; f.hit = hit?.id; f.trail.push([f.x, f.z]); }
  }
}

const rnd = (n: number) => { const x = Math.sin(n * 91.7 + 13.1) * 43758.5; return x - Math.floor(x); };
/** ქაღალდის თეფშის სიმაღლე. */
export const TRAY = TABLE.y - 5;
/** ველი დაბლა მდებარე ნაგლეჯთან, kV/m, და უახლოესი წერტილი დამუხტულ საგანზე. */
function pull(o: LabItem, x: number, y: number, z: number, angles: Angles): { e: number; at: [number, number, number] } {
  const w = shapes(o, angles).filter((k) => k.high && (o.def !== 'pendulum' || k.soft))[0], dx = w.b[0] - w.a[0], dz = w.b[1] - w.a[1], l = dx * dx + dz * dz, long = l > 1; let k = l ? Math.max(0, Math.min(1, ((x - w.a[0]) * dx + (z - w.a[1]) * dz) / l)) : 0; if (o.def === 'ebonite' || o.def === 'glass') k = Math.max(0.22, k);
  const ax = w.a[0] + dx * k, az = w.a[1] + dz * k, tall = o.def === 'plate' || o.def === 'metal' ? S.plateH / 2 : 0, ay = Math.max(TABLE.y - tall, Math.min(TABLE.y + tall, y)), d = Math.max(1, Math.hypot(x - ax, y - ay, z - az)) / 100, q = Math.abs(o.q) * 1e-9;
  return { e: (long ? (2 * K * q) / (0.16 * d) / (tall ? 2 : 1) : (K * q) / (d * d)) / 1000, at: [ax, Math.max(1, TABLE.y - tall - (long && tall ? 0 : w.r) - 0.35), az] };
}
export function newBits(q: LabItem): Bit[] { return Array.from({ length: 16 }, (_, i) => { const a = rnd(i) * 6.28, r = Math.sqrt(rnd(i + 40)) * 4.4, p: [number, number, number] = [q.x + r * Math.cos(a), TRAY + 0.1, q.z + r * Math.sin(a)]; return { mode: 'rest', t: 0, x: p[0], y: p[1], z: p[2], from: p, to: p, lx: 0, lz: 0, wait: 0 }; }); }
function paper(q: LabItem, items: LabItem[], bits: Bit[], angles: Angles, dt: number): boolean {
  let busy = false; const charged = items.filter((o) => Math.abs(o.q) > 1 && (isMetal(o) || o.def === 'plate' || o.def === 'ebonite' || o.def === 'glass'));
  const go = (b: Bit, mode: Bit['mode'], to: [number, number, number]) => { b.mode = mode; b.t = 0; b.from = [b.x, b.y, b.z]; b.to = to; };
  const drop = (b: Bit, i: number) => { const a = rnd(i + b.t * 7 + b.x) * 6.28, r = 1 + 3 * rnd(i * 3 + b.z), x = b.x + r * Math.cos(a), z = b.z + r * Math.sin(a), over = Math.hypot(x - q.x, z - q.z) < 5; b.on = undefined; b.wait = 0.5 + rnd(i + b.x); go(b, 'down', [x, over ? TRAY + 0.1 : 0.12, z]); };
  bits.forEach((b, i) => {
    b.t += dt; const need = 45 + 55 * rnd(i + 7);
    if (b.mode === 'rest') { b.wait -= dt; if (b.wait > 0) { busy = true; return; } let best: { e: number; at: [number, number, number]; o: LabItem } | undefined; for (const o of charged) { const p = pull(o, b.x, b.y, b.z, angles); if (p.e > need && p.e > (best?.e ?? 0)) best = { ...p, o }; } if (!best) return; b.on = best.o.uuid; go(b, 'up', [best.at[0] + 1.3 * (rnd(i + 21) - 0.5), best.at[1] - 0.5 * rnd(i + 33), best.at[2] + 1.5 * (rnd(i + 57) - 0.5)]); busy = true; return; }
    busy = true; const o = items.find((k) => k.uuid === b.on);
    if (b.mode === 'up') { const k = Math.min(1, b.t / 0.2), e = k * k; b.x = b.from[0] + (b.to[0] - b.from[0]) * e; b.y = b.from[1] + (b.to[1] - b.from[1]) * e; b.z = b.from[2] + (b.to[2] - b.from[2]) * e; if (k < 1) return; if (!o) return drop(b, i); const [cx, cz] = local({ ...o, x: 0, z: 0, rot: -o.rot }, b.x - o.x, b.z - o.z); b.lx = cx; b.lz = cz; b.mode = 'stuck'; b.t = 0; return; }
    // ლითონზე ნაგლეჯი თავადაც იმუხტება და უკან ხტება, იზოლატორზე კი მიკრული რჩება
    if (b.mode === 'stuck') { if (!o) return drop(b, i); const [x, z] = local(o, b.lx, b.lz); b.x = x; b.z = z; if (Math.abs(o.q) < 6 || (isMetal(o) && b.t > 0.35 + rnd(i) * 0.8)) drop(b, i); else if (!isMetal(o)) busy = false; return; }
    const time = Math.sqrt(Math.max(0.5, b.from[1] - b.to[1]) / 180), k = Math.min(1, b.t / time); b.x = b.from[0] + (b.to[0] - b.from[0]) * k; b.z = b.from[2] + (b.to[2] - b.from[2]) * k; b.y = b.from[1] + (b.to[1] - b.from[1]) * k * k; if (k >= 1) b.mode = 'rest';
  });
  return busy;
}

export const PASS = 24;
/** მაგნიტური ნაწილი: სრიალი, კომპასის ისარი, ინდუქცია კოჭაში, ვარდნა მილში და ზეთის წვეთები. */
function magnetism(start: LabItem[], m: Motion, dt: number, held?: string): { items: LabItem[]; moving: boolean } {
  let items = slide(start, dt, held), moving = items !== start, field: Magnetics | undefined; const now = () => (field ??= magnetics(items));
  for (const c of items) if (c.def === 'coil') { const r = m.coils[c.uuid]?.run; if (r && !r.done) { // ნაკადს წვრილი ნაბიჯებით ვითვლით, რომ პიკი კადრების სიხშირეზე არ იყოს დამოკიდებული
    const go = Math.min(r.speed * dt, PASS - r.at), n = Math.max(1, Math.ceil(go / 0.25)), put = (at: number) => { const [x, z] = local(c, at, 0); return flux(magnetics(items.map((q) => (q.uuid === r.id ? { ...q, x, z } : q))), c); }; let f0 = put(r.at);
    for (let i = 1; i <= n && go > 0; i++) { const f = put(r.at + (go * i) / n), e = (-par(c, 'turns', 300) * (f - f0) * r.speed) / (go / n); if (Math.abs(e) > Math.abs(m.coils[c.uuid].peak)) m.coils[c.uuid].peak = e; f0 = f; }
    r.at += r.speed * dt; const at = Math.min(PASS, r.at), [x, z] = local(c, at, 0); items = items.map((q) => (q.uuid === r.id ? { ...q, x, z } : q)); field = undefined; moving = true; if (r.at >= PASS) r.done = true; } }
  for (const q of items) {
    if (isRig(q.def)) { const r = rigs[q.def], s = (m.rigs[q.uuid] ??= { ...r.init }); if (q.kit && !working(q) && !kits[q.def]?.raw) { Object.assign(s, r.init); continue; } const p = paramOf(r, q); if (r.step(p, s, dt)) moving = true; const c = r.settle?.(p, s); if (c) { items = items.map((o) => (o.uuid === q.uuid ? tidy({ ...o, p: { ...o.p, ...c } }, o) : o)); moving = true; } continue; }
    if (q.def === 'compass') {
      const n = (m.needles[q.uuid] ??= { angle: -90, speed: 0 }), [bx, bz] = withEarth(now(), q.x / 100, q.z / 100), b = Math.min(2e-3, Math.hypot(bx, bz)), to = Math.atan2(bz, bx); const k = Math.max(1, Math.ceil(dt / 0.004)), h = dt / k;
      for (let i = 0; i < k; i++) { const off = to - (n.angle * Math.PI) / 180; n.speed = (n.speed + 9e5 * b * Math.sin(off) * h) / (1 + 3.5 * h); n.angle += ((n.speed * h) * 180) / Math.PI; } if (Math.abs(n.speed) > 0.01 || Math.abs(Math.sin(to - (n.angle * Math.PI) / 180)) > 0.01) moving = true;
    } else if (q.def === 'coil') {
      const c = (m.coils[q.uuid] ??= { emf: 0, peak: 0 }), f = flux(now(), q), raw = c.flux === undefined || q.p?.mode ? 0 : (-par(q, 'turns', 300) * (f - c.flux)) / Math.max(dt, 1e-3); c.flux = f; c.emf += (raw - c.emf) * (1 - Math.exp(-dt / 0.035)); if (Math.abs(c.emf) > Math.abs(c.peak)) c.peak = c.emf; if (Math.abs(c.emf) > 1e-4) moving = true; else c.emf = 0;
    } else if (q.def === 'pipe') { const f = m.falls[q.uuid]; if (!working(q)) delete m.falls[q.uuid]; else if (f && !f.done) { f.t += dt; moving = true; const T = fallTime(q); if (f.t >= T) { f.t = T; f.done = true; } } }
    else if (q.def === 'millikan') { const o = (m.oil[q.uuid] ??= { drops: Array.from({ length: 9 }, () => newDroplet()) }); if (!q.kit || ['scope', 'lamp', 'spray', 'chamber'].every((k) => seated('millikan', q.kit!, k))) floatDrops(o.drops, par(q, 'volt', 0) * setupOf(q).sign, dt, o.chosen); }
  }
  return { items, moving };
}

/** ყველა მოძრავი საგნის ერთი კადრი. contact: სასწორის ბურთულები, რომლებიც ერთმანეთს შეეხო. */
export function advance(start: LabItem[], m: Motion, dt: number, dirty: boolean, held?: string): { items: LabItem[]; moving: boolean; contact?: string } {
  let items = start, moving = false, contact: string | undefined; const has = new Set(items.map((q) => q.uuid)); for (const t of [m.arms, m.swings, m.flights, m.bits, m.needles, m.coils, m.falls, m.oil, m.rigs]) for (const k of Object.keys(t)) if (!has.has(k)) delete t[k];
  for (const q of items) if (q.def === 'balance' && working(q)) { const a = (m.arms[q.uuid] ??= { angle: restAngle, speed: 0 }), n = stepArm(q, items, a, dt); if (Math.abs(n.angle - a.angle) > 1e-3 || Math.abs(n.speed) > 1e-3) moving = true; m.arms[q.uuid] = { angle: n.angle, speed: n.speed }; if (n.contact) contact = q.uuid; }
  const hung = items.filter((q) => q.def === 'pendulum').map((q) => q.uuid);
  if (hung.length) { const n = Math.min(6, Math.max(1, Math.round(dt / STEP))); for (const id of hung) { const s = m.swings[id]; if (s && !dirty && !s.vx && !s.vz) continue; let live = false; for (let i = 0; i < n; i++) { const r = swing(items.find((q) => q.uuid === id)!, items, m, Math.min(STEP * 1.5, dt / n)); items = r.items; live = r.moving; } const w = m.swings[id]; if (live) moving = true; else { w.vx = 0; w.vz = 0; } } }
  const angles = pose(m);
  for (const q of items) { if (q.def === 'particle') { const f = m.flights[q.uuid]; if (f && !f.over) { fly(q, f, items, angles, dt); moving = true; } } else if (q.def === 'bits') { m.bits[q.uuid] ??= newBits(q); if (paper(q, items, m.bits[q.uuid], angles, dt)) moving ||= false; } }
  const mag = magnetism(items, m, dt, held); return { items: mag.items, moving: moving || mag.moving, contact };
}
