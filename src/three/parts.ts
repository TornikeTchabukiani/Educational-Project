import { DIGITS, SEGMENTS, segmentShapes } from '../model/segments';
import * as THREE from 'three';
import { waveAt } from '../engine/circuit';
import { holeOf, HOME, LEFT, remoteSpot, rightOf } from '../model/board';
import { beaker, clip, float, line, mesh as solid, oled, plugs, flowerpot, plate as sheet, print, pump, servo, soil, sonar, tubes } from './modules';
import { eng, FAR, isSource, ledColors, defOf } from '../model/library';
import { nano } from './mcu';
import { socket } from './media';
import type { BoardSize, Jumper, Part, Point } from '../model/types';

/** დაფის სისქე; ყველა ზომა მილიმეტრებშია. */
export const H = 8.5;
/** top: კომპონენტი უკან არის გადაწოლილი, რომ ზემოდან ფეხებიც ჩანდეს; angle: ნამდვილად, ვერტიკალურად დგას. */
export type Pose = 'top' | 'angle';
const mat = (color: THREE.ColorRepresentation, roughness = 0.5, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const BANDS = ['#1a1a1a', '#6b3a1c', '#c4281f', '#e2711d', '#e8c72c', '#2f8f45', '#2458a8', '#7a3f98', '#8b8d90', '#f4f4f2'];
const GOLD = '#c79a3a', SILVER = '#b9bcc0';
const Y = new THREE.Vector3(0, 1, 0);
type V3 = THREE.Vector3;
const at = (hole: string, y = 0) => { const h = holeOf(hole); return new THREE.Vector3(h.x, H + y, h.z); };
const up = (v: V3, h: number) => v.clone().setY(H + h);
const under = (v: V3) => v.clone().setY(H - 3);
const lead = () => mat('#c9ccd0', 0.25, 0.9);

function mesh(g: THREE.BufferGeometry, m: THREE.Material, pos?: V3) { const o = new THREE.Mesh(g, m); if (pos) o.position.copy(pos); return o; }
const box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
const cyl = (r: number, h: number, s = 28) => new THREE.CylinderGeometry(r, r, h, s);
const lathe = (pts: [number, number][]) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 28);

function wire(points: V3[], r: number, m: THREE.Material) {
  const g = new THREE.Group();
  for (let i = 1; i < points.length; i++) {
    const v = points[i].clone().sub(points[i - 1]);
    if (v.length() < 1e-3) continue;
    const c = mesh(cyl(r, v.length(), 8), m, points[i - 1].clone().addScaledVector(v, 0.5));
    c.quaternion.setFromUnitVectors(Y, v.normalize());
    g.add(c, mesh(new THREE.SphereGeometry(r, 8, 6), m, points[i]));
  }
  return g;
}
/** ფეხი ხვრელიდან კორპუსის წერტილამდე. */
const leg = (hole: V3, to: V3) => wire([under(hole), up(hole, 1), to], 0.28, lead());

/** ჰორიზონტალური კორპუსი ორ ხვრელს შორის. body-ს ღერძი y-ია. */
function axial(a: V3, b: V3, body: THREE.Object3D, h = 1.7) {
  const g = new THREE.Group();
  g.add(wire([under(a), up(a, h), up(b, h), under(b)], 0.28, lead()));
  body.position.copy(up(a, h)).lerp(up(b, h), 0.5);
  body.quaternion.setFromUnitVectors(Y, b.clone().sub(a).normalize());
  g.add(body);
  return g;
}
const LEAN = 1.2;
/** მიმართულება, საითაც კომპონენტი წვება: ეკრანზე ზემოთ, ვერტიკალური ჩართვისას კი მარჯვნივ. */
const away = (d: V3) => (Math.abs(d.x) >= Math.abs(d.z) ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(1, 0, 0));
/** ლოკალური x ღერძი ფეხების გასწვრივ, y კორპუსის სიმაღლე. */
function orient(o: THREE.Object3D, d: V3, pose: Pose) {
  const n = away(d), along = d.clone().sub(n.clone().multiplyScalar(d.dot(n))).normalize();
  const tall = pose === 'top' ? Y.clone().multiplyScalar(Math.cos(LEAN)).addScaledVector(n, Math.sin(LEAN)) : Y.clone();
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(along, tall, along.clone().cross(tall)));
  return { along, n };
}
/** კორპუსი ორი ფეხით. rise: სიმაღლე დაფიდან, foot: ფეხებს შორის ნახევარი მანძილი, r: კორპუსის რადიუსი. */
function radial(a: V3, b: V3, body: THREE.Object3D, pose: Pose, { rise, foot = 1.27, r, kink = false, off = 3.4 }: { rise: number; foot?: number; r: number; kink?: boolean; /** ზედხედში კორპუსის დაშორება ფეხებიდან. */ off?: number }) {
  const g = new THREE.Group(), c = a.clone().lerp(b, 0.5), { along, n } = orient(body, b.clone().sub(a), pose);
  const base = pose === 'top' ? up(c, r * 0.9).addScaledVector(n, off) : up(c, rise);
  body.position.copy(base);
  const m = lead(), q = (hole: V3, s: number) => {
    const end = base.clone().addScaledVector(along, s * foot), pts = [under(hole), up(hole, 0.8)];
    // ანოდის ფეხი მოღუნულია, როგორც ნახაზებში მიღებულია
    if (kink && s < 0) { const mid = up(hole, 0.8).lerp(end, 0.5); pts.push(mid.clone().addScaledVector(along, -1.5), mid.clone().addScaledVector(along, -1.5).lerp(end, 0.45)); }
    return wire([...pts, end], 0.28, m);
  };
  g.add(q(a, -1), q(b, 1), body);
  return g;
}

function band(r: number, y: number, color: string, w = 0.55) { const m = mesh(new THREE.CylinderGeometry(r, r, w, 28, 1, true), mat(color, 0.5)); m.position.y = y; return m; }
export function colorCode(ohms: number, tol = 5): string[] {
  let e = Math.floor(Math.log10(ohms) + 1e-9) - 1, m = Math.round(ohms / 10 ** e);
  if (m === 100) { m = 10; e++; }
  return [BANDS[Math.floor(m / 10)], BANDS[m % 10], e === -1 ? GOLD : e === -2 ? SILVER : BANDS[e] ?? SILVER, tol === 10 ? SILVER : tol === 5 ? GOLD : tol === 2 ? BANDS[2] : tol === 1 ? BANDS[1] : BANDS[7]];
}
const dogbone: [number, number][] = [[0, -3.15], [0.95, -3.1], [1.25, -2.7], [1.25, -1.9], [1.05, -1.5], [1.05, 1.5], [1.25, 1.9], [1.25, 2.7], [0.95, 3.1], [0, 3.15]];

