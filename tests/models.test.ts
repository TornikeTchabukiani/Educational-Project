import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { labItems } from '../src/lab/items';
import { kits } from '../src/lab/kit';
import { labParts, type LabPart } from '../src/lab/parts';
import { isRig, paramOf, rigs, type RigDef, type RigState } from '../src/lab/rigs';
import type { LabDef, LabItem } from '../src/lab/types';

/** მოდელის არც ერთი ნაწილი ჰაერში არ უნდა დარჩეს: ყველა ერთმანეთს და საბოლოოდ მაგიდას უნდა ეხებოდეს, პარამეტრების ნებისმიერ მნიშვნელობაზე. */
let makeItem: (q: Pick<LabItem, 'def' | 'uuid'>) => THREE.Group;
beforeAll(async () => {
  const ctx: unknown = new Proxy(() => ctx, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : ctx), set: () => true, apply: () => ctx });
  Object.assign(globalThis, { document: { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) } }); makeItem = (await import('../src/three/lab')).makeItem;
});
const GAP = 0.16;
interface Piece { m: THREE.Mesh; name: string; v: THREE.Vector3[]; box: THREE.Box3; round: boolean; local: THREE.Box3; inv: THREE.Matrix4 }
function pieces(g: THREE.Object3D): Piece[] {
  g.updateMatrixWorld(true); const out: Piece[] = [], shown = (o: THREE.Object3D | null): boolean => !o || (o.visible && shown(o.parent));
  g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || m.userData.mark || !shown(m)) return; const p = m.geometry.getAttribute('position'), idx = m.geometry.index, v: THREE.Vector3[] = []; for (let i = 0; i < p.count; i++) v.push(new THREE.Vector3().fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld));
    // დიდი წახნაგების შუა წერტილებიც გვჭირდება
    if (idx && idx.count < 3000) for (let i = 0; i < idx.count; i += 3) v.push(v[idx.getX(i)].clone().add(v[idx.getX(i + 1)]).add(v[idx.getX(i + 2)]).divideScalar(3)); m.geometry.computeBoundingBox(); out.push({ m, name: `${m.geometry.type} (${m.getWorldPosition(new THREE.Vector3()).toArray().map((x) => x.toFixed(1)).join(', ')})`, v, box: new THREE.Box3().setFromPoints(v), round: /Torus|Tube|Extrude|Ring/.test(m.geometry.type) || (m.geometry.type === 'CylinderGeometry' && !!(m.geometry as THREE.CylinderGeometry).parameters.openEnded), local: m.geometry.boundingBox!, inv: m.matrixWorld.clone().invert() }); }); return out;
}
function touch(a: Piece, b: Piece): boolean {
  if (!a.box.clone().expandByScalar(GAP).intersectsBox(b.box)) return false;
  for (const [p, q] of [[a, b], [b, a]]) { if (!q.round) { const k = new THREE.Vector3().setFromMatrixScale(q.inv), room = q.local.clone().expandByVector(k.multiplyScalar(GAP)); if (p.v.some((x) => room.containsPoint(x.clone().applyMatrix4(q.inv)))) return true; } }
  const step = Math.max(1, Math.floor(a.v.length / 900)), far = 0.55; for (let i = 0; i < a.v.length; i += step) if (b.box.distanceToPoint(a.v[i]) < far) for (const y of b.v) if (a.v[i].distanceToSquared(y) < far * far) return true; return false;
}
function floating(g: THREE.Object3D): string[] { const l = pieces(g), ok = l.map((p) => p.box.min.y < 0.25), todo = l.map((_, i) => i).filter((i) => ok[i]); while (todo.length) { const i = todo.pop()!; l.forEach((p, k) => { if (!ok[k] && touch(l[i], p)) { ok[k] = true; todo.push(k); } }); } return l.filter((_, i) => !ok[i]).map((p) => p.name); }

