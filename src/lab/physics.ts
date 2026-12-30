import { working } from './kit';
import { labParts } from './parts';
import { isRig, rigs } from './rigs';
import { MAG, SIZE as S, TABLE, type LabItem, type LabProject } from './types';

/** კულონის კანონის კოეფიციენტი, N·m²/C². */
export const K = 8.9875e9;
const NC = 1e-9, CM = 0.01;
/** ელექტროსკოპის ფურცლების ტევადობა ლითონის კორპუსის მიმართ, F. */
export const LEAF_C = 6e-12;
/** გრეხითი სასწორის ძაფის სიხისტე, N·m ერთ გრადუსზე. */
export const TWIST = 2e-6;
/** ჰაერი დაახლოებით 3 MV/m ველზე ირღვევა, ამიტომ ბურთულას ამაზე მეტი მუხტი არ ეტევა (nC). */
export const maxCharge = (r: number) => (3e6 * (r * CM) ** 2) / K / NC;

/** ველის წყარო. ადგილი მეტრებშია. h: ვერტიკალური დამუხტული მონაკვეთის სიგრძე; r: ლითონის ბურთულის რადიუსი; p: დიპოლური მომენტი. */
export interface Source { owner: string; x: number; z: number; q: number; h?: number; r?: number; px: number; pz: number; vext: number; ex: number; ez: number }
export type Field = [ex: number, ez: number, v: number];

/** ველი და პოტენციალი ბურთულების სიმაღლეზე. შორეულ წერტილში პოტენციალი ნულია. */
export function fieldAt(list: Source[], x: number, z: number, skip?: Source | ((s: Source) => boolean)): Field {
  let ex = 0, ez = 0, v = 0;
  for (const s of list) {
    if (skip && (typeof skip === 'function' ? skip(s) : s === skip)) continue;
    const dx = x - s.x, dz = z - s.z; let d2 = dx * dx + dz * dz;
    // ლითონის ბურთულის შიგნით ველი ნულია, პოტენციალი კი ისეთივე, როგორიც ზედაპირზე
    if (s.r && !skip && d2 < s.r * s.r) return [0, 0, (K * s.q) / s.r + s.vext];
    d2 = Math.max(d2, 1.6e-5); const d = Math.sqrt(d2);
    if (s.h) { const g = Math.sqrt(d2 + (s.h * s.h) / 4), e = (K * s.q) / (d2 * g); ex += e * dx; ez += e * dz; v += ((2 * K * s.q) / s.h) * Math.asinh(s.h / (2 * d)); continue; }
    const e = (K * s.q) / (d2 * d); ex += e * dx; ez += e * dz; v += (K * s.q) / d;
    if (s.px || s.pz) { const dot = (s.px * dx + s.pz * dz) / d2, k = K / (d2 * d); ex += k * (3 * dot * dx - s.px); ez += k * (3 * dot * dz - s.pz); v += (K * dot) / d; }
  }
  return [ex, ez, v];
}

export const rad = (deg: number) => (deg * Math.PI) / 180;
/** საგნის შიდა წერტილი მაგიდის კოორდინატებში, სმ. */
export const local = (q: LabItem, x: number, z: number): [number, number] => { const c = Math.cos(rad(q.rot)), s = Math.sin(rad(q.rot)); return [q.x + x * c - z * s, q.z + x * s + z * c]; };
export const isRod = (q: LabItem) => q.def === 'ebonite' || q.def === 'glass';
export const isCloth = (q: LabItem) => q.def === 'wool' || q.def === 'silk';
/** ჯოხი: სახელური საგნის ცენტრშია, დამუხტული ნაწილი კი მარცხნივ არის გაშვერილი. */
export const rodSpan = (q: LabItem): [[number, number], [number, number]] => [local(q, -S.handle, 0), local(q, -S.reach, 0)];

export interface Solved {
  sources: Source[];
  /** გამტარების მუხტი შეხებისა და დამიწების შემდეგ, nC. */ charge: Map<string, number>;
  /** გამტარის პოტენციალი, V. */ volts: Map<string, number>;
  /** ელექტროსკოპის ფურცლების მუხტი, nC. */ leaves: Map<string, number>;
  /** ერთმანეთთან შეხებული გამტარები. */ touching: [string, string][];
}
/** მოძრავი ნაწილების მდებარეობა: სასწორის ღეროს კუთხე გრადუსებში ან დაკიდებული ბურთულის გადახრა სანტიმეტრებში. */
export type Angles = Record<string, number | [number, number]>;
export const restAngle = (2 * 180 * Math.asin(S.small / S.arm)) / Math.PI;
const angleOf = (a: Angles, id: string) => (typeof a[id] === 'number' ? (a[id] as number) : restAngle);
export const swingOf = (a: Angles, id: string): [number, number] => (Array.isArray(a[id]) ? (a[id] as [number, number]) : [0, 0]);
export const balancePoint = (q: LabItem, angle: number) => local(q, S.arm * Math.cos(rad(angle)), -S.arm * Math.sin(rad(angle)));
export const isMetal = (q: LabItem) => q.def === 'ball' || q.def === 'electroscope' || q.def === 'metal' || q.def === 'pendulum' || (q.def === 'cage' && !q.lift);

