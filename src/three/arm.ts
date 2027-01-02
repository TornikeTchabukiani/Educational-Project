import * as THREE from 'three';
import { jawOf, LINK, SHOULDER, TIP, WRIST, type Pose } from '../projects/arm';
import { box, cyl, mat, mesh, plate, round } from './modules';
import { weld } from './weld';

/* მექანიკური მკლავი: 3D პრინტერზე დაბეჭდილი ნაწილები და ოთხი SG90. ყოველი ნაწილი ცალკე ნივთია. */
type V = [number, number, number];
const orange = () => mat('#ef8a24', 0.42), dark = () => mat('#2b3138', 0.5), steel = () => mat('#cfd4d8', 0.25, 0.9), white = () => mat('#f6f7f5', 0.38), rubber = () => mat('#3a3f44', 0.85);
const PAN = 36, UP = SHOULDER - PAN, FRONT = 13.75, FORE = 18.4, BACK = -22.2, AFT = -27.2;
/** ბრტყელი ნაწილი (x, y) სიბრტყეში, სისქით z-ის გასწვრივ. */
const sheet = (s: THREE.Shape, z: number, h = 3) => { const g = plate(s, h, 0.3); g.rotateX(Math.PI / 2); g.translate(0, 0, z); return g; };
/** ბოლოებში მომრგვალებული ზოლი; holes: ნახვრეტის ადგილი და რადიუსი. */
function bar(L: number, a: number, b: number, holes: [number, number, number][]) { const s = new THREE.Shape(), t = Math.asin((a - b) / L); s.absarc(0, 0, a, Math.PI / 2 - t, Math.PI * 1.5 + t); s.absarc(L, 0, b, -Math.PI / 2 + t, Math.PI / 2 - t); s.closePath(); for (const [x, y, r] of holes) { const p = new THREE.Path(); p.absarc(x, y, r, 0, Math.PI * 2, true); s.holes.push(p); } return s; }
const bolt = (x: number, y: number, z: number, r = 2.4) => { const g = new THREE.Group(), b = mesh(cyl(r, 1.6, 20), steel()); b.rotation.x = Math.PI / 2; g.position.set(x, y, z); g.add(b, mesh(box(r * 1.3, 0.5, 0.3), mat('#5a6167', 0.5), 0, 0, 0.75), mesh(box(0.5, r * 1.3, 0.3), mat('#5a6167', 0.5), 0, 0, 0.75)); return g; };
const hub = (x: number, z: number) => { const g = new THREE.Group(), c = mesh(cyl(6.2, 1.6, 36), white()); c.rotation.x = Math.PI / 2; g.position.set(x, 0, z); g.add(c, bolt(0, 0, 1.3, 2)); return g; };

