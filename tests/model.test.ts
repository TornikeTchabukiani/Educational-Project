import { combo } from '../src/content/Combo';
import { describe, expect, it } from 'vitest';
import { circuits } from '../src/content/circuits';
import { basics } from '../src/content/Basics';
import { capacitors } from '../src/content/Capacitor';
import { chapters, introduced } from '../src/content/chapters';
import { devices } from '../src/content/Devices';
import { guides } from '../src/content/guides';
import { mathChapters } from '../src/content/mathematics';
import { titles } from '../src/content/titles';
import { acpower, biot, earthfield, eddy, motional, motors, threephase } from '../src/content/Induced';
import { machines, points, safety } from '../src/content/Static';
import { coulomb, field, gauss, levels, potential, work } from '../src/content/Fields';
import { digital } from '../src/content/Digital';
import { logic } from '../src/content/Logic';
import { captypes, contacts, mosfet, pwm } from '../src/content/Parts';
import { analyses } from '../src/content/Analysis';
import { direct } from '../src/content/Direct';
import { magnetism } from '../src/content/Magnetism';
import { lamp, liquids, plasma, vacuum } from '../src/content/Media';
import { piezo, superconductor, thermo } from '../src/content/MediaSolid';
import { ohmLaw } from '../src/content/Ohm';
import { semiconductors } from '../src/content/Semiconductor';
import { standard } from '../src/content/Standard';
import type { BoardSize, Project } from '../src/model/types';
import { compare } from '../src/model/check';
import { connections } from '../src/model/connect';
import { drawings, withSheet } from '../src/content/schematics';
import { alignBend, bendIndex, boards, holesOn, isOn, lostOn, resize, rightOf, defaultLeads, fits, freeSpot, holeOf, holes, placeAt, seat, shorts, turnOf, twoRow, rotate, shift, stripHoles } from '../src/model/board';
import { computeAll } from '../src/content/Analysis';
import { colorCode } from '../src/three/parts';
import { defOf, isSource, library } from '../src/model/library';
import { toKicad } from '../src/kicad/export';
import { parseValue } from '../src/ui/Num';
import { parseProject } from '../src/ui/store';

