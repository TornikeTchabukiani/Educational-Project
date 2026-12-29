import { Simulation as Ngspice } from 'eecircuit-engine';
import { describe, expect, it } from 'vitest';
import { build } from '../src/engine/build';
import { spectrum, peaks, distortion } from '../src/engine/fft';
import { measureLC } from '../src/engine/impedance';
import { Simulation, solveDC } from '../src/engine/simulation';
import { circuits } from '../src/content/circuits';
import { sheetView } from '../src/model/connect';
import { at } from '../src/model/geometry';
import { defaults, defOf, isSource, library } from '../src/model/library';
import { actual, chance, elementsIn, ideal } from '../src/model/real';
import type { Conditions, Part, Project } from '../src/model/types';
import { digest, runOn } from '../src/spice/engine';
import { evaluate } from '../src/spice/expr';
import { netlist } from '../src/spice/netlist';

const ng = new Ngspice(), warm = (c: Partial<Conditions>): Conditions => ({ ...ideal, ...c });
/** კომპონენტი სქემაზე: ყოველი ფეხი 1 kΩ-ით ერთმანეთისგან განსხვავებულ ძაბვას უერთდება. */
function rig(id: string, conditions?: Conditions): Project {
  const d = defOf(id), part: Part = { uuid: 'x', ref: `${d.refPrefix}1`, def: id, params: defaults(d), board: {}, sch: { x: 0, y: 0, rot: 0 } }, spots = d.pins.map((p) => at(part.sch!, p.x, p.y));
  const parts: Part[] = [part], labels: { uuid: string; x: number; y: number; text: string }[] = [], grounds = [{ uuid: 'g', x: 100, y: 102 }];
  const R = (uuid: string, ref: string, r: number, x: number, y: number, a: string, b: string) => { parts.push({ uuid, ref, def: 'resistor', params: { ...defaults(defOf('resistor')), resistance: r, tcr: 0 }, board: {}, sch: { x, y, rot: 0 } }); labels.push({ uuid: `${uuid}a`, x, y: y - 2, text: a }, { uuid: `${uuid}b`, x, y: y + 2, text: b }); };
  parts.push({ uuid: 'v', ref: 'V9', def: 'supply', params: { voltage: 5, current: 3 }, board: {}, sch: { x: 100, y: 100, rot: 0 } }); labels.push({ uuid: 'vp', x: 100, y: 98, text: 'SUP' });
  d.pins.forEach((p, i) => { const vcc = /^(VCC|V\+)$/.test(p.id), gnd = /^(GND|V-)$/.test(p.id); labels.push({ uuid: `l${i}`, x: spots[i][0], y: spots[i][1], text: `P${i}` }); R(`r${i}`, `R${20 + i}`, vcc || gnd ? 1 : 1000, 120 + 4 * i, 100, `P${i}`, vcc || (!gnd && i % 2 === 0) ? 'SUP' : 'GND'); });
  return { ...sheetView({ format: 'electro-project', version: 2, uuid: 'p', title: 'rig', source: 'schematic', parts, jumpers: [], instruments: [], schematic: { wires: [], grounds, labels } }), ...(conditions ? { conditions } : {}) };
}
async function both(p: Project, id: string) {
  const { text, con } = netlist(p, { analysis: { k: 'op' }, directives: '', sense: true }), r = digest(await runOn(ng, text)), dc = solveDC(p), x = p.parts[0], got = dc.part(x.ref);
  for (const pin of defOf(id).pins) { const I = evaluate(`I(${x.ref}:${pin.id})`, { run: r, project: p, con }).re[0], U = evaluate(`V(${con.netOfPin(x.uuid, pin.id)})`, { run: r, project: p, con }).re[0]; expect(Math.abs(I - got.i[pin.id]), `${id}:${pin.id} I ${I} ${got.i[pin.id]}`).toBeLessThan(6e-5 + Math.abs(I) * 0.02); expect(Math.abs(U - got.v[pin.id]), `${id}:${pin.id} U ${U} ${got.v[pin.id]}`).toBeLessThan(0.06); }
}

