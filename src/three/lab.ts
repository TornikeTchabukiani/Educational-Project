import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { isElectron, newBits, TRAY, type Motion } from '../lab/motion';
import { contour, fieldAt, fieldLines, isRod, leafAngle, levelSet, POLE, potentialGrid, restAngle, type Solved, type Source } from '../lab/physics';
import { labItems } from '../lab/items';
import { SIZE as S, TABLE as T, type LabDef, type LabItem, type LabProject } from '../lab/types';
import { dispose, outline } from './parts';
import { lights } from './scene';

const Y0 = T.y, PLUS = '#d8261c', MINUS = '#2463b5';
const std = (color: string, roughness = 0.6, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const metal = () => std('#cfd3d6', 0.22, 0.95), brass = () => std('#c9a24d', 0.3, 0.9), plastic = () => new THREE.MeshStandardMaterial({ color: '#e9eef0', roughness: 0.25, transparent: true, opacity: 0.75 }), dark = () => std('#2b3236', 0.5);
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; return o; };
const cyl = (r: number, h: number, n = 32, r2 = r) => new THREE.CylinderGeometry(r2, r, h, n), ball = (r: number) => new THREE.SphereGeometry(r, 40, 28), box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
/** იზოლატორის სადგამი: მძიმე ფუძე და გამჭვირვალე ღერო. */
const stand = (top: number, r = 2) => [mesh(cyl(r, 1.2, 40, r * 0.92), dark(), 0, 0.6), mesh(cyl(0.45, top - 1), plastic(), 0, 1 + (top - 1) / 2)];

