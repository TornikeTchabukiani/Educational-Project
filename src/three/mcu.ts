import * as THREE from 'three';
import { holeOf, LEFT, rightOf } from '../model/board';
import { nanoPins, silk } from '../model/mcu';
import type { BoardSize, Part } from '../model/types';
import { H } from './parts';

/** Arduino Nano ნამდვილი ზომებით, მილიმეტრებში. დაფის პლატა შავ სამაგრებზე დგას და ხვრელებს 2.5 მმ-ით სცილდება. */
const LONG = 43.2, WIDE = 17.8, STAND = 2.5, THICK = 1.6, TOP = STAND + THICK, P = 2.54;
const mat = (color: string, roughness = 0.5, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); return o; };
const box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z), cyl = (r: number, h: number, s = 20) => new THREE.CylinderGeometry(r, r, h, s);
/** მომრგვალებული მართკუთხედი, რომელიც y ღერძის გასწვრივ არის გამოწნეხილი. */
function slab(w: number, d: number, h: number, r: number, bevel = 0.15) {
  const s = new THREE.Shape(), a = w / 2 - bevel, b = d / 2 - bevel; s.moveTo(-a + r, -b); s.lineTo(a - r, -b); s.quadraticCurveTo(a, -b, a, -b + r); s.lineTo(a, b - r); s.quadraticCurveTo(a, b, a - r, b); s.lineTo(-a + r, b); s.quadraticCurveTo(-a, b, -a, b - r); s.lineTo(-a, -b + r); s.quadraticCurveTo(-a, -b, -a + r, -b);
  const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * bevel, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 6 }); g.rotateX(-Math.PI / 2); g.translate(0, bevel, 0); return g;
}
const px = 26;
function picture(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) { const e = document.createElement('canvas'); e.width = w; e.height = h; const c = e.getContext('2d')!; draw(c); const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
const X = (x: number) => (x + LONG / 2) * px, Z = (z: number) => (z + WIDE / 2) * px;
/** ფეხის ადგილი პლატაზე: 1–15 წინ (z > 0), 16–30 უკან. */
const pad = (i: number): [number, number] => [(i < 15 ? i - 7 : 22 - i) * P, i < 15 ? 3 * P : -3 * P];

const printed = () => picture(LONG * px, WIDE * px, (c) => {
  c.fillStyle = '#0a5a78'; c.fillRect(0, 0, LONG * px, WIDE * px);
  // სპილენძის გზები ნიღბის ქვეშ ოდნავ ღიად ჩანს
  c.strokeStyle = '#11708f'; c.lineWidth = 0.32 * px; c.lineJoin = 'round';
  for (let i = 0; i < 30; i++) { const [x, z] = pad(i), s = Math.sign(z), far = Math.min(1, Math.abs(x + 1) / 16), end = (x + 1) * 0.3; c.beginPath(); c.moveTo(X(x), Z(z)); c.lineTo(X(x), Z(z - s * (1.6 + 2 * far))); c.lineTo(X(x + (end - x) * 0.75), Z(s * (1.6 + 1.6 * (1 - far)))); c.lineTo(X(end), Z(s * 1.4)); c.stroke(); }
  c.fillStyle = '#c9a24a'; for (let i = 0; i < 30; i++) { const [x, z] = pad(i); if (i === 0) c.fillRect(X(x) - 0.85 * px, Z(z) - 0.85 * px, 1.7 * px, 1.7 * px); else { c.beginPath(); c.arc(X(x), Z(z), 0.86 * px, 0, 7); c.fill(); } }
  c.fillStyle = '#f4f8f8'; c.textAlign = 'center'; c.textBaseline = 'middle';
  nanoPins.forEach((id, i) => { const [x, z] = pad(i), t = silk(id); c.font = `700 ${1.3 * px}px "Arial Narrow", Arial, sans-serif`; c.fillText(t, X(x), Z(z - Math.sign(z) * 1.95), 2.2 * px); });
  c.font = `700 ${1.15 * px}px Arial, sans-serif`; [['L', 0], ['PWR', 1], ['RX', 2], ['TX', 3]].forEach(([t, i]) => c.fillText(t as string, X(10.2), Z(-3 + (i as number) * 2)));
  c.save(); c.translate(X(-11.8), Z(0)); c.rotate(-Math.PI / 2); c.font = `700 ${1.7 * px}px Arial, sans-serif`; c.fillText('NANO', 0, 0); c.restore();
  c.strokeStyle = '#f4f8f8'; c.lineWidth = 0.14 * px; c.strokeRect(X(-20.9), Z(-4.2), 5.5 * px, 8.4 * px);
  for (const [x, z] of [[-20.3, -7.6], [-20.3, 7.6], [20.3, -7.6], [20.3, 7.6]]) { c.fillStyle = '#062f40'; c.beginPath(); c.arc(X(x), Z(z), 0.75 * px, 0, 7); c.fill(); }
});
const chipTop = () => picture(256, 256, (c) => { c.fillStyle = '#1b1c1e'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#c4c9cc'; c.font = '600 40px Arial, sans-serif'; c.textAlign = 'center'; c.fillText('ATMEGA', 128, 104); c.fillText('328P', 128, 150); c.font = '500 26px Arial, sans-serif'; c.fillText('AU 2612', 128, 190); c.fillStyle = '#45484c'; c.beginPath(); c.arc(34, 222, 13, 0, 7); c.fill(); });

/** Mini-USB ბუდე: ლითონის გარსი, რომლის შიგნით ენა მოჩანს. */
function port() {
  const g = new THREE.Group(), shell = mat('#c9ced2', 0.28, 0.9); const s = new THREE.Shape([[-3.8, 0], [3.8, 0], [3.8, 2.5], [3.1, 3.9], [-3.1, 3.9], [-3.8, 2.5]].map(([x, y]) => new THREE.Vector2(x, y)));
  s.holes.push(new THREE.Path([[-3.4, 0.4], [-3.4, 2.4], [-2.85, 3.5], [2.85, 3.5], [3.4, 2.4], [3.4, 0.4]].map(([x, y]) => new THREE.Vector2(x, y))));
  const tube = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 9, bevelEnabled: false }), shell), back = mesh(box(6.8, 3.2, 0.4), shell, 0, 1.95, 0.4), tongue = mesh(box(4.6, 1, 7), mat('#202327', 0.6), 0, 2.3, 4.2); g.add(tube, back, tongue);
  for (let i = -2; i <= 2; i++) g.add(mesh(box(0.35, 0.12, 6), mat('#d9b04c', 0.3, 0.8), i * 0.8, 1.76, 4.4)); g.rotation.y = Math.PI / 2; return g;
}
/**
 * კაბელი: შტეკერი ბუდეშია, სადენი კი დაფიდან უმოკლესი გზით გადის და სხვა კომპონენტებს არ ეხლართება.
 * out: USB ბუდე დაფის მარჯვენა კიდესთან არის და სადენი პირდაპირ მიდის; up: გვერდით წყარო ან სხვა კომპონენტი დგას,
 * ამიტომ კუთხოვანი შტეკერი სადენს ზემოდან, დაფის უკან ატარებს. back: რომელი მხარეა დაფის უკან.
 */
