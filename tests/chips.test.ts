import { describe, expect, it } from 'vitest';
import { circuits } from '../src/content/circuits';
import { chain, compare, depletion, jfetId, opOut, regulate, zenerPoint } from '../src/content/FigChip';
import { Simulation, solveDC } from '../src/engine/simulation';
import { defaults, defOf } from '../src/model/library';
import { fits, idlePins } from '../src/model/board';
import type { Params, Project } from '../src/model/types';

const vary = (p: Project, o: Record<string, { params?: Params; control?: number }>): Project => ({ ...p, parts: p.parts.map((q) => ({ ...q, params: { ...q.params, ...o[q.ref]?.params }, control: o[q.ref]?.control ?? q.control })) });
const run = (p: Project, s = 0.2) => { const sim = new Simulation(p); for (let i = 0; i < s * 1000; i++) sim.tick(1e-3); expect(sim.stuck).toBe(false); expect(sim.failures).toEqual([]); return [...sim.meters().values()] as number[]; };

describe('სტაბილიტრონი, JFET და მიკროსქემები', () => {
  it('სტაბილიტრონი ძაბვას აკავებს', () => { for (const u of [8, 10, 12, 15]) expect(run(vary(circuits.zener, { V1: { params: { voltage: u } } }))[0]).toBeCloseTo(5.1, 0); expect(run(vary(circuits.zener, { V1: { params: { voltage: 4 } } }))[0]).toBeCloseTo((4 * 2200) / 2670, 1); });
  it('JFET დენის წყაროა', () => { const i = [6, 9, 15].map((u) => run(vary(circuits.jfet, { V1: { params: { voltage: u } } }))[0]); expect(i[2] / i[0]).toBeLessThan(1.06); expect(i[1]).toBeGreaterThan(5e-4); expect(run(vary(circuits.jfet, { RV1: { control: 0 } }))[0]).toBeCloseTo(3e-3, 3); });
  it('კომპარატორი სიბნელეში შუქდიოდს რთავს', () => { const i = (lx: number) => solveDC(vary(circuits.comparator, { R3: { control: lx } })).part('D1').i.A; expect(i(0)).toBeGreaterThan(5e-3); expect(i(3)).toBeLessThan(1e-6); });
  it('გამაძლიერებელი სამჯერ აძლიერებს და კვების ძაბვას ვერ აღემატება', () => { for (const c of [0.98, 0.9, 0.8]) { const [a, b] = run(vary(circuits.opamp, { RV1: { control: c } })); expect(b / a).toBeCloseTo(3, 1); } expect(run(vary(circuits.opamp, { RV1: { control: 0.3 } }))[1]).toBeCloseTo(7.5, 1); });
  it('სტაბილიზატორი დატვირთვისა და კვების ცვლილებას უძლებს', () => { for (const u of [10, 12, 15]) for (const c of [0, 0.5, 1]) expect(run(vary(circuits.regulator, { V1: { params: { voltage: u } }, RV1: { control: c } }))[0], `${u} ${c}`).toBeCloseTo(5.08, 1); });
  it('შმიტის ტრიგერს ჰისტერეზისი აქვს და გენერატორი ირხევა', () => {
    // ოპერაციული გამაძლიერებელი, დადებითი უკუკავშირი 10k/10k, უარყოფით შესავალზე RC
    const base = circuits.opamp, u = base.parts.find((q) => q.ref === 'U1')!, r = base.parts.find((q) => q.ref === 'R1')!, mk = (ref: string, a: string, b: string, x: number) => ({ ...r, uuid: ref, ref, params: { ...r.params, resistance: x }, board: { 1: [a], 2: [b] } });
    const p: Project = { ...base, instruments: [], parts: [base.parts[0], u, mk('Ra', 'c10', 'c15', 1e4), mk('Rb', 'b15', 'b20', 1e4), mk('Rd', 'g15', 'g20', 1e4), mk('Rc', 'd10', 'd6', 1e4), { uuid: 'C', ref: 'C1', def: 'capacitor', params: { ...defaults(defOf('capacitor')), capacitance: 1e-5 }, board: { 1: ['b6'], 2: ['b8'] } }],
      jumpers: ([['BP9', 'j10'], ['a13', 'FN11'], ['a20', 'FN17'], ['b12', 'd15'], ['j20', 'BP17'], ['j15', 'e15'], ['a6', 'b11'], ['a8', 'FN7']] as const).map(([from, to], i) => ({ uuid: `j${i}`, from, to, color: '#000' })) };
    const sim = new Simulation(p), y: number[] = []; for (let i = 0; i < 1500; i++) { sim.tick(1e-3); y.push(sim.readings.get(u.uuid)!.v.OUT); } expect(sim.stuck).toBe(false);
    const flips = y.filter((v, i) => i && v > 4 !== y[i - 1] > 4).length; expect(Math.max(...y)).toBeGreaterThan(6.5); expect(Math.min(...y)).toBeLessThan(0.5); expect(flips).toBeGreaterThan(6);
  });
  it('კორპუსის ქვეშ სხვა კომპონენტი ვერ დაიდება', () => { const p = circuits.opamp, d = defOf('resistor'); expect(idlePins(defOf('opamp'), p.parts[1].board)).toEqual(['f11', 'f12', 'f13']); expect(fits(p, d, { 1: ['f12'], 2: ['j18'] })).toBe(false); expect(fits(p, d, { 1: ['g12'], 2: ['j18'] })).toBe(true); });
});

describe('მე-4 თავის ანიმაციები', () => {
  it('სტატიებში მოყვანილ რიცხვებს იძლევა', () => {
    expect(chain(2, 0, 1)).toHaveLength(2); expect(chain(20, 0, 1)[19] - chain(20, 0, 1)[0]).toBeLessThan(2);
    expect(depletion(0)).toBeCloseTo(0.43, 2); expect(depletion(-5)).toBeCloseTo(1.2, 1);
    expect(zenerPoint(12, 470, 2200).u).toBeCloseTo(5.22, 1); expect(zenerPoint(12, 470, 330).i).toBe(0);
    expect(jfetId(-1, 6)).toBeCloseTo(0.75, 3); expect(jfetId(-2, 6)).toBe(0);
    const noisy = [2, 2.6, 2.4, 2.6, 2.4, 3]; const flips = (h: number) => compare(noisy, 2.5, h).filter((x, i, a) => i && x !== a[i - 1]).length; expect(flips(0)).toBe(5); expect(flips(0.4)).toBe(1);
    expect(opOut(0, 1, 2)).toBe(3); expect(opOut(1, 1, 2)).toBe(-2); expect(opOut(0, 5, 9)).toBe(10.5);
    expect(regulate(12, 0.5).heat).toBeCloseTo(3.5, 3);
  });
});