/** მდგომარეობები, რომლებიც პარამეტრებში არ ჩანს. */
const states: Partial<Record<LabDef, RigState[]>> = { supercon: [{ place: 0 }, { place: 1 }, { place: 2, y: 0.8, T: 77 }, { place: 2, y: 0.8, T: 77, flip: 1 }], emagnet: [{ n: 0 }, { n: 30 }], hertz: [{ on: 1, t: 1.3 }] };
/** ის, რაც მართლა ჰაერშია: მოლივლივე მაგნიტი და ფორმის დაჭერილი სამაგრები, რომლებიც გულარს მაგნიტური ძალით ეკვრის. */
const flying = (def: LabDef, s: RigState) => (def === 'supercon' && s.place === 2 ? 1 : def === 'emagnet' && s.n > 5 ? 30 : 0);

describe('მოდელის ნაწილები ჰაერში არ რჩება', () => {
  it.each(Object.keys(labItems))('%s', (key) => {
    const def = key as LabDef, d = labItems[def], params = d.params ?? [], base = Object.fromEntries(params.map((p) => [p.key, p.def])), sets = [base, ...params.flatMap((p) => { const n = Math.round((p.max - p.min) / p.step); return (n <= 5 ? Array.from({ length: n + 1 }, (_, i) => p.min + i * p.step) : [p.min, p.max]).map((v) => ({ ...base, [p.key]: v })); })];
    for (const p of sets) for (const extra of states[def] ?? [{}]) {
      const g = makeItem({ def, uuid: 'x' }), q: LabItem = { uuid: 'x', def, x: 0, z: 0, rot: 0, q: 0, p }, u = g.userData, s = isRig(def) ? { ...rigs[def].init, ...extra } : extra;
      if (isRig(def)) for (let i = 0; i < 60; i++) u.rig(q, s, 0.1); u.pipe?.(q); u.beam?.(q); u.wire?.(p.current ?? 0, 2, 1); u.leaf?.(40, 1); u.bob?.(6, 3); const l = floating(g); expect(l.length, `${d.name} ${JSON.stringify(p)} ${JSON.stringify(extra)}: ${l.slice(0, 5).join('; ')}`).toBeLessThanOrEqual(flying(def, s));
    }
  }, 60000);
  it('დანადგარის ყოველ ნაწილს სახელი, ახსნა და საკუთარი ფორმა აქვს', () => {
    for (const [def, parts] of Object.entries(labParts) as [RigDef, Record<string, LabPart>][]) {
      const g = makeItem({ def, uuid: 'x' }), seen = new Set<string>(), nameless: string[] = []; g.traverse((o) => { if (o.userData.part && !o.userData.part.startsWith('w:')) seen.add(o.userData.part); let k: THREE.Object3D | null = o; while (k && !k.userData.part) k = k.parent; if (o instanceof THREE.Mesh && !k) nameless.push(o.geometry.type); });
      expect([...seen].sort()).toEqual(Object.keys(parts).sort()); expect(nameless, def).toEqual([]);
      const all = Object.values(parts), rig: Partial<(typeof rigs)[RigDef]> & { params: { key: string }[] } = isRig(def) ? rigs[def] : { params: labItems[def as LabDef].params ?? [] }, p = isRig(def) ? paramOf(rigs[def], {}) : () => 1, own = (f: (x: LabPart) => (string | number)[] | undefined) => all.flatMap((x) => f(x) ?? []).sort();
      if (isRig(def)) { expect(own((x) => x.params)).toEqual(rig.params.map((x) => x.key).sort()); expect(own((x) => x.acts)).toEqual((rig.acts ?? []).map((_, n) => n)); expect(all.filter((x) => x.record)).toHaveLength(rig.row ? 1 : 0); } else expect(own((x) => x.params)).toEqual(expect.arrayContaining(rig.params.map((x) => x.key))); for (const [k, x] of Object.entries(parts)) { if (!x.ghost) { expect(x.home, k).toBeDefined(); expect(x.half, k).toBeDefined(); } for (const t of Object.keys(x.touch ?? {})) { let ok = false; g.traverse((o) => { ok ||= o.userData.touch === t; }); expect(ok, t).toBe(true); } }
      for (const x of all) { expect(x.about.length).toBeGreaterThan(40); if (x.reads && !x.when && !kits[def]!.auto) expect(x.reads(p, { ...rig.init }).length, `${def}: ${x.name}`).toBeGreaterThan(0); }
    }
  });
});
