import * as THREE from 'three';
import { dispose } from './parts';
import { ball, cyl, mesh, std } from './kit';

/* ხუთკუნჭულა: პატარა რობოტი, რომელიც მაგიდის თავზე დაფრინავს. ის ცალკე ფენაში იხატება და მისი ზომა
   ეკრანზე ყოველთვის ერთნაირია, ამიტომ არც ერთ ხედში არ იზრდება და საგნებს არ ეჩხირება. */
export type Mood = 'calm' | 'think' | 'joy' | 'wow' | 'sleep';
interface Look { shell: string; body: string; trim: string; screen: string; eye: string; lamp: string; light: string }
/** ფერები დღის მონაკვეთების მიხედვით. */
export const looks: Record<'dawn' | 'day' | 'evening' | 'night', Look> = {
  dawn: { shell: '#fff3e6', body: '#f29a76', trim: '#f7c65a', screen: '#4a2f3c', eye: '#ffd98a', lamp: '#ffb347', light: '#ffe9d2' },
  day: { shell: '#f7faf8', body: '#1f9d74', trim: '#f5b921', screen: '#143a42', eye: '#6ff0dc', lamp: '#f5b921', light: '#ffffff' },
  evening: { shell: '#f6ecf4', body: '#8a5cc2', trim: '#ff9a4d', screen: '#2d1f47', eye: '#ffb27a', lamp: '#ff7d5c', light: '#ffe0cf' },
  night: { shell: '#c9d6ee', body: '#34509a', trim: '#8fd3ff', screen: '#0d1633', eye: '#9fe4ff', lamp: '#bfe9ff', light: '#cfdcff' },
};
export const partOfDay = (h = new Date().getHours()): keyof typeof looks => (h >= 5 && h < 11 ? 'dawn' : h >= 11 && h < 17 ? 'day' : h >= 17 && h < 21 ? 'evening' : 'night');

/** რობოტის სხეული ცალკე იწყობა: ერთი და იგივე მოდელი მაგიდის თავზეც დაფრინავს და ხალიჩაზეც დადის. */
export interface Skin { shell: THREE.Material; body: THREE.Material; trim: THREE.Material; screen: THREE.Material; eye: THREE.Material; lamp: THREE.Material }
export function body(m: Skin, box: THREE.Object3D, arm = 0.92) {
  const head = new THREE.Group(), face = new THREE.Group(), antenna = new THREE.Group(), eyes: { o: THREE.Group; dot: THREE.Mesh; arc: THREE.Mesh }[] = [];
  // თავი: მომრგვალებული ყუთის მსგავსი ელიფსოიდი და მუქი ეკრანი
  const skull = mesh(ball(1), m.shell); skull.scale.set(1.16, 0.94, 0.9); const screen = mesh(ball(1), m.screen, 0, -0.02, 0.26); screen.scale.set(0.96, 0.66, 0.72); head.add(skull, screen);
  for (const s of [-1, 1]) { const ear = mesh(cyl(0.3, 0.26, 32), m.body, s * 1.17, 0, 0); ear.rotation.z = Math.PI / 2; const cap = mesh(cyl(0.17, 0.1, 24), m.trim, s * 1.34, 0, 0); cap.rotation.z = Math.PI / 2; head.add(ear, cap); }
  for (const s of [-1, 1]) { const o = new THREE.Group(), dot = new THREE.Mesh(capsule(0.115, 0.14), m.eye), arc = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.055, 12, 24, Math.PI), m.eye); arc.visible = false; o.position.set(s * 0.34, 0.03, 0); o.add(dot, arc); face.add(o); eyes.push({ o, dot, arc }); }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.032, 10, 24, Math.PI), m.eye); mouth.rotation.z = Math.PI; mouth.position.set(0, -0.2, 0); face.add(mouth); face.position.z = 0.95; head.add(face);
  const lamp = new THREE.Mesh(ball(0.15), m.lamp); lamp.position.y = 0.52; antenna.add(mesh(cyl(0.035, 0.45, 12), m.body, 0, 0.22), lamp); antenna.position.y = 0.9; head.add(antenna); head.position.y = 0.55;
  const belly = mesh(ball(0.62), m.body, 0, -0.86, 0); belly.scale.set(1, 1.02, 0.86); const button = mesh(cyl(0.15, 0.08, 28), m.trim, 0, -0.8, 0.53); button.rotation.x = Math.PI / 2 - 0.08;
  const hands = [-1, 1].map((s) => { const h = mesh(ball(0.2), m.shell, s * arm, -0.85, 0.12); h.scale.set(0.85, 1.1, 0.85); return h; });
  box.add(head, belly, button, ...hands); return { head, face, antenna, eyes, mouth, lamp, hands };
}
const capsule = (r: number, l: number) => new THREE.CapsuleGeometry(r, l, 8, 24);
export class Bot {
  readonly scene = new THREE.Scene(); private camera = new THREE.OrthographicCamera(0, 1, 0, -1, -400, 400);
  private box = new THREE.Group(); private head: THREE.Group; private face: THREE.Group; private hands: THREE.Mesh[]; private eyes: { o: THREE.Group; dot: THREE.Mesh; arc: THREE.Mesh }[]; private mouth: THREE.Mesh; private antenna: THREE.Group; private lamp: THREE.Mesh; private shade: THREE.Mesh;
  private mats = { shell: std('#fff', 0.35), body: std('#fff', 0.4), trim: std('#fff', 0.35), screen: new THREE.MeshPhysicalMaterial({ roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.12 }), eye: new THREE.MeshBasicMaterial({ toneMapped: false }), lamp: new THREE.MeshBasicMaterial({ toneMapped: false }) };
  private sky = new THREE.HemisphereLight('#ffffff', '#8b98a0', 1.7); private sun = new THREE.DirectionalLight('#ffffff', 2.3);
  private t = Math.random() * 9; private wink = 2; private look = ''; private still = matchMedia('(prefers-reduced-motion: reduce)').matches; private turn = { x: 0, y: 0 }; private hop = 0; private open = 1; private tilt = 0;
  /** ეკრანის წერტილი პიქსელებში. */ x = NaN; y = NaN; mood: Mood = 'calm'; visible = true; /** ზომა ეკრანზე: თავიდან ტანის ბოლომდე, პიქსელი. */ size = 74;
  /** საით იყურება: ეკრანის წერტილი. */ gaze?: [number, number];

