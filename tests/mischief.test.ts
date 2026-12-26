import { describe, expect, it } from 'vitest';
import { Bench, perform } from '../src/lab/bench';
import { experiments, open } from '../src/lab/experiments';
import { ahead, begin, changes, comeback, possible, skip } from '../src/lab/guide';
import { labItems } from '../src/lab/items';
import { isRig, rigs } from '../src/lab/rigs';
import { solutions } from '../src/lab/solutions';
import type { LabDef } from '../src/lab/types';

/** „ურჩი მოსწავლე“: მითითებას არ უსმენს და მაგიდაზე ყველაფერს ატრიალებს. */
const seeded = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const defs = Object.keys(labItems) as LabDef[];
function mischief(b: Bench, r: () => number, count: number) {
  for (let i = 0; i < count; i++) {
    const l = b.project.items, q = l[Math.floor(r() * l.length)], k = r(), n = q ? b.all(q.def).indexOf(q) : 0; if (!q) { b.add(defs[Math.floor(r() * defs.length)], 0, 0); continue; } const params = labItems[q.def].params ?? [];
    if (k < 0.3) b.move(q.def, -50 + 100 * r(), -26 + 52 * r(), n); else if (k < 0.55 && params.length) { const p = params[Math.floor(r() * params.length)]; b.par(q.def, { [p.key]: p.min + p.step * Math.floor(r() * (1 + (p.max - p.min) / p.step)) }, n); }
    else if (k < 0.63) b.set(q.def, { rot: Math.floor(r() * 24) * 15 }, n); else if (k < 0.72 && labItems[q.def].charge) b.set(q.def, { q: Math.round((r() * 2 - 1) * labItems[q.def].charge!) }, n); else if (k < 0.77 && ['metal', 'cage', 'electroscope', 'ball'].includes(q.def)) b.set(q.def, { ground: q.ground ? undefined : true }, n);
    else if (k < 0.82) b.remove(q); else if (k < 0.86) b.add(defs[Math.floor(r() * defs.length)], -40 + 80 * r(), -20 + 40 * r()); else if (k < 0.93 && isRig(q.def) && rigs[q.def].acts) b.act(q.def, Math.floor(r() * rigs[q.def].acts!.length)); else if (k < 0.95) b.layers({ lines: r() < 0.5, levels: r() < 0.5, blines: r() < 0.5, filings: r() < 0.5 }); else b.log(q.def, n); b.wait(0.05 + 0.3 * r());
  }
}

describe('ყველა ნაბიჯი სრულდება', () => {
  it.each(experiments.map((e) => [e.id, e] as const))('%s', (id, e) => {
    expect(solutions[id], 'ახალ ცდას ამოხსნები სჭირდება: src/lab/solutions.ts').toHaveLength(e.steps.length); let b = new Bench(open(e)); for (let n = 0; n < e.steps.length; n++) { const next = perform(e, n, b.view); expect(next, `${id}, ნაბიჯი ${n + 1}`).toBeDefined(); b = next!; }
  });
});
describe('ურჩი მოსწავლის შემდეგაც ყოველი ნაბიჯი გრძელდება', () => {
  it.each(experiments.map((e) => [e.id, e] as const))('%s', (id, e) => {
    for (let seed = 1; seed <= 6; seed++) {
      const r = seeded(seed * 977 + id.length * 31); let v = new Bench(open(e)).view;
      for (let n = 0; n < e.steps.length; n++) {
        const start = begin(e, n, v), b = Bench.of(v), where = `${id}, ნაბიჯი ${n + 1}, ცდა ${seed}`; mischief(b, r, 9); for (const q of b.project.items) expect(Number.isFinite(q.x + q.z + q.q), where).toBe(true);
        const mess = b.view, k = ahead(e, start, mess); changes(start, mess.project.items); if (k !== undefined) expect(k).toBeGreaterThan(n); expect(typeof possible(e, n, mess)).toBe('boolean');
        const back = comeback(e, n, start, mess.project); expect(possible(e, n, back), `${where}: დაბრუნება`).toBe(true); expect(back.project.rows.length, where).toBeGreaterThanOrEqual(Math.min(200, mess.project.rows.length));
        // გადატვირთვის შემდეგ დასაწყისი აღარ გვახსოვს; გამოტოვებაც ნებისმიერი არეულობიდან უნდა მუშაობდეს
        expect(possible(e, n, comeback(e, n, undefined, mess.project)), `${where}: სუფთა დაბრუნება`).toBe(true); const skipped = skip(e, n, start, mess); expect(e.steps[n].done(skipped), `${where}: გამოტოვება`).toBe(true); v = r() < 0.5 ? skipped : perform(e, n, back)!.view;
      }
    }
  }, 120000);
});
describe('რობოტი თამაშს ჩიხისგან არჩევს', () => {
  const e = (id: string) => experiments.find((x) => x.id === id)!;
  it('უწყინარი ცვლილება ჩიხი არ არის, წაშლილი საგანი კი არის', () => { const b = new Bench(open(e('field'))), s = begin(e('field'), 0, b.view); b.move('sensor', 30, -18); b.move('ball', -26, 6); expect(possible(e('field'), 0, b.view)).toBe(true); b.remove(b.get('sensor')); expect(possible(e('field'), 0, b.view)).toBe(false); expect(changes(s, b.project.items)).toContain('აღარ არის'); });
  it('ნებისმიერი ნაბიჯის დასაწყისი შესრულებადია', () => { for (const x of experiments) { let b = new Bench(open(x)); for (let n = 0; n < x.steps.length; n++) { expect(possible(x, n, b.view), `${x.id} ${n + 1}`).toBe(true); b = perform(x, n, b.view)!; } } });
  it('დროზე ადრე შესრულებულ ნაბიჯს ამჩნევს', () => { const x = e('pipe'), b = new Bench(open(x)), s = begin(x, 0, b.view); b.par('pipe', { stuff: 0, slit: 0 }); b.drop(); expect(ahead(x, s, b.view)).toBe(1); const y = e('electroscope'), c = new Bench(open(y)); expect(ahead(y, begin(y, 0, c.view), c.view)).toBeUndefined(); });
  it('გაზომვები დაბრუნებისას რჩება', () => { const x = e('trafo'), b = new Bench(open(x)), s = begin(x, 0, b.view); b.log('trafo'); b.remove(b.get('trafo')); const v = comeback(x, 0, s, b.project); expect(v.project.rows).toHaveLength(1); expect(v.project.items).toHaveLength(1); });
});
