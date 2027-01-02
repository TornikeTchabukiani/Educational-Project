import { Simulation as Ngspice } from 'eecircuit-engine';
import { describe, expect, it } from 'vitest';
import { toKicad } from '../src/kicad/export';
import { Circuit, type Placed } from '../src/engine/circuit';
import { chipDefs, chipGroups } from '../src/model/chips';
import { offered } from '../src/model/library';
import { circuits } from '../src/content/circuits';
import { Simulation } from '../src/engine/simulation';
import { parseProject } from '../src/ui/store';
import { spiceLogic, type Logic } from '../src/model/logic';
import { chance } from '../src/model/real';
import type { El } from '../src/model/types';
import { digest, runOn } from '../src/spice/engine';

const ng = new Ngspice(), T = 1e-6;
const chip = (id: string) => chipDefs.find((d) => d.id === id)!, inputsOf = (g: Logic) => [...new Set(g.senses.flatMap((s) => [s.a, s.b]))].filter((n) => !/^(_t|GND|CTRL)$/.test(n));
/** მიკროსქემა ცალკე: ყოველი შესავალი წყაროა, ყოველი გამოსავალი კი 100 kΩ-ით შუა ძაბვასთან, რომ გათიშული მდგომარეობაც გამოჩნდეს. */
export function bench(id: string) {
  const d = chip(id), els = d.elements({ iMax: 1 }, 0, 27), g = (els.find((e) => e.k === 'G') as Extract<El, { k: 'G' }>).logic, ins = inputsOf(g), outs = [...new Set([...g.drives.map((q) => q.pin), ...g.ties.flatMap((t) => [t.a, t.b])])].filter((p) => !/VEE|GND/.test(p));
  const c = new Circuit(), level: Record<string, number> = Object.fromEntries(ins.map((p) => [p, 0])), G0 = (n: string) => (n === g.vn ? '0' : n);
  const place = (e: El, key: string): Placed => ({ ...e, key, node: e.k === 'G' ? Object.fromEntries(e.logic.nodes.map((n) => [n, G0(n)])) : Object.fromEntries(['a', 'b'].map((t) => [t, G0((e as unknown as Record<string, string>)[t])])) }) as Placed;
  const V = (key: string, node: string, v: number, r = 1): Placed => ({ k: 'V', a: 'a', b: 'b', v, r, key, node: { a: node, b: '0' } });
  const list = () => [V('cc', 'VCC', 5, 0.01), ...ins.map((p) => V(`i${p}`, p, level[p] * 5, outs.includes(p) ? 1e4 : 1)), ...outs.map((p) => V(`o${p}`, p, 2.5 + (g.ties.length ? outs.indexOf(p) * 0.2 : 0), 1e5)), ...els.map((e, i) => place(e, `u${i}`))];
  c.setElements(list());
  return { c, g, ins, outs, els, set(v: Record<string, number>, h = T) { Object.assign(level, v); c.tune(list()); expect(c.step(h)).toBe(true); }, out: (p: string) => c.voltage(p), bit: (p: string) => (c.voltage(p) > 4 ? 1 : c.voltage(p) < 1 ? 0 : -1), num: (ps: string) => ps.split(' ').reduce((s, p, i) => s + (c.voltage(p) > 2.5 ? 2 ** i : 0), 0), level };
}
const pulse = (b: ReturnType<typeof bench>, p: string, n = 1, idle = 0) => { for (let i = 0; i < n; i++) { b.set({ [p]: 1 - idle }); b.set({ [p]: idle }); } };
const ones = (s: string) => Object.fromEntries(s.split(' ').map((p) => [p, 1]));

describe('სახელოსნოს სია', () => {
  it('36 მიკროსქემა რჩება და ყველა მზა წრედი მათით არის აწყობილი', () => {
    expect(offered.filter((d) => d.box && d.id !== 'nano')).toHaveLength(36); expect(chipDefs).toHaveLength(82);
    for (const [k, p] of Object.entries(circuits)) for (const q of p.parts) expect(offered.some((d) => d.id === q.def), `${k}: ${q.def}`).toBe(true);
    for (const g of chipGroups) expect(offered.some((d) => d.group === g), g).toBe(true);
  });
  it('სიიდან ამოღებული მიკროსქემა ძველ ფაილში ისევ მუშაობს', () => {
    // 74HC132 ფეხებით 74HC00-ს ემთხვევა, ამიტომ იმავე წრედში ჯდება
    const p = circuits.gates, old = parseProject(JSON.stringify({ ...p, parts: p.parts.map((q) => (q.def === 'hc00' ? { ...q, def: 'hc132' } : q)) })); expect(old.parts.some((q) => q.def === 'hc132')).toBe(true);
    const s = new Simulation(old), out = (a: number, b: number) => { s.update({ ...old, parts: old.parts.map((q) => (q.ref === 'SW1' ? { ...q, control: a } : q.ref === 'SW2' ? { ...q, control: b } : q)) }); for (let i = 0; i < 20; i++) s.tick(1e-3); return s.holeVoltage('c14')! > 2.5 ? 1 : 0; };
    expect([out(0, 0), out(0, 1), out(1, 0), out(1, 1)]).toEqual([1, 1, 1, 0]);
  });
});

