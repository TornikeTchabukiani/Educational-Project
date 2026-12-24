import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { COLS, PITCH as P, holeOf, holes, nearestHole, stripHoles, type Hole } from '../model/board';
import { defOf, defaults, library } from '../model/library';
import type { Meter, Project } from '../model/types';
import { H, char, dispose, makeJumper, makePart } from './parts';

const W = 82.5, D = 54.5;
const std = (color: string, roughness = 0.6) => new THREE.MeshStandardMaterial({ color, roughness });

function printed() {
  const c = document.createElement('canvas'); c.width = 2475; c.height = 1635;
  const g = c.getContext('2d')!, k = 30, px = (x: number) => (x + W / 2) * k, pz = (z: number) => (z + D / 2) * k;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#4b493f'; g.font = '600 42px sans-serif';
  for (const row of 'abcdefghij') for (const s of [-1, 1]) g.fillText(row, px(s * 15.6 * P), pz(holeOf(`${row}1`).z));
  for (let n = 1; n <= COLS; n += n === 1 ? 4 : 5) for (const row of ['a', 'j']) { const q = holeOf(`${row}${n}`); g.fillText(String(n), px(q.x), pz(q.z + (row === 'a' ? 2 : -2))); }
  for (const [row, off] of [['FP', 1.7], ['FN', -1.7], ['BP', 1.7], ['BN', -1.7]] as const) {
    const z = holeOf(`${row}1`).z; g.fillStyle = row[1] === 'P' ? '#c62f2f' : '#2b5c9e'; g.fillRect(px(-37), pz(z + off) - 4, 74 * k, 8);
    g.font = '700 58px sans-serif'; for (const s of [-1, 1]) g.fillText(row[1] === 'P' ? '+' : '−', px(s * 39.3), pz(z));
  }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = H + 0.02;
  return m;
}
function makeBoard() {
  const g = new THREE.Group(), body = std('#f4f1e8', 0.55), half = (D - 3.2) / 2;
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(W, H, half), body); b.position.set(0, H / 2, s * (1.6 + half / 2)); b.receiveShadow = b.castShadow = true; g.add(b); }
  const mid = new THREE.Mesh(new THREE.BoxGeometry(W, H - 3, 3.2), body); mid.position.y = (H - 3) / 2; g.add(mid);
  const inst = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.15, 1.15).rotateX(-Math.PI / 2), std('#2a2926', 0.9), holes.length);
  holes.forEach((h, i) => inst.setMatrixAt(i, new THREE.Matrix4().setPosition(h.x, H + 0.03, h.z)));
  g.add(inst, printed());
  return g;
}
function lights(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
  const env = new THREE.PMREMGenerator(renderer);
  scene.environment = env.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.4; env.dispose();
  const sun = new THREE.DirectionalLight('#fff6e6', 1.9); sun.position.set(-45, 120, 55); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 10, far: 300 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
  scene.add(sun);
}

export interface Pick { hole?: Hole; uuid?: string }