function resistor(p: Part, a: V3, b: V3) {
  const body = new THREE.Group();
  // დიდი სიმძლავრის რეზისტორი უფრო დიდია
  const k = Math.min(1.5, Math.max(1, (p.params.power / 0.25) ** 0.3));
  body.add(mesh(lathe(dogbone), mat('#d9b98a', 0.6)));
  colorCode(p.params.resistance, p.params.tol).forEach((c, i) => body.add(band(i % 3 === 0 ? 1.27 : 1.07, [-2.3, -0.9, 0.1, 2.3][i], c)));
  body.scale.setScalar(k);
  return axial(a, b, body, 1.7 * k);
}
function inductor(a: V3, b: V3) {
  const body = new THREE.Group();
  body.add(mesh(lathe(dogbone.map(([x, y]) => [x * 1.3, y * 1.1])), mat('#5b9c86', 0.55)));
  ['#6b3a1c', '#1a1a1a', '#c4281f', SILVER].forEach((c, i) => body.add(band(i % 3 === 0 ? 1.65 : 1.39, [-2.5, -1, 0.1, 2.5][i], c)));
  return axial(a, b, body, 2.1);
}
function diode(a: V3, k: V3, color = '#d9824a') {
  const body = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({ color, roughness: 0.12, transparent: true, opacity: 0.88 });
  body.add(mesh(lathe([[0, -1.9], [0.8, -1.8], [0.95, -1.4], [0.95, 1.4], [0.8, 1.8], [0, 1.9]]), glass), band(0.97, 1.1, '#17181a', 0.6));
  return axial(a, k, body, 1.4);
}
function halo(color: string) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!, r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,.85)'); r.addColorStop(0.25, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), color, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }));
  s.visible = false; s.raycast = () => {};
  return s;
}
function led(p: Part, a: V3, k: V3, pose: Pose) {
  const { css } = ledColors[p.params.color];
  const lens = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(css).multiplyScalar(0.62), emissive: css, emissiveIntensity: 0, roughness: 0.15, transparent: true, opacity: 0.85 });
  const prof: [number, number][] = [[0, 0], [2.9, 0], [2.9, 1], [2.5, 1], [2.5, 6.1]];
  for (let i = 1; i <= 10; i++) prof.push([2.5 * Math.cos((i / 20) * Math.PI), 6.1 + 2.5 * Math.sin((i / 20) * Math.PI)]);
  const body = new THREE.Group(), glow = halo(css);
  // შიგნით ჩანს კათოდის დიდი ფირფიტა და ანოდის წვრილი ღერო, როგორც ნამდვილ შუქდიოდში
  const inner = mat('#e8ebee', 0.3, 0.7), cup = mesh(box(1.7, 3.2, 0.5), inner), post = mesh(box(0.55, 3.4, 0.5), inner), flat = mesh(box(0.5, 1, 3), lens);
  cup.position.set(0.75, 1.9, 0); post.position.set(-1.05, 2, 0); flat.position.set(2.7, 0.5, 0);
  glow.position.y = 5.5; body.add(cup, post, mesh(lathe(prof), lens), flat, glow);
  const g = radial(a, k, body, pose, { rise: 5.5, r: 2.7, kink: true });
  g.userData.glow = (x: number) => { lens.emissiveIntensity = 2.4 * x; glow.visible = x > 0.02; glow.scale.setScalar(10 + 22 * x); glow.material.opacity = Math.min(0.9, x); };
  return g;
}
let soft: THREE.Texture | undefined;
/** 7-სეგმენტიანი ინდიკატორი: შავი კორპუსი, რძისფერი სეგმენტები და თითოეულის საკუთარი ნათება. */
function sevenseg(p: Part) {
  const { css } = ledColors[p.params.color], g = new THREE.Group(), body = new THREE.Group(), at0 = (k: string, n = 0) => at(p.board[k][n]), e = at0('e'), along = at0('dp').sub(e).normalize(), across = at0('g').sub(e).normalize(), mid = at0('e').lerp(at0('b'), 0.5), H = 8, W = 12.5, L = 19;
  const shell = mesh(box(W, H - 1, L), mat('#1f2326', 0.5)); shell.position.y = (H - 1) / 2 + 0.9; const face = mesh(box(W - 0.5, 0.5, L - 0.5), mat('#30363a', 0.42)); face.position.y = H + 0.05; body.add(shell, face);
  const { bars, dot } = segmentShapes(8.2, 6.3, 1.45), bright: { m: THREE.MeshStandardMaterial; glow: THREE.MeshBasicMaterial }[] = [], dim = new THREE.Color('#cfc6c0').lerp(new THREE.Color(css), 0.16).multiplyScalar(0.36), full = new THREE.Color(css).multiplyScalar(0.45); soft ??= halo(css).material.map!;
  // ნათება სახეზე ბრტყლად წევს, ამიტომ კორპუსი მას არ ჭრის
  const put = (geometry: THREE.BufferGeometry) => { geometry.computeBoundingBox(); const m = new THREE.MeshStandardMaterial({ color: dim, emissive: css, emissiveIntensity: 0, roughness: 0.35 }), q = geometry.boundingBox!, glow = new THREE.MeshBasicMaterial({ map: soft!, color: css, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }), o = mesh(geometry, m), l = new THREE.Mesh(new THREE.PlaneGeometry(q.max.x - q.min.x + 4, q.max.z - q.min.z + 4).rotateX(-Math.PI / 2), glow); o.position.y = H + 0.26; l.position.set((q.min.x + q.max.x) / 2, H + 0.5, (q.min.z + q.max.z) / 2); l.raycast = () => {}; l.userData.mark = true; body.add(o, l); bright.push({ m, glow }); };
  for (const s of SEGMENTS.slice(0, 7)) put(new THREE.ExtrudeGeometry(new THREE.Shape(bars[s].map(([x, y]) => new THREE.Vector2(x - 0.6, y))), { depth: 0.14, bevelEnabled: false }).rotateX(-Math.PI / 2));
  put(cyl(0.62, 0.16).translate(dot[0] - 0.6, 0.07, -dot[1]));
  body.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(along, Y.clone(), across.clone().negate())); body.position.copy(up(mid, 0)); g.add(body);
  for (const l of Object.values(p.board)) for (const q of l) g.add(wire([under(at(q)), up(at(q), 1.2)], 0.3, lead()));
  const show = (x: number[]) => bright.forEach(({ m, glow }, i) => { const k = 1.4 * (x[i] ?? 0); m.emissiveIntensity = 1.15 * k; m.color.copy(dim).lerp(full, Math.min(1, k)); glow.opacity = Math.min(0.4, 0.32 * k); });
  g.userData.segments = show; g.userData.glow = (x: number) => show(SEGMENTS.map(() => x)); return g;
}
/** ოთხციფრიანი ინდიკატორი, 3461: 30 × 14 მმ. ფეხები კორპუსის ქვემოთ მთავრდება და ციფრებს არ კვეთს. */
function digit4(p: Part) {
  const { css } = ledColors[p.params.color], g = new THREE.Group(), body = new THREE.Group(), at0 = (k: string) => at(p.board[k][0]), e = at0('e'), along = at0('D4').sub(e).normalize(), across = at0('D1').sub(e).normalize(), mid = at0('e').lerp(at0('b'), 0.5), L = 30.1, W = 14, LOW = 1.1, H = 8.1;
  const shell = mesh(box(L, H - LOW - 0.5, W), mat('#e4e6e3', 0.6)); shell.position.y = (H - 0.5 + LOW) / 2; const face = mesh(box(L, 0.5, W), mat('#1b1e20', 0.42)); face.position.y = H - 0.25; body.add(shell, face);
  const { bars, dot } = segmentShapes(4.9, 4.25, 0.95), bright: { m: THREE.MeshStandardMaterial; glow: THREE.MeshBasicMaterial }[] = [], dim = new THREE.Color('#cfc6c0').lerp(new THREE.Color(css), 0.16).multiplyScalar(0.36), full = new THREE.Color(css).multiplyScalar(0.45); soft ??= halo(css).material.map!;
  const put = (geometry: THREE.BufferGeometry, x: number) => { geometry.computeBoundingBox(); const m = new THREE.MeshStandardMaterial({ color: dim, emissive: css, emissiveIntensity: 0, roughness: 0.35 }), q = geometry.boundingBox!, glow = new THREE.MeshBasicMaterial({ map: soft!, color: css, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 }), o = mesh(geometry, m), l = new THREE.Mesh(new THREE.PlaneGeometry(q.max.x - q.min.x + 2.6, q.max.z - q.min.z + 2.6).rotateX(-Math.PI / 2), glow); o.position.set(x, H, 0); l.position.set(x + (q.min.x + q.max.x) / 2, H + 0.2, (q.min.z + q.max.z) / 2); l.raycast = () => {}; l.userData.mark = true; body.add(o, l); bright.push({ m, glow }); };
  DIGITS.forEach((_, i) => { const x = (i - 1.5) * 7.52 - 0.25; for (const s of SEGMENTS.slice(0, 7)) put(new THREE.ExtrudeGeometry(new THREE.Shape(bars[s].map(([u, v]) => new THREE.Vector2(u, v))), { depth: 0.08, bevelEnabled: false }).rotateX(-Math.PI / 2), x); put(cyl(0.5, 0.1).translate(dot[0], 0.04, -dot[1]), x); });
  body.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(along, Y.clone(), across.clone().negate())); body.position.copy(up(mid, 0)); g.add(body);
  for (const l of Object.values(p.board)) for (const q of l) g.add(wire([under(at(q)), up(at(q), LOW + 0.2)], 0.26, lead()));
  const show = (x: number[]) => bright.forEach(({ m, glow }, i) => { const k = 1.4 * (x[i] ?? 0); m.emissiveIntensity = 1.15 * k; m.color.copy(dim).lerp(full, Math.min(1, k)); glow.opacity = Math.min(0.34, 0.27 * k); });
  g.userData.segments = show; g.userData.glow = (x: number) => show(bright.map(() => x)); return g;
}
function electrolytic(p: Part, a: V3, b: V3, pose: Pose) {
  const k = Math.min(1.7, Math.max(0.75, (p.params.capacitance / 1e-4) ** 0.22)), r = 3.15 * k, h = 11 * k, body = new THREE.Group();
  const can = mesh(cyl(r, h, 36), mat('#1f3a68', 0.35)); can.position.y = h / 2;
  const top = mesh(cyl(r * 0.86, 0.1, 36), mat('#d4d7da', 0.3, 0.8)); top.position.y = h + 0.05;
  // ღია ზოლი და მინუსის ნიშნები მინუს ფეხის მხარესაა, დამკვირვებლისკენ მობრუნებული
  const turn = Math.PI / 4, stripe = mesh(new THREE.CylinderGeometry(r + 0.03, r + 0.03, h * 0.99, 12, 1, true, turn - 0.42, 0.84), mat('#d6dfec')); stripe.position.y = h / 2;
  for (let i = 0; i < 3; i++) { const m = mesh(box(1.7 * k, 0.5, 0.12), mat('#1f3a68')); m.position.set(Math.sin(turn) * (r + 0.05), h * (0.25 + i * 0.25), Math.cos(turn) * (r + 0.05)); m.rotation.y = turn; body.add(m); }
  body.add(can, top, stripe);
  return radial(a, b, body, pose, { rise: 1.3, r });
}
function ceramic(a: V3, b: V3, pose: Pose) {
  const s = mesh(new THREE.SphereGeometry(2.7, 24, 16), mat('#d98b34', 0.55)); s.scale.z = 0.42; s.position.y = 2.2;
  const g = new THREE.Group(); g.add(s);
  return radial(a, b, g, pose, { rise: 2.6, foot: 1.6, r: 1.2 });
}
function texture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function photo(a: V3, b: V3, pose: Pose) {
  const face = new THREE.MeshStandardMaterial({ roughness: 0.4, map: texture(128, 128, (g) => {
    g.fillStyle = '#e9d9b0'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#a3392b'; g.lineWidth = 7; g.beginPath(); g.moveTo(24, 20);
    for (let i = 0; i < 6; i++) { const y = 20 + i * 17; g.lineTo(i % 2 ? 24 : 104, y); g.lineTo(i % 2 ? 24 : 104, y + 17); } g.stroke();
  }) });
  const body = new THREE.Group(), disc = mesh(cyl(2.55, 1.6), mat('#efe3c2', 0.5)), f = mesh(new THREE.CircleGeometry(2.4, 28), face);
  // დისკის პირი კორპუსის წინა მხარეა; ზედხედში ის ზემოთ იყურება
  disc.rotation.x = Math.PI / 2; disc.position.y = 2.6; f.position.set(0, 2.6, 0.82); body.add(disc, f);
  return radial(a, b, body, pose, { rise: 3, r: 1 });
}
function thermistor(a: V3, b: V3, pose: Pose) {
  const s = mesh(new THREE.SphereGeometry(2.1, 24, 16), mat('#2f5f4a', 0.45)); s.scale.set(1, 1.1, 0.6); s.position.y = 1.9;
  const g = new THREE.Group(); g.add(s);
  return radial(a, b, g, pose, { rise: 3, r: 1.2 });
}
function photodiode(a: V3, k: V3, pose: Pose) {
  const prof: [number, number][] = [[0, 0], [2.9, 0], [2.9, 1], [2.5, 1], [2.5, 5.2]]; for (let i = 1; i <= 10; i++) prof.push([2.5 * Math.cos((i / 20) * Math.PI), 5.2 + 1.7 * Math.sin((i / 20) * Math.PI)]);
  const lens = new THREE.MeshPhysicalMaterial({ color: '#1b1f2b', roughness: 0.1, transparent: true, opacity: 0.86 }), body = new THREE.Group(), chip = mesh(box(2.4, 0.4, 2.4), mat('#3a4f8f', 0.25, 0.3)), post = mesh(cyl(0.5, 3), mat('#e8ebee', 0.3, 0.7));
  chip.position.y = 3.4; post.position.y = 1.7; body.add(chip, post, mesh(lathe(prof), lens));
  return radial(a, k, body, pose, { rise: 5.5, r: 2.7, kink: true });
}
function microphone(a: V3, b: V3, pose: Pose) {
  const body = new THREE.Group(), can = mesh(cyl(4.6, 5.6, 40), mat('#c3c7cb', 0.28, 0.85)), felt = mesh(cyl(3.9, 0.3, 40), mat('#1c1d1f', 0.95)), rim = mesh(new THREE.TorusGeometry(4.25, 0.35, 10, 40), mat('#d9dcdf', 0.25, 0.9));
  can.position.y = 2.8; felt.position.y = 5.65; rim.rotation.x = Math.PI / 2; rim.position.y = 5.6; body.add(can, felt, rim);
  return radial(a, b, body, pose, { rise: 3, r: 4.4 });
}
function speaker(a: V3, b: V3, pose: Pose) {
  const body = new THREE.Group(), magnet = mesh(cyl(5, 3, 40), mat('#6e7378', 0.4, 0.6)), basket = mesh(lathe([[5, 0], [9.6, 3.4], [10.4, 3.4], [10.4, 4.2], [9.4, 4.2]]), mat('#2c2f33', 0.5, 0.4)), cone = mesh(lathe([[2.6, 1.4], [8.6, 3.7], [9, 4.3], [9.6, 4.1]]), mat('#3f4347', 0.85)), cap = mesh(new THREE.SphereGeometry(3, 28, 14, 0, 7, 0, 1.25), mat('#22252a', 0.6));
  for (const q of [basket, cone]) (q.material as THREE.MeshStandardMaterial).side = THREE.DoubleSide;
  magnet.position.y = -1.5; cap.position.y = 0.6; body.add(magnet, basket, cone, cap);
  const g = radial(a, b, body, pose, { rise: 8, foot: 5, r: 3 }), ring = new THREE.TorusGeometry(1, 0.045, 8, 64).rotateX(Math.PI / 2);
  const waves = Array.from({ length: 9 }, () => { const m = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); m.visible = false; m.userData.mark = true; m.raycast = () => {}; body.add(m); return m; });
  // ნამდვილი რხევა თვალისთვის ძალიან სწრაფია, ამიტომ მემბრანა ნელა მოძრაობს. ტალღებს შორის მანძილი კი სიხშირის უკუპროპორციულია, როგორც ჰაერში
  g.userData.sound = (level: number, pitch: number) => {
    const t = performance.now() / 1000, f = pitch || 200, lift = level * 0.9 * Math.sin(2 * Math.PI * t * Math.min(13, 4 + f / 90)); cone.position.y = lift; cap.position.y = 0.6 + lift;
    const gap = Math.min(13, Math.max(2.6, 2300 / f)), reach = 23;
    waves.forEach((m, k) => { const s = ((t * 20) % gap) + k * gap, far = s / reach; m.visible = level > 0.02 && far < 1; if (!m.visible) return; m.position.y = 4.5 + s * 0.75; m.scale.set(8.5 + s * 0.55, 8, 8.5 + s * 0.55); (m.material as THREE.MeshBasicMaterial).opacity = (1 - far) * Math.min(1, 0.6 + level); });
  };
  return g;
}
/** E10 ნათურა ვაზნაში; media.ts-ის ზომები სანტიმეტრებშია, აქ კი მილიმეტრებში გვჭირდება. */
function filament(a: V3, b: V3, pose: Pose) {
  const body = new THREE.Group(), l = socket(body, 0, 0, 0, 3.4, false), g = radial(a, b, body, pose, { rise: 2.4, foot: 5.2, r: 2.6, off: 7.5 });
  g.userData.glow = (x: number) => l.set(x); return g;
}
/** TO-92: ბრტყელი მხარე, წარწერით, დამკვირვებლისკენაა, როცა პირველი ფეხი მარცხნივაა. */
function to92(first: V3, mid: V3, last: V3, name: string, pose: Pose) {
  const g = new THREE.Group(), s = new THREE.Shape();
  s.absarc(0, 0, 2.4, -0.55, Math.PI + 0.55, false); s.closePath();
  const body = new THREE.Group(), solid = mesh(new THREE.ExtrudeGeometry(s, { depth: 4.8, bevelEnabled: false, curveSegments: 24 }), mat('#1d1e20', 0.45));
  solid.rotation.x = -Math.PI / 2;
  const t = texture(256, 256, (c) => { c.fillStyle = '#1d1e20'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#d9dcdf'; c.font = '600 52px sans-serif'; c.textAlign = 'center'; c.fillText(name.slice(0, 2), 128, 110); c.fillText(name.slice(2), 128, 175); });
  const label = mesh(new THREE.PlaneGeometry(3.9, 4.4), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 })); label.position.set(0, 2.4, 2.4 * Math.sin(0.55) + 0.02);
  body.add(solid, label);
  const d = last.clone().sub(first), { along, n } = orient(body, d, pose), base = pose === 'top' ? up(mid, 2.4).addScaledVector(n, 3.6) : up(mid, 5), m = lead();
  body.position.copy(base);
  [first, mid, last].forEach((q, i) => g.add(wire([under(q), up(q, 0.8), base.clone().addScaledVector(along, (i - 1) * 1.27)], 0.28, m)));
  g.add(body);
  return g;
}
/** ფეხები კორპუსის წინაა, ამიტომ სამივე ხვრელი ყოველთვის ჩანს. */
function pot(a: V3, w: V3, b: V3) {
  const g = new THREE.Group(), body = new THREE.Group(), knob = new THREE.Group(), along = b.clone().sub(a).normalize(), /* კორპუსი ფეხების ერთ მხარესაა: შემობრუნებული პოტენციომეტრი მეორე მხარეს იყურება */ n = Y.clone().cross(along); body.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(along, Y.clone(), n.clone().negate()));
  const side = Math.sign(along.clone().cross(Y).dot(n)) || 1;
  const cap = mesh(cyl(3.6, 3), mat('#f0f0ec', 0.5)), mark = mesh(box(0.8, 0.2, 3.2), mat('#c62f2f'));
  mark.position.set(0, 1.55, -1.7); knob.add(cap, mark); knob.position.y = 6.6;
  const base = mesh(box(9.5, 4.6, 9.6), mat('#2b62ad', 0.5)); base.position.y = 2.7;
  body.add(base, knob); body.position.copy(up(w, 0.2)).addScaledVector(n, 7);
  const m = lead();
  for (const q of [a, w, b]) g.add(wire([under(q), up(q, 1.2), up(q, 1.2).addScaledVector(n, 2.4)], 0.32, m));
  g.add(body);
  g.userData.control = (x: number) => { knob.rotation.y = (0.5 - x) * 4.7 * -side; };
  return g;
}
function dip(a: V3, b: V3) {
  const g = new THREE.Group(), body = new THREE.Group(), c = a.clone().lerp(b, 0.5), d = b.clone().sub(a).normalize();
  const base = mesh(box(4.7, 4.5, 5.6), mat('#b3231f', 0.45)), slot = mesh(box(1.8, 0.1, 3.9), mat('#1d1e20')), knob = mesh(box(1.6, 1.4, 1.6), mat('#f3f3f0'));
  base.position.y = 2.6; slot.position.y = 4.87; knob.position.y = 5.3;
  body.add(base, slot, knob); body.position.copy(up(c, 0)); body.rotation.y = Math.atan2(d.x, d.z);
  for (const q of [a, b]) g.add(wire([under(q), up(q, 1.4), up(q, 1.4).lerp(up(c, 1.4), 0.4)], 0.36, lead()));
  g.add(body);
  g.userData.control = (x: number) => { knob.position.z = x ? -1.05 : 1.05; (knob.material as THREE.MeshStandardMaterial).color.set(x ? '#8fe0a5' : '#f3f3f0'); };
  return g;
}
function tact(pins: V3[]) {
  const g = new THREE.Group(), c = pins.reduce((s, q) => s.add(q), new THREE.Vector3()).multiplyScalar(1 / pins.length);
  const base = mesh(box(6, 3.4, 6), mat('#1d1e20')), plate = mesh(box(6, 0.4, 6), mat('#7f868a', 0.45, 0.6)), cap = mesh(cyl(1.75, 2), mat('#1d1e20', 0.4));
  base.position.copy(up(c, 2)); plate.position.copy(up(c, 3.9)); cap.position.copy(up(c, 4.9));
  for (const q of pins) g.add(leg(q, up(c, 1.6).lerp(up(q, 1.6), 0.6)));
  g.add(base, plate, cap);
  g.userData.control = (x: number) => { cap.position.y = H + (x ? 4.2 : 4.9); };
  return g;
}
export interface SupplyState { v: number; i: number; on: boolean; limiting: boolean }
/** სადენის გზა მოღუნვის წერტილებით; კუთხეები მომრგვალებულია. */
function bentPath(points: V3[], radius = 2.6) {
  const path = new THREE.CurvePath<V3>(); let from = points[0];
  for (let i = 1; i < points.length; i++) {
    const p = points[i], next = points[i + 1];
    if (!next) { if (from.distanceTo(p) > 1e-3) path.add(new THREE.LineCurve3(from, p)); break; }
    const a = from.clone().sub(p), b = next.clone().sub(p), r = Math.min(radius, a.length() * 0.49, b.length() * 0.49);
    if (r < 0.05) continue;
    const p1 = p.clone().addScaledVector(a.normalize(), r), p2 = p.clone().addScaledVector(b.normalize(), r);
    path.add(new THREE.LineCurve3(from, p1)); path.add(new THREE.QuadraticBezierCurve3(p1, p, p2)); from = p2;
  }
  return path;
}
const tube = (path: THREE.Curve<V3>, r: number, color: string, per = 0.7) => mesh(new THREE.TubeGeometry(path, Math.min(400, Math.max(24, Math.ceil(path.getLength() / per))), r, 8), mat(color, 0.45));
const lay = (q: Point, y: number) => new THREE.Vector3(q[0], H + y, q[1]);

