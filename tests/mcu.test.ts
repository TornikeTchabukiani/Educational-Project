import { Simulation as Ngspice } from 'eecircuit-engine';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { Engine, type Frame } from '../src/engine/host';
import { readHex, type Nano } from '../src/engine/mcu';
import { measureResistance, Simulation } from '../src/engine/simulation';
import { build, toSpice } from '../src/engine/build';
import { Circuit } from '../src/engine/circuit';
import { toKicad } from '../src/kicad/export';
import { inspect } from '../src/model/check';
import { fits, misfit, occupied } from '../src/model/board';
import { connections } from '../src/model/connect';
import { stamp } from '../src/code/program';
import { defaults, defOf } from '../src/model/library';
import { nanoIO, nanoPins, roleOf } from '../src/model/mcu';
import type { Jumper, Part, Project } from '../src/model/types';

const firmware = (name: string) => readHex(readFileSync(new URL(`./fixtures/${name}.hex`, import.meta.url), 'utf8')), hex = firmware('pins');
const boardsOf = (s: Simulation) => (s as unknown as { boards: Map<string, Nano> }).boards;
let n = 0;
const part = (def: string, ref: string, board: Record<string, string[]>, params = {}, control?: number): Part => ({ uuid: ref, ref, def, params: { ...defaults(defOf(def)), ...params }, board, ...(control === undefined ? {} : { control }) });
/** Nano დაფის მარჯვენა ნახევარში: TX d16-ზე, VIN h16-ზე. */
const nano = (ref = 'A1', control?: number, at = 16) => part('nano', ref, Object.fromEntries(nanoPins.map((id, i) => [id, [i < 15 ? `d${at + i}` : `h${at + 29 - i}`]])), {}, control);
const wire = (from: string, to: string): Jumper => ({ uuid: `j${n++}`, from, to, color: '#000' });
const project = (parts: Part[], jumpers: Jumper[] = [], more: Partial<Project> = {}): Project => ({ format: 'electro-project', version: 2, uuid: 'p', title: 't', source: 'board', parts, jumpers, instruments: [], ...more });
/** იმავე წრედს სხვა პროგრამით უშვებს. */
function start(p: Project, flash?: Uint16Array | Record<string, Uint16Array>) {
  const s = new Simulation(p); if (flash) for (const [id, b] of boardsOf(s)) { const f = flash instanceof Uint16Array ? flash : flash[id]; if (f) b.load(f); } return s;
}
const heard = (s: Simulation, ref: string) => new TextDecoder().decode(Uint8Array.from(s.board(ref)!.sent));
const run = (s: Simulation, t: number, h = 1e-3) => { for (let k = 0; k < Math.round(t / h); k++) s.tick(h); };
const V = (s: Simulation, ref: string, pin: string) => { const r = s.readings.get(ref)!; return r.v[pin] - r.v.GND; };