  constructor() {
    this.sun.position.set(-60, 120, 160); this.scene.add(this.sky, this.sun, this.box);
    ({ head: this.head, face: this.face, antenna: this.antenna, eyes: this.eyes, mouth: this.mouth, lamp: this.lamp, hands: this.hands } = body(this.mats, this.box));
    this.shade = new THREE.Mesh(new THREE.CircleGeometry(0.55, 32), new THREE.MeshBasicMaterial({ color: '#17231f', transparent: true, opacity: 0.16, depthWrite: false })); this.shade.scale.y = 0.24; this.shade.position.set(0, -1.78, -1);
    this.box.add(this.shade); this.box.traverse((o) => { o.castShadow = o.receiveShadow = false; }); this.paint();
  }
  private paint(part = partOfDay()) { if (this.look === part) return; this.look = part; const l = looks[part]; for (const k of ['shell', 'body', 'trim', 'screen', 'eye', 'lamp'] as const) this.mats[k].color.set(l[k]); this.sun.color.set(l.light); }
  /** ტესტისა და ესკიზისთვის: სხვა საათის ფერები. */
  dress(part: keyof typeof looks) { this.paint(part); this.look = part; this.fixed = true; } private fixed = false;
  startle() { this.hop = 1; }
  /** ადგილს ნელა იცვლის. quick: საგანი მოუახლოვდა და გზა უნდა დაუთმოს. */
  move(x: number, y: number, dt: number, quick = false) { if (Number.isNaN(this.x) || this.still) { this.x = x; this.y = y; return; } const k = 1 - Math.exp(-dt * (quick ? 9 : 3.2)), dx = (x - this.x) * k; this.x += dx; this.y += (y - this.y) * k; this.tilt += (Math.max(-0.28, Math.min(0.28, -dx * 0.05)) - this.tilt) * Math.min(1, dt * 8); }
  update(dt: number) {
    this.t += dt; if (!this.fixed && Math.floor(this.t * 2) !== Math.floor((this.t - dt) * 2)) this.paint(); const { mood, t, still } = this, soft = (k: number) => 1 - Math.exp(-dt * k), sleep = mood === 'sleep';
    this.hop = Math.max(0, this.hop - dt * 1.6); const k = this.size / 3.1, bob = still ? 0 : Math.sin(t * (sleep ? 1 : 1.7)) * (sleep ? 0.03 : 0.07), jump = Math.sin(this.hop * Math.PI) * 0.45;
    this.box.scale.setScalar(k); this.box.position.set(this.x, -this.y + (bob + jump) * k, 0); this.shade.position.y = -1.78 - bob - jump; (this.shade.material as THREE.MeshBasicMaterial).opacity = 0.16 - 0.08 * jump;
    // მზერა: თავი ოდნავ ბრუნდება, თვალები კი უფრო მეტად
    const g = this.gaze, dx = g && !sleep ? g[0] - this.x : 0, dy = g && !sleep ? g[1] - this.y : 0, d = Math.hypot(dx, dy) || 1, far = Math.min(1, d / 160), up = mood === 'think' ? -0.5 : 0; this.turn.x += ((dx / d) * far - this.turn.x) * soft(5); this.turn.y += ((dy / d) * far + up - this.turn.y) * soft(5);
    this.head.rotation.set(this.turn.y * 0.3 + (sleep ? 0.24 : 0), this.turn.x * 0.36, this.tilt + (mood === 'think' ? 0.1 : 0) + (sleep ? 0.12 : 0)); this.box.rotation.y = this.turn.x * 0.16; this.face.position.set(this.turn.x * 0.05, -this.turn.y * 0.06, 0.95);
    this.wink -= dt; if (this.wink < -0.13) this.wink = 2.5 + Math.random() * 4; const shut = sleep ? 0.12 : this.wink < 0 ? 0.1 : mood === 'wow' || this.hop ? 1.35 : 1; this.open += (shut - this.open) * soft(28);
    const joy = mood === 'joy' && !this.hop; for (const e of this.eyes) { e.dot.visible = !joy; e.arc.visible = joy; e.dot.scale.set(mood === 'wow' || this.hop ? 1.25 : 1, this.open, 0.4); }
    const o = mood === 'wow' || !!this.hop; this.mouth.scale.set(o ? 0.55 : joy ? 1.25 : mood === 'think' || sleep ? 0.6 : 0.9, o ? 1.3 : joy ? 1.25 : mood === 'think' || sleep ? 0.25 : 0.7, 1);
    const wave = joy && !still ? Math.sin(t * 9) * 0.12 : 0; this.hands.forEach((h, i) => { const s = i ? 1 : -1, y = this.hop || joy ? -0.35 + wave * s : mood === 'think' && i ? -0.22 : -0.85 + (still ? 0 : Math.sin(t * 1.7 + i) * 0.04), x = mood === 'think' && i ? 0.62 : 0.92, z = mood === 'think' && i ? 0.85 : 0.12; h.position.x += (s * x - h.position.x) * soft(9); h.position.y += (y - h.position.y) * soft(9); h.position.z += (z - h.position.z) * soft(9); });
    this.antenna.rotation.z = -this.tilt * 1.6 + (still ? 0 : Math.sin(t * 2.3) * 0.05); this.lamp.scale.setScalar(sleep ? 0.8 : mood === 'think' && !still ? 1 + 0.22 * Math.sin(t * 5) : 1); this.mats.lamp.color.set(looks[this.look as 'day'].lamp).multiplyScalar(sleep ? 0.55 : 1);
  }
  /** სცენის თავზე ხატავს. */
  render(r: THREE.WebGLRenderer, w: number, h: number) { if (!this.visible || Number.isNaN(this.x)) return; Object.assign(this.camera, { left: 0, right: w, top: 0, bottom: -h }); this.camera.updateProjectionMatrix(); const auto = r.autoClear, shadows = r.shadowMap.autoUpdate; r.autoClear = false; r.shadowMap.autoUpdate = false; r.clearDepth(); r.render(this.scene, this.camera); r.autoClear = auto; r.shadowMap.autoUpdate = shadows; }
  dispose() { dispose(this.scene); }
}