/** დაფის მარჯვნივ მდგომ წყაროს მომჭერები სარკისებურად აქვს, რომ პლიუსი დაფასთან ახლოს იყოს და სადენები არ გადაიკვეთოს. */
const facing = (x: number) => (x > edge + 3.7 ? -1 : 1);
/** დაფის მარჯვენა კიდე; მოწყობილობის სადენები მის გარშემო გადის. */
let edge = rightOf('half');
/** წყაროს სადენი მომჭერიდან ხვრელამდე. მონიშვნისთვის და მოღუნვისთვის ახსოვს, რომელ კონტაქტს ეკუთვნის. */
function cord(g: THREE.Group, p: Part, pin: string, from: V3, out: V3, color: string) {
  (g.userData.posts ??= {})[pin] = [out.x, out.z] satisfies Point;
  if (!p.board[pin]?.length) return;
  const to = at(p.board[pin][0]), via = p.via?.[pin] ?? [], peak = up(to, 7 + from.distanceTo(to) * 0.06);
  // დაფის გვერდით მდგომი წყაროდან სადენი სწორი კუთხით გადის; უკანა ზოლისკენ ის დაფასა და წყაროს შორის მიუყვება
  const beside = (from.x < LEFT - 3.7 || from.x > edge + 3.7) && Math.abs(p.at?.[1] ?? 0) < 40, rim = (out: number) => (from.x < 0 ? LEFT - out : edge + out), P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), front = from.z + (pin === '-' ? 5 : 2.5), gap = rim(pin === '-' ? 2.35 : 4.75);
  // ჯერ მაგიდაზე მიდის, შემდეგ კი დაფის კიდესთან ადის; ზედხედში მოწყობილობის ზედაპირს მიუყვება
  const low = from.y > 8 ? from.y : 1.6, brink = rim(2.75);
  // ორი ხელსაწყოს შემთხვევაში უკანას სადენი წინას არ გადაუვლის
  const tidy = to.z > from.z + 1.5 && (p.at?.[1] ?? 0) >= 0 ? [P(from.x, low, to.z), P(brink, low, to.z), P(brink, H + 4, to.z)] : [P(from.x, low, front), P(gap, low, front), P(gap, H + 4, to.z)];
  const path = via.length ? bentPath([from, out, ...via.map((q) => lay(q, 4)), up(to, 4), under(to)]) : beside ? bentPath([from, ...tidy, up(to, 4), under(to)]) : new THREE.CatmullRomCurve3([from, out, out.clone().lerp(peak, 0.6), peak, up(to, 1), under(to)], false, 'catmullrom', 0.35);
  const m = tube(path, 0.75, color, 1); m.userData.pin = pin; g.add(m);
}
const RED = '#c62f2f', BLACK = '#22262b';
/** ხელსაწყოს კორპუსი ეკრანით. ზედხედში წინა პანელი ზემოთ იყურება. */
function bench(p: Part, pose: Pose, size: [number, number], knobs: [number, number][], paint: (q: CanvasRenderingContext2D, s: SupplyState) => void) {
  const g = new THREE.Group(), body = new THREE.Group(), [WX, HY] = size, DZ = 24, [x0, z0] = p.at ?? HOME;
  const shell = mesh(box(WX, HY, DZ), mat('#dfe3e1', 0.55)), panel = mesh(box(WX - 2, HY - 2, 0.8), mat('#2c3533', 0.6)); shell.position.z = -DZ / 2; panel.position.z = 0.4;
  const c = document.createElement('canvas'); c.width = 544; c.height = 360;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const screen = mesh(new THREE.PlaneGeometry(32, 21.2), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); screen.position.set(0, HY / 2 - 13.5, 0.85);
  const draw = (s: SupplyState) => { const q = c.getContext('2d')!; q.fillStyle = '#0b1311'; q.fillRect(0, 0, 544, 360); q.textBaseline = 'middle'; paint(q, s); t.needsUpdate = true; };
  draw({ v: p.params.voltage ?? 0, i: 0, on: false, limiting: false });
  body.add(shell, panel, screen);
  for (const [x, share] of knobs) { const k = new THREE.Group(), b = mesh(cyl(4.2, 4.5), mat('#c9cfcc', 0.4, 0.3)), m = mesh(box(0.8, 0.3, 3.4), mat(RED)); m.position.set(0, 2.3, -1.9); k.add(b, m); k.rotation.order = 'ZXY'; k.rotation.x = Math.PI / 2; k.rotation.y = (0.5 - share) * 4.7; k.position.set(x, 16 - HY / 2, 3); body.add(k); }
  const posts: Record<string, V3> = {};
  for (const [pin, x, color] of [['-', -9 * facing(x0), '#1d1f22'], ['+', 9 * facing(x0), RED]] as const) { const b = mesh(cyl(2.3, 5), mat(color, 0.45)); b.rotation.x = Math.PI / 2; b.position.set(x, 6 - HY / 2, 3); body.add(b); posts[pin] = new THREE.Vector3(x, 6 - HY / 2, 5.5); }
  if (pose === 'top') { body.rotation.x = -Math.PI / 2; body.position.set(x0, 6, z0); shell.scale.z = 0.24; shell.position.z = -2.9; } else body.position.set(x0, HY / 2, z0 + 4);
  g.add(body); body.updateMatrixWorld(true);
  for (const [pin, color] of [['-', BLACK], ['+', RED]] as const) { const from = posts[pin].clone().applyMatrix4(body.matrixWorld); cord(g, p, pin, from, from.clone().add(pose === 'top' ? new THREE.Vector3(1, 3, 6) : new THREE.Vector3(2, -2, 12)), color); }
  g.userData.display = draw;
  return g;
}
const lamp = (q: CanvasRenderingContext2D, x: number, text: string, on: boolean, color: string) => { q.fillStyle = on ? color : '#2a3633'; q.beginPath(); q.roundRect(x, 282, 116, 56, 10); q.fill(); q.fillStyle = on ? '#0b1311' : '#6f827c'; q.textAlign = 'center'; q.font = '700 38px sans-serif'; q.fillText(text, x + 58, 312); };
const supply = (p: Part, pose: Pose) => bench(p, pose, [38, 46], [[-9, p.params.voltage / 30], [9, p.params.current / 3]], (q, s) => {
  const row = (y: number, text: string, unit: string, color: string) => { q.fillStyle = color; q.textAlign = 'right'; q.font = '700 112px ui-monospace, Consolas, "DejaVu Sans Mono", monospace'; q.fillText(text, 440, y); q.font = '600 62px sans-serif'; q.textAlign = 'left'; q.fillText(unit, 460, y + 8); };
  row(80, s.v.toFixed(2), 'V', s.on ? '#ff5a45' : '#8d3a30'); row(200, s.i.toFixed(3), 'A', s.on ? '#5fe08d' : '#357a4e');
  lamp(q, 28, 'CV', s.on && !s.limiting, '#5fe08d'); lamp(q, 156, 'CC', s.on && s.limiting, '#ffb13d'); q.fillStyle = '#9fb3ac'; q.textAlign = 'right'; q.font = '500 34px sans-serif'; q.fillText(`max ${Number(p.params.current.toPrecision(3))} A`, 520, 312);
});
const generator = (p: Part, pose: Pose) => bench(p, pose, [38, 46], [[-9, Math.log10(p.params.frequency / 0.1) / 6], [9, p.params.amplitude / 10]], (q, s) => {
  const { shape, frequency: f, amplitude, offset, duty } = p.params, c = s.on ? '#5fd0ff' : '#33708a', mid = 105, k = 70;
  q.strokeStyle = '#1d322d'; q.lineWidth = 3; q.beginPath(); q.moveTo(24, mid); q.lineTo(520, mid); q.stroke();
  q.strokeStyle = c; q.lineWidth = 9; q.lineJoin = 'round'; q.beginPath(); for (let x = 0; x <= 480; x += 2) q.lineTo(32 + x, mid - k * waveAt({ shape, f: 1, amp: amplitude ? 1 : 0, duty }, x / 240)); q.stroke();
  q.fillStyle = c; q.textAlign = 'left'; q.font = '700 72px ui-monospace, Consolas, "DejaVu Sans Mono", monospace'; q.fillText(eng(f, 'Hz'), 30, 236);
  q.fillStyle = '#9fb3ac'; q.font = '600 40px sans-serif'; q.fillText(`${eng(amplitude, 'V')}${offset ? `   ${offset > 0 ? '+' : '−'}${eng(Math.abs(offset), 'V')}` : ''}`, 30, 318);
});
/** ელემენტები და ბატარეები მაგიდაზე დევს, ნამდვილი ზომით. */
function cells(p: Part) {
  const g = new THREE.Group(), [x, z] = p.at ?? HOME, base = new THREE.Group(); base.position.set(x, 0, z); g.add(base);
  const steel = () => mat('#d5d8da', 0.25, 0.9), ends: Record<'+' | '-', V3> = { '+': new THREE.Vector3(), '-': new THREE.Vector3() };
  const print = (w: number, h: number, bg: string, fg: string, lines: [string, number, number][]) => mesh(new THREE.PlaneGeometry(w, h).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ roughness: 0.45, map: texture(Math.round(w * 14), Math.round(h * 14), (q) => { q.fillStyle = bg; q.fillRect(0, 0, w * 14, h * 14); q.fillStyle = fg; q.textAlign = 'center'; q.textBaseline = 'middle'; for (const [text, y, px] of lines) { q.font = `700 ${px}px sans-serif`; q.fillText(text, w * 7, y * h * 14); } }) }));
  /** ცილინდრული ელემენტი z ღერძის გასწვრივ; პლიუსი dir მხარესაა. */
  const round = (cx: number, r: number, len: number, dir: 1 | -1, body: string, cap: string, name: string) => {
    const c = new THREE.Group(), main = mesh(cyl(r, len * 0.72, 36), mat(body, 0.35, 0.2)), top = mesh(cyl(r, len * 0.28, 36), mat(cap, 0.3, 0.6)), nub = mesh(cyl(r * 0.36, 1.6), steel());
    main.position.y = -len * 0.14; top.position.y = len * 0.36; nub.position.y = len / 2 + 0.7; c.add(main, top, nub);
    c.rotation.x = (dir * Math.PI) / 2; c.position.set(cx, r + 1.6, 0);
    const tag = print(r * 1.1, len * 0.5, body, '#f4f4f2', [['+', dir > 0 ? 0.9 : 0.1, r * 9], [name, 0.42, r * 4.6], ['−', dir > 0 ? 0.08 : 0.92, r * 9]]); tag.position.set(cx, 2 * r + 1.7, -dir * len * 0.1); base.add(c, tag);
  };
  const tray = (w: number, d: number) => { const b = mesh(box(w, 5, d), mat('#23272a', 0.7)); b.position.y = 2.5; base.add(b); for (const s of [-1, 1]) { const e = mesh(box(w, 11, 1.8), mat('#23272a', 0.7)); e.position.set(0, 5.5, s * (d / 2 - 0.9)); base.add(e); } };
  let color: [string, string] = [RED, BLACK];
  if (p.def === 'cell-aa') {
    const n = p.params.count, w = n * 15.4 + 3; tray(w, 58);
    for (let i = 0; i < n; i++) round((i - (n - 1) / 2) * 15.4 * facing(x), 7.1, 50, i % 2 ? 1 : -1, '#2a2d31', '#c98b3c', 'AA');
    ends['-'].set((-w / 2 + 3) * facing(x), 6, 29); ends['+'].set((w / 2 - 3) * facing(x), 6, 29);
  } else if (p.def === 'cell-liion') { tray(22, 75); round(0, 9.2, 65, -1, '#2f7d5b', '#3f9a72', '18650'); ends['-'].set(-6 * facing(x), 6, 37.5); ends['+'].set(6 * facing(x), 6, 37.5); }
  else if (p.def === 'battery-9v') {
    const b = mesh(box(26.5, 17, 46), mat('#23272a', 0.4)), band2 = mesh(box(26.6, 17.1, 12), mat('#c98b3c', 0.3, 0.5)), clip = mesh(box(24, 13, 3), mat('#17181a', 0.7)); b.position.y = band2.position.y = clip.position.y = 8.6; band2.position.z = 17.1; clip.position.z = 26.2;
    const tag = print(22, 26, '#23272a', '#f4f4f2', [['9 V', 0.5, 120]]); tag.position.set(0, 17.2, -4); base.add(b, band2, clip, tag);
    for (const [q, dx] of [['−', -6.5], ['+', 6.5]] as const) { const t = print(6, 6, '#c98b3c', '#17181a', [[q, 0.5, 80]]); t.position.set(dx * facing(x), 17.25, 17); base.add(t); }
    ends['-'].set(-6.5 * facing(x), 9, 28); ends['+'].set(6.5 * facing(x), 9, 28);
  } else {
    const hold = mesh(box(23, 3, 23), mat('#23272a', 0.7)), coin = mesh(cyl(10, 3.2, 48), steel()); hold.position.y = 1.5; coin.position.y = 4.4;
    const tag = print(11, 11, '#cfd3d6', '#3a4044', [['+', 0.3, 80], ['CR2032', 0.68, 34]]); tag.position.y = 6.1; const strap = mesh(box(4, 0.5, 9), steel()); strap.position.set(6, 6.4, 8);
    base.add(hold, coin, tag, strap); ends['-'].set(-6 * facing(x), 3, 11.5); ends['+'].set(6 * facing(x), 4, 11.5);
  }
  base.updateMatrixWorld(true);
  for (const [pin, c] of [['-', color[1]], ['+', color[0]]] as const) { const from = ends[pin].applyMatrix4(base.matrixWorld); cord(g, p, pin, from, from.clone().add(new THREE.Vector3(0, 1, 5)), c); }
  return g;
}
/** DIP რელე. ხუფზე დახატული სქემა აჩვენებს, რომელ მხარეს დგას კონტაქტი. */
function relay(p: Part) {
  const g = new THREE.Group(), body = new THREE.Group(), h = (k: string) => at(p.board[k][0]), a1 = h('A1'), all = ['A1', 'C1', 'NC1', 'NO1', 'A2', 'C2', 'NC2', 'NO2'].map(h);
  const along = h('NO1').sub(a1).normalize(), across = h('A2').sub(a1).normalize(), mid = h('NO1').lerp(h('A2'), 0.5);
  const shell = mesh(box(20.5, 9.5, 5.6), mat('#2b5673', 0.4)); shell.position.y = 5.6; body.add(shell);
  const c = document.createElement('canvas'); c.width = 820; c.height = 224; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  let last = -1;
  const draw = (on: number) => {
    if (on === last) return; last = on;
    const q = c.getContext('2d')!, X = (n: number) => 54 + n * 101.6; q.fillStyle = '#2b5673'; q.fillRect(0, 0, 820, 224); q.lineWidth = 9; q.lineCap = 'round'; q.strokeStyle = '#f1f5f6';
    const line = (...v: number[]) => { q.beginPath(); for (let i = 0; i < v.length; i += 2) q.lineTo(v[i], v[i + 1]); q.stroke(); };
    line(X(0), 6, X(0), 62); line(X(0), 218, X(0), 162); q.fillStyle = on ? '#ff9d2e' : '#2b5673'; q.fillRect(X(0) - 34, 62, 68, 100); q.strokeRect(X(0) - 34, 62, 68, 100);
    for (const s of [1, -1]) { const y = (v: number) => (s > 0 ? 224 - v : v); line(X(3), y(6), X(3), y(34)); line(X(5), y(6), X(5), y(40)); line(X(7), y(6), X(7), y(40)); q.strokeStyle = on ? '#ffb14d' : '#f1f5f6'; line(X(3), y(34), X(3), y(74), on ? X(6.9) : X(4.95), on ? y(52) : y(52)); q.strokeStyle = '#f1f5f6'; }
    t.needsUpdate = true;
  };
  draw(0);
  const lid = mesh(new THREE.PlaneGeometry(20.4, 5.5).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 })); lid.position.y = 10.37; body.add(lid);
  // ტექსტურის ქვედა კიდე პირველი რიგის ფეხებისკენაა
  body.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(along, Y.clone(), across.clone().negate())); body.position.copy(up(mid, 0));
  for (const q of all) g.add(wire([under(q), up(q, 1.6), up(q, 1.6).lerp(up(mid, 1.6).add(q.clone().sub(mid).projectOnVector(along)), 0.35)], 0.34, lead()));
  g.add(body); g.userData.control = draw;
  return g;
}

