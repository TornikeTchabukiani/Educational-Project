import * as THREE from 'three';
import { holeOf } from '../model/board';
import { ledColors } from '../model/library';
import type { Jumper, Part } from '../model/types';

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
function radial(a: V3, b: V3, body: THREE.Object3D, pose: Pose, { rise, foot = 1.27, r, kink = false }: { rise: number; foot?: number; r: number; kink?: boolean }) {
  const g = new THREE.Group(), c = a.clone().lerp(b, 0.5), { along, n } = orient(body, b.clone().sub(a), pose);
  const base = pose === 'top' ? up(c, r * 0.9).addScaledVector(n, 3.4) : up(c, rise);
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
export function colorCode(ohms: number): string[] {
  let e = Math.floor(Math.log10(ohms) + 1e-9) - 1, m = Math.round(ohms / 10 ** e);
  if (m === 100) { m = 10; e++; }
  return [BANDS[Math.floor(m / 10)], BANDS[m % 10], e === -1 ? GOLD : e === -2 ? SILVER : BANDS[e] ?? SILVER, GOLD];
}
const dogbone: [number, number][] = [[0, -3.15], [0.95, -3.1], [1.25, -2.7], [1.25, -1.9], [1.05, -1.5], [1.05, 1.5], [1.25, 1.9], [1.25, 2.7], [0.95, 3.1], [0, 3.15]];

function resistor(p: Part, a: V3, b: V3) {
  const body = new THREE.Group();
  // დიდი სიმძლავრის რეზისტორი უფრო დიდია
  const k = Math.min(1.5, Math.max(1, (p.params.power / 0.25) ** 0.3));
  body.add(mesh(lathe(dogbone), mat('#d9b98a', 0.6)));
  colorCode(p.params.resistance).forEach((c, i) => body.add(band(i % 3 === 0 ? 1.27 : 1.07, [-2.3, -0.9, 0.1, 2.3][i], c)));
  body.scale.setScalar(k);
  return axial(a, b, body, 1.7 * k);
}
function inductor(a: V3, b: V3) {
  const body = new THREE.Group();
  body.add(mesh(lathe(dogbone.map(([x, y]) => [x * 1.3, y * 1.1])), mat('#5b9c86', 0.55)));
  ['#6b3a1c', '#1a1a1a', '#c4281f', SILVER].forEach((c, i) => body.add(band(i % 3 === 0 ? 1.65 : 1.39, [-2.5, -1, 0.1, 2.5][i], c)));
  return axial(a, b, body, 2.1);
}
function diode(a: V3, k: V3) {
  const body = new THREE.Group();
  const glass = new THREE.MeshPhysicalMaterial({ color: '#d9824a', roughness: 0.12, transparent: true, opacity: 0.88 });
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
  const g = new THREE.Group(), body = new THREE.Group(), knob = new THREE.Group(), { n, along } = orient(body, b.clone().sub(a), 'angle');
  const side = Math.sign(along.clone().cross(Y).dot(n)) || 1;
  const cap = mesh(cyl(3.6, 3), mat('#f0f0ec', 0.5)), mark = mesh(box(0.8, 0.2, 3.2), mat('#c62f2f'));
  mark.position.set(0, 1.55, -1.7); knob.add(cap, mark); knob.position.y = 6.6;
  const base = mesh(box(9.8, 4.6, 9.8), mat('#2b62ad', 0.5)); base.position.y = 2.7;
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
/** ლაბორატორიული კვების ბლოკი დაფის მარცხნივ. ზედხედში წინა პანელი ზემოთ იყურება. */
function supply(p: Part, pose: Pose) {
  const g = new THREE.Group(), box3 = new THREE.Group(), WX = 38, HY = 46, DZ = 24;
  const shell = mesh(box(WX, HY, DZ), mat('#dfe3e1', 0.55)), panel = mesh(box(WX - 2, HY - 2, 0.8), mat('#2c3533', 0.6)); shell.position.z = -DZ / 2; panel.position.z = 0.4;
  const c = document.createElement('canvas'); c.width = 544; c.height = 360;
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const screen = mesh(new THREE.PlaneGeometry(32, 21.2), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); screen.position.set(0, 9.5, 0.85);
  const draw = (s: SupplyState) => {
    const q = c.getContext('2d')!; q.fillStyle = '#0b1311'; q.fillRect(0, 0, 544, 360); q.textBaseline = 'middle';
    const row = (y: number, text: string, unit: string, color: string) => { q.fillStyle = color; q.textAlign = 'right'; q.font = '700 112px ui-monospace, Consolas, "DejaVu Sans Mono", monospace'; q.fillText(text, 440, y); q.font = '600 62px sans-serif'; q.textAlign = 'left'; q.fillText(unit, 460, y + 8); };
    row(80, s.v.toFixed(2), 'V', s.on ? '#ff5a45' : '#8d3a30'); row(200, s.i.toFixed(3), 'A', s.on ? '#5fe08d' : '#357a4e');
    const lamp = (x: number, text: string, on: boolean, color: string) => { q.fillStyle = on ? color : '#2a3633'; q.beginPath(); q.roundRect(x, 282, 116, 56, 10); q.fill(); q.fillStyle = on ? '#0b1311' : '#6f827c'; q.textAlign = 'center'; q.font = '700 38px sans-serif'; q.fillText(text, x + 58, 312); };
    lamp(28, 'CV', s.on && !s.limiting, '#5fe08d'); lamp(156, 'CC', s.on && s.limiting, '#ffb13d'); q.fillStyle = '#9fb3ac'; q.textAlign = 'right'; q.font = '500 34px sans-serif'; q.fillText(`max ${Number(p.params.current.toPrecision(3))} A`, 520, 312);
    t.needsUpdate = true;
  };
  draw({ v: p.params.voltage, i: 0, on: false, limiting: false });
  box3.add(shell, panel, screen);
  const knob = (x: number, share: number) => { const k = new THREE.Group(), b = mesh(cyl(4.2, 4.5), mat('#c9cfcc', 0.4, 0.3)), m = mesh(box(0.8, 0.3, 3.4), mat('#c62f2f')); m.position.set(0, 2.3, -1.9); k.add(b, m); k.rotation.order = 'ZXY'; k.rotation.x = Math.PI / 2; k.rotation.y = (0.5 - share) * 4.7; k.position.set(x, -7, 3); box3.add(k); };
  knob(-9, p.params.voltage / 30); knob(9, p.params.current / 3);
  const posts: Record<string, V3> = {};
  for (const [pin, x, color] of [['-', -9, '#1d1f22'], ['+', 9, '#c62f2f']] as const) { const b = mesh(cyl(2.3, 5), mat(color, 0.45)); b.rotation.x = Math.PI / 2; b.position.set(x, -17, 3); box3.add(b); posts[pin] = new THREE.Vector3(x, -17, 5.5); }
  if (pose === 'top') { box3.rotation.x = -Math.PI / 2; box3.position.set(-67, 6, 0); shell.scale.z = 0.24; shell.position.z = -2.9; } else box3.position.set(-68, HY / 2, 4);
  g.add(box3); box3.updateMatrixWorld(true);
  for (const [pin, color] of [['-', '#22262b'], ['+', '#c62f2f']] as const) {
    if (!p.board[pin]?.length) continue;
    const from = posts[pin].clone().applyMatrix4(box3.matrixWorld), to = at(p.board[pin][0]), out = from.clone().add(pose === 'top' ? new THREE.Vector3(1, 3, 6) : new THREE.Vector3(2, -2, 12));
    const peak = up(to, 7 + from.distanceTo(to) * 0.06);
    g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([from, out, out.clone().lerp(peak, 0.6), peak, up(to, 1), under(to)], false, 'catmullrom', 0.35), 60, 0.75, 8), mat(color, 0.45)));
  }
  g.userData.display = draw;
  return g;
}