function rig() {
  const g = new THREE.Group(); g.add(mesh(plate(round(100, 100, 12), 6, 0.6), dark(), 0, 1.6, 0)); for (const x of [-38, 38]) for (const z of [-38, 38]) { g.add(mesh(cyl(6, 2, 24), rubber(), x, 1, z), mesh(cyl(2.6, 1, 20), steel(), x, 8, z)); }
  // ფუძის ძრავის საყრდენი და პლატფორმის ოთხი სვეტი
  for (const x of [-7.6, 20.4]) g.add(mesh(box(5, 14.8, 17), orange(), x, 15, 0)); for (let i = 0; i < 4; i++) { const a = (i + 0.5) * (Math.PI / 2), x = 28 * Math.cos(a), z = 28 * Math.sin(a); g.add(mesh(cyl(3.6, 24, 24), orange(), x, 19.6, z), mesh(new THREE.SphereGeometry(2.6, 18, 12), steel(), x, 32.8, z)); }
  g.add(mesh(box(72, 8, 7), orange(), 0, 11.4, 43)); for (let i = 0; i < 12; i++) g.add(mesh(cyl(1.7, 7.2, 14).rotateX(Math.PI / 2), dark(), -30 + i * 5.45, 10.4, 43.2)); return weld(g);
}
function turn() {
  const g = new THREE.Group(); g.add(mesh(cyl(36, 4, 72), orange(), 0, 2, 0), mesh(cyl(36.3, 1.1, 72), dark(), 0, 2, 0), mesh(cyl(7, 1.4, 36), white(), 0, 4.5, 0), mesh(cyl(2.2, 1.2, 20), steel(), 0, 5.6, 0), mesh(cyl(5, 0.8, 24), dark(), -24, 4.2, -8));
  g.add(mesh(box(17, 23, 4), orange(), 0, 15.5, 7.2), mesh(box(26, 5, 18), orange(), 0, 6.5, 0)); const s = bar(UP - 4, 13, 11, [[UP - 4, 0, 2.2]]), b = mesh(sheet(s, -18.4, 4.4), orange(), 0, 4, 0); b.rotation.z = Math.PI / 2; b.position.set(0, 4, 0); g.add(b, mesh(box(26, 5, 4.4), orange(), 0, 6.5, -16.2)); for (const x of [-4, 4]) g.add(bolt(x, 23, 9.8, 1.5)); return weld(g);
}
/** მხარი: ორი ზოლი და მათ შორის განივი ღეროები. */
function arm1() {
  const g = new THREE.Group(), cut: [number, number, number][] = [[20, 0, 3], [33, 0, 4.4], [47, 0, 4.4]]; g.add(mesh(sheet(bar(LINK, 12, 10.5, [...cut, [LINK, 0, 6.4]]), FRONT), orange()), mesh(sheet(bar(LINK, 12, 10.5, [...cut, [LINK, 0, 2]]), BACK), orange()), hub(0, FRONT + 3.6), bolt(0, 0, BACK - 0.6), bolt(LINK, 0, AFT - 0.4));
  for (const x of [27, 53]) { const p = mesh(cyl(3.2, FRONT - BACK, 24), orange(), x, 6.2, (FRONT + BACK + 3) / 2); p.rotation.x = Math.PI / 2; const q = p.clone(); q.position.y = -6.2; g.add(p, q); } return weld(g);
}
/** წინამხარი და მარწუხის ძრავის კალათი. */
function arm2() {
  const g = new THREE.Group(), cut: [number, number, number][] = [[18, 0, 3], [31, 0, 4], [45, 0, 4]]; g.add(mesh(sheet(bar(LINK, 10.5, 9.5, cut), FORE), orange()), mesh(sheet(bar(LINK, 10.5, 9.5, cut), AFT), orange()), hub(0, FORE + 3.6), bolt(LINK, 0, FORE + 3.6), bolt(LINK, 0, AFT - 0.6)); const p = mesh(cyl(3.2, FORE - AFT, 24), orange(), 38, 0, (FORE + AFT + 3) / 2); p.rotation.x = Math.PI / 2; g.add(p);
  const c = new THREE.Group(); c.position.set(LINK, 0, -2.9); c.rotation.z = (-WRIST * Math.PI) / 180; for (const z of [18.2, -21.2]) c.add(mesh(sheet(bar(20, 9, 7, [[0, 0, 1.6]]), z), orange()).rotateZ(-Math.PI / 2)); for (const x of [-20.9, 8.9]) c.add(mesh(box(6, 2.6, 39.4), orange(), x, -15.5, 0)); for (const z of [-19.7, 19.7]) c.add(mesh(box(36, 2.6, 3), orange(), -6, -15.5, z)); g.add(c); return weld(g);
}
/** მარწუხის ფირფიტა და ორი კბილანიანი თითი. */
function claw() {
  const g = new THREE.Group(), base = new THREE.Group(); base.add(mesh(plate(round(30, 50, 4), 2.6, 0.3), orange(), 1, -2.8, 0)); for (const x of [-19.8, 8]) base.add(mesh(cyl(2, 9, 18), steel(), x > 0 ? x : -9, -7.3, x > 0 ? -12 : 12)); g.add(weld(base));
  const jaw = (s: 1 | -1) => { const o = new THREE.Group(), pts: [number, number][] = [[3, -8], [28, -15], [60, 2], [65, 6], [65, 10], [45, 10], [27, -3], [8, 5]], h = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z * s))), gear = new THREE.Group(); o.add(mesh(plate(h, 6, 0.5), orange(), 0, 1, 0), mesh(box(20, 8, 2), rubber(), 55, 4, -s * 11)); gear.add(mesh(cyl(10.6, 5, 40), white(), 0, 3.4, 0)); for (let i = 0; i < 18; i++) { const a = ((i + (s > 0 ? 0.5 : 0)) / 18) * 2 * Math.PI, t = mesh(box(2.6, 5, 2), white(), 11.2 * Math.cos(a), 3.4, 11.2 * Math.sin(a)); t.rotation.y = -a; gear.add(t); } o.add(gear, mesh(cyl(2.2, 1.4, 20), steel(), 0, 7.6, 0)); o.position.z = s > 0 ? -12 : 12; return weld(o); };
  const A = jaw(1), B = jaw(-1); g.add(A, B); g.userData.open = (deg: number) => { A.rotation.y = (deg * Math.PI) / 180; B.rotation.y = -A.rotation.y; }; g.userData.open(30); return g;
}
export function cube() { const s = new THREE.Shape(), a = 10.6; s.moveTo(-a, -a); s.lineTo(a, -a); s.lineTo(a, a); s.lineTo(-a, a); s.closePath(); const g = new THREE.Group(), e = new THREE.ExtrudeGeometry(s, { depth: 21.2, bevelEnabled: true, bevelThickness: 1.4, bevelSize: 1.4, bevelSegments: 4 }); e.translate(0, 0, -10.6); const o = mesh(e, mat('#d8342b', 0.4)); o.position.y = 12; g.add(o); return g; }

