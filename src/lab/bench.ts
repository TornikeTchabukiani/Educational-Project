import { experiments, type Experiment, type View } from './experiments';
import { dropCharge, dropSpeed } from './devices';
import { param } from './items';
import { tidy } from './kit';
import { measure } from './measure';
import { advance, launch, PASS, pose, still, type Motion } from './motion';
import { freePlace, place, relax, settle, solve, spark, type Angles, type Solved } from './physics';
import { isRig, paramOf, rigs } from './rigs';
import { solutions } from './solutions';
import type { LabDef, LabItem, LabProject, Layers } from './types';

/** საგანი მიზნამდე მცირე ნაბიჯებით მიდის, რომ სხვა საგანს არ გადაახტეს და ხახუნის გზაც სწორად დაითვალოს. */
export function carry(items: LabItem[], id: string, x: number, z: number, angles: Angles): LabItem[] {
  const q0 = items.find((o) => o.uuid === id); if (!q0) return items; const n = Math.max(1, Math.min(30, Math.ceil(Math.hypot(x - q0.x, z - q0.z) / 1.2)));
  for (let i = 0; i < n; i++) { const q = items.find((o) => o.uuid === id)!, k = 1 / (n - i), next = place({ ...q, x: q.x + (x - q.x) * k, z: q.z + (z - q.z) * k }, items.filter((o) => o !== q)); if (Math.hypot(next.x - q.x, next.z - q.z) < 1e-4) break; items = settle(items, items.map((o) => (o === q ? next : o)), angles); }
  return items;
}
/** მაგნიტი კოჭის ღერძზე დგება და მუდმივი სიჩქარით გადის მასში. */
export function passMagnet(items: LabItem[], coil: LabItem, magnet: LabItem, speed: number, m: Motion): LabItem[] {
  const a = (coil.rot * Math.PI) / 180; m.coils[coil.uuid] = { emf: 0, peak: 0, run: { id: magnet.uuid, at: -PASS, from: -PASS, speed, done: false } };
  return items.map((q) => (q.uuid === magnet.uuid ? { ...q, x: coil.x - PASS * Math.cos(a), z: coil.z - PASS * Math.sin(a), rot: coil.rot } : q));
}

/**
 * მაგიდა ეკრანის გარეშე: იგივე ფიზიკა, რაც ლაბორატორიაში, მაგრამ მოქმედებებს პროგრამა ასრულებს.
 * ხუთკუნჭულა ასე არკვევს, ისევ შესაძლებელია თუ არა ნაბიჯი, ტესტი კი ყველა ცდას ბოლომდე გადის.
 */
