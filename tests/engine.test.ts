import { Simulation as Ngspice } from 'eecircuit-engine';
import { describe, expect, it } from 'vitest';
import { circuits } from '../src/content/circuits';
import { build, toSpice } from '../src/engine/build';
import { Circuit, type Placed } from '../src/engine/circuit';
import { rcCharge, rlCurrent } from '../src/engine/reference';
import { measureResistance, Simulation } from '../src/engine/simulation';
import type { El, Project } from '../src/model/types';
import { defaults, elementsOf, library } from '../src/model/library';

const ng = new Ngspice();
async function spice(els: Placed[], analysis: string[]) {
  await ng.start();
  const text = toSpice(els, analysis);
  ng.setNetList(text);
  const r = await ng.runSim();
  const vec = Object.fromEntries(r.data.map((d) => [d.name.toLowerCase(), d.values as number[]]));
  const ids = new Map<string, string>(JSON.parse(text.split('\n').at(-1)!.slice(2)));
  return { time: vec.time, v: (node: string) => (node === '0' ? [0] : vec[`v(${ids.get(node)})`]) };
}
const el = (e: El, node: Record<string, string>, key: string) => ({ ...e, node, key }) as Placed;
const on = (p: Project, control: Record<string, number>): Project => ({ ...p, parts: p.parts.map((q) => (q.ref in control ? { ...q, control: control[q.ref] } : q)) });

describe('ანალიტიკურ ამოხსნებთან', () => {
  it('RC და RL', () => {
    const c = new Circuit();
    c.setElements([el({ k: 'V', a: 'a', b: 'b', v: 5, r: 1e-3 }, { a: 'x', b: '0' }, 'v'), el({ k: 'R', a: 'a', b: 'b', r: 1000 }, { a: 'x', b: 'y' }, 'r'), el({ k: 'C', a: 'a', b: 'b', c: 1e-4, esr: 1e-3 }, { a: 'y', b: '0' }, 'c'),
      el({ k: 'L', a: 'a', b: 'b', l: 1, dcr: 10 }, { a: 'x', b: '0' }, 'l')]);
    let worst = 0;
    for (let i = 0; i < 500; i++) { c.step(1e-3); worst = Math.max(worst, Math.abs(c.voltage('y') - rcCharge(5, 1000, 1e-4, c.time)) / 5, Math.abs(c.current('l')[0] - rlCurrent(5, 10, 1, c.time)) / 0.5); }
    expect(worst).toBeLessThan(0.01);
  });
});

