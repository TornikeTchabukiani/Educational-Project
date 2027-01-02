import { describe, expect, it } from 'vitest';
import { filesOf, pack } from '../src/code/image';
import { stamp } from '../src/code/program';
import { programs } from '../src/content/programs';
import { Simulation } from '../src/engine/simulation';
import type { Program } from '../src/model/types';
import { armNature, carry, loads, reachOf, settle, tipOf, type Pose } from '../src/projects/arm';
import { apart, assembled, circuit, idOf, live, nature, parse, place, shelve, SLOTS, slotted, wiring, world, type Bench } from '../src/projects/bench';
import { next, perform, plans } from '../src/projects/tasks';
import { compiler } from '../vendor/avr/node';

const id = (ref: string) => idOf(ref, 'arm'), M = [1, 2, 3, 4].map((k) => id(`M${k}`));
async function plant(name: string, start: Bench = assembled(undefined, 'arm')) {
  const code = programs[name].code, r = await (await compiler())(filesOf('ino', code)); if (!('hex' in r)) throw new Error(JSON.stringify(r)); const program: Program = { lang: 'ino', code, of: stamp('ino', code), image: pack(r.hex), flash: 1, ram: 1 }, n = nature(); let b: Bench = { ...start, program }, k = 0; const s = new Simulation(circuit(b, n));
  return { n, s, get b() { return b; }, set: (f: (b: Bench) => Bench) => { b = f(b); s.update(circuit(b, n)); }, run: (sec: number, each?: () => void) => { for (let t = 0; t < sec; t += 0.02) { for (let i = 0; i < 20; i++) s.tick(1e-3); live(b, n, 0.02, 0, 'sun', new Map(M.map((u) => [u, (s.servo(u)?.angle ?? 90) / 180]))); if (n.a.moved) b = { ...b, at: { ...b.at, cube: { x: n.a.cube.x, z: n.a.cube.z } } }; if (++k % 8 === 0) s.update(circuit(b, n)); each?.(); } }, text: () => new TextDecoder().decode(Uint8Array.from(s.board(id('A1'))!.sent)).trim().split('\r\n') };
}
const knobs = (b: Bench, v: number[]) => ({ ...b, parts: b.parts.map((q) => (q.def === 'potentiometer' ? { ...q, control: v[+q.ref.slice(2) - 1] } : q)) }), push = (b: Bench, on: number) => ({ ...b, parts: b.parts.map((q) => (q.def === 'button' ? { ...q, control: on } : q)) });