function weave(a: string, b: string, n: number) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!, k = 128 / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? a : b; g.fillRect(i * k, j * k, k, k); }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); t.colorSpace = THREE.SRGBColorSpace; return t;
}
/** თითი, რომელიც გამტარს ამიწებს. */
function addFinger(g: THREE.Group, x: number, y: number) { const finger = new THREE.Group(), skin = std('#e2ab86', 0.75); finger.add(mesh(ball(0.75), skin), mesh(cyl(0.75, 5.5), skin, 0, 2.75)); finger.position.set(x, y, -0.6); finger.rotation.set(-0.35, 0, -0.55); finger.visible = false; g.add(finger); g.userData.finger = finger; }
const UP = new THREE.Vector3(0, 1, 0);
function makeItem(q: Pick<LabItem, 'def' | 'uuid'>): THREE.Group {
  const g = new THREE.Group(); g.userData.uuid = q.uuid;
  switch (q.def) {
    case 'ball': g.add(...stand(Y0 - S.ball), mesh(ball(S.ball), metal(), 0, Y0)); addFinger(g, 1.2, Y0 + 2.4); break;
    case 'metal': { const h = S.plateH, w = S.plate * 2; g.add(mesh(box(w, h, 2 * S.metal), std('#b9c0c5', 0.32, 0.9), 0, Y0), mesh(box(3, 1.2, 1.2), plastic(), -5, Y0 - h / 2 - 0.4), mesh(box(3, 1.2, 1.2), plastic(), 5, Y0 - h / 2 - 0.4)); for (const s of [-1, 1]) g.add(mesh(cyl(0.45, Y0 - h / 2 - 1), plastic(), s * 5, (Y0 - h / 2) / 2 + 0.3), mesh(cyl(1.6, 1.1), dark(), s * 5, 0.55)); addFinger(g, 6, Y0 + h / 2 + 0.7); break; }
    case 'pendulum': {
      const top = Y0 + S.thread, pole = mesh(cyl(0.4, top + 1), std('#8f979c', 0.35, 0.8), 0, (top + 1) / 2, -POLE), arm = mesh(cyl(0.3, POLE + 1), std('#8f979c', 0.35, 0.8), 0, top + 0.4, -POLE / 2); arm.rotation.x = Math.PI / 2; g.add(mesh(cyl(3, 1.2, 40, 2.8), dark(), 0, 0.6, -POLE), pole, arm);
      const thread = mesh(cyl(0.05, 1, 8), std('#3a4146'), 0, 0, 0), bob = mesh(ball(S.hung), std('#e9edf0', 0.3, 0.55)), pivot = new THREE.Vector3(0, top, 0); g.add(thread, bob); addFinger(g, 0.7, Y0 + 1.3);
      g.userData.bob = (x: number, z: number) => { const y = top - Math.sqrt(Math.max(1, S.thread ** 2 - x * x - z * z)); bob.position.set(x, y, z); const v = bob.position.clone().sub(pivot), l = v.length(); thread.scale.y = l; thread.position.copy(pivot).addScaledVector(v, 0.5); thread.quaternion.setFromUnitVectors(UP, v.normalize()); g.userData.finger.position.set(x + 0.7, y + 1.3, z - 0.6); }; g.userData.bob(0, 0); break;
    }
    case 'bits': g.add(...stand(TRAY - 0.6, 2.4), mesh(new THREE.CylinderGeometry(5.6, 4.6, 0.7, 48), std('#2f6b57', 0.8), 0, TRAY - 0.35)); break;
    case 'particle': { const nozzle = mesh(new THREE.CylinderGeometry(0.45, 0.95, 2.6, 28), std('#5d6970', 0.35, 0.7), -1.5, Y0); nozzle.rotation.z = -Math.PI / 2; const body = mesh(cyl(1.15, 2.4), dark(), -3.8, Y0); body.rotation.z = Math.PI / 2; g.add(...stand(Y0 - 1.1, 1.4), nozzle, body); break; }
    case 'plate': { const h = S.plateH, w = S.plate * 2; g.add(mesh(box(w, h, 0.5), new THREE.MeshStandardMaterial({ color: '#d9a441', roughness: 0.45 }), 0, Y0), mesh(box(w + 0.8, 0.7, 0.9), dark(), 0, Y0 - h / 2 - 0.2)); for (const s of [-1, 1]) g.add(mesh(cyl(0.45, Y0 - h / 2 - 1), plastic(), s * 5, (Y0 - h / 2) / 2 + 0.3), mesh(cyl(1.6, 1.1), dark(), s * 5, 0.55)); break; }
    case 'ebonite': case 'glass': {
      const m = q.def === 'ebonite' ? std('#1d1b1c', 0.35) : new THREE.MeshPhysicalMaterial({ color: '#bfe3e0', roughness: 0.08, transparent: true, opacity: 0.62, clearcoat: 1 }), l = S.reach - S.handle + 2;
      const rod = mesh(cyl(S.rod, l), m, -(S.handle - 2) - l / 2, Y0); rod.rotation.z = Math.PI / 2; const tip = mesh(ball(S.rod), m, -S.reach, Y0), grip = mesh(cyl(1.05, 6), std('#a3552b', 0.6), -0.5, Y0); grip.rotation.z = Math.PI / 2; g.add(rod, tip, grip, mesh(cyl(2, 1.2, 40, 1.85), dark(), 0, 0.6), mesh(cyl(0.45, Y0 - 1.6), plastic(), 0, Y0 / 2)); break;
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
      const bridge = mesh(box(30, 0.7, 1.8), brass(), 0, 20.8), tube = mesh(cyl(0.9, 9), plastic(), 0, 25.4), head = new THREE.Group(); head.position.y = 30.4; head.add(mesh(cyl(2.4, 1.1, 48), brass()), mesh(box(2.3, 0.25, 0.4), std(PLUS), 1.1, 0.68)); g.userData.head = head;
      const arm = new THREE.Group(), beam = mesh(cyl(0.16, 2 * S.arm - 1.2), std('#e6d9b8', 0.7), 0, 0); beam.rotation.z = Math.PI / 2; const vane = mesh(cyl(1.5, 0.12, 32), std('#e6d9b8', 0.8), -S.arm + 0.4, 0); vane.rotation.z = Math.PI / 2; arm.position.y = Y0; arm.add(beam, vane, mesh(ball(S.small), metal(), S.arm, 0), mesh(ball(0.35), brass())); g.userData.arm = arm;
      g.add(bridge, tube, head, mesh(cyl(0.05, 16.4, 8), std('#20262a'), 0, 22.2), arm, mesh(ball(S.small), metal(), S.arm, Y0), mesh(cyl(0.22, 6), plastic(), S.arm, Y0 - 3.7)); break;
    }
    case 'sensor': {
      const arrow = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: '#e07b1a', roughness: 0.4, emissive: '#7a3a00', emissiveIntensity: 0.35 }), shaft = mesh(cyl(0.28, 1), m, 0.5), tip = mesh(new THREE.ConeGeometry(0.75, 1.7, 24), m); shaft.rotation.z = tip.rotation.z = -Math.PI / 2; arrow.position.y = Y0; arrow.add(shaft, tip); shaft.castShadow = tip.castShadow = false;
      g.userData.arrow = (len: number, angle: number) => { arrow.visible = len > 0.3; shaft.scale.y = Math.max(0.01, len - 1); shaft.position.x = (len - 1) / 2; tip.position.x = len - 0.8; arrow.rotation.y = -angle; };
      g.add(...stand(Y0 - 0.5, 1.4), mesh(ball(0.6), std('#1f6f56', 0.35), 0, Y0), arrow); break;
    }
  }
  return g;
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