describe('მუდმივი რეჟიმი ngspice-თან, ზღვარი 1%', () => {
  const cases: [string, Project][] = [['ohm', circuits.ohm], ['led', circuits.led], ['divider', circuits.divider], ['delay', on(circuits.delay, { SW1: 1 })], ['night-dark', on(circuits.night, { R3: 0 })], ['night-dusk', on(circuits.night, { R3: 1.3 })], ['night-light', on(circuits.night, { R3: 3 })],
    ['thermistor-cold', on(circuits.thermistor, { TH1: 0 })], ['thermistor-hot', on(circuits.thermistor, { TH1: 100 })], ['photodiode-dark', on(circuits.photodiode, { D1: -1 })], ['photodiode', circuits.photodiode], ['photodiode-sun', on(circuits.photodiode, { D1: 4 })],
    ['microphone', circuits.microphone], ['darlington-off', circuits.darlington], ['darlington', on(circuits.darlington, { SW1: 1 })]];
  it.each(cases)('%s', async (_, p) => {
    const { els } = build(p, { instruments: p.instruments });
    const c = new Circuit(); c.setElements(els);
    expect(c.operatingPoint()).toBe(true);
    const ref = await spice(els, ['.op']);
    for (const n of new Set(els.flatMap((e) => Object.values(e.node)))) expect(Math.abs(c.voltage(n) - ref.v(n)[0]), n).toBeLessThan(0.01 * Math.max(0.05, Math.abs(ref.v(n)[0])));
  });
  // ყოველი ნახევარგამტარი სამუშაო წერტილების ბადეზე
  it.each(['led', 'diode', 'npn', 'pnp', 'nmos', 'zener', 'njfet'])('%s: მახასიათებელი', async (id) => {
    const d = library.get(id)!;
    for (const [u1, u2] of [[5, 0], [5, 1], [5, 3], [5, 5], [0.2, 5], [12, 4], [-5, -3], [-5, -1], [-3, 2]]) {
      const pin = d.pins.map((q) => q.id), rail: Record<string, string> = d.pins.length === 2 ? { [pin[0]]: 'hi', [pin[1]]: '0' } : { [pin[0]]: '0', [pin[1]]: 'mid', [pin[2]]: 'hi' };
      const parts = elementsOf(id, defaults(d), undefined).map((e, i) => {
        const node: Record<string, string> = {};
        for (const [t, n] of Object.entries(e)) if (typeof n === 'string' && t !== 'k') node[t] = n.startsWith('_') ? n : rail[n];
        return { ...e, node, key: `x${i}` } as Placed;
      });
      const els = [...parts, el({ k: 'V', a: 'a', b: 'b', v: u1, r: 220 }, { a: 'hi', b: '0' }, 'v1'), ...(d.pins.length === 3 ? [el({ k: 'V', a: 'a', b: 'b', v: u2, r: 10000 }, { a: 'mid', b: '0' }, 'v2')] : [])];
      const c = new Circuit(); c.setElements(els);
      expect(c.operatingPoint(), `${u1} ${u2}`).toBe(true);
      const ref = await spice(els, ['.op']);
      const i = (u1 - c.voltage('hi')) / 220, r = (u1 - ref.v('hi')[0]) / 220;
      expect(Math.abs(i - r), `${id} ${u1} ${u2}: ${i} / ${r}`).toBeLessThan(0.01 * Math.max(1e-6, Math.abs(r)));
    }
  });
});

describe('დროში ngspice-თან', () => {
  it('დაყოვნების წრედი', async () => {
    const p = on(circuits.delay, { SW1: 1 }), { els, con } = build(p, { instruments: p.instruments }), base = con.netOfPin(p.parts[6].uuid, 'B');
    const c = new Circuit(); c.setElements(els);
    const ref = await spice(els, ['.tran 1m 2 0 1m UIC']), v = ref.v(base);
    let worst = 0;
    for (let i = 1; i <= 2000; i++) { c.step(1e-3); const k = ref.time.findIndex((t) => t >= c.time - 1e-9); if (k > 0 && i > 3) worst = Math.max(worst, Math.abs(c.voltage(base) - v[k])); }
    expect(worst).toBeLessThan(0.01);
  });
  it('მულტივიბრატორის პერიოდი', { timeout: 30000 }, async () => {
    const p: Project = { ...circuits.blinker, instruments: [] }, { els, con } = build(p), node = con.netOfPin(p.parts[7].uuid, 'C');
    const crossings = (t: number[], y: number[]) => { const a: number[] = []; for (let i = 1; i < t.length; i++) if (t[i] > 1 && y[i - 1] < 1 && y[i] >= 1) a.push(t[i]); return a; };
    const sim = new Simulation(p), t: number[] = [], y: number[] = [];
    for (let i = 0; i < 6000; i++) { sim.tick(1e-3); t.push(sim.circuit.time); y.push(sim.circuit.voltage(node)); }
    const mine = crossings(t, y);
    expect(sim.stuck).toBe(false); expect(sim.failures).toEqual([]);
    expect(mine.length).toBeGreaterThan(4);
    const T = (mine.at(-1)! - mine[0]) / (mine.length - 1);
    // ngspice-ს სიმეტრიის დასარღვევად საწყისი ბიძგი სჭირდება
    const ref = await spice(els.map((e) => (e.k === 'Q' && e.key.startsWith(p.parts[7].uuid) ? { ...e, bf: 201 } : e)), ['.tran 1m 6 0 0.5m UIC', '.ic']);
    const his = crossings(ref.time, ref.v(node));
    console.log('პერიოდი', T, his.length > 1 ? (his.at(-1)! - his[0]) / (his.length - 1) : 'ngspice არ დაიძრა');
    if (his.length > 2) expect(Math.abs(T / ((his.at(-1)! - his[0]) / (his.length - 1)) - 1)).toBeLessThan(0.02);
  });
});