/* ლითონის ფირფიტა და გალია ვერტიკალურ ზოლებად იყოფა. უცნობია თითოეულის მუხტი, ცნობილია, რომ ყველას ერთი პოტენციალი აქვს. */
export interface Strips { at: [number, number][]; /** მონაკვეთის სიგრძე და სიმაღლე, რომელზეც პოტენციალი მოწმდება, m. */ hs: number[]; ys: number[]; inverse: number[][]; sum: number[]; cap: number }
const lineV = (h: number, d: number, y: number) => (K / h) * (Math.asinh((y + h / 2) / d) - Math.asinh((y - h / 2) / d));
/** levels: მუხტი სიმაღლეზე თანაბარი არ არის, ამიტომ თითო ზოლზე რამდენიმე სხვადასხვა სიგრძის მონაკვეთს ვათავსებთ. */
function strips(flat: [number, number][], height: number, width: number, levels = 1): Strips {
  const at = Array.from({ length: levels }, () => flat).flat(), k = flat.length, hs = at.map((_, i) => (height * CM * (2 * Math.floor(i / k) + 1)) / (2 * levels - 1)), ys = at.map((_, i) => (height * CM * Math.floor(i / k)) / (2 * levels - 1)), n = at.length, m = at.map((a, i) => [...at.map((b, j) => lineV(hs[j], (i % k === j % k ? width / 4 : Math.hypot(a[0] - b[0], a[1] - b[1])) * CM, ys[i])), ...at.map((_, j) => (i === j ? 1 : 0))]);
  for (let c = 0; c < n; c++) { let p = c; for (let r = c; r < n; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r; [m[c], m[p]] = [m[p], m[c]]; const d = m[c][c]; for (let k = c; k < 2 * n; k++) m[c][k] /= d; for (let r = 0; r < n; r++) if (r !== c) { const f = m[r][c]; if (f) for (let k = c; k < 2 * n; k++) m[r][k] -= f * m[c][k]; } }
  const inverse = m.map((r) => r.slice(n)), sum = inverse.map((r) => r.reduce((a, b) => a + b, 0)); return { at, hs, ys, inverse, sum, cap: sum.reduce((a, b) => a + b, 0) };
}
const PLATE = strips(Array.from({ length: 16 }, (_, i) => [S.plate * (((i + 0.5) / 16) * 2 - 1), 0]), S.plateH, S.plate / 8);
const CAGE = strips(Array.from({ length: 36 }, (_, i) => [S.cage * Math.cos((i * Math.PI) / 18), S.cage * Math.sin((i * Math.PI) / 18)]), S.cageH, (2 * Math.PI * S.cage) / 36, 4);
/** გარე წყაროების პოტენციალი y სიმაღლეზე, ბურთულების სიბრტყიდან ათვლილი. */
function voltsAt(list: Source[], x: number, z: number, y: number, own: string): number {
  if (!y) return fieldAt(list, x, z, (o) => o.owner === own)[2]; let v = 0;
  for (const s of list) if (s.owner !== own) { const dx = x - s.x, dz = z - s.z, d = Math.max(0.004, Math.hypot(dx, dz)); if (s.h) v += s.q * lineV(s.h, d, y); else { const r = Math.hypot(d, y); v += (K * s.q) / r + (K * (s.px * dx + s.pz * dz)) / r ** 3; } }
  return v;
}
export const stripsOf = (q: LabItem): Strips | undefined => (q.def === 'metal' ? PLATE : q.def === 'cage' ? CAGE : undefined);

/**
 * ელექტროსტატიკური წონასწორობა. ლითონის ბურთულა მუხტითა და დიპოლური მომენტით არის აღწერილი: დიპოლი გვიჩვენებს, როგორ გადანაწილდა მუხტი გარე ველში.
 * ლითონის ფირფიტა ზოლებისგან შედგება. გამტარების მუხტი ერთმანეთზეა დამოკიდებული, ამიტომ პასუხს თანდათანობითი მიახლოებით ვპოულობთ.
 * joined: გამტარები, რომლებიც ნაპერწკალმა დააკავშირა.
 */
export function solve(items: LabItem[], angles: Angles = {}, joined: [string, string][] = []): Solved {
  const sources: Source[] = [], add = (owner: string, [x, z]: [number, number], q: number, more: Partial<Source> = {}) => { const s: Source = { owner, x: x * CM, z: z * CM, q: q * NC, px: 0, pz: 0, vext: 0, ex: 0, ez: 0, ...more }; sources.push(s); return s; };
  interface Conductor { item: LabItem; parts: Source[]; cap: number; net?: Strips; leaf: number; total: number; /** მუხტი, რომელსაც გარე ველი ნულოვანი პოტენციალის დროს მოიზიდავდა, საპირისპირო ნიშნით. */ pull: number }
  const metal: Conductor[] = [], loose: Source[] = [];
  for (const q of items) {
    const net = stripsOf(q); if (net && q.lift) continue;
    if (net) metal.push({ item: q, net, parts: net.at.map(([x, z], i) => add(q.uuid, local(q, x, z), (q.q * net.sum[i]) / net.cap, { h: net.hs[i] })), cap: net.cap, leaf: 0, total: q.q * NC, pull: 0 });
    else if (isMetal(q)) { const e = q.def === 'electroscope', p = q.def === 'pendulum', d = p ? swingOf(angles, q.uuid) : [0, 0], r = (e ? S.knob : p ? S.hung : S.ball) * CM; metal.push({ item: q, parts: [add(q.uuid, [q.x + d[0], q.z + d[1]], q.q, { r })], cap: r / K, leaf: e ? LEAF_C : 0, total: q.q * NC, pull: 0 }); }
    else if (isRod(q)) { const [a, b] = rodSpan(q), n = 16; if (q.q) for (let i = 0; i < n; i++) { const k = (i + 0.5) / n; add(q.uuid, [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], q.q / n); } }
    else if (q.def === 'plate') { const n = 32; if (q.q) for (let i = 0; i < n; i++) add(q.uuid, local(q, S.plate * (((i + 0.5) / n) * 2 - 1), 0), q.q / n, { h: S.plateH * CM }); }
    else if (isCloth(q)) { if (q.q) for (const k of [-2, 0, 2]) add(q.uuid, local(q, k, 0), q.q / 3); }
    else if (q.def === 'balance' && working(q)) { loose.push(add(q.uuid, balancePoint(q, 0), q.q, { r: S.small * CM }), add(`${q.uuid}*`, balancePoint(q, angleOf(angles, q.uuid)), q.q2 ?? 0, { r: S.small * CM })); }
  }
  const group = metal.map((_, i) => i), touching: [string, string][] = [], tie = (i: number, j: number) => { const from = group[j], to = group[i]; group.forEach((g, k) => { if (g === from) group[k] = to; }); };
  metal.forEach((a, i) => metal.forEach((b, j) => { if (j <= i) return; if (gap(a.item, b.item, true, angles) < 0.12) { touching.push([a.item.uuid, b.item.uuid]); tie(i, j); } else if (joined.some(([x, y]) => (x === a.item.uuid && y === b.item.uuid) || (y === a.item.uuid && x === b.item.uuid))) tie(i, j); }));
  // ბურთულის ცენტრი ფირფიტის ან გალიის კედელში ვერ იქნება: გამოთვლისთვის ის ზედაპირზე გადაგვაქვს
  for (const m of metal) if (!m.net) for (const o of metal) if (o.net) { const s = m.parts[0], r = s.r! / CM, at: Shape = { a: [s.x / CM, s.z / CM], b: [s.x / CM, s.z / CM], r, high: true }; for (const w of shapes(o.item, angles)) { const [nx, nz, d] = closest(at, w), over = r + w.r - d; if (over > 0) { s.x += nx * over * CM; s.z += nz * over * CM; at.a = at.b = [s.x / CM, s.z / CM]; } } }
  const spheres = [...metal.filter((m) => !m.net).map((m) => m.parts[0]), ...loose], volts = new Map<string, number>(), groups = [...new Set(group)].map((g) => metal.filter((_, i) => group[i] === g)), top = Math.max(...items.map((q) => Math.abs(q.q)), 0.1) * NC;
  for (let turn = 0; turn < 160; turn++) {
    let moved = 0;
    for (const s of spheres) { const [ex, ez, v] = fieldAt(sources, s.x, s.z, s); s.ex = ex; s.ez = ez; s.vext = v; const p = s.r! ** 3 / K; s.px = p * ex; s.pz = p * ez; }
    for (const set of groups) {
      const pulls = set.map((m) => { if (!m.net) return [m.cap * m.parts[0].vext]; const ext = m.parts.map((s, i) => voltsAt(sources, s.x, s.z, m.net!.ys[i], m.item.uuid)); return m.net.inverse.map((r) => r.reduce((a, k, j) => a + k * ext[j], 0)); });
      set.forEach((m, i) => { m.pull = pulls[i].reduce((a, b) => a + b, 0); });
      const V = set.some((m) => m.item.ground) ? 0 : (set.reduce((a, m) => a + m.total + m.pull, 0)) / set.reduce((a, m) => a + m.cap + m.leaf, 0);
      set.forEach((m, i) => { volts.set(m.item.uuid, V); m.parts.forEach((s, k) => { const q = (m.net ? m.net.sum[k] : m.cap) * V - pulls[i][k]; moved = Math.max(moved, Math.abs(q - s.q)); s.q += (q - s.q) * (set.length > 1 ? 0.75 : 1); }); });
    }
    if (turn > 5 && moved < top * 1e-5) break;
  }
  // ბოლო დაცვა: თუ მიახლოება მაინც დაიშალა, მუხტი ტევადობების მიხედვით ნაწილდება და უსასრულობა არასდროს მიიღება
  const all = items.reduce((a, q) => a + Math.abs(q.q) + Math.abs(q.q2 ?? 0), 0) * NC, wild = (s: Source) => !(Math.abs(s.q) <= 4 * all + 1e-15) || !Number.isFinite(s.px + s.pz);
  if (sources.some(wild)) for (const set of groups) { const V = set.some((m) => m.item.ground) ? 0 : set.reduce((a, m) => a + m.total, 0) / set.reduce((a, m) => a + m.cap + m.leaf, 0); for (const m of set) { volts.set(m.item.uuid, V); m.parts.forEach((s, k) => { s.q = (m.net ? m.net.sum[k] : m.cap) * V; s.px = s.pz = 0; }); } }
  const charge = new Map<string, number>(), leaves = new Map<string, number>();
  // ჯგუფის საერთო მუხტი ზუსტად ინახება: მიახლოების მცირე ცდომილება წევრებზე ნაწილდება
  for (const set of groups) { const got = set.map((m) => m.parts.reduce((a, s) => a + s.q, 0) + m.leaf * volts.get(m.item.uuid)!), total = set.reduce((a, m) => a + m.total, 0), off = set.some((m) => m.item.ground) ? 0 : (total - got.reduce((a, b) => a + b, 0)) / set.length; set.forEach((m, i) => { charge.set(m.item.uuid, (got[i] + off) / NC); if (m.leaf) leaves.set(m.item.uuid, (m.leaf * volts.get(m.item.uuid)!) / NC); }); }
  for (const s of loose) volts.set(s.owner, (K * s.q) / s.r! + s.vext);
  return { sources, charge, volts, leaves, touching };
}

/* ---------- ძალები ---------- */
/** ძალა, რომლითაც a წყარო b-ზე მოქმედებს, N. ვერტიკალური მონაკვეთისთვის ძალა მთელ სიმაღლეზეა შეკრებილი, ამიტომ მესამე კანონი ზუსტად სრულდება. */
function push(a: Source, b: Source): [number, number] {
  if (a.h && b.h) { const dx = b.x - a.x, dz = b.z - a.z, d = Math.max(0.004, Math.hypot(dx, dz)), f = (2 * K * a.q * b.q * (Math.hypot(d, (a.h + b.h) / 2) - Math.hypot(d, (a.h - b.h) / 2))) / (a.h * b.h * d * d); return [f * dx, f * dz]; }
  if (b.h) { const [x, z] = push(b, a); return [-x, -z]; }
  const one = [a], [ex, ez] = fieldAt(one, b.x, b.z, never); let fx = b.q * ex, fz = b.q * ez;
  if (b.px || b.pz) { const h = 2e-4, l = Math.hypot(b.px, b.pz), ux = (b.px / l) * h, uz = (b.pz / l) * h, p = fieldAt(one, b.x + ux, b.z + uz, never), m = fieldAt(one, b.x - ux, b.z - uz, never); fx += (l * (p[0] - m[0])) / (2 * h); fz += (l * (p[1] - m[1])) / (2 * h); }
  return [fx, fz];
}
const never = () => false;
/** ელექტრული ძალა საგანზე ყველა დანარჩენის მხრიდან, N. */
export function forceOn(sources: Source[], owner: string): [number, number] { let x = 0, z = 0; for (const b of sources) if (b.owner === owner) for (const a of sources) if (a.owner !== owner) { const f = push(a, b); x += f[0]; z += f[1]; } return [x, z]; }

/** ველი, რომელზეც მშრალი ჰაერი ირღვევა, V/m. */
export const BREAKDOWN = 3e6;
/** გამტარების წყვილი, რომელთა შორისაც ნაპერწკალი უნდა გაჩნდეს. */
export function spark(items: LabItem[], solved: Solved, angles: Angles = {}): [string, string] | undefined {
  const m = items.filter(isMetal); let best: [string, string] | undefined, top = BREAKDOWN;
  m.forEach((a, i) => m.slice(i + 1).forEach((b) => { const g = gap(a, b, true, angles); if (g < 0.13 || g > 6) return; const e = Math.abs(solved.volts.get(a.uuid)! - solved.volts.get(b.uuid)!) / (g * CM); if (e > top) { top = e; best = [a.uuid, b.uuid]; } }));
  return best;
}

const LEAF = { l: 0.035, m: 4e-5 };
/** ელექტროსკოპის ერთი ფურცლის გადახრა ვერტიკალიდან, გრადუსი: ელექტრული განზიდვა სიმძიმის ძალას აწონასწორებს. */
export function leafAngle(q: number): number {
  const half = (Math.abs(q) * NC) / 2, c = (K * half * half) / (LEAF.l * LEAF.l * LEAF.m * 9.81); let a = 0, b = Math.PI / 2;
  // tg α · sin²α = c; ფურცლების შუა წერტილებს შორის მანძილი l · sin α-ს ტოლია
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (Math.tan(m) * Math.sin(m) ** 2 < c) a = m; else b = m; }
  return Math.min(65, (a * 180) / Math.PI);
}