describe('სამაკეტო დაფა', () => {
  it('დაფის სამი ზომა, სწორი ზოლებით', () => {
    expect(holes).toHaveLength(830); for (const [k, b] of Object.entries(boards)) expect(holesOn(k as BoardSize), k).toHaveLength(b.holes);
    expect(isOn('a31')).toBe(false); expect(isOn('a31', 'full')).toBe(true); expect(isOn('BP1', 'mini')).toBe(false); expect(isOn('j17', 'mini')).toBe(true);
    expect(stripHoles('c7').map((h) => h.id).sort()).toEqual(['a7', 'b7', 'c7', 'd7', 'e7']);
    expect(holeOf('e1').z - holeOf('f1').z).toBeCloseTo(7.62);
  });
  it('დაფის ზომის შეცვლისას წრედი ადგილზე რჩება', () => {
    const p = circuits.led, big = resize(p, 'full'); expect(big.size).toBe('full'); expect(big.parts.map((q) => q.board)).toEqual(p.parts.map((q) => q.board)); expect(resize(big, 'half')).toEqual(p);
    expect(lostOn(p, 'full')).toEqual([]); expect(lostOn(p, 'mini').length).toBeGreaterThan(0); expect(lostOn(circuits.synccount, 'half').length).toBeGreaterThan(0);
    const two = circuits.sources, moved = resize(two, 'full'); expect(moved.parts[1].at![0] - two.parts[1].at![0]).toBeCloseTo(rightOf('full') - rightOf('half'));
    expect(parseProject(JSON.stringify(big)).size).toBe('full'); expect(parseProject(JSON.stringify(p)).size).toBeUndefined(); expect(() => parseProject(JSON.stringify({ ...circuits.fsm, size: undefined }))).toThrow();
  });
  it('კვების ბლოკი და გენერატორი დაფის სხვადასხვა მხარეს დგას', () => {
    for (const [k, p] of Object.entries(circuits)) { const s = p.parts.find((q) => q.def === 'supply'), g = p.parts.find((q) => q.def === 'generator'); if (s && g) expect(((s.at?.[0] ?? -67) > 0) !== ((g.at?.[0] ?? -67) > 0), k).toBe(true); }
  });
  it('ყოველი კომპონენტი ეტევა, ტრიალდება და გადაიტანება', () => {
    // ლოგიკური მიკროსქემები მხოლოდ კორპუსის ზომით განსხვავდება: თითო ზომიდან ერთი მოწმდება
    const sizes = new Set<number>(), some = [...library.values()].filter((d) => !d.box || d.id === 'nano' || (!sizes.has(d.pins.length) && sizes.add(d.pins.length)));
    for (const d of some) {
      const p = { ...circuits.ohm, parts: [], jumpers: [] };
      if (d.place.kind === 'leads') { expect(defaultLeads(p)).toEqual({ '+': ['FP1'], '-': ['FN1'] }); continue; }
      if (twoRow(d)) {
        // მიკროსქემა დაფის ნებისმიერ ადგილას მიტანისას ღარზე ჯდება და ფეხები ერთმანეთს არ უერთდება
        for (const at of [[-10, 0], [-12, 14], [20, -13], [36, 3]] as [number, number][]) for (const r of [0, 90, 180, 270]) { const b = seat(d, at, r)!; expect(b, d.id).toBeDefined(); expect(shorts(d, b), d.id).toBe(false); expect(fits(p, d, b), d.id).toBe(true); if (d.place.kind === 'rigid' && d.place.chip && d.id !== 'nano') expect(new Set(Object.values(b).flat().map((h) => h[0]))).toEqual(new Set(['e', 'f'])); const n = rotate(d, b)!; expect(n, d.id).toBeDefined(); expect(shorts(d, n)).toBe(false); expect(turnOf(d, n)).not.toBe(turnOf(d, b)); }
        continue;
      }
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
    const p = withSheet(circuits.delay, drawings.delay);
    expect(compare(p)).toEqual([]);
    expect(compare({ ...p, jumpers: [p.jumpers[0], { ...p.jumpers[1], to: 'a13' }] }).map((x) => x.k)).toContain('wire');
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
    expect(row('ohm', 0)).toBe('0,01%-ზე ნაკლები'); expect(row('blink', 0)).toBe('829 ms'); expect(parseFloat(row('charge', 2))).toBeCloseTo(parseFloat(row('charge', 3)), -1);
  });
});

describe('KiCad', () => {
  it('ამპერმეტრის ადგილას წრედი გაწყვეტილი არ რჩება', () => { for (const id of ['jfet', 'zener', 'regulator'] as const) expect((toKicad(circuits[id], 'x')['x.kicad_sch'].match(/\(no_connect/g) ?? []).length).toBe(0); });
  it('UUID-ები უნიკალურია და ფაილი განმეორებადი', () => {
    for (const p of Object.values(circuits)) {
      const a = toKicad(p, 'x'); expect(a).toEqual(toKicad(p, 'x'));
      const ids = [...a['x.kicad_sch'].matchAll(/\(uuid "([^"]+)"\)/g)].map((m) => m[1]); expect(new Set(ids).size).toBe(ids.length);
    }
  });
});

describe('წყაროები, მოღუნული სადენები და ცნობარის თანმიმდევრობა', () => {
  it('ყოველ ახალ წყაროს თავისი ადგილი და თავისი ზოლები აქვს', () => {
    let p = { ...circuits.ohm, parts: [], jumpers: [], instruments: [] } as Project; const at: string[] = [];
    for (let i = 0; i < 5; i++) { const spot = freeSpot(p), board = defaultLeads(p, spot)!; expect(board).toBeDefined(); at.push(spot.join()); p = { ...p, parts: [...p.parts, { uuid: `s${i}`, ref: `V${i}`, def: 'supply', params: { voltage: 5, current: 0.5 }, board, at: spot }] }; }
    expect(new Set(at).size).toBe(5); expect(new Set(p.parts.flatMap((q) => Object.values(q.board).flat().map((h) => connections(p).netOfHole(h)))).size).toBe(10);
  });
  it('მოღუნული სადენი და მოწყობილობის ადგილი ფაილში ინახება და შეერთებას არ ცვლის', () => {
    const p: Project = { ...circuits.led, jumpers: circuits.led.jumpers.map((j) => ({ ...j, via: [[-40, 30], [-40, 10]] as [number, number][] })), parts: circuits.led.parts.map((q) => (q.def === 'supply' ? { ...q, at: [10, 60], via: { '+': [[0, 40]] } } : q)) }, q = parseProject(JSON.stringify(p));
    expect(q.jumpers).toEqual(p.jumpers); expect(q.parts).toEqual(p.parts); expect(connections(q).nets).toEqual(connections(circuits.led).nets);
    const bad = parseProject(JSON.stringify({ ...p, jumpers: [{ ...p.jumpers[0], via: [[1, 'x'], [1e9, 0], [3, 4]] }] })); expect(bad.jumpers[0].via).toEqual([[3, 4]]);
  });
  it('მოღუნვის წერტილი სწორ მონაკვეთში ჯდება', () => {
    expect(bendIndex([0, 0], [[10, 0], [10, 10]], [20, 10], [10.5, 5])).toBe(1); expect(bendIndex([0, 0], [], [20, 0], [5, 5])).toBe(0); expect(alignBend([10.8, 5], [[10, 0], [20, 10]])).toEqual([10, 5]);
  });
  it('სტატია მხოლოდ უკვე ახსნილ ცნებებსა და კომპონენტებს იყენებს', () => {
    const order = chapters.flatMap((c) => c.pages.map((q) => q.id)), at = (id: string) => order.indexOf(id);
    expect(new Set(order).size).toBe(order.length);
    for (const q of chapters.flatMap((c) => c.pages)) for (const n of q.needs ?? []) { expect(at(n), `${q.id} → ${n}`).toBeGreaterThanOrEqual(0); expect(at(n), `${q.id} → ${n}`).toBeLessThan(at(q.id)); }
    for (const e of [...basics, ...ohmLaw, ...direct, coulomb, field, gauss, work, potential, levels, points, machines, safety, biot, earthfield, motional, eddy, threephase, motors, acpower, lamp, liquids, plasma, vacuum, superconductor, thermo, piezo, ...capacitors, ...magnetism, ...semiconductors, ...standard, ...logic, ...combo, ...digital, ...devices, captypes, contacts, mosfet, pwm]) { expect(e.quiz.length, `${e.id}: კითხვები`).toBeGreaterThanOrEqual(5); expect(e.uses.length, `${e.id}: გამოყენება`).toBeGreaterThanOrEqual(3); }
    for (const [key, p] of Object.entries(circuits)) { const id = ({ irrigation: 'oled', tower: 'sonar', arm: 'servo', potseries: 'series', emf: 'sources', twolamps: 'coil', opendrain: 'buffers', display: 'decoders', voting: 'multiplexer', adder2: 'adders', runner: 'registers', mod6: 'synccount', mono: 'timer555', crossing: 'digout', portcount: 'avr', buttonscan: 'buttonin', pwmrc: 'pwmout', running: 'array', stepled: 'func', lightalarm: 'lightsense', lampdrive: 'drive', relaydrive: 'drive', shiftleds: 'shiftout', tacho: 'timerint', lowvolt: 'adcnoise', sleepy: 'sleep', batmon: 'selfpower', spiloop: 'spi' } as Record<string, string>)[key] ?? key; expect(at(id), id).toBeGreaterThanOrEqual(0); for (const q of p.parts) expect(at(introduced[q.def]), `${id}: ${q.def}`).toBeLessThanOrEqual(at(id)); }
    expect(chapters.map((c) => c.title)).toEqual(['ელექტრული მოვლენები: ელემენტარული მუხტიდან ელექტრულ წრედამდე', 'კონდენსატორი', 'მაგნიტური მოვლენები', 'დენი სხვადასხვა გარემოში', 'ნახევარგამტარები', 'ციფრული ელექტრონიკა: ლოგიკა', 'ციფრული ელექტრონიკა: მეხსიერება, თვლა და დრო', 'ხელსაწყოები და სიმულაცია', 'მიკროკონტროლერები']);
  });
  it('ახალი გრაფიკების რიცხვები ხელით გამოთვლილს ემთხვევა', () => {
    const a = computeAll(), all = (k: keyof typeof a) => a[k].rows.map((r) => r[1]).join(' | '); for (const [k, r] of Object.entries(a)) for (const s of r.chart.series) { expect(s.x.every(Number.isFinite), `${k} x`).toBe(true); if (k !== 'gas') expect(s.y.every(Number.isFinite), `${k} y`).toBe(true); }
    for (const [k, r] of Object.entries(a)) for (const [n, v] of r.rows) expect(v, `${k}: ${n}`).not.toMatch(/NaN|undefined|Infinity/);
    expect(all('force')).toContain('150 mN'); expect(all('rail')).toMatch(/40 mV .*4 A .*160 mN .*125 ms .*125 mm .*10 mJ/); expect(all('line')).toMatch(/90\.9 A .*22\.1 Ω .*1\.8%/); expect(all('bath')).toMatch(/3\.6 kC .*1\.19 g .*11\.2 · 10²¹ .*13\.2 µm/); expect(all('motor')).toMatch(/5634 ბრ|5 634 ბრ/); expect(all('valve')).toMatch(/100 eV .*5\.93 Mm\/s .*2\.0%/); expect(all('crystal')).toMatch(/150 nC .*30\.1 pF .*4\.98 kV/); expect(all('wave')).toMatch(/884 µW\/m²/); expect(all('earth')).toContain('61°'); expect(all('sheet')).toMatch(/14\d m?W\/kg/);
  });
  it('ყოველ კომპონენტსა და ხელსაწყოს მუშაობის პრინციპის სტატია აქვს', () => {
    const ids = new Set(chapters.flatMap((c) => c.pages.map((q) => q.id)));
    for (const d of library.values()) expect(ids.has(d.article), `${d.id}: სტატია „${d.article}“`).toBe(true);
    for (const [k, id] of Object.entries(guides)) expect(ids.has(id), `${k}: სტატია „${id}“`).toBe(true);
    for (const e of [...devices, captypes, contacts, mosfet, pwm]) if (e.id !== 'workshop') expect(analyses[e.id], `${e.id}: გრაფიკი`).toBeDefined();
  });
  it('ყოველ სტატიას მასწავლებლის ენაზე დაწერილი სათაური აქვს', () => { expect(Object.keys(titles).sort()).toEqual([...chapters, ...mathChapters].flatMap((c) => c.pages.map((q) => q.id)).sort()); expect(new Set(Object.values(titles)).size).toBe(Object.keys(titles).length); });
  it('ცნობარის წრედებში კვება ლაბორატორიული ბლოკიდან ან გენერატორიდან მოდის', () => { for (const [id, p] of Object.entries(circuits)) if (!['resistance', 'battery', /* ბატარეა თვითონ არის თემა */ 'sleepy', 'batmon', 'pumpdrive', 'irrigation', 'tower'].includes(id)) for (const q of p.parts.filter((x) => isSource(x.def))) expect(['supply', 'generator'], id).toContain(q.def); });
});
