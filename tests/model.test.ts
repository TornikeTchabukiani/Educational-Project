import { describe, expect, it } from 'vitest';
import { circuits } from '../src/content/circuits';
import { compareBoard, connections, defaultLeads, fits, holeOf, holes, placeAt, rotate, shift, stripHoles } from '../src/model/board';
import { computeAll } from '../src/content/Analysis';
import { colorCode } from '../src/three/parts';
import { defOf, library } from '../src/model/library';
import { toKicad } from '../src/kicad/export';
import { parseValue } from '../src/ui/Num';
import { parseProject } from '../src/ui/store';

describe('სამაკეტო დაფა', () => {
  it('400 ხვრელი, სწორი ზოლებით', () => {
    expect(holes).toHaveLength(400);
    expect(stripHoles('c7').map((h) => h.id).sort()).toEqual(['a7', 'b7', 'c7', 'd7', 'e7']);
    expect(holeOf('e1').z - holeOf('f1').z).toBeCloseTo(7.62);
  });
  it('ყოველი კომპონენტი ეტევა, ტრიალდება და გადაიტანება', () => {
    for (const d of library.values()) {
      const p = { ...circuits.ohm, parts: [], jumpers: [] };
      if (d.place.kind === 'leads') { expect(defaultLeads(p)).toEqual({ '+': ['FP1'], '-': ['FN1'] }); continue; }
      const board = placeAt(d, holeOf('e10'), 0)!;
      expect(board, d.id).toBeDefined(); expect(fits(p, d, board), d.id).toBe(true);
      expect(shift(d, board, holeOf('e10'), holeOf('e12')), d.id).toBeDefined();
      if (d.place.kind === 'flex') { let b = board; for (let i = 0; i < 4; i++) b = rotate(d, b) ?? b; expect(Object.keys(b)).toEqual(Object.keys(board)); }
    }
  });
  it('დაკავებულ ხვრელში არ ჯდება', () => expect(fits(circuits.led, defOf('resistor'), { 1: ['c5'], 2: ['b20'] })).toBe(false));
  it('მზა წრედებში ყველაფერი თავისუფალ ხვრელშია და სქემას ემთხვევა', () => {
    for (const p of Object.values(circuits)) for (const q of p.parts) expect(fits(p, defOf(q.def), q.board, q.uuid), `${p.title} ${q.ref}`).toBe(true);
    const nets = connections(circuits.delay).nets.map((n) => n.pins.map((c) => `${c.part}.${c.pin}`).sort().join(' ')).sort();
    expect(nets).toEqual(['C1.+ Q1.B R2.2', 'C1.- Q1.E V1.-', 'D1.A R1.2', 'D1.K Q1.C', 'R1.1 R2.1 SW1.2', 'SW1.1 V1.+']);
  });
  it('სქემასთან შედარება შეცდომას პოულობს', () => {
    const p = { ...circuits.delay, schematic: { sheets: [], wires: [], nets: connections(circuits.delay).nets } };
    expect(compareBoard(p)).toEqual([]);
    expect(compareBoard({ ...p, jumpers: [p.jumpers[0], { ...p.jumpers[1], to: 'a13' }] }).map((x) => x.kind)).toEqual(['open']);
  });
});

describe('შეყვანა და ფაილები', () => {
  it('მნიშვნელობების ჩაწერა', () => {
    expect([parseValue('4.7k', 'Ω'), parseValue('100 µF', 'F'), parseValue('0,25', 'W'), parseValue('10M', 'Ω'), parseValue('5 mH', 'H'), parseValue('აბგ', 'Ω'), parseValue('1e999', 'V')]).toEqual([4700, 1e-4, 0.25, 1e7, 5e-3, undefined, Infinity]);
  });
  it('ფერადი კოდი: 330 Ω და 47 kΩ', () => { expect(colorCode(330).slice(0, 3)).toEqual(['#e2711d', '#e2711d', '#6b3a1c']); expect(colorCode(47000).slice(0, 3)).toEqual(['#e8c72c', '#7a3f98', '#e2711d']); });
  it('შენახული წრედი უცვლელად იხსნება, დაზიანებული კი არა', () => {
    for (const p of Object.values(circuits)) expect(parseProject(JSON.stringify(p)).parts).toEqual(p.parts.map((q) => ({ ...q })));
    const bad = (f: (p: any) => void) => () => { const p = JSON.parse(JSON.stringify(circuits.led)); f(p); return parseProject(JSON.stringify(p)); };
    expect(bad((p) => { p.parts[1].board['1'] = ['z99']; })).toThrow(); expect(bad((p) => { p.parts[1].params.resistance = -5; })).toThrow();
    expect(bad((p) => { p.parts[1].def = '__proto__'; })).toThrow(); expect(bad((p) => { p.parts[1].params.resistance = null; })).toThrow(); expect(() => parseProject('null')).toThrow();
  });
});

describe('ძველი ფაილი და ანალიზი', () => {
  it('ვერსია 1 იხსნება და შეერთებები იგივე რჩება', () => {
    const v2 = circuits.delay, old = { ...v2, version: 1, instruments: undefined, meter: { mode: 'V', red: 'c11', black: 'FN14' }, parts: v2.parts.map((q) => (q.def === 'supply' ? { ...q, params: { voltage: 9, rInt: 0.1, iMax: 1 }, board: { '+': ['BP1', 'FP1'], '-': ['BN1', 'FN1'] } } : q)) };
    const p = parseProject(JSON.stringify(old)), nets = (x: typeof p) => connections(x).nets.map((n) => n.pins.map((c) => c.part + c.pin).sort().join()).sort();
    expect(nets(p)).toEqual(nets(v2)); expect(p.parts[0].params).toEqual({ voltage: 9, current: 1 }); expect(p.instruments).toHaveLength(1);
  });
  it('ცნობარის გამოთვლები', () => {
    const a = computeAll(), row = (k: keyof typeof a, n: number) => a[k].rows[n][1];
    for (const [k, r] of Object.entries(a)) for (const s of r.chart.series) expect(s.y.every(Number.isFinite), k).toBe(true);
    expect(row('coulomb', 0)).toBe('899 mN'); expect(row('drift', 1)).toBe('3.8 საათში'); expect(row('wire', 0)).toBe('336 mΩ'); expect(row('divider', 0)).toBe('3.33 V');
    expect(row('ohm', 0)).toBe('0.01%-ზე ნაკლები'); expect(row('blink', 0)).toBe('829 ms'); expect(parseFloat(row('charge', 2))).toBeCloseTo(parseFloat(row('charge', 3)), -1);
  });
});

describe('KiCad', () => {
  it('UUID-ები უნიკალურია და ფაილი განმეორებადი', () => {
    for (const p of Object.values(circuits)) {
      const a = toKicad(p, 'x'); expect(a).toEqual(toKicad(p, 'x'));
      const ids = [...a['x.kicad_sch'].matchAll(/\(uuid "([^"]+)"\)/g)].map((m) => m[1]); expect(new Set(ids).size).toBe(ids.length);
    }
  });
});