describe('ხელსაწყოები და დაზიანება', () => {
  const run = (p: Project, s: number) => { const sim = new Simulation(p); for (let i = 0; i < s * 1000; i++) sim.tick(1e-3); return sim; };
  it('ამპერმეტრი და ვოლტმეტრი', () => {
    expect([...run(circuits.ohm, 0.1).meters().values()][0]).toBeCloseTo(0.005, 5);
    expect([...run(circuits.divider, 0.1).meters().values()][0]).toBeCloseTo(3.333, 2);
  });
  it('ომმეტრი წინაღობას ზომავს', () => {
    expect(measureResistance(circuits.divider, { kind: 'meter', uuid: 'm', mode: 'R', red: 'a10', black: 'b15' })! / 2000).toBeCloseTo(1, 3);
    expect(measureResistance(circuits.divider, { kind: 'meter', uuid: 'm', mode: 'R', red: 'a20', black: 'b15' })).toBeUndefined();
  });
  it('შუქდიოდი რეზისტორის გარეშე იწვის, რეზისტორით არა', () => {
    expect(run(circuits.led, 5).failures).toEqual([]);
    const bare = { ...circuits.led, parts: circuits.led.parts.filter((q) => q.def !== 'resistor'), jumpers: [...circuits.led.jumpers, { uuid: 'j', from: 'b5', to: 'b10', color: '#000' }] };
    expect(run(bare, 1).failures.map((f) => f.ref)).toEqual(['D1']);
  });
  it('რამდენიმე ამპერმეტრი ერთსა და იმავე დენს აჩვენებს', () => { const [a, b] = [...run(circuits.current, 0.1).meters().values()]; expect(a).toBeCloseTo(b!, 8); expect(a!).toBeGreaterThan(0.008); });
  it('მოკლე ჩართვისას კვების ბლოკი დენს ზღუდავს', () => {
    const p = { ...circuits.ohm, instruments: [], jumpers: [{ uuid: 'j', from: 'FP5', to: 'a5', color: '#000000' }, { uuid: 'k', from: 'c5', to: 'c6', color: '#000000' }, { uuid: 'l', from: 'a6', to: 'FN5', color: '#000000' }] };
    const s = run({ ...p, parts: p.parts.slice(0, 1) }, 0.1); expect(s.limiting.size === 1 || s.readings.get(p.parts[0].uuid)!.i['+'] < -0.49).toBe(true);
  });
  it('CC რეჟიმი: შუქდიოდი რეზისტორის გარეშეც უვნებელია, თუ დენი 15 mA-ზეა შეზღუდული', async () => {
    const p: Project = { ...circuits.led, parts: circuits.led.parts.map((q) => (q.ref === 'V1' ? { ...q, params: { voltage: 5, current: 0.015 } } : q.ref === 'R1' ? { ...q, params: { ...q.params, resistance: 1 } } : q)) };
    const s = run(p, 1); expect(s.failures).toEqual([]); expect(s.limiting.size).toBe(1); expect(s.readings.get(p.parts[2].uuid)!.i.A).toBeCloseTo(0.015, 4);
    const { els } = build(p), ref = await spice(els, ['.op']), top = els.find((e) => e.k === 'V')!.node.a; expect(Math.abs(s.circuit.voltage(top) / ref.v(top)[0] - 1)).toBeLessThan(0.01);
  });
  it('ოსცილოსკოპი ძაბვასა და დენს ერთად წერს', () => {
    const r1 = circuits.divider.parts[1].uuid, s = run({ ...circuits.divider, instruments: [{ kind: 'scope', uuid: 's', view: 'xy', span: 1, channels: [{ id: 'v', source: 'V', red: 'b10', black: 'FN13' }, { id: 'i', source: 'A', part: r1 }] }] }, 0.2);
    expect(s.trace.t).toHaveLength(200); expect(s.trace.y.get('v')!.at(-1)).toBeCloseTo(3.333, 2); expect(s.trace.y.get('i')!.at(-1)).toBeCloseTo(5 / 3000, 6);
  });
});