describe('SPICE-ის მხარდაჭერა', () => {
  it.each([...library.keys()])('%s: ორივე ძრავა ერთსა და იმავე პასუხს იძლევა', async (id) => { await both(rig(id), id); });
  it.each(['resistor', 'diode', 'led', 'npn', 'pnp', 'nmos', 'njfet', 'zener', 'photodiode', 'thermistor', 'lamp', 'inductor', 'cell-aa', 'cell-liion', 'microphone'])('%s: სიცივესა და სიცხეშიც', async (id) => { for (const temp of [-20, 85]) await both(rig(id, warm({ temp })), id); });
});

describe('რეალური პირობები', () => {
  const vary = (p: Project, c: Partial<Conditions>): Project => ({ ...p, conditions: warm(c) });
  it('იდეალურ პირობებში არაფერი იცვლება', () => { for (const id of ['ohm', 'led', 'divider', 'transistor'] as const) { const a = solveDC(circuits[id]), b = solveDC(vary(circuits[id], {})); for (const q of circuits[id].parts) expect(b.part(q.ref)).toEqual(a.part(q.ref)); } });
  it('შუქდიოდისა და დიოდის ძაბვა გრადუსზე დაახლოებით 2 mV-ით მცირდება', () => {
    for (const [id, i] of [['led', 0.02], ['diode', 5e-3]] as const) { const u = (t: number) => { const e = elementsIn({ uuid: 'x', ref: 'D1', def: id, params: defaults(defOf(id)), board: {} }, warm({ temp: t }))[0] as { is: number; n: number }; return e.n * ((1.380649e-23 * (t + 273.15)) / 1.602176634e-19) * Math.log(i / e.is); }; const k = (u(67) - u(27)) / 40; expect(k).toBeLessThan(-1.2e-3); expect(k).toBeGreaterThan(-2.8e-3); }
  });
  it('ტოლერანსი დაშვებულ ზღვარს არ სცილდება და ერთსა და იმავე ნომერზე მეორდება', () => {
    const one = (uuid: string, seed: number, kind: 'flat' | 'gauss') => actual({ uuid, ref: 'R1', def: 'resistor', params: { ...defaults(defOf('resistor')), resistance: 1000, tol: 5 }, board: {} }, warm({ spread: true, seed }), kind).resistance;
    for (const kind of ['flat', 'gauss'] as const) { const x = Array.from({ length: 2000 }, (_, k) => one(`r${k}`, 1, kind)), m = x.reduce((a, b) => a + b) / 2000, s = Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / 2000); expect(Math.min(...x)).toBeGreaterThanOrEqual(950); expect(Math.max(...x)).toBeLessThanOrEqual(1050); expect(m).toBeCloseTo(1000, -1); expect(s / (kind === 'flat' ? 50 / Math.sqrt(3) : 50 / 3)).toBeCloseTo(1, 1); }
    expect(one('a', 7, 'gauss')).toBe(one('a', 7, 'gauss')); expect(one('a', 7, 'gauss')).not.toBe(one('a', 8, 'gauss')); expect(chance('ა')).not.toBe(chance('ბ'));
  });
  it('კონტაქტის წინაღობა წრედს მცირედ ცვლის და დაფის ყველა წრედი ითვლება', () => {
    for (const [id, p] of Object.entries(circuits)) { const a = new Simulation(p), b = new Simulation(vary(p, { contact: 0.03 })); for (let k = 0; k < 50; k++) { a.tick(1e-3); b.tick(1e-3); } expect(b.stuck, id).toBe(false); if (['ohm', 'divider', 'led', 'transistor'].includes(id)) for (const q of p.parts) for (const [pin, i] of Object.entries(a.readings.get(q.uuid)!.i)) expect(Math.abs(b.readings.get(q.uuid)!.i[pin] - i), `${id} ${q.ref}`).toBeLessThan(1e-5 + Math.abs(i) * 0.02); }
    const big = solveDC(vary(circuits.ohm, { contact: 5 })), small = solveDC(circuits.ohm); expect(Math.abs(big.part('R1').i['1'])).toBeLessThan(Math.abs(small.part('R1').i['1']));
    // ელემენტები მართლა განცალკევდა
    expect(build(vary(circuits.ohm, { contact: 0.03 })).els.length).toBeGreaterThan(build(circuits.ohm).els.length);
  });
  it('ელემენტი იცლება იმდენ დროში, რამდენსაც ტევადობა და დენი განსაზღვრავს', () => {
    const cell: Part = { ...circuits.ohm.parts.find((q) => isSource(q.def))!, def: 'cell-aa', params: { ...defaults(defOf('cell-aa')), capacity: 0.1 } }, p = vary({ ...circuits.ohm, parts: circuits.ohm.parts.map((q) => (isSource(q.def) ? cell : { ...q, params: { ...q.params, resistance: 100 } })) }, { drain: 3600 });
    const s = new Simulation(p); for (let k = 0; k < 1000; k++) s.tick(1e-3); // 1 წამი = 1 საათი: დაახლოებით 28 mA 100 mAh-დან
    const left = s.left(cell.uuid)!; expect(left).toBeGreaterThan(68); expect(left).toBeLessThan(74); const u1 = s.readings.get(cell.uuid)!.v['+']; for (let k = 0; k < 6000; k++) s.tick(1e-3); expect(s.left(cell.uuid)).toBeLessThan(3); expect(s.readings.get(cell.uuid)!.v['+']).toBeLessThan(u1 * 0.8); expect(s.stuck).toBe(false);
  });
});