/** ნაწილების ადგილი აწყობილ მკლავში: რიგით ერთი მეორეს ეყრდნობა. */
export class ArmModel {
  root = new THREE.Group(); readonly pieces: Record<string, THREE.Group>; private pan = new THREE.Group(); private upper = new THREE.Group(); private fore = new THREE.Group(); private hand = new THREE.Group(); private cords = new THREE.Group(); private sig = '';
  private seats: { on: THREE.Object3D; at: V; turn: THREE.Quaternion }[];
  constructor() {
    this.pieces = { rig: rig(), turn: turn(), arm1: arm1(), arm2: arm2(), claw: claw() }; this.pan.position.y = PAN; this.upper.position.y = UP; this.fore.position.x = LINK; this.hand.position.set(LINK, 0, -2.9); this.hand.rotation.z = (-WRIST * Math.PI) / 180; this.fore.add(this.hand); this.upper.add(this.fore); this.pan.add(this.upper); this.root.add(this.pan, this.cords);
    const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), q = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(a, b, c)), I = new THREE.Quaternion();
    this.seats = [{ on: this.root, at: [0, 7.6, 0], turn: new THREE.Quaternion().setFromAxisAngle(Y, Math.PI) }, { on: this.pan, at: [0, 0, 0], turn: I }, { on: this.pan, at: [0, UP, -13.25], turn: q(Y, Z, X) }, { on: this.upper, at: [0, 0, 0], turn: I }, { on: this.upper, at: [LINK, 0, -8.75], turn: q(X, Z, Y.clone().negate()) }, { on: this.fore, at: [0, 0, 0], turn: I }, { on: this.hand, at: [0, -30, -12], turn: I }, { on: this.hand, at: [0, 0, 0], turn: I }];
  }
  /** ნაწილი თავის ადგილას მკლავში; slot რიგითი ნომერია. */
  mount(o: THREE.Object3D, slot: number) { const s = this.seats[slot]; if (o.parent !== s.on) s.on.add(o); o.position.set(...s.at); o.quaternion.copy(s.turn); }
  /** slots: რომელი ადგილებია შევსებული. grip: თითები კუბს უჭერს. */
  pose(q: Pose, slots: boolean[], grip: boolean) {
    const rad = Math.PI / 180; this.pan.rotation.y = Math.PI + q[0] * rad; this.upper.rotation.z = q[1] * rad; this.fore.rotation.z = (q[2] - 180) * rad; this.pieces.claw.userData.open(Math.max(grip ? 13 : 0, jawOf(q[3])));
    const sig = [q.slice(1, 3).map((x) => x.toFixed(1)), q[0].toFixed(1), slots.map(Number)].join(); if (sig === this.sig) return; this.sig = sig; for (const c of this.cords.children) (c as THREE.Mesh).geometry.dispose(); this.cords.clear(); this.root.updateMatrixWorld(true); const way = (pts: [THREE.Object3D, V][]) => pts.map(([o, p]) => this.root.worldToLocal(o.localToWorld(new THREE.Vector3(...p)))), hole: [THREE.Object3D, V][] = [[this.pan, [-23, 12, -8]], [this.pan, [-24, 3, -8]]];
    const lines: [number, [THREE.Object3D, V][]][] = [[2, [[this.pan, [-4, UP - 18, -9.6]], [this.pan, [-10, UP - 21, -9.2]], ...hole]], [4, [[this.upper, [LINK - 17.6, 0, -5]], [this.upper, [LINK - 25, 0, -6]], [this.upper, [40, 0, -5]], [this.upper, [18, 1, -6]], [this.pan, [-16, UP + 6, -7]], [this.pan, [-25, UP - 14, -8]], ...hole]], [6, [[this.hand, [-17.6, -26.4, -12]], [this.hand, [-24, -27, -11]], [this.fore, [52, -12, -8]], [this.fore, [28, -4, -5]], [this.fore, [6, 12, -4]], [this.upper, [LINK - 20, 12, -6]], [this.upper, [40, 8, -5]], [this.upper, [18, 8, -5]], [this.pan, [-22, UP + 12, -9]], [this.pan, [-30, UP - 12, -9]], ...hole]]];
    for (const [slot, pts] of lines) if (slots[slot]) { const p = way(pts); ['#7a4a2a', '#c62f2f', '#ee8a1d'].forEach((color, i) => { const k = (i - 1) * 1.5, c = new THREE.CatmullRomCurve3(p.map((v) => v.clone().add(new THREE.Vector3(k * Math.abs(Math.cos(this.pan.rotation.y)) * 0.6, k * 0.5, k * 0.8))), false, 'centripetal'), o = mesh(new THREE.TubeGeometry(c, pts.length * 7, 0.7, 6), mat(color, 0.5)); o.userData.mark = true; this.cords.add(o); }); }
  }
}
export { TIP };
