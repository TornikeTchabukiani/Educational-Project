import { describe, expect, it } from 'vitest';
import { circuits } from '../src/content/circuits';
import { drawings, withSheet } from '../src/content/schematics';
import { compare } from '../src/model/check';
import { boardView, connections, loosePins, pinAt, sheetView } from '../src/model/connect';
import { at, type Placed } from '../src/model/geometry';
import { defaults, defOf, library } from '../src/model/library';
import { addWire, artBox, flipped, insertInline, labelSide, layOut, moveItems, removeItems, sheetOf, shiftItems, tidy, turned } from '../src/model/sheet';
import type { Part, Project } from '../src/model/types';

const all = Object.entries(circuits).map(([id, p]) => [id, withSheet(p as Project, drawings[id])] as const);
const nets = (p: Project) => connections(p).nets.map((n) => n.pins.map((c) => `${c.part}.${c.pin}`).sort().join(' ')).sort();
const part = (ref: string, def: string, x: number, y: number, rot = 0): Part => ({ uuid: ref, ref, def, params: defaults(defOf(def)), board: {}, sch: { x, y, rot } });
const project = (parts: Part[]): Project => ({ format: 'electro-project', version: 2, uuid: 'u', title: '', source: 'schematic', parts, jumpers: [], instruments: [] });
const right = (p: Project) => sheetOf(p).wires.every((w) => w.from[0] === w.to[0] || w.from[1] === w.to[1]);

describe('სქემა', () => {
  it.each(all)('%s: ნახაზი და დაფა ერთსა და იმავე წრედს იძლევა', (id, p) => {
    expect(nets(sheetView(p))).toEqual(nets(boardView(p))); expect(compare(p)).toEqual([]); if (!['relay', 'relaydrive', 'rheostat', 'emf', 'idealsource', 'kirchhoff', 'psu', 'siggen'].includes(id)) expect(loosePins(p)).toEqual([]);
  });
  it.each(all)('%s: გადატანა და მობრუნება შეერთებებს არ ცვლის', (_, p) => {
    for (const q of p.parts) for (const [dx, dy] of [[0, -40], [0, 40], [-60, 0]]) { const n = shiftItems(p, new Set([q.uuid]), dx, dy); expect(right(n)).toBe(true); const lost = nets(sheetView(p)).flatMap((l) => l.split(' ').map((a) => [a, l] as const)); for (const [a, l] of lost) expect(connections(sheetView(n)).nets.some((x) => l.split(' ').every((k) => x.pins.some((c) => `${c.part}.${c.pin}` === k))), `${q.ref} ${a}`).toBe(true); }
    const whole = shiftItems(p, new Set([...p.parts, ...p.instruments, ...sheetOf(p).wires].map((q) => q.uuid)), 7, -3); expect(nets(sheetView(whole))).toEqual(nets(sheetView(p))); expect(right(whole)).toBe(true);
  });
  it('გადაკვეთა არ აერთებს, T-ს ფორმის შეხება კი აერთებს', () => {
    const p = project([part('R1', 'resistor', 0, 5), part('R2', 'resistor', 10, 5), part('R3', 'resistor', 5, 5)]);
    const cross = addWire(addWire(p, [[0, 3], [0, 0], [10, 0], [10, 3]]), [[5, 3], [5, -4]]); expect(nets(cross)).toContain('R1.1 R2.1'); expect(nets(cross)).toContain('R3.1');
    expect(nets(addWire(addWire(p, [[0, 3], [0, 0], [10, 0], [10, 3]]), [[5, 3], [5, 0]]))).toContain('R1.1 R2.1 R3.1');
  });
  it('ერთ წრფეზე მდებარე სადენები ერთიანდება, მაგრამ შეერთება არ იკარგება', () => {
    const w = (n: string, a: [number, number], b: [number, number]) => ({ uuid: n, from: a, to: b });
    expect(tidy([w('a', [0, 0], [4, 0]), w('b', [9, 0], [4, 0]), w('c', [2, 0], [3, 0])])).toHaveLength(1);
    expect(tidy([w('a', [0, 0], [4, 0]), w('b', [4, 0], [9, 0]), w('c', [4, -3], [4, 3])])).toHaveLength(3);
  });
  it('კვანძის სახელი და მიწა სადენის გარეშე აერთებს', () => {
    const p = project([part('V1', 'supply', 0, 5), part('R1', 'resistor', 10, 5)]), [a, b, c, d] = [pinAt(p.parts[0], '+'), pinAt(p.parts[1], '1'), pinAt(p.parts[0], '-'), pinAt(p.parts[1], '2')];
    const q = { ...p, schematic: { wires: [], labels: [{ uuid: 'l1', x: a[0], y: a[1], text: 'IN' }, { uuid: 'l2', x: b[0], y: b[1], text: 'IN' }], grounds: [{ uuid: 'g1', x: c[0], y: c[1] }, { uuid: 'g2', x: d[0], y: d[1] }] } };
    expect(connections(q).nets.map((n) => [n.name, n.pins.length]).sort()).toEqual([['GND', 2], ['IN', 2]]);
  });
  it('ერთმანეთზე დადებული ფეხები მოშორებისას სადენით რჩება მიბმული', () => {
    const p = project([part('R1', 'resistor', 0, 2), part('R2', 'resistor', 0, 6)]); expect(nets(p)).toContain('R1.2 R2.1'); expect(nets(shiftItems(p, new Set(['R2']), 5, 3))).toContain('R1.2 R2.1');
  });
  it('სარკე და შემობრუნება', () => {
    const p: Placed = { x: 3, y: 4, rot: 90 }, m = flipped(p); for (const [x, y] of [[2.54, 5.08], [-5.08, 0]]) { const a = at(p, x, y), b = at(m, x, y); expect(b).toEqual([6 - a[0], a[1]]); }
    const r = (q: Placed) => turned(turned(turned(turned(q)))); expect(r(m)).toEqual(m); expect(flipped(m)).toEqual(p);
  });
  it('სქემიდან წაშლილი კომპონენტი დაფაზე რჩება', () => {
    const p = all.find(([id]) => id === 'led')![1], n = removeItems(p, new Set([p.parts[1].uuid])); expect(n.parts[1].sch).toBeUndefined(); expect(nets(boardView(n))).toEqual(nets(boardView(p)));
    const alone = project([part('R1', 'resistor', 0, 0)]); expect(removeItems(alone, new Set(['R1'])).parts).toHaveLength(0);
  });
  it('დაფის კომპონენტები სქემაზე ერთმანეთს არ ედება', () => { const p = layOut(circuits.blinker as Project); expect(new Set(p.parts.map((q) => `${q.sch!.x},${q.sch!.y}`)).size).toBe(p.parts.length); expect(connections(sheetView(p)).nets.every((n) => n.pins.length === 1)).toBe(true); });

});