describe('პროფესიონალის ხელსაწყოები', () => {
  it('სპექტრი: ამპლიტუდა, სიხშირე და მართკუთხა სიგნალის ჰარმონიკები', () => {
    const N = 8000, t = Array.from({ length: N }, (_, i) => i / 40000), s = spectrum(t, t.map((x) => 1 + 2 * Math.sin(2 * Math.PI * 1003 * x) + 0.02 * Math.sin(2 * Math.PI * 3009 * x)), 'flat')!, p = peaks(s); expect(s.a[0]).toBeCloseTo(1, 2); expect(p[0].f).toBeCloseTo(1003, -1); expect(p[0].a).toBeCloseTo(2, 1); expect(p[1].a).toBeCloseTo(0.02, 2); expect(distortion(s, 1003)).toBeCloseTo(0.01, 2);
    const q = spectrum(t, t.map((x) => ((x * 500) % 1 < 0.5 ? 1 : -1)), 'hann')!, h = peaks(q, 3); [1, 3, 5].forEach((n, k) => { expect(h[k].f / (500 * n)).toBeCloseTo(1, 1); expect(h[k].a / (4 / Math.PI / n)).toBeCloseTo(1, 0); });
  });
  it('LC მეტრი ნომინალს, ESR-სა და პარალელურ შეერთებას ზომავს', () => {
    const base = circuits.ohm, put = (def: string, params: Record<string, number>, ref: string, a: string, b: string): Part => ({ uuid: ref, ref, def, params: { ...defaults(defOf(def)), ...params }, board: Object.fromEntries(defOf(def).pins.map((p, i) => [p.id, [i ? b : a]])) }), p = (parts: Part[]): Project => ({ ...base, parts, jumpers: [], instruments: [] }), m = (f: number) => ({ kind: 'lcr' as const, uuid: 'm', red: 'a5', black: 'a9', f, as: 'auto' as const });
    const c = measureLC(p([put('capacitor', { capacitance: 1e-7, esr: 0.5 }, 'C1', 'b5', 'b9')]), m(1000))!; expect(c.kind).toBe('C'); expect(c.value / 1e-7).toBeCloseTo(1, 4); expect(c.r).toBeCloseTo(0.5, 1);
    const l = measureLC(p([put('inductor', { inductance: 1e-3, dcr: 2 }, 'L1', 'b5', 'b9')]), m(10000))!; expect(l.kind).toBe('L'); expect(l.value / 1e-3).toBeCloseTo(1, 4); expect(l.r).toBeCloseTo(2, 3); expect(l.q).toBeCloseTo((2 * Math.PI * 10) / 2, 1);
    expect(measureLC(p([put('capacitor', { capacitance: 1e-7 }, 'C1', 'b5', 'b9'), put('capacitor', { capacitance: 1e-7 }, 'C2', 'c5', 'c9')]), m(1000))!.value / 2e-7).toBeCloseTo(1, 4); expect(measureLC(p([]), m(1000))).toBeUndefined;
  });
});
