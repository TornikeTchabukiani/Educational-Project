import { Simulation as Ngspice } from 'eecircuit-engine';
import { describe, expect, it } from 'vitest';
import { circuits } from '../src/content/circuits';
import { drawings, withSheet } from '../src/content/schematics';
import { solveDC } from '../src/engine/simulation';
import { sheetView } from '../src/model/connect';
import type { Analysis, Project } from '../src/model/types';
import { digest, runOn } from '../src/spice/engine';
import { evaluate, parseList, unitOf } from '../src/spice/expr';
import { netlist, sv } from '../src/spice/netlist';

const ng = new Ngspice();
const sheet = (id: keyof typeof circuits, control: Record<string, number> = {}): Project => { const p = sheetView(withSheet(circuits[id] as Project, drawings[id])); return { ...p, parts: p.parts.map((q) => (q.ref in control ? { ...q, control: control[q.ref] } : q)) }; };
async function run(p: Project, analysis: Analysis, directives = '') { const { text, con } = netlist(p, { analysis, directives, sense: true }); const r = digest(await runOn(ng, text)); return { r, get: (e: string) => evaluate(e, { run: r, project: p, con }) }; }

describe('SPICE', () => {
  it('რიცხვების ჩაწერა', () => { expect([4700, 1e6, 1e-7, 0, 2.2e-12, 5, 1e13].map(sv)).toEqual(['4.7k', '1meg', '100n', '0', '2.2p', '5', '10t']); expect(parseList('1k, 2.2k 10u 1meg 3M')).toEqual([1000, 2200, 1e-5, 1e6, 3e6]); });
  it('ნეტლისტში ნახაზის სახელებია', () => { const t = netlist(sheet('divider'), { analysis: { k: 'op' }, directives: '' }).text; expect(t).toMatch(/^R1 VCC N\d 1k$/m); expect(t).toMatch(/^R2 N\d 0 2k$/m); expect(t).not.toContain('VS_'); });
  // მუდმივი რეჟიმი: ორი ძრავა ერთსა და იმავე პასუხს იძლევა ყველა მუდმივი დენის წრედზე
  it.each(['ohm', 'lamp', 'led', 'divider', 'series', 'parallel', 'sources', 'night', 'diode', 'transistor', 'photo', 'thermistor', 'photodiode', 'rheostat', 'zener', 'jfet', 'comparator', 'opamp', 'regulator'] as const)('%s: .op ცოცხალ სიმულაციას ემთხვევა', async (id) => {
    const p = sheet(id), { get } = await run(p, { k: 'op' }), dc = solveDC(p);
    for (const q of p.parts) { const pins = Object.keys(dc.part(q.ref).i); for (const pin of pins) { const want = dc.part(q.ref).i[pin], got = get(`I(${q.ref}:${pin})`).re[0]; expect(Math.abs(got - want), `${q.ref}:${pin} ${got} ${want}`).toBeLessThan((id === 'opamp' ? 5e-5 : 2e-6) + Math.abs(want) * 0.01); } }
  });
  it('.ac: ფილტრის ზღვრული სიხშირე −3 dB-ზეა', async () => {
    const p = sheet('filter'), { r, get } = await run(p, { k: 'ac', from: 1, to: 1e5, points: 50 }), { con } = netlist(p, { analysis: { k: 'op' }, directives: '' });
    const c1 = p.parts.find((q) => q.ref === 'C1')!, R = p.parts.find((q) => q.ref === 'R1')!.params.resistance + 50, f0 = 1 / (2 * Math.PI * R * c1.params.capacitance), db = get(`db(V(${con.netOfPin(c1.uuid, '1')}))`).re, k = r.x!.findIndex((f) => f >= f0);
    expect(r.xKind).toBe('frequency'); expect(db[0]).toBeCloseTo(0, 1); expect(db[k]).toBeGreaterThan(-3.4); expect(db[k]).toBeLessThan(-2.8);
  });
  it('.tran: კონდენსატორი დაუმუხტავად იწყებს', async () => {
    const p = sheet('rc', { SW1: 1 }), C = p.parts.find((q) => q.ref === 'C1')!, { con } = netlist(p, { analysis: { k: 'op' }, directives: '' }), tau = p.parts.find((q) => q.ref === 'R1')!.params.resistance * C.params.capacitance, { r, get } = await run(p, { k: 'tran', stop: 3 * tau, step: tau / 100, start: 0, zero: true });
    const u = get(`V(${con.netOfPin(C.uuid, '+')})`).re, k = r.x!.findIndex((t) => t >= tau); expect(u[0]).toBeLessThan(0.05); expect(u[k]).toBeCloseTo(5 * (1 - Math.exp(-r.x![k] / tau)), 1);
  });
  it('.dc: დიოდის მახასიათებელი და გამოსახულებები', async () => {
    const p = sheet('ohm'), V1 = p.parts.find((q) => q.ref === 'V1')!, { r, get } = await run(p, { k: 'dc', part: V1.uuid, from: 0, to: 10, step: 1 });
    expect(r.x).toHaveLength(11); const res = get('V(VCC)/I(R1)'); expect(unitOf(res)).toBe('Ω'); expect(res.re[5]).toBeCloseTo(1000.1, 0); expect(unitOf(get('P(R1)'))).toBe('W'); expect(get('P(R1)').re[10]).toBeCloseTo(0.1, 3); expect(get('(1+2)*3-4/2').re[0]).toBe(7); expect(() => get('V(არა)')).toThrow(/კვანძი/); expect(() => get('V(VCC')).toThrow();
  });
  it('მწარმოებლის მოდელი და .meas', async () => {
    const base = sheet('transistor'), p = { ...base, parts: base.parts.map((q) => (q.def === 'npn' ? { ...q, model: 'BC547' } : q)) }, model = '.model BC547 NPN(IS=7e-15 BF=375 VAF=69)';
    expect(() => netlist(p, { analysis: { k: 'op' }, directives: '' })).toThrow(/BC547/);
    const { r, get } = await run(p, { k: 'tran', stop: 1e-3, step: 1e-5, start: 0, zero: false }, `${model}\n.meas tran ic MAX I(VS_Q1_1)`); expect(Math.abs(get('I(Q1:C)').re[0] / get('I(Q1:B)').re[0])).toBeGreaterThan(20); expect(r.log.toLowerCase()).toContain('ic');
    const sub = await run({ ...p }, { k: 'op' }, '.subckt BC547 C B E\nQ1 C B E m\n.model m NPN(IS=7e-15 BF=300)\n.ends'); expect(sub.get('I(Q1:C)').re[0]).toBeGreaterThan(1e-4);
  });
  it('მულტივიბრატორი ბოლომდე ითვლება და ირხევა', async () => {
    const p = sheet('blinker'), { r, get } = await run(p, { k: 'tran', stop: 5, step: 5e-3, start: 0, zero: false }); expect(r.cut).toBeUndefined(); expect(r.x!.at(-1)).toBeCloseTo(5, 6); const i = get('I(D1)').re.filter((_, k) => r.x![k] > 2); expect(Math.max(...i)).toBeGreaterThan(1e-3); expect(Math.min(...i)).toBeLessThan(1e-4);
  });
  it('555 ტაიმერის სქემა SPICE-შიც წამში ერთხელ ციმციმებს', async () => {
    const p = sheet('timer555'), { r, get } = await run(p, { k: 'tran', stop: 5, step: 5e-3, start: 0, zero: true }); expect(r.cut).toBeUndefined(); const i = get('I(D1)').re, ups = r.x!.filter((_, k) => k && i[k] > 2e-3 && i[k - 1] <= 2e-3), T = (ups[ups.length - 1] - ups[1]) / (ups.length - 2); expect(T).toBeGreaterThan(0.97); expect(T).toBeLessThan(1.08);
    const real = await run({ ...p, conditions: { temp: 85, spread: true, seed: 3, contact: 0, drain: 0 } }, { k: 'tran', stop: 2, step: 5e-3, start: 0, zero: true }); expect(real.r.cut).toBeUndefined();
  }, 600000);
  it('შეცდომა გასაგებად იხსნება', async () => { await expect(run(sheet('ohm'), { k: 'op' }, 'Rq VCC 0 zz')).rejects.toThrow(); await expect(run(sheet('relay'), { k: 'tran', stop: 0.1, step: 1e-4, start: 0, zero: true })).rejects.toThrow(/singular/); expect(() => netlist(sheet('ohm'), { analysis: { k: 'op' }, directives: '.include a.lib' })).toThrow(/include/); });
});