export interface Arm { angle: number; speed: number }
const INERTIA = 2.9e-5, DRAG = 1.3e-4;
/** გრეხითი სასწორის მოძრავ ბურთულაზე მოქმედი ელექტრული ძალის მომენტი, N·m. დადებითი კუთხეს ზრდის. */
export function armTorque(item: LabItem, items: LabItem[], angle: number): number {
  const { sources } = solve(items, { [item.uuid]: angle }), me = sources.find((s) => s.owner === `${item.uuid}*`)!, a = rad(angle), h = 5e-4;
  // მიმართულება, საითაც ბურთულა კუთხის ზრდისას მოძრაობს
  const [x0, z0] = local({ ...item, x: 0, z: 0 }, -Math.sin(a), -Math.cos(a)), along = (k: number) => { const [ex, ez] = fieldAt(sources, me.x + x0 * k, me.z + z0 * k, me); return [ex, ez]; };
  const [ex, ez] = along(0), [ax, az] = along(h), [bx, bz] = along(-h), grad = (me.px * (ax - bx) + me.pz * (az - bz)) / (2 * h);
  return (me.q * (ex * x0 + ez * z0) + grad) * S.arm * CM;
}
/** სასწორის ერთი ნაბიჯი. contact: ბურთულები ერთმანეთს შეეხო. */
export function stepArm(item: LabItem, items: LabItem[], arm: Arm, dt: number): Arm & { contact: boolean } {
  let { angle, speed } = arm, contact = false; const n = Math.max(1, Math.ceil(dt / 0.01)), h = dt / n;
  for (let i = 0; i < n; i++) {
    const t = armTorque(item, items, angle) - TWIST * ((item.head ?? 0) + angle);
    speed = (speed + (t / INERTIA) * h) / (1 + (DRAG / INERTIA) * h); angle += ((speed * 180) / Math.PI) * h;
    if (angle <= restAngle) { angle = restAngle; speed = Math.max(0, -speed * 0.2); contact = true; } else if (angle > 300) { angle = 300; speed = 0; }
  }
  return { angle, speed, contact };
}
/** რასაც სასწორი აჩვენებს: მანძილი სანტიმეტრებში, ძაფის გრეხის კუთხე და ძალა მილინიუტონებში. */
export function armReading(item: LabItem, angle: number) {
  const seen = Math.round(angle * 5) / 5, r = 2 * S.arm * Math.sin(rad(seen / 2)), twist = (item.head ?? 0) + seen;
  return { r, twist, angle: seen, force: ((TWIST * twist) / (S.arm * CM * Math.cos(rad(seen / 2)))) * 1000, contact: angle <= restAngle + 0.05 };
}