describe('ცვლადი ძაბვა, რელე და წყაროები', () => {
  const part = (p: Project, ref: string) => p.parts.find((q) => q.ref === ref)!, run = (s: Simulation, n: number, h = 1e-3) => { for (let i = 0; i < n; i++) s.tick(h); return s; };
  // ფილტრი თავის ზღვრულ სიხშირეზე: ფაზის და ამპლიტუდის შეცდომა აქ ყველაზე კარგად ჩანს
  it.each([[0, 'სინუსი'], [1, 'მართკუთხა'], [2, 'სამკუთხა']])('გენერატორი ngspice-თან: %s', async (shape) => {
    const p: Project = { ...circuits.filter, instruments: [], parts: circuits.filter.parts.map((q) => (q.def === 'generator' ? { ...q, params: { ...q.params, frequency: 159, shape } } : q)) }, { els, con } = build(p), out = con.netOfPin(part(p, 'C1').uuid, '1');
    const T = 1 / 159, h = T / 40, c = new Circuit(); c.setElements(els); const ref = await spice(els, [`.tran ${T / 400} ${6 * T} 0 ${T / 400} UIC`]), v = ref.v(out);
    let worst = 0; for (let i = 1; i <= 230; i++) { c.step(h); if (i < 5) continue; const k = ref.time.findIndex((t) => t >= c.time); const f = (c.time - ref.time[k - 1]) / (ref.time[k] - ref.time[k - 1]); worst = Math.max(worst, Math.abs(c.voltage(out) - (v[k - 1] + f * (v[k] - v[k - 1])))); }
    expect(worst).toBeLessThan(0.05);
  });
  it('მულტიმეტრი: საშუალო ნულია, RMS ამპლიტუდა / √2', () => {
    const s = run(new Simulation(circuits.ac), 400, 5e-4), [dc, ac] = [...s.meters().values()], u = (5 * 1000) / 1050;
    expect(Math.abs(dc!)).toBeLessThan(0.01); expect(ac! / (u / Math.SQRT2)).toBeCloseTo(1, 2);
  });
  it('რელე ირთვება, ითიშება და კოჭის ძაბვა ნაპერწკლით იზღუდება', () => {
    const relay = part(circuits.relay, 'K1').uuid, s = new Simulation(circuits.relay); run(s, 50); expect(s.relay(relay)).toBe(0);
    s.update(on(circuits.relay, { SW1: 1 })); run(s, 250); expect(s.relay(relay)).toBe(1); expect([...s.meters().values()][0]).toBeCloseTo(0.05, 3);
    s.update(circuits.relay); let peak = 0; for (let i = 0; i < 40; i++) { s.tick(1e-3); peak = Math.max(peak, Math.abs(s.holeVoltage('a4'))); } expect(s.relay(relay)).toBe(0); expect(s.stuck).toBe(false); expect(peak).toBeLessThan(400);
    const p: Project = { ...circuits.coil, instruments: [{ kind: 'scope', uuid: 's', view: 'yt', span: 1, channels: [{ id: 'v', source: 'V', red: 'e4', black: 'FN5' }] }], jumpers: [...circuits.coil.jumpers, { uuid: 'g', from: 'a14', to: 'FN12', color: '#000000' }] }, t = new Simulation(on(p, { SW1: 1 })); run(t, 500); t.update(p); run(t, 5);
    const spark = Math.min(...t.trace.y.get('v')!.slice(-60)); expect(spark).toBeLessThan(-250); expect(spark).toBeGreaterThan(-400);
  });
  it('ელემენტის ძაბვა დატვირთვისას შიდა წინაღობით ეცემა, მოკლე ჩართვისას კი ელემენტი ზიანდება', () => {
    const cell = (r: number): Project => ({ ...circuits.ohm, instruments: [], jumpers: [...circuits.ohm.jumpers, { uuid: 'g', from: 'a10', to: 'FN10', color: '#000000' }], parts: [{ uuid: 'b', ref: 'BT1', def: 'battery-9v', params: defaults(library.get('battery-9v')!), board: { '+': ['FP1'], '-': ['FN1'] } }, { ...part(circuits.ohm, 'R1'), params: { resistance: r, power: 50 } }] });
    const s = run(new Simulation(cell(100)), 200), r = s.readings.get('b')!; expect(r.v['+'] - r.v['-']).toBeCloseTo((9 * 100) / 101.7, 3); expect(s.failures).toEqual([]);
    expect(run(new Simulation(cell(0.1)), 12000).failures.map((f) => f.ref)).toEqual(['BT1']);
  });
  it('სწრაფი სიგნალი: სიმულაცია ნაბიჯს თავად აწვრილებს', () => {
    const p: Project = { ...circuits.ac, parts: circuits.ac.parts.map((q) => (q.def === 'generator' ? { ...q, params: { ...q.params, frequency: 1000 } } : q)) }, s = new Simulation(p); for (let i = 0; i < 40; i++) s.advance(0.016, 0.1);
    expect([...s.meters().values()][1]! / ((5 * 1000) / 1050 / Math.SQRT2)).toBeCloseTo(1, 2); expect(s.pace).toBeGreaterThan(0.9);
  });
});