export class LabScene {
  readonly canvas: HTMLCanvasElement; readonly controls: OrbitControls;
  private renderer: THREE.WebGLRenderer; private scene = new THREE.Scene(); private camera = new THREE.PerspectiveCamera(30, 1, 5, 3000);
  private items = new THREE.Group(); private field = new THREE.Group(); private marks = new THREE.Group(); private ghostBox = new THREE.Group(); private built = new Map<string, THREE.Group>();
  private plus = signTexture(true); private minus = signTexture(false); private signs: THREE.Sprite[] = []; private signBox = new THREE.Group();
  private hull: THREE.Mesh[] = []; private chosen?: string; private ray = new THREE.Raycaster(); private ro: ResizeObserver; private mode: 'top' | 'angle' = 'angle';
  private project?: LabProject; private solved?: Solved; private motion?: Motion; private arrows: { box: THREE.Group; shaft: THREE.Mesh; tip: THREE.Mesh }[] = []; private arrowBox = new THREE.Group(); private bitBox = new Map<string, THREE.InstancedMesh>(); private flightBox = new Map<string, { n: number; dot: THREE.Mesh; path?: THREE.Mesh }>(); private flashes: { o: THREE.Object3D; t: number }[] = []; private fieldSig = ''; private fieldTimer = 0; private last = performance.now(); private leafNow = new Map<string, number>();
  /** ყოველი კადრის შემდეგ: წარწერების ადგილის გასაახლებლად. */ onFrame?: (dt: number) => void;