export class BoardScene {
  readonly canvas: HTMLCanvasElement;
  readonly controls: OrbitControls;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 1, 2000);
  private items = new THREE.Group();
  private overlay = new THREE.Group();
  private ghostBox = new THREE.Group();
  private probes = new THREE.Group();
  private built = new Map<string, { sig: string; obj: THREE.Group }>();
  private outline?: THREE.Box3Helper;
  private ray = new THREE.Raycaster();
  private ro: ResizeObserver;
  private mode: 'angle' | 'top' = 'top';
  private ghostSig = '';
  private hintSig = '';

  constructor(private host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); this.renderer.shadowMap.enabled = true; this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.canvas = this.renderer.domElement; host.prepend(this.canvas);
    this.scene.background = new THREE.Color('#b9c8c2'); lights(this.scene, this.renderer);
    const table = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), std('#6f8a80', 0.95)); table.receiveShadow = true;
    this.scene.add(table, makeBoard(), this.items, this.overlay, this.ghostBox, this.probes);
    this.controls = new OrbitControls(this.camera, this.canvas);
    Object.assign(this.controls, { enableDamping: true, dampingFactor: 0.12, maxPolarAngle: Math.PI / 2 - 0.03, minDistance: 30, maxDistance: 500 });
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(host); this.resize(); this.view('top');
    this.renderer.setAnimationLoop(() => { this.controls.update(); this.renderer.render(this.scene, this.camera); });
  }

  view(v: 'angle' | 'top') {
    this.mode = v;
    const { aspect } = this.camera, d = Math.max(1, 1.75 / aspect);
    this.controls.target.set(-7, 4, v === 'top' ? 0 : 2);
    this.camera.position.set(-7 + (v === 'top' ? 0 : -14 * d), v === 'top' ? 4 + 122 * d : 86 * d, v === 'top' ? 0.1 : 98 * d);
    const top = v === 'top';
    this.controls.enableRotate = !top;
    this.controls.mouseButtons.LEFT = top ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
    this.controls.touches.ONE = top ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
    this.controls.screenSpacePanning = top; this.controls.update();
  }

  setProject(p: Project) {
    const want = new Map<string, { sig: string; make: () => THREE.Group }>();
    for (const q of p.parts) want.set(q.uuid, { sig: JSON.stringify([q.def, q.params, q.board]), make: () => makePart(q) });
    for (const j of p.jumpers) want.set(j.uuid, { sig: JSON.stringify(j), make: () => makeJumper(j) });
    for (const [id, b] of this.built) if (want.get(id)?.sig !== b.sig) { b.obj.removeFromParent(); dispose(b.obj); this.built.delete(id); }
    for (const [id, w] of want) if (!this.built.has(id)) { const obj = w.make(); this.items.add(obj); this.built.set(id, { sig: w.sig, obj }); }
    for (const q of p.parts) this.built.get(q.uuid)!.obj.userData.control?.(q.control ?? defOf(q.def).control?.default ?? 0);
    this.setMeter(p.meter);
  }
  glow(uuid: string, x: number) { this.built.get(uuid)?.obj.userData.glow?.(x); }
  burn(uuid: string) { const b = this.built.get(uuid); if (b && !b.sig.startsWith('!')) { b.obj.userData.glow?.(0); char(b.obj); b.sig = `!${b.sig}`; } }

  select(uuid?: string) {
    this.outline?.removeFromParent(); this.outline?.dispose(); this.outline = undefined;
    const b = uuid && this.built.get(uuid);
    if (!b) return;
    const box = new THREE.Box3();
    b.obj.updateWorldMatrix(true, true); b.obj.traverse((o) => { if (o instanceof THREE.Mesh) box.expandByObject(o); });
    box.min.y = Math.max(box.min.y, H);
    this.outline = new THREE.Box3Helper(box, new THREE.Color('#ff8a00')); this.outline.raycast = () => {}; this.scene.add(this.outline);
  }
  /** ერთმანეთთან შეერთებული ხვრელების მონიშვნა. */
  hint(hole?: string, handles: string[] = []) {
    const sig = `${hole}|${handles}`;
    if (sig === this.hintSig) return;
    this.hintSig = sig; dispose(this.overlay); this.overlay.clear();
    const disc = (id: string, r: number, color: string, y: number) => { const h = holeOf(id), m = new THREE.Mesh(new THREE.CircleGeometry(r, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true, opacity: 0.9 })); m.position.set(h.x, y, h.z); m.renderOrder = 5; this.overlay.add(m); };
    if (hole) { for (const h of stripHoles(hole)) disc(h.id, 0.75, '#37d08a', H + 0.06); disc(hole, 1.15, '#ff8a00', H + 0.08); }
    for (const id of handles) disc(id, 1.3, '#ff8a00', H + 0.1);
  }
  ghost(project?: Pick2, ok = true) {
    const sig = project ? JSON.stringify([project, ok]) : '';
    if (sig === this.ghostSig) return;
    this.ghostSig = sig; dispose(this.ghostBox); this.ghostBox.clear();
    if (!project) return;
    const g = 'def' in project ? makePart(project) : makeJumper(project);
    g.traverse((o) => { if (o instanceof THREE.Mesh) { o.castShadow = false; const m = o.material as THREE.MeshStandardMaterial; m.transparent = true; m.opacity = 0.6; if (!ok) { m.color.set('#e02d20'); m.map = null; } } });
    this.ghostBox.add(g);
  }
  setMeter(m?: Meter) {
    dispose(this.probes); this.probes.clear();
    for (const [hole, color] of [[m?.red, '#d8261c'], [m?.black, '#1a1c1f']] as const) if (hole) {
      const h = holeOf(hole), g = new THREE.Group(), s = color === '#1a1c1f' ? 1 : -1;
      const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.15, 7, 10), new THREE.MeshStandardMaterial({ color: '#d5d8da', metalness: 0.9, roughness: 0.25 })), grip = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 0.9, 17, 14), std(color, 0.4));
      tip.position.y = 2; grip.position.y = 13; tip.castShadow = grip.castShadow = true;
      g.add(tip, grip); g.position.set(h.x, H, h.z); g.rotation.set(0.45, 0, s * -0.35); this.probes.add(g);
    }
  }

  private aim(clientX: number, clientY: number) {
    const b = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((clientX - b.left) / b.width) * 2 - 1, 1 - ((clientY - b.top) / b.height) * 2), this.camera);
  }
  inside(x: number, y: number) { const b = this.canvas.getBoundingClientRect(); return x >= b.left && x <= b.right && y >= b.top && y <= b.bottom && document.elementFromPoint(x, y) === this.canvas; }
  holeAt(clientX: number, clientY: number, tolerance = 1.7): Hole | undefined {
    this.aim(clientX, clientY);
    const q = this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -H), new THREE.Vector3());
    return q ? nearestHole(q.x, q.z, tolerance) : undefined;
  }
  itemAt(clientX: number, clientY: number): string | undefined {
    this.aim(clientX, clientY);
    let o: THREE.Object3D | null = this.ray.intersectObjects(this.items.children, true)[0]?.object ?? null;
    while (o && !o.userData.uuid) o = o.parent;
    return o?.userData.uuid;
  }
  private resize() {
    const { clientWidth: w, clientHeight: h } = this.host; if (!w || !h) return;
    const changed = Math.abs(this.camera.aspect - w / h) > 0.15;
    this.renderer.setSize(w, h); this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    if (changed) this.view(this.mode);
  }
  dispose() {
    this.renderer.setAnimationLoop(null); this.ro.disconnect(); this.controls.dispose(); dispose(this.scene);
    this.renderer.dispose(); this.renderer.forceContextLoss(); this.canvas.remove();
  }
}
type Pick2 = Parameters<typeof makePart>[0] | Parameters<typeof makeJumper>[0];