describe('სენსორები და ხმა', () => {
  const last = (p: Project, seconds = 0.5) => { const s = new Simulation(p); for (let i = 0; i < seconds * 60; i++) s.advance(1 / 60, 1); return [...s.meters().values()] as number[]; };
  it('თერმისტორის წინაღობა 25 °C-ზე ნომინალურია, 50 °C-ზე 2.8-ჯერ ნაკლები', () => {
    const u = (t: number) => last(on(circuits.thermistor, { TH1: t }), 0.3)[0], r = (t: number) => (1e4 * u(t)) / (5 - u(t));
    expect(r(25)).toBeCloseTo(1e4, -2); expect(r(25) / r(50)).toBeCloseTo(2.79, 1);
  });
  it('ფოტოდენი განათების პროპორციულია', () => { const i = (e: number) => last(on(circuits.photodiode, { D1: e }), 0.3)[0]; expect(i(3)).toBeCloseTo(7e-5, 7); expect(i(3) / i(2)).toBeCloseTo(10, 1); });
  it('მიკროფონის სიგნალი 20 dB-ზე ათჯერ იზრდება', () => { const u = (d: number) => last(on(circuits.microphone, { MK1: d }))[1]; expect(u(94) / u(74)).toBeCloseTo(10, 0); expect(u(94)).toBeGreaterThan(0.007); expect(u(94)).toBeLessThan(0.01); });
  it('დინამიკზე გენერატორის ძაბვის მხოლოდ ნაწილი მოდის', () => { const [i, u] = last(circuits.speaker); expect(i).toBeCloseTo(5 / Math.SQRT2 / 58, 3); expect(u).toBeCloseTo(i * 8, 2); });
  it('ორი ნათურა: კოჭასთან ჩართული აშკარად იგვიანებს, გამორთვის შემდეგ კი ორივე ცოტა ხანს ანათებს', () => {
    const p = circuits.twolamps as Project, id = (ref: string) => p.parts.find((q) => q.ref === ref)!.uuid, at = (on: number): Project => ({ ...p, parts: p.parts.map((q) => (q.ref === 'SW1' ? { ...q, control: on } : q)) }), s = new Simulation(at(0)), heat = (ref: string) => { s.brightness(id(ref)); s.tick(1e-3); return s.brightness(id(ref))!; };
    for (let k = 0; k < 20; k++) s.tick(1e-3); s.update(at(1)); const lit = [0, 0]; for (let k = 1; k < 2500; k++) (['LA1', 'LA2'] as const).forEach((r, i) => { if (!lit[i] && heat(r) > 1800) lit[i] = k * 2; });
    expect(lit[0]).toBeGreaterThan(0); expect(lit[1] - lit[0], String(lit)).toBeGreaterThan(300); expect(lit[1], String(lit)).toBeLessThan(2500); for (let k = 0; k < 4000; k++) s.tick(1e-3); expect(Math.abs(heat('LA1') - heat('LA2'))).toBeLessThan(60);
    s.update(at(0)); for (let k = 0; k < 150; k++) s.tick(1e-3); expect(heat('LA1')).toBeGreaterThan(1200); expect(heat('LA2')).toBeGreaterThan(1200); for (const q of p.parts) expect(s.isBroken(q.uuid), q.ref).toBe(false);
  });
  it('ემძ და შიდა წინაღობა ორი გაზომვით: 4.5 V და 20 Ω', () => {
    const p = circuits.emf as Project, read = (k: number) => { const s = new Simulation({ ...p, parts: p.parts.map((q) => (q.ref === 'RV1' ? { ...q, control: k } : q)) }); for (let i = 0; i < 400; i++) s.tick(1e-3); for (const q of p.parts) expect(s.isBroken(q.uuid), q.ref).toBe(false); const m = s.meters(); return p.instruments.map((q) => Math.abs(m.get(q.uuid)!)); };
    const [i1, u1] = read(0.9), [i2, u2] = read(0.1), r = (u1 - u2) / (i2 - i1); expect(r).toBeCloseTo(20, 1); expect(u1 + i1 * r).toBeCloseTo(4.5, 2); read(0); read(1);
  });
  it('ნათურა ნომინალურ რეჟიმში 0.3 A-ს მოიხმარს, ნახევარ ძაბვაზე კი ნახევარზე მეტს', () => { const at = (voltage: number, t = 1) => last({ ...circuits.lamp, parts: circuits.lamp.parts.map((q) => (q.def === 'supply' ? { ...q, params: { ...q.params, voltage } } : q)) }, t)[0]; expect(at(6)).toBeCloseTo(0.3 * (6 - 0.03) / 6, 2); expect(at(3) / at(6)).toBeGreaterThan(0.62); expect(at(3) / at(6)).toBeLessThan(0.75); });
  it('ცივი ნათურა ჩართვისას ათჯერ მეტ დენს მოიხმარს, ორმაგ ძაბვაზე კი იწვება', () => {
    const p = (voltage: number): Project => ({ ...circuits.lamp, parts: circuits.lamp.parts.map((q) => (q.def === 'supply' ? { ...q, params: { voltage, current: 10 } } : q)) }), id = circuits.lamp.parts[1].uuid, s = new Simulation(p(6)); s.tick(1e-6); const first = Math.abs(s.readings.get(id)!.i['1']); for (let k = 0; k < 2000; k++) s.tick(1e-3); expect(first / Math.abs(s.readings.get(id)!.i['1'])).toBeGreaterThan(9); expect(s.isBroken(id)).toBe(false); expect(s.circuit.heat(`${id}:0`)).toBeGreaterThan(2300);
    const hot = new Simulation(p(12)); for (let k = 0; k < 6000; k++) hot.tick(1e-3); expect(hot.isBroken(id)).toBe(true);
  });
  it('ნათურის გახურება SPICE-ის გამოთვლას ემთხვევა', async () => {
    const els = [el({ k: 'V', a: 'a', b: 'b', v: 6, r: 1 }, { a: 'x', b: '0' }, 'v'), el({ k: 'F', a: 'a', b: 'b', u: 6, i: 0.3, ta: 300 }, { a: 'x', b: '0' }, 'f')], r = await spice(els, ['.tran 0.1m 0.2 0 0.1m uic']), u = r.v('x'), c = new Circuit(); c.setElements(els); let k = 0, worst = 0;
    for (let i = 0; i < 2000; i++) { c.step(1e-4); while (k < r.time.length - 1 && r.time[k] < c.time) k++; if (i > 5) worst = Math.max(worst, Math.abs(c.voltage('x') - u[k])); } expect(worst).toBeLessThan(0.06);
  });
  it('დარლინგტონის წყვილი მიკროამპერებით მილიამპერებს მართავს', () => { const [b, c] = last(on(circuits.darlington, { SW1: 1 }), 0.3); expect(c / b).toBeGreaterThan(1500); });
});