  constructor(private host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true }); this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); this.renderer.shadowMap.enabled = true; this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.canvas = this.renderer.domElement; host.prepend(this.canvas); this.scene.background = new THREE.Color('#c4ccd0'); lights(this.scene, this.renderer);
    const top = mesh(new THREE.PlaneGeometry(2 * T.w, 2 * T.d).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: tableTop(), roughness: 0.75 }), 0, 0.02), slab = mesh(box(2 * T.w + 3, 3, 2 * T.d + 3), std('#8a5f3c', 0.6), 0, -1.52), floor = mesh(new THREE.PlaneGeometry(2000, 2000).rotateX(-Math.PI / 2), std('#93a2a6', 0.95), 0, -40); top.castShadow = floor.receiveShadow = false;
    this.scene.add(floor, slab, top, this.items, this.signBox, this.arrowBox, this.field, this.marks, this.ghostBox);
    this.controls = new OrbitControls(this.camera, this.canvas); Object.assign(this.controls, { enableDamping: true, dampingFactor: 0.12, maxPolarAngle: Math.PI / 2 - 0.05, minDistance: 30, maxDistance: 700 });
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(host); this.resize(); this.view('angle');
    this.renderer.setAnimationLoop(() => { const now = performance.now(), dt = Math.min(0.2, (now - this.last) / 1000); this.last = now; this.controls.update(); this.onFrame?.(dt); this.animate(dt); this.renderer.render(this.scene, this.camera); });
  }
  private framed = 1; private side = 0;
  /** მარჯვნივ დაკავებული ზოლის სიგანე პიქსელებში: მაგიდა დარჩენილ ადგილას თავსდება. */
  inset(px: number) { if (px === this.side) return; this.side = px; this.shift(); this.view(this.mode); }
  private shift() { const { clientWidth: w, clientHeight: h } = this.host; if (w && h) this.camera.setViewOffset(w, h, this.side / 2, 0, w, h); }
  get top() { return this.mode === 'top'; }
  view(v: 'top' | 'angle') {
    this.mode = v; this.framed = this.camera.aspect; const top = v === 'top', aspect = this.camera.aspect * (1 - this.side / Math.max(1, this.host.clientWidth)), k = Math.max(1, 1.62 / aspect); this.camera.fov = top ? 10 : 30; this.camera.updateProjectionMatrix(); this.controls.maxDistance = top ? 1600 : 700;
    // ერთადერთ ხელსაწყოს ახლოდან ვუყურებთ, რომ სკალა იკითხებოდეს
    const only = !top && this.project?.items.length === 1 && this.project.items[0].def === 'balance' ? this.project.items[0] : undefined;
    if (only) { this.controls.target.set(only.x, 13, only.z); this.camera.position.set(only.x, 13 + 62 * k, only.z + 58 * k); }
    else { this.controls.target.set(0, top ? Y0 : 4, top ? 0 : 2); this.camera.position.set(0, top ? Y0 + 440 * k : 4 + 105 * k, top ? 0.1 : 2 + 112 * k); }
    this.controls.enableRotate = !top;
    this.controls.mouseButtons.LEFT = top ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE; this.controls.touches.ONE = top ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE; this.controls.screenSpacePanning = top; this.controls.update();
  }
  /** forces: ძალა თითოეულ საგანზე, ნიუტონებში. */
  set(p: LabProject, solved: Solved, motion: Motion, forces: Map<string, [number, number]>) {
    this.project = p; this.solved = solved; this.motion = motion; const keep = new Set(p.items.map((q) => q.uuid));
    for (const [id, o] of this.built) if (!keep.has(id)) { o.removeFromParent(); dispose(o); this.built.delete(id); this.leafNow.delete(id); }
    for (const q of p.items) {
      let o = this.built.get(q.uuid); if (!o) { o = makeItem(q); this.items.add(o); this.built.set(q.uuid, o); } o.position.set(q.x, 0, q.z); o.rotation.y = (-q.rot * Math.PI) / 180;
      if (o.userData.finger) o.userData.finger.visible = !!q.ground; if (o.userData.head) o.userData.head.rotation.y = -((q.head ?? 0) * Math.PI) / 180;
      if (o.userData.arrow) { const [ex, ez] = fieldAt(solved.sources, q.x / 100, q.z / 100), e = Math.hypot(ex, ez); o.userData.arrow(e < 50 ? 0 : Math.min(16, 3 + 3.2 * Math.log10(1 + e / 800) * 2), Math.atan2(ez, ex) - (q.rot * Math.PI) / 180); }
    }
    this.markers(); this.charges(); this.layers(); this.pushes(forces); this.select(this.chosen);
  }
  private animate(dt: number) {
    const k = 1 - Math.exp(-dt * 7);
    for (const q of this.project?.items ?? []) { const o = this.built.get(q.uuid); if (!o) continue; if (o.userData.leaf) o.userData.leaf(leafAngle(this.solved?.leaves.get(q.uuid) ?? 0), k); if (o.userData.arm) o.userData.arm.rotation.y = ((this.motion?.arms[q.uuid]?.angle ?? restAngle) * Math.PI) / 180; if (o.userData.bob) { const w = this.motion?.swings[q.uuid], a = (q.rot * Math.PI) / 180, x = w?.x ?? 0, z = w?.z ?? 0; o.userData.bob(x * Math.cos(a) + z * Math.sin(a), -x * Math.sin(a) + z * Math.cos(a)); } }
    this.papers(); this.particles(); for (const f of this.flashes) { f.t -= dt; if (f.t <= 0) { f.o.removeFromParent(); dispose(f.o); } } this.flashes = this.flashes.filter((f) => f.t > 0);
  }
  /** ძალის ისრები. სიგრძე ლოგარითმულია, რომ სუსტი და ძლიერი ძალა ერთდროულად ჩანდეს; ზუსტი რიცხვი წარწერაშია. */
  private pushes(forces: Map<string, [number, number]>) {
    let n = 0; if (this.project!.layers.forces) for (const q of this.project!.items) {
      const f = forces.get(q.uuid), mn = f ? Math.hypot(...f) * 1000 : 0; if (!f || mn < 0.005) continue; let a = this.arrows[n]; if (!a) { const m = new THREE.MeshBasicMaterial({ color: FORCE, toneMapped: false }), shaft = mesh(cyl(0.3, 1), m), tip = mesh(new THREE.ConeGeometry(0.85, 1.9, 24), m), box = new THREE.Group(); shaft.rotation.z = tip.rotation.z = -Math.PI / 2; shaft.castShadow = tip.castShadow = shaft.receiveShadow = tip.receiveShadow = false; box.add(shaft, tip); a = { box, shaft, tip }; this.arrows.push(a); this.arrowBox.add(box); }
      const long = 2.4 + 5 * Math.log10(1 + mn / 0.05), w = this.motion?.swings[q.uuid], off = q.def === 'ball' ? S.ball : q.def === 'electroscope' ? S.knob : q.def === 'pendulum' ? S.hung : 0.6, rod = isRod(q) ? 12 : 0, c = Math.cos((q.rot * Math.PI) / 180), d = Math.sin((q.rot * Math.PI) / 180); a.shaft.scale.y = long - 1.5; a.shaft.position.x = off + (long - 1.5) / 2; a.tip.position.x = off + long - 0.95; a.box.position.set(q.x + (w?.x ?? 0) - rod * c, Y0 + (q.def === 'plate' || q.def === 'metal' ? 3.5 : 0.1), q.z + (w?.z ?? 0) - rod * d); a.box.rotation.y = -Math.atan2(f[1], f[0]); a.box.visible = true; n++;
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
  flash(a: [number, number], b: [number, number]) {
    const g = new THREE.Group(), n = 9, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, pts = Array.from({ length: n + 1 }, (_, i) => { const k = i / n, j = i && i < n ? (Math.random() - 0.5) * Math.min(1.2, l * 0.35) : 0; return new THREE.Vector3(a[0] + (b[0] - a[0]) * k - ((b[1] - a[1]) / l) * j, Y0 + (i && i < n ? (Math.random() - 0.5) * 0.8 : 0), a[1] + (b[1] - a[1]) * k + ((b[0] - a[0]) / l) * j); });
    for (const [r, color, opacity] of [[0.34, '#8fb6ff', 0.45], [0.13, '#ffffff', 1]] as const) for (let i = 1; i <= n; i++) { const v = pts[i].clone().sub(pts[i - 1]), o = mesh(cyl(r, v.length() + r, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, toneMapped: false, depthTest: false })); o.renderOrder = 9; o.castShadow = false; o.position.copy(pts[i - 1]).addScaledVector(v, 0.5); o.quaternion.setFromUnitVectors(UP, v.normalize()); g.add(o); }
    const light = new THREE.PointLight('#a9c6ff', 6000, 60); light.position.copy(pts[4]).setY(Y0 + 3); g.add(light); this.scene.add(g); this.flashes.push({ o: g, t: 0.28 });
  }
  /** მუხტის ნიშნები. ლითონის ბურთულაზე ისინი ზედაპირულ სიმკვრივეს მიჰყვება, ამიტომ გადანაწილებაც ჩანს. */
  private charges() {
    let n = 0; const p = this.project!, solved = this.solved!; const put = (x: number, y: number, z: number, positive: boolean, size: number) => { let s = this.signs[n]; if (!s) { s = new THREE.Sprite(new THREE.SpriteMaterial({ depthTest: true, transparent: true, toneMapped: false })); this.signs.push(s); this.signBox.add(s); } const map = positive ? this.plus : this.minus, m = s.material as THREE.SpriteMaterial; if (m.map !== map) { m.map = map; m.needsUpdate = true; } s.visible = true; s.position.set(x, y, z); s.scale.setScalar(size); n++; };
    if (p.layers.signs) {
      const sphere = (s: Source, r: number) => { const area = 4 * Math.PI * r * r, m = r > 1.2 ? 12 : 8; for (let i = 0; i < m; i++) { const a = (i / m) * 2 * Math.PI, c = Math.cos(a), d = Math.sin(a), sigma = (s.q * 1e9) / area + (3 * (s.ex * c + s.ez * d) * 8.854e-12 * 1e9) / 1e4, size = Math.min(1.35, 0.55 + Math.abs(sigma) * 0.55) * (r > 1.2 ? 1 : 0.7); if (Math.abs(sigma) > 0.045) put(s.x * 100 + c * (r + 0.35), Y0 + 0.5, s.z * 100 + d * (r + 0.35), sigma > 0, size); } };
      for (const q of p.items) {
        const own = solved.sources.filter((s) => s.owner === q.uuid || s.owner === `${q.uuid}*`);
        if (q.def === 'ball') sphere(own[0], S.ball); else if (q.def === 'pendulum') sphere(own[0], S.hung);
        // ფირფიტაზე ნიშნის ზომა ზოლის მუხტს მიჰყვება, ამიტომ გადანაწილება ჩანს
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
    const { lines, levels, map, density, strength } = this.project!.layers, sig = JSON.stringify([lines, levels, map, density, strength, lines || levels || map ? this.solved!.sources.map((s) => [s.x.toFixed(4), s.z.toFixed(4), (s.q * 1e9).toFixed(2)]) : 0]);
    if (sig === this.fieldSig) return; this.fieldSig = sig; if (!lines && !levels && !map) { clearTimeout(this.fieldTimer); this.fieldTimer = 0; dispose(this.field); this.field.clear(); return; }
    if (!this.fieldTimer) this.fieldTimer = window.setTimeout(() => { this.fieldTimer = 0; this.paint(); }, this.field.children.length ? 45 : 0);
  }
  private paint() {
    const { lines, levels, map, density, strength } = this.project!.layers, list = this.solved!.sources; dispose(this.field); this.field.clear(); const grid = levels || map ? potentialGrid(list) : undefined, steps = grid ? levelSet(grid) : [];
    if (map && grid && steps.length) {
      const c = document.createElement('canvas'); c.width = grid.nx; c.height = grid.nz; const g = c.getContext('2d')!, img = g.createImageData(grid.nx, grid.nz), top = steps[steps.length - 1]; for (let i = 0; i < grid.v.length; i++) img.data.set(tint(grid.v[i], top), i * 4); g.putImageData(img, 0, 0);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * T.w, 2 * T.d).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false, opacity: strength })); m.position.y = this.mode === 'top' ? Y0 - 0.1 : 0.12; m.renderOrder = 1; this.field.add(m);
    }
    if (levels && grid) { for (const sign of [1, -1]) { const seg = steps.filter((v) => v * sign > 0).flatMap((v) => contour(grid, v)); if (seg.length) this.field.add(ribbon(seg, sign > 0 ? '#b3231f' : '#1f4f94', 0.13, Y0 + 0.02, 3)); } const zero = contour(grid, 0); if (zero.length && steps.length) this.field.add(ribbon(zero, '#5b6a64', 0.13, Y0 + 0.02, 3)); }
    if (lines) {
      const all = fieldLines(list, density), seg: number[] = [], tips: number[] = [], inside = (x: number, z: number) => Math.abs(x) <= T.w && Math.abs(z) <= T.d;
      for (const l of all) { for (let i = 2; i < l.length; i += 2) { const [a, b] = l[i - 2], [c, d] = l[i]; if (inside(a, b) && inside(c, d)) seg.push(a, b, c, d); } for (const k of l.length > 90 ? [0.3, 0.72] : [0.5]) { const i = Math.max(1, Math.floor(l.length * k)), [a, b] = l[i - 1], [c, d] = l[i], n = Math.hypot(c - a, d - b) || 1, ux = (c - a) / n, uz = (d - b) / n; if (inside(c, d)) tips.push(c + ux * 0.95, Y0 + 0.06, d + uz * 0.95, c - ux * 0.75 - uz * 0.62, Y0 + 0.06, d - uz * 0.75 + ux * 0.62, c - ux * 0.75 + uz * 0.62, Y0 + 0.06, d - uz * 0.75 - ux * 0.62); } }
      if (seg.length) this.field.add(ribbon(seg, '#17231f', 0.11, Y0 + 0.05, 4)); if (tips.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tips, 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#17231f', side: THREE.DoubleSide, toneMapped: false })); m.renderOrder = 4; this.field.add(m); }
    }
  }
  /** ეკვიპოტენციალის საფეხური, V: წარწერისთვის. */
  step(): number | undefined { if (!this.solved || !this.project?.layers.levels) return undefined; const s = levelSet(potentialGrid(this.solved.sources, 2)); return s.length ? s[s.length - 1] / 10 : undefined; }

  select(uuid?: string) { this.chosen = uuid; for (const h of this.hull) h.removeFromParent(); (this.hull[0]?.material as THREE.Material | undefined)?.dispose(); const o = uuid ? this.built.get(uuid) : undefined; this.hull = o ? outline(o, this.project?.items.find((q) => q.uuid === uuid)?.def === 'balance' ? 0.13 : 0.3) : []; }
  private ghostKey = '';
  ghost(q?: LabItem, ok = true) {
    const key = q ? `${q.def}${ok}` : ''; if (key !== this.ghostKey) { this.ghostKey = key; dispose(this.ghostBox); this.ghostBox.clear(); if (q) { const g = makeItem(q); g.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = false; const m = o.material as THREE.MeshStandardMaterial; m.transparent = true; m.opacity = Math.min(m.opacity, 0.55); if (!ok) { m.map = null; m.color.set('#e02d20'); } } }); this.ghostBox.add(g); } }
    if (q) { this.ghostBox.position.set(q.x, 0, q.z); this.ghostBox.rotation.y = (-q.rot * Math.PI) / 180; }
  }
  private aim(x: number, y: number) { const b = this.canvas.getBoundingClientRect(); this.ray.setFromCamera(new THREE.Vector2(((x - b.left) / b.width) * 2 - 1, 1 - ((y - b.top) / b.height) * 2), this.camera); }
  inside(x: number, y: number) { return document.elementFromPoint(x, y) === this.canvas; }
  /** წერტილი მოცემულ სიმაღლეზე, სმ. */
  pointAt(x: number, y: number, height = Y0): [number, number] | undefined { this.aim(x, y); const q = this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -height), new THREE.Vector3()); return q ? [q.x, q.z] : undefined; }
  /** საგანი კურსორთან და სიმაღლე, რომელზეც ის დავიჭირეთ. */
  hit(x: number, y: number): { id: string; height: number } | undefined {
    this.aim(x, y); const h = this.ray.intersectObjects(this.items.children, true)[0]; let o: THREE.Object3D | null = h?.object ?? null; while (o && !o.userData.uuid) o = o.parent; return o ? { id: o.userData.uuid, height: Math.max(0, h.point.y) } : undefined;
  }
  /** წერტილის ადგილი ეკრანზე, კანვასის კუთხიდან პიქსელებში. */
  screen(x: number, y: number, z: number): [number, number] { const v = new THREE.Vector3(x, y, z).project(this.camera); return [((v.x + 1) / 2) * this.host.clientWidth, ((1 - v.y) / 2) * this.host.clientHeight]; }
  private resize() { const { clientWidth: w, clientHeight: h } = this.host; if (!w || !h) return; const changed = w / h < this.framed - 0.12 || w / h > this.framed * 1.7; this.renderer.setSize(w, h); this.camera.aspect = w / h; this.shift(); this.camera.updateProjectionMatrix(); if (changed) this.view(this.mode); }
  dispose() { clearTimeout(this.fieldTimer); this.renderer.setAnimationLoop(null); this.ro.disconnect(); this.controls.dispose(); dispose(this.scene); this.plus.dispose(); this.minus.dispose(); this.renderer.dispose(); this.renderer.forceContextLoss(); this.canvas.remove(); }
}
/** ქაღალდის ნაგლეჯები ერთი თეფშისთვის. */
function paperMesh(n: number) { const o = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.35, 0.95).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9, side: THREE.DoubleSide }), n); o.castShadow = true; o.frustumCulled = false; const c = ['#ffffff', '#fbe3a4', '#bfe0f7', '#f7c6c0']; for (let i = 0; i < n; i++) o.setColorAt(i, new THREE.Color(c[i % 4])); return o; }
export const labelHeight: Record<LabDef, number> = { metal: Y0 + 7, pendulum: Y0 + 2.2, bits: TRAY + 2, particle: Y0 + 2, ball: Y0 + 3, plate: Y0 + 7, ebonite: Y0 + 2, glass: Y0 + 2, wool: Y0 + 2.5, silk: Y0 + 2.5, electroscope: Y0 + 2.8, balance: 32.5, sensor: Y0 + 2 };

