import * as THREE from 'three';
import { colorOf, kitOf, kits, seated, shift, wireKey, type Color } from '../lab/kit';
import { param } from '../lab/items';
import type { RigState } from '../lab/rigs';
import { labParts } from '../lab/parts';
import type { Kit, LabDef, LabItem } from '../lab/types';
import { mesh, std } from './kit';

/*
 * დანადგარის ნაწილები მაგიდაზე ცალ-ცალკე დგას. აქ ყოველი ნაწილი თავის ჯგუფში გადადის, კლემებს შორის სადენები იხატება
 * და მოძრაობა რბილდება. ხელსაწყოს ხატვა და ფიზიკა არ იცვლება.
 */
type V = THREE.Vector3;
const COLOR: Record<Color, string> = { red: '#cf2a20', black: '#1b1e21', blue: '#2463b5', grey: '#30363a', hose: '#c9b38a', green: '#1f7a57', yellow: '#e0a818' }, UP = new THREE.Vector3(0, 1, 0), R = 0.2;
interface Station { outer: THREE.Group; inner: THREE.Group; body: THREE.Group; axis: V; c: V; size: V; low: number; now: { x: number; y: number; z: number; a: number } }
/** კლემა: ადგილი და შტეკერის მიმართულება. */
interface End { at: V; out: V; bead?: number }
/** საიდან იწყება მოქნილი სადენი. */
const tip = (e: End) => e.at.clone().addScaledVector(e.out, e.bead ?? 1.5);
interface Rect { x0: number; x1: number; z0: number; z1: number }
export interface Hold { id: string; /** ხელით აღებული ნაწილი ბუდის ან ჭურჭლის თავზეა. */ over: boolean }

/** მართკუთხედს მონაკვეთი კვეთს თუ არა. */
const cuts = (r: Rect, ax: number, az: number, bx: number, bz: number) => { let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az; for (const [p, q] of [[-dx, ax - r.x0], [dx, r.x1 - ax], [-dz, az - r.z0], [dz, r.z1 - az]]) { if (Math.abs(p) < 1e-9) { if (q <= 0) return false; continue; } const t = q / p; if (p < 0) t0 = Math.max(t0, t); else t1 = Math.min(t1, t); } return t1 - t0 > 1e-6; };
/** უმოკლესი გზა მაგიდაზე, რომელიც ხელსაწყოებს გვერდს უვლის. */
export function detour(a: [number, number], b: [number, number], rects: Rect[], m = 1): [number, number][] {
  const wide = rects.map((r) => ({ x0: r.x0 - m, x1: r.x1 + m, z0: r.z0 - m, z1: r.z1 + m })), pts: [number, number][] = [a, b, ...wide.flatMap((r): [number, number][] => [[r.x0, r.z0], [r.x1, r.z0], [r.x0, r.z1], [r.x1, r.z1]])], n = pts.length, far = pts.map(() => Infinity), from = pts.map(() => -1), done = pts.map(() => false); far[0] = 0;
  const tight = rects.map((r) => ({ x0: r.x0 - m * 0.9, x1: r.x1 + m * 0.9, z0: r.z0 - m * 0.9, z1: r.z1 + m * 0.9 })), clear = (i: number, j: number) => tight.every((r) => { const own = i < 2 || j < 2 ? pts[i < 2 ? i : j] : undefined, inside = own && own[0] > r.x0 && own[0] < r.x1 && own[1] > r.z0 && own[1] < r.z1; return inside || !cuts(r, ...pts[i], ...pts[j]); });
  for (;;) { let u = -1; for (let i = 0; i < n; i++) if (!done[i] && far[i] < Infinity && (u < 0 || far[i] < far[u])) u = i; if (u < 0 || u === 1) break; done[u] = true; for (let v = 0; v < n; v++) if (!done[v]) { const d = far[u] + Math.hypot(pts[u][0] - pts[v][0], pts[u][1] - pts[v][1]); if (d < far[v] - 1e-9 && clear(u, v)) { far[v] = d; from[v] = u; } } }
  if (far[1] === Infinity) return [a, b]; const out: [number, number][] = []; for (let i = 1; i >= 0; i = from[i]) out.unshift(pts[i]); return out;
}

