import { describe, expect, it } from 'vitest';
import { Bench } from '../src/lab/bench';
import { solve } from '../src/lab/physics';
import { emptyLab } from '../src/lab/store';
import type { LabDef, LabItem } from '../src/lab/types';

const seeded = (s: number) => () => { s = (s * 48271) % 2147483647; return s / 2147483647; };
const total = (l: LabItem[]) => l.reduce((a, q) => a + Math.abs(q.q), 0), sum = (l: LabItem[]) => l.reduce((a, q) => a + q.q, 0);
const it0 = (uuid: string, def: LabDef, x: number, z: number, q: number, rot = 0): LabItem => ({ uuid, def, x, z, q, rot });

describe('მუხტი არასდროს იშლება უსასრულობამდე', () => {
  it('დაკიდებული ბურთულა ფირფიტის სისქეშიც რომ აღმოჩნდეს', () => {
    const l = [it0('a', 'metal', 0, 0, 60, 90), it0('p', 'pendulum', 0, 0, -10)];
    for (let x = -2; x <= 2; x += 0.1) for (const z of [-8.3, -7.5, 0, 0.5, 1, 7.5, 8.2]) { const r = solve(l, { p: [x, z] }), a = r.charge.get('a')!, p = r.charge.get('p')!; expect(a + p).toBeCloseTo(50, 3); if (r.touching.length) { expect(a).toBeGreaterThan(35); expect(p).toBeGreaterThan(0); } }
  });
  it('ბურთულა ფირფიტებს შორის ნებისმიერი მუხტითა და კადრის ხანგრძლივობით', () => {
    const r = seeded(7); for (let k = 0; k < 12; k++) {
      const b = new Bench({ ...emptyLab(), items: [it0('a', 'metal', -9 - r() * 18, r() * 6 - 3, r() * 260 - 130, 90), it0('p', 'pendulum', 0, 0, r() * 50 - 25), it0('c', 'metal', 9 + r() * 18, r() * 6 - 3, r() * 260 - 130, 90)] }), all = total(b.project.items), was = sum(b.project.items), dt = [0.016, 0.05, 0.12][k % 3];
      for (let t = 0; t < 8; t += dt) { b.tick(dt); if (r() < 0.02) { const n = r() < 0.5 ? 0 : 1; b.move('metal', b.get('metal', n).x + r() * 12 - 6, 0, n); } const w = b.motion.swings.p; expect(Number.isFinite(w.x + w.z + w.vx + w.vz)).toBe(true); expect(Math.hypot(w.x, w.z)).toBeLessThan(18.5); expect(total(b.project.items)).toBeLessThan(1.6 * all + 1); }
      expect(sum(b.project.items)).toBeCloseTo(was, 1);
    }
  }, 120000);
  it('გამტარების შემთხვევითი გროვა', () => {
    const r = seeded(99), defs: LabDef[] = ['ball', 'metal', 'pendulum', 'electroscope', 'cage', 'plate', 'ebonite']; for (let k = 0; k < 6; k++) {
      const b = new Bench({ ...emptyLab(), items: [] }); for (let i = 0; i < 6; i++) { const pick = defs[Math.floor(r() * defs.length)], def = pick === 'cage' && (k % 3 || b.all('cage').length) ? 'ball' : pick; b.add(def, r() * 60 - 30, r() * 30 - 15, { q: ['cage', 'electroscope'].includes(def) ? 0 : r() * 200 - 100, rot: Math.floor(r() * 12) * 15 }); } const all = total(b.project.items);
      for (let i = 0; i < 5; i++) { const l = b.project.items, q = l[Math.floor(r() * l.length)]; b.move(q.def, r() * 60 - 30, r() * 30 - 15, b.all(q.def).indexOf(q)); b.wait(0.2); for (const o of b.project.items) { expect(Number.isFinite(o.q)).toBe(true); expect(Math.abs(o.q)).toBeLessThan(2 * all + 1); } }
    }
  }, 120000);
  it('უკვე გაფუჭებული მდებარეობიდან ბურთულა ბრუნდება', () => { const b = new Bench({ ...emptyLab(), items: [it0('p', 'pendulum', 0, 0, 10)] }); b.motion.swings.p = { x: NaN, z: NaN, vx: 0, vz: 0, touch: [] }; b.tick(); expect(Number.isFinite(b.motion.swings.p.x)).toBe(true); });
});