/** DIP-8 კორპუსი: ღარი და წერტილი პირველი ფეხის მხარესაა. */
function chip(p: Part, name: string) {
  const g = new THREE.Group(), body = new THREE.Group(), h = (k: string) => at(p.board[k][0]), o = h('OUT'), along = h('V-').sub(o).normalize(), across = h('V+').sub(o), mid = h('V-').lerp(h('V+'), 0.5);
  const t = texture(360, 240, (c) => { c.fillStyle = '#1d1e20'; c.fillRect(0, 0, 360, 240); c.fillStyle = '#d9dcdf'; c.font = '600 74px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(name, 196, 120); c.beginPath(); c.arc(40, 196, 15, 0, 7); c.fill(); c.fillStyle = '#4a4d51'; c.beginPath(); c.arc(0, 120, 30, 0, 7); c.fill(); });
  const shell = mesh(box(9.6, 3.4, 6.35), mat('#1d1e20', 0.45)); shell.position.y = 2.6; body.add(shell);
  const lid = mesh(new THREE.PlaneGeometry(9.5, 6.25).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 })); lid.position.y = 4.32; body.add(lid);
  body.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(along, Y.clone(), across.clone().normalize().negate())); body.position.copy(up(mid, 0)); g.add(body);
  for (const q of ['OUT', 'IN-', 'IN+', 'V-'].map(h)) for (const [a, k] of [[q, 1], [q.clone().add(across), -1]] as const) g.add(wire([under(a), up(a, 2.4), up(a, 2.6).addScaledVector(across.clone().normalize(), 0.9 * k)], 0.34, lead()));
  return g;
}