it('სადენზე დადებული კომპონენტი მიმდევრობით ჯდება', () => {
  const p = addWire(project([part('R1', 'resistor', 0, 2), part('R2', 'resistor', 12, 2), part('R3', 'resistor', 6, 0, 90)]), [[0, 0], [12, 0]]); expect(nets(p)).toContain('R1.1 R2.1 R3.1 R3.2');
  const n = nets(insertInline(p, 'R3')); expect(n).toContain('R1.1 R3.1'); expect(n).toContain('R2.1 R3.2');
});

it('წარწერა ყოველთვის ფეხისგან თავისუფალ მხარესაა, მიწა კი ტრიალდება', () => {
  for (const d of library.values()) if (d.place.kind !== 'rigid' || !d.place.chip) for (const rot of [0, 90, 180, 270]) for (const mirror of [false, true]) { const s = { x: 0, y: 0, rot, mirror }, k = labelSide(d.id, s), b = artBox(d.id, s); for (const q of d.pins) { const [x, y] = at(s, q.x, q.y); expect(k === 'right' ? x > b[2] + 1e-6 : k === 'left' ? x < b[0] - 1e-6 : k === 'top' ? y < b[1] - 1e-6 : y > b[3] + 1e-6, `${d.id} ${rot} ${mirror} ${k}`).toBe(false); } }
  const p: Project = { ...project([]), schematic: { wires: [{ uuid: 'w', from: [0, 0], to: [4, 0] }], labels: [], grounds: [{ uuid: 'g', x: 4, y: 0 }] } }, n = moveItems(p, new Set(['g']), turned); expect(n.schematic!.grounds[0]).toEqual({ uuid: 'g', x: 4, y: 0, rot: 90 }); expect(n.schematic!.wires).toHaveLength(1); expect(shiftItems(n, new Set(['g']), 0, 3).schematic!.grounds[0]).toEqual({ uuid: 'g', x: 4, y: 3, rot: 90 });
});