/** პანელის სურათები იმავე 3D მოდელებიდან მზადდება. */
let cache: Record<string, string> | undefined;
export function thumbnails(): Record<string, string> {
  if (cache) return cache;
  const out: Record<string, string> = {};
  try {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(168, 120); r.toneMapping = THREE.ACESFilmicToneMapping;
    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1.4, 1, 1000); lights(scene, r);
    const boards: Record<string, Record<string, string[]>> = {
      supply: { '+': ['BP1', 'FP1'], '-': ['BN1', 'FN1'] }, potentiometer: { 1: ['c14'], W: ['c15'], 2: ['c16'] }, npn: { E: ['c14'], B: ['c15'], C: ['c16'] }, pnp: { E: ['c14'], B: ['c15'], C: ['c16'] }, nmos: { S: ['c14'], G: ['c15'], D: ['c16'] },
      switch: { 1: ['e15'], 2: ['f15'] }, button: { 1: ['e14', 'f14'], 2: ['e16', 'f16'] }, led: { A: ['c14'], K: ['c15'] }, 'capacitor-pol': { '+': ['c14'], '-': ['c15'] }, capacitor: { 1: ['c14'], 2: ['c16'] }, photoresistor: { 1: ['c14'], 2: ['c16'] }, diode: { A: ['c13'], K: ['c16'] },
    };
    for (const d of library.values()) {
      const g = makePart({ uuid: d.id, ref: '', def: d.id, params: defaults(d), board: boards[d.id] ?? { 1: ['c13'], 2: ['c17'] } });
      scene.add(g);
      const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()).length();
      cam.position.copy(c).add(new THREE.Vector3(-0.35, 0.75, 1).normalize().multiplyScalar(s * (d.id === 'supply' ? 1.7 : 2.05))); cam.lookAt(c);
      r.render(scene, cam); out[d.id] = r.domElement.toDataURL(); g.removeFromParent(); dispose(g);
    }
    r.dispose(); r.forceContextLoss();
  } catch { /* WebGL-ის გარეშე პანელი ტექსტით რჩება */ }
  return (cache = out);
}