/** ნებისმიერი ზომის DIP კორპუსი: 8, 14, 16 ან 20 ფეხი. */
function dipChip(p: Part) {
  const pins = defOf(p.def).pins, n = pins.length, h = (k: number) => at(p.board[pins[k - 1].id][0]), g = new THREE.Group(), body = new THREE.Group(), one = h(1), end = h(n / 2), along = end.clone().sub(one).normalize(), across = h(n).sub(one).normalize(), mid = end.clone().lerp(h(n), 0.5), L = (n / 2) * 2.54 - 0.5, W = Math.round(L * 38);
  const t = texture(W, 240, (c) => { c.fillStyle = '#1d1e20'; c.fillRect(0, 0, W, 240); c.fillStyle = '#d9dcdf'; c.font = '600 74px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(defOf(p.def).valueText(p.params), W / 2 + 14, 120, W - 80); c.beginPath(); c.arc(40, 196, 15, 0, 7); c.fill(); c.fillStyle = '#4a4d51'; c.beginPath(); c.arc(0, 120, 30, 0, 7); c.fill(); });
  const shell = mesh(box(L, 3.4, 6.35), mat('#1d1e20', 0.45)); shell.position.y = 2.6; body.add(shell);
  const lid = mesh(new THREE.PlaneGeometry(L - 0.1, 6.25).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 })); lid.position.y = 4.32; body.add(lid);
  body.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(along, Y.clone(), across.clone().negate())); body.position.copy(up(mid, 0)); g.add(body);
  for (let k = 1; k <= n; k++) { const q = h(k), side = k <= n / 2 ? 1 : -1; g.add(wire([under(q), up(q, 2.4), up(q, 2.6).addScaledVector(across, 0.9 * side)], 0.34, lead())); }
  return g;
}

