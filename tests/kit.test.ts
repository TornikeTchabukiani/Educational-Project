import { describe, expect, it } from 'vitest';
import { fitPart, fullKit, hintOf, kitOf, kits, onShelf, plug, pour, seated, seatIn, setupOf, shelve, tidy, unplug, working } from '../src/lab/kit';
import { labParts } from '../src/lab/parts';
import { still, advance } from '../src/lab/motion';
import { isRig, paramOf, rigs, type RigDef } from '../src/lab/rigs';
import { emptyLab, parseLab } from '../src/lab/store';
import type { LabDef, LabItem } from '../src/lab/types';
import { detour } from '../src/three/stage';

const item = (def: LabDef, more: Partial<LabItem> = {}): LabItem => ({ uuid: 'x', def, x: 0, z: 0, rot: 0, q: 0, ...more }), bare = (def: LabDef) => item(def, { kit: { at: {}, wires: [] } }), all = Object.keys(kits) as RigDef[], lim: [number, number, number, number] = [-60, 60, -35, 35];
/** მოსწავლე, რომელიც ყოველ მინიშნებას ასრულებს. */
function build(def: RigDef): LabItem {
  let q = bare(def); const parts = labParts[def]!;
  for (let n = 0; n < 60 && !working(q); n++) {
    const s = setupOf(q); expect(hintOf(q).length).toBeGreaterThan(20); const root = s.missing.find((k) => !parts[k].seat), kid = s.missing.find((k) => parts[k].seat) ?? s.loose[0];
    if (root) { const at = fitPart(def, kitOf(q), root, ...parts[root].home!, lim)!; expect(at, `${def}: ${root}`).toEqual(parts[root].home); q = { ...q, kit: { ...q.kit!, at: { ...q.kit!.at, [root]: at } } }; } else if (kid) q = seatIn(q, kid); else if (s.dry) q = pour(q, Object.keys(parts).find((k) => parts[k].pour)!); else if (s.next) q = plug(q, s.next.a, s.next.b); else throw new Error(`${def}: ${hintOf(q)}`);
  } return q;
}
describe('დანადგარის აწყობა ნულიდან', () => {
  it('მინიშნებების შესრულებით ყველა დანადგარი აეწყობა', () => { for (const d of all) { const q = build(d); expect(working(q), d).toBe(true); expect(setupOf(q).sign, d).toBe(1); expect(q.kit!.wires.length, d).toBe(kits[d]!.links.length); } });
  it('მზა დანადგარი ნაწილებადაც გამართულია', () => { for (const d of all) { expect(working(item(d))).toBe(true); expect(working(item(d, { kit: fullKit({ def: d }) })), d).toBe(true); expect(onShelf(item(d))).toEqual([]); } });
  it('ერთი სადენის ან ხელსაწყოს გარეშე დანადგარი არ მუშაობს', () => { for (const d of all) { const q = item(d); for (const l of kits[d]!.links) expect(working(unplug(q, [l.a, l.b])), `${d}: ${l.a}`).toBe(false); for (const [k, p] of Object.entries(labParts[d]!)) if (!p.spare && !p.ghost && !(p.slot && p.slot.value)) { const off = shelve(q, k); expect(onShelf(off)).toContain(k); expect(working(off), `${d}: ${k}`).toBe(false); } } });
  it('ცარიელ მაგიდაზე ფიზიკა ჩერდება და არაფერი ფუჭდება', () => { for (const d of all) { const q = bare(d), m = still(); m.rigs.x = { ...rigs[d].init, ...('on' in rigs[d].init ? { on: 1 } : {}) }; for (let i = 0; i < 40; i++) advance([q], m, 0.05, true); const p = paramOf(rigs[d], q); expect(p('@')).toBe(0); for (const [, v] of rigs[d].reads(p, m.rigs.x)) expect(v).not.toMatch(/NaN|undefined/); expect(rigs[d].row?.(p, m.rigs.x), d).toBeUndefined(); } });
  it('შებრუნებული პოლარობა: ლითონი მეორე ფირფიტაზე ილექება, დიოდი კი დენს აღარ ატარებს', () => {
    const swap = (d: RigDef, a: string, b: string, u: string, v: string) => plug(plug(unplug(unplug(item(d), [a, u]), [b, v]), a, v), b, u), bath = { ...swap('bath', 'psu+', 'psu-', 'left', 'right'), p: { salt: 0 } }, m = still(); expect(setupOf(bath).sign).toBe(-1); m.rigs.x = { ...rigs.bath.init, on: 1, side: -1 }; for (let i = 0; i < 40; i++) advance([bath], m, 0.05, true); expect(m.rigs.x.side).toBe(-1); expect(m.rigs.x.m).toBeGreaterThan(0.01); expect(labParts.bath!.left.role!(paramOf(rigs.bath, bath))).toBe('კათოდი');
    const v = { ...swap('valve', 'psu+', 'psu-', 'anode', 'cathode'), p: { u: 100, heat: 4 } }; expect(rigs.valve.caption!(paramOf(rigs.valve, v), { t: 0, T: 2200 })).toBe('I = 0.00 mA'); expect(rigs.valve.caption!(paramOf(rigs.valve, { ...item('valve'), p: { u: 100, heat: 4 } }), { t: 0, T: 2200 })).not.toBe('I = 0.00 mA');
  });
  it('მოკლე შერთვას ხუთკუნჭულა ამჩნევს', () => { const q = plug(item('bath'), 'psu+', 'psu-'); expect(setupOf(q).short).toBe(true); expect(working(q)).toBe(false); expect(hintOf(q)).toContain('მოკლე შერთვა'); });
  it('ვაზნაში ერთდროულად ერთი ნაწილი ჯდება და პარამეტრი მას მიჰყვება', () => { let q = seatIn(item('filament'), 'res'); expect(q.p!.part).toBe(1); expect(seated('filament', q.kit!, 'bulb')).toBe(false); expect(working(q)).toBe(true); q = tidy({ ...q, p: { part: 0 } }); expect(seated('filament', q.kit!, 'bulb')).toBe(true); expect(seated('filament', q.kit!, 'res')).toBe(false); });
  it('ნაწილები მაგიდაზე ერთმანეთში არ შედის', () => { for (const d of all) { const at = kitOf(item(d)).at, l = Object.entries(labParts[d]!).filter(([k, p]) => Array.isArray(at[k]) && !p.high); for (const [k, p] of l) for (const [o, w] of l) if (k < o) { const a = at[k] as number[], b = at[o] as number[]; expect(Math.abs(a[0] - b[0]) >= p.half![0] + w.half![0] - 0.31 || Math.abs(a[1] - b[1]) >= p.half![1] + w.half![1] - 0.31, `${d}: ${k}, ${o}`).toBe(true); } } });
  it('სადენი ხელსაწყოს გვერდს უვლის', () => { const r = { x0: -3, x1: 3, z0: -3, z1: 3 }, way = detour([-10, 0], [10, 0], [r]); expect(way.length).toBeGreaterThan(2); for (const [x, z] of way) expect(x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1).toBe(false); expect(detour([-10, 0], [10, 0], [])).toHaveLength(2); });
  it('ნაწილებად აწყობილი დანადგარი ფაილში ინახება, დაზიანებული ჩანაწერი კი არ ითვლება', () => { for (const d of all) { const q = build(d), p = { ...emptyLab(), items: [q] }; expect(parseLab(JSON.stringify(p)).items[0].kit).toEqual(q.kit); } const bad = { ...emptyLab(), items: [{ ...item('bath'), kit: { at: { psu: [1, 2], nothing: [0, 0], left: 1 }, wires: [['psu+', 'left'], ['x', 'y'], ['left', 'left']] } }] }; const k = parseLab(JSON.stringify(bad)).items[0].kit!; expect(Object.keys(k.at).sort()).toEqual(['left', 'psu']); expect(k.wires).toEqual([['psu+', 'left']]); });
  it('ყოველი კლემა არსებულ ნაწილზეა', () => { for (const d of all) { expect(isRig(d)).toBe(true); for (const t of Object.values(kits[d]!.terms)) expect(labParts[d]![t.part], d).toBeDefined(); expect(labParts[d]![kits[d]!.tag]).toBeDefined(); } });
});
