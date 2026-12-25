import { describe, expect, it } from 'vitest';
import { circuits } from '../src/content/circuits';
import { drawings, withSheet } from '../src/content/schematics';
import { newJumper } from '../src/model/board';
import { compare, inspect } from '../src/model/check';
import { defaults, defOf } from '../src/model/library';
import { addWire } from '../src/model/sheet';
import type { Part, Project } from '../src/model/types';

const all = Object.entries(circuits).map(([id, p]) => [id, withSheet(p as Project, drawings[id])] as const), of = (id: string) => all.find((q) => q[0] === id)![1];
const board = (p: Project, ref: string, b: Part['board']): Project => ({ ...p, parts: p.parts.map((q) => (q.ref === ref ? { ...q, board: b } : q)) });
const kinds = (p: Project) => compare(p).map((q) => q.k);
const flip = (q: Part): Part => { const [a, b] = Object.keys(q.board); return { ...q, board: { [a]: q.board[b], [b]: q.board[a] } }; };

describe('სქემისა და დაფის შედარება', () => {
  it.each(all)('%s: სწორ დაფაზე შენიშვნა არ არის', (_, p) => { expect(compare(p)).toEqual([]); });
  it.each(all)('%s: მინიშნებებით დაფა სადენების გარეშე ბოლომდე აეწყობა', (_, p) => {
    let q: Project = { ...p, jumpers: [] }, n = 0;
    for (; n < 30; n++) { const w = compare(q)[0]; if (!w) break; expect(w.k).toBe('wire'); expect(w.wire).toBeDefined(); q = { ...q, jumpers: [...q.jumpers, newJumper(w.wire![0], w.wire![1], '')] }; }
    expect(compare(q)).toEqual([]); expect(n).toBeLessThanOrEqual(Math.max(p.jumpers.length, 0) + p.instruments.length + 2);
  });
  it('შებრუნებული რეზისტორი შეცდომა არ არის, შუქდიოდი კი არის', () => {
    const p = of('led'); expect(compare({ ...p, parts: p.parts.map((q) => (q.def === 'resistor' ? flip(q) : q)) })).toEqual([]);
    const r = compare({ ...p, parts: p.parts.map((q) => (q.def === 'led' ? flip(q) : q)) }); expect(r[0].k).toBe('reversed'); expect(r).toHaveLength(1);
  });
  it('ზედმეტ სადენს ასახელებს', () => { const p = of('divider'), bad = newJumper('b5', 'b15', ''), r = compare({ ...p, jumpers: [...p.jumpers, bad] }); expect(r.map((q) => q.k)).toEqual(['short']); expect(r[0].ids).toEqual([bad.uuid]); });
  it('დასადებ კომპონენტს სადენამდე ასახელებს', () => { const p = of('divider'), r = kinds({ ...board(p, 'R2', {}), jumpers: [] }); expect(r[0]).toBe('place'); expect(r).toContain('wire'); });
});
describe('სქემის შემოწმება', () => {
  it.each(all)('%s: ცნობარის სქემაზე შენიშვნა არ არის', (_, p) => { expect(inspect(p, false).map((q) => q.text)).toEqual([]); });
  const part = (ref: string, def: string, x: number, y: number, rot = 0): Part => ({ uuid: ref, ref, def, params: defaults(defOf(def)), board: {}, sch: { x, y, rot } });
  const make = (parts: Part[], ...w: [number, number][][]) => w.reduce(addWire, { format: 'electro-project', version: 2, uuid: 'u', title: '', source: 'schematic', parts, jumpers: [], instruments: [] } as Project), says = (p: Project) => inspect(p, false).map((q) => `${q.level}: ${q.text}`).join('\n');
  it('ხშირ შეცდომებს პოულობს', () => {
    const V = part('V1', 'supply', 0, 0), t: [number, number] = [0, -2], b: [number, number] = [0, 2];
    expect(says(make([V], [t, [3, -2], [3, 2], b]))).toMatch(/bad: V1.*მოკლე ჩართვა/);
    expect(says(make([V, part('D1', 'led', 6, 0)], [t, [6, -2]], [b, [6, 2]]))).toMatch(/bad: D1.*რეზისტორი/);
    expect(says(make([V, part('D1', 'led', 6, 0, 180)], [t, [6, -2]], [b, [6, 2]]))).toMatch(/D1 უკუღმაა/);
    expect(says(make([V, part('R1', 'resistor', 6, 0)], [t, [6, -2]]))).toMatch(/R1: ერთი ფეხი/);
    expect(says(make([V, part('R1', 'resistor', 6, 0)]))).toMatch(/R1 არაფერთან/);
    expect(says(make([V, part('R1', 'resistor', 6, 0)], [t, [6, -2]], [b, [6, 2]], [[6, 2], [9, 2]]))).toMatch(/ბოლო არსად/);
    expect(says(make([V, part('R1', 'resistor', 6, 0), part('R2', 'resistor', 12, 0), part('R3', 'resistor', 18, 0)], [t, [6, -2]], [b, [6, 2]], [[12, -2], [18, -2]], [[12, 2], [18, 2]]))).toMatch(/დაკავშირებული: R2, R3/);
    const amp: Project = { ...make([V], [t, [6, -2]], [b, [6, 2]]), instruments: [{ kind: 'meter', uuid: 'm', mode: 'A', sch: { x: 6, y: 0, rot: 0 } }] }; expect(says(amp)).toMatch(/bad: მულტიმეტრი ამპერმეტრად/);
    expect(says(make([part('R1', 'resistor', 6, 0)]))).toMatch(/წყარო არ არის/);
  });
});