/** სადენის მრუდი, რომელიც მაგიდის ზედაპირს ქვემოთ არ სცდება. */
const laid = (pts: V[]) => { const n = pts.length * 8, list = new THREE.CatmullRomCurve3(pts, false, 'centripetal').getPoints(n); for (const p of list) p.y = Math.max(R + 0.03, p.y); return new THREE.CatmullRomCurve3(list, false, 'centripetal'); };

export class Stage {
  readonly parts = new Map<string, Station>(); private cables = new Map<string, { o: THREE.Group; sig: string }>(); private rings = new Map<string, THREE.Group>(); private first = true;
  private floor: number; private state: RigState = {}; private val = (_: string) => 0; hold?: Hold; /** სადენი, რომელსაც მოსწავლე ახლა აერთებს. */ rubber?: { from: string; to: V; term?: string }; /** კლემა კურსორის ქვეშ. */ hot?: string; private loose?: { o: THREE.Group; sig: string };
  private stream?: THREE.Mesh; private flow?: { id: string; into: string; t: number; color: string }; private kit: Kit;

  constructor(private def: LabDef, private g: THREE.Group) {
    const all = labParts[def]!, tagged: THREE.Object3D[] = [], walk = (o: THREE.Object3D) => { for (const k of o.children) { if (k.userData.part) tagged.push(k); walk(k); } }; walk(g); g.updateMatrixWorld(true); const back = g.matrixWorld.clone().invert(), frames = new Map<string, THREE.Group>(); this.kit = kitOf({ def }); this.val = (key) => param({ def }, key); this.floor = kits[def]?.floor ?? 0;
    for (const id of Object.keys(all)) { const outer = new THREE.Group(), inner = new THREE.Group(), body = new THREE.Group(); outer.userData.part = id; outer.add(inner); inner.add(body); g.add(outer); this.parts.set(id, { outer, inner, body, axis: all[id].lay === 'x' ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1), c: new THREE.Vector3(), size: new THREE.Vector3(), low: 0, now: { x: 0, y: 0, z: 0, a: 0 } }); }
    // ნაწილი საკუთარ ჯგუფში ისე გადადის, რომ მისი ადგილი და მოძრაობის გამოთვლა უცვლელი დარჩეს
    for (const o of tagged) { const st = this.parts.get(o.userData.part)!, p = o.parent!; if (p.userData.part === o.userData.part) continue; if (p === g) { st.body.add(o); continue; } const key = `${o.userData.part}|${p.uuid}`; let f = frames.get(key); if (!f) { f = new THREE.Group(); back.clone().multiply(p.matrixWorld).decompose(f.position, f.quaternion, f.scale); st.body.add(f); frames.set(key, f); } f.add(o); }
    g.updateMatrixWorld(true);
    for (const [, s] of this.parts) { const b = new THREE.Box3(), one = new THREE.Box3(); s.inner.traverse((o) => { if (o instanceof THREE.Mesh && !o.userData.mark) { o.geometry.computeBoundingBox(); b.union(one.copy(o.geometry.boundingBox!).applyMatrix4(back.clone().multiply(o.matrixWorld))); } }); if (b.isEmpty()) continue; b.getCenter(s.c); b.getSize(s.size); s.low = b.min.y; s.body.position.copy(s.c).negate(); s.inner.position.copy(s.c); }
    for (const [id, t] of Object.entries(kits[def]?.terms ?? {})) { const o = new THREE.Group(), ring = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.13, 10, 36), new THREE.MeshBasicMaterial({ color: '#ff8a00', toneMapped: false })), ball = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 10), new THREE.MeshBasicMaterial()); ring.raycast = () => {}; ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...t.out)); ring.userData.mark = true; ball.visible = false; ball.userData.term = id; ball.userData.part = t.part; ball.userData.mark = true; ring.visible = false; o.userData.part = t.part; o.add(ring, ball); g.add(o); this.rings.set(id, o); }
  }
  /** რა ადგილს იკავებს თითოეული ნაწილი: რობოტი და მისი ღრუბელი ამ წერტილებს გვერდს უვლის. */
  spread(): [number, number, number][] { return [...this.parts].flatMap(([id, s]) => { if (labParts[this.def]![id].ghost || !this.has(id)) return []; const x = s.c.x + s.now.x, z = s.c.z + s.now.z, y = s.c.y + s.now.y, w = s.size.x * 0.42, h = s.size.y * 0.42; return [-1, 0, 1].flatMap((k) => [-1, 0.1, 1].map((m): [number, number, number] => [x + k * w, y + m * h, z])); }); }
  /** წარწერის ადგილი: მთავარი ნაწილის თავზე. */
  crown(): [number, number, number] | undefined { const k = kits[this.def]!.tag, s = this.parts.get(k)!; return this.has(k) ? [s.c.x + s.now.x, 0, s.c.z + s.now.z] : undefined; }
  /** მიუთითებს თუ არა სხივი ამ ნაწილზე. */
  aimed(id: string, ray: THREE.Ray, /** ჩასხმისას ბოთლი ზუსტად ჭურჭელზე უნდა მიიტანონ. */ tight = false): boolean { const s = this.parts.get(id); if (!s || !this.has(id)) return false; const b = new THREE.Box3().setFromCenterAndSize(s.c.clone().add(s.outer.position), s.size.clone().max(new THREE.Vector3(...((h) => [h[0] * 2, 0, h[1] * 2])(labParts[this.def]![id].half ?? [0, 0]))).addScalar(tight ? -1 : 1)); if (!tight) b.max.y += 5; return ray.clone().applyMatrix4(this.g.matrixWorld.clone().invert()).intersectsBox(b); }
  /** ნაწილი მაგიდაზეა. */
  has(id: string) { return !!shift(this.def, this.kit, id); }
  /** კლემა დანადგარის კოორდინატებში და შტეკერის მიმართულება. */
  private end(id: string): End { const t = kits[this.def]!.terms[id], s = this.parts.get(t.part)!, a = s.now.a; return { bead: t.bead, at: new THREE.Vector3(...t.at).add(new THREE.Vector3(...(t.move?.(this.state, this.val) ?? [0, 0, 0]))).sub(s.c).applyAxisAngle(s.axis, a).add(s.c).add(s.outer.position), out: new THREE.Vector3(...t.out).applyAxisAngle(s.axis, a) }; }
  private rects(skip?: string): Rect[] { const all = labParts[this.def]!; return Object.entries(all).flatMap(([k, p]) => { const at = this.kit.at[k]; if (!p.half || !Array.isArray(at) || k === skip || p.high || this.hold?.id === k) return []; const s = this.parts.get(k)!, x = p.home![0] + s.now.x, z = p.home![1] + s.now.z; return [{ x0: x - p.half[0], x1: x + p.half[0], z0: z - p.half[1], z1: z + p.half[1] }]; }); }
  /** სადენი კლემიდან მაგიდაზე ეშვება, ხელსაწყოებს გვერდს უვლის და მეორე კლემასთან ადის. */
  private route(a: End, b: End, /** მეზობელი სადენები ერთმანეთს რომ არ დაედოს. */ lane = 0): V[] {
    const G = 0.24, a1 = tip(a), b1 = tip(b), rects = this.rects(), flat = Math.hypot(a1.x - b1.x, a1.z - b1.z); if (flat < 5 && Math.abs(a1.y - b1.y) < 4) { const m = a1.clone().add(b1).multiplyScalar(0.5).addScaledVector(a.out, 1).addScaledVector(b.out, 1); m.y = Math.max(G, m.y - (a.out.y > 0.5 ? -0.6 : 0.7)); return [a1, m, b1]; }
    const land = (p: V, out: V, to: V): { up: V[]; g: [number, number] } => {
      const d = Math.abs(out.y) > 0.5 ? new THREE.Vector3(to.x - p.x, 0, to.z - p.z).normalize() : new THREE.Vector3(out.x, 0, out.z).normalize(), r = rects.find((q) => p.x > q.x0 - 0.1 && p.x < q.x1 + 0.1 && p.z > q.z0 - 0.1 && p.z < q.z1 + 0.1); let go = 1.3; if (r) { const tx = d.x > 0 ? (r.x1 - p.x) / d.x : d.x < 0 ? (r.x0 - p.x) / d.x : Infinity, tz = d.z > 0 ? (r.z1 - p.z) / d.z : d.z < 0 ? (r.z0 - p.z) / d.z : Infinity; go = Math.min(tx, tz); }
      go += lane * 0.75; const g: [number, number] = [p.x + d.x * (go + 1.5), p.z + d.z * (go + 1.5)], up: V[] = [p]; if (p.y > 4) up.push(new THREE.Vector3(p.x + d.x * Math.max(0.6, go * 0.8), p.y - 0.1, p.z + d.z * Math.max(0.6, go * 0.8)), new THREE.Vector3(p.x + d.x * (go + 1.1), p.y * 0.5, p.z + d.z * (go + 1.1))); else up.push(new THREE.Vector3(p.x + d.x * go * 0.7, Math.max(G, p.y * 0.45), p.z + d.z * go * 0.7)); return { up, g };
    };
    const u = land(a1, a.out, b1), v = land(b1, b.out, a1), way = detour(u.g, v.g, rects, 1 + lane * 0.75).map(([x, z]) => new THREE.Vector3(x, G, z)), pts = [...u.up, ...way, ...v.up.reverse()], out: V[] = []; for (const p of pts) if (!out.length || out[out.length - 1].distanceTo(p) > 0.8) out.push(p); return out;
  }
  private cord(pts: V[], color: string, ends: End[], key: string, r = R): THREE.Group {
    const o = new THREE.Group(), m = std(color, 0.5), tube = mesh(new THREE.TubeGeometry(laid(pts), Math.max(36, pts.length * 16), r, 10), m); o.userData.part = key; o.add(tube);
    for (const e of ends) { if (e.bead) { o.add(mesh(new THREE.SphereGeometry(0.3, 18, 12), std('#e2c08a', 0.3, 0.9), ...(e.at.toArray() as [number, number, number])), mesh(new THREE.TubeGeometry(new THREE.LineCurve3(e.at.clone(), tip(e)), 2, r, 10), m)); continue; } const q = new THREE.Quaternion().setFromUnitVectors(UP, e.out), body = mesh(new THREE.CylinderGeometry(0.24, 0.36, 1.35, 20), std(color, 0.35), ...e.at.clone().addScaledVector(e.out, 0.85).toArray() as [number, number, number]), pin = mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.4, 14), std('#cfd3d6', 0.22, 0.95), ...e.at.clone().addScaledVector(e.out, 0.08).toArray() as [number, number, number]); body.quaternion.copy(q); pin.quaternion.copy(q); o.add(body, pin); } return o;
  }
  private kill(o: THREE.Group) { o.removeFromParent(); o.traverse((k) => { if (k instanceof THREE.Mesh) { k.geometry.dispose(); (k.material as THREE.Material).dispose(); } }); }
  /** ბოთლიდან ხსნარის გადმოსხმა. */
  pour(id: string, color: string) { this.flow = { id, into: labParts[this.def]![id].pour!.into, t: 1.5, color }; }
  /** აბრუნებს true-ს, თუ სადენი თავიდან დაიხატა და მონიშვნა უნდა განახლდეს. */
  update(q: LabItem, dt: number, state: RigState = {}): boolean {
    this.state = state; this.val = (key) => param(q, key);
    const def = this.def, all = labParts[def]!, kit = (this.kit = kitOf(q)), k = this.first || dt === 0 ? 1 : 1 - Math.exp(-dt * 13); this.first = false; if (this.flow && (this.flow.t -= dt) <= 0) this.flow = undefined;
    for (const [id, s] of this.parts) {
      const p = all[id], off = shift(def, kit, id), held = this.hold?.id === id; s.outer.visible = !!off; if (!off) continue;
      let [x, z] = off, y = 0, a = 0; const inSeat = !p.seat || p.ghost || seated(def, kit, id); if (!inSeat) { const lying = p.lay && !(held && this.hold!.over); a = lying ? Math.PI / 2 : 0; y = (lying ? (p.lay === 'x' ? s.size.z : s.size.x) / 2 - s.c.y : -s.low) + this.floor; }
      if (held) { y = this.hold!.over ? (p.lift ?? 1) : y + 1.2; if (this.hold!.over && p.front) z += p.front; }
      const f = this.flow?.id === id ? this.flow : undefined; if (f) { const t = this.parts.get(f.into)!, home = all[f.into].home!; x = home[0] + t.now.x - p.home![0] - 4.2; z = home[1] + t.now.z - p.home![1]; y = (p.lift ?? 10) + 1; a = f.t > 0.35 ? -1.95 : 0; }
      const n = s.now; if (held) { n.x = x; n.z = z; } else { n.x += (x - n.x) * k; n.z += (z - n.z) * k; } n.y += (y - n.y) * k; n.a += (a - n.a) * k; for (const [c, t] of [['x', x], ['y', y], ['z', z], ['a', a]] as const) if (Math.abs(n[c] - t) < 0.004) n[c] = t; s.outer.position.set(n.x, n.y - this.floor, n.z); s.inner.quaternion.setFromAxisAngle(s.axis, n.a);
    }
    this.liquid(); let again = false; const d = kits[def]; if (!d) return false; const wires = kit.wires.filter((w) => w.every((e) => this.has(d.terms[e].part))), want = new Set(wires.map(wireKey)); for (const [key, c] of this.cables) if (!want.has(key)) { this.kill(c.o); this.cables.delete(key); }
    const place = [...this.parts.values()].map((s) => `${s.now.x.toFixed(1)},${s.now.y.toFixed(1)},${s.now.z.toFixed(1)},${s.now.a.toFixed(1)}`).join(';');
    for (const w of wires) {
      const key = wireKey(w), link = d.links.find((l) => (l.a === w[0] && l.b === w[1]) || (l.a === w[1] && l.b === w[0])), home = link && w.every((e) => { const n = this.parts.get(d.terms[e].part)!.now; return !n.x && !n.y && !n.z && !n.a; }), tint = link?.tint?.((key) => param(q, key)), sig = `${tint ?? ''}${w.map((e) => d.terms[e].move?.(state, this.val).map((v) => v.toFixed(2)) ?? '')}${home ? 'home' : place}`, old = this.cables.get(key); if (old?.sig === sig) continue;
      const [a, b] = (home ? [link!.a, link!.b] : w).map((e) => this.end(e)), pts = home ? [tip(a), ...link!.via.map((v) => new THREE.Vector3(v[0], v[1] - this.floor, v[2])), tip(b)] : this.route(a, b, wires.indexOf(w)); if (old) this.kill(old.o); const hue = colorOf(def, w), o = this.cord(pts, tint ?? COLOR[hue], [a, b], key, hue === 'hose' ? 0.42 : tint ? 0.13 : R); this.g.add(o); this.cables.set(key, { o, sig }); again = true;
    }
    if (this.loose && !this.rubber) { this.kill(this.loose.o); this.loose = undefined; }
    if (this.rubber) { const r = this.rubber, a = this.end(r.from), b: End = r.term ? this.end(r.term) : { at: r.to, out: new THREE.Vector3(0, 0.4, 1).normalize() }, sig = `${r.from}${r.term}${b.at.toArray().map((v) => v.toFixed(1))}`; if (this.loose?.sig !== sig) { if (this.loose) this.kill(this.loose.o); const a1 = tip(a), b1 = tip(b), m = a1.clone().add(b1).multiplyScalar(0.5); m.y = Math.max(0.3, m.y - 0.16 * a1.distanceTo(b1)); m.addScaledVector(a.out, 1); const o = this.cord([a1, m, b1], COLOR[colorOf(def, [r.from, r.term ?? ''])], [a, b], 'loose'); o.traverse((c) => { c.raycast = () => {}; }); this.g.add(o); this.loose = { o, sig }; } }
    for (const [id, o] of this.rings) { const on = this.has(d.terms[id].part); o.visible = on; if (!on) continue; const e = this.end(id); o.position.copy(e.at); const ring = o.children[0]; ring.visible = this.hot === id || (!!this.rubber && this.rubber.from !== id); ring.scale.setScalar(this.hot === id || this.rubber?.term === id ? 1.35 : 1); ring.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), e.out); ring.position.copy(e.out).multiplyScalar(0.12); }
    return again;
  }
  private liquid() {
    const f = this.flow; if (!f || f.t < 0.35 || f.t > 1.2) { if (this.stream) this.stream.visible = false; return; } if (!this.stream) { this.stream = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 1, 14), new THREE.MeshPhysicalMaterial({ roughness: 0.05, transparent: true, opacity: 0.7, clearcoat: 1 })); this.stream.raycast = () => {}; this.stream.userData.mark = true; this.g.add(this.stream); }
    const s = this.parts.get(f.id)!, mouth = new THREE.Vector3(0, s.size.y / 2, 0).applyAxisAngle(new THREE.Vector3(0, 0, 1), s.now.a).add(s.c).add(s.outer.position), h = Math.max(0.5, mouth.y - 4); this.stream.visible = true; (this.stream.material as THREE.MeshPhysicalMaterial).color.set(f.color); this.stream.scale.y = h; this.stream.position.set(mouth.x, mouth.y - h / 2, mouth.z);
  }
}