describe('Arduino Nano', () => {
  it('USB-დან იკვებება: 5V და 3V3 ფეხებზე სწორი ძაბვაა, GND კი ათვლის წერტილია', () => {
    const p = project([nano()]), s = start(p); run(s, 0.05);
    expect(V(s, 'A1', '5V')).toBeCloseTo(5, 1); expect(V(s, 'A1', '3V3')).toBeCloseTo(3.3, 1); expect(V(s, 'A1', 'RST')).toBeCloseTo(5, 1); expect(V(s, 'A1', 'AREF')).toBeCloseTo(5, 1);
    expect(connections(p).netOfPin('A1', 'GND')).toBe('GND'); expect(s.stuck).toBe(false); expect(s.warnings).toEqual([]);
  });
  it('ქარხნული პროგრამა შუქდიოდს წამში ერთხელ ანთებს', () => {
    const s = start(project([nano()])), edges: number[] = []; let was = false;
    for (let k = 0; k < 4200; k++) { s.tick(1e-3); const on = V(s, 'A1', 'D13') > 2.5; if (on !== was) edges.push(s.circuit.time); was = on; }
    expect(edges.length).toBeGreaterThanOrEqual(4); for (let i = 1; i < 4; i++) expect(edges[i] - edges[i - 1]).toBeCloseTo(1, 2);
  });
  it('შუქდიოდის დენი ფორმულას ემთხვევა', () => {
    // D13 h30-ზეა: i30 → 220 Ω → შუქდიოდი → GND
    const p = project([nano(), part('resistor', 'R1', { 1: ['j30'], 2: ['j12'] }, { resistance: 220 }), part('led', 'D1', { A: ['i12'], K: ['i11'] })], [wire('j11', 'c19')]), s = start(p); run(s, 0.5);
    const i = s.readings.get('D1')!.i.A, u = s.readings.get('D1')!.v.A - s.readings.get('D1')!.v.K; expect(i).toBeGreaterThan(5e-3); expect(i).toBeCloseTo((V(s, 'A1', 'D13') - u) / 220, 5);
    // იმავე ფეხიდან დაფის საკუთარი შუქდიოდი L-იც იკვებება
    expect(V(s, 'A1', '5V') - V(s, 'A1', 'D13')).toBeCloseTo(25 * (-s.readings.get('A1')!.i.D13 + s.circuit.current('A1:1')[0]), 3);
    run(s, 1); expect(Math.abs(s.readings.get('D1')!.i.A)).toBeLessThan(1e-6);
  });
  it('კითხულობს ღილაკს, ზომავს ძაბვას და PWM სიგნალს იძლევა', () => {
    // ღილაკი D2-სა (d20) და GND-ს შორის, 6k/4k გამყოფი A1-ზე (h26)
    const parts = [nano(), part('switch', 'SW1', { 1: ['e10'], 2: ['f10'] }, {}, 0), part('resistor', 'R1', { 1: ['j2'], 2: ['j6'] }, { resistance: 6000 }), part('resistor', 'R2', { 1: ['i6'], 2: ['i12'] }, { resistance: 4000 }), part('resistor', 'R3', { 1: ['a27'], 2: ['a13'] }, { resistance: 1000 })];
    const wires = [wire('d10', 'c20'), wire('g10', 'c19'), wire('i2', 'i19'), wire('h6', 'i26'), wire('h12', 'b19'), wire('b13', 'a19')];
    const p = project(parts, wires), s = start(p, hex); s.focus = 'R3'; run(s, 0.3);
    expect(V(s, 'A1', 'D2')).toBeGreaterThan(4.5); expect(V(s, 'A1', 'D4')).toBeLessThan(0.2);
    // PWM 64/255 = 25.1%, 1 kΩ + 25 Ω
    expect(s.detail!.reading.i[1]).toBeCloseTo((5 * 0.251) / 1025, 4);
    const text = heard(s, 'A1').trim().split('\n').map(Number); expect(text.at(-2)).toBeGreaterThanOrEqual(407); expect(text.at(-2)).toBeLessThanOrEqual(412);
    s.update({ ...p, parts: p.parts.map((q) => (q.ref === 'SW1' ? { ...q, control: 1 } : q)) }); run(s, 0.1); expect(V(s, 'A1', 'D2')).toBeLessThan(0.2); expect(V(s, 'A1', 'D4')).toBeGreaterThan(4.8);
  });
  it('VIN ფეხიდანაც იკვებება და დაბალ ძაბვაზე ითიშება', () => {
    const feed = (voltage: number) => project([nano('A1', 0), part('supply', 'BT1', { '+': ['j16'], '-': ['c19'] }, { voltage })]);
    const s = start(feed(9)); run(s, 0.05); expect(V(s, 'A1', '5V')).toBeCloseTo(5, 1); expect(s.board('A1')!.on).toBe(true);
    expect(-s.readings.get('BT1')!.i['+']).toBeGreaterThan(0.015);
    const low = start(feed(3)); run(low, 0.05); expect(low.board('A1')!.on).toBe(false);
    const none = start(project([nano('A1', 0)])); run(none, 0.05); expect(V(none, 'A1', '5V')).toBeLessThan(0.1); expect(none.board('A1')!.on).toBe(false);
  });
  it('გადატვირთვის ფეხი პროგრამას აჩერებს და თავიდან იწყებს', () => {
    const parts = (c: number) => [nano(), part('switch', 'SW1', { 1: ['e10'], 2: ['f10'] }, {}, c)], w = [wire('d10', 'c18'), wire('g10', 'c19')];
    const s = start(project(parts(0), w)); run(s, 0.3); expect(V(s, 'A1', 'D13')).toBeGreaterThan(4);
    s.update(project(parts(1), w)); run(s, 0.05); expect(V(s, 'A1', 'D13')).toBeLessThan(3); expect(s.readings.get('A1')!.v.RST2).toBeLessThan(0.1);
    s.update(project(parts(0), w)); run(s, 0.05); expect(V(s, 'A1', 'D13')).toBeGreaterThan(4);
    s.reset('A1'); run(s, 0.9); expect(V(s, 'A1', 'D13')).toBeGreaterThan(4); run(s, 0.2); expect(V(s, 'A1', 'D13')).toBeLessThan(1);
  });
  it('მოკლე ჩართვა და მაღალი ძაბვა დაფას აფუჭებს, ჩვეულებრივი წრედი კი არა', () => {
    const short = start(project([nano()], [wire('i30', 'c19')])); run(short, 0.8); expect(short.failures.map((f) => f.label)).toContain('ფეხის დენი'); expect(short.stuck).toBe(false);
    const high = start(project([nano('A1', 0), part('supply', 'BT1', { '+': ['i19'], '-': ['c19'] }, { voltage: 9 })])); run(high, 0.5); expect(high.isBroken('A1')).toBe(true);
    const back = start(project([nano('A1', 0), part('supply', 'BT1', { '-': ['i19'], '+': ['c19'] }, { voltage: 5 })])); run(back, 0.5); expect(back.isBroken('A1')).toBe(true);
    const usb = start(project([nano()], [wire('i19', 'c19')])); run(usb, 0.5); expect(usb.isBroken('A1')).toBe(false); expect(-usb.readings.get('A1')!.i['5V']).toBeLessThan(0.51);
  });
  it('ორი Nano ერთ წრედში მუშაობს და ერთმანეთის ფეხს კითხულობს', () => {
    const two = project([nano('A1', undefined, 16), nano('A2', undefined, 1)], [wire('i15', 'c20'), wire('b19', 'b4')], { size: 'half' }), s = start(two, { A1: hex });
    run(s, 0.3); expect(V(s, 'A2', 'D13')).toBeGreaterThan(4); expect(V(s, 'A1', 'D4')).toBeLessThan(0.3); run(s, 1); expect(V(s, 'A2', 'D13')).toBeLessThan(0.5); expect(V(s, 'A1', 'D4')).toBeGreaterThan(4);
  });
  it('ომმეტრი USB-ს გარეშე ზომავს და წრედი დაფის კონტაქტების წინაღობითაც მუშაობს', () => {
    const m = { kind: 'meter' as const, uuid: 'm', mode: 'R' as const, red: 'i17', black: 'c19' }; expect(measureResistance(project([nano()]), m)).toBeLessThan(1);
    const s = start(project([nano()], [], { conditions: { temp: 40, spread: true, seed: 3, contact: 0.05, drain: 0 } })); run(s, 0.3); expect(V(s, 'A1', '5V')).toBeCloseTo(5, 1); expect(V(s, 'A1', 'D13')).toBeGreaterThan(4);
  });
  it('დაფის კვების სქემა ngspice-ს ემთხვევა', async () => {
    const ng = new Ngspice(); await ng.start();
    for (const p of [project([nano(), part('resistor', 'R1', { 1: ['j19'], 2: ['j12'] }, { resistance: 47 })], [wire('i12', 'c19')]), project([nano('A1', 0), part('supply', 'BT1', { '+': ['j16'], '-': ['c19'] }, { voltage: 9 }), part('resistor', 'R1', { 1: ['i29'], 2: ['j12'] }, { resistance: 100 })], [wire('i12', 'c19')])]) {
      const { els, con } = build(p), c = new Circuit(); c.setElements(els); expect(c.operatingPoint()).toBe(true);
      const text = toSpice(els, ['.op']); ng.setNetList(text); const r = await ng.runSim(), ids = new Map<string, string>(JSON.parse(text.split('\n').at(-1)!.slice(2)));
      for (const pin of ['5V', '3V3', 'RST', 'AREF']) { const node = con.netOfPin('A1', pin), v = (r.data.find((d) => d.name.toLowerCase() === `v(${ids.get(node)})`)!.values as number[])[0]; expect(v, pin).toBeGreaterThan(3); expect(Math.abs(c.voltage(node) / v - 1), pin).toBeLessThan(0.01); }
    }
  });
  it('სქემის შემოწმება რეზისტორის გარეშე ჩართულ შუქდიოდს პოულობს, USB კი წყაროდ ითვლება', () => {
    // D2 ფეხი სქემაზე (−6, −5) წერტილშია, GND კი (−1, 8)-ში
    const at = (x: number, y: number, rot = 0) => ({ x, y, rot }), sheet = (resistor: boolean): Project => ({ ...project([]), source: 'schematic', parts: [{ ...nano(), board: {}, sch: at(0, 0) }, { ...part('led', 'D1', {}), sch: at(-13, -2) }, ...(resistor ? [{ ...part('resistor', 'R1', {}), sch: at(-9, -5, 90) }] : [])], schematic: { labels: [], grounds: [{ uuid: 'g1', x: -13, y: 0 }, { uuid: 'g2', x: -1, y: 8 }], wires: [...(resistor ? [{ uuid: 'w1', from: [-6, -5], to: [-7, -5] }, { uuid: 'w2', from: [-11, -5], to: [-13, -5] }] : [{ uuid: 'w1', from: [-6, -5], to: [-13, -5] }]), { uuid: 'w3', from: [-13, -5], to: [-13, -4] }] as { uuid: string; from: [number, number]; to: [number, number] }[] } });
    expect(inspect(sheet(true))).toEqual([]); expect(inspect(sheet(false)).map((f) => f.level)).toEqual(['bad']); expect(inspect(sheet(false))[0].text).toContain('რეზისტორ');
    const kicad = toKicad(sheet(true), 'nano')['nano.kicad_sch']; expect(kicad).toContain('Module:Arduino_Nano'); expect(kicad.match(/\(number "30"/g)).toHaveLength(1); expect(kicad).not.toMatch(/NaN|undefined/);
  });
  it('პლატის ქვეშ სხვა კომპონენტი და სადენი ვერ ჯდება, გვერდით კი თავისუფალია', () => {
    const p = project([nano('A1', undefined, 8)]), used = occupied(p); for (const h of ['e8', 'f15', 'g22', 'e23', 'd7', 'h23']) expect(used.get(h), h).toBe('A1'); for (const h of ['c8', 'i8', 'd6', 'h24', 'e24', 'a15']) expect(used.has(h), h).toBe(false);
    expect(fits(p, defOf('resistor'), { 1: ['e10'], 2: ['e14'] })).toBe(false); expect(misfit(p, defOf('nano'), nano('A2', undefined, 16).board)!.text).toContain('A1'); expect(fits({ ...p, size: 'full' }, defOf('nano'), nano('A2', undefined, 25).board)).toBe(true);
  });
  it('ფეხები მწარმოებლის ნუმერაციით არის და ყველას თავისი ადგილი აქვს', () => {
    const d = defOf('nano'); expect(d.pins.map((q) => q.number)).toEqual(nanoPins.map((_, i) => `${i + 1}`)); expect(new Set(d.pins.map((q) => `${q.x},${q.y}`)).size).toBe(30); expect(nanoIO).toHaveLength(20);
    expect(nanoIO.filter((q) => roleOf[q].some(([t]) => t === 'PWM'))).toEqual(['D3', 'D5', 'D6', 'D9', 'D10', 'D11']); expect([nanoPins[3], nanoPins[15], nanoPins[26], nanoPins[29]]).toEqual(['GND', 'D13', '5V', 'VIN']);
  });
});

describe('სერიალური კავშირი და სწრაფი სიგნალები', () => {
  it('კომპიუტერს ტექსტს უგზავნის და პასუხს კითხულობს, ქართულის ჩათვლით', () => {
    const p = project([nano()]), s = start(p, firmware('echo')); run(s, 0.3); expect(heard(s, 'A1')).toBe('გამარჯობა\r\n');
    s.send('A1', new TextEncoder().encode('ტესტი 1\n')); run(s, 0.3); expect(heard(s, 'A1')).toBe('გამარჯობა\r\n> ტესტი 1\r\n');
    // USB კაბელის გარეშე კომპიუტერი ვერაფერს იღებს
    const off = project([nano('A1', 0), part('supply', 'BT1', { '+': ['j16'], '-': ['c19'] }, { voltage: 9 })]), t = start(off, firmware('echo')); run(t, 0.3); expect(t.board('A1')!.on).toBe(true); expect(heard(t, 'A1')).toBe('');
  });
  it('გაგზავნისას მიღებული ბაიტი არ იკარგება', () => {
    const s = start(project([nano()]), firmware('command')); run(s, 0.05); for (let i = 0; i < 300; i++) { s.send('A1', [50, 51, 52, 10]); run(s, 0.004); } run(s, 0.03); expect(heard(s, 'A1').trim().split('\r\n').at(-2)).toBe('1200 300');
  });
  it('TX ფეხზე ნამდვილი ბიტები ჩანს: ოსცილოსკოპის ჩანაწერიდან იგივე ასოები იკითხება', () => {
    const scope = { kind: 'scope' as const, uuid: 's', view: 'yt' as const, span: 1, channels: [{ id: 'c1', source: 'V' as const, red: 'c16', black: 'c19' }] }, s = start(project([nano()], [], { instruments: [scope] }), firmware('echo')); run(s, 0.1);
    const { t, y } = s.trace, v = y.get('c1')!, at = (x: number) => { let k = t.findIndex((q) => q > x); if (k < 0) k = t.length - 1; return v[k - 1] > 2.5; }, bit = 1 / 9615.4, out: number[] = []; let x = t.find((_, i) => i > 0 && v[i] < 1 && v[i - 1] > 4 && t[i] > 1e-3)!;
    for (let k = 0; k < 29; k++) { let b = 0; for (let i = 0; i < 8; i++) if (at(x + (i + 1.5) * bit)) b |= 1 << i; expect(at(x + 9.5 * bit), `ბაიტი ${k}, ${x}`).toBe(true); out.push(b); const from = x + 9.5 * bit; x = t.find((q, i) => q > from && v[i] < 1)!; if (x === undefined) break; }
    expect(new TextDecoder().decode(Uint8Array.from(out))).toBe('გამარჯობა\r\n');
  });
  it('ორი Nano TX და RX ფეხებით ერთმანეთს რიცხვს უგზავნის', () => {
    // A1.TX → A2.RX, A2.TX → A1.RX, საერთო GND; A2-ის D7 მიწაზეა
    const two = project([nano('A1', 0, 16), nano('A2', undefined, 1)], [wire('c16', 'c2'), wire('c1', 'c17'), wire('c19', 'c4'), wire('a10', 'b4'), wire('i19', 'i4')]), s = start(two, firmware('talk')); run(s, 0.35);
    expect(heard(s, 'A2')).toBe('42\r\n'); expect(V(s, 'A1', 'D8')).toBeGreaterThan(4);
  });
  it('ჩაწერილი მნიშვნელობა შემდეგივე ბრძანებით იკითხება, გენერატორის ფრონტები კი არ იკარგება', () => {
    // D4 (d22) → D5 (d23), გენერატორი 200 Hz → D2 (d20)
    const p = project([nano(), part('generator', 'G1', { '+': ['a20'], '-': ['a19'] }, { shape: 1, frequency: 200, amplitude: 2.5, offset: 2.5, duty: 0.5 })], [wire('c22', 'c23')]), s = start(p, firmware('quick')); run(s, 1.02, 1 / 200 / 40);
    const text = heard(s, 'A1'); expect(text).toContain('bad=0'); expect(+/n=(\d+)/.exec(text)![1]).toBeGreaterThan(95); expect(+/n=(\d+)/.exec(text)![1]).toBeLessThan(105);
  });
  it('74HC595 რეგისტრი პროგრამის გაგზავნილ ბაიტს იღებს', () => {
    const d = defOf('hc595'), n = d.pins.length, pins = Object.fromEntries(d.pins.map((q, i) => [q.id, [i < n / 2 ? `e${2 + i}` : `f${2 + n - 1 - i}`]])), h = (id: string, k: number) => { const [r, c] = [pins[id][0][0], pins[id][0].slice(1)]; return `${r === 'e' ? 'abc'[k] : 'jih'[k]}${c}`; }, ids = d.pins.map((q) => q.id), by = (number: string) => ids[+number - 1];
    // 8 GND, 10 SRCLR, 11 SRCLK, 12 RCLK, 13 OE, 14 SER, 16 VCC
    const s = start(project([nano(), { ...part('hc595', 'U1', pins) }], [wire(h(by('8'), 0), 'c19'), wire(h(by('16'), 0), 'j19'), wire(h(by('10'), 0), 'i19'), wire(h(by('13'), 0), 'j17'), wire(h(by('14'), 0), 'c29'), wire(h(by('11'), 0), 'j30'), wire(h(by('12'), 0), 'c28')]), firmware('shift')); run(s, 0.1);
    const r = s.readings.get('U1')!, out = ['15', '1', '2', '3', '4', '5', '6', '7'].map((k) => +(r.v[by(k)] > 2.5)); expect(parseInt([...out].reverse().join(''), 2)).toBe(0xa5);
  });
  it('წრედთან ერთად შენახული პროგრამა სრულდება, მოძველებული კი არა', () => {
    const code = 'x', image = btoa(String.fromCharCode(...new Uint8Array(firmware('echo').buffer))), p = project([{ ...nano(), program: { lang: 'ino', code, image, of: stamp('ino', code) } }]), s = start(p); run(s, 0.2); expect(heard(s, 'A1')).toContain('გამარჯობა');
    s.update({ ...p, parts: [{ ...p.parts[0], program: { ...p.parts[0].program!, code: 'y' } }] }); run(s, 1.2); expect(V(s, 'A1', 'D13')).toBeLessThan(0.1); expect(s.board('A1')!.total).toBe(29);
  });
});

describe('სიმულაცია ცალკე ნაკადში', () => {
  it('ნაკადი გვერდს სრულ ჩანაწერს ნაწილ-ნაწილ აძლევს და ყველაფერი გადაგზავნადია', async () => {
    const scope = { kind: 'scope' as const, uuid: 's', view: 'yt' as const, span: 1, channels: [{ id: 'c1', source: 'V' as const, red: 'i30', black: 'c19' }] }, p = project([nano()], [], { instruments: [scope] }), e = new Engine(); e.take({ k: 'start', project: p });
    const t: number[] = [], v: number[] = []; let last: Frame | undefined, fresh = 0;
    for (let k = 0; k < 6; k++) { await new Promise((r) => setTimeout(r, 90)); const f = structuredClone(e.take({ k: 'tick', speed: 1, focus: 'A1' })!); last = f; if (!f.report) continue; const { strip } = f.report; if (strip.fresh) { fresh++; t.length = v.length = 0; } t.push(...strip.t); v.push(...strip.y[0][1]); }
    expect(fresh).toBe(1); expect(t.length).toBeGreaterThan(200); for (let i = 1; i < t.length; i++) expect(t[i]).toBeGreaterThan(t[i - 1]); expect(v).toHaveLength(t.length); expect(Math.max(...v)).toBeGreaterThan(4.5);
    expect(last!.lamps[0][1][1]).toBeCloseTo(1, 1); expect(last!.report!.volts.size).toBeGreaterThan(20);
    e.take({ k: 'reset', uuid: 'A1' }); e.take({ k: 'project', project: { ...p, parts: [nano('A1', 0)] } }); await new Promise((r) => setTimeout(r, 90)); expect(e.take({ k: 'tick', speed: 1 })!.lamps[0][1][1]).toBeLessThan(0.2);
  });
});