/** ნივთი, რომლის სადენებიც დაფაში ირთვება: სენსორი ქოთანში, ტივტივა და ტუმბო ჭიქაში. */
function remote(p: Part, size?: BoardSize) {
  const g = new THREE.Group(), body = new THREE.Group(), [x, z] = Object.values(p.board).flat().length || p.at ? remoteSpot(p, size) : [0, 0], pins = p.def === 'soil' ? ['GND', 'VCC', 'AOUT'] : p.def === 'float' ? ['1', '2'] : ['+', '-'], colors = p.def === 'soil' ? [BLACK, RED, '#e0a11b'] : p.def === 'float' ? [BLACK, '#3b9a55'] : [RED, BLACK]; body.position.set(x, 0, z); g.add(body); let ends: [number, number, number][];
  if (p.def === 'soil') {
    const q = flowerpot(), s = soil(), turn = new THREE.Group(); s.rotation.z = Math.PI / 2; turn.add(s); turn.rotation.y = Math.PI / 2; turn.position.set(8, q.top - 12, 8); body.add(q.g, turn); g.userData.control = q.wet; ends = [-2, 0, 2].map((k) => [x + 8 + k, q.top + 35, z + 13]);
    g.add(tubes(ends.map(([a, b, c]) => [[a, b - 1.5, c - 1.5], [a, b + 6, c + 3], [a, b + 2, c + 15], [a, q.top + 9, z + 42], [a, 38, z + 44]]), colors)); ends = ends.map(([a]) => [a, 38, z + 44]);
  } else if (p.def === 'float') {
    const q = beaker(29, 92), f = float(0), [stem, ball] = [f, f.children.find((o) => o.userData.ball)!]; stem.position.set(8, 14, 0); body.add(f, q.g, clip(8, 92, 29)); ends = [0, 1].map((k) => [x + 22 + k * 2, 72, z + 5 + k]);
    g.userData.control = (v: number) => { const y = q.level(v); ball.position.y = 2 + Math.min(14, Math.max(0, y - 14 - 11)); };
    g.add(tubes(ends.map(([a, b, c]) => [[a, b, c], [a + 1, 88, c + 2], [a + 2, 97, c + 8], [a + 2, 88, z + 25], [a + 1, 60, z + 29]]), colors)); ends = ends.map(([a]) => [a + 1, 60, z + 29]);
  } else {
    const q = beaker(38, 84), m = pump(false); m.position.set(-4, 3, 4); const y = q.level(0.66); body.add(m, q.g); const hose = new THREE.MeshPhysicalMaterial({ color: '#dceff6', roughness: 0.12, transparent: true, opacity: 0.6 }); body.add(line([[16, 34, 4], [16, 60, 4], [14, 96, 2], [0, 108, -4], [-16, 104, -8], [-20, 96, -9]], 3.4, hose));
    const wet = new THREE.MeshPhysicalMaterial({ color: '#7cc8f0', roughness: 0.03, transparent: true, opacity: 0.75 }), jet = mesh(cyl(2, 1, 20).translate(0, -0.5, 0), wet), ring = mesh(new THREE.TorusGeometry(5, 0.5, 8, 40).rotateX(Math.PI / 2), wet); jet.position.set(-20.5, 95, -9); ring.position.set(-20.5, y + 0.3, -9); body.add(jet, ring); for (const o of [jet, ring]) { o.visible = false; o.userData.mark = true; }
    g.userData.glow = (k: number) => { jet.visible = ring.visible = k > 0.12; const s = Math.min(1.25, k); jet.scale.set(0.4 + 0.7 * s, 95 - y, 0.4 + 0.7 * s); const t = (performance.now() / 420) % 1; ring.scale.setScalar(0.5 + 1.4 * t); ring.material.opacity = 0.7 * (1 - t); }; ends = [0, 1].map((k) => [x - 20, 15 + 3, z + 4 + 1.4 - k * 2.8]);
    g.add(tubes(ends.map(([a, b, c], k) => [[a, b, c], [x - 30, b + 8, c], [x - 33, 60, c + 6], [x - 32, 86, c + 14], [x - 29 + k * 2, 91, z + 26], [x - 27 + k * 2, 84, z + 31]]), colors)); ends = [0, 1].map((k) => [x - 27 + k * 2, 84, z + 31]);
  }
  body.traverse((o) => { o.userData.body = true; }); const on = pins.flatMap((k) => (p.board[k]?.length ? [at(p.board[k][0])] : []));
  if (on.length === pins.length) g.add(plugs(on, ends, colors, (a, b) => [[a.x + (b[0] - a.x) * 0.12, a.y + 22, a.z - 9], [a.x + (b[0] - a.x) * 0.45, 24, (a.z + b[2]) / 2 - 4], [b[0], Math.max(24, b[1] - 30), b[2] + 7], [b[0], b[1] - 4, b[2] + 1]])); return g;
}
/** HC-SR04 სახაზავზე: სენსორი მარჯვნივ იყურება, თეთრი ფირფიტა კი მის წინ გადაადგილდება. */
function ranging(p: Part, size?: BoardSize) {
  const g = new THREE.Group(), body = new THREE.Group(), [x, z] = Object.values(p.board).flat().length || p.at ? remoteSpot(p, size) : [0, 0], colors = [RED, '#2f8f45', '#e0a11b', BLACK], pins = ['VCC', 'TRIG', 'ECHO', 'GND'], MID = 23, ZERO = 12.6, wood = mat('#c9a06c', 0.7); body.position.set(x, 0, z); g.add(body);
  const s = sonar(); s.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), Y.clone())); s.position.y = MID; body.add(s);
  const rule = print(226, 30, 10, (c, X, Z) => { c.fillStyle = '#e9cf9c'; c.fillRect(0, 0, 2260, 300); c.strokeStyle = c.fillStyle = '#4a3216'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 56px Arial'; for (let i = 0; i <= 200; i++) { const a = X(-113 + 13 + ZERO + i), l = i % 10 ? (i % 5 ? 4 : 6) : 9; c.lineWidth = i % 10 ? 2 : 4; c.beginPath(); c.moveTo(a, Z(15)); c.lineTo(a, Z(15 - l)); c.stroke(); if (i % 10 === 0) c.fillText(String(i / 10), a, Z(1.5)); } c.font = '600 46px "Noto Sans Georgian", "DejaVu Sans", sans-serif'; c.fillText('სმ', X(-113 + 13 + ZERO + 5), Z(-8)); }); rule.position.set(100, 5.02, 0); body.add(mesh(box(227, 5, 31).translate(100, 2.5, 0), wood), rule);
  body.add(mesh(box(5, 10, 34).translate(-2.4, 9.5, 0), wood), mesh(box(4, 3.4, 34).translate(2.9, 6.6, 0), wood));
  const plate = new THREE.Group(), white = mat('#f4f5f2', 0.6); plate.add(mesh(box(3, 62, 58).translate(1.5, 39, 0), white), mesh(box(16, 4, 40).translate(8, 7.2, 0), wood), mesh(box(9, 18, 4).translate(7, 17, 0), wood)); body.add(plate); g.userData.control = (cm: number) => { plate.visible = cm <= FAR; plate.position.x = ZERO + 10 * Math.min(cm, FAR); };
  // იმპულსი და ექო შენელებულად
  const waves = Array.from({ length: 6 }, (_, i) => { const m = new THREE.MeshBasicMaterial({ color: i < 3 ? '#ff8a00' : '#1c8fd6', transparent: true, depthWrite: false, side: THREE.DoubleSide }), o = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 6, 30, 0.9).rotateX(Math.PI / 2).rotateY(0.45), m); o.visible = false; o.userData.mark = true; body.add(o); return o; });
  g.userData.glow = (on: number) => { const far = plate.visible ? plate.position.x - ZERO : 200, t = (performance.now() / 1100) % 1; waves.forEach((o, i) => { const back = i > 2, q = t * 2 - (i % 3) * 0.16 - (back ? 1 : 0), r = q * far; o.visible = on > 0 && q > 0.03 && q < 1 && (!back || plate.visible); if (!o.visible) return; const R = 7 + 0.34 * Math.min(r, 90); o.scale.set(R, 9, R); o.rotation.y = back ? Math.PI : 0; o.position.set(back ? ZERO + far - r + R * 0.9 : ZERO + r - R * 0.9, MID, back ? 13 : -13); (o.material as THREE.MeshBasicMaterial).opacity = 0.9 * (1 - q * 0.55) * (back ? 0.85 : 1); }); };
  body.traverse((o) => { o.userData.body = true; }); const top = MID + 18, ends = pins.map((_, i): [number, number, number] => [x - 1.4, top + 7, z + (i - 1.5) * 2.54]), on = pins.flatMap((k) => (p.board[k]?.length ? [at(p.board[k][0])] : [])); for (const [a, b, c] of ends) g.add(mesh(box(2.46, 14, 2.46).translate(a, b - 7, c), mat('#1b1d20', 0.5)));
  const out = ends.map(([a, b, c], i): [number, number, number] => [a + (i - 1.5) * 0.8 - 3, b - 12, c + 32 - i * 0.6]); g.add(tubes(ends.map(([a, b, c], i) => [[a, b, c], [a, b + 5, c + 0.6], [a - 1 + (i - 1.5) * 0.4, b + 7 + (3 - i) * 0.9, c + 12], [out[i][0], b - 1, c + 26], out[i]]), colors));
  if (on.length === pins.length) g.add(plugs(on, out, colors, (a, b) => [[a.x + (b[0] - a.x) * 0.1, a.y + 22, a.z - 8], [a.x + (b[0] - a.x) * 0.5, 24, (a.z + b[2]) / 2 - 3], [b[0], Math.max(22, b[1] - 14), b[2] + 7], [b[0], b[1] - 3, b[2] + 1]])); return g;
}
/** სერვოძრავა ხის სადგამზე: ღერძის ირგვლივ გრადუსების სკალაა. */
function steering(p: Part, size?: BoardSize) {
  const g = new THREE.Group(), body = new THREE.Group(), [x, z] = Object.values(p.board).flat().length || p.at ? remoteSpot(p, size) : [0, 0], colors = ['#7a4a2a', RED, '#ee8a1d'], pins = ['GND', 'VCC', 'SIG'], wood = mat('#c9a06c', 0.7), TOP = 25.4; body.position.set(x, 0, z); g.add(body);
  const s = servo(); s.position.set(0, 4, 2); body.add(solid(box(74, 4, 34), wood, 0, 2, 0), s); for (const q of [-1, 1]) body.add(solid(box(4, TOP - 4, 26), wood, q * 31, 4 + (TOP - 4) / 2, -1));
  const R = 37, half = new THREE.Shape(); half.moveTo(R, -9); half.lineTo(R, 0); half.absarc(0, 0, R, 0, Math.PI); half.lineTo(-R, -9); half.closePath(); const hole = new THREE.Path(); hole.moveTo(7, -7); hole.lineTo(7, 7); hole.lineTo(-19, 7); hole.lineTo(-19, -7); hole.closePath(); half.holes.push(hole); body.add(solid(sheet(half, 1.6), mat('#f4f5f2', 0.5), 0, TOP, 2));
  const face = print(78, 78, 16, (c, X, Z) => { c.strokeStyle = c.fillStyle = '#1e2b27'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (let d = 0; d <= 180; d += 5) { const a = (d * Math.PI) / 180, big = d % 45 === 0, l = big ? 6 : d % 15 ? 2.6 : 4.2; c.lineWidth = big ? 9 : 5; c.beginPath(); c.moveTo(X(Math.cos(a) * 35.6), Z(-Math.sin(a) * 35.6)); c.lineTo(X(Math.cos(a) * (35.6 - l)), Z(-Math.sin(a) * (35.6 - l))); c.stroke(); } c.font = '700 74px Arial'; for (const d of [0, 45, 90, 135, 180]) { const a = (d * Math.PI) / 180, r = 25.4; c.fillText(`${d}`, X(Math.cos(a) * r), Z(-Math.sin(a) * r + (d % 180 ? 0 : 4.4))); } }); face.position.set(0, TOP + 1.63, 2); body.add(face);
  const arm = s.userData.arm as THREE.Group, tip = solid(box(11, 0.9, 1.5), mat('#d4322a', 0.4), 26, 0.8, 0); arm.add(tip); g.userData.glow = (k: number) => { if (k > 0) s.userData.turn(k * 180); };
  body.traverse((o) => { o.userData.body = true; }); const from = pins.map((_, i): [number, number, number] => [x - 18.6, 7.4, z + 2 + (i - 1) * 1.45]), ends = pins.map((_, i): [number, number, number] => [x - 23 + (i - 1) * 1.5, 12, z + 28 - i * 0.3]);
  g.add(tubes(from.map(([a, b, c], i) => [[a, b, c], [a - 3 - i * 0.2, b, c + 0.6], [a - 5 + (i - 1) * 1.2, b + 0.6, c + 9], [ends[i][0], 9, z + 19], ends[i]]), colors)); const on = pins.flatMap((k) => (p.board[k]?.length ? [at(p.board[k][0])] : []));
  if (on.length === pins.length) g.add(plugs(on, ends, colors, (a, b) => [[a.x + (b[0] - a.x) * 0.1, a.y + 20, a.z - 7], [a.x + (b[0] - a.x) * 0.55, 19, (a.z + b[2]) / 2 - 2], [b[0], 15, b[2] + 6]])); return g;
}
/** OLED მოდული ფეხებით დაფაში: პლატა ხვრელების ზემოთ ბრტყლად დგას. */
function screen(p: Part) {
  const g = new THREE.Group(), m = oled(p.params.color), a = at(p.board.GND[0]), b = at(p.board.SDA[0]), along = b.clone().sub(a).normalize(); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(along, Y.clone(), along.clone().cross(Y))); m.position.copy(up(a.clone().lerp(b, 0.5), 2.7)); g.add(m); g.userData.screen = m.userData.screen; return g;
}

