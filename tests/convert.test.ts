import { describe, expect, it } from 'vitest';
import { circuits } from '../src/content/circuits';
import { drift, forkAmp, pulse, schmittPeriod, seenAs, tries, weighted } from '../src/content/FigTime';
import { boot, programs, run, type Cpu, type Line } from '../src/content/TimeLab';
import { Simulation } from '../src/engine/simulation';
import type { Project } from '../src/model/types';

const with_ = (p: Project, c: Record<string, number>): Project => ({ ...p, parts: p.parts.map((q) => (q.ref in c ? { ...q, control: c[q.ref] } : q)) });
const wait = (s: Simulation, ms: number) => { for (let k = 0; k < ms; k++) s.tick(1e-3); };
const lit = (s: Simulation, p: Project) => p.parts.filter((q) => q.def === 'led').map((q) => ((s as unknown as { readings: Map<string, { i: Record<string, number> }> }).readings.get(q.uuid)!.i.A > 2e-3 ? 1 : 0));
const whole = (s: Simulation, p: Project) => p.parts.forEach((q) => expect(s.isBroken(q.uuid), q.ref).toBe(false));
const all = (l: Line[], n = 60) => { let s: Cpu = boot; for (let i = 0; i < n && !s.stop; i++) s = run(l, s); return s; };

describe('დრო და გარდაქმნა', () => {
  it('შმიტის გენერატორის პერიოდი ფორმულას ემთხვევა', () => {
    const p = circuits.multivibrator, s = new Simulation(p), up: number[] = []; let was = 0; for (let k = 0; k < 5000; k++) { wait(s, 1); const [x] = lit(s, p); if (x && !was) up.push(k); was = x; }
    expect(up.length).toBeGreaterThan(3); expect((up.at(-1)! - up[1]) / (up.length - 2) / 1000).toBeCloseTo(schmittPeriod(1e5, 1e-5), 1); whole(s, p);
  });
  it('ერთჯერადი იმპულსი დაახლოებით ხუთ წამს გრძელდება', () => {
    const p = circuits.mono, s = new Simulation(p); wait(s, 300); expect(lit(s, p)).toEqual([0]); s.update(with_(p, { SW1: 1 })); wait(s, 100); s.update(with_(p, { SW1: 0 })); let n = 0; while (lit(s, p)[0] && n < 9000) { wait(s, 10); n += 10; }
    expect(n / 1000 + 0.1).toBeCloseTo(pulse(1e5, 4.7e-5), 0); expect(pulse(1e5, 4.7e-5)).toBeCloseTo(1.1 * 4.7, 1); whole(s, p);
  });
  it('კიბე თექვსმეტ თანაბარ საფეხურს იძლევა', () => { const p = circuits.dac, s = new Simulation(p); wait(s, 12); for (let n = 0; n < 18; n++) { expect(s.holeVoltage('a37')).toBeCloseTo((5 * (n % 16)) / 16, 1); wait(s, 25); } whole(s, p); });
  it('მთვლელიანი გარდამქმნელი უცნობ ძაბვას პოულობს და ჩერდება', () => {
    const p = circuits.adc, s = new Simulation(p); for (const w of [0.5, 0.2, 0.8]) { s.update(with_(p, { SW1: 1, RV1: w })); wait(s, 300); s.update(with_(p, { SW1: 0, RV1: w })); wait(s, 2500); const a = s.holeVoltage('a45')!, b = s.holeVoltage('a37')!; expect(b).toBeGreaterThan(a); expect(b - a).toBeLessThan(0.33); wait(s, 700); expect(s.holeVoltage('a37')).toBeCloseTo(b); } whole(s, p);
  });
  it('დამგროვებელი რიცხვს უმატებს და ნულდება', () => {
    const p = circuits.processor, s = new Simulation(p), read = () => lit(s, p).reduce((n: number, b) => n * 2 + b, 0), hit = (c: Record<string, number>, ref: string) => { s.update(with_(p, { ...c, [ref]: 1 })); wait(s, 40); s.update(with_(p, { ...c, [ref]: 0 })); wait(s, 40); };
    wait(s, 40); expect(read()).toBe(0); const seen = Array.from({ length: 6 }, () => { hit({}, 'SW5'); return read(); }); expect(seen).toEqual([3, 6, 9, 12, 15, 2]); hit({}, 'SW6'); expect(read()).toBe(0); const all1 = { SW1: 1, SW2: 1, SW3: 1, SW4: 1 }; s.update(with_(p, all1)); wait(s, 20); hit(all1, 'SW5'); hit(all1, 'SW5'); expect(read()).toBe(14); whole(s, p);
  });
});
describe('სტატიების გამოთვლები', () => {
  it('გარდაქმნის სამი გზა', () => { expect(tries(0, 9)).toHaveLength(1); expect(tries(1, 9)).toHaveLength(10); for (let n = 0; n < 16; n++) { const l = tries(2, n), code = l.reduce((c, q, i) => (q <= n ? c | (8 >> i) : c), 0); expect(l).toHaveLength(4); expect(code).toBe(n); } });
  it('ცდომილებები', () => { expect(weighted(8, 0) - weighted(7, 0)).toBeCloseTo(5 / 16); expect(weighted(8, 15)).toBeLessThan(weighted(7, 15)); expect(seenAs(6, 8)).toBe(2); expect(seenAs(3, 10)).toBe(3); expect(drift(2, 1)).toBeCloseTo(1.7, 1); expect(forkAmp(0)).toBe(1); expect(forkAmp(5)).toBeLessThan(0.2); });
  it('პროცესორი პროგრამებს ასრულებს', () => {
    expect(all(programs[0].list, 14).out).toEqual([0, 3, 6, 9, 12]); expect(all(programs[1].list)).toMatchObject({ out: [5, 4, 3, 2, 1, 0], stop: true }); expect(all(programs[2].list).out).toEqual([13]);
    const l = (op: Line['op'], n = 0): Line => ({ op, n }), q = [l('LDA', 12), l('OUT'), l('JZ', 5), l('SUB', 4), l('JMP', 1), l('HLT')]; expect(all(q).out).toEqual([12, 8, 4, 0]); let s = boot, n = 0; while (!s.stop) { s = run(q, s); n++; } expect(n).toBe(16);
  });
});
