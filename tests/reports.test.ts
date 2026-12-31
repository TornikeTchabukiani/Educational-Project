import { describe, expect, it } from 'vitest';
import { circuits } from '../src/content/circuits';
import { drawings, withSheet } from '../src/content/schematics';
import { compare } from '../src/model/check';
import { clipOf, paste } from '../src/model/copy';
import { link, match, pairs } from '../src/model/link';
import { fits, misfit } from '../src/model/board';
import { defOf } from '../src/model/library';
import { parseLab, emptyLab } from '../src/lab/store';
import { moves } from '../src/ui/Figure';
import type { Part, Project } from '../src/model/types';

const all = Object.entries(circuits as Record<string, Project>).filter(([id]) => drawings[id]).map(([id, p]) => [id, withSheet(p, drawings[id])] as const), blinker = all.find(([id]) => id === 'blinker')![1];
/** იგივე წრედი, რომელიც სქემაზე და დაფაზე ცალ-ცალკე, სხვადასხვა სახელით აიწყო. */
function apart(p: Project): Project {
  const twin = (q: Part, i: number): Part => { const { sch: _, ...rest } = q; return { ...rest, uuid: `b${i}`, ref: `${q.ref}b` }; };
  return { ...p, parts: [...p.parts.map((q) => (q.def === 'supply' ? q : { ...q, board: {} })), ...p.parts.filter((q) => q.def !== 'supply').map(twin).reverse()] };
}
describe('ტესტერების შენიშვნები', () => {
  it('დაფაზე ცალკე აწყობილი წრედი სქემას სწორად უკავშირდება', () => {
    const bad: string[] = [];
    for (const [id, p] of all) { const q = apart(p); if (!pairs(q).length) continue; const done = match(q).reduce((x, [a, b]) => link(x, a, b), q); if (done.parts.length !== p.parts.length || compare(done).length) bad.push(`${id}: ${compare(done).map((x) => x.text).join(' ')}`); }
    expect(bad).toEqual([]);
  });
  it('დაკავშირებისას ადგილი დაფიდან რჩება, სახელი და მნიშვნელობა კი სქემიდან', () => {
    const p = blinker, q = apart(p), a = q.parts.find((x) => x.ref === 'R1b')!, b = q.parts.find((x) => x.ref === 'R2')!, n = link(q, a.uuid, b.uuid), one = n.parts.find((x) => x.uuid === b.uuid)!;
    expect([one.ref, one.board, one.params, one.sch]).toEqual(['R2', a.board, b.params, b.sch]); expect(link(q, a.uuid, q.parts.find((x) => x.ref === 'Q1')!.uuid)).toBe(q);
  });
  it('მიზეზი და ხვრელები, თუ კომპონენტი არ ეტევა', () => {
    const p = blinker, r = defOf('resistor'), taken = p.parts.find((q) => q.ref === 'R1')!.board['2'][0], bad = misfit(p, r, { 1: ['j30'], 2: [taken] })!;
    expect(bad.holes).toEqual([taken]); expect(bad.text).toContain('R1');
    expect(misfit(p, r, { 1: ['j29'], 2: ['j30'] })!.text).toContain('ახლოსაა'); expect(misfit(p, r, { 1: ['j1'], 2: ['j30'] })!.text).toContain('სწვდება');
    for (const q of p.parts) expect(misfit(p, defOf(q.def), q.board, q.uuid) === undefined).toBe(fits(p, defOf(q.def), q.board, q.uuid));
  });
  it('სქემის ასლს ახალი ნომრები აქვს და საწყისი არ იცვლება', () => {
    const p = blinker, ids = new Set([...p.parts.filter((q) => q.sch).slice(0, 4), ...(p.schematic?.wires ?? []).slice(0, 3)].map((q) => q.uuid)), n = paste(p, clipOf(p, ids), 20, 0);
    expect(n.ids.length).toBe(7); expect(n.project.parts.slice(0, p.parts.length)).toEqual(p.parts); expect(new Set(n.project.parts.map((q) => q.ref)).size).toBe(n.project.parts.length);
    expect(n.project.parts.slice(p.parts.length).every((q) => !Object.keys(q.board).length)).toBe(true);
  });
  it('გაზომვების სერია ფაილში ინახება', () => {
    const p = { ...emptyLab(), run: 1, rows: [{ kind: 'balance' as const, values: [5, 1, 400] }, { kind: 'balance' as const, values: [5, 1, 400], run: 1 }] }, q = parseLab(JSON.stringify(p));
    expect(q.rows).toEqual(p.rows); expect(q.run).toBe(1); expect('run' in parseLab(JSON.stringify(emptyLab()))).toBe(false);
  });
  it('გაჩერების ღილაკი მხოლოდ მოძრავ სურათს აქვს', () => {
    expect(moves((p, t) => p.ball(100 + t * 5, 20, 5, 'red'), {})).toBe(true); expect(moves((p) => p.ball(100, 20, 5, 'red'), {})).toBe(false); expect(moves((p, _t, v) => p.ball(100 + p.acc('x', v.s), 20, 5, 'red'), { s: 0 })).toBe(false); expect(moves((p, _t, v) => p.ball(100 + p.acc('x', v.s), 20, 5, 'red'), { s: 9 })).toBe(true);
  });
});
