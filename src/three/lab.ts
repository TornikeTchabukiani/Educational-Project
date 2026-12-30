import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { beamPath, BULB, fallen, materials, PIPE_H } from '../lab/devices';
import { bAt, bLines, isMagnetic, magnetics, type Magnetics } from '../lab/magnet';
import { isElectron, newBits, TRAY, type Motion } from '../lab/motion';
import { contour, fieldAt, fieldLines, isRod, leafAngle, levelSet, POLE, potentialGrid, restAngle, type Solved, type Source } from '../lab/physics';
import { labItems, param } from '../lab/items';
import { isRig, rigs } from '../lab/rigs';
import { MAG, SIZE as S, TABLE as T, type LabDef, type LabItem, type LabProject } from '../lab/types';
import { ball, box, brass, cyl, dark, foot, mesh, metal, part, plastic, std, touch } from './kit';
import { dispose, outline } from './parts';
import { makeRig } from './rigs';
import { labParts } from '../lab/parts';
import { kits, setupOf } from '../lab/kit';
import { supply } from './media';
import type { Snap } from '../feedback/shot';
import { Stage } from './stage';
import { Spark } from './spark';
import type { Bot } from './bot';
import { lights } from './scene';
import { Room, type Theme } from './room';

const Y0 = T.y, PLUS = '#d8261c', MINUS = '#2463b5';
/** იზოლატორის სადგამი: მძიმე ფუძე და გამჭვირვალე ღერო. */
const stand = (top: number, r = 2) => [...foot(r, 1.15), mesh(cyl(0.45, top - 1), plastic(), 0, 1 + (top - 1) / 2)];

function weave(a: string, b: string, n: number) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!, k = 128 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * k, j * k, k, k); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** თითი, რომელიც გამტარს ამიწებს. */
function addFinger(g: THREE.Group, x: number, y: number) { const finger = new THREE.Group(), skin = std('#e2ab86', 0.75); finger.add(mesh(ball(0.75), skin), mesh(cyl(0.75, 5.5), skin, 0, 2.75)); finger.position.set(x, y, -0.6); finger.rotation.set(-0.35, 0, -0.55); finger.visible = false; g.add(finger); g.userData.finger = finger; }
const UP = new THREE.Vector3(0, 1, 0);
/** მინა ან სითხე, რომლის მიღმაც სხვა საგანი ჩანს. */
const thin = (o: THREE.Mesh) => { const m = o.material as THREE.Material; return m.transparent && m.opacity < 0.6; };
/** ერთ ჭურჭელში დგანან თუ არა. */
const inside = (a: THREE.Object3D, b: THREE.Object3D) => { const top = (o: THREE.Object3D | null): THREE.Object3D | null => { while (o && !o.userData.part) o = o.parent; return o; }, p = top(a)?.userData.part, q = top(b)?.userData.part; return p === q || Object.values(labParts).some((l) => l[q] && (l[q].seat === p || (l[q].seat && l[q].seat === l[p]?.seat))); };
export function makeItem(q: Pick<LabItem, 'def' | 'uuid'>): THREE.Group {
  const g = new THREE.Group(); g.userData.uuid = q.uuid; if (isRig(q.def)) { g.userData.def = q.def; makeRig(q.def, g); return g; }
  switch (q.def) {
    case 'ball': g.add(...stand(Y0 - S.ball), mesh(ball(S.ball), metal(), 0, Y0)); addFinger(g, 1.2, Y0 + 2.4); break;
    case 'metal': { const h = S.plateH, w = S.plate * 2; g.add(mesh(box(w, h, 2 * S.metal), std('#b9c0c5', 0.32, 0.9), 0, Y0), mesh(box(3, 1.2, 1.2), plastic(), -5, Y0 - h / 2 - 0.4), mesh(box(3, 1.2, 1.2), plastic(), 5, Y0 - h / 2 - 0.4)); for (const s of [-1, 1]) g.add(mesh(cyl(0.45, Y0 - h / 2 - 1), plastic(), s * 5, (Y0 - h / 2) / 2 + 0.3), ...foot(1.7, 1.1, s * 5)); addFinger(g, 6, Y0 + h / 2 + 0.7); break; }
    case 'pendulum': {
      const top = Y0 + S.thread, pole = mesh(cyl(0.4, top + 1), std('#8f979c', 0.35, 0.8), 0, (top + 1) / 2, -POLE), arm = mesh(cyl(0.3, POLE + 1), std('#8f979c', 0.35, 0.8), 0, top + 0.4, -POLE / 2); arm.rotation.x = Math.PI / 2; g.add(...foot(3.4, 1.2, 0, -POLE), pole, arm);
      const thread = mesh(cyl(0.05, 1, 8), std('#3a4146'), 0, 0, 0), bob = mesh(ball(S.hung), std('#e9edf0', 0.3, 0.55)), pivot = new THREE.Vector3(0, top, 0); g.add(thread, bob); addFinger(g, 0.7, Y0 + 1.3);
      g.userData.bob = (x: number, z: number) => { const y = top - Math.sqrt(Math.max(1, S.thread ** 2 - x * x - z * z)); bob.position.set(x, y, z); const v = bob.position.clone().sub(pivot), l = v.length(); thread.scale.y = l; thread.position.copy(pivot).addScaledVector(v, 0.5); thread.quaternion.setFromUnitVectors(UP, v.normalize()); g.userData.finger.position.set(x + 0.7, y + 1.3, z - 0.6); }; g.userData.bob(0, 0); break;
    }
    case 'bits': g.add(...stand(TRAY - 0.6, 2.4), mesh(new THREE.CylinderGeometry(5.6, 4.6, 0.7, 48), std('#2f6b57', 0.8), 0, TRAY - 0.35)); break;
    case 'particle': { const nozzle = mesh(new THREE.CylinderGeometry(0.45, 0.95, 2.6, 28), std('#5d6970', 0.35, 0.7), -1.5, Y0); nozzle.rotation.z = -Math.PI / 2; const body = mesh(cyl(1.15, 2.4), dark(), -3.8, Y0); body.rotation.z = Math.PI / 2; const ringed = mesh(cyl(1.22, 0.4), brass(), -2.8, Y0); ringed.rotation.z = Math.PI / 2; g.add(...stand(Y0 - 1.6, 2).map((o) => { o.position.x -= 2.6; return o; }), mesh(box(5.4, 0.5, 1.6), dark(), -2.4, Y0 - 1.3), mesh(box(1.2, 0.6, 1.2), brass(), -3.6, Y0 - 1.1), nozzle, body, ringed); break; }
    case 'plate': { const h = S.plateH, w = S.plate * 2; g.add(mesh(box(w, h, 0.5), new THREE.MeshStandardMaterial({ color: '#d9a441', roughness: 0.45 }), 0, Y0), mesh(box(w + 0.8, 0.7, 0.9), dark(), 0, Y0 - h / 2 - 0.2)); for (const s of [-1, 1]) g.add(mesh(cyl(0.45, Y0 - h / 2 - 1), plastic(), s * 5, (Y0 - h / 2) / 2 + 0.3), ...foot(1.7, 1.1, s * 5)); break; }
    case 'ebonite': case 'glass': {
      const m = q.def === 'ebonite' ? std('#1d1b1c', 0.35) : new THREE.MeshPhysicalMaterial({ color: '#bfe3e0', roughness: 0.08, transparent: true, opacity: 0.62, clearcoat: 1 }), l = S.reach - S.handle + 2;
      const rod = mesh(cyl(S.rod, l), m, -(S.handle - 2) - l / 2, Y0); rod.rotation.z = Math.PI / 2; const tip = mesh(ball(S.rod), m, -S.reach, Y0), grip = mesh(cyl(1.05, 6), std('#a3552b', 0.6), -0.5, Y0); grip.rotation.z = Math.PI / 2; g.add(rod, tip, grip, ...foot(2.2, 1.15), mesh(cyl(0.45, Y0 - 1.6), plastic(), 0, Y0 / 2)); break;
    }
    case 'wool': case 'silk': {
      const wool = q.def === 'wool', m = new THREE.MeshStandardMaterial({ map: wool ? weave('#8c5a3c', '#a3704e', 16) : weave('#7fb0d8', '#93c0e4', 48), roughness: wool ? 1 : 0.35 });
      // ქსოვილი თაღივით არის გადაფენილი, ჯოხი მის შიგნით გადის
      const pts = Array.from({ length: 25 }, (_, i) => { const a = Math.PI * (i / 24); return new THREE.Vector2(1.35 * Math.cos(a), 1.35 * Math.sin(a)); }), shape = new THREE.Shape([new THREE.Vector2(1.6, -4), ...[...pts].map((p) => p.clone().multiplyScalar(1.6 / 1.35)), new THREE.Vector2(-1.6, -4), new THREE.Vector2(-1.3, -4), ...[...pts].reverse().map((p) => p.clone().multiplyScalar(1.3 / 1.35)), new THREE.Vector2(1.3, -4)]);
      const cloth = mesh(new THREE.ExtrudeGeometry(shape, { depth: 7, bevelEnabled: false }).translate(0, 0, -3.5).rotateY(Math.PI / 2), m, 0, Y0 - 0.2); g.add(cloth, mesh(box(6, 0.8, 2.6), dark(), 0, Y0 - 4), ...stand(Y0 - 4, 2.2)); break;
    }
    case 'electroscope': {
      const shell = mesh(new THREE.TorusGeometry(4.6, 0.45, 16, 64), std('#8f979c', 0.35, 0.8), 0, 6.6); shell.scale.z = 2.6;
      const pane = (z: number) => { const p = mesh(new THREE.CircleGeometry(4.5, 48), new THREE.MeshStandardMaterial({ color: '#eaf3f4', transparent: true, opacity: 0.28, roughness: 0.1, side: THREE.DoubleSide, depthWrite: false }), 0, 6.6, z); p.castShadow = false; p.userData.mark = true; return p; };
      const back = mesh(new THREE.CircleGeometry(4.5, 48), std('#f5f5ee', 0.9), 0, 6.6, -1), leafMat = new THREE.MeshStandardMaterial({ color: '#d9a520', roughness: 0.3, metalness: 0.8, side: THREE.DoubleSide });
      // სკალა ფურცლების უკან
      for (let d = -60; d <= 60; d += 10) { const a = (d * Math.PI) / 180, t = mesh(box(0.08, d % 30 ? 0.35 : 0.65, 0.05), dark(), 4 * Math.sin(a), 8.6 - 4 * Math.cos(a), -0.95); t.rotation.z = a; t.castShadow = false; if (Math.hypot(t.position.x, t.position.y - 6.6) < 4.3) g.add(t); }
      const leaves = [-1, 1].map((s) => { const h = new THREE.Group(); h.position.set(0, 8.6, 0); h.add(mesh(box(0.06, 3.5, 1), leafMat, 0, -1.75)); g.add(h); return { h, s }; });
      g.add(shell, back, pane(1.05), mesh(ball(S.knob), brass(), 0, Y0), mesh(cyl(0.28, Y0 - 9.8), brass(), 0, (Y0 + 8.4) / 2 - 0.5), mesh(cyl(0.8, 1.5), std('#a3552b'), 0, 11.4), mesh(box(8.4, 1, 3), dark(), 0, 0.5), mesh(box(1.4, 1.6, 1.6), dark(), 0, 1.7));
      addFinger(g, 0.9, Y0 + 2);
      let now = 0; g.userData.leaf = (deg: number, k: number) => { now += (deg - now) * k; for (const { h, s } of leaves) h.rotation.z = s * Math.max(0.4, now) * (Math.PI / 180); }; break;
    }
    case 'balance': {
      const glass = new THREE.MeshStandardMaterial({ color: '#e4f0f1', transparent: true, opacity: 0.13, roughness: 0.05, side: THREE.DoubleSide, depthWrite: false }), wall = new THREE.Mesh(new THREE.CylinderGeometry(15, 15, 13, 64, 1, true), glass); wall.position.y = 14; wall.userData.mark = true; wall.raycast = () => {};
      const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d')!; x.translate(512, 512); x.fillStyle = '#fbfaf4'; x.beginPath(); x.arc(0, 0, 510, 0, 7); x.fill(); x.fillStyle = x.strokeStyle = '#2b3236'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '600 30px sans-serif';
      for (let d = 0; d < 360; d += 2) { const a = (-d * Math.PI) / 180, long = d % 30 === 0 ? 42 : d % 10 === 0 ? 28 : 14; x.lineWidth = d % 10 ? 2 : 4; x.beginPath(); x.moveTo(500 * Math.cos(a), 500 * Math.sin(a)); x.lineTo((500 - long) * Math.cos(a), (500 - long) * Math.sin(a)); x.stroke(); if (d % 30 === 0) x.fillText(`${d}°`, 428 * Math.cos(a), 428 * Math.sin(a)); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const dial = mesh(new THREE.CircleGeometry(14.8, 64).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 }), 0, 7.65); dial.castShadow = false;
      const ring = (y: number) => { const r = mesh(new THREE.TorusGeometry(15, 0.35, 12, 72).rotateX(Math.PI / 2), brass(), 0, y); return r; }; g.add(mesh(cyl(15.5, 1.4, 64), std('#7a4a2a', 0.55), 0, 6.8), dial, wall, ring(7.6), ring(20.5)); for (let i = 0; i < 3; i++) g.add(mesh(cyl(1, 6.2), std('#7a4a2a', 0.55), 12 * Math.cos(i * 2.1 + 0.4), 3.1, 12 * Math.sin(i * 2.1 + 0.4)));
      // ხიდი, რომელზეც ძაფი ჰკიდია
      for (const o of g.children) part('case', o); const bridge = mesh(box(30, 0.7, 1.8), brass(), 0, 20.8), tube = part('head', mesh(cyl(0.9, 9), plastic(), 0, 25.4)), head = part('head', new THREE.Group()); head.position.y = 30.4; head.add(mesh(cyl(2.4, 1.1, 48), brass()), mesh(box(2.3, 0.25, 0.4), std(PLUS), 1.1, 0.68)); touch('head', head); g.userData.head = head;
      const arm = part('arm', new THREE.Group()), beam = mesh(cyl(0.16, 2 * S.arm - 1.2), std('#e6d9b8', 0.7), 0, 0); beam.rotation.z = Math.PI / 2; const vane = mesh(cyl(1.5, 0.12, 32), std('#e6d9b8', 0.8), -S.arm + 0.4, 0); vane.rotation.z = Math.PI / 2; arm.position.y = Y0; arm.add(beam, vane, mesh(ball(S.small), metal(), S.arm, 0), mesh(ball(0.35), brass())); g.userData.arm = arm;
      g.add(bridge, tube, head, part('arm', mesh(cyl(0.05, 16.4, 8), std('#20262a'), 0, 22.2)), arm, part('fixed', mesh(ball(S.small), metal(), S.arm, Y0)), part('fixed', mesh(cyl(0.22, 6), plastic(), S.arm, Y0 - 3.7))); break;
    }
    case 'sensor': {
      const arrow = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#e07b1a', roughness: 0.4, emissive: '#7a3a00', emissiveIntensity: 0.35 }), shaft = mesh(cyl(0.28, 1), m, 0.5), tip = mesh(new THREE.ConeGeometry(0.75, 1.7, 24), m); shaft.rotation.z = tip.rotation.z = -Math.PI / 2; arrow.position.y = Y0; arrow.add(shaft, tip); shaft.castShadow = tip.castShadow = false;
      g.userData.arrow = (len: number, angle: number) => { arrow.visible = len > 0.3; shaft.scale.y = Math.max(0.01, len - 1); shaft.position.x = (len - 1) / 2; tip.position.x = len - 0.8; arrow.rotation.y = -angle; };
      g.add(...stand(Y0 - 0.5, 1.4), mesh(ball(0.6), std('#1f6f56', 0.35), 0, Y0), arrow); break;
    }
  }
  if (!g.children.length) makeMore(g, q.def); if (kits[q.def]) { for (const o of g.children) if (!o.userData.part) part(Object.keys(labParts[q.def]!)[0], o); const turns: THREE.Object3D[] = []; g.traverse((o) => { if (o.userData.turn) turns.push(o); }); const stage = (g.userData.stage = new Stage(q.def, g)); g.userData.live = (o: LabItem, dt: number) => { for (const k of turns) { const x = labItems[o.def].params!.find((v) => v.key === k.userData.turn)!; k.rotation.z = 2.4 - (4.8 * (param(o, x.key) - x.min)) / (x.max - x.min); } return stage.update(o, dt); }; g.userData.live({ uuid: '', def: q.def, x: 0, z: 0, rot: 0, q: 0 }, 0); }
  return g;
}

