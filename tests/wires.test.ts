import * as THREE from 'three';
import { beforeAll, describe, expect, it } from 'vitest';
import { circuits } from '../src/content/circuits';
import { covered, occupied } from '../src/model/board';
import { defOf } from '../src/model/library';
import type { Project } from '../src/model/types';

/** სადენი ვერც კორპუსში გაივლის, ვერც მის ქვეშ მდგომ ხვრელში ჩადგება. */
let P: typeof import('../src/three/parts');
beforeAll(async () => {
  const ctx: unknown = new Proxy(() => ctx, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : ctx), set: () => true, apply: () => ctx });
  Object.assign(globalThis, { document: { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) } }); P = await import('../src/three/parts');
});
const all = Object.entries(circuits) as [string, Project][], V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
describe('სადენები', () => {
  it('სადენი არცერთ კორპუსში არ შედის', () => {
    const bad: string[] = [], ray = new THREE.Raycaster(), v = V(0, 0, 0);
    for (const [id, p] of all) {
      const groups = p.parts.map((q) => P.makePart(q, 'angle', false, p.size)), clear = new P.Clearance(groups);
      const bodies = groups.map((g, i) => { const list: [THREE.Mesh, THREE.Box3][] = []; g.updateMatrixWorld(true); g.traverse((o) => { if (!(o instanceof THREE.Mesh) || o.userData.mark || o.geometry.type === 'TubeGeometry') return; const b = new THREE.Box3().setFromObject(o), s = b.getSize(V(0, 0, 0)); if ([s.x, s.y, s.z].sort((a, c) => a - c)[1] < 1.2) return; for (const m of [o.material].flat()) m.side = THREE.DoubleSide; list.push([o, b]); }); return [p.parts[i].ref, list] as const; });
      for (const j of p.jumpers) {
        let path: THREE.Curve<THREE.Vector3> | undefined; P.makeJumper(j, clear).traverse((o) => { if (o instanceof THREE.Mesh && o.geometry.type === 'TubeGeometry') path = o.geometry.parameters.path; }); const name = `${j.from}–${j.to}`, pts = path!.getSpacedPoints(80).filter((q) => q.y > P.H + 0.4); const hit = new Set<string>();
        for (const q of pts) for (const [ref, list] of bodies) for (const [o, b] of list) { if (!b.clone().expandByScalar(0.35).containsPoint(q)) continue; v.copy(q); ray.set(v, V(0, 1, 0)); const up = ray.intersectObject(o, false)[0]; ray.set(v, V(0, -1, 0)); const down = ray.intersectObject(o, false)[0]; if ((up && down) || [up, down].some((x) => x && x.distance < 0.35)) hit.add(ref); }
        for (const ref of hit) bad.push(`${id}: ${name} × ${ref}`);
      }
    }
    expect(bad).toEqual([]);
  }, 120000);
  it('კორპუსის ქვეშ არც სადენია ჩადგმული და არც შუპი', () => {
    const bad: string[] = [];
    for (const [id, p] of all) for (const q of p.parts) { const used = occupied(p, q.uuid), probes = new Set(JSON.stringify(p.instruments).match(/"([a-j]\d+|[FB][PN]\d+)"/g)?.map((x) => x.slice(1, -1))); for (const h of covered(defOf(q.def), q.board, p.size)) if (used.has(h) || probes.has(h)) bad.push(`${id}: ${h} × ${q.ref}`); }
    expect(bad).toEqual([]);
  });
});
