import * as THREE from 'three';
import { drawBits } from '../model/pixels';

/* მზა მოდულების მოდელები ნამდვილი ზომებით, მილიმეტრებში. ყველა მოდელი y = 0 სიბრტყეზე დევს. */
type V = [number, number, number];
export const P = 2.54;
export const mat = (color: string, roughness = 0.5, metalness = 0, more: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, ...more });
export const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
export const box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z), cyl = (r: number, h: number, s = 32, r2 = r) => new THREE.CylinderGeometry(r2, r, h, s);
const outline = (pts: [number, number][]) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
/** კონტური (x, z) სიბრტყეში, გამოწნეხილი y-ის გასწვრივ; z წინ იზრდება. */
export function plate(s: THREE.Shape, h: number, bevel = 0.12) { const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * bevel, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 2, curveSegments: 16 }); g.rotateX(-Math.PI / 2); g.translate(0, bevel, 0); return g; }
export function round(w: number, d: number, r: number, holes: [number, number, number][] = []) {
  const s = new THREE.Shape(), a = w / 2, b = d / 2; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.absarc(a - r, -b + r, r, -Math.PI / 2, 0); s.lineTo(a, b - r); s.absarc(a - r, b - r, r, 0, Math.PI / 2); s.lineTo(-a + r, b); s.absarc(-a + r, b - r, r, Math.PI / 2, Math.PI); s.lineTo(-a, -b + r); s.absarc(-a + r, -b + r, r, Math.PI, Math.PI * 1.5);
  for (const [x, y, q] of holes) { const p = new THREE.Path(); p.absarc(x, y, q, 0, Math.PI * 2, true); s.holes.push(p); } return s;
}
export const tube = (pts: V[], r: number, m: THREE.Material, n = 60) => mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.35), n, r, 14), m);
export function print(w: number, d: number, k: number, draw: (c: CanvasRenderingContext2D, X: (x: number) => number, Z: (z: number) => number) => void, more: THREE.MeshStandardMaterialParameters = {}) {
  const e = document.createElement('canvas'); e.width = w * k; e.height = d * k; const c = e.getContext('2d')!; draw(c, (x) => (x + w / 2) * k, (z) => (z + d / 2) * k); const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const o = mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.42, transparent: true, ...more })); o.castShadow = false; return o;
}
const gold = () => mat('#d6b155', 0.3, 0.85), black = () => mat('#1b1d20', 0.55), solder = () => mat('#d3d7da', 0.22, 0.9);
const label = (c: CanvasRenderingContext2D, t: string, x: number, y: number, px: number, color = '#f4f8f8', turn = 0, weight = 700) => { c.save(); c.translate(x, y); c.rotate(turn); c.fillStyle = color; c.font = `${weight} ${px}px Arial, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 0, 0); c.restore(); };
/** მიკროსქემა SOIC კორპუსით. */
function soic(n: number, w = 4, l = n * 0.635) { const g = new THREE.Group(); g.add(mesh(box(l, 1.4, w), mat('#1a1b1d', 0.5), 0, 0.85, 0)); for (let i = 0; i < n / 2; i++) for (const s of [-1, 1]) { const x = (i - (n / 2 - 1) / 2) * 1.27; g.add(mesh(box(0.42, 0.18, 1), solder(), x, 0.1, s * (w / 2 + 0.8)), mesh(box(0.42, 0.7, 0.18), solder(), x, 0.42, s * (w / 2 + 0.3))); } return g; }
const chip = (x: number, z: number, y: number, c = '#b79b72', turn = false) => { const g = new THREE.Group(); g.add(mesh(box(1.1, 0.55, 0.9), mat(c, 0.6), 0, 0.28, 0), mesh(box(0.35, 0.6, 0.94), solder(), -0.72, 0.3, 0), mesh(box(0.35, 0.6, 0.94), solder(), 0.72, 0.3, 0)); g.position.set(x, y, z); if (turn) g.rotation.y = Math.PI / 2; return g; };
/** სადენები კონექტორიდან. */
export const wires = (from: V[], to: V[], mid: V[], colors: string[], r = 0.75) => { const g = new THREE.Group(); from.forEach((a, i) => g.add(tube([a, ...mid.map((m) => [m[0] + (a[0] - from[0][0]) * 0.8, m[1], m[2] + (a[2] - from[0][2])] as V), to[i]], r, mat(colors[i], 0.5)))); return g; };

/** ნიადაგის ტენიანობის ტევადური სენსორი: 98 × 23 მმ. წვერი -x მხარესაა. */
export function soil() {
  const g = new THREE.Group(), L = 98, W = 23, s = outline([[-L / 2, 0], [-L / 2 + 9, -W / 2 + 1.5], [-L / 2 + 12, -W / 2], [L / 2 - 1, -W / 2], [L / 2, -W / 2 + 1], [L / 2, W / 2 - 1], [L / 2 - 1, W / 2], [-L / 2 + 12, W / 2], [-L / 2 + 9, W / 2 - 1.5]]);
  g.add(mesh(plate(s, 1.6), mat('#15181b', 0.42)));
  const face = print(L - 2, W - 0.6, 14, (c, X, Z) => { const k = 14; c.strokeStyle = '#e9eeec'; c.lineWidth = 0.35 * k; c.beginPath(); c.moveTo(X(12), Z(-10.6)); c.lineTo(X(12), Z(10.6)); c.stroke(); c.strokeStyle = '#22282c'; c.lineWidth = 2.1 * k; c.lineCap = 'round'; for (const z of [-7.5, -3.8, 0, 3.8, 7.5]) { c.beginPath(); c.moveTo(X(-35 + Math.abs(z) * 0.3), Z(z)); c.lineTo(X(8), Z(z)); c.stroke(); }
    label(c, 'Capacitive Soil Moisture Sensor', X(-12), Z(0), 2.5 * k, '#eef3f1'); label(c, 'v2.0', X(20), Z(8.6), 1.7 * k); for (const [t, i] of [['GND', -1], ['VCC', 0], ['AOUT', 1]] as const) label(c, t, X(36.8), Z(i * P), 1.35 * k); }); face.position.y = 1.62; g.add(face);
  const u = soic(8, 4); u.position.set(24, 1.6, -1.5); u.rotation.y = Math.PI / 2; g.add(u); for (const [x, z, c] of [[17, -6, '#b79b72'], [17, -3, '#1f2124'], [17, 3, '#1f2124'], [17, 6, '#b79b72'], [30, -7, '#b79b72'], [31, 7, '#1f2124'], [24, 6, '#b79b72']] as [number, number, string][]) g.add(chip(x, z, 1.6, c, true));
  // JST კონექტორი
  const j = new THREE.Group(); j.add(mesh(box(5.5, 5.8, 9.8), mat('#f3f0e6', 0.5), 0, 2.9, 0), mesh(box(4.6, 4.4, 8.4), mat('#d9d5c8', 0.6), 0.8, 3.1, 0)); for (const i of [-1, 0, 1]) j.add(mesh(box(4, 0.55, 0.55), gold(), 1.4, 3, i * 2)); j.position.set(L / 2 - 4, 1.6, 0); g.add(j); return g;
}
/** ტივტივა: წყლის დონის ჩამრთველი. */
export function float(up = 1) {
  const g = new THREE.Group(), w = mat('#f2f3f0', 0.45); g.add(mesh(cyl(2.3, 46), mat('#e4e7e6', 0.35), 0, 23, 0), mesh(cyl(5.2, 1.4), w, 0, 0.7, 0), mesh(cyl(4.5, 9, 24), w, 0, 41.5, 0)); for (let i = 0; i < 6; i++) g.add(mesh(new THREE.TorusGeometry(4.55, 0.32, 8, 32).rotateX(Math.PI / 2), w, 0, 38.2 + i * 1.35, 0)); g.add(mesh(cyl(8, 3.2, 6), mat('#dfe3e1', 0.5), 0, 34.8, 0));
  const f = mesh(new THREE.LatheGeometry([[2.7, 0], [9, 0], [9.6, 0.8], [9.6, 15.2], [9, 16], [2.7, 16]].map(([a, b]) => new THREE.Vector2(a, b)), 40), mat('#f6f7f4', 0.4), 0, 2 + up * 14, 0); f.userData.ball = true; g.add(f); for (const s of [-1, 1]) g.add(tube([[s * 0.9, 45, 0], [s * 1.2, 52, 0], [s * 2 + 4, 58, 2], [s * 2 + 14, 58, 5]], 0.75, mat('#25282b', 0.5))); return g;
}
/** პატარა ჩასაძირი ტუმბო: 24 მმ დიამეტრი, 45 მმ სიგრძე. x-ის გასწვრივ წევს, მილი ზემოთ გადის. */
export function pump(leads = true) {
  const g = new THREE.Group(), w = mat('#eef0ec', 0.42), R = 12; const body = mesh(new THREE.LatheGeometry([[0, 0], [R - 1.2, 0], [R, 1.2], [R, 29], [R - 0.8, 30], [0, 30]].map(([a, b]) => new THREE.Vector2(a, b)), 48), w, -16, R, 0); body.rotation.z = -Math.PI / 2; g.add(body); const head = mesh(cyl(10.4, 12, 48), w, 20, R, 0); head.rotation.z = Math.PI / 2; g.add(head);
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2, s = mesh(box(0.3, 1.5, 4.6), mat('#3a3f42', 0.8), 26.05, R + Math.cos(a) * 5.6, Math.sin(a) * 5.6); s.rotation.x = a - Math.PI / 2; g.add(s); } const ring = mesh(new THREE.TorusGeometry(R + 0.05, 0.35, 10, 60), mat('#d5d9d4', 0.5), 13.6, R, 0); ring.rotation.y = Math.PI / 2; g.add(ring);
  g.add(mesh(cyl(3.75, 11), w, 20, R + 14.5, 0), mesh(cyl(4.3, 1.2), w, 20, R + 19.2, 0), mesh(cyl(2.5, 0.2), mat('#33393c', 0.8), 20, R + 20, 0)); if (leads) for (const s of [-1, 1]) g.add(tube([[-15, R + 2, s * 1.4], [-22, R + 3, s * 1.4], [-32, 6, s * 2], [-44, 1.2, s * 2.4 + 3], [-58, 1, s * 2.4 + 8]], 0.85, mat(s > 0 ? '#c9372c' : '#23272b', 0.5))); return g;
}
/** SG90 სერვოძრავა: კორპუსი 22,8 × 12,2 მმ, ღერძი y-ის გასწვრივ (0, 0) წერტილშია. userData.turn კუთხეს გრადუსებში იღებს. */
export function servo(horn = true) {
  const g = new THREE.Group(), blue = new THREE.MeshPhysicalMaterial({ color: '#2a63c8', roughness: 0.28, clearcoat: 0.5, clearcoatRoughness: 0.3 }), dark = mat('#1f4f9f', 0.4), white = mat('#f6f7f5', 0.38), steel = mat('#cfd4d8', 0.25, 0.9), X = -5.9;
  g.add(mesh(plate(round(22.8, 12.2, 0.9), 22.6, 0.25), blue, X, 0, 0), mesh(plate(round(32.4, 12, 1, [[-13.9, 0, 1.05], [13.9, 0, 1.05]]), 2.4, 0.2), blue, X, 15.8, 0), mesh(cyl(5.9, 4.2, 48), blue, 0, 24.7, 0), mesh(cyl(2.9, 4.2, 32), blue, -6.6, 24.7, 0), mesh(box(6.6, 4.2, 5.8), blue, -3.3, 24.7, 0), mesh(cyl(2.35, 3.2, 21), white, 0, 28.3, 0));
  for (const y of [4.6, 22.7]) { const s = mesh(plate(round(22.95, 12.35, 0.9), 0.28, 0.05), dark, X, y, 0); g.add(s); } for (const [x, z] of [[-10.2, -4.9], [10.2, -4.9], [-10.2, 4.9], [10.2, 4.9]]) g.add(mesh(cyl(0.75, 0.3, 16), steel, X + x, -0.02, z));
  for (const s of [-1, 1]) { const t = print(20, 11, 20, (c, x, z) => { c.fillStyle = '#101418'; c.fillRect(x(-9.5), z(-5), 380, 200); c.fillStyle = '#f2b632'; c.fillRect(x(-9.5), z(-5), 380, 34); label(c, 'SG90', x(0), z(0.1), 78, '#ffffff'); label(c, '9 g  micro servo', x(0), z(3.4), 34, '#dfe6ea'); }); t.rotation.x = s > 0 ? Math.PI / 2 : -Math.PI / 2; if (s < 0) t.rotation.z = Math.PI; t.position.set(X, 10, s * 6.13); g.add(t); }
  g.add(mesh(box(1.4, 2.2, 5), dark, X - 11.8, 3.4, 0)); const arm = new THREE.Group(); arm.position.y = 28.4; g.add(arm);
  if (horn) { const s = new THREE.Shape(); s.absarc(0, 0, 3.6, Math.PI * 0.42, Math.PI * 1.58); s.lineTo(18.6, -2); s.absarc(18.6, 0, 2, -Math.PI / 2, Math.PI / 2); s.closePath(); for (const x of [7, 10, 13, 16, 18.6]) { const p = new THREE.Path(); p.absarc(x, 0, 0.5, 0, Math.PI * 2, true); s.holes.push(p); } arm.add(mesh(plate(s, 1.5, 0.15), white), mesh(cyl(3.5, 2.6, 36), white, 0, 0.3, 0), mesh(cyl(1.7, 0.9, 24), steel, 0, 2, 0), mesh(box(2.4, 0.2, 0.45), mat('#5a6167', 0.5), 0, 2.42, 0), mesh(box(0.45, 0.2, 2.4), mat('#5a6167', 0.5), 0, 2.42, 0)); }
  g.userData.arm = arm; g.userData.turn = (deg: number) => { arm.rotation.y = (deg * Math.PI) / 180; }; g.userData.turn(90); return g;
}
/** HC-SR04: 45 × 20,5 მმ. y = 0 პლატის ზურგია, ცილინდრები +y-ისკენ იყურება, ფეხები კი +z კიდიდან გამოდის. */
export function sonar() {
  const g = new THREE.Group(), W = 45, D = 20.5, holes: [number, number, number][] = [[-20.5, -8.3, 1], [20.5, -8.3, 1], [-20.5, 8.3, 1], [20.5, 8.3, 1]]; g.add(mesh(plate(round(W, D, 0.6, holes), 1.2), mat('#1b4fa3', 0.4)));
  const k = 24, cut = (c: CanvasRenderingContext2D, X: (x: number) => number, Z: (z: number) => number) => { c.globalCompositeOperation = 'destination-out'; for (const [x, z] of holes) { c.beginPath(); c.arc(X(x), Z(z), 1.05 * k, 0, 7); c.fill(); } }, say = (c: CanvasRenderingContext2D, t: string, x: number, y: number, px: number) => { c.fillStyle = '#f2f6fb'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `700 ${px * k}px Arial`; c.fillText(t, x, y); };
  const face = print(W - 0.4, D - 0.4, k, (c, X, Z) => { say(c, 'HC-SR04', X(0), Z(-8.2), 2); say(c, 'T', X(-20.6), Z(4.6), 2); say(c, 'R', X(20.6), Z(4.6), 2); ['Vcc', 'Trig', 'Echo', 'Gnd'].forEach((t, i) => { c.save(); c.translate(X((i - 1.5) * P), Z(5)); c.rotate(-Math.PI / 2); say(c, t, 0, 0, 1.45); c.restore(); }); cut(c, X, Z); }); face.position.y = 1.22; g.add(face);
  // ცილინდრები ბადით
  const alu = mat('#cfd4d8', 0.3, 0.8), net = print(14.4, 14.4, 20, (c, X, Z) => { c.fillStyle = '#26292c'; c.beginPath(); c.arc(X(0), Z(0), 7.1 * 20, 0, 7); c.fill(); c.strokeStyle = '#8a9196'; c.lineWidth = 5; for (let i = -7; i <= 7; i += 0.95) { const h = Math.sqrt(Math.max(0, 50 - i * i)); c.beginPath(); c.moveTo(X(i), Z(-h)); c.lineTo(X(i), Z(h)); c.moveTo(X(-h), Z(i)); c.lineTo(X(h), Z(i)); c.stroke(); } });
  for (const s of [-1, 1]) { g.add(mesh(new THREE.LatheGeometry([[0, 0], [8, 0], [8, 11.4], [7.6, 12], [7, 12], [7, 11.3], [0, 11.3]].map(([x, y]) => new THREE.Vector2(x, y)), 56), alu, s * 13, 1.2)); const n = net.clone(); n.position.set(s * 13, 12.55, 0); g.add(n); }
  const q = mesh(new THREE.CapsuleGeometry(1.75, 7, 6, 20), alu, 0, 3, -3.4); q.rotation.z = Math.PI / 2; q.scale.z = 1; g.add(q);
  // ზურგი: სამი მიკროსქემა
  const back = new THREE.Group(); for (const [x, n] of [[-13, 14], [0, 16], [13, 14]] as const) { const l = n * 0.635; back.add(mesh(box(l, 1.5, 3.9), mat('#191a1c', 0.5), x, 0.95, -1)); for (let i = 0; i < n / 2; i++) for (const s of [-1, 1]) back.add(mesh(box(0.42, 0.5, 1.2), mat('#d3d7da', 0.22, 0.9), x + (i - (n / 2 - 1) / 2) * 1.27, 0.3, -1 + s * 2.5)); } for (let i = 0; i < 11; i++) back.add(mesh(box(1.7, 0.6, 0.9), mat(i % 2 ? '#b79b72' : '#1f2124', 0.5), -18 + i * 3.6, 0.3, i % 3 ? 5.4 : -6.6)); back.rotation.x = Math.PI; g.add(back);
  for (let i = 0; i < 4; i++) { const x = (i - 1.5) * P, au = mat('#d6b155', 0.3, 0.85); g.add(mesh(box(0.64, 0.64, 9), au, x, -1.4, 13.4), mesh(box(0.64, 3.4, 0.64), au, x, 0, 9), mesh(new THREE.ConeGeometry(0.85, 0.7, 14), mat('#d3d7da', 0.22, 0.9), x, 1.5, 9)); } g.add(mesh(box(4 * P, 2.5, 2.5), mat('#1b1d20', 0.5), 0, -1.4, 10.6)); return g;
}
/** OLED მოდული: 27,3 × 27,8 მმ. ფეხები z = 0 ხაზზეა, პლატა კი +z მხარეს გრძელდება; y = 0 პლატის ქვედა პირია. */
export function oled(color = 0) {
  const g = new THREE.Group(), D = 27.8, mid = D / 2 - 1.6; g.add(mesh(plate(round(27.3, D, 1, [[11.6, 11.8, 1.1], [-11.6, 11.8, 1.1], [11.6, -11.8, 1.1], [-11.6, -11.8, 1.1]]), 1.2), mat('#16408c', 0.42), 0, 0, mid));
  const f = print(27, D - 0.3, 24, (c, X, Z) => { const k = 24; ['GND', 'VCC', 'SCL', 'SDA'].forEach((t, i) => label(c, t, X((i - 1.5) * P), Z(-10.3), 1.02 * k)); c.globalCompositeOperation = 'destination-out'; for (const x of [11.6, -11.6]) for (const z of [11.8, -11.8]) { c.beginPath(); c.arc(X(x), Z(z), 1.15 * k, 0, 7); c.fill(); } }); f.position.set(0, 1.22, mid); g.add(f);
  g.add(mesh(box(26.7, 1.3, 19.3), mat('#0b0d10', 0.38), 0, 1.9, mid + 1.2)); const c = document.createElement('canvas'); c.width = 768; c.height = 384; drawBits(c, undefined); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const s = mesh(new THREE.PlaneGeometry(21.74, 10.87).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }), 0, 2.57, mid - 0.9); s.castShadow = s.receiveShadow = false; g.add(s); g.add(mesh(box(13, 0.25, 3.4), mat('#a8742c', 0.5), 0, 1.35, mid + 11.9));
  g.add(mesh(box(4 * P, 2.5, 2.5), black(), 0, -1.25, 0)); for (let i = 0; i < 4; i++) g.add(mesh(box(0.62, 11, 0.62), gold(), (i - 1.5) * P, -4, 0), mesh(new THREE.ConeGeometry(0.85, 0.7, 14), solder(), (i - 1.5) * P, 1.5, 0));
  g.userData.screen = (bits: Uint8Array, glare: number) => { drawBits(c, bits, color, glare); t.needsUpdate = true; }; return g;
}
/** ჭიქა წყლით: r რადიუსი, h სიმაღლე. level ფუნქცია წყლის დონეს ცვლის, 0-დან 1-მდე. */
export function beaker(r: number, h: number) {
  const g = new THREE.Group(), glass = new THREE.MeshPhysicalMaterial({ color: '#eaf6fb', roughness: 0.06, transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false }), wall = mesh(new THREE.LatheGeometry([[0, 0.6], [r - 2, 0.6], [r, 2.6], [r, h], [r + 1.2, h + 0.9], [r - 0.6, h + 0.5], [r - 1.2, h - 1], [r - 1.2, 3], [r - 2.6, 1.8], [0, 1.8]].map(([x, y]) => new THREE.Vector2(x, y)), 56), glass); wall.castShadow = false; wall.renderOrder = 4; g.add(wall);
  const water = new THREE.MeshPhysicalMaterial({ color: '#4fa8dc', roughness: 0.05, transparent: true, opacity: 0.36, depthWrite: false }), body = mesh(cyl(r - 1.5, 1, 56).translate(0, 0.5, 0), water, 0, 2, 0), top = mesh(new THREE.CircleGeometry(r - 1.5, 56).rotateX(-Math.PI / 2), new THREE.MeshPhysicalMaterial({ color: '#8fd0f2', roughness: 0.04, transparent: true, opacity: 0.5, depthWrite: false })); body.castShadow = top.castShadow = false; body.renderOrder = 2; top.renderOrder = 3; g.add(body, top);
  const level = (x: number) => { const y = Math.max(0.5, x * (h - 8)); body.scale.y = y; top.position.y = 2 + y; return 2 + y; }; return { g, level };
}
/** ქოთანი მიწითა და ნერგით; wet მიწის ფერს ცვლის. */
export function flowerpot() {
  const g = new THREE.Group(), clay = mat('#b8643c', 0.8), R = 37, H = 58; g.add(mesh(new THREE.LatheGeometry([[0, 0], [R - 11, 0], [R - 2.5, H - 13], [R - 2.5, H - 12.5], [R, H - 12.5], [R + 0.8, H - 0.5], [R, H], [R - 3.4, H], [R - 5, H - 9], [0, H - 9]].map(([x, y]) => new THREE.Vector2(x, y)), 56), clay));
  const n = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }, geo = new THREE.CircleGeometry(R - 4, 64, 0).rotateX(-Math.PI / 2), soilMat = mat('#6b4a30', 0.95); g.add(mesh(geo, soilMat, 0, H - 6, 0)); const bits = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1), mat('#ffffff', 0.95), 260), o = new THREE.Object3D(), tone = new THREE.Color(); const spots = Array.from({ length: 260 }, (_, i) => { const a = n(i) * 7, r = Math.sqrt(n(i + 0.4)) * (R - 6), s = 0.7 + 1.5 * n(i * 3.3); o.position.set(Math.cos(a) * r, H - 5.9, Math.sin(a) * r); o.rotation.set(n(i) * 3, n(i + 1) * 3, 0); o.scale.set(s * 1.3, s, s); o.updateMatrix(); bits.setMatrixAt(i, o.matrix); return n(i * 7.7); }); bits.castShadow = bits.receiveShadow = true; g.add(bits);
  const dry = new THREE.Color('#a07a55'), soaked = new THREE.Color('#2e1b10'), wet = (x: number) => { const k = Math.min(1, Math.max(0, x)); soilMat.color.copy(dry).lerp(soaked, k); soilMat.roughness = 0.97 - 0.45 * k; spots.forEach((q, i) => bits.setColorAt(i, tone.copy(dry).lerp(soaked, k).multiplyScalar(0.8 + 0.45 * q))); bits.instanceColor!.needsUpdate = true; }; wet(0.35);
  const green = mat('#5f9a3e', 0.55, 0, { side: THREE.DoubleSide }); g.add(tube([[-9, H - 6, -4], [-10, H + 8, -4], [-8.5, H + 24, -5]], 1, green, 20)); for (const [a, s, y] of [[0.4, 1, 24], [3.4, 0.95, 24], [1.9, 0.7, 15], [5, 0.72, 16]] as [number, number, number][]) { const l = new THREE.Shape(); l.moveTo(0, 0); l.quadraticCurveTo(5, 5, 0, 16); l.quadraticCurveTo(-5, 5, 0, 0); const m = mesh(new THREE.ShapeGeometry(l, 10).rotateX(Math.PI / 2 - 0.5), green, -8.6, H + y, -5); m.rotation.y = a; m.scale.setScalar(s); g.add(m); }
  return { g, wet, top: H - 6 };
}
/** წყვეტილი კონექტორი სადენებით: შავი ბუდეები დაფაში დგას, სადენები კი ნივთამდე მიდის. */
export function plugs(holes: THREE.Vector3[], ends: V[], colors: string[], via: (a: THREE.Vector3, b: V, i: number) => V[]) { const g = new THREE.Group(); holes.forEach((h, i) => { g.add(mesh(box(2.46, 14, 2.46), black(), h.x, h.y + 7.3, h.z), mesh(box(0.64, 7, 0.64), gold(), h.x, h.y - 2, h.z)); g.add(tube([[h.x, h.y + 14, h.z], [h.x, h.y + 19, h.z], ...via(h, ends[i], i), ends[i]], 0.72, mat(colors[i], 0.5), 90)); }); return g; }
export const line = (pts: V[], r: number, m: THREE.Material) => tube(pts, r, m, 90);
export const tubes = (paths: V[][], colors: string[]) => { const g = new THREE.Group(); paths.forEach((p, i) => g.add(tube(p, 0.72, mat(colors[i], 0.5), 70))); return g; };
/** სამაგრი, რომელსაც ტივტივა ჭიქის კიდეზე უკავია. */
export function clip(x: number, h: number, r: number) { const g = new THREE.Group(), m = mat('#cfd4d8', 0.3, 0.85), z = Math.sqrt(r * r - x * x); g.add(mesh(box(11, 1.4, 20), m, x, 52.5, 4), mesh(box(9, h - 50, 1.4), m, x, 52 + (h - 50) / 2, 13.5), mesh(box(9, 1.4, z - 10), m, x, h + 2.4, (z + 14) / 2 + 1.5), mesh(box(9, 9, 1.4), m, x, h - 2, z + 2.6)); return g; }
