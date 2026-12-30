import { describe, expect, it } from 'vitest';
import { computeAll } from '../src/content/Analysis';
import { circuits } from '../src/content/circuits';
import { covers, families, gray, halves, literals, margins, minimize, primes, signed, sum, ungray, type Cell } from '../src/content/logic';
import { tasks } from '../src/content/LogicLab';
import { Simulation } from '../src/engine/simulation';
import type { Project } from '../src/model/types';

const table = (n: number, f: (...x: number[]) => unknown) => Array.from({ length: 2 ** n }, (_, m) => (f(...Array.from({ length: n }, (_, i) => (m >> (n - 1 - i)) & 1)) ? 1 : 0) as Cell);
describe('კარნოს რუკა და კოდები', () => {
  it('გამარტივებული ფორმულა ყველა სამცვლადიან ფუნქციას იმეორებს და მეტ ასოს არასოდეს იყენებს', () => { for (let k = 0; k < 256; k++) { const f = Array.from({ length: 8 }, (_, m) => ((k >> m) & 1) as Cell), l = minimize(f); f.forEach((v, m) => expect(l.some((t) => covers(t, m)) ? 1 : 0).toBe(v)); expect(literals(l)).toBeLessThanOrEqual(3 * f.filter((v) => v === 1).length); } });
  it('ოთხი ცვლადი: შემთხვევითი ფუნქციები უმნიშვნელო უჯრებით', () => { let s = 7; const r = () => (s = (s * 48271) % 2147483647) / 2147483647; for (let k = 0; k < 400; k++) { const f = Array.from({ length: 16 }, () => Math.floor(r() * 3) as Cell), l = minimize(f), p = primes(f); f.forEach((v, m) => { if (v !== 2) expect(l.some((t) => covers(t, m))).toBe(v === 1); }); for (const t of l) expect(p).toContainEqual(t); } });
  it('სტატიის მაგალითები', () => {
    expect(sum(minimize(table(3, (a, b, c) => a + b + c >= 2)), 3).split(' + ').sort()).toEqual(['A\\,B', 'A\\,C', 'B\\,C']); expect(sum(minimize(table(3, (_a, _b, c) => !c)), 3)).toBe('\\overline{C}');
    const five = Array.from({ length: 16 }, (_, m) => (m > 9 ? 2 : m >= 5 ? 1 : 0) as Cell); expect(sum(minimize(five), 4).split(' + ').sort()).toEqual(['A', 'B\\,C', 'B\\,D']); expect(sum(minimize(Array(8).fill(0)), 3)).toBe('0'); expect(sum(minimize(Array(8).fill(1)), 3)).toBe('1');
    expect(table(3, (a, b, c) => (!a && b && c) || (a && b))).toEqual(table(3, (a, b, c) => b && (a || c))); expect(table(3, (a, b, c) => (a && b) || (a && !b && c))).toEqual(table(3, (a, b, c) => a && (b || c)));
  });
  it('გრეის კოდი, ნიშნიანი რიცხვი და გაყოფა', () => { for (let n = 0; n < 64; n++) { expect(ungray(gray(n))).toBe(n); const d = gray(n) ^ gray(n + 1); expect(d & (d - 1)).toBe(0); } expect([signed(0b11111011), signed(0b11101100), signed(0b11100111), signed(128), signed(127)]).toEqual([-5, -20, -25, -128, 127]); expect(halves(77).map((x) => x[2]).reverse().join('')).toBe('1001101'); expect(halves(0)).toEqual([[0, 0, 0]]); });
  it('ხმაურის მარაგი', () => { expect(margins(1, 1).high).toBeCloseTo(1.4); expect(margins(0, 1).high).toBeCloseTo(-0.8); expect(margins(0, 2).high).toBeCloseTo(0.7); expect(margins(0, 0).low).toBeCloseTo(0.3); for (const f of families) expect(f.vih).toBeGreaterThan(f.vil); });
  it('სავარჯიშოს პასუხი ყოველთვის 0 ან 1-ია', () => { for (const t of tasks) for (let m = 0; m < 2 ** t.n; m++) expect([0, 1]).toContain(t.f(...(Array.from({ length: t.n }, (_, i) => ((m >> i) & 1)) as (0 | 1)[]))); });
  it('CMOS-ის სიმძლავრე', () => expect(computeAll().gatePower.rows.map((r) => r[1]).slice(0, 2)).toEqual(['1.25 mW', '250 µA']));
});

/** წრედი ჩამრთველების ყველა კომბინაციაზე: შუქდიოდების დენი და ვოლტმეტრის ჩვენება. */
const sweep = (p: Project) => { const sw = p.parts.filter((q) => q.def === 'switch').map((q) => q.ref).sort(), n = sw.length; return Array.from({ length: 2 ** n }, (_, m) => { const s = new Simulation({ ...p, parts: p.parts.map((q) => (q.def === 'switch' ? { ...q, control: (m >> (n - 1 - sw.indexOf(q.ref))) & 1 } : q)) }); for (let k = 0; k < 200; k++) s.tick(1e-3); for (const q of p.parts) expect(s.isBroken(q.uuid), q.ref).toBe(false); return { led: p.parts.filter((q) => q.def === 'led').map((q) => (Math.abs(s.readings.get(q.uuid)!.i.A ?? Object.values(s.readings.get(q.uuid)!.i)[0]) > 1.5e-3 ? 1 : 0)), u: p.instruments.map((q) => s.meters().get(q.uuid)!) }; }); };
describe('პირველი თავის ახალი წრედები', () => {
  it('ოთხბიტიანი რიცხვი', () => { sweep(circuits.binary).forEach((r, m) => expect(parseInt(r.led.join(''), 2)).toBe(m)); });
  it('„და-არა“ დიოდებით', () => { const l = sweep(circuits.families); expect(l.map((r) => r.led[0])).toEqual([1, 1, 1, 0]); expect(l[3].u[0]).toBeLessThan(0.3); expect(l[0].u[0]).toBeGreaterThan(1.7); });
  it('„ან“ სამი „და-არა“-სგან', () => expect(sweep(circuits.boolean).map((r) => r.led[0])).toEqual([0, 1, 1, 1]));
  it('უმრავლესობა', () => expect(sweep(circuits.karnaugh).map((r) => r.led[0])).toEqual([0, 0, 0, 1, 0, 1, 1, 1]));
  it('ღია გამოსავლები: 5 V მხოლოდ მაშინ, როცა ორივემ გაათავისუფლა', () => { const l = sweep(circuits.opendrain); expect(l[0].u[0]).toBeGreaterThan(4.8); for (const r of l.slice(1)) expect(r.u[0]).toBeLessThan(0.8); expect(l.map((r) => r.led[0])).toEqual([0, 1, 1, 1]); });
});