describe('მექანიკური მკლავი', () => {
  it('გეომეტრია: პოზები კუბამდე მიდის და მაგიდა მკლავს აჩერებს', () => {
    for (const [base, x] of [[150, 120], [30, -140]] as const) { const t = tipOf([base, 24, 120, 84], -10, -130); expect(Math.hypot(t.x - x, t.z + 55)).toBeLessThan(5); expect(Math.abs(t.y - 12)).toBeLessThan(3); } const low = settle([90, 0, 120, 60]); expect(reachOf(low).y).toBeGreaterThanOrEqual(9); expect(low[1]).toBeGreaterThan(0);
    const all = { arm1: true, m3: true, arm2: true, m4: true, claw: true, cube: true }, far = loads([90, 0, 180, 84], all); expect(far[1]).toBeGreaterThan(0.75); expect(far[1]).toBeLessThan(1.1); expect(Math.abs(loads([90, 90, 180, 84], all)[1])).toBeLessThan(0.1);
  });
  it('მარწუხი კუბს მხოლოდ მაშინ იჭერს, როცა თითებს შორისაა', () => {
    const rig = { x: 0, z: 0, rot: 0 }, q: Pose = [90, 24, 120, 84], n = armNature(); n.q = q; const t = tipOf(q, 0, 0); Object.assign(n.cube, { x: t.x + 40, z: t.z }); carry(n, 0.02, rig, true); expect(n.cube.held).toBe(false); n.cube.x = t.x; carry(n, 0.02, rig, true); expect(n.cube.held).toBe(true); n.q = [90, 57, 107, 84]; carry(n, 0.02, rig, true); expect(n.cube.y).toBeGreaterThan(40); n.q = [90, 57, 107, 60]; for (let i = 0; i < 40; i++) carry(n, 0.02, rig, true); expect(n.cube.y).toBe(12); expect(n.moved).toBe(true);
  });
  it('ნაწილები რიგრიგობით დგება, შუა ნაწილის მოხსნისას კი ზედა ნაწილები მაგიდაზე ჩამოდის', () => {
    let b = assembled(undefined, 'arm'); expect(SLOTS.every((_, k) => slotted(b, k))).toBe(true); b = place(b, 'arm2', 300, 200); expect(b.at.arm2!.in).toBeUndefined(); expect(b.at.claw!.in).toBeUndefined(); expect(b.at[M[3]]!.in).toBeUndefined(); expect(b.at.arm1!.in).toBe('rig'); const w = world(b, 'rig')!; expect(place(b, 'claw', w.x, w.z).at.claw!.in).toBeUndefined(); b = place(b, 'arm2', w.x, w.z); expect(b.at.arm2).toMatchObject({ in: 'rig', y: 5 }); b = place(b, M[3], w.x, w.z); b = place(b, 'claw', w.x, w.z); expect(SLOTS.every((_, k) => slotted(b, k))).toBe(true); const off = shelve(b, 'rig'); expect(off.at.rig).toBeNull(); expect(Object.values(off.at).some((s) => s?.in === 'rig')).toBe(false); expect(parse(JSON.stringify(b)).at.claw).toMatchObject({ in: 'rig', y: 7 });
  });
  it('აწყობა: ყოველი დავალება სრულდება და ბოლოს საწყისი წრედი მიიღება', () => {
    let b = apart('arm'); const coded = new Set<string>(), seen: string[] = []; for (let n = 0; n < 120; n++) { const at = next({ b, w: wiring(b), coded }); if (!at) break; const t = plans.arm[at[0]].tasks[at[1]]; seen.push(at.join()); if (t.code) { coded.add(t.code); continue; } const c = perform(t, b); expect(c, `${at}: ${t.text}`).toBeDefined(); b = c!; expect(t.done({ b, w: wiring(b), coded }), `${at}: ${t.text}`).toBe(true); }
    expect(next({ b, w: wiring(b), coded })).toBeUndefined(); expect(new Set(seen).size).toBe(seen.length); const full = assembled(undefined, 'arm'); expect(b.jumpers.length).toBe(full.jumpers.length); for (const q of full.parts) expect(b.parts.find((p) => p.uuid === q.uuid)!.board, q.ref).toEqual(q.board);
  });
  it('სრული პროგრამა კუბს A წერტილიდან B-ში გადაიტანს', async () => {
    const f = await plant('arm'); let held = false, top = 0, amps = 0; f.run(7, () => { held ||= f.n.a.cube.held; top = Math.max(top, f.n.a.cube.y); amps = Math.max(amps, M.reduce((s, u) => s + f.s.servo(u)!.current, 0)); }); expect(held).toBe(true); expect(top).toBeGreaterThan(40); const c = f.n.a.cube; expect(Math.hypot(c.x + 140, c.z + 55)).toBeLessThan(14); expect(c.y).toBeLessThan(40); expect(amps).toBeLessThan(3); expect(f.s.failures).toEqual([]);
  }, 600000);
  it('ღილაკი: ხელით მართვა, პოზის დამახსოვრება და გამეორება', async () => {
    const f = await plant('arm', knobs(assembled(undefined, 'arm'), [0.5, 0.5, 0.5, 0.1])), deg = (k: number) => f.s.servo(M[k])!.angle, press = (sec: number) => { f.set((b) => push(b, 1)); f.run(sec); f.set((b) => push(b, 0)); f.run(0.2); }; f.run(0.5); press(1); f.run(2.5); expect(f.text().at(-1)).toBe('სახელურებით'); expect(Math.abs(deg(0) - 90)).toBeLessThan(3); press(0.15); expect(f.text().at(-1)).toBe('პოზა 1'); f.set((b) => knobs(b, [0.8, 0.6, 0.5, 0.9])); f.run(1.5); expect(Math.abs(deg(0) - 144)).toBeLessThan(3); press(0.15); expect(f.text().at(-1)).toBe('პოზა 2'); press(1); expect(f.text().at(-1)).toBe('ვიმეორებ'); let lo = 200, hi = 0; f.run(4, () => { lo = Math.min(lo, deg(0)); hi = Math.max(hi, deg(0)); }); expect(lo).toBeLessThan(95); expect(hi).toBeGreaterThan(139);
  }, 600000);
});
