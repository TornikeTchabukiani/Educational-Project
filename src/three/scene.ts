import type { Snap } from '../feedback/shot';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { boards, HOME, LEFT, PITCH as P, holeOf, holesOn, isOn, nearestHole, placeAt, remoteSpot, rightOf, stripHoles, type Hole } from '../model/board';
import { clampPin } from '../engine/simulation';
import { defOf, defaults, isSource, library } from '../model/library';
import { boardView, onBoard } from '../model/connect';
import type { BoardSize, Instrument, Point, Project } from '../model/types';
import { makePod, podSpot } from './pod';
import { Clearance, H, char, dispose, makeJumper, makePart, outline, type Pose, type SupplyState } from './parts';

const std = (color: string, roughness = 0.6) => new THREE.MeshStandardMaterial({ color, roughness });

/** დაფის სიგანე და სიღრმე. მცირე დაფას კვების ზოლები არ აქვს, ამიტომ ვიწროა. */
const bulk = (s: BoardSize) => ({ W: rightOf(s) - LEFT, D: boards[s].rail ? 54.5 : 35, cx: (LEFT + rightOf(s)) / 2 });
function printed(size: BoardSize) {
  const { W, D, cx } = bulk(size), k = size === 'full' ? 24 : 30, u = k / 30, c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(D * k);
  const g = c.getContext('2d')!, px = (x: number) => (x - LEFT) * k, pz = (z: number) => (z + D / 2) * k;
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#4b493f'; g.font = `600 ${42 * u}px sans-serif`;
  for (const row of 'abcdefghij') for (const s of [-1, 1]) g.fillText(row, px(cx + s * (boards[size].cols / 2 + 0.6) * P), pz(holeOf(`${row}1`).z));
  for (let n = 1; n <= boards[size].cols; n += n === 1 ? 4 : 5) for (const row of ['a', 'j']) { const q = holeOf(`${row}${n}`); g.fillText(String(n), px(q.x), pz(q.z + (row === 'a' ? 2 : -2))); }
  if (boards[size].rail) for (const [row, off] of [['FP', -1.7], ['FN', 1.7], ['BP', -1.7], ['BN', 1.7]] as const) {
    const z = holeOf(`${row}1`).z; g.fillStyle = row[1] === 'P' ? '#c62f2f' : '#2b5c9e'; g.fillRect(px(LEFT + 4.25), pz(z + off) - 4 * u, (W - 8.5) * k, 8 * u);
    g.font = `700 ${58 * u}px sans-serif`; for (const s of [-1, 1]) g.fillText(row[1] === 'P' ? '+' : '−', px(cx + s * (W / 2 - 1.95)), pz(z));
  }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.6, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(cx, H + 0.02, 0);
  return m;
}
export function makeBoard(size: BoardSize) {
  const { W, D, cx } = bulk(size), holes = holesOn(size), g = new THREE.Group(), body = std('#f4f1e8', 0.55), half = (D - 3.2) / 2;
  for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.BoxGeometry(W, H, half), body); b.position.set(cx, H / 2, s * (1.6 + half / 2)); b.receiveShadow = b.castShadow = true; g.add(b); }
  const mid = new THREE.Mesh(new THREE.BoxGeometry(W, H - 3, 3.2), body); mid.position.set(cx, (H - 3) / 2, 0); g.add(mid);
  const inst = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.15, 1.15).rotateX(-Math.PI / 2), std('#2a2926', 0.9), holes.length);
  holes.forEach((h, i) => inst.setMatrixAt(i, new THREE.Matrix4().setPosition(h.x, H + 0.03, h.z)));
  g.add(inst, printed(size));
  return g;
}
export function lights(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
  const env = new THREE.PMREMGenerator(renderer);
  scene.environment = env.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.4; env.dispose();
  const sun = new THREE.DirectionalLight('#fff6e6', 1.9); sun.position.set(-45, 120, 55); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -75, right: 75, top: 75, bottom: -75, near: 10, far: 300 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
  scene.add(sun, sun.target); return sun;
}

export const channelColors = ['#f2c230', '#3cc8e8', '#e76bd0', '#7ddb62'];

