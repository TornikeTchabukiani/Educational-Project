import * as THREE from 'three';
import { UPPER } from '../projects/bench';
import { EYE, STAND } from '../projects/tower';
import { tank, wood, type V } from './garden';
import { beaker, box, cyl, mat, mesh, sonar, tube } from './modules';
import { weld } from './weld';

const H = STAND * 10, { w: W, d: D, h: TOP } = UPPER, dark = () => mat('#39424a', 0.45);
/** კოშკი: ოთხი ფეხი, ირიბი ძელაკები და თარო. */
export function stand() {
  const g = new THREE.Group(), leg = mat('#ffffff', 0.7, 0, { map: wood('#c99a63', '#6b431f', 7, 256, 512) }), lt = mat('#ffffff', 0.7, 0, { map: wood('#d6aa72', '#7a4e26', 90) }), X = 62, Z = 42, top = H - 8, up = new THREE.Vector3(0, 1, 0);
  for (const x of [-X, X]) for (const z of [-Z, Z]) g.add(mesh(box(10, top, 10), leg, x, top / 2, z), mesh(box(13, 3, 13), mat('#3c4348', 0.5), x, 1.5, z));
  const bar = (a: V, b: V, t: number, w: number) => { const p = new THREE.Vector3(...a), q = new THREE.Vector3(...b), d = q.clone().sub(p), o = mesh(box(t, d.length(), w), lt); o.position.copy(p).add(q).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(up, d.normalize()); g.add(o); }, half = (top + 20) / 2;
  for (const x of [-X - 6.4, X + 6.4]) { bar([x, 20, -Z], [x, half, Z], 3.2, 7); bar([x, half, -Z], [x, top - 12, Z], 3.2, 7); } bar([-X, 20, -Z - 6.4], [X, half, -Z - 6.4], 7, 3.2); bar([-X, half, -Z - 6.4], [X, top - 12, -Z - 6.4], 7, 3.2);
  for (const y of [14, half, top - 5]) for (const z of [-Z - 5, Z + 5]) if (y !== half || z < 0) g.add(mesh(box(2 * X + 10, 8, 3), lt, 0, y, z)); for (const y of [14, half, top - 5]) for (const x of [-X - 5, X + 5]) g.add(mesh(box(3, 8, 2 * Z + 4), lt, x, y, 0));
  for (const x of [-X, X]) for (const y of [14, top - 5]) { const s = mesh(cyl(1.7, 1, 18), mat('#b9bec1', 0.3, 0.9), x, y, Z + 7); s.rotation.x = Math.PI / 2; g.add(s); } g.add(mesh(box(2 * X + 22, 8, 2 * Z + 20), leg, 0, H - 4, 0)); return g;
}
/** თითბერის ონკანი წითელი სახელურით: turn 0-დან 1-მდე ხსნის. */
function tap() {
  const g = new THREE.Group(), br = mat('#c9a24d', 0.28, 0.85), ring = (r: number, l: number, x: number, s = 32) => { const o = mesh(cyl(r, l, s), br, x, 0, 0); o.rotation.z = Math.PI / 2; g.add(o); }; ring(8, 3.4, 2, 6); ring(4.4, 24, 12); ring(6.6, 12, 17); g.add(tube([[22, 0, 0], [29, -0.6, 0], [33, -5, 0], [33.4, -15, 0]], 4.1, br), mesh(cyl(4.9, 4), br, 33.4, -15, 0), mesh(cyl(2.4, 9), br, 17, 9, 0));
  const k = new THREE.Group(), red = mat('#cf3324', 0.35); k.add(mesh(box(26, 2.6, 6), red, 9, 0, 0), mesh(cyl(4, 3), red)); k.position.set(17, 14, 0); g.add(k); return { g, turn: (open: number) => { k.rotation.y = (-(1 - open) * Math.PI) / 2; } };
}
const wet = (opacity = 0.75) => new THREE.MeshPhysicalMaterial({ color: '#8fd0f2', roughness: 0.03, transparent: true, opacity });
/** ჩამომავალი წყლის ჭავლი: set ზედა და ქვედა წერტილს და ნაკადს იღებს. */
export function fall(r: number) { const o = mesh(cyl(r, 1, 18, r * 1.35).translate(0, -0.5, 0), wet()); o.castShadow = false; o.userData.mark = true; o.visible = false; return { o, set: (top: number, bottom: number, share: number) => { o.visible = share > 0.02 && top > bottom + 1; if (!o.visible) return; const k = 0.35 + 0.65 * Math.sqrt(Math.min(1, share)); o.position.y = top; o.scale.set(k, top - bottom, k); } }; }
/** ზედა ავზი ონკანით, გადამღვრელი მილის ქანჩითა და მილის სამაგრით. */
export function upper() {
  const t = tank(W, D, TOP), v = tap(), jet = fall(1.7); v.g.position.set(W / 2 + 1, 12, 8); v.turn(0.6); t.g.add(v.g); const nut = mesh(cyl(8, 5, 6), mat('#2c3a33', 0.5), -W / 2 - 3.6, 90, 24), hole = mesh(cyl(4.4, 5.2, 24), mat('#14181a', 0.7), -W / 2 - 3.7, 90, 24); for (const o of [nut, hole]) { o.rotation.z = Math.PI / 2; t.g.add(o); }
  t.g.add(mesh(box(16, 6, 6), dark(), -58, TOP + 4, -14), mesh(box(6, 24, 12), dark(), -67, TOP - 4, -14)); jet.o.position.set(-40, 0, -14); t.g.add(jet.o); return { g: t.g, level: t.level, tap: v, jet };
}
/** გადამღვრელი მილი: ავზზე დაკიდებული (კოშკზე ან მაგიდაზე) ან ცალკე მდებარე. */
export function drain() {
  const g = new THREE.Group(), clear = () => new THREE.MeshPhysicalMaterial({ color: '#d8eef6', roughness: 0.1, transparent: true, opacity: 0.4, depthWrite: false }), pipe = (pts: V[]) => { const o = tube(pts, 4.6, clear(), 140); o.renderOrder = 6; return o; }, x = -109, hang = (end: number) => pipe([[-W / 2 + 3, 90, 24], [-W / 2 - 14, 90, 24], [x + 14, 89.5, 24], [x + 4, 86, 24], [x, 76, 24], [x, 62, 24], [x, (62 + end) / 2, 24], [x, end, 24]]);
  const high = new THREE.Group(), low = new THREE.Group(), lie = new THREE.Group(), flow = mesh(cyl(2.6, 1, 16).translate(0, -0.5, 0), wet(0.6), x, 76, 24); flow.userData.mark = true; flow.castShadow = false; flow.scale.y = 144; high.add(hang(98 - H), flow); low.add(hang(14)); lie.add(pipe([[24, 4.8, -76], [0, 4.8, -76], [-14, 4.8, -73], [-20, 4.8, -60], [-20, 4.8, 0], [-20, 4.8, 80]])); g.add(high, low, lie); return { g, pose: (k: 'high' | 'low' | 'lie') => { high.visible = k === 'high'; low.visible = k === 'low'; lie.visible = k === 'lie'; }, run: (on: boolean) => { flow.visible = on; } };
}
export const cup = () => beaker(38, 96);
/** HC-SR04 მაგიდისთვის: ავზზე სამაგრით ქვემოთ იყურება, მაგიდაზე კი ზურგზე წევს. */
export function ranger() {
  const g = new THREE.Group(), rig = new THREE.Group(), s = sonar(), lying = new THREE.Group(), s2 = sonar(), FACE = EYE * 10 + 2, back = -D / 2 + 4; s.rotation.x = Math.PI; s.position.y = FACE + 12.6; rig.add(s); s2.position.y = 2.4; lying.add(s2); const m = dark();
  rig.add(mesh(box(50, 26, 3.4), m, 0, TOP + 1, back - 3.1), mesh(box(50, 3.4, 10), m, 0, TOP + 5, back + 1), mesh(box(50, 13, 2.6), m, 0, TOP - 1, back + 5)); for (const x of [-20.5, 20.5]) { rig.add(mesh(box(6, FACE + 20 - TOP, 4.4), m, x, (FACE + 20 + TOP) / 2, back - 2.6), mesh(box(6, 3.6, 62), m, x, FACE + 19, back + 27)); for (const z of [-8.3, 8.3]) rig.add(mesh(cyl(1.5, 5), mat('#d9dde0', 0.3, 0.9), x, FACE + 15, z), mesh(cyl(1.9, 1.3), mat('#b9bec1', 0.3, 0.9), x, FACE + 21.4, z)); }
  // იმპულსი და ექო შენელებულად
  let far = 60; const waves = Array.from({ length: 6 }, (_, i) => { const o = new THREE.Mesh(new THREE.TorusGeometry(1, 0.045, 6, 30, 1).rotateZ(-Math.PI / 2 - 0.5), new THREE.MeshBasicMaterial({ color: i < 3 ? '#ff8a00' : '#1c8fd6', transparent: true, depthWrite: false })); o.visible = false; o.userData.mark = true; o.renderOrder = 7; rig.add(o); return o; });
  weld(rig, (o) => !!o.userData.mark); weld(lying); g.add(rig, lying); g.userData.far = (mm: number) => { far = mm; }; g.userData.pose = (up: boolean) => { rig.visible = up; lying.visible = !up; };
  g.userData.glow = (on: number) => { const t = (performance.now() / 1300) % 1; waves.forEach((o, i) => { const echo = i > 2, q = 2 * t - (i % 3) * 0.17 - (echo ? 1 : 0), r = q * far; o.visible = on > 0 && q > 0.04 && q < 1; if (!o.visible) return; const R = 8 + 0.25 * r; o.scale.set(R, R, R); o.rotation.z = echo ? Math.PI : 0; o.position.set(echo ? 13 : -13, FACE - (echo ? far - r : r) + (echo ? -R * 0.9 : R * 0.9), 0); (o.material as THREE.MeshBasicMaterial).opacity = 0.9 - 0.45 * q; }); };
  g.userData.pose(true); return g;
}