/** ნიშანი ხვრელზე: რომელი ფეხი სად ზის. */
const marks: Record<string, Record<string, [string, string]>> = {
  supply: { '+': ['+', '#c62f2f'], '-': ['−', '#22262b'] }, led: { A: ['+', '#c62f2f'], K: ['−', '#22262b'] }, diode: { A: ['+', '#c62f2f'], K: ['−', '#22262b'] }, 'capacitor-pol': { '+': ['+', '#c62f2f'], '-': ['−', '#22262b'] },
  npn: { E: ['E', '#2b4c7e'], B: ['B', '#7a4a12'], C: ['C', '#2b4c7e'] }, pnp: { E: ['E', '#2b4c7e'], B: ['B', '#7a4a12'], C: ['C', '#2b4c7e'] }, nmos: { S: ['S', '#2b4c7e'], G: ['G', '#7a4a12'], D: ['D', '#2b4c7e'] },
  potentiometer: { 1: ['1', '#2b4c7e'], W: ['W', '#7a4a12'], 2: ['2', '#2b4c7e'] },
};
const markMaps = new Map<string, THREE.Texture>();
function markTexture(text: string, color: string) {
  const key = text + color; let t = markMaps.get(key);
  if (!t) markMaps.set(key, (t = texture(96, 96, (g) => { g.beginPath(); g.arc(48, 48, 46, 0, 7); g.fillStyle = '#fff'; g.fill(); g.beginPath(); g.arc(48, 48, 40, 0, 7); g.fillStyle = color; g.fill(); g.fillStyle = '#fff'; g.font = '700 62px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; if (text) g.fillText(text, 48, 51); })));
  return t;
}
function pinMarks(p: Part, pose: Pose) {
  const g = new THREE.Group();
  for (const [pin, list] of Object.entries(p.board)) for (const h of list) {
    const [text, color] = marks[p.def]?.[pin] ?? ['', '#6d7a75'], r = text ? 1.35 : 0.75;
    const m = mesh(new THREE.PlaneGeometry(2 * r, 2 * r).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: markTexture(text, color), transparent: true, depthTest: pose === 'angle', toneMapped: false }), at(h, 0.09));
    m.renderOrder = 4; m.userData.mark = true; g.add(m);
  }
  return g;
}

export function makePart(p: Part, pose: Pose = 'angle', marked = true): THREE.Group {
  const h = (pin: string, n = 0) => at(p.board[pin][n]);
  const g = ((): THREE.Group => {
    switch (p.def) {
      case 'supply': return supply(p, pose);
      case 'resistor': return resistor(p, h('1'), h('2'));
      case 'potentiometer': return pot(h('1'), h('W'), h('2'));
      case 'photoresistor': return photo(h('1'), h('2'), pose);
      case 'capacitor': return ceramic(h('1'), h('2'), pose);
      case 'capacitor-pol': return electrolytic(p, h('+'), h('-'), pose);
      case 'inductor': return inductor(h('1'), h('2'));
      case 'led': return led(p, h('A'), h('K'), pose);
      case 'diode': return diode(h('A'), h('K'));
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
export function makeJumper(j: Jumper): THREE.Group {
  const a = at(j.from), b = at(j.to), h = 2.5 + a.distanceTo(b) * 0.16, m = mat(j.color, 0.45), g = new THREE.Group();
  const q = (t: number, y: number) => up(a, y).lerp(up(b, y), t);
  const curve = new THREE.CatmullRomCurve3([under(a), up(a, 1), q(0.12, h * 0.8), q(0.5, h), q(0.88, h * 0.8), up(b, 1), under(b)], false, 'catmullrom', 0.4);
  g.add(mesh(new THREE.TubeGeometry(curve, 36, 0.62, 8), m));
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
export function outline(o: THREE.Object3D) {
  const m = new THREE.MeshBasicMaterial({ color: '#ff8a00', side: THREE.BackSide, toneMapped: false });
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * 0.42;'); };
  const list: THREE.Mesh[] = [];
  o.traverse((q) => { if (q instanceof THREE.Mesh && !q.userData.mark && !q.userData.hull) list.push(q); });
  return list.map((q) => { const h = new THREE.Mesh(q.geometry, m); h.userData.hull = true; h.raycast = () => {}; q.add(h); return h; });
}