/** ნიშანი ხვრელზე: რომელი ფეხი სად ზის. */
const marks: Record<string, Record<string, [string, string]>> = {
  supply: { '+': ['+', '#c62f2f'], '-': ['−', '#22262b'] }, led: { A: ['+', '#c62f2f'], K: ['−', '#22262b'] }, zener: { A: ['A', '#22262b'], K: ['K', '#c62f2f'] }, njfet: { D: ['D', '#2b4c7e'], S: ['S', '#2b4c7e'], G: ['G', '#7a4a12'] },
  ...Object.fromEntries(['opamp', 'comparator'].map((k) => [k, { OUT: ['O', '#2f8f45'], 'IN-': ['−', '#2b4c7e'], 'IN+': ['+', '#7a4a12'], 'V-': ['V−', '#22262b'], 'V+': ['V+', '#c62f2f'] }])), diode: { A: ['+', '#c62f2f'], K: ['−', '#22262b'] }, photodiode: { A: ['+', '#c62f2f'], K: ['−', '#22262b'] }, microphone: { '+': ['+', '#c62f2f'], '-': ['−', '#22262b'] }, 'capacitor-pol': { '+': ['+', '#c62f2f'], '-': ['−', '#22262b'] },
  npn: { E: ['E', '#2b4c7e'], B: ['B', '#7a4a12'], C: ['C', '#2b4c7e'] }, pnp: { E: ['E', '#2b4c7e'], B: ['B', '#7a4a12'], C: ['C', '#2b4c7e'] }, nmos: { S: ['S', '#2b4c7e'], G: ['G', '#7a4a12'], D: ['D', '#2b4c7e'] },
  sevenseg: { ...Object.fromEntries(['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((s) => [s, [s, '#2b4c7e']])), dp: ['.', '#2b4c7e'], COM: ['C', '#22262b'] } as Record<string, [string, string]>,
  digit4: { ...Object.fromEntries(['a', 'b', 'c', 'd', 'e', 'f', 'g'].map((s) => [s, [s, '#2b4c7e']])), dp: ['.', '#2b4c7e'], ...Object.fromEntries(DIGITS.map((d, i) => [d, [String(i + 1), '#22262b']])) } as Record<string, [string, string]>,
  relay: { A1: ['', '#7a4a12'], A2: ['', '#7a4a12'], C1: ['C', '#2b4c7e'], C2: ['C', '#2b4c7e'], NO1: ['NO', '#2f8f45'], NO2: ['NO', '#2f8f45'], NC1: ['NC', '#7a3f98'], NC2: ['NC', '#7a3f98'] },
  potentiometer: { 1: ['1', '#2b4c7e'], W: ['W', '#7a4a12'], 2: ['2', '#2b4c7e'] },
};
const markMaps = new Map<string, THREE.Texture>();
function markTexture(text: string, color: string) {
  const key = text + color; let t = markMaps.get(key);
  if (!t) markMaps.set(key, (t = texture(96, 96, (g) => { g.beginPath(); g.arc(48, 48, 46, 0, 7); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(48, 48, 40, 0, 7); g.fillStyle = color; g.fill(); g.fillStyle = '#fff'; g.font = `700 ${text.length > 1 ? 44 : 62}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; if (text) g.fillText(text, 48, 51); })));
  return t;
}
function pinMarks(p: Part, pose: Pose) {
  const g = new THREE.Group();
  for (const [pin, list] of Object.entries(p.board)) for (const h of list) {
    const [text, color] = (defOf(p.def).box ? { VCC: ['+', '#c62f2f'], GND: ['−', '#22262b'], [defOf(p.def).pins[0].id]: ['1', '#2b4c7e'] } as Record<string, [string, string]> : isSource(p.def) ? marks.supply : marks[p.def])?.[pin] ?? ['', '#6d7a75'], four = p.def === 'digit4', seg = p.def === 'sevenseg', r = seg || four ? 1.05 : text ? 1.35 : 0.75;
    const m = mesh(new THREE.PlaneGeometry(2 * r, 2 * r).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: markTexture(text, color), transparent: true, depthTest: pose === 'angle', toneMapped: false }), at(h, 0.09));
    // ინდიკატორის ნიშნები კორპუსის კიდისკენაა გაწეული, რომ ციფრი არ დაიფაროს
    if (seg) m.position.add(at(p.board.g[0]).sub(at(p.board.e[0])).setLength('gfab'.includes(pin) || h === p.board.COM[1] ? 0.95 : -0.95));
    // ოთხციფრიანს ნიშნები კორპუსის გარეთ აქვს, ფეხის სვეტის პირველ თავისუფალ ხვრელთან
    if (four) m.position.add(at(p.board.D1[0]).sub(at(p.board.e[0])).setLength(['D1', 'D2', 'D3', 'a', 'f', 'b'].includes(pin) ? 3.05 : -3.05));
    m.renderOrder = 4; m.userData.mark = true; g.add(m);
  }
  return g;
}

export function makePart(p: Part, pose: Pose = 'angle', marked = true, size?: BoardSize): THREE.Group {
  edge = rightOf(size);
  const h = (pin: string, n = 0) => at(p.board[pin][n]);
  const g = ((): THREE.Group => {
    if (p.def === 'nano') return nano(p, size);
    if (defOf(p.def).box) return dipChip(p);
    switch (p.def) {
      case 'supply': return supply(p, pose);
      case 'generator': return generator(p, pose);
      case 'cell-aa': case 'cell-coin': case 'cell-liion': case 'battery-9v': return cells(p);
      case 'relay': return relay(p);
      case 'resistor': return resistor(p, h('1'), h('2'));
      case 'potentiometer': return pot(h('1'), h('W'), h('2'));
      case 'photoresistor': return photo(h('1'), h('2'), pose);
      case 'thermistor': return thermistor(h('1'), h('2'), pose);
      case 'lamp': return filament(h('1'), h('2'), pose);
      case 'speaker': return speaker(h('1'), h('2'), pose);
      case 'microphone': return microphone(h('+'), h('-'), pose);
      case 'photodiode': return photodiode(h('A'), h('K'), pose);
      case 'capacitor': return ceramic(h('1'), h('2'), pose);
      case 'capacitor-pol': return electrolytic(p, h('+'), h('-'), pose);
      case 'inductor': return inductor(h('1'), h('2'));
      case 'led': return led(p, h('A'), h('K'), pose);
      case 'sevenseg': return sevenseg(p);
      case 'digit4': return digit4(p);
      case 'soil': case 'float': case 'pump': return remote(p, size);
      case 'sonar': return ranging(p, size);
      case 'servo': return steering(p, size);
      case 'oled': return screen(p);
      case 'diode': return diode(h('A'), h('K'));
      case 'zener': return diode(h('A'), h('K'), '#c9b9a0');
      case 'njfet': return to92(h('D'), h('S'), h('G'), '2N5457', pose);
      case 'opamp': return chip(p, 'LM358');
      case 'comparator': return chip(p, 'LM393');
      case 'npn': return to92(h('E'), h('B'), h('C'), '2N3904', pose);
      case 'pnp': return to92(h('E'), h('B'), h('C'), '2N3906', pose);
      case 'nmos': return to92(h('S'), h('G'), h('D'), '2N7000', pose);
      case 'switch': return dip(h('1'), h('2'));
      case 'button': return tact([h('1'), h('1', 1), h('2'), h('2', 1)]);
      default: throw new Error(`3D მოდელი არ არსებობს: ${p.def}`);
    }
  })();
  if (marked) g.add(pinMarks(p, pose));
  return finish(g, p.uuid);
}
/** რა დგას დაფაზე: ყოველი კორპუსის ზედა წერტილი მოცემულ ადგილას და უკვე დადებული სადენების ღერძები. */
export class Clearance {
  private bodies: { o: THREE.Mesh; b: THREE.Box3; skip: THREE.Group }[] = []; private lines: THREE.Vector3[][] = []; private ray = new THREE.Raycaster();
  constructor(groups: THREE.Group[]) { for (const g of groups) { g.updateMatrixWorld(true); g.traverse((o) => { if (!(o instanceof THREE.Mesh) || o.userData.mark || o.userData.hull || o.userData.body || o.geometry.type === 'TubeGeometry') return; const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()); if (b.max.y > H + 0.6 && [s.x, s.y, s.z].sort((p, q) => p - q)[1] >= 1.2) this.bodies.push({ o, b, skip: g }); }); } }
  /** სად უნდა გაიაროს სადენის ღერძმა, რომ არაფერს შეეხოს. */
  over(x: number, z: number): number {
    let y = -Infinity; for (const { o, b } of this.bodies) { if (x < b.min.x - 0.9 || x > b.max.x + 0.9 || z < b.min.z - 0.9 || z > b.max.z + 0.9 || b.max.y + 0.9 < y) continue; for (const [u, v] of [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) { this.ray.set(new THREE.Vector3(x + u, 200, z + v), new THREE.Vector3(0, -1, 0)); const q = this.ray.intersectObject(o, false)[0]; if (q) y = Math.max(y, q.point.y + 0.95); } }
    return y;
  }
  wires(x: number, z: number, y: number): number { let r = -Infinity; for (const l of this.lines) for (const p of l) if (Math.abs(p.x - x) < 1.3 && Math.abs(p.z - z) < 1.3 && Math.hypot(p.x - x, p.z - z) < 1.3 && y < p.y + 1.32 && y > p.y - 1.32) r = Math.max(r, p.y + 1.34); return r; }
  /** მრუდი, რომელიც დაბრკოლებას ზემოდან უვლის. თუ დაბრკოლება არ არის, იგივე მრუდი ბრუნდება. */
  lift(c: THREE.Curve<THREE.Vector3>): THREE.Curve<THREE.Vector3> {
    const len = c.getLength(), n = Math.max(12, Math.min(160, Math.round(len / 0.7))), p = c.getSpacedPoints(n), far = (i: number) => Math.min(Math.hypot(p[i].x - p[0].x, p[i].z - p[0].z), Math.hypot(p[i].x - p[n].x, p[i].z - p[n].z));
    const need = p.map((q, i) => (far(i) < 1.1 ? -Infinity : Math.max(this.over(q.x, q.z), this.wires(q.x, q.z, q.y)))); let up = false; const y = p.map((q) => q.y);
    for (let i = 0; i <= n; i++) if (need[i] > p[i].y) { up = true; for (let k = 0; k <= n; k++) { const d = Math.max(0, Math.hypot(p[k].x - p[i].x, p[k].z - p[i].z) - 0.7); if (far(k) >= 0.35) y[k] = Math.max(y[k], need[i] - d * 1.5 - d * d * 0.25); } }
    const out = up ? new THREE.CatmullRomCurve3(p.map((q, i) => new THREE.Vector3(q.x, y[i], q.z)), false, 'centripetal') : c; this.lines.push((up ? out : c).getSpacedPoints(n).filter((q, i) => q.y > H && i > 1 && i < n - 1)); return out;
  }
}
/** open: სადენი ჯერ არ არის დასრულებული და ბოლო მოღუნვის წერტილთან ჩერდება. clear: რას უნდა გადაუაროს სადენმა. */
export function makeJumper(j: Jumper & { open?: boolean }, clear?: Clearance): THREE.Group {
  const a = at(j.from), b = at(j.to), h = 2.5 + a.distanceTo(b) * 0.16, m = mat(j.color, 0.45), g = new THREE.Group();
  const q = (t: number, y: number) => up(a, y).lerp(up(b, y), t);
  if (j.via?.length) {
    // სხვადასხვა სადენი ოდნავ სხვადასხვა სიმაღლეზე დევს, რომ გადაკვეთისას ერთმანეთში არ გაიაროს
    const y = 2 + ([...j.uuid].reduce((s, c) => s + c.charCodeAt(0), 0) % 4) * 0.75;
    const way = bentPath([under(a), up(a, y), ...j.via.map((v) => lay(v, y)), ...(j.open ? [] : [up(b, y), under(b)])]); g.add(tube(clear && !j.open ? clear.lift(way) : way, 0.62, j.color));
    return finish(g, j.uuid);
  }
  const curve = new THREE.CatmullRomCurve3([under(a), up(a, 1), q(0.12, h * 0.8), q(0.5, h), q(0.88, h * 0.8), up(b, 1), under(b)], false, 'catmullrom', 0.4);
  const way = clear && !j.open ? clear.lift(curve) : curve; g.add(mesh(new THREE.TubeGeometry(way, way === curve ? 36 : 90, 0.62, 8), m));
  return finish(g, j.uuid);
}
function finish(g: THREE.Group, uuid: string) {
  g.userData.uuid = uuid;
  g.traverse((o) => { if (o instanceof THREE.Mesh) o.castShadow = !o.userData.mark; });
  return g;
}
export function dispose(o: THREE.Object3D) {
  o.traverse((q) => {
    if (q instanceof THREE.Mesh || q instanceof THREE.Sprite) {
      q.geometry.dispose();
      for (const m of [q.material].flat() as THREE.MeshStandardMaterial[]) { if (!q.userData.mark) m.map?.dispose(); m.dispose(); }
    }
  });
}
/** გადამწვარი კომპონენტი შავდება. */
export function char(o: THREE.Object3D) {
  o.traverse((q) => { if (q instanceof THREE.Mesh && !q.userData.mark && !q.userData.hull && 'color' in q.material) { q.material.color.lerp(new THREE.Color('#141210'), 0.8); q.material.roughness = 0.95; } });
}

/** მონიშვნა: კომპონენტის გარშემო ნარინჯისფერი კონტური, მისი ფორმის გამეორებით. */
export function outline(o: THREE.Object3D, w0 = 0.42) {
  // გადიდებულ ან დაპატარავებულ ნაწილს კონტური იმავე სისქის რომ ჰქონდეს
  const made = new Map<string, THREE.Material>(), hull = (k: number) => { const width = w0 / k, key = width.toFixed(3); if (made.has(key)) return made.get(key)!; const m = new THREE.MeshBasicMaterial({ color: '#ff8a00', side: THREE.BackSide, toneMapped: false });
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${key};`); };
  m.customProgramCacheKey = () => `outline${key}`; made.set(key, m); return m; };
  const list: THREE.Mesh[] = [];
  o.traverse((q) => { if (q instanceof THREE.Mesh && (!q.userData.mark || q.userData.pick) && !q.userData.hull && !q.userData.plain && /* გამჭვირვალე მინაში გარსი უკნიდან გამოჩნდებოდა */ !((q.material as THREE.Material).transparent && (q.material as THREE.Material).opacity < 0.5)) list.push(q); });
  return list.map((q) => { const h = new THREE.Mesh(q.geometry, hull(q.getWorldScale(new THREE.Vector3()).x / (o.getWorldScale(new THREE.Vector3()).x || 1) || 1)); h.userData.hull = true; h.raycast = () => {}; q.add(h); return h; });
}