/* ---------- საგნების მოძრაობა მაგიდაზე ---------- */
export interface Shape { a: [number, number]; b: [number, number]; r: number; high: boolean; /** წრიული კედელი ამ რადიუსით; შიგნით საგანი ეტევა. */ ring?: number; /** მოძრავი ნაწილი: სხვა საგნის დადგმას ხელს არ უშლის. */ soft?: boolean }
/** დაკიდებული ბურთულის საყრდენის დაშორება ბურთულიდან, სმ. */
export const POLE = 11;
export function shapes(q: LabItem, angles: Angles = {}): Shape[] {
  const c: [number, number] = [q.x, q.z], one = (r: number, high: boolean): Shape => ({ a: c, b: c, r, high }), bar = (w: number, r: number, high: boolean): Shape => ({ a: local(q, -w, 0), b: local(q, w, 0), r, high });
  if (q.def === 'ball') return [one(S.ball, false), one(S.ball, true)];
  if (q.def === 'electroscope') return [bar(3.7, 1.5, false), one(S.knob, true)];
  if (isRod(q)) { const tip = local(q, -S.reach, 0); return [one(2, false), { a: c, b: tip, r: S.rod, high: true }]; }
  if (q.def === 'metal') return [bar(S.plate, S.metal, false), bar(S.plate, S.metal, true)];
  if (q.def === 'cage') return q.lift ? [] : [{ ...one(0.4, false), ring: S.cage }, { ...one(0.3, true), ring: S.cage }];
  if (q.def === 'magnet') return [bar(MAG.half - 1, 1.05, false)];
  if (q.def === 'iron') return [one(MAG.iron, false)];
  if (q.def === 'compass') return [one(2.7, false)];
  if (q.def === 'hall') return [one(1.1, false)];
  if (q.def === 'wire') return [one(0.7, false), one(0.5, true)];
  // კოჭის შიგნით თავისუფალი ადგილია, სადაც მაგნიტი გადის
  if (q.def === 'coil') return [-1, 1].map((k) => ({ a: local(q, -MAG.coilL, k * (MAG.coilR + 0.6)), b: local(q, MAG.coilL, k * (MAG.coilR + 0.6)), r: 0.6, high: false }));
  if (q.def === 'beam') return [one(11, false), one(11, true)];
  if (q.def === 'millikan') return [one(6.5, false), one(6.5, true)];
  if (q.def === 'pipe') return [one(4, false), one(2, true)];
  if (q.kit && labParts[q.def]) return Object.entries(labParts[q.def]!).flatMap(([k, p]) => { const at = q.kit!.at[k]; if (!Array.isArray(at) || !p.half) return []; const c = local(q, at[0], at[1]); return [false, true].map((high) => ({ a: c, b: c, r: Math.max(...p.half!) * 0.9, high })); });
  if (isRig(q.def)) return [one(rigs[q.def].size - 1, false), one(rigs[q.def].size - 2, true)];
  // დაკიდებული ბურთულა თავად მოძრაობს, უძრავი მხოლოდ მისი საყრდენია
  if (q.def === 'pendulum') { const p = local(q, 0, -POLE), [dx, dz] = swingOf(angles, q.uuid), at: [number, number] = [q.x + dx, q.z + dz]; return [{ a: p, b: p, r: 3, high: false }, { a: p, b: p, r: 0.6, high: true }, { a: at, b: at, r: S.hung, high: true, soft: true }]; }
  if (q.def === 'bits') return [one(6, false)];
  if (q.def === 'particle') return [one(1.4, false), one(0.3, true)];
  if (q.def === 'plate') return [bar(S.plate, 0.6, false), bar(S.plate, 0.6, true)];
  if (isCloth(q)) return [bar(3, 2.2, false)];
  if (q.def === 'balance') return [one(15.5, false), one(15.5, true)];
  return [one(1.4, false), one(0.6, true)];
}
/** უახლოესი წერტილები ორ მონაკვეთზე. */
export function closest(p: Shape, q: Shape): [number, number, number] {
  if (q.ring) {
    let best: [number, number, number] = [1, 0, Infinity]; const n = p.a === p.b ? 0 : 12;
    for (let i = 0; i <= n; i++) { const k = n ? i / n : 0, x = p.a[0] + (p.b[0] - p.a[0]) * k - q.a[0], z = p.a[1] + (p.b[1] - p.a[1]) * k - q.a[1], far = Math.hypot(x, z), out = far >= q.ring, d = Math.abs(far - q.ring); if (d < best[2]) best = far > 1e-6 ? [((out ? 1 : -1) * x) / far, ((out ? 1 : -1) * z) / far, d] : [-1, 0, d]; } return best;
  }
  if (p.ring) { const [x, z, d] = closest(q, p); return [-x, -z, d]; }
  let best: [number, number, number] = [0, 0, Infinity];
  const test = (o: [number, number], s: Shape, sign: 1 | -1) => { const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1], l = dx * dx + dz * dz, k = l ? Math.max(0, Math.min(1, ((o[0] - s.a[0]) * dx + (o[1] - s.a[1]) * dz) / l)) : 0, x = (o[0] - s.a[0] - k * dx) * sign, z = (o[1] - s.a[1] - k * dz) * sign, d = Math.hypot(x, z); if (d < best[2]) best = [x, z, d]; };
  test(p.a, q, 1); test(p.b, q, 1); test(q.a, p, -1); test(q.b, p, -1);
  const cross = (o: [number, number], a: [number, number], b: [number, number]) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  if (cross(p.a, p.b, q.a) * cross(p.a, p.b, q.b) < 0 && cross(q.a, q.b, p.a) * cross(q.a, q.b, p.b) < 0) { const l = best[2] || 1; return [-best[0] / l, -best[1] / l, -best[2]]; }
  return best[2] > 1e-9 ? [best[0] / best[2], best[1] / best[2], best[2]] : [1, 0, 0];
}
export function gap(a: LabItem, b: LabItem, high: boolean, angles: Angles = {}): number { let g = Infinity; for (const p of shapes(a, angles)) for (const q of shapes(b, angles)) if (p.high === high && q.high === high && (a.def !== 'pendulum' || p.soft || !isMetal(b)) && (b.def !== 'pendulum' || q.soft || !isMetal(a))) g = Math.min(g, closest(p, q)[2] - p.r - q.r); return g; }
const inTable = (q: LabItem): LabItem => { if (q.kit) return q; const m = q.def === 'balance' ? 15.5 : q.def === 'bits' ? 6 : q.def === 'beam' ? 11 : q.def === 'cage' ? 9 : q.def === 'millikan' ? 7 : isRig(q.def) ? rigs[q.def].size : 3; return { ...q, x: Math.max(m - TABLE.w, Math.min(TABLE.w - m, q.x)), z: Math.max(m - TABLE.d, Math.min(TABLE.d - m, q.z)) }; };
/** საგანი სხვა საგნებში არ გადის: შეხებისას ის ზედაპირზე რჩება. */
export function place(item: LabItem, others: LabItem[]): LabItem {
  let q = inTable(item);
  for (let i = 0; i < 24; i++) {
    let moved = false;
    for (const o of others) for (const high of [false, true]) for (const p of shapes(q)) for (const s of shapes(o)) {
      if (p.high !== high || s.high !== high || p.soft || s.soft) continue; const [nx, nz, d] = closest(p, s), over = p.r + s.r - d;
      if (over > 0.01) { q = { ...q, x: q.x + nx * over, z: q.z + nz * over }; moved = true; break; }
    }
    if (!moved) break;
  }
  return inTable(q);
}
/** თავისუფალი ადგილი მოცემული წერტილის სიახლოვეს. */
export function freePlace(item: LabItem, others: LabItem[]): LabItem | undefined {
  const free = (q: LabItem) => others.every((o) => gap(q, o, false) > 0.5 && gap(q, o, true) > 0.5);
  for (let r = 0; r < 70; r += 3) for (let k = 0; k < (r ? 16 : 1); k++) { const q = { ...item, x: item.x + r * Math.cos((k * Math.PI) / 8), z: item.z + r * Math.sin((k * Math.PI) / 8) }, c = inTable(q); if (c.x === q.x && c.z === q.z && free(q)) return q; }
  return undefined;
}

