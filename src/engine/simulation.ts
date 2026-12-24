import type { Instrument, Meter, Part, Project, Reading } from '../model/types';
import type { Connections } from '../model/board';
import { defOf } from '../model/library';
import { build, nodeName, readMeter, readPart, readVoltage } from './build';
import { Circuit } from './circuit';

export interface Failure { uuid: string; ref: string; label: string; value: number; max: number; unit: string; fix: string }
/** ოსცილოსკოპის ჩანაწერი: საერთო დრო და ყოველი არხის მნიშვნელობები. */
export interface Trace { t: number[]; y: Map<string, number[]> }

/** წამში ამდენ სიმულაციურ ნაბიჯს ვაკეთებთ ნებისმიერ სიჩქარეზე. */
const STEPS_PER_SECOND = 1000;
/** ოსცილოსკოპის მეხსიერება: 10 წამი რეალურ დროში. */
const MEMORY = 10000;

/** გაშვებული წრედი: დრო, მართვა, გაზომვა და დაზიანება. */
export class Simulation {
  readonly circuit = new Circuit();
  readonly failures: Failure[] = [];
  trace: Trace = { t: [], y: new Map() };
  warnings: Failure[] = [];
  readings = new Map<string, Reading>();
  /** კვების ბლოკი დენის შეზღუდვის რეჟიმშია. */
  limiting = false;
  stuck = false;
  private con!: Connections;
  private broken = new Set<string>();
  private stress = new Map<string, number>();
  private debt = 0;

  constructor(private project: Project) { this.rebuild(); this.watch(); }

  /** მართვის ელემენტის, პარამეტრის ან ხელსაწყოს შეცვლა გაშვებულ წრედში. */
  update(project: Project) {
    const channels = (p: Project) => JSON.stringify(p.instruments.flatMap((q) => (q.kind === 'scope' ? q.channels : [])));
    const changed = channels(project) !== channels(this.project);
    this.project = project; this.rebuild();
    if (changed) this.watch();
  }
  private watch() { this.trace = { t: [], y: new Map(this.channels().map((c) => [c.id, []])) }; }
  private channels() { return this.project.instruments.flatMap((q) => (q.kind === 'scope' ? q.channels : [])); }
  private rebuild() {
    // ომმეტრი მხოლოდ გამორთულ წრედში მუშაობს
    const instruments = this.project.instruments.filter((q) => q.kind !== 'meter' || q.mode !== 'R');
    const { els, con } = build(this.project, { broken: this.broken, instruments });
    this.con = con; this.circuit.setElements(els);
  }
  isBroken(uuid: string) { return this.broken.has(uuid); }
  meters(): Map<string, number | undefined> { return new Map(this.project.instruments.filter((q): q is Meter => q.kind === 'meter').map((m) => [m.uuid, readMeter(this.circuit, this.con, m)])); }
  holeVoltage(hole: string): number { return this.circuit.voltage(nodeName(this.con.netOfHole(hole))); }

  /** real: გასული რეალური წამები, speed: დროის მასშტაბი. */
  advance(real: number, speed: number) {
    const h = speed / STEPS_PER_SECOND;
    this.debt = Math.min(this.debt + real * STEPS_PER_SECOND, 60);
    for (; this.debt >= 1 && !this.stuck; this.debt--) this.tick(h);
  }

  tick(h: number) {
    if (!this.circuit.step(h)) { this.stuck = true; return; }
    let changed = false;
    this.warnings = [];
    for (const part of this.project.parts) {
      const broken = this.broken.has(part.uuid), r = readPart(this.circuit, this.con, part, broken);
      this.readings.set(part.uuid, r);
      if (part.def === 'supply') this.limiting = -r.i['+'] > part.params.current * 0.99;
      else if (!broken) changed = this.wear(part, r, h) || changed;
    }
    this.record();
    if (changed) this.rebuild();
  }
  private record() {
    const list = this.channels();
    if (!list.length) return;
    const { t, y } = this.trace;
    t.push(this.circuit.time);
    for (const c of list) {
      const part = c.source === 'A' ? this.project.parts.find((q) => q.uuid === c.part) : undefined;
      const value = c.source === 'V' ? readVoltage(this.circuit, this.con, c.red, c.black) : part && this.readings.get(part.uuid)?.i[clampPin(part)];
      y.get(c.id)?.push(value ?? NaN);
    }
    if (t.length > MEMORY * 1.2) { t.splice(0, t.length - MEMORY); for (const a of y.values()) a.splice(0, a.length - MEMORY); }
  }
  /** გამარტივებული თბური მოდელი: გადატვირთვა გროვდება, გაციება კი მას ანელებს. */
  private wear(part: Part, r: Reading, h: number): boolean {
    let failed = false;
    defOf(part.def).limits.forEach((l, n) => {
      const value = l.value(r, part.params), max = l.max(part.params), k = value / max, key = `${part.uuid}:${n}`;
      const info = { uuid: part.uuid, ref: part.ref, label: l.label, value, max, unit: l.unit, fix: l.fix };
      if (k > 1.02) this.warnings.push(info);
      const old = this.stress.get(key) ?? 0, s = old + (h / l.tau) * ((k / l.breakAt) ** 2 - old);
      this.stress.set(key, s);
      if (s > 0.99 && k > l.breakAt * 0.9 && !failed) { failed = true; this.broken.add(part.uuid); this.failures.push(info); }
    });
    return failed;
  }
}

/** კონტაქტი, რომელზეც დენის მომჭერი ედება: ტრანზისტორზე კოლექტორი, სხვაგან პირველი ფეხი. */
export function clampPin(part: Part): string {
  const pins = defOf(part.def).pins.map((q) => q.id);
  return pins.find((q) => q === 'C' || q === 'D') ?? pins[0];
}

/** წინაღობა ორ ხვრელს შორის გამორთულ წრედში; undefined ნიშნავს გაწყვეტილს. */
export function measureResistance(p: Project, m: Meter): number | undefined {
  if (!m.red || !m.black) return undefined;
  const only: Instrument[] = [{ ...m, mode: 'R' }];
  const { els, con } = build(p, { instruments: only, withoutSupply: true });
  if (con.netOfHole(m.red) === con.netOfHole(m.black)) return 0;
  const c = new Circuit(); c.setElements(els);
  if (!c.operatingPoint()) return undefined;
  const a = els.find((e) => e.key === m.uuid)!, i = -c.current(m.uuid)[0], u = c.voltage(a.node.a) - c.voltage(a.node.b);
  const r = u / i;
  return i > 0 && r < 4e7 ? r : undefined;
}

/** მუდმივი რეჟიმი ერთი გამოძახებით: ცნობარის გრაფიკებისთვის. */
export function solveDC(p: Project) {
  const { els, con } = build(p, { instruments: p.instruments.filter((q) => q.kind !== 'meter' || q.mode !== 'R') });
  const c = new Circuit(); c.setElements(els); c.operatingPoint();
  return { part: (ref: string) => readPart(c, con, p.parts.find((q) => q.ref === ref)!), voltage: (red: string, black: string) => readVoltage(c, con, red, black)! };
}