export class BoardScene {
  readonly canvas: HTMLCanvasElement;
  /** დაფა ეკრანზე არ ჩანს: ხატვა შეჩერებულია, გამოთვლა კი გრძელდება. */
  idle = false;
  readonly controls: OrbitControls;
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(30, 1, 5, 4000);
  private items = new THREE.Group();
  private overlay = new THREE.Group();
  private ghostBox = new THREE.Group();
  private probes = new THREE.Group();
  private built = new Map<string, { sig: string; obj: THREE.Group }>();
  private hull: THREE.Mesh[] = [];
  private chosen?: string;
  private project?: Project;
  private ray = new THREE.Raycaster();
  private ro: ResizeObserver;
  private mode: Pose = 'top';
  private ghostSig = '';
  private noBox = new THREE.Group();
  private noSig = '';
  private hintSig = '';
  private lead = new THREE.Group();
  private leadSig = '';
  private sun: THREE.DirectionalLight;
  private size: BoardSize = 'half';
  private pod = false;
  private board = makeBoard('half');

  constructor(private host: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); this.renderer.shadowMap.enabled = true; this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.canvas = this.renderer.domElement; (this.canvas as Snap).snap = () => this.renderer.render(this.scene, this.camera); host.prepend(this.canvas);
    this.scene.background = new THREE.Color('#b9c8c2'); this.sun = lights(this.scene, this.renderer);
    const table = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000).rotateX(-Math.PI / 2), std('#6f8a80', 0.95)); table.receiveShadow = true;
    this.scene.add(table, this.board, this.items, this.overlay, this.ghostBox, this.probes, this.lead, this.noBox);
    this.controls = new OrbitControls(this.camera, this.canvas);
    Object.assign(this.controls, { enableDamping: true, dampingFactor: 0.12, maxPolarAngle: Math.PI / 2 - 0.03, minDistance: 30, maxDistance: 500 });
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(host); this.resize(); this.view('top');
    this.renderer.setAnimationLoop(() => { /* მხოლოდ სქემა თუ ჩანს, დამალული დაფა არ იხატება */ if (!host.clientWidth || this.idle) return; this.controls.update(); if (this.leadSig) { const k = 1 + 0.18 * Math.sin(performance.now() / 260); for (const o of this.lead.children) if (o.userData.ring) o.scale.set(k, 1, k); } this.renderer.render(this.scene, this.camera); });
  }

  view(v: Pose) {
    const turned = this.mode !== v, top = v === 'top'; this.mode = v;
    // ზედხედი თითქმის პარალელური პროექციაა, რომ მაღალი კომპონენტი ხვრელს არ ასცდეს
    // კადრში დაფაც ეტევა და მის გარშემო მდგომი ყველა მოწყობილობაც
    let [x0, x1, z0, z1] = [LEFT - 0.75, rightOf(this.size) + 0.75, -28, 28]; const devices = this.project?.parts.filter((q) => isSource(q.def)) ?? [];
    for (const [[x, z], d] of devices.length ? devices.map((q) => [q.at ?? HOME, q.def === 'cell-liion' ? 12 : 0] as const) : this.project?.parts.some((q) => q.def === 'nano') ? [] : [[HOME, 0] as const]) { x0 = Math.min(x0, x - 21); x1 = Math.max(x1, x + 21); z0 = Math.min(z0, z - 27 - d); z1 = Math.max(z1, z + 32 + d); }
    for (const q of this.project?.parts ?? []) if (defOf(q.def).remote && onBoard(q)) { const [x, z] = remoteSpot(q, this.size), long = q.def === 'sonar'; x0 = Math.min(x0, x - (long ? 16 : 42)); x1 = Math.max(x1, x + (long ? 226 : 42)); z0 = Math.min(z0, z - 42 - (top ? 16 : q.def === 'pump' ? 92 : long ? 34 : 66)); z1 = Math.max(z1, z + 40); } else if (q.def === 'oled' && onBoard(q)) z1 = Math.max(z1, 44);
    if (this.pod) z1 = Math.max(z1, 82);
    const { aspect } = this.camera, k = Math.max(1, (x1 - x0 + 17) / 79 / aspect, (z1 - z0 + 18) / (top ? 79 : 92)), cx = (x0 + x1) / 2, cz = z1 - z0 > 70 ? (z0 + z1) / 2 : 0;
    const reach = Math.max(75, (x1 - x0) / 2 + 12); this.sun.position.set(cx - 45, 120, 55); this.sun.target.position.set(cx, 0, 0); Object.assign(this.sun.shadow.camera, { left: -reach, right: reach, far: 200 + reach }); this.sun.shadow.camera.updateProjectionMatrix();
    this.camera.fov = top ? 8 : 30; this.camera.updateProjectionMatrix();
    this.controls.maxDistance = top ? 3000 : 900;
    this.controls.target.set(cx, top ? 4 : 12, top ? cz : cz + 2);
    this.camera.position.set(top ? cx : cx + 14 * k, top ? 4 + 565 * k : 12 + 92 * k, top ? cz + 0.1 : cz + 128 * k);
    this.controls.enableRotate = !top;
    this.controls.mouseButtons.LEFT = top ? THREE.MOUSE.PAN : THREE.MOUSE.ROTATE;
    this.controls.touches.ONE = top ? THREE.TOUCH.PAN : THREE.TOUCH.ROTATE;
    this.controls.screenSpacePanning = top; this.controls.update();
    if (turned && this.project) this.setProject(this.project);
  }

  /** ბოლოს გახსნილი წრედი: ახალზე კადრი თავიდან ეწყობა. */ private opened?: string;
  setProject(all: Project) {
    const p = boardView(all), size = all.size ?? 'half'; this.project = p;
    const pod = p.instruments.some((q) => q.kind === 'logic');
    if (size !== this.size) { this.board.removeFromParent(); dispose(this.board); this.size = size; this.board = makeBoard(size); this.scene.add(this.board); this.view(this.mode); }
    if (pod !== this.pod || all.uuid !== this.opened) { this.pod = pod; this.opened = all.uuid; this.view(this.mode); }
    const want = new Map<string, { sig: string; make: () => THREE.Group }>();
    for (const q of p.parts) want.set(q.uuid, { sig: JSON.stringify([this.mode, q.def, q.params, q.board, q.at, q.via, (isSource(q.def) || defOf(q.def).remote) && size]), make: () => makePart(q, this.mode, true, size) });
    // სადენი კორპუსსა და სხვა სადენს ზემოდან უვლის, ამიტომ მისი ფორმა მეზობლებზეც არის დამოკიდებული
    const around = JSON.stringify([this.mode, p.parts.map((q) => [q.def, q.params, q.board]), p.jumpers]); let clear: Clearance | undefined;
    for (const j of p.jumpers) want.set(j.uuid, { sig: `${j.uuid}${around}`, make: () => makeJumper(j, (clear ??= new Clearance(p.parts.flatMap((q) => this.built.get(q.uuid)?.obj ?? [])))) });
    for (const [id, b] of this.built) if (want.get(id)?.sig !== b.sig) { b.obj.removeFromParent(); dispose(b.obj); this.built.delete(id); }
    for (const [id, w] of want) if (!this.built.has(id)) { const obj = w.make(); this.items.add(obj); this.built.set(id, { sig: w.sig, obj }); }
    for (const q of p.parts) { const c = defOf(q.def).control; if (c) this.built.get(q.uuid)!.obj.userData.control?.(q.control ?? c.default); }
    this.setProbes(p.instruments); this.select(this.chosen);
  }
  /** სად იწყება მოწყობილობის სადენი; მოღუნვის წერტილის ჩასასმელად. */
  post(uuid: string, pin: string): Point | undefined { return this.built.get(uuid)?.obj.userData.posts?.[pin]; }
  control(uuid: string, x: number) { this.built.get(uuid)?.obj.userData.control?.(x); }
  display(uuid: string, s: SupplyState) { this.built.get(uuid)?.obj.userData.display?.(s); }
  /** დინამიკის მემბრანა და ბგერის ტალღები: სიძლიერე 0-დან 1-მდე, სიხშირე Hz-ებში. */
  sound(uuid: string, level: number, pitch: number) { this.built.get(uuid)?.obj.userData.sound?.(level, pitch); }
  glow(uuid: string, x: number) { this.built.get(uuid)?.obj.userData.glow?.(x); }
  /** მიკროკონტროლერის დაფის შუქდიოდები: L, PWR, RX, TX. */
  lamps(uuid: string, x: number[]) { this.built.get(uuid)?.obj.userData.lamps?.(x); }
  /** OLED ეკრანი: 128 × 64 ბიტი. */
  screen(uuid: string, bits: Uint8Array, glare: number) { this.built.get(uuid)?.obj.userData.screen?.(bits, glare); }
  segments(uuid: string, x: number[]) { this.built.get(uuid)?.obj.userData.segments?.(x); }
  burn(uuid: string) { const b = this.built.get(uuid); if (b && !b.sig.startsWith('!')) { b.obj.userData.glow?.(0); char(b.obj); b.sig = `!${b.sig}`; } }

  select(uuid?: string) {
    this.chosen = uuid;
    for (const h of this.hull) h.removeFromParent();
    (this.hull[0]?.material as THREE.Material | undefined)?.dispose();
    const b = uuid ? this.built.get(uuid) : undefined;
    this.hull = b ? outline(b.obj) : [];
  }
  /** ერთმანეთთან შეერთებული ხვრელების მონიშვნა. */
  hint(hole?: string, handles: string[] = [], bends: Point[] = []) {
    const sig = `${hole}|${handles}|${bends}`;
    if (sig === this.hintSig) return;
    this.hintSig = sig; dispose(this.overlay); this.overlay.clear();
    const disc = (id: string, r: number, color: string, y: number) => { const h = holeOf(id), m = new THREE.Mesh(new THREE.CircleGeometry(r, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true, opacity: 0.9 })); m.position.set(h.x, y, h.z); m.renderOrder = 5; this.overlay.add(m); };
    if (hole) { for (const h of stripHoles(hole)) if (isOn(h.id, this.size)) disc(h.id, 0.75, '#37d08a', H + 0.06); disc(hole, 1.15, '#ff8a00', H + 0.08); }
    for (const id of handles) disc(id, 1.3, '#ff8a00', H + 0.1);
    for (const [x, z] of bends) for (const [r, color] of [[1.7, '#ff8a00'], [1.05, '#fff']] as const) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true, toneMapped: false })); m.position.set(x, H + 3, z); m.renderOrder = r > 1.5 ? 6 : 7; this.overlay.add(m); }
  }
  /** მინიშნება: საიდან სად უნდა მივიდეს შემდეგი სადენი. თავად სადენს მომხმარებელი დებს. */
  guide(wire?: [string, string]) {
    const sig = wire?.join() ?? ''; if (sig === this.leadSig) return;
    this.leadSig = sig; dispose(this.lead); this.lead.clear(); if (!wire) return;
    const add = (g: THREE.BufferGeometry, color: string, order: number) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true, toneMapped: false, side: THREE.DoubleSide })); m.renderOrder = order; this.lead.add(m); return m; };
    const [a, b] = wire.map(holeOf), y = H + 1.5, len = Math.hypot(b.x - a.x, b.z - a.z), turn = -Math.atan2(b.z - a.z, b.x - a.x), n = Math.max(1, Math.round((len - 5) / 3.4));
    for (let i = 0; i < n && len > 5; i++) for (const [w, color, order] of [[1.5, '#fff', 8], [0.8, '#d6006c', 9]] as const) { const k = (2.5 + ((i + 0.5) * (len - 5)) / n) / len, m = add(new THREE.PlaneGeometry(Math.min(2.1, (len - 5) / n) + w - 0.8, w).rotateX(-Math.PI / 2), color, order); m.position.set(a.x + (b.x - a.x) * k, y, a.z + (b.z - a.z) * k); m.rotation.y = turn; }
    for (const h of [a, b]) for (const [r0, r1, color, order] of [[1.2, 2.5, '#fff', 8], [1.45, 2.25, '#d6006c', 9]] as const) { const m = add(new THREE.RingGeometry(r0, r1, 32).rotateX(-Math.PI / 2), color, order); m.position.set(h.x, y, h.z); m.userData.ring = true; }
  }
  /** ხვრელები, რომელთა გამოც კომპონენტი ვერ ჩაჯდა. */
  refuse(holes: string[] = []) {
    const sig = holes.join(); if (sig === this.noSig) return; this.noSig = sig; dispose(this.noBox); this.noBox.clear();
    for (const id of holes) { const h = holeOf(id); for (const [r0, r1, color, order] of [[1.1, 2.7, '#fff', 8], [1.35, 2.4, '#e02d20', 9]] as const) { const m = new THREE.Mesh(new THREE.RingGeometry(r0, r1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color, depthTest: false, transparent: true, toneMapped: false })); m.position.set(h.x, H + 1.5, h.z); m.renderOrder = order; this.noBox.add(m); } }
  }
  ghost(project?: Pick2, ok = true) {
    const sig = project ? JSON.stringify([project, ok]) : '';
    if (sig === this.ghostSig) return;
    this.ghostSig = sig; dispose(this.ghostBox); this.ghostBox.clear();
    if (!project) return;
    const g = 'def' in project ? makePart(project, this.mode, true, this.size) : makeJumper(project);
    g.traverse((o) => { if (o instanceof THREE.Mesh && !o.userData.mark) { o.castShadow = false; const m = o.material as THREE.MeshStandardMaterial; m.transparent = true; m.opacity = 0.6; if (!ok) { m.color.set('#e02d20'); m.map = null; } } });
    this.ghostBox.add(g);
  }
  /** შუპები: მულტიმეტრისა ნომრით, ოსცილოსკოპისა არხის ფერით. */
  setProbes(list: Instrument[]) {
    dispose(this.probes); this.probes.clear();
    let n = 0;
    for (const q of list) {
      if (q.kind === 'meter') { n++; this.probe(q.red, '#d8261c', String(n), 1); this.probe(q.black, '#1a1c1f', String(n), -1); }
      else if (q.kind === 'logic') this.probes.add(makePod(q, podSpot(q, this.project?.parts.flatMap((x) => (isSource(x.def) ? [x.at ?? HOME] : [])) ?? [])));
      else if (q.kind !== 'scope') { const t = q.kind === 'lcr' ? 'LC' : 'Sp'; this.probe(q.red, '#d8261c', t, 1); this.probe(q.black, '#1a1c1f', t, -1); }
      else q.channels.forEach((c, i) => {
        if (c.source === 'V') { this.probe(c.red, channelColors[i], `${i + 1}+`, 1); this.probe(c.black, channelColors[i], `${i + 1}−`, -1); }
        else { const part = this.project?.parts.find((x) => x.uuid === c.part); if (part) this.probe(part.board[clampPin(part)][0], channelColors[i], `${i + 1}A`, 1); }
      });
    }
  }
  private probe(hole: string | undefined, color: string, text: string, side: 1 | -1) {
    if (!hole) return;
    const h = holeOf(hole), g = new THREE.Group(), top = this.mode === 'top';
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.15, 5, 10), new THREE.MeshStandardMaterial({ color: '#d5d8da', metalness: 0.9, roughness: 0.25 })), grip = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 0.7, 9, 14), std(color, 0.4));
    tip.position.y = 2; grip.position.y = 8.6; tip.castShadow = grip.castShadow = true;
    const c = document.createElement('canvas'); c.width = 128; c.height = 96;
    const x = c.getContext('2d')!; x.fillStyle = color; x.beginPath(); x.roundRect(2, 2, 124, 92, 30); x.fill(); x.lineWidth = 6; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = color === '#1a1c1f' || color === '#d8261c' ? '#fff' : '#101614'; x.font = '700 62px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 64, 51);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, toneMapped: false })); tag.scale.set(4.4, 3.3, 1); tag.position.y = 13.6; tag.renderOrder = 6;
    g.add(tip, grip, tag); g.position.set(h.x, H, h.z);
    // ზედხედში შუპი დაფაზე წევს და წვერით ხვრელს უჩვენებს
    g.rotation.set(top ? 1.35 : 0.5, 0, 0); g.rotation.order = 'YXZ'; g.rotation.y = side * (top ? 0.62 : 0.5);
    this.probes.add(g);
  }

  private aim(clientX: number, clientY: number) {
    const b = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2(((clientX - b.left) / b.width) * 2 - 1, 1 - ((clientY - b.top) / b.height) * 2), this.camera);
  }
  inside(x: number, y: number) { const b = this.canvas.getBoundingClientRect(); return x >= b.left && x <= b.right && y >= b.top && y <= b.bottom && document.elementFromPoint(x, y) === this.canvas; }
  holeAt(clientX: number, clientY: number, tolerance = 1.7): Hole | undefined {
    this.aim(clientX, clientY);
    const q = this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -H), new THREE.Vector3());
    return q ? nearestHole(q.x, q.z, tolerance, this.size) : undefined;
  }
  /** წერტილი დაფის ზედაპირის ოდნავ ზემოთ, სადაც მოღუნული სადენი გადის. */
  pointAt(clientX: number, clientY: number): Point | undefined {
    this.aim(clientX, clientY);
    const q = this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -H - 3), new THREE.Vector3());
    return q ? [q.x, q.z] : undefined;
  }
  itemAt(clientX: number, clientY: number): string | undefined { return this.hitAt(clientX, clientY)?.id; }
  /** pin ივსება, როცა მოწყობილობის სადენს მოვხვდით და არა კორპუსს; key დაფის ღილაკია, pad კი მიკროკონტროლერის დაფის ფეხი კურსორთან. */
  hitAt(clientX: number, clientY: number): { id: string; pin?: string; key?: string; pad?: string; body?: boolean } | undefined {
    this.aim(clientX, clientY);
    const first = this.ray.intersectObjects(this.items.children, true)[0]; let o: THREE.Object3D | null = first?.object ?? null; const pin = o?.userData.pin as string | undefined, key = o?.userData.key as string | undefined, body = !!o?.userData.body;
    while (o && !o.userData.uuid) o = o.parent;
    return o ? { id: o.userData.uuid, pin, key, body, pad: o.userData.padAt?.(first.point) } : undefined;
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
      potentiometer: { 1: ['c14'], W: ['c15'], 2: ['c16'] }, npn: { E: ['c14'], B: ['c15'], C: ['c16'] }, pnp: { E: ['c14'], B: ['c15'], C: ['c16'] }, nmos: { S: ['c14'], G: ['c15'], D: ['c16'] },
      switch: { 1: ['e15'], 2: ['f15'] }, button: { 1: ['e14', 'f14'], 2: ['e16', 'f16'] }, led: { A: ['c14'], K: ['c15'] }, 'capacitor-pol': { '+': ['c14'], '-': ['c15'] }, capacitor: { 1: ['c14'], 2: ['c16'] }, photoresistor: { 1: ['c14'], 2: ['c16'] }, thermistor: { 1: ['c14'], 2: ['c16'] }, lamp: { 1: ['c13'], 2: ['c17'] }, photodiode: { A: ['c14'], K: ['c15'] }, microphone: { '+': ['c14'], '-': ['c15'] }, diode: { A: ['c13'], K: ['c16'] }, zener: { A: ['c13'], K: ['c16'] }, njfet: { D: ['c14'], S: ['c15'], G: ['c16'] }, ...Object.fromEntries(['opamp', 'comparator'].map((k) => [k, { OUT: ['e14'], 'IN-': ['e15'], 'IN+': ['e16'], 'V-': ['e17'], 'V+': ['f14'] }])), relay: { A1: ['e12'], C1: ['e15'], NC1: ['e17'], NO1: ['e19'], A2: ['f12'], C2: ['f15'], NC2: ['f17'], NO2: ['f19'] },
    };
    for (const d of library.values()) {
      // ლოგიკურ მიკროსქემებს პანელში სია აქვს და არა სურათები
      const nano = d.id === 'nano'; if (d.box && !nano) continue;
      r.setSize(nano ? 340 : 168, nano ? 170 : 120); cam.aspect = nano ? 2 : 1.4; cam.updateProjectionMatrix();
      const g = makePart({ uuid: d.id, ref: '', def: d.id, params: defaults(d), ...(nano ? { control: 0 } : {}), board: nano ? placeAt(d, holeOf('d8'), 0)! : d.place.kind === 'leads' || d.remote ? {} : boards[d.id] ?? (d.place.kind === 'rigid' ? placeAt(d, holeOf('b13'), 0) ?? placeAt(d, holeOf('e13'), 0) : undefined) ?? { 1: ['c13'], 2: ['c17'] } }, 'angle', false);
      scene.add(g);
      const b = new THREE.Box3().setFromObject(g), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3()).length();
      cam.position.copy(c).add(new THREE.Vector3(-0.35, d.id === 'supply' || d.id === 'generator' ? 0.3 : nano ? 1.5 : d.id === 'relay' || isSource(d.id) ? 1.1 : 0.75, 1).normalize().multiplyScalar(s * (nano ? 1.3 : isSource(d.id) ? 1.9 : 2.05))); cam.lookAt(c);
      r.render(scene, cam); out[d.id] = r.domElement.toDataURL(); g.removeFromParent(); dispose(g);
    }
    r.dispose(); r.forceContextLoss();
  } catch (e) { console.error(String((e as Error).stack)); /* WebGL-ის გარეშე პანელი ტექსტით რჩება */ }
  return (cache = out);
}