/* ---------- დამუხტვა ---------- */
/** ტრიბოელექტრული რიგი: ხახუნისას მაღლა მდგომი ნივთიერება ელექტრონებს კარგავს. */
const rank: Partial<Record<LabItem['def'], number>> = { glass: 3, wool: 2, silk: 1, ebonite: -2 };
/** რა მუხტამდე შეიძლება ჯოხი ამ ქსოვილით დაიმუხტოს, nC. */
export const rubLimit = (rod: LabItem, cloth: LabItem) => (rank[rod.def]! - rank[cloth.def]!) * 15;
export const rubbing = (rod: LabItem, cloth: LabItem) => closest(shapes(rod)[1], shapes(cloth)[0])[2] < 2.4;
/** ხახუნი path სანტიმეტრზე. ჯოხისა და ქსოვილის მუხტების ჯამი არ იცვლება. */
export function rub(rod: LabItem, cloth: LabItem, path: number): [LabItem, LabItem] { const dq = (rubLimit(rod, cloth) - rod.q) * (1 - Math.exp(-path / 40)); return [{ ...rod, q: rod.q + dq }, { ...cloth, q: cloth.q - dq }]; }
/** იზოლატორი გამტარს მუხტის მხოლოდ იმ ნაწილს აძლევს, რომელიც შეხების ადგილასაა. */
export function transfer(source: LabItem, metal: LabItem): [LabItem, LabItem] { const part = source.q * (source.def === 'plate' ? 0.06 : 0.12), full = metal.def === 'pendulum' ? 5 : 9, dq = metal.ground || (Math.abs(metal.q) > full && metal.q * source.q > 0) ? 0 : part; return [{ ...source, q: source.q - (metal.ground ? part : dq) }, { ...metal, q: metal.q + dq }]; }
export const isInsulator = (q: LabItem) => isRod(q) || q.def === 'plate';