describe('ლოგიკური მიკროსქემები', () => {
  it('ფეხები ბადეზეა, ერთმანეთს არ ემთხვევა და KiCad-ის ფაილიც სწორია', () => {
    for (const d of chipDefs) { expect(new Set(d.pins.map((p) => `${p.x},${p.y}`)).size, d.id).toBe(d.pins.length); expect([8, 14, 16, 20]).toContain(d.pins.length); expect(new Set(d.pins.map((p) => p.id)).size, d.id).toBe(d.pins.length); for (const p of d.pins) for (const v of [p.x, p.y]) expect(Math.abs(v / 2.54 - Math.round(v / 2.54)), `${d.id} ${p.id}`).toBeLessThan(1e-3); }
    const parts = chipDefs.map((d, i) => ({ uuid: `u${i}`, ref: `U${i + 1}`, def: d.id, params: { iMax: 0.025 }, board: Object.fromEntries(d.pins.map((p, k) => [p.id, [k < d.pins.length / 2 ? `e${k + 1}` : `f${d.pins.length - k}`]])) }));
    for (const p of parts) { const f = toKicad({ format: 'electro-project', version: 2, uuid: 'p', title: 't', source: 'board', parts: [p], jumpers: [], instruments: [] }, 'c')['c.kicad_sch']; let n = 0; for (const c of f.replace(/"(\\.|[^"\\])*"/g, '')) { if (c === '(') n++; if (c === ')') n--; } expect(n, p.def).toBe(0); expect(f).toContain('DIP-'); }
  });
  it('ელემენტების ჭეშმარიტების ცხრილები', () => {
    const table: Record<string, (a: number, b: number) => number> = { hc00: (a, b) => 1 - (a & b), hc02: (a, b) => 1 - (a | b), hc08: (a, b) => a & b, hc32: (a, b) => a | b, hc86: (a, b) => a ^ b, hc132: (a, b) => 1 - (a & b), hc7266: (a, b) => 1 - (a ^ b) };
    for (const [id, f] of Object.entries(table)) { const b = bench(id); for (let k = 0; k < 4; k++) { b.set({ '1A': k & 1, '1B': k >> 1, '4A': k >> 1, '4B': 0 }); expect(b.bit('1Y'), `${id} ${k}`).toBe(f(k & 1, k >> 1)); expect(b.bit('4Y')).toBe(f(k >> 1, 0)); } }
  });
  it('მთვლელები სწორად ითვლის და გადაიტანს', () => {
    for (const [id, mod] of [['hc161', 16], ['hc160', 10], ['hc163', 16], ['hc162', 10]] as const) { const b = bench(id); b.set(ones('CLRn LOADn ENP ENT')); for (let k = 1; k <= 23; k++) { pulse(b, 'CLK'); expect(b.num('QA QB QC QD'), `${id} ${k}`).toBe(k % mod); expect(b.bit('RCO')).toBe(k % mod === mod - 1 ? 1 : 0); } b.set({ LOADn: 0, A: 1, B: 0, C: 1 }); pulse(b, 'CLK'); expect(b.num('QA QB QC QD')).toBe(5); b.set({ CLRn: 0 }); expect(b.num('QA QB QC QD')).toBe(id === 'hc161' || id === 'hc160' ? 0 : 5); pulse(b, 'CLK'); expect(b.num('QA QB QC QD')).toBe(0); }
    for (const [id, mod] of [['hc191', 16], ['hc190', 10]] as const) { const b = bench(id); b.set({ LOADn: 1 }); for (let k = 1; k <= 12; k++) { pulse(b, 'CLK'); expect(b.num('QA QB QC QD')).toBe(k % mod); } b.set({ DU: 1 }); for (let k = 11; k >= -3; k--) { pulse(b, 'CLK'); expect(b.num('QA QB QC QD'), `${id} ${k}`).toBe((k + mod) % mod); } }
    for (const [id, mod] of [['hc193', 16], ['hc192', 10]] as const) { const b = bench(id); b.set(ones('LOADn UP DOWN')); for (let k = 1; k <= 12; k++) { pulse(b, 'UP', 1, 1); expect(b.num('QA QB QC QD'), `${id} ${k}`).toBe(k % mod); } for (let k = 11; k >= -3; k--) { pulse(b, 'DOWN', 1, 1); expect(b.num('QA QB QC QD'), `${id} ${k}`).toBe((k + mod) % mod); } }
    const b = bench('hc393'); b.set({}); pulse(b, '1CKn', 13); expect(b.num('1QA 1QB 1QC 1QD')).toBe(13); const e = bench('hc390'); e.set({}); pulse(e, '1CKBn', 7); expect(e.num('1QB 1QC 1QD')).toBe(2); const f = bench('hc4040'); f.set({}); pulse(f, 'CLKn', 300); expect(f.num('Q1 Q2 Q3 Q4 Q5 Q6 Q7 Q8 Q9 Q10')).toBe(300);
    const r = bench('hc4017'); r.set({}); for (let k = 1; k < 14; k++) { pulse(r, 'CLK'); expect(r.outs.filter((p) => /^Q/.test(p) && r.bit(p) === 1)).toEqual([`Q${k % 10}`]); expect(r.bit('CO')).toBe(k % 10 < 5 ? 1 : 0); }
  });
  it('ტრიგერები, ლაჩები და რეგისტრები', () => {
    const d = bench('hc74'); d.set(ones('1CLRn 1PREn 2CLRn 2PREn')); d.set({ '1D': 1 }); expect(d.bit('1Q')).toBe(0); pulse(d, '1CLK'); expect([d.bit('1Q'), d.bit('1Qn')]).toEqual([1, 0]); d.set({ '1D': 0 }); expect(d.bit('1Q')).toBe(1); d.set({ '1CLRn': 0 }); expect(d.bit('1Q')).toBe(0);
    const j = bench('hc112'); j.set(ones('1CLRn 1PREn 1J 1K 1CLKn')); const seen = Array.from({ length: 4 }, () => { pulse(j, '1CLKn', 1, 1); return j.bit('1Q'); }); expect(seen).toEqual([1, 0, 1, 0]);
    const s = bench('hc595'), byte = 0b10110010; s.set(ones('SRCLRn')); for (let k = 7; k >= 0; k--) { s.set({ SER: (byte >> k) & 1 }); pulse(s, 'SRCLK'); } const all = 'QA QB QC QD QE QF QG QH'; expect(s.num(all)).toBe(0); pulse(s, 'RCLK'); expect(s.num(all)).toBe(byte); s.set({ OEn: 1 }); expect(s.bit('QA')).toBe(-1);
    const p = bench('hc165'); p.set({ A: 1, D: 1, H: 1 }); p.set({ SHLDn: 1 }); const bits: number[] = []; for (let k = 0; k < 8; k++) { bits.push(p.bit('QH')); pulse(p, 'CLK'); } expect(bits).toEqual([1, 0, 0, 0, 1, 0, 0, 1]);
    const l = bench('hc573'); l.set({ LE: 1, '1D': 1 }); expect(l.bit('1Q')).toBe(1); l.set({ LE: 0 }); l.set({ '1D': 0 }); expect(l.bit('1Q')).toBe(1);
  });
  it('დეკოდერები, მულტიპლექსერები და არითმეტიკა', () => {
    const add = bench('hc283'), mag = bench('hc85'); mag.set({ IEQ: 1 }); for (let k = 0; k < 40; k++) { const a = Math.floor(chance(`a${k}`) * 16), b = Math.floor(chance(`b${k}`) * 16), c = k & 1, bits = (n: string, v: number, from: number) => Object.fromEntries([0, 1, 2, 3].map((i) => [`${n}${i + from}`, (v >> i) & 1])); add.set({ ...bits('A', a, 1), ...bits('B', b, 1), CIN: c }); expect(add.num('S1 S2 S3 S4 CO')).toBe(a + b + c); mag.set({ ...bits('A', a, 0), ...bits('B', b, 0) }); expect([mag.bit('GT'), mag.bit('EQ'), mag.bit('LT')]).toEqual([+(a > b), +(a === b), +(a < b)]); }
    const d = bench('hc138'); d.set({ G1: 1, A: 1, C: 1 }); expect(d.outs.filter((p) => d.bit(p) === 0)).toEqual(['Y5']); const e = bench('hc147'); e.set(ones('I1n I2n I3n I4n I5n I6n I7n I8n I9n')); expect(e.num('An Bn Cn Dn')).toBe(15); e.set({ I3n: 0, I6n: 0 }); expect(15 - e.num('An Bn Cn Dn')).toBe(6);
    const m = bench('hc151'); m.set({ D6: 1, B: 1, C: 1 }); expect([m.bit('Y'), m.bit('Yn')]).toEqual([1, 0]);
    // ციფრების სეგმენტები: a=1, b=2, c=4, d=8, e=16, f=32, g=64
    const seg = bench('hc4511'), want = [63, 6, 91, 79, 102, 109, 124, 7, 127, 103]; seg.set(ones('LTn BIn')); want.forEach((w, k) => { seg.set({ A: k & 1, B: (k >> 1) & 1, C: (k >> 2) & 1, D: k >> 3 }); expect(seg.num('Sa Sb Sc Sd Se Sf Sg'), `ციფრი ${k}`).toBe(w); });
    const a = bench('hc4051'); a.set({ A: 1, B: 1 }); expect(Math.abs(a.out('Z') - a.out('Y3'))).toBeLessThan(0.01); expect(Math.abs(a.out('Z') - a.out('Y4'))).toBeGreaterThan(0.05);
  });
});

describe('იგივე მიკროსქემები ngspice-ში', () => {
  // 74HC123-ის პასუხს კონდენსატორი განსაზღვრავს, ამიტომ ის ქვემოთ ცალკე მოწმდება
  it.each(chipDefs.map((d) => d.id).filter((id) => id !== 'hc123'))('%s: შემთხვევით სიგნალებზე ორივე ძრავა ერთსა და იმავეს აჩვენებს', async (id) => {
    const b = bench(id), start: Record<string, number> = Object.fromEntries(b.ins.map((p) => [p, +/n$/.test(p)])), clocks = b.ins.filter((p) => /CLK|CK|UP|DOWN|^RS$|TRIG|THR/.test(p)), steps = 48, flips = Array.from({ length: steps }, (_, k) => { const pool = clocks.length && chance(`${id}c${k}`) < 0.6 ? clocks : b.ins; return pool[Math.floor(chance(`${id}p${k}`) * pool.length)]; });
    const level = { ...start }, wave: Record<string, string[]> = Object.fromEntries(b.ins.map((p) => [p, [`0 ${start[p] * 5}`]])), want: number[][] = []; b.set(level); want.push(b.outs.map(b.out));
    flips.forEach((p, k) => { const t = (k + 1) * T; wave[p].push(`${t} ${level[p] * 5}`); level[p] = 1 - level[p]; wave[p].push(`${t + 1e-8} ${level[p] * 5}`); b.set({ [p]: level[p] }); want.push(b.outs.map(b.out)); });
    const n = (x: string) => (x === 'GND' ? '0' : `n${x}`.toLowerCase()), text = ['* x', 'Vcc nvcc 0 5', ...b.ins.map((p, i) => `Vi${i} q${i} 0 PWL(${wave[p].join(' ')})\nRi${i} q${i} ${n(p)} ${b.outs.includes(p) ? 1e4 : 1}`), ...b.outs.map((p, i) => `Vo${i} z${i} 0 ${2.5 + (b.g.ties.length ? i * 0.2 : 0)}\nRo${i} z${i} ${n(p)} 100k`), ...b.els.flatMap((e, i) => (e.k === 'G' ? spiceLogic(`u${i}`, e.logic, n) : e.k === 'R' ? [`R${i} ${n(e.a)} ${n(e.b)} ${e.r}`] : [])), '.options rshunt=1e12', `.tran 5n ${(steps + 1) * T} 0 50n`, '.end'].join('\n');
    const r = digest(await runOn(ng, text)); expect(r.cut).toBeUndefined();
    want.forEach((w, k) => { const i = r.x!.findIndex((t) => t >= (k + 0.97) * T); b.outs.forEach((p, j) => expect(Math.abs(r.re.get(`v(${n(p)})`)![i] - w[j]), `${id} ${p}, ნაბიჯი ${k} (${flips[k - 1]}): ${r.re.get(`v(${n(p)})`)![i]} / ${w[j]}`).toBeLessThan(0.25)); });
  }, 600000);
  const analog = async (id: string, own: string[], parts: Placed[], stop: number, h: number, node: string) => {
    const d = chip(id), els = d.elements({ iMax: 1 }, 0, 27), nm = (x: string) => (x === 'GND' ? '0' : x), nn = (x: string) => (x === 'GND' ? '0' : `n${x}`), c = new Circuit(), y: number[] = [];
    c.setElements([...parts, ...els.map((e, i): Placed => ({ ...e, key: `u${i}`, node: e.k === 'G' ? Object.fromEntries(e.logic.nodes.map((n) => [n, nm(n)])) : { a: nm((e as { a: string }).a), b: nm((e as { b: string }).b) } }) as Placed)]);
    for (let t = 0; t < stop; t += h) { expect(c.step(h)).toBe(true); y.push(c.voltage(node)); }
    const r = digest(await runOn(ng, ['* x', ...own, ...els.flatMap((e, i) => (e.k === 'G' ? spiceLogic(`u${i}`, e.logic, nn) : e.k === 'R' ? [`Rx${i} ${nn(e.a)} ${nn(e.b)} ${e.r}`] : [])), '.options rshunt=1e12', `.tran ${h / 5} ${stop} 0 ${h} uic`, '.end'].join('\n'))); expect(r.cut).toBeUndefined();
    const edges = (t: number[], v: number[]) => t.filter((_, i) => i && v[i] > 2 !== v[i - 1] > 2), v = r.re.get(`v(n${node.toLowerCase()})`)!; return [edges(y.map((_, i) => (i + 1) * h), y), edges(r.x!, v)];
  };
  const el = (key: string, k: 'R' | 'C' | 'V', a: string, b: string, v: number): Placed => ({ k, a: 'a', b: 'b', key, node: { a, b }, ...(k === 'R' ? { r: v } : k === 'C' ? { c: v, esr: 0.05 } : { v, r: 0.01 }) }) as Placed;
  it('555 გენერატორად: პერიოდი 0.693(R1 + 2R2)C', async () => {
    const [mine, spice] = await analog('ne555', ['Vc x 0 5', 'Rs x nVCC 0.01', 'R1 nVCC nDIS 1k', 'R2 nDIS nTHR 10k', 'C1 nTHR 0 100n IC=0', 'Rq nTHR nTRIG 1'], [el('v', 'V', 'VCC', '0', 5), el('r1', 'R', 'VCC', 'DIS', 1000), el('r2', 'R', 'DIS', 'THR', 10000), el('c', 'C', 'THR', '0', 1e-7), el('q', 'R', 'THR', 'TRIG', 1)], 0.012, 1e-5, 'OUT');
    const period = (e: number[]) => e[7] - e[5]; expect(period(mine) / (0.693 * 21000 * 1e-7)).toBeCloseTo(1, 1); expect(period(mine) / period(spice)).toBeCloseTo(1, 1); expect(Math.abs(mine.length - spice.length)).toBeLessThan(2);
  }, 600000);
  it('74HC123: იმპულსი 0.45RC გრძელდება', async () => {
    const [mine, spice] = await analog('hc123', ['Vc x 0 5', 'Rs x nVCC 0.01', 'Rr nVCC n1RC 10k', 'C1 n1RC n1C 100n IC=0', 'Rcl nVCC n1CLRn 1', 'Rb nVCC n1B 1', 'Va n1An 0 PULSE(5 0 3m 10n 10n 0.1m 1)'], [el('v', 'V', 'VCC', '0', 5), el('r', 'R', 'VCC', '1RC', 10000), el('c', 'C', '1RC', '1C', 1e-7), el('cl', 'R', 'VCC', '1CLRn', 1), el('b', 'R', 'VCC', '1B', 1), { k: 'V', a: 'a', b: 'b', key: 'a', v: 2.5, r: 1, wave: { shape: 1, f: 1 / 6e-3, amp: 2.5, duty: 0.5 }, node: { a: '1An', b: '0' } } as Placed], 0.0055, 1e-5, '1Q');
    const width = (e: number[]) => e[1] - e[0]; expect(width(mine) / 4.5e-4).toBeCloseTo(1, 1); expect(Math.abs(width(mine) / width(spice) - 1)).toBeLessThan(0.1);
  }, 600000);
});
