import * as THREE from 'three';
import { holeOf } from '../model/board';
import type { LogicScan, Point } from '../model/types';
import { H } from './parts';

/** ლოგიკური ანალიზატორის სადენების ფერები: D0-დან D7-მდე. */
export const leadColors = ['#dfe5e2', '#8a5a2b', '#d23b34', '#e8742a', '#d9a514', '#2f9e55', '#2b66c4', '#7a3f98'];
const GND = '#6f7774', STEP = 4.6, WIDE = 50, DEEP = 28, TALL = 9;
const std = (color: string, roughness = 0.5, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const mesh = (g: THREE.BufferGeometry, m: THREE.Material) => { const o = new THREE.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; return o; };

/** კოლოფი დაფის წინ დგას, იმ ადგილას, სადაც სადენები უმოკლესია და სხვა მოწყობილობა არ დგას. */
export function podSpot(q: LogicScan, taken: Point[]): Point {
  const holes = [q.black, ...q.channels.map((c) => c.red)].filter((h): h is string => !!h).map(holeOf), mean = holes.length ? holes.reduce((s, h) => s + h.x, 0) / holes.length : 0, front = taken.filter(([, z]) => z > 24);
  const free = Array.from({ length: 60 }, (_, i) => mean + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 5).find((x) => front.every(([a]) => Math.abs(a - x) > 48));
  return [free ?? mean, 57];
}

/** კოლოფი, USB კაბელი და რვა ფერადი სადენი კაუჭებით. */
export function makePod(q: LogicScan, [px, pz]: Point): THREE.Group {
  const g = new THREE.Group(), body = new THREE.Group(); body.position.set(px, 0, pz); g.add(body);
  const shape = new THREE.Shape(), a = WIDE / 2, b = DEEP / 2, r = 4; shape.moveTo(-a + r, -b); shape.lineTo(a - r, -b); shape.quadraticCurveTo(a, -b, a, -b + r); shape.lineTo(a, b - r); shape.quadraticCurveTo(a, b, a - r, b); shape.lineTo(-a + r, b); shape.quadraticCurveTo(-a, b, -a, b - r); shape.lineTo(-a, -b + r); shape.quadraticCurveTo(-a, -b, -a + r, -b);
  const shell = mesh(new THREE.ExtrudeGeometry(shape, { depth: TALL - 1.6, bevelEnabled: true, bevelSize: 0.8, bevelThickness: 0.8, bevelSegments: 3, curveSegments: 8 }).rotateX(-Math.PI / 2), std('#33393d', 0.45, 0.25)); shell.position.y = 0.8; body.add(shell);
  // ერთმანეთზე გადაჭდობილი სადენები რომ არ იყოს, ბუდეები ხვრელების რიგს მიჰყვება
  const leads = [...q.channels.map((c, i) => ({ hole: c.red, color: leadColors[i], text: `D${i}` })), { hole: q.black, color: GND, text: 'GND' }], used = leads.flatMap((l, i) => (l.hole ? [i] : [])), sorted = [...used].sort((x, y) => holeOf(leads[x].hole!).x - holeOf(leads[y].hole!).x), slot = leads.map((_, i) => i); used.forEach((s, i) => { slot[sorted[i]] = s; });
  const c = document.createElement('canvas'), K = 20; c.width = WIDE * K; c.height = DEEP * K; const x = c.getContext('2d')!; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillStyle = '#1d2124'; x.beginPath(); x.roundRect(60, 190, WIDE * K - 120, DEEP * K - 240, 40); x.fill(); x.fillStyle = '#fff'; x.font = '700 76px "Noto Sans Georgian", sans-serif'; x.fillText('ლოგიკური ანალიზატორი', WIDE * K / 2, 290, WIDE * K - 180); x.fillStyle = '#9fb3ab'; x.font = '500 62px "Noto Sans Georgian", sans-serif'; x.fillText('8 არხი · 24 MHz', WIDE * K / 2, 410); x.fillStyle = '#5fe08f'; x.beginPath(); x.arc(WIDE * K - 110, 440, 16, 0, 7); x.fill();
  leads.forEach((l, i) => { const at = (WIDE / 2 + (slot[i] - 4) * STEP) * K; x.fillStyle = l.color; x.beginPath(); x.roundRect(at - 42, 74, 84, 78, 16); x.fill(); x.fillStyle = i ? '#fff' : '#1c2723'; x.font = `700 ${l.text.length > 2 ? 36 : 54}px sans-serif`; x.fillText(l.text, at, 115); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const top = new THREE.Mesh(new THREE.PlaneGeometry(WIDE, DEEP).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5, depthWrite: false })); top.position.y = TALL + 0.03; body.add(top);
  leads.forEach((l, i) => {
    const sx = (slot[i] - 4) * STEP, socket = mesh(new THREE.BoxGeometry(3, 3, 1.6), std('#c9a24b', 0.35, 0.8)); socket.position.set(sx, 5, -DEEP / 2 - 1.2); body.add(socket);
    if (!l.hole) return;
    const h = holeOf(l.hole), from = new THREE.Vector3(px + sx, 5, pz - DEEP / 2 - 1.4), dir = new THREE.Vector3(Math.sign(from.x - h.x) * Math.min(0.25, Math.abs(from.x - h.x) / 60), 1, 0.55).normalize(), tip = new THREE.Vector3(h.x, H, h.z), grip = tip.clone().addScaledVector(dir, 4.2), tail = tip.clone().addScaledVector(dir, 11);
    const pin = mesh(new THREE.CylinderGeometry(0.32, 0.22, 7, 10), std('#d5d8da', 0.25, 0.9)), hook = mesh(new THREE.CylinderGeometry(0.95, 0.75, 7, 14), std(l.color, 0.45)), cap = mesh(new THREE.CylinderGeometry(1.15, 1.15, 0.9, 14), std(l.color, 0.4)); const turn = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    for (const [o, d] of [[pin, 1.6], [hook, 7.4], [cap, 11]] as const) { o.quaternion.copy(turn); o.position.copy(tip).addScaledVector(dir, d); g.add(o); }
    const far = from.distanceTo(tail), path = new THREE.CubicBezierCurve3(from, from.clone().add(new THREE.Vector3(0, 1, -far * 0.3)), tail.clone().addScaledVector(dir, far * 0.33), tail); void grip;
    g.add(mesh(new THREE.TubeGeometry(path, 48, 0.5, 8), std(l.color, 0.5)));
  });
  // USB კაბელი მაგიდის წინა კიდისკენ მიდის
  const plug = mesh(new THREE.BoxGeometry(10, 5, 5), std('#22262b', 0.6)); plug.position.set(0, 4.6, DEEP / 2 + 2.6); body.add(plug);
  const cable = new THREE.CubicBezierCurve3(new THREE.Vector3(0, 4.6, DEEP / 2 + 5), new THREE.Vector3(0, 2, DEEP / 2 + 22), new THREE.Vector3(6, 1.6, DEEP / 2 + 40), new THREE.Vector3(8, 1.6, DEEP / 2 + 400)); body.add(mesh(new THREE.TubeGeometry(cable, 80, 1.5, 10), std('#22262b', 0.7)));
  return g;
}
