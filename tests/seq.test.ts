import { describe, expect, it } from 'vitest';
import { circuits } from '../src/content/circuits';
import { captured, pressEdges, rippleStep, ringState } from '../src/content/FigSeq';
import { detect, latchNext, lights, nextLight } from '../src/content/SeqLab';
import { flips, Simulation } from '../src/engine/simulation';
import { digits, SEGMENTS } from '../src/model/segments';
import type { Project } from '../src/model/types';

const with_ = (p: Project, c: Record<string, number>): Project => ({ ...p, parts: p.parts.map((q) => (q.ref in c ? { ...q, control: c[q.ref] } : q)) });
const leds = (s: Simulation, p: Project) => p.parts.filter((q) => q.def === 'led').map((q) => ((s as unknown as { readings: Map<string, { i: Record<string, number> }> }).readings.get(q.uuid)!.i.A > 2e-3 ? 1 : 0));
const whole = (s: Simulation, p: Project) => p.parts.forEach((q) => expect(s.isBroken(q.uuid), q.ref).toBe(false));
const wait = (s: Simulation, ms: number) => { for (let k = 0; k < ms; k++) s.tick(1e-3); };

describe('ლაჩი და ვიბრაცია', () => {
  it('ლაჩის ცხრილი', () => { expect([latchNext(0, 1, 0), latchNext(1, 0, 1), latchNext(1, 1, 1), latchNext(1, 1, 0), latchNext(0, 0, 0)]).toEqual([[1, 0], [0, 1], [1, 0], [0, 1], [1, 1]]); });
  it('წრედი ღილაკის აშვების შემდეგაც ახსოვს, ვიბრაციის დროსაც', () => {
    for (const bounce of [0, 0.01]) { const p: Project = { ...circuits.latch, parts: circuits.latch.parts.map((q) => (q.def === 'button' ? { ...q, params: { ...q.params, bounce } } : q)) }, s = new Simulation(p); wait(s, 20); for (const [ref, want] of [['SW1', [1, 0]], ['SW2', [0, 1]], ['SW1', [1, 0]]] as const) { s.update(with_(p, { [ref]: 1 })); wait(s, 60); expect(leds(s, p)).toEqual(want); s.update(p); wait(s, 60); expect(leds(s, p)).toEqual(want); } whole(s, p); }
  });
  it('ვიბრაცია მთვლელს აბნევს, უვიბრაციო ღილაკი კი არა', () => {
    const count = (bounce: number, n: number) => { const p: Project = { ...circuits.counters, parts: circuits.counters.parts.map((q) => (q.def === 'button' ? { ...q, params: { ...q.params, bounce } } : q)) }, s = new Simulation(p); wait(s, 20); for (let k = 0; k < n; k++) { s.update(with_(p, { SW1: 1 })); wait(s, 60); s.update(p); wait(s, 60); } whole(s, p); return leds(s, p).reduce((a: number, x, i) => a + (x << i), 0); };
    expect(count(0, 3)).toBe(3); expect(count(0.01, 1)).toBeGreaterThan(1); expect(flips(0.01, 3).length % 2).toBe(0); expect(pressEdges(0)).toBe(1); expect(pressEdges(10)).toBe(4);
  });
  it('დაყენებისა და დაყოვნების დრო', () => expect([-40, -20, -10, 0, 3, 20].map(captured)).toEqual([1, 1, undefined, undefined, 0, 0]));
});
describe('შუქდიოდების რიგი', () => {
  const push = (s: Simulation, p: Project, c: Record<string, number>, ref: string) => { s.update(with_(p, { ...c, [ref]: 1 })); wait(s, 60); s.update(with_(p, c)); wait(s, 60); }, calm = (p: Project): Project => ({ ...p, parts: p.parts.map((q) => (q.def === 'button' ? { ...q, params: { ...q.params, bounce: 0 } } : q)) });
  const one = (n: number, k: number) => Array.from({ length: n }, (_, i) => +(i === k));
  it('წანაცვლების რეგისტრში ერთი ბიტი რვავე შუქდიოდს გაივლის', () => { const p = calm(circuits.registers), s = new Simulation(p); wait(s, 20); push(s, p, { SW1: 1 }, 'SW2'); for (let k = 0; k < 9; k++) { expect(leds(s, p)).toEqual(one(8, k)); push(s, p, {}, 'SW2'); } whole(s, p); });
  it('QH შესავალთან შეერთებული: ბიტი წრეზე მოძრაობს', () => {
    const p = calm(circuits.registers), ring: Project = { ...p, jumpers: p.jumpers.map((j) => (j.from === 'b4' ? { ...j, from: 'c47', to: 'b10' } : j)) }, s = new Simulation(p); wait(s, 20); push(s, p, { SW1: 1 }, 'SW2'); s.update(ring); wait(s, 20);
    for (let k = 0; k < 10; k++) { expect(leds(s, ring)).toEqual(one(8, k % 8)); push(s, ring, {}, 'SW2'); }
  });
  it('მორბენალი სინათლე და დეკოდერი', () => {
    const p = calm(circuits.runner), s = new Simulation(p); wait(s, 20); for (let k = 0; k < 6; k++) { expect(leds(s, p)).toEqual(one(4, k % 4)); push(s, p, {}, 'SW1'); } whole(s, p);
    for (let m = 0; m < 4; m++) { const q = with_(circuits.decoders, { SW1: m & 1, SW2: m >> 1 }), t = new Simulation(q); wait(t, 20); expect(leds(t, q)).toEqual(one(4, m)); }
  });
});
describe('მთვლელები', () => {
  it('წრიული და ჯონსონის', () => { const all = (n: number, j: boolean) => new Set(Array.from({ length: 24 }, (_, k) => ringState(k, j).join(''))).size === n; expect(all(4, false)).toBe(true); expect(all(8, true)).toBe(true); });
  it('ყალბი რიცხვები 7-სა და 8-ს შორის', () => { expect([0, 20, 40, 60, 80].map((t) => rippleStep(t, false))).toEqual([7, 6, 4, 0, 8]); expect([0, 19, 20, 80].map((t) => rippleStep(t, true))).toEqual([7, 7, 8, 8]); });
  it('ათობითი მთვლელი ინდიკატორზე 0-დან 9-მდე', () => {
    const p = circuits.synccount, s = new Simulation(p), d = p.parts.find((q) => q.def === 'sevenseg')!, seen: string[] = []; for (let k = 0; k < 12; k++) { wait(s, 500); s.segments(d.uuid); wait(s, 100); const l = s.segments(d.uuid)!; seen.push(SEGMENTS.filter((_, i) => l[i] > 3e-3).join('')); wait(s, 400); }
    const from = digits.indexOf(seen[0]); expect(seen).toEqual(seen.map((_, k) => digits[(from + k) % 10])); whole(s, p);
  }, 600000);
  it('0-დან 5-მდე', () => { const p = circuits.mod6, s = new Simulation(p), seen: number[] = []; for (let k = 0; k < 14; k++) { wait(s, 500); seen.push(parseInt(leds(s, p).join(''), 2)); wait(s, 500); } expect(seen).toEqual(seen.map((_, k) => (seen[0] + k) % 6)); expect(detect(6, true)).toBe(0b101); whole(s, p); }, 600000);
  it('შუქნიშანი დიაგრამას მიჰყვება', () => {
    const p = circuits.fsm, s = new Simulation(p); let st = 0; wait(s, 1000); expect(leds(s, p)).toEqual(lights[0].on); for (const b of [0, 0, 1, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 0, 0]) { s.update(with_(p, { SW1: b })); wait(s, 2000); st = nextLight(st, !!b); expect(leds(s, p)).toEqual(lights[st].on); } whole(s, p);
  }, 600000);
});