function cable(way: 'out' | 'up', back: number) {
  const g = new THREE.Group(), black = mat('#26292d', 0.55), rib = (r: number, x: number, y: number, z: number, turn?: 'x' | 'z') => { const m = mesh(cyl(r, 0.9), black, x, y, z); if (turn) m.rotation[turn] = Math.PI / 2; g.add(m); }; g.add(mesh(box(2.6, 3, 6.6), mat('#c9ced2', 0.28, 0.9), way === 'up' ? 0.4 : 3.2, 1.95, 0));
  let path: number[][];
  if (way === 'up') { const plug = new THREE.Mesh(slab(5, 8.6, 9, 1.4, 0.7), black); plug.position.set(3.6, -1.6, 0); g.add(plug); for (let i = 0; i < 3; i++) rib(2.3 - i * 0.18, 3.6, 7.8 + i * 1.4, 0); path = [[3.6, 8, 0], [3.6, 13, 0], [3.6, 16.5, back * 5], [3.6, 16, back * 14], [3.6, 8, back * 30], [3.6, -6, back * 40], [4, -10.4, back * 52], [6, -10.4, back * 80], [10, -10.4, back * 120]]; }
  else { const plug = new THREE.Mesh(slab(11, 9.6, 7, 1.4, 0.7), black); plug.position.set(9.6, -1.6, 0); g.add(plug); for (let i = 0; i < 4; i++) rib(2.7 - i * 0.18, 16 + i * 1.5, 1.9, 0, 'z');
    path = [[14, 1.9, 0], [24, 1.6, 0], [34, -4, back * 0.5], [44, -9.6, back * 2], [62, -10.4, back * 7], [90, -10.4, back * 16], [130, -10.4, back * 24], [240, -10.4, back * 40]]; }
  const c = new THREE.CatmullRomCurve3(path.map(([x, y, z]) => new THREE.Vector3(x, y, z))); g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 90, 1.75, 12), black)); return g;
}
export function nano(p: Part, size: BoardSize = 'half'): THREE.Group {
  const at = (id: string) => { const h = holeOf(p.board[id][0]); return new THREE.Vector3(h.x, H, h.z); }, g = new THREE.Group(), b = new THREE.Group();
  const one = at('TX'), along = at('D12').sub(one).normalize(), across = at('VIN').sub(one).normalize(), mid = at('D12').lerp(at('VIN'), 0.5);
  b.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(along, new THREE.Vector3(0, 1, 0), across.negate())); b.position.copy(mid);
  const board = mat('#0a5a78', 0.42), pcb = mesh(slab(LONG, WIDE, THICK, 0.6), board, 0, STAND, 0); b.add(pcb);
  const face = mesh(new THREE.PlaneGeometry(LONG - 0.35, WIDE - 0.35).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: printed(), roughness: 0.42 }), 0, TOP + 0.012, 0); b.add(face);
  const gold = mat('#d6b155', 0.3, 0.85), solder = mat('#d3d7da', 0.22, 0.9), black = mat('#1d1f22', 0.6);
  for (const z of [3 * P, -3 * P]) b.add(mesh(box(15 * P - 0.1, STAND - 0.05, 2.4), black, 0, STAND / 2, z));
  for (let i = 0; i < 30; i++) { const [x, z] = pad(i); b.add(mesh(box(0.62, 4.6, 0.62), gold, x, -1.4, z), mesh(box(0.6, 1.1, 0.6), gold, x, TOP + 0.45, z)); const s = mesh(new THREE.ConeGeometry(0.82, 0.7, 18), solder, x, TOP + 0.3, z); b.add(s); }
  // მიკროკონტროლერი ნამდვილ Nano-ზეც 45°-ით არის შემობრუნებული
  const mcu = new THREE.Group(); mcu.position.set(-1, TOP, 0); mcu.rotation.y = Math.PI / 4; mcu.add(mesh(slab(6.6, 6.6, 1.05, 0.2, 0.12), mat('#1b1c1e', 0.5), 0, 0.12, 0), mesh(new THREE.PlaneGeometry(6.3, 6.3).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: chipTop(), roughness: 0.5 }), 0, 1.18, 0));
  for (let k = 0; k < 4; k++) { const side = new THREE.Group(); side.rotation.y = (k * Math.PI) / 2; for (let i = 0; i < 8; i++) { const u = (i - 3.5) * 0.78; side.add(mesh(box(0.34, 0.14, 0.6), solder, u, 0.62, 3.5), mesh(box(0.34, 0.6, 0.14), solder, u, 0.34, 3.82), mesh(box(0.34, 0.14, 0.6), solder, u, 0.09, 4.1)); } mcu.add(side); } b.add(mcu);
  // გადატვირთვის ღილაკი
  const key = new THREE.Group(); key.position.set(6.1, TOP, 0); key.add(mesh(slab(3.6, 6, 1.5, 0.3), mat('#d5d9dc', 0.3, 0.75)), mesh(slab(1.8, 2.9, 0.9, 0.5), mat('#f3f1ea', 0.5), 0, 1.45, 0)); for (const s of [-1, 1]) key.add(mesh(box(2, 0.3, 1.1), solder, 0, 0.15, s * 3.4)); key.traverse((o) => { o.userData.key = 'reset'; }); b.add(key);
  const pads = nanoPins.map((id) => [id, at(id)] as const); g.userData.padAt = (v: THREE.Vector3) => pads.find(([, q]) => Math.hypot(q.x - v.x, q.z - v.z) < 1.25)?.[0];
  // დაფის შუქდიოდები: L, PWR, RX, TX
  const lit = ['#ff9d0a', '#1fd655', '#ffb31a', '#ffb31a'].map((c, i) => { const z = -3 + i * 2, m = new THREE.MeshStandardMaterial({ color: '#e9e4d2', roughness: 0.35, emissive: c, emissiveIntensity: 0 }), l = mesh(slab(1.0, 0.8, 0.55, 0.1, 0.06), m, 12.6, TOP, z), halo = mesh(new THREE.CircleGeometry(1.15, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }), 12.6, TOP + 0.62, z); halo.raycast = () => {}; b.add(l, halo); for (const s of [-1, 1]) b.add(mesh(box(0.35, 0.4, 0.8), solder, 12.6 + s * 0.68, TOP + 0.2, z)); return { c: new THREE.Color(c), m, halo }; });
  g.userData.lamps = (x: number[]) => lit.forEach((q, i) => { q.m.color.set('#e9e4d2').lerp(q.c, Math.min(1, x[i] * 1.5)); q.m.emissiveIntensity = 1.6 * x[i]; (q.halo.material as THREE.MeshBasicMaterial).opacity = 0.42 * x[i]; });
  // ICSP კონექტორი
  b.add(mesh(box(5, 2.3, 7.6), black, -18.1, TOP + 1.15, 0)); for (const x of [-1, 1]) for (const z of [-1, 0, 1]) b.add(mesh(box(0.62, 8.6, 0.62), gold, -18.1 + (x * P) / 2, TOP + 4.3, z * P));
  // კვარცი, კონდენსატორები და რეზისტორები
  b.add(mesh(slab(1.3, 3.2, 0.9, 0.2), mat('#c8cdd1', 0.3, 0.8), -8.6, TOP, -2.4)); for (const [x, z, c] of [[-8.6, 1.4, '#b79b72'], [-8.6, 3, '#b79b72'], [3.2, -4, '#1f2124'], [3.2, 4, '#1f2124'], [-5.6, 4.2, '#b79b72']] as [number, number, string][]) { b.add(mesh(box(1.1, 0.6, 0.85), mat(c, 0.6), x, TOP + 0.3, z)); for (const s of [-1, 1]) b.add(mesh(box(0.32, 0.64, 0.88), solder, x + s * 0.7, TOP + 0.32, z)); }
  const usb = port(); usb.position.set(LONG / 2 - 8, TOP, 0); b.add(usb);
  // კაბელი მხოლოდ მაშინ ჩანს, როცა დაფა USB-დან იკვებება
  const cord = cable((along.x > 0.5 && rightOf(size) - at('D12').x < 13) || (along.x < -0.5 && at('D12').x - LEFT < 13) ? 'out' : 'up', along.x < -0.5 ? 1 : -1); cord.position.set(LONG / 2 - 0.5, TOP, 0); g.userData.control = (v: number) => { if (v) b.add(cord); else cord.removeFromParent(); }; g.userData.control(p.control ?? 1);
  g.add(b); return g;
}
