import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { circuits } from '../src/content/circuits';
import { isSource } from '../src/model/library';
import type { Project } from '../src/model/types';

/** მზა წრედებში კომპონენტების კორპუსები ერთმანეთში არ უნდა გადადიოდეს, არც 3D ხედში და არც ზემოდან. */
let makePart: typeof import('../src/three/parts').makePart;
beforeAll(async () => {
  const ctx: unknown = new Proxy(() => ctx, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : ctx), set: () => true, apply: () => ctx });
  Object.assign(globalThis, { document: { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) } }); makePart = (await import('../src/three/parts')).makePart;
});
type P = [number, number];
function hull(points: P[]): P[] {
  const s = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]), turn = (o: P, a: P, b: P) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const half = (l: P[]) => { const r: P[] = []; for (const q of l) { while (r.length > 1 && turn(r[r.length - 2], r[r.length - 1], q) <= 1e-9) r.pop(); r.push(q); } r.pop(); return r; };
  return [...half(s), ...half([...s].reverse())];
}
/** რამდენი მილიმეტრით შედის ერთი კონტური მეორეში (გამყოფი ღერძის მეთოდი). */
function depth(a: P[], b: P[]) {
  let best = Infinity;
  for (const h of [a, b]) h.forEach((p, i) => {
    const q = h[(i + 1) % h.length], n = [q[1] - p[1], p[0] - q[0]], l = Math.hypot(n[0], n[1]); if (l < 1e-6) return;
    const on = (x: P[]) => x.map((v) => (v[0] * n[0] + v[1] * n[1]) / l), u = on(a), v = on(b); best = Math.min(best, Math.min(Math.max(...u), Math.max(...v)) - Math.max(Math.min(...u), Math.min(...v)));
  });
  return best;
}
/** კორპუსის წერტილები წვრილი ფეხების გარეშე. */
function body(g: THREE.Object3D) {
  const pts: THREE.Vector3[] = []; g.updateMatrixWorld(true);
  g.traverse((o) => {
    if (!(o instanceof THREE.Mesh) || o.userData.mark || /* დაფის უკან მდგომი ნივთი */ o.userData.body || o.geometry.type === 'TubeGeometry') return; const a = o.geometry.attributes.position as THREE.BufferAttribute, s = new THREE.Box3().setFromBufferAttribute(a).getSize(new THREE.Vector3());
    if ([s.x, s.y, s.z].sort((x, y) => x - y)[1] >= 1.2) for (let i = 0; i < a.count; i++) pts.push(new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld));
  });
  return { shape: hull(pts.map((v) => [v.x, v.z])), low: Math.min(...pts.map((v) => v.y)), high: Math.max(...pts.map((v) => v.y)) };
}
describe('მზა წრედების განლაგება', () => {
  for (const pose of ['angle', 'top'] as const) it(`კორპუსები ერთმანეთს არ კვეთს: ${pose}`, () => {
    const bad: string[] = [];
    for (const [id, p] of Object.entries(circuits) as [string, Project][]) {
      const list = p.parts.filter((q) => !isSource(q.def) && /* მკლავის ძრავების შტეკერები სხვადასხვა ხვრელშია და ერთი კონტურით არ აღიწერება */ !(id === 'arm' && q.def === 'servo')).map((q) => ({ ref: q.ref, ...body(makePart(q, pose, false, p.size)) })).filter((q) => q.shape.length > 2);
      list.forEach((a, i) => list.slice(i + 1).forEach((b) => { const d = depth(a.shape, b.shape); if (d > 0.05 && (pose === 'top' || Math.min(a.high, b.high) - Math.max(a.low, b.low) > 0.05)) bad.push(`${id}: ${a.ref} × ${b.ref}, ${d.toFixed(2)} mm`); }));
    }
    expect(bad).toEqual([]);
  });
});