export class Bench {
  solved: Solved; private dirty = true; private cool = 0; private logged = new Set<string>(); /** გასული დრო, წმ. */ time = 0;
  constructor(public project: LabProject, public motion: Motion = still(), public axis = 'r', public grain = 2.4) { this.solved = solve(project.items, pose(motion)); for (const [k, f] of Object.entries(motion.falls)) if (f.done) this.logged.add(k); }
  static of(v: View) { return new Bench(v.project, structuredClone(v.motion), v.axis, v.grain); }
  get view(): View { return { project: this.project, solved: this.solved, motion: this.motion, axis: this.axis, grain: this.grain }; }
  private items(next: LabItem[]) { if (next !== this.project.items) { this.project = { ...this.project, items: next }; this.dirty = true; } }
  tick(dt = 0.05) {
    const m = this.motion, r = advance(this.project.items, m, dt, this.dirty); this.time += dt; this.cool -= dt; this.items(r.items);
    const b = r.contact ? r.items.find((q) => q.uuid === r.contact) : undefined; if (b && Math.abs(b.q - (b.q2 ?? 0)) > 0.01) { const half = (b.q + (b.q2 ?? 0)) / 2; this.change(b, { q: half, q2: half }); }
    if (r.moving || this.dirty) { const at = pose(m); this.dirty = false; this.solved = solve(this.project.items, at); const pair = this.cool <= 0 ? spark(this.project.items, this.solved, at) : undefined; if (pair) { this.cool = 0.35; this.project = { ...this.project, items: relax(this.project.items, at, [pair]) }; this.solved = solve(this.project.items, at); } }
    for (const q of this.project.items) { const c = m.coils[q.uuid], f = m.falls[q.uuid]; if (c?.run?.done) { const v = c.run.speed; c.run = undefined; this.record({ kind: 'coil', values: [v, Math.round(Math.abs(c.peak) * 1000), param(q, 'turns')] }); } if (f?.done && !this.logged.has(q.uuid)) { this.logged.add(q.uuid); this.record({ kind: 'pipe', values: [param(q, 'wall'), Number(f.t.toFixed(2)), param(q, 'stuff') + (param(q, 'slit') && param(q, 'stuff') !== 3 ? 10 : 0)] }); } }
    return r.moving;
  }
  /** ელოდება, სანამ პირობა შესრულდება ან დრო გავა. */
  wait(max = 1, until?: (b: Bench) => boolean) { for (let t = 0; t < max; t += 0.05) { this.tick(); if (until?.(this)) return true; } return !until; }
  record(row: LabProject['rows'][number]) { this.project = { ...this.project, rows: [...this.project.rows, row].slice(-200) }; }
  all(def: LabDef) { return this.project.items.filter((q) => q.def === def); }
  /** საგანი; თუ მაგიდაზე აღარ არის, ნაბიჯი ვერ შესრულდება. */
  get(def: LabDef, n = 0) { const q = this.all(def)[n]; if (!q) throw new Error(`${def} მაგიდაზე არ არის`); return q; }
  change(q: LabItem, c: Partial<LabItem>) { this.items(settle(this.project.items, this.project.items.map((o) => (o.uuid === q.uuid ? (c.p ? tidy({ ...o, ...c }, o) : { ...o, ...c }) : o)), pose(this.motion))); }
  set(def: LabDef, c: Partial<LabItem>, n = 0) { this.change(this.get(def, n), c); this.tick(); }
  par(def: LabDef, p: Record<string, number>, n = 0) { const q = this.get(def, n); if (def === 'pipe') { delete this.motion.falls[q.uuid]; this.logged.delete(q.uuid); } this.change(q, { p: { ...q.p, ...p } }); this.tick(); }
  move(def: LabDef, x: number, z: number, n = 0) { this.items(carry(this.project.items, this.get(def, n).uuid, x, z, pose(this.motion))); this.tick(); }
  add(def: LabDef, x: number, z: number, more: Partial<LabItem> = {}) { const q = freePlace({ uuid: `new-${this.project.items.length}-${Math.round(this.time * 100)}`, def, x, z, rot: 0, q: 0, ...more }, this.project.items); if (q) this.items([...this.project.items, q]); this.tick(); }
  remove(q: LabItem) { this.items(this.project.items.filter((o) => o !== q)); this.tick(); }
  layers(c: Partial<Layers>) { this.project = { ...this.project, layers: { ...this.project.layers, ...c } }; }
  log(def: LabDef, n = 0) { const row = measure(this.project, this.solved, this.motion, this.get(def, n)); if (row) this.record(row); return !!row; }
  mark(q: LabItem, v: number) { this.project = { ...this.project, marks: [...this.project.marks, { x: q.x, z: q.z, v: Math.round(v * 100) / 100 }].slice(-60) }; }
  fire() { const q = this.get('particle'); this.motion.flights[q.uuid] = launch(q); this.dirty = true; this.wait(12, (b) => !!b.motion.flights[q.uuid]?.over); }
  drop() { const q = this.get('pipe'); this.logged.delete(q.uuid); this.motion.falls[q.uuid] = { t: 0, done: false }; this.dirty = true; this.wait(20, (b) => !!b.motion.falls[q.uuid]?.done); this.tick(); }
  pass(speed: number) { const c = this.get('coil'), m = this.get('magnet'); this.items(settle(this.project.items, passMagnet(this.project.items, c, m, speed, this.motion), pose(this.motion))); this.wait(12, (b) => !b.motion.coils[c.uuid]?.run); }
  state(def: LabDef) { const q = this.get(def); return (this.motion.rigs[q.uuid] ??= isRig(q.def) ? { ...rigs[q.def].init } : {}); }
  /** ხელსაწყოს ღილაკი. */
  act(def: LabDef, n: number) { const q = this.get(def); if (!isRig(q.def)) return; const rig = rigs[q.def], a = rig.acts![n], p = paramOf(rig, q), s = this.state(def); if (a.off?.(p, s)) return; const c = a.run(p, s); if (c) this.par(def, c); this.dirty = true; this.tick(); }
  /** მილიკენის წვეთს აჩერებს და წერს. */
  droplet() {
    const q = this.get('millikan'); this.wait(0.1); const o = this.motion.oil[q.uuid], d = o.drops.find((k) => { const u = (300 * dropSpeed(k, 0)) / (dropSpeed(k, 0) - dropSpeed(k, 300)); return u > 20 && u < 595; }); if (!d) { this.wait(3); return; }
    o.chosen = d.id; const fall = -dropSpeed(d, 0), u = Math.round((300 * dropSpeed(d, 0)) / (dropSpeed(d, 0) - dropSpeed(d, 300))); this.record({ kind: 'millikan', values: [u, Number((fall * 1e6).toFixed(1)), Number((dropCharge(fall, u).q * 1e19).toFixed(2))] }); const n = o.drops.indexOf(d); o.drops.splice(n, 1, { ...d, y: 5 }); o.chosen = undefined; this.par('millikan', { volt: 0 }); this.wait(0.5);
  }
}

/** ნაბიჯს თავად ასრულებს; undefined, თუ ახლანდელი მდგომარეობიდან ეს შეუძლებელია. */
export function perform(e: Experiment, n: number, v: View): Bench | undefined { const b = Bench.of(v); try { solutions[e.id][n](b); for (let i = 0; i < 4 && !e.steps[n].done(b.view); i++) b.tick(); } catch { return undefined; } return e.steps[n].done(b.view) ? b : undefined; }
/** ნაბიჯის საწყისი მაგიდა, თითქოს წინა ნაბიჯები ზუსტად ინსტრუქციით შესრულდა. */
export function prepared(e: Experiment, n: number, fresh: LabProject): Bench { let b = new Bench(fresh); for (let i = 0; i < n; i++) b = perform(e, i, b.view) ?? b; return b; }
export const stepsReady = () => experiments.every((e) => solutions[e.id]?.length === e.steps.length);