const text = (g: CanvasRenderingContext2D, t: string, x: number, y: number, size: number, color: string) => { g.fillStyle = color; g.font = `700 ${size}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); };
function picture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }
/** მაგნიტური საგნებისა და რთული ხელსაწყოების მოდელები. */
function makeMore(g: THREE.Group, def: LabDef): void {
  const Y = MAG.y, wood = () => std('#8a5a33', 0.5), sled = (w: number, d: number) => mesh(box(w, Y - 0.95, d), wood(), 0, (Y - 0.95) / 2);
  switch (def) {
    case 'cage': {
      const wire = std('#c9a24d', 0.35, 0.85), h = S.cageH, lift = new THREE.Group(); for (let i = 0; i < 36; i++) { const a = (i * Math.PI) / 18; lift.add(mesh(cyl(0.09, h, 6), wire, S.cage * Math.cos(a), h / 2 + 0.6, S.cage * Math.sin(a))); } for (const y of [0.3, h * 0.35, h * 0.68, h + 0.6]) lift.add(mesh(new THREE.TorusGeometry(S.cage, y < 1 || y > h ? 0.28 : 0.11, 8, 72).rotateX(Math.PI / 2), wire, 0, y));
      for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 6, bar = mesh(cyl(0.09, 2 * S.cage, 6), wire, 0, h + 0.6); bar.rotation.set(0, a, Math.PI / 2, 'YXZ'); lift.add(bar); } lift.add(mesh(cyl(0.4, 2.6), wire, 0, h + 1.8), mesh(ball(1.1), std('#a3552b'), 0, h + 3.6)); const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), solid = new THREE.Mesh(cyl(S.cage + 0.3, h, 24), ghost), rims = [0.6, h + 0.6].map((y) => new THREE.Mesh(new THREE.TorusGeometry(S.cage, 0.9, 6, 36).rotateX(Math.PI / 2), ghost).translateY(y)); solid.position.y = h / 2 + 0.6; for (const m of [solid, ...rims]) { m.userData.mark = true; lift.add(m); } solid.layers.disableAll(); g.userData.solid = solid;
      addFinger(lift, S.cage, h + 1.6); g.userData.finger = lift.userData.finger; g.userData.lift = lift; g.add(lift); break;
    }
    case 'magnet': {
      const side = (color: string, t: string) => { const m = new THREE.MeshStandardMaterial({ map: picture(256, 128, (c) => { c.fillStyle = color; c.fillRect(0, 0, 256, 128); text(c, t, 128, 68, 92, '#fff'); }), roughness: 0.45 }), p = new THREE.MeshStandardMaterial({ color, roughness: 0.45 }); return [p, p, m, p, m, m]; };
      g.add(sled(9, 2.6)); for (const [k, color, t] of [[1, '#cf2a20', 'N'], [-1, '#2463b5', 'S']] as const) { const b = new THREE.Mesh(box(MAG.half, 2, 2), side(color, t)); b.position.set((k * MAG.half) / 2, Y, 0); b.castShadow = b.receiveShadow = true; g.add(b); } break;
    }
    case 'iron': g.add(mesh(cyl(1.5, Y - 1.1), wood(), 0, (Y - 1.1) / 2), mesh(ball(MAG.iron), std('#7d858a', 0.35, 0.9), 0, Y)); break;
    case 'compass': {
      const dial = picture(512, 512, (c) => { c.translate(256, 256); c.fillStyle = '#fbfaf4'; c.beginPath(); c.arc(0, 0, 254, 0, 7); c.fill(); c.strokeStyle = '#2b3236'; for (let d = 0; d < 360; d += 10) { const a = (d * Math.PI) / 180, l = d % 90 ? (d % 30 ? 16 : 28) : 40; c.lineWidth = d % 30 ? 3 : 6; c.beginPath(); c.moveTo(248 * Math.cos(a), 248 * Math.sin(a)); c.lineTo((248 - l) * Math.cos(a), (248 - l) * Math.sin(a)); c.stroke(); } text(c, 'N', 0, -168, 62, '#b3231f'); text(c, 'S', 0, 170, 54, '#2b3236'); text(c, 'E', 168, 2, 54, '#2b3236'); text(c, 'W', -166, 2, 54, '#2b3236'); });
      const face = mesh(new THREE.CircleGeometry(2.45, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: dial, roughness: 0.8 }), 0, Y + 0.02), needle = new THREE.Group(), half = (color: string, k: number) => { const sh = new THREE.Shape([new THREE.Vector2(0, -0.38), new THREE.Vector2(2.1 * k, 0), new THREE.Vector2(0, 0.38)]), m = mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.1, bevelEnabled: false }).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color, roughness: 0.4, side: THREE.DoubleSide })); return m; };
      needle.position.y = Y + 0.3; needle.add(half('#d8261c', 1), half('#4b5a63', -1), mesh(ball(0.2), brass())); g.userData.needle = needle; const rim = mesh(new THREE.TorusGeometry(2.55, 0.22, 12, 56).rotateX(Math.PI / 2), brass(), 0, Y + 0.25); g.add(mesh(cyl(2.7, Y, 48), std('#7a4a2a', 0.55), 0, Y / 2), face, rim, needle); break;
    }
    case 'hall': {
      const arrow = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#148a63', roughness: 0.4, emissive: '#04402c', emissiveIntensity: 0.4 }), shaft = mesh(cyl(0.24, 1), m), tip = mesh(new THREE.ConeGeometry(0.62, 1.5, 24), m); shaft.rotation.z = tip.rotation.z = -Math.PI / 2; arrow.position.y = Y; arrow.add(shaft, tip); shaft.castShadow = tip.castShadow = false;
      g.userData.barrow = (len: number, angle: number) => { arrow.visible = len > 0.3; shaft.scale.y = Math.max(0.01, len - 1); shaft.position.x = (len - 1) / 2; tip.position.x = len - 0.7; arrow.rotation.y = -angle; }; g.add(...foot(1.3, 0.8, 0, 0, 0.3), mesh(cyl(0.3, Y - 0.8), plastic(), 0, Y / 2), mesh(box(1, 0.7, 1), std('#1f6f56', 0.35), 0, Y), arrow); break;
    }
    case 'wire': {
      const top = MAG.wire, frame = std('#8f979c', 0.35, 0.8), copper = std('#c77b43', 0.3, 0.8), band = new THREE.Group(), cones = [0.22, 0.5, 0.78].map((k) => { const c = mesh(new THREE.ConeGeometry(0.85, 2.2, 20), new THREE.MeshStandardMaterial({ color: '#e07b1a', emissive: '#7a3a00', emissiveIntensity: 0.4 })); c.userData.k = k; c.castShadow = false; band.add(c); return c; }); let wireMesh: THREE.Mesh | undefined, sig = '';
      g.add(mesh(box(2.6, 1, 8.6), dark(), 0, 0.5, -3), mesh(cyl(0.8, 0.5), brass(), 0, 1.1), mesh(cyl(0.42, top + 1), frame, 0, (top + 1) / 2, -5.6), mesh(cyl(0.8, 0.5), brass(), 0, 1.1, -5.6), mesh(box(0.8, 0.8, 6.8), frame, 0, top + 0.6, -2.8), mesh(cyl(0.6, 0.9), brass(), 0, top + 0.5), band);
      g.userData.wire = (i: number, bx: number, bz: number) => { const key = `${i.toFixed(1)},${bx.toFixed(2)},${bz.toFixed(2)}`; if (key === sig) return; sig = key; if (wireMesh) { wireMesh.geometry.dispose(); wireMesh.removeFromParent(); } const at = (k: number) => new THREE.Vector3(bx * Math.sin(Math.PI * k), 0.6 + k * top, bz * Math.sin(Math.PI * k)), curve = new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, n) => at(n / 12))); wireMesh = mesh(new THREE.TubeGeometry(curve, 48, 0.34, 10), copper); band.add(wireMesh); for (const c of cones) { c.visible = Math.abs(i) > 0.05; c.position.copy(at(c.userData.k)); c.rotation.x = i < 0 ? Math.PI : 0; c.scale.setScalar(0.6 + 0.45 * Math.sqrt(Math.abs(i) / 20)); } }; g.userData.wire(10, 0, 0); break;
    }
    case 'coil': {
      const copper = std('#c77b43', 0.3, 0.75), turns = 18; for (let i = 0; i < turns; i++) g.add(mesh(new THREE.TorusGeometry(MAG.coilR + 0.35, 0.2, 10, 48).rotateY(Math.PI / 2), copper, -MAG.coilL + ((i + 0.5) / turns) * 2 * MAG.coilL, Y)); for (const k of [-1, 1]) { const ring = mesh(new THREE.TorusGeometry(MAG.coilR + 0.4, 0.42, 12, 48).rotateY(Math.PI / 2), std('#2b3236', 0.5), k * (MAG.coilL + 0.2), Y); g.add(ring); }
      const face = mesh(new THREE.CircleGeometry(3, 48, 0, Math.PI), new THREE.MeshStandardMaterial({ map: picture(512, 512, (c) => { c.fillStyle = '#fbfaf4'; c.fillRect(0, 0, 512, 512); c.translate(256, 256); c.strokeStyle = '#2b3236'; for (let d = -60; d <= 60; d += 10) { const a = ((d - 90) * Math.PI) / 180, l = d % 30 ? 18 : 34; c.lineWidth = 5; c.beginPath(); c.moveTo(232 * Math.cos(a), 232 * Math.sin(a)); c.lineTo((232 - l) * Math.cos(a), (232 - l) * Math.sin(a)); c.stroke(); } text(c, '0', 0, -172, 44, '#2b3236'); text(c, '−', -150, -88, 60, '#2b3236'); text(c, '+', 150, -88, 60, '#2b3236'); }), roughness: 0.8 }), 0, 1.6, 1.02), hand = new THREE.Group(), meter = new THREE.Group(); hand.add(mesh(box(0.13, 2.5, 0.06), std('#b3231f'), 0, 1.25)); hand.position.set(0, 1.7, 1.12); g.userData.hand = hand; meter.add(mesh(box(7, 5.6, 2), std('#1f6f56', 0.5), 0, 2.8), face, hand); meter.scale.setScalar(2); meter.rotation.x = -0.45; meter.position.set(0, 0.6, -13.5); g.add(meter, mesh(box(15, 1.2, 7), std('#17513f', 0.5), 0, 0.6, -14.5));
      for (const [k, color] of [[-1, '#1a1c1f'], [1, '#d8261c']] as const) g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(k * 3.6, 1.2, -3), new THREE.Vector3(k * 4.4, 0.4, -6), new THREE.Vector3(k * 4.6, 1.6, -11.4)]), 24, 0.2, 8), std(color))); break;
    }
    case 'beam': {
      const cy = 13, glass = new THREE.MeshStandardMaterial({ color: '#dcebf2', transparent: true, opacity: 0.16, roughness: 0.05, depthWrite: false }), bulb = new THREE.Mesh(ball(BULB), glass); bulb.position.y = cy; bulb.userData.mark = true; bulb.renderOrder = 3; const back = new THREE.Mesh(new THREE.CircleGeometry(BULB - 0.4, 64), new THREE.MeshBasicMaterial({ color: '#0d1822', transparent: true, opacity: 0.82, side: THREE.DoubleSide })); back.position.set(0, cy, -0.9); back.userData.mark = true;
      const coilMat = std('#c77b43', 0.35, 0.7); for (const z of [-5.6, 5.6]) g.add(mesh(new THREE.TorusGeometry(10.4, 0.55, 14, 80), coilMat, 0, cy, z)); for (const x of [-9.6, 9.6]) g.add(mesh(box(0.8, cy * 0.72, 12), std('#2b3236'), x, (cy * 0.72) / 2)); const knob = (id: string, x: number, y: number, z: number, c: string) => { const o = part(id, mesh(cyl(0.42, 0.3, 28), std(c, 0.35), x, y, z)); o.rotation.x = Math.PI / 2; g.add(o); }; g.add(mesh(box(23, 1, 15), dark(), 0, 0.5), mesh(box(22, 0.14, 14), brass(), 0, 1.02), mesh(box(1.2, 4.2, 0.5), dark(), 9.6, 3.4, 5.8)); knob('coils', 9.6, 4.6, 6.1, PLUS); knob('coils', 9.6, 2.4, 6.1, '#1b1e21'); const n0 = g.children.length; g.add(mesh(cyl(1.3, 3.5), dark(), 0, 2.6), mesh(box(4, 0.7, 6), dark(), 0, 1.45, 4), back, bulb); knob('bulb', 1.2, 1.6, 7.05, PLUS); knob('bulb', -1.2, 1.6, 7.05, '#1b1e21'); g.add(mesh(box(4, 1.1, 0.7), dark(), 0, 1.6, 6.65));
      const gun = mesh(new THREE.CylinderGeometry(0.35, 0.6, 2, 20), std('#8f979c', 0.3, 0.9), -1, cy - 4.2); gun.rotation.z = -Math.PI / 2; g.add(gun, mesh(cyl(0.22, 4.4), std('#8f979c', 0.3, 0.9), -1, 6.4));
      const scale = mesh(new THREE.PlaneGeometry(1.5, 14), new THREE.MeshBasicMaterial({ map: picture(96, 896, (c) => { c.clearRect(0, 0, 96, 896); for (let i = 0; i <= 14; i++) { const y = 896 - i * 64 + (i ? 0 : -2); c.fillStyle = '#cfe6f2'; c.fillRect(0, y - 2, i % 2 ? 22 : 38, 4); if (i % 2 === 0 && i < 14) text(c, String(i), 66, y - (i ? 0 : 18), 32, '#cfe6f2'); } }), transparent: true, toneMapped: false }), 0.75, cy - 4.2 + 7 - 0, -0.7); scale.castShadow = scale.receiveShadow = false; scale.userData.mark = true; scale.scale.y = 1; g.add(scale);
      const ray = new THREE.Group(); g.add(ray); part('bulb', ...g.children.slice(n0)); const hv = supply(g, -20, -2, [['250', 'V']], 8.4, 0, { turn: 'volt' }), low = supply(g, 20, -2, [['0.0', 'A']], 8.4, 0, { turn: 'current' }); part('hv', hv.o); part('psu', low.o); let glow: THREE.Group | undefined, sig = ''; g.userData.beam = (q: LabItem) => { hv.text([[param(q, 'volt').toFixed(0), 'V']]); low.text([[setupOf(q).sign ? param(q, 'current').toFixed(2) : '0.00', 'A']]); const { points } = beamPath(q), key = `${points.length},${points[points.length - 1]}`; if (key === sig) return; sig = key; if (glow) { glow.removeFromParent(); dispose(glow); glow = undefined; } if (points.length < 2) return; glow = new THREE.Group(); const c = new THREE.CatmullRomCurve3(points.filter((_, i) => i % 4 === 0 || i === points.length - 1).map(([x, y]) => new THREE.Vector3(x, cy + y, 0))); for (const [w, color, o] of [[0.42, '#3aa0ff', 0.28], [0.16, '#d5f0ff', 1]] as const) { const t = new THREE.Mesh(new THREE.TubeGeometry(c, 120, w, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: o, toneMapped: false, depthWrite: false, side: THREE.DoubleSide })); t.renderOrder = o === 1 ? 9 : 8; t.userData.mark = true; glow.add(t); } ray.add(glow); }; break;
    }
    case 'millikan': {
      const m = std('#b9c0c5', 0.3, 0.9); g.add(...foot(6.3, 1.2, 0, 0, 1.4), mesh(cyl(1.4, 8.4), dark(), 0, 5.2), mesh(cyl(4.6, 0.7, 48), m, 0, 9.6), mesh(cyl(4.6, 0.7, 48), m, 0, 12.6), mesh(cyl(0.35, 2), std('#c9a24d'), 2.4, 13.6), mesh(new THREE.CylinderGeometry(4.35, 4.35, 2.4, 48, 1, true), new THREE.MeshStandardMaterial({ color: '#e4f0f1', transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false }), 0, 11.1)); for (const [y, c] of [[12.6, PLUS], [9.6, '#1b1e21']] as const) { const o = mesh(cyl(0.42, 0.4, 28), std(c, 0.35), 3.3, y, 3.25); o.quaternion.setFromUnitVectors(UP, new THREE.Vector3(0.6, 0, 0.8)); g.add(o); } for (const o of g.children) part('chamber', o); const psu = supply(g, 18, -1.5, [['0', 'V']], 8.4, 0, { turn: 'volt' }); part('psu', psu.o); g.userData.volts = (q: LabItem) => psu.text([[param(q, 'volt').toFixed(0), 'V']]); const scope = mesh(cyl(1.05, 8.5), std('#24303a', 0.4), -1.5, 11.1, 7.6); scope.rotation.x = Math.PI / 2; scope.rotation.z = 0.2; const eye = mesh(cyl(1.35, 1.6), brass(), -2.3, 11.1, 11.8); eye.rotation.copy(scope.rotation); const bottle = mesh(ball(1.1), std('#d9a441', 0.3), -3.4, 15), neck = mesh(cyl(0.3, 3), brass(), -1.6, 14.2); neck.rotation.z = 1.1; const lamp = mesh(cyl(0.8, 4.5), std('#5d6970', 0.4, 0.7), 6.55, 11.1); lamp.rotation.z = Math.PI / 2; part('scope', scope, eye); part('lamp', lamp); part('spray', bottle, neck); g.add(scope, eye, bottle, neck, lamp, part('spray', mesh(cyl(0.3, 1.4), brass(), -3.4, 13.5))); break;
    }
    case 'pipe': {
      const base = 3, h = PIPE_H * 100, base0 = foot(5.4, 1.1, 0, 0, 1.6), magnet = new THREE.Group(); magnet.add(mesh(cyl(0.95, 0.9), std('#cf2a20', 0.4), 0, 0.45), mesh(cyl(0.95, 0.9), std('#2463b5', 0.4), 0, -0.45)); part('magnet', magnet); const lever = touch('drop', new THREE.Group()); lever.position.set(-2.5, base + h + 1.5, -1.7); lever.rotation.y = -0.5; lever.add(mesh(cyl(0.42, 0.9), dark()), mesh(box(0.3, 0.3, 2), metal(), 0, 0, 1), mesh(ball(0.5), std('#cf2a20', 0.35), 0, 0, 2.1)); part('stand', lever); const kinds = ['copper', 'aluminium', 'brass', 'plastic'], racks = kinds.map((k) => { const o = part(k, new THREE.Group()); g.add(o); return o; }), sigs = kinds.map(() => '');
      g.userData.pipe = (q: LabItem, t?: number) => { racks.forEach((rack, n) => { const m = materials[n], wall = 0.25 + param(q, 'wall') * 0.22, key = `${m.name}${wall}${param(q, 'slit')}`; if (key !== sigs[n]) { sigs[n] = key; for (const c of [...rack.children]) { c.removeFromParent(); dispose(c); } const tube = rack; const mat = () => (m.sigma ? new THREE.MeshStandardMaterial({ color: m.color, roughness: 0.3, metalness: 0.8, side: THREE.DoubleSide }) : new THREE.MeshStandardMaterial({ color: m.color, roughness: 0.2, transparent: true, opacity: 0.5, side: THREE.DoubleSide })), open = 0.75, from = open / 2, len = 2 * Math.PI - open - (param(q, 'slit') ? 0.5 : 0); for (const rad of [1.25, 1.25 + wall]) tube.add(mesh(new THREE.CylinderGeometry(rad, rad, h, 48, 1, true, from, len), mat(), 0, base + h / 2)); const ring = new THREE.RingGeometry(1.25, 1.25 + wall, 48, 1, from - Math.PI / 2, len).rotateX(-Math.PI / 2); for (const y of [base, base + h]) tube.add(mesh(ring.clone(), mat(), 0, y)); for (const a of [from, from + len]) { const lip = mesh(new THREE.PlaneGeometry(wall, h), mat(), (1.25 + wall / 2) * Math.sin(a), base + h / 2, (1.25 + wall / 2) * Math.cos(a)); lip.rotation.y = a - Math.PI / 2; tube.add(lip); } } }); magnet.position.y = base + h + 1.4 - (t === undefined ? 0 : Math.min(h + 1.2, fallen(q, t) * 100)); };
      for (const a of [2.2, 4.1]) g.add(mesh(cyl(0.2, base + 6), std('#8f979c', 0.35, 0.8), 2.1 * Math.sin(a), (base + 6) / 2, 2.1 * Math.cos(a))); const hold = mesh(box(3.4, 0.5, 0.7), std('#8f979c', 0.35, 0.8), -1.15, base + h + 2.55, -0.8); hold.rotation.y = -0.6; g.add(...base0, magnet, lever, mesh(cyl(0.2, base + h + 2.8), std('#8f979c', 0.35, 0.8), -2.5, (base + h + 2.8) / 2, -1.7), hold); g.userData.pipe({ uuid: '', def: 'pipe', x: 0, z: 0, rot: 0, q: 0, p: { stuff: 0 } } as LabItem); break;
    }
  }
}

/** ნიშნები + და − ერთი სურათიდან მზადდება. */
function signTexture(plus: boolean) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d')!; g.fillStyle = plus ? PLUS : MINUS; g.beginPath(); g.arc(32, 32, 29, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(17, 32); g.lineTo(47, 32); if (plus) { g.moveTo(32, 17); g.lineTo(32, 47); } g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function tableTop() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = Math.round((2048 * T.d) / T.w); const g = c.getContext('2d')!, k = 2048 / (2 * T.w); g.fillStyle = '#e9e4d8'; g.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i <= 2 * T.w; i += 2) { g.fillStyle = i % 10 ? '#dcd6c7' : '#bdb5a2'; g.fillRect(i * k - (i % 10 ? 0.5 : 1.2), 0, i % 10 ? 1 : 2.4, c.height); } for (let j = 5; j <= 2 * T.d; j += 2) { const big = (j - T.d) % 10 === 0; g.fillStyle = big ? '#bdb5a2' : '#dcd6c7'; if (big || (j - T.d) % 2 === 0) g.fillRect(0, j * k - (big ? 1.2 : 0.5), c.width, big ? 2.4 : 1); }
  g.fillStyle = '#7d7460'; g.font = '600 26px sans-serif'; g.textAlign = 'left'; for (let i = 10; i < 2 * T.w; i += 10) g.fillText(`${i}`, i * k + 5, c.height - 10); g.fillText('0 cm', 6, c.height - 10);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

/** წითელი დადებითი პოტენციალია, ლურჯი უარყოფითი. */
export function tint(v: number, top: number): [number, number, number, number] { const k = Math.min(1, Math.abs(v) / top) ** 0.55, a = Math.round(215 * k); return v > 0 ? [216, 38, 28, a] : [36, 99, 181, a]; }

/** ვიწრო ზოლი მოცემულ სიმაღლეზე: WebGL-ის ხაზი ყოველთვის ერთი პიქსელის სიგანისაა. */
function ribbon(seg: number[], color: string, w: number, y: number, order: number) {
  const pos: number[] = []; for (let i = 0; i + 3 < seg.length; i += 4) { const [a, b, c, d] = [seg[i], seg[i + 1], seg[i + 2], seg[i + 3]], l = Math.hypot(c - a, d - b) || 1, nx = (-(d - b) / l) * w, nz = ((c - a) / l) * w, ex = ((c - a) / l) * w * 0.5, ez = ((d - b) / l) * w * 0.5; const p = [[a - ex + nx, b - ez + nz], [a - ex - nx, b - ez - nz], [c + ex + nx, d + ez + nz], [c + ex - nx, d + ez - nz]]; for (const k of [0, 2, 1, 1, 2, 3]) pos.push(p[k][0], y, p[k][1]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, toneMapped: false, transparent: true, opacity: 0.95, depthWrite: false })); m.renderOrder = order; return m;
}
export const FORCE = '#7a3f98';

export interface Hit { id: string; height: number; part?: string; /** სადენის კლემა. */ term?: string; /** ღილაკი ან სახელური. */ touch?: string }
export class LabScene {
  readonly canvas: HTMLCanvasElement; readonly controls: OrbitControls;
  private renderer: THREE.WebGLRenderer; private scene = new THREE.Scene(); private camera = new THREE.PerspectiveCamera(30, 1, 5, 3000);
  private items = new THREE.Group(); private field = new THREE.Group(); private marks = new THREE.Group(); private ghostBox = new THREE.Group(); private built = new Map<string, THREE.Group>();
  private plus = signTexture(true); private minus = signTexture(false); private signs: THREE.Sprite[] = []; private signBox = new THREE.Group();
  private hull: THREE.Mesh[] = []; private edges: THREE.LineSegments[] = []; private piece?: string; private chosen?: string; private ray = new THREE.Raycaster(); private ro: ResizeObserver; private mode: 'top' | 'angle' = 'angle';
  private project?: LabProject; private solved?: Solved; private motion?: Motion; private field2?: Magnetics; private liftNow = new Map<string, number>(); private arrows: { box: THREE.Group; shaft: THREE.Mesh; tip: THREE.Mesh }[] = []; private arrowBox = new THREE.Group(); private bitBox = new Map<string, THREE.InstancedMesh>(); private flightBox = new Map<string, { n: number; dot: THREE.Mesh; path?: THREE.Mesh }>(); private flashes: { o: THREE.Object3D; t: number; step: (left: number, dt: number) => void }[] = []; private fieldSig = ''; private fieldTimer = 0; private last = performance.now(); private leafNow = new Map<string, number>();
  /** ყოველი კადრის შემდეგ: წარწერების ადგილის გასაახლებლად. */ onFrame?: (dt: number) => void;

  constructor(private host: HTMLElement, theme?: Theme) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true }); this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); this.renderer.shadowMap.enabled = true; this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.canvas = this.renderer.domElement; (this.canvas as Snap).snap = () => this.redraw(); host.prepend(this.canvas); this.scene.background = new THREE.Color('#c4ccd0'); lights(this.scene, this.renderer);
    const top = mesh(new THREE.PlaneGeometry(2 * T.w, 2 * T.d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tableTop(), roughness: 0.75 }), 0, 0.02), slab = mesh(box(2 * T.w + 3, 3, 2 * T.d + 3), std('#8a5f3c', 0.6), 0, -1.52); top.castShadow = false;
    this.low = !!theme; this.room = new Room(this.scene, T.d, theme); this.clock();
    this.scene.add(slab, top, this.items, this.signBox, this.arrowBox, this.field, this.marks, this.ghostBox);
    this.controls = new OrbitControls(this.camera, this.canvas); Object.assign(this.controls, { enableDamping: true, dampingFactor: 0.12, maxPolarAngle: Math.PI / 2 - 0.05, minDistance: 30, maxDistance: 700 });
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(host); this.resize(); this.view('angle');
    this.renderer.setAnimationLoop(() => { const now = performance.now(), dt = Math.min(0.2, (now - this.last) / 1000); this.last = now; if (this.paused) return; if (now - this.minute > 60000) { this.minute = now; this.clock(); } this.room.step(); this.controls.update(); this.onFrame?.(dt); this.animate(dt); this.redraw(dt); });
  }
  private redraw(dt = 0) {
    this.renderer.render(this.scene, this.camera); if (this.bot) { this.bot.update(dt); this.bot.render(this.renderer, this.host.clientWidth, this.host.clientHeight); }
  }
  /** ხუთკუნჭულა მხოლოდ ლაბორატორიის გვერდზეა. */ bot?: Bot;
  /** სტატიაში ცდა ეკრანს მიღმა არ იხატება. */ paused = false;
  private low = false; private room: Room; private minute = 0;
  /** ოთახის ფერები მოსწავლის საათს მიჰყვება. */
  private clock() { const d = new Date(); this.room.set(d.getHours() + d.getMinutes() / 60); }
  private framed = 1; private side = 0;
  /** მარჯვნივ დაკავებული ზოლის სიგანე პიქსელებში: მაგიდა დარჩენილ ადგილას თავსდება. */
  inset(px: number) { if (px === this.side) return; this.side = px; this.shift(); this.view(this.mode); }
  private shift() { const { clientWidth: w, clientHeight: h } = this.host; if (w && h) this.camera.setViewOffset(w, h, this.side / 2, 0, w, h); }
  get top() { return this.mode === 'top'; }
  view(v: 'top' | 'angle') {
    this.mode = v; this.framed = this.camera.aspect; const top = v === 'top', aspect = this.camera.aspect * (1 - this.side / Math.max(1, this.host.clientWidth)), k = Math.max(1, 1.62 / aspect); this.camera.fov = top ? 10 : 30; this.camera.updateProjectionMatrix(); this.controls.maxDistance = top ? 1600 : 700;
    // ერთადერთ ხელსაწყოს ახლოდან ვუყურებთ, რომ სკალა იკითხებოდეს
    const only = !top && this.project?.items.length === 1 ? isRig(this.project.items[0].def) ? rigs[this.project.items[0].def as 'gas'].look : { balance: [13, 62, 58], millikan: [8, 26, 62], beam: [12, 22, 74], pipe: [21, 24, 110] }[this.project.items[0].def as 'balance'] : undefined;
    if (only) { const { x, z } = this.project!.items[0]; this.controls.target.set(x, only[0], z); this.camera.position.set(x, only[0] + only[1] * k, z + only[2] * k); }
    else if (top) { this.controls.target.set(0, Y0, 0); this.camera.position.set(0, Y0 + 440 * k, 0.1); }
    else {
      // საგნები თუ მაგიდის ნაწილს იკავებს, კამერა უფრო ახლოს დგება
      const list = this.project?.items ?? [], xs = list.map((q) => q.x), zs = list.flatMap((q) => (q.def === 'coil' ? [q.z, q.z - 19] : q.def === 'cage' && q.lift ? [q.z, q.z - 40] : [q.z])), x0 = Math.min(...xs, 60) - 14, x1 = Math.max(...xs, -60) + 14, z0 = Math.min(...zs, 35) - 14, z1 = Math.max(...zs, -35) + 14, n = list.length ? Math.min(1, Math.max(list.some((q) => ['wire', 'cage', 'metal', 'pendulum'].includes(q.def)) ? 0.62 : 0.46, (x1 - x0) / 118, (z1 - z0) / 66)) : 1, free = 1 - n, cx = free ? Math.max(-60 * free, Math.min(60 * free, (x0 + x1) / 2)) : 0, cz = free ? Math.max(-35 * free, Math.min(35 * free, (z0 + z1) / 2)) : 0;
      // მაღალი საგნის წვერიც უნდა ჩანდეს: თუ არ ეტევა, კამერა უკან იწევს და ოდნავ ზემოთ იყურება
      const tops = list.filter((q) => q.def === 'wire' || q.def === 'pendulum' || (q.def === 'cage' && q.lift)).map((q) => (q.def === 'cage' ? new THREE.Vector3(q.x, S.cageH + 25, q.z) : q.def === 'wire' ? new THREE.Vector3(q.x, MAG.wire + 1, q.z) : new THREE.Vector3(q.x, Y0 + S.thread + 1, q.z - POLE)));
      for (let m = n, y = 4; ; m += 0.04, y += 0.8) { this.controls.target.set(cx, y, cz + 2); this.camera.position.set(cx, y + (this.low ? 92 : 105) * k * m, cz + 2 + (this.low ? 122 : 112) * k * m); this.camera.lookAt(this.controls.target); this.camera.updateMatrixWorld(); if (m > n + 0.5 || tops.every((p) => p.clone().project(this.camera).y < 0.86)) break; }
    }
    this.controls.enableRotate = !top;
    this.controls.mouseButtons.LEFT = top ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE; this.controls.touches.ONE = top ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE; this.controls.screenSpacePanning = top; this.controls.update();
  }
  /** forces: ძალა თითოეულ საგანზე, ნიუტონებში. */
  set(p: LabProject, solved: Solved, motion: Motion, forces: Map<string, [number, number]>) {
    this.project = p; this.solved = solved; this.motion = motion; this.field2 = magnetics(p.items); const keep = new Set(p.items.map((q) => q.uuid));
    for (const [id, o] of this.built) if (!keep.has(id)) { o.removeFromParent(); dispose(o); this.built.delete(id); this.leafNow.delete(id); }
    for (const q of p.items) {
      let o = this.built.get(q.uuid); if (!o) { o = makeItem(q); this.items.add(o); this.built.set(q.uuid, o); } o.position.set(q.x, 0, q.z); o.rotation.y = (-q.rot * Math.PI) / 180;
      if (o.userData.beam) o.userData.beam(q); if (o.userData.volts) o.userData.volts(q); if (o.userData.wire) { const f = forces.get(q.uuid) ?? [0, 0], n = Math.hypot(...f), k = n ? Math.min(3, 900 * n) / n : 0, a = (q.rot * Math.PI) / 180, x = f[0] * k, z = f[1] * k; o.userData.wire(param(q, 'current'), x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)); }
      if (o.userData.barrow) { const [bx, bz] = bAt(this.field2!, q.x / 100, q.z / 100), b = Math.hypot(bx, bz) * 1e6; o.userData.barrow(b < 1 ? 0 : Math.min(15, 2.5 + 3.4 * Math.log10(1 + b / 15)), Math.atan2(bz, bx) - (q.rot * Math.PI) / 180); }
      if (o.userData.finger) o.userData.finger.visible = !!q.ground; if (o.userData.head) o.userData.head.rotation.y = -((q.head ?? 0) * Math.PI) / 180;
      if (o.userData.arrow) { const [ex, ez] = fieldAt(solved.sources, q.x / 100, q.z / 100), e = Math.hypot(ex, ez); o.userData.arrow(e < 50 ? 0 : Math.min(16, 3 + 3.2 * Math.log10(1 + e / 800) * 2), Math.atan2(ez, ex) - (q.rot * Math.PI) / 180); }
    }
    this.markers(); this.charges(); this.layers(); this.pushes(forces); this.select(this.chosen, this.piece);
  }
  private animate(dt: number) {
    const k = 1 - Math.exp(-dt * 7);
    for (const q of this.project?.items ?? []) { const o = this.built.get(q.uuid); if (!o) continue; if (isRig(q.def)) { if (o.userData.rig(q, this.motion?.rigs[q.uuid] ?? rigs[q.def].init, dt) && q.uuid === this.chosen) this.select(this.chosen, this.piece); continue; } if (o.userData.live?.(q, dt) && q.uuid === this.chosen) this.select(this.chosen, this.piece); if (o.userData.leaf) o.userData.leaf(leafAngle(this.solved?.leaves.get(q.uuid) ?? 0), k); if (o.userData.arm) o.userData.arm.rotation.y = ((this.motion?.arms[q.uuid]?.angle ?? restAngle) * Math.PI) / 180; if (o.userData.needle) o.userData.needle.rotation.y = (-((this.motion?.needles[q.uuid]?.angle ?? -90) - q.rot) * Math.PI) / 180; if (o.userData.hand) { const c = this.motion?.coils[q.uuid], v = param(q, 'mode') ? param(q, 'current') / 2 : Math.tanh((c?.emf ?? 0) / 0.12); o.userData.hand.rotation.z = -v * 1.05; } if (o.userData.pipe) o.userData.pipe(q, this.motion?.falls[q.uuid]?.t); if (o.userData.lift) { const y = this.liftNow.get(q.uuid) ?? (q.lift ? 1 : 0), n = y + ((q.lift ? 1 : 0) - y) * k; this.liftNow.set(q.uuid, n); o.userData.lift.position.y = n * 24; if (q.lift) o.userData.solid.layers.enable(0); else o.userData.solid.layers.disableAll(); }
      if (o.userData.bob) { const w = this.motion?.swings[q.uuid], a = (q.rot * Math.PI) / 180, x = w?.x ?? 0, z = w?.z ?? 0; o.userData.bob(x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)); } }
    this.papers(); this.particles(); for (const f of this.flashes) { f.t -= dt; if (f.t > 0) f.step(f.t, dt); else { f.o.removeFromParent(); dispose(f.o); } } this.flashes = this.flashes.filter((f) => f.t > 0);
  }
  /** ძალის ისრები. სიგრძე ლოგარითმულია, რომ სუსტი და ძლიერი ძალა ერთდროულად ჩანდეს; ზუსტი რიცხვი წარწერაშია. */
  private pushes(forces: Map<string, [number, number]>) {
    let n = 0; if (this.project!.layers.forces) for (const q of this.project!.items) {
      const f = forces.get(q.uuid), mn = f ? Math.hypot(...f) * 1000 : 0; if (!f || mn < 0.005) continue; let a = this.arrows[n]; if (!a) { const m = new THREE.MeshBasicMaterial({ color: FORCE, toneMapped: false }), shaft = mesh(cyl(0.3, 1), m), tip = mesh(new THREE.ConeGeometry(0.85, 1.9, 24), m), box = new THREE.Group(); shaft.rotation.z = tip.rotation.z = -Math.PI / 2; shaft.castShadow = tip.castShadow = shaft.receiveShadow = tip.receiveShadow = false; box.add(shaft, tip); a = { box, shaft, tip }; this.arrows.push(a); this.arrowBox.add(box); }
      const long = 2.4 + 5 * Math.log10(1 + mn / 0.05), w = this.motion?.swings[q.uuid], mag = isMagnetic(q), off = mag ? (q.def === 'wire' ? 0.5 : 1.2) : q.def === 'ball' ? S.ball : q.def === 'electroscope' ? S.knob : q.def === 'pendulum' ? S.hung : 0.6, rod = isRod(q) ? 12 : 0, c = Math.cos((q.rot * Math.PI) / 180), d = Math.sin((q.rot * Math.PI) / 180); a.shaft.scale.y = long - 1.5; a.shaft.position.x = off + (long - 1.5) / 2; a.tip.position.x = off + long - 0.95; a.box.position.set(q.x + (w?.x ?? 0) - rod * c, mag ? (q.def === 'wire' ? Y0 + 6 : MAG.y + 1.6) : Y0 + (q.def === 'plate' || q.def === 'metal' ? 3.5 : 0.1), q.z + (w?.z ?? 0) - rod * d); a.box.rotation.y = -Math.atan2(f[1], f[0]); a.box.visible = true; n++;
    }
    for (let i = n; i < this.arrows.length; i++) this.arrows[i].box.visible = false;
  }
  private papers() {
    for (const [id, o] of this.bitBox) if (!this.motion?.bits[id]) { o.removeFromParent(); dispose(o); this.bitBox.delete(id); } const at = new THREE.Object3D();
    for (const [id, bits] of Object.entries(this.motion?.bits ?? {})) { let o = this.bitBox.get(id); if (!o) { o = paperMesh(bits.length); this.scene.add(o); this.bitBox.set(id, o); } bits.forEach((b, i) => { at.position.set(b.x, b.y, b.z); const air = b.mode === 'up' || b.mode === 'down'; at.rotation.set(air ? b.t * 9 + i : b.mode === 'stuck' ? 1.1 + 0.5 * Math.sin(i) : 0, i * 1.7, air ? b.t * 7 : b.mode === 'stuck' ? 0.7 * Math.cos(i) : 0); at.updateMatrix(); o.setMatrixAt(i, at.matrix); }); o.instanceMatrix.needsUpdate = true; }
  }
  private particles() {
    const all = this.motion?.flights ?? {}; for (const [id, o] of this.flightBox) if (!all[id] || all[id].trail.length < o.n) { for (const m of [o.dot, o.path]) if (m) { m.removeFromParent(); dispose(m); } this.flightBox.delete(id); }
    for (const [id, f] of Object.entries(all)) { const q = this.project?.items.find((x) => x.uuid === id); if (!q) continue; const color = isElectron(q) ? MINUS : PLUS; let o = this.flightBox.get(id); if (!o) { o = { n: 0, dot: mesh(ball(0.55), new THREE.MeshBasicMaterial({ color, toneMapped: false })) }; o.dot.castShadow = false; this.scene.add(o.dot); this.flightBox.set(id, o); } o.dot.position.set(f.x, Y0, f.z); if (f.trail.length !== o.n) { o.n = f.trail.length; if (o.path) { o.path.removeFromParent(); dispose(o.path); } const seg: number[] = []; for (let i = 1; i < f.trail.length; i++) seg.push(...f.trail[i - 1], ...f.trail[i]); if (seg.length) { o.path = ribbon(seg, color, 0.17, Y0 + 0.08, 5); this.scene.add(o.path); } } }
  }
  /** ნაპერწკალი ორ წერტილს შორის, სმ. */
  flash(a: [number, number], b: [number, number]) { const o = new Spark(4, 12), p = new THREE.Vector3(a[0], Y0, a[1]), q = new THREE.Vector3(b[0], Y0, b[1]); o.strike(p, q, 1, 0); this.scene.add(o); this.flashes.push({ o, t: 0.8, step: (t, dt) => o.strike(p, q, Math.min(1, t * 2.5), dt) }); }
  /** მუხტის ნიშნები. ლითონის ბურთულაზე ისინი ზედაპირულ სიმკვრივეს მიჰყვება, ამიტომ გადანაწილებაც ჩანს. */
  private charges() {
    let n = 0; const p = this.project!, solved = this.solved!; const put = (x: number, y: number, z: number, positive: boolean, size: number) => { let s = this.signs[n]; if (!s) { s = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: true, transparent: true, toneMapped: false })); this.signs.push(s); this.signBox.add(s); } const map = positive ? this.plus : this.minus, m = s.material as THREE.SpriteMaterial; if (m.map !== map) { m.map = map; m.needsUpdate = true; } s.visible = true; s.position.set(x, y, z); s.scale.setScalar(size); n++; };
    if (p.layers.signs) {
      const sphere = (s: Source, r: number) => { const area = 4 * Math.PI * r * r, m = r > 1.2 ? 12 : 8; for (let i = 0; i < m; i++) { const a = (i / m) * 2 * Math.PI, c = Math.cos(a), d = Math.sin(a), sigma = (s.q * 1e9) / area + (3 * (s.ex * c + s.ez * d) * 8.854e-12 * 1e9) / 1e4, size = Math.min(1.35, 0.55 + Math.abs(sigma) * 0.55) * (r > 1.2 ? 1 : 0.7); if (Math.abs(sigma) > 0.045) put(s.x * 100 + c * (r + 0.35), Y0 + 0.5, s.z * 100 + d * (r + 0.35), sigma > 0, size); } };
      for (const q of p.items) {
        const own = solved.sources.filter((s) => s.owner === q.uuid || s.owner === `${q.uuid}*`);
        if (q.def === 'ball') sphere(own[0], S.ball); else if (q.def === 'pendulum') sphere(own[0], S.hung);
        // ფირფიტაზე ნიშნის ზომა ზოლის მუხტს მიჰყვება, ამიტომ გადანაწილება ჩანს
        else if (q.def === 'cage') { if (!q.lift) own.slice(0, 36).forEach((s0, i) => { const s = { ...s0, q: own.reduce((a, o, k) => a + (k % 36 === i ? o.q : 0), 0) }, c = Math.abs(s.q * 1e9); if (c > 0.1) put(s.x * 100 * 1 + 0.6 * Math.cos((i * Math.PI) / 18 + (q.rot * Math.PI) / 180), Y0 + (i % 2 ? 3 : -3), s.z * 100 + 0.6 * Math.sin((i * Math.PI) / 18 + (q.rot * Math.PI) / 180), s.q > 0, Math.min(1.5, 0.6 + c * 0.25)); }); }
        else if (q.def === 'metal') own.forEach((s, i) => { const c = Math.abs(s.q * 1e9); if (c > 0.12) put(s.x * 100 - 0.55 * Math.sin((q.rot * Math.PI) / 180), Y0 + (i % 2 ? 2.4 : -2.4), s.z * 100 + 0.55 * Math.cos((q.rot * Math.PI) / 180), s.q > 0, Math.min(1.5, 0.55 + c * 0.16)); });
        else if (q.def === 'balance') own.forEach((s) => sphere(s, S.small));
        else if (q.def === 'electroscope') { sphere(own[0], S.knob); const l = solved.leaves.get(q.uuid) ?? 0, a = (Math.max(0.4, leafAngle(l)) * Math.PI) / 180, m = Math.min(4, Math.ceil(Math.abs(l) / 1.2)), c = Math.cos((q.rot * Math.PI) / 180), d = Math.sin((q.rot * Math.PI) / 180); if (Math.abs(l) > 0.15) for (const s of [-1, 1]) for (let i = 0; i < m; i++) { const r = 3.4 - i * 0.85, x = s * (Math.sin(a) * r + 0.35); put(q.x + x * c - 0.7 * d, 8.6 - Math.cos(a) * r, q.z + x * d + 0.7 * c, l > 0, 0.85); } }
        else if (Math.abs(q.q) > 0.3 && own.length) { const m = Math.min(q.def === 'plate' ? 16 : isRod(q) ? 14 : 9, Math.max(1, Math.round(Math.abs(q.q) / (q.def === 'plate' ? 2.5 : 4)))); for (let i = 0; i < m; i++) { const s = own[Math.min(own.length - 1, Math.floor(((i + 0.5) / m) * own.length))], f = isRod(q) || q.def === 'plate' ? 0 : ((i % 3) - 1) * 0.9; put(s.x * 100 + f, Y0 + (q.def === 'plate' ? (i % 2 ? 2.6 : -2.6) : isRod(q) ? 0.85 : 1.7), s.z * 100 + (q.def === 'plate' ? 0.75 : isRod(q) ? 0.3 : (i % 2 ? 0.8 : -0.8)), q.q > 0, 1.05); } }
      }
    }
    for (let i = n; i < this.signs.length; i++) this.signs[i].visible = false;
  }
  private markSig = '';
  private markers() {
    const sig = JSON.stringify(this.project!.marks); if (sig === this.markSig) return; this.markSig = sig; dispose(this.marks); this.marks.clear();
    for (const m of this.project!.marks) { const pin = mesh(cyl(0.5, 0.25), new THREE.MeshBasicMaterial({ color: '#7a3f98' }), m.x, Y0); pin.castShadow = false; pin.renderOrder = 6; const stem = mesh(cyl(0.09, Y0), std('#7a3f98'), m.x, Y0 / 2, m.z); pin.position.z = m.z; this.marks.add(pin, stem); }
  }
  /** ველის ფენები მძიმე გამოთვლაა, ამიტომ გადაადგილებისას წამში რამდენჯერმე ახლდება. */
  private layers() {
    const { lines, levels, map, density, strength, blines, filings } = this.project!.layers, sig = JSON.stringify([lines, levels, map, density, strength, blines, filings, blines || filings ? this.field2!.list.map((s) => [s.x.toFixed(4), s.z.toFixed(4), (s.g ?? s.i ?? s.mx ?? 0).toFixed(3)]) : 0, lines || levels || map ? this.solved!.sources.map((s) => [s.x.toFixed(4), s.z.toFixed(4), (s.q * 1e9).toFixed(2)]) : 0]);
    if (sig === this.fieldSig) return; this.fieldSig = sig; if (!lines && !levels && !map && !blines && !filings) { clearTimeout(this.fieldTimer); this.fieldTimer = 0; dispose(this.field); this.field.clear(); return; }
    if (!this.fieldTimer) this.fieldTimer = window.setTimeout(() => { this.fieldTimer = 0; this.paint(); }, this.field.children.length ? 45 : 0);
  }
  private paint() {
    const { lines, levels, map, density, strength, blines, filings } = this.project!.layers, list = this.solved!.sources; dispose(this.field); this.field.clear(); const grid = levels || map ? potentialGrid(list) : undefined, steps = grid ? levelSet(grid) : [];
    if (map && grid && steps.length) {
      const c = document.createElement('canvas'); c.width = grid.nx; c.height = grid.nz; const g = c.getContext('2d')!, img = g.createImageData(grid.nx, grid.nz), top = steps[steps.length - 1]; for (let i = 0; i < grid.v.length; i++) img.data.set(tint(grid.v[i], top), i * 4); g.putImageData(img, 0, 0);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * T.w, 2 * T.d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, opacity: strength })); m.position.y = this.mode === 'top' ? Y0 - 0.1 : 0.12; m.renderOrder = 1; this.field.add(m);
    }
    if (levels && grid) { for (const sign of [1, -1]) { const seg = steps.filter((v) => v * sign > 0).flatMap((v) => contour(grid, v)); if (seg.length) this.field.add(ribbon(seg, sign > 0 ? '#b3231f' : '#1f4f94', 0.13, Y0 + 0.02, 3)); } const zero = contour(grid, 0); if (zero.length && steps.length) this.field.add(ribbon(zero, '#5b6a64', 0.13, Y0 + 0.02, 3)); }
    const draw = (all: [number, number][][], y: number, color: string) => {
      const seg: number[] = [], tips: number[] = [], inside = (x: number, z: number) => Math.abs(x) <= T.w && Math.abs(z) <= T.d;
      for (const l of all) { for (let i = 2; i < l.length; i += 2) { const [a, b] = l[i - 2], [c, d] = l[i]; if (inside(a, b) && inside(c, d)) seg.push(a, b, c, d); } for (const k of l.length > 90 ? [0.3, 0.72] : [0.5]) { const i = Math.max(1, Math.floor(l.length * k)), [a, b] = l[i - 1], [c, d] = l[i], n = Math.hypot(c - a, d - b) || 1, ux = (c - a) / n, uz = (d - b) / n; if (inside(c, d)) tips.push(c + ux * 0.95, y + 0.06, d + uz * 0.95, c - ux * 0.75 - uz * 0.62, y + 0.06, d - uz * 0.75 + ux * 0.62, c - ux * 0.75 + uz * 0.62, y + 0.06, d - uz * 0.75 - ux * 0.62); } }
      if (seg.length) this.field.add(ribbon(seg, color, 0.11, y + 0.05, 4)); if (tips.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tips, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: color, side: THREE.DoubleSide, toneMapped: false })); m.renderOrder = 4; this.field.add(m); }
    };
    if (lines) draw(fieldLines(list, density), Y0, '#17231f'); if (blines) draw(bLines(this.field2!, this.project!.items, density, [T.w, T.d]), MAG.y, '#0b6b4f'); if (filings) this.field.add(this.sprinkle());
  }
  /** რკინის ნაქლიბი: ყოველი ნაფხვენი ველის მიმართულებით დგას, სუსტ ველში კი შემთხვევით წევს. */
  private sprinkle(): THREE.InstancedMesh {
    const n = 7000, o = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.05, 0.13).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#2a2f33', side: THREE.DoubleSide }), n), at = new THREE.Object3D(), f = this.field2!; let a = 1; const rnd = () => (a = (a * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < n; i++) { const x = (rnd() * 2 - 1) * T.w, z = (rnd() * 2 - 1) * T.d, turn = rnd() * 6.28, [bx, bz] = bAt(f, x / 100, z / 100), b = Math.hypot(bx, bz), k = Math.min(1, Math.max(0, (Math.log10(b * 1e6 + 1) - 1) / 1.6)), to = Math.atan2(bz, bx), d = Math.atan2(Math.sin(turn - to), Math.cos(turn - to)), side = Math.abs(d) > Math.PI / 2 ? Math.PI : 0; at.position.set(x, 0.09 + rnd() * 0.05, z); at.rotation.y = -(to + side + Math.atan2(Math.sin(d - side), Math.cos(d - side)) * (1 - k) * 1); at.scale.set(0.45 + 0.75 * k, 1, 0.8 + 0.7 * k); at.updateMatrix(); o.setMatrixAt(i, at.matrix); }
    o.frustumCulled = false; o.raycast = () => {}; return o;
  }
  /** ეკვიპოტენციური წირის საფეხური, V: წარწერისთვის. */
  step(): number | undefined { if (!this.solved || !this.project?.layers.levels) return undefined; const s = levelSet(potentialGrid(this.solved.sources, 2)); return s.length ? s[s.length - 1] / 10 : undefined; }

  select(uuid?: string, piece?: string) {
    this.chosen = uuid; this.piece = piece; for (const h of [...this.hull, ...this.edges]) h.removeFromParent(); (this.hull[0]?.material as THREE.Material | undefined)?.dispose(); for (const e of this.edges) { e.geometry.dispose(); (e.material as THREE.Material).dispose(); } this.edges = [];
    const o = uuid ? this.built.get(uuid) : undefined, def = this.project?.items.find((q) => q.uuid === uuid)?.def;
    // რამდენიმე ნაწილისგან შედგენილ დანადგარში მხოლოდ არჩეული ნაწილი ინიშნება
    if (o && def && labParts[def]) {
      const own: THREE.Object3D[] = []; if (piece) o.traverse((q) => { if (q.userData.part === piece) own.push(q); }); this.hull = own.flatMap((q) => outline(q, 0.12));
      for (const q of own) q.traverse((m) => { if (!(m instanceof THREE.Mesh) || m.userData.mark || m.userData.hull || !thin(m)) return; const e = new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry, 30), new THREE.LineBasicMaterial({ color: '#ff8a00', toneMapped: false })); e.raycast = () => {}; m.add(e); this.edges.push(e); });
      return;
    }
    this.hull = o ? outline(o, this.project?.items.find((q) => q.uuid === uuid)?.def === 'balance' ? 0.13 : isRig(o.userData.def ?? '') ? 0.1 : 0.3) : [];
  }
  private ghostKey = '';
  ghost(q?: LabItem, ok = true) {
    const key = q ? `${q.def}${ok}` : ''; if (key !== this.ghostKey) { this.ghostKey = key; dispose(this.ghostBox); this.ghostBox.clear(); if (q) { const g = makeItem(q); g.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = false; const m = o.material as THREE.MeshStandardMaterial; m.transparent = true; m.opacity = Math.min(m.opacity, 0.55); if (!ok) { m.map = null; m.color.set('#e02d20'); } } }); this.ghostBox.add(g); } }
    if (q) { this.ghostBox.position.set(q.x, 0, q.z); this.ghostBox.rotation.y = (-q.rot * Math.PI) / 180; }
  }
  /** დანადგარის ნაწილების სცენა: ხელით აღება, სადენი, ჩასხმა. */
  stage(id: string): Stage | undefined { return this.built.get(id)?.userData.stage; }
  /** კურსორის წერტილი კამერისკენ მიბრუნებულ სიბრტყეზე, რომელიც დანადგარის მოცემულ წერტილზე გადის. აბრუნებს დანადგარის კოორდინატებს. */
  reachAt(id: string, x: number, y: number, height: number): THREE.Vector3 | undefined { const o = this.built.get(id); if (!o) return undefined; this.aim(x, y); const p = this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -height), new THREE.Vector3()); return p ? o.worldToLocal(p) : undefined; }
  /** დანადგარის საკუთარი წერტილის ადგილი მაგიდაზე. */
  worldOf(id: string, x: number, z: number): [number, number] { const p = new THREE.Vector3(x, 0, z), o = this.built.get(id); if (o) o.localToWorld(p); return [p.x, p.z]; }
  /** კურსორი დანადგარის ამ ნაწილზე დგას. */
  aimed(id: string, part: string, x: number, y: number, tight = false) { this.aim(x, y); return !!this.stage(id)?.aimed(part, this.ray.ray, tight); }
  private aim(x: number, y: number) { const b = this.canvas.getBoundingClientRect(); this.ray.setFromCamera(new THREE.Vector2(((x - b.left) / b.width) * 2 - 1, 1 - ((y - b.top) / b.height) * 2), this.camera); }
  inside(x: number, y: number) { return document.elementFromPoint(x, y) === this.canvas; }
  /** წერტილი მოცემულ სიმაღლეზე, სმ. */
  pointAt(x: number, y: number, height = Y0): [number, number] | undefined { this.aim(x, y); const q = this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -height), new THREE.Vector3()); return q ? [q.x, q.z] : undefined; }
  /** საგანი კურსორთან და სიმაღლე, რომელზეც ის დავიჭირეთ. */
  hit(x: number, y: number): Hit | undefined {
    // უხილავი ნაწილი არ ინიშნება; გამონაკლისია კლემის გარშემო მდგარი სფერო, რომელიც სადენის ბოლოს დაჭერას აადვილებს
    const seen = (o: THREE.Object3D | null): boolean => { if (o?.userData.term) o = o.parent; while (o) { if (!o.visible) return false; o = o.parent; } return true; };
    this.aim(x, y); const all = this.ray.intersectObjects(this.items.children, true).filter((q) => seen(q.object)), h = all[0]; if (!h) return undefined;
    const seek = (o: THREE.Object3D | null, key: 'uuid' | 'part' | 'term' | 'touch'): string | undefined => { while (o && !(key in o.userData)) o = o.parent; return o?.userData[key]; }, id = seek(h.object, 'uuid'); if (!id) return undefined;
    // მინისა და სითხის მიღმა მდგარი ნაწილი უპირატესია; ჭურჭელს ვირჩევთ, როცა მის უკან მხოლოდ ქვესადგამი ან სხვა საგანია
    const own = all.filter((q) => seek(q.object, 'uuid') === id), solid = own.find((q) => !thin(q.object as THREE.Mesh)), back = solid && seek(solid.object, 'part'), veil = own.slice(0, solid ? own.indexOf(solid) : undefined).map((q) => seek(q.object, 'part')), inner = veil.find((k) => k && k !== veil[0]);
    // ხელი მხოლოდ იმ ღილაკს ან კლემას ეხება, რომელსაც წინ არაფერი ფარავს
    const height = Math.max(0, h.point.y), term = seek(own[0].object, 'term') ?? (own[0].object.userData.end as string | undefined), touch = solid === own[0] || own[0].object.userData.grab ? seek(own[0].object, 'touch') : undefined;
    return { id, height, term, touch, part: !veil.length ? back : solid && inside(own[0].object, solid.object) ? back : (inner ?? veil[0]) };
  }
  /** წერტილის ადგილი ეკრანზე, კანვასის კუთხიდან პიქსელებში. */
  screen(x: number, y: number, z: number): [number, number] { const v = new THREE.Vector3(x, y, z).project(this.camera); return [((v.x + 1) / 2) * this.host.clientWidth, ((1 - v.y) / 2) * this.host.clientHeight]; }
  private resize() { const { clientWidth: w, clientHeight: h } = this.host; if (!w || !h) return; const changed = w / h < this.framed - 0.12 || w / h > this.framed * (this.mode === 'top' ? 1.2 : 1.7); this.renderer.setSize(w, h); this.camera.aspect = w / h; this.shift(); this.camera.updateProjectionMatrix(); if (changed) this.view(this.mode); }
  dispose() { this.bot?.dispose(); clearTimeout(this.fieldTimer); this.renderer.setAnimationLoop(null); this.ro.disconnect(); this.controls.dispose(); dispose(this.scene); this.plus.dispose(); this.minus.dispose(); this.renderer.dispose(); this.renderer.forceContextLoss(); this.canvas.remove(); }
}
/** ქაღალდის ნაგლეჯები ერთი თეფშისთვის. */
function paperMesh(n: number) { const o = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.35, 0.95).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, side: THREE.DoubleSide }), n); o.castShadow = true; o.frustumCulled = false; const c = ['#ffffff', '#fbe3a4', '#bfe0f7', '#f7c6c0']; for (let i = 0; i < n; i++) o.setColorAt(i, new THREE.Color(c[i % 4])); return o; }
export const labelHeight: Record<LabDef, number> = { ...(Object.fromEntries(Object.entries(rigs).map(([k, r]) => [k, r.tall])) as Record<keyof typeof rigs, number>), cage: S.cageH + 6, magnet: MAG.y + 2, iron: MAG.y + 2, compass: MAG.y + 1.5, hall: MAG.y + 1.5, wire: 24, coil: 27, beam: 25, millikan: 17, pipe: 47, metal: Y0 + 7, pendulum: Y0 + 2.2, bits: TRAY + 2, particle: Y0 + 2, ball: Y0 + 3, plate: Y0 + 7, ebonite: Y0 + 2, glass: Y0 + 2, wool: Y0 + 2.5, silk: Y0 + 2.5, electroscope: Y0 + 2.8, balance: 32.5, sensor: Y0 + 2 };

const pictures: Record<string, string> = {};
/** პანელის სურათები იმავე 3D მოდელებიდან მზადდება: თითო სურათი მაშინ, როცა კადრებს შორის დრო რჩება. ასე ლაბორატორია მაშინვე იხსნება. აბრუნებს გამჩერებელს. */
export function labThumbnails(show: (all: Record<string, string>) => void, first: string): () => void {
  const left = (Object.keys(labItems) as LabDef[]).filter((d) => !pictures[d]).sort((a, b) => Number(labItems[b].group === first) - Number(labItems[a].group === first)); show({ ...pictures }); if (!left.length) return () => {};
  let timer = 0, close = () => {};
  try {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(168, 120); r.toneMapping = THREE.ACESFilmicToneMapping; const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1.4, 1, 1000); lights(scene, r);
    close = () => { r.dispose(); r.forceContextLoss(); };
    const draw = (d: LabDef) => { const g = makeItem({ uuid: d, def: d }); g.userData.arrow?.(7, 0.3); g.userData.leaf?.(28, 1); if (g.userData.arm) g.userData.arm.rotation.y = 0.7; g.userData.barrow?.(6, 0.3); g.userData.beam?.({ uuid: '', def: d, x: 0, z: 0, rot: 0, q: 0 }); if (g.userData.needle) g.userData.needle.rotation.y = 0.9; scene.add(g); let extra: THREE.Object3D | undefined; if (d === 'bits') { extra = paperMesh(16); const at = new THREE.Object3D(); newBits({ uuid: '', def: d, x: 0, z: 0, rot: 0, q: 0 }).forEach((k, i) => { at.position.set(k.x, k.y + 0.1, k.z); at.rotation.y = i * 1.7; at.updateMatrix(); (extra as THREE.InstancedMesh).setMatrixAt(i, at.matrix); }); scene.add(extra); } const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()).length(); cam.position.copy(c).add(new THREE.Vector3(-0.3, 0.5, 1).normalize().multiplyScalar(s * 2.05)); cam.lookAt(c); r.render(scene, cam); pictures[d] = r.domElement.toDataURL(); g.removeFromParent(); dispose(g); if (extra) { extra.removeFromParent(); dispose(extra); } };
    const next = () => { const d = left.shift(); if (!d) { close(); close = () => {}; return; } try { draw(d); show({ ...pictures }); } catch { /* ამ საგანს პანელში მხოლოდ სახელი ექნება */ } timer = window.setTimeout(next, 30); }; timer = window.setTimeout(next, 60);
  } catch { /* WebGL-ის გარეშე პანელი ტექსტით რჩება */ }
  return () => { clearTimeout(timer); close(); close = () => {}; };
}

const partPictures: Record<string, string> = {};
/** თაროზე დადებული ნაწილების სურათები; გასაღებია „დანადგარი/ნაწილი“. */
export function partThumbnails(def: LabDef): Record<string, string> {
  const all = labParts[def]; if (!all || Object.keys(all).every((k) => all[k].ghost || partPictures[`${def}/${k}`])) return partPictures;
  try {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(168, 120); r.toneMapping = THREE.ACESFilmicToneMapping; const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1.4, 1, 1000), g = makeItem({ uuid: 'x', def }), stage = g.userData.stage as Stage; lights(scene, r); scene.add(g);
    for (const k of Object.keys(all)) if (!all[k].ghost) { for (const o of g.children) o.visible = o === stage.parts.get(k)!.outer; const s = stage.parts.get(k)!, d = Math.max(s.size.x, s.size.y * 1.35, s.size.z) * 2.4 + 4; const at = s.c.clone().add(s.outer.position); cam.position.copy(at).add(new THREE.Vector3(-0.35, 0.42, 1).normalize().multiplyScalar(d)); cam.lookAt(at); r.render(scene, cam); partPictures[`${def}/${k}`] = r.domElement.toDataURL(); }
    dispose(g); r.dispose(); r.forceContextLoss();
  } catch { /* WebGL-ის გარეშე პანელი ტექსტით რჩება */ }
  return { ...partPictures };
}
