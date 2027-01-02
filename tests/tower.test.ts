import { describe, expect, it } from 'vitest';
import { filesOf, pack } from '../src/code/image';
import { stamp } from '../src/code/program';
import { programs } from '../src/content/programs';
import { soundSpeed } from '../src/engine/echo';
import { Simulation } from '../src/engine/simulation';
import type { Point, Program } from '../src/model/types';
import { assembled, circuit, floorOf, idOf, live, nature, place, plug, pourAt, reach, shelve, towerOf, world, type Bench, type Nature } from '../src/projects/bench';
import { AREA, CUP, draw, height, lift, PORT } from '../src/projects/tower';
import { compiler } from '../vendor/avr/node';

const id = (ref: string) => idOf(ref, 'tower'), M1 = id('M1'), spin = new Map([[M1, 0.68]]), still = new Map<string, number>();
const sum = (n: Nature) => n.g.tank + n.w.up + n.w.cup + n.g.spilt, run = (b: Bench, n: Nature, sec: number, s: ReadonlyMap<string, number>) => { for (let t = 0; t < sec; t += 0.02) live(b, n, 0.02, 0, 'sun', s); return n; };
/** მაგიდა ნამდვილ პროგრამასთან ერთად. */
export async function plant(name: string, start: (b: Bench, n: Nature) => Bench = (b) => b) {
  const code = programs[name].code, r = await (await compiler())(filesOf('ino', code)); if (!('hex' in r)) throw new Error(JSON.stringify(r)); const program: Program = { lang: 'ino', code, of: stamp('ino', code), image: pack(r.hex), flash: 1, ram: 1 }, n = nature(); let b = start(assembled(program, 'tower'), n), k = 0, turn = 0; const s = new Simulation(circuit(b, n));
  return { n, s, set: (f: (b: Bench) => Bench) => { b = f(b); s.update(circuit(b, n)); }, run: (sec: number, each?: () => void) => { for (let t = 0; t < sec; t += 0.02) { for (let i = 0; i < 20; i++) s.tick(1e-3); turn = s.spin(M1) ?? turn; live(b, n, 0.02, 0, 'sun', new Map([[M1, turn]])); if (++k % 8 === 0) s.update(circuit(b, n)); each?.(); } }, pump: () => turn > 0.3, text: () => new TextDecoder().decode(Uint8Array.from(s.board(id('A1'))!.sent)).trim().split('\r\n') };
}
describe('წყალსადენი კოშკი', () => {
  it('წყლის რაოდენობა არ იკარგება და ყოველი ნაკადი თავის ადგილას მიდის', () => {
    const b = assembled(undefined, 'tower'), n = nature(), a = sum(n); expect(towerOf(b)).toMatchObject({ wet: true, end: 'upper', spout: 'cup', port: 'tank', floor: 16.6 }); run(b, n, 20, spin); expect(Math.abs(sum(n) - a)).toBeLessThan(0.5); expect(n.g.spilt).toBe(0); expect(n.w.lifted).toBeGreaterThan(150); expect(n.w.lifted).toBeLessThan(230); expect(n.w.cup).toBeGreaterThan(90);
    const over = run({ ...b, tap: 0 }, nature(), 60, spin); expect(height(over.w)).toBeGreaterThan(PORT - 0.1); expect(height(over.w)).toBeLessThan(PORT + 0.3); expect(over.w.over).toBeGreaterThan(5); expect(over.g.spilt).toBe(0);
    const open = run({ ...shelve(b, 'drain'), tap: 0 }, nature(), 60, spin); expect(open.g.spilt).toBeGreaterThan(50); const wide = nature(); wide.w.cup = CUP - 5; run({ ...b, tap: 1 }, wide, 5, still); expect(wide.g.spilt).toBeGreaterThan(2);
    const cup = run(place({ ...b, tap: 1 }, 'cup', -300, 200), nature(), 5, still); expect(cup.g.spilt).toBeGreaterThan(5); const p = nature(); p.w.cup = 200; expect(pourAt(b, p, -172, -96, 500, 'cup')).toBe('tank'); expect(p.w.cup).toBe(0); expect(p.g.tank).toBe(1200); expect(pourAt(b, p, -4, -112, 100)).toBe('upper');
  });
  it('სიმაღლე ტუმბოს ხარჯს ამცირებს, წყლის დონე კი ონკანისას ზრდის', () => {
    expect(lift(0.68, 0)).toBeCloseTo(17); expect(lift(0.68, 20)).toBeLessThan(11); expect(lift(0.68, 60)).toBe(0); expect(draw(1, 8)).toBeGreaterThan(1.3 * draw(1, 4)); expect(draw(1, 1)).toBe(0);
    const b = assembled(undefined, 'tower'), low = place(b, 'upper', 300, -100); expect(low.at.upper!.in).toBeUndefined(); expect(floorOf(low, 'upper')).toBe(0); expect(floorOf(b, id('U1'))).toBe(166); const hi = run(b, nature(), 10, spin).g.flow, lo = run(low, nature(), 10, spin).g.flow; expect(lo).toBeGreaterThan(hi * 1.3); expect(world(place(low, 'upper', -4, -112), 'upper')!.in).toBe('stand');
  });
  it('წყალში ჩაშვებული მილი ტუმბოს გათიშვის შემდეგ სიფონად მუშაობს', () => {
    const b = assembled(undefined, 'tower'), dip = { ...b, tap: 0, hose: { ...b.hose, dip: true } }; for (const [q, back] of [[{ ...b, tap: 0 }, false], [dip, true]] as const) { const n = run(q, nature(), 3, spin), was = n.w.up; run(q, n, 50, still); if (back) { expect(height(n.w)).toBeLessThan(3.2); expect(height(n.w)).toBeGreaterThan(2.8); } else expect(n.w.up).toBe(was); }
  });
  it('სენსორი წყლამდე მანძილს ზომავს იქ, სადაც დამაგრებულია', () => { const b = assembled(undefined, 'tower'), n = nature(); expect(reach(b, n, id('U1'))).toBeCloseTo(13.6 - 6.4); n.w.up = 2 * AREA; expect(reach(b, n, id('U1'))).toBeCloseTo(11.6); const low = place(b, id('U1'), -172, -96); expect(low.at[id('U1')]!.in).toBe('tank'); expect(reach(low, n, id('U1'))).toBeCloseTo(13.6 - 1000 / 117); expect(reach(place(b, id('U1'), 0, 300), n, id('U1'))).toBe(180); expect(soundSpeed(20)).toBeCloseTo(343.2, 1); });
  it('სრული პროგრამა ავზს ორ ზღვარს შორის ინახავს', async () => {
    const f = await plant('tower', (b, n) => { n.g.tank += n.w.up - 4.04 * AREA; n.w.up = 4.04 * AREA; return { ...b, tap: 0.5 }; }), h: number[] = []; let on = 0, was = false; const look = () => { h.push(height(f.n.w)); if (f.pump() !== was) { was = f.pump(); if (was) on++; } if (f.n.w.cup > 300) { f.n.g.tank += f.n.w.cup; f.n.w.cup = 0; } }; f.run(10, look); for (let k = 0; k < 17 && !(on && !was); k++) f.run(5, look); f.run(2, look); expect(was).toBe(false); expect(Math.min(...h)).toBeGreaterThan(3.6); expect(Math.max(...h)).toBeGreaterThan(7.7); expect(Math.max(...h)).toBeLessThan(8.5); expect(on).toBeGreaterThan(0); expect(f.s.failures).toEqual([]); expect(f.n.g.spilt).toBe(0); expect(f.text().some((l) => /^დონე:\d\.\d,ტუმბო:2$/.test(l))).toBe(true);
  }, 600000);
  it('ხარვეზი: გადაკეცილი მილი, მაგიდაზე დადებული სენსორი და ცარიელი ჭა', async () => {
    const beep = (f: Awaited<ReturnType<typeof plant>>) => { let top = 0; f.run(1.2, () => { top = Math.max(top, f.s.brightness(id('D2')) ?? 0); }); return top > 1e-3; };
    const k = await plant('tower', (b, n) => { n.w.up = 3.5 * AREA; return { ...b, tap: 0, hose: { ...b.hose, kink: true } }; }); k.run(6); expect(k.pump()).toBe(true); expect(beep(k)).toBe(false); k.run(6); expect(k.pump()).toBe(false); expect(beep(k)).toBe(true);
    const s = await plant('tower'); s.run(1); expect(beep(s)).toBe(false); s.set((b) => place(b, id('U1'), 0, 300)); s.run(1); expect(s.pump()).toBe(false); expect(beep(s)).toBe(true); const w = await plant('tower'); w.set((b) => plug(b, id('U1'), 'ECHO', undefined, [0, 200] as Point)); w.run(1.5); expect(beep(w)).toBe(true);
    const e = await plant('tower', (b, n) => { n.w.up = 3 * AREA; n.g.tank = 450; return b; }); e.run(3); expect(e.pump()).toBe(false); expect(e.n.w.lifted).toBe(0); e.n.g.tank = 1000; e.run(5); expect(e.pump()).toBe(true);
  }, 600000);
});