let cache: Record<string, string> | undefined;
/** პანელის სურათები იმავე 3D მოდელებიდან მზადდება. */
export function labThumbnails(): Record<string, string> {
  if (cache) return cache; const out: Record<string, string> = {};
  try {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(168, 120); r.toneMapping = THREE.ACESFilmicToneMapping; const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1.4, 1, 1000); lights(scene, r);
    for (const d of Object.keys(labItems) as LabDef[]) { const g = makeItem({ uuid: d, def: d }); g.userData.arrow?.(7, 0.3); g.userData.leaf?.(28, 1); if (g.userData.arm) g.userData.arm.rotation.y = 0.7; scene.add(g); let extra: THREE.Object3D | undefined; if (d === 'bits') { extra = paperMesh(16); const at = new THREE.Object3D(); newBits({ uuid: '', def: d, x: 0, z: 0, rot: 0, q: 0 }).forEach((k, i) => { at.position.set(k.x, k.y + 0.1, k.z); at.rotation.y = i * 1.7; at.updateMatrix(); (extra as THREE.InstancedMesh).setMatrixAt(i, at.matrix); }); scene.add(extra); } const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()).length(); cam.position.copy(c).add(new THREE.Vector3(-0.3, 0.5, 1).normalize().multiplyScalar(s * 2.05)); cam.lookAt(c); r.render(scene, cam); out[d] = r.domElement.toDataURL(); g.removeFromParent(); dispose(g); if (extra) { extra.removeFromParent(); dispose(extra); } }
    r.dispose(); r.forceContextLoss();
  } catch { /* WebGL-ის გარეშე პანელი ტექსტით რჩება */ }
  return (cache = out);
}
