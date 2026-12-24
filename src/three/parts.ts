import * as THREE from 'three';
import { holeOf } from '../model/board';
import { ledColors } from '../model/library';
import type { Jumper, Part } from '../model/types';

/** დაფის სისქე; ყველა ზომა მილიმეტრებშია. */
export const H = 8.5;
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
/** ვერტიკალური კორპუსი ორი ფეხით; ლოკალური x ღერძი a-დან b-სკენაა. */
function radial(a: V3, b: V3, body: THREE.Object3D, h: number, foot = 1.27) {
  const g = new THREE.Group(), c = a.clone().lerp(b, 0.5), d = b.clone().sub(a).normalize();
  body.position.copy(up(c, h)); body.rotation.y = Math.atan2(-d.z, d.x);
  g.add(leg(a, up(c, h).addScaledVector(d, -foot)), leg(b, up(c, h).addScaledVector(d, foot)), body);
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
function led(p: Part, a: V3, k: V3) {
  const { css } = ledColors[p.params.color];
  const lens = new THREE.MeshPhysicalMaterial({ color: new THREE.Color(css).multiplyScalar(0.62), emissive: css, emissiveIntensity: 0, roughness: 0.15, transparent: true, opacity: 0.85 });
  const prof: [number, number][] = [[0, 0], [2.9, 0], [2.9, 1], [2.5, 1], [2.5, 6.1]];
  for (let i = 1; i <= 10; i++) prof.push([2.5 * Math.cos((i / 20) * Math.PI), 6.1 + 2.5 * Math.sin((i / 20) * Math.PI)]);
  const body = new THREE.Group(), glow = halo(css);
  // გაკრული მხარე კათოდია
  const flat = mesh(box(0.5, 1, 3), lens); flat.position.set(2.7, 0.5, 0);
  glow.position.y = 5.5; body.add(mesh(lathe(prof), lens), flat, glow);
  const g = radial(a, k, body, 5.5);
  g.userData.glow = (x: number) => { lens.emissiveIntensity = 2.4 * x; glow.visible = x > 0.02; glow.scale.setScalar(10 + 22 * x); glow.material.opacity = Math.min(0.9, x); };
  return g;
}
function electrolytic(p: Part, a: V3, b: V3) {
  const k = Math.min(1.7, Math.max(0.75, (p.params.capacitance / 1e-4) ** 0.22)), r = 3.15 * k, h = 11 * k, body = new THREE.Group();
  const can = mesh(cyl(r, h, 36), mat('#1f3a68', 0.35)); can.position.y = h / 2;
  const top = mesh(cyl(r * 0.86, 0.1, 36), mat('#d4d7da', 0.3, 0.8)); top.position.y = h + 0.05;
  const stripe = mesh(new THREE.CylinderGeometry(r + 0.03, r + 0.03, h * 0.99, 12, 1, true, Math.PI / 2 - 0.4, 0.8), mat('#c9d3e2')); stripe.position.y = h / 2;
  for (let i = 0; i < 3; i++) { const m = mesh(box(0.1, 1.6 * k, 0.45), mat('#1f3a68')); m.position.set(r + 0.05, h * (0.25 + i * 0.25), 0); m.rotation.x = Math.PI / 2; body.add(m); }
  body.add(can, top, stripe);
  return radial(a, b, body, 1.3);
}
function ceramic(a: V3, b: V3) {
  const s = mesh(new THREE.SphereGeometry(2.7, 24, 16), mat('#d98b34', 0.55)); s.scale.z = 0.42; s.position.y = 2.2;
  const g = new THREE.Group(); g.add(s);
  return radial(a, b, g, 2.6, 1.6);
}
function texture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function photo(a: V3, b: V3) {
  const face = new THREE.MeshStandardMaterial({ roughness: 0.4, map: texture(128, 128, (g) => {
    g.fillStyle = '#e9d9b0'; g.fillRect(0, 0, 128, 128); g.strokeStyle = '#a3392b'; g.lineWidth = 7; g.beginPath(); g.moveTo(24, 20);
    for (let i = 0; i < 6; i++) { const y = 20 + i * 17; g.lineTo(i % 2 ? 24 : 104, y); g.lineTo(i % 2 ? 24 : 104, y + 17); } g.stroke();
  }) });
  const body = new THREE.Group(), disc = mesh(cyl(2.55, 1.6), mat('#efe3c2', 0.5)), f = mesh(new THREE.CircleGeometry(2.4, 28), face);
  disc.position.y = 0.8; f.rotation.x = -Math.PI / 2; f.position.y = 1.62; body.add(disc, f);
  return radial(a, b, body, 4);
}
/** TO-92: ბრტყელი მხარე, წარწერით, დამკვირვებლისკენაა, როცა პირველი ფეხი მარცხნივაა. */
function to92(first: V3, mid: V3, last: V3, name: string) {
  const g = new THREE.Group(), s = new THREE.Shape();
  s.absarc(0, 0, 2.4, -0.55, Math.PI + 0.55, false); s.closePath();
  const body = new THREE.Group(), solid = mesh(new THREE.ExtrudeGeometry(s, { depth: 4.8, bevelEnabled: false, curveSegments: 24 }), mat('#1d1e20', 0.45));
  solid.rotation.x = -Math.PI / 2;
  const t = texture(256, 256, (c) => { c.fillStyle = '#1d1e20'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#d9dcdf'; c.font = '600 52px sans-serif'; c.textAlign = 'center'; c.fillText(name.slice(0, 2), 128, 110); c.fillText(name.slice(2), 128, 175); });
  const label = mesh(new THREE.PlaneGeometry(3.9, 4.4), new THREE.MeshStandardMaterial({ map: t, roughness: 0.5 })); label.position.set(0, 2.4, 2.4 * Math.sin(0.55) + 0.02);
  const d = last.clone().sub(first).normalize();
  body.add(solid, label); body.position.copy(up(mid, 5)); body.rotation.y = Math.atan2(-d.z, d.x);
  [first, mid, last].forEach((q, i) => g.add(leg(q, up(mid, 5).addScaledVector(d, (i - 1) * 1.27))));
  g.add(body);
  return g;
}
function trimmer(a: V3, w: V3, b: V3) {
  const g = new THREE.Group(), body = new THREE.Group(), knob = new THREE.Group(), d = b.clone().sub(a).normalize();
  const cap = mesh(cyl(3.4, 2.4), mat('#f0f0ec', 0.5)), mark = mesh(box(0.7, 0.2, 3), mat('#c62f2f'));
  mark.position.set(0, 1.25, -1.6); knob.add(cap, mark); knob.position.set(0, 7, -1.2);
  const base = mesh(box(9.5, 5.4, 9.5), mat('#2b62ad', 0.5)); base.position.set(0, 3.1, -1.2);
  body.add(base, knob); body.position.copy(up(w, 0.4)); body.rotation.y = Math.atan2(-d.z, d.x);
  for (const q of [a, w, b]) g.add(wire([under(q), up(q, 1)], 0.28, lead()));
  g.add(body);
  g.userData.control = (x: number) => { knob.rotation.y = (0.5 - x) * 4.7; };
  return g;
}
function dip(a: V3, b: V3) {
  const g = new THREE.Group(), body = new THREE.Group(), c = a.clone().lerp(b, 0.5), d = b.clone().sub(a).normalize();
  const base = mesh(box(4.7, 4.5, 9.8), mat('#b3231f', 0.45)), slot = mesh(box(1.8, 0.1, 4.4), mat('#1d1e20')), knob = mesh(box(1.6, 1.4, 1.8), mat('#f3f3f0'));
  base.position.y = 2.6; slot.position.y = 4.87; knob.position.y = 5.3;
  body.add(base, slot, knob); body.position.copy(up(c, 0)); body.rotation.y = Math.atan2(d.x, d.z);
  for (const q of [a, b]) g.add(wire([under(q), up(q, 1)], 0.3, lead()));
  g.add(body);
  g.userData.control = (x: number) => { knob.position.z = x ? -1.25 : 1.25; (knob.material as THREE.MeshStandardMaterial).color.set(x ? '#8fe0a5' : '#f3f3f0'); };
  return g;
}
function tact(pins: V3[]) {
  const g = new THREE.Group(), c = pins.reduce((s, q) => s.add(q), new THREE.Vector3()).multiplyScalar(1 / pins.length);
  const base = mesh(box(6, 3.4, 6), mat('#1d1e20')), plate = mesh(box(6, 0.4, 6), mat('#cfd3d6', 0.3, 0.8)), cap = mesh(cyl(1.75, 2), mat('#1d1e20', 0.4));
  base.position.copy(up(c, 2)); plate.position.copy(up(c, 3.9)); cap.position.copy(up(c, 4.9));
  for (const q of pins) g.add(leg(q, up(c, 1.6).lerp(up(q, 1.6), 0.6)));
  g.add(base, plate, cap);
  g.userData.control = (x: number) => { cap.position.y = H + (x ? 4.2 : 4.9); };
  return g;
}
/** კვების მოდული ორივე წყვილ ზოლში ჯდება, როგორც გავრცელებული MB102. */
function supply(p: Part) {
  const g = new THREE.Group(), x = holeOf('BP1').x - 1.2, black = mat('#1d1e20', 0.45), put = (o: THREE.Mesh, px: number, y: number, z: number) => { o.position.set(x + px, H + y, z); g.add(o); };
  put(mesh(box(15, 1.6, 53), mat('#0b6b4f')), -9, 4, 0);
  for (const h of Object.values(p.board).flat()) { const q = at(h); g.add(wire([under(q), up(q, 4), new THREE.Vector3(x - 3, H + 4, q.z)], 0.32, lead())); }
  put(mesh(box(9, 10, 13), black), -11, 9.8, -14); put(mesh(box(6.5, 1.8, 3.5), black), -8, 5.7, 17);
  const t = texture(256, 128, (c) => { c.fillStyle = '#0c1512'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#ff5a4a'; c.font = '700 84px monospace'; c.textAlign = 'center'; c.fillText(`${Number(p.params.voltage.toPrecision(3))}V`, 128, 94); });
  const screen = mesh(box(12, 1.2, 6.5), black); put(screen, -9, 5.4, 4);
  const face = mesh(new THREE.PlaneGeometry(11, 5.5), new THREE.MeshBasicMaterial({ map: t })); face.rotation.x = -Math.PI / 2; put(face, -9, 6.03, 4);
  return g;
}

export function makePart(p: Part): THREE.Group {
  const h = (pin: string, n = 0) => at(p.board[pin][n]);
  const g = ((): THREE.Group => {
    switch (p.def) {
      case 'supply': return supply(p);
      case 'resistor': return resistor(p, h('1'), h('2'));
      case 'potentiometer': return trimmer(h('1'), h('W'), h('2'));
      case 'photoresistor': return photo(h('1'), h('2'));
      case 'capacitor': return ceramic(h('1'), h('2'));
      case 'capacitor-pol': return electrolytic(p, h('+'), h('-'));
      case 'inductor': return inductor(h('1'), h('2'));
      case 'led': return led(p, h('A'), h('K'));
      case 'diode': return diode(h('A'), h('K'));
      case 'npn': return to92(h('E'), h('B'), h('C'), '2N3904');
      case 'pnp': return to92(h('E'), h('B'), h('C'), '2N3906');
      case 'nmos': return to92(h('S'), h('G'), h('D'), '2N7000');
      case 'switch': return dip(h('1'), h('2'));
      case 'button': return tact([h('1'), h('1', 1), h('2'), h('2', 1)]);
      default: throw new Error(`3D მოდელი არ არსებობს: ${p.def}`);
    }
  })();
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
  g.traverse((o) => { if (o instanceof THREE.Mesh) o.castShadow = true; });
  return g;
}
export function dispose(o: THREE.Object3D) {
  o.traverse((q) => {
    if (q instanceof THREE.Mesh || q instanceof THREE.Sprite) {
      q.geometry.dispose();
      for (const m of [q.material].flat() as THREE.MeshStandardMaterial[]) { m.map?.dispose(); m.dispose(); }
    }
  });
}
/** გადამწვარი კომპონენტი შავდება. */
export function char(o: THREE.Object3D) {
  o.traverse((q) => { if (q instanceof THREE.Mesh && 'color' in q.material) { q.material.color.lerp(new THREE.Color('#141210'), 0.8); q.material.roughness = 0.95; } });
}