const near = (a: LabItem, b: LabItem, angles: Angles) => gap(a, b, true, angles) < 0.12;
/** გამტარების მუხტი წონასწორობის შემდეგ. */
export function relax(list: LabItem[], angles: Angles = {}, joined: [string, string][] = []): LabItem[] {
  const { charge } = solve(list, angles, joined);
  return list.map((q) => { const c = charge.get(q.uuid), v = c === undefined ? q.q : c; return Math.abs(v - q.q) > 1e-6 ? { ...q, q: Math.round(v * 1e6) / 1e6 } : q; });
}
/** ყოველი ცვლილების შემდეგ: ხახუნი, ახალი შეხება იზოლატორთან და გამტარების წონასწორობა. was: მოძრავი ნაწილების წინა მდებარეობა. */
export function settle(before: LabItem[], after: LabItem[], angles: Angles = {}, was: Angles = angles): LabItem[] {
  const old = new Map(before.map((q) => [q.uuid, q])), now = new Map(after.map((q) => [q.uuid, q])), get = (q: LabItem) => now.get(q.uuid)!;
  for (const r of after) if (isInsulator(r)) for (const o of after) {
    const r0 = old.get(r.uuid), o0 = old.get(o.uuid); if (!r0 || !o0) continue;
    if (isRod(r) && isCloth(o) && rubbing(r, o) && rubbing(r0, o0)) { const path = Math.hypot(r.x - r0.x - (o.x - o0.x), r.z - r0.z - (o.z - o0.z)); if (path > 0.01) for (const q of rub(get(r), get(o), path)) now.set(q.uuid, q); }
    if (isMetal(o) && near(r, o, angles) && !near(r0, o0, was)) for (const q of transfer(get(r), get(o))) now.set(q.uuid, q);
  }
  return relax(after.map(get), angles);
}

/* ---------- ველის სურათი ---------- */
export interface Grid { nx: number; nz: number; step: number; v: Float64Array }
export function potentialGrid(list: Source[], step = 1): Grid {
  const nx = Math.round((2 * TABLE.w) / step) + 1, nz = Math.round((2 * TABLE.d) / step) + 1, v = new Float64Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) v[j * nx + i] = fieldAt(list, (i * step - TABLE.w) * CM, (j * step - TABLE.d) * CM)[2];
  return { nx, nz, step, v };
}
/** ეკვიპოტენციური წირის მონაკვეთები, სმ: [x1, z1, x2, z2, …]. */
export function contour({ nx, nz, step, v }: Grid, level: number): number[] {
  const out: number[] = [], X = (i: number) => i * step - TABLE.w, Z = (j: number) => j * step - TABLE.d;
  for (let j = 0; j < nz - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = v[j * nx + i] - level, b = v[j * nx + i + 1] - level, c = v[(j + 1) * nx + i + 1] - level, d = v[(j + 1) * nx + i] - level, cut: number[] = [];
    if (a * b < 0) cut.push(X(i + a / (a - b)), Z(j)); if (b * c < 0) cut.push(X(i + 1), Z(j + b / (b - c))); if (d * c < 0) cut.push(X(i + d / (d - c)), Z(j + 1)); if (a * d < 0) cut.push(X(i), Z(j + a / (a - d)));
    if (cut.length === 4) out.push(...cut); else if (cut.length === 8) out.push(...(a > 0 === a + b + c + d > 0 ? [cut[0], cut[1], cut[2], cut[3], cut[4], cut[5], cut[6], cut[7]] : [cut[0], cut[1], cut[6], cut[7], cut[2], cut[3], cut[4], cut[5]]));
  }
  return out;
}
/** დონეები, რომლებიც უდიდეს პოტენციალთან ერთად იცვლება: ყოველთვის მრგვალი რიცხვებია, ვოლტებში. */
export function levelSet(g: Grid): number[] {
  const all = [...g.v].map(Math.abs).sort((a, b) => a - b), top = all[Math.floor(all.length * 0.95)] || 0; if (top < 20) return [];
  const raw = top / 6, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map((k) => k * p).find((k) => k >= raw)!; return Array.from({ length: 21 }, (_, i) => (i - 10) * step).filter((x) => x !== 0);
}
/** ძალწირები მაგიდის სიმაღლეზე: დადებითი მუხტიდან იწყება, უარყოფითთან ან მაგიდის კიდესთან მთავრდება. სმ. */
export function fieldLines(list: Source[], density = 16): [number, number][][] {
  const owners = new Map<string, Source[]>(); for (const s of list) owners.set(s.owner, [...(owners.get(s.owner) ?? []), s]);
  const sums = [...owners.values()].map((g) => ({ g, q: g.reduce((a, s) => a + s.q, 0) })), top = Math.max(...sums.map((o) => Math.abs(o.q)), 0), out: [number, number][][] = [], ended = new Map<string, number>(); if (top < 1e-11) return [];
  const count = (q: number) => Math.round((Math.abs(q) / top) * density);
  const trace = (x: number, z: number, sign: number, own: string) => {
    const line: [number, number][] = [[x / CM, z / CM]];
    for (let i = 0; i < 900; i++) {
      const [ex, ez] = fieldAt(list, x, z), e = Math.hypot(ex, ez); if (e < 1) break; const h = 0.004 * sign, mx = x + (ex / e) * h / 2, mz = z + (ez / e) * h / 2, [fx, fz] = fieldAt(list, mx, mz), f = Math.hypot(fx, fz); if (f < 1) break;
      x += (fx / f) * h; z += (fz / f) * h; line.push([x / CM, z / CM]);
      if (Math.abs(x) > 1.3 * TABLE.w * CM || Math.abs(z) > 1.3 * TABLE.d * CM) break;
      const hit = list.find((s) => (s.owner !== own || i > 8) && Math.hypot(x - s.x, z - s.z) < (s.r ?? 0.006) + 0.001); if (hit) { ended.set(hit.owner, (ended.get(hit.owner) ?? 0) + 1); break; }
    }
    if (sign < 0) line.reverse(); if (line.length > 6) out.push(line);
  };
  const seeds = (g: Source[], n: number): [number, number][] => {
    const s = g[0]; if (g.length >= 36) { const cx = g.reduce((a, o) => a + o.x, 0) / g.length, cz = g.reduce((a, o) => a + o.z, 0) / g.length; return Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * 2 * Math.PI, R = S.cage * CM + 0.009; return [cx + R * Math.cos(a), cz + R * Math.sin(a)]; }); } if (g.length === 1) return Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * 2 * Math.PI, r = (s.r ?? 0.01) + 0.0015; return [s.x + r * Math.cos(a), s.z + r * Math.sin(a)]; });
    const e = g[g.length - 1], dx = e.x - s.x, dz = e.z - s.z, l = Math.hypot(dx, dz) || 1, side = Math.max(1, Math.ceil(n / 2)); return Array.from({ length: side * 2 }, (_, i) => { const k = ((i >> 1) + 0.5) / side, o = (i & 1 ? 1 : -1) * 0.009; return [s.x + dx * k - (dz / l) * o, s.z + dz * k + (dx / l) * o]; });
  };
  for (const { g, q } of sums) if (q > 0) for (const [x, z] of seeds(g, count(q))) trace(x, z, 1, g[0].owner);
  // უარყოფითი მუხტი იმდენ წირს იწყებს, რამდენიც მას დადებითიდან ჯერ არ მიუღია
  for (const { g, q } of sums) if (q < 0) { const n = count(q), have = ended.get(g[0].owner) ?? 0; if (have < n / 3) for (const [x, z] of seeds(g, n)) trace(x, z, -1, g[0].owner); else if (have < n - 2) for (const [x, z] of seeds(g, n)) { const [dx, dz] = [x - g[0].x, z - g[0].z]; if (!out.some((l) => { const [ex, ez] = l[l.length - 1]; return Math.hypot(ex * CM - g[0].x - dx, ez * CM - g[0].z - dz) < 0.009; })) trace(x, z, -1, g[0].owner); } }
  return out;
}

/** სენსორის ჩვენება: დაძაბულობა kV/m-ში, პოტენციალი kV-ში, მანძილი უახლოესი დამუხტული საგნის ცენტრამდე სანტიმეტრებში. */
export function sense(p: Pick<LabProject, 'items'>, sources: Source[], q: LabItem) {
  const [ex, ez, v] = fieldAt(sources, q.x * CM, q.z * CM); let r: number | undefined;
  for (const o of p.items) if (o !== q && (o.def === 'ball' || o.def === 'pendulum') && Math.abs(o.q) > 0.01) r = Math.min(r ?? Infinity, Math.hypot(o.x - q.x, o.z - q.z));
  return { ex: ex / 1000, ez: ez / 1000, e: Math.hypot(ex, ez) / 1000, v: v / 1000, r };
}
