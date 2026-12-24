import type { Part, Project, Reading } from '../model/types';
import type { Connections } from '../model/board';
import { defOf } from '../model/library';
import { Circuit } from './circuit';
import { build, readMeter, readPart } from './build';

export interface Failure { uuid: string; ref: string; label: string; value: number; max: number; unit: string; fix: string }
export interface Warning extends Failure { }
export interface Trace { t: number[]; y: number[] }

/** წამში ამდენ სიმულაციურ ნაბიჯს ვაკეთებთ ნებისმიერ სიჩქარეზე. */
const STEPS_PER_SECOND = 1000;
const TRACE = 2000;

/** გაშვებული წრედი: დრო, მართვა, გაზომვა და დაზიანება. */
export class Simulation {
  readonly circuit = new Circuit();
  readonly failures: Failure[] = [];
  readonly trace: Trace = { t: [], y: [] };
  warnings: Warning[] = [];
  readings = new Map<string, Reading>();
  tripped = false;
  stuck = false;
  private con!: Connections;
  private broken = new Set<string>();
  private stress = new Map<string, number>();
  private over = 0;
  private debt = 0;

  constructor(private project: Project) { this.rebuild(); }

  /** მართვის ელემენტის, პარამეტრის ან ხელსაწყოს შეცვლა გაშვებულ წრედში. */
  update(project: Project) {
    const m = project.meter, old = this.project.meter;
    if (m?.mode !== old?.mode || m?.red !== old?.red || m?.black !== old?.black) { this.trace.t.length = 0; this.trace.y.length = 0; }
    this.project = project; this.rebuild();
  }
  private rebuild() {
    const { els, con } = build(this.project, { broken: this.broken, tripped: this.tripped, meter: this.project.meter?.mode === 'R' ? undefined : this.project.meter });
    this.con = con; this.circuit.setElements(els);
  }
  isBroken(uuid: string) { return this.broken.has(uuid); }
  meter(): number | undefined { return this.project.meter && readMeter(this.circuit, this.con, this.project.meter); }
  holeVoltage(hole: string): number { const n = this.con.netOfHole(hole); return this.circuit.voltage(n === 'GND' ? '0' : n); }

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
      if (part.def === 'supply') { changed = this.protect(part, r, h) || changed; continue; }
      if (!broken) changed = this.wear(part, r, h) || changed;
    }
    const y = this.meter();
    if (y !== undefined) {
      this.trace.t.push(this.circuit.time); this.trace.y.push(y);
      if (this.trace.t.length > TRACE * 1.5) { this.trace.t.splice(0, TRACE / 2); this.trace.y.splice(0, TRACE / 2); }
    }
    if (changed) this.rebuild();
  }
  private protect(part: Part, r: Reading, h: number): boolean {
    if (this.tripped) return false;
    this.over = Math.abs(r.i['+']) > part.params.iMax ? this.over + h : 0;
    if (this.over < Math.min(0.02, 20 * h)) return false;
    this.tripped = true;
    return true;
  }
  /** გამარტივებული თბური მოდელი: გადატვირთვა გროვდება, გაციება კი მას ანელებს. */
  private wear(part: Part, r: Reading, h: number): boolean {
    let failed = false;
    defOf(part.def).limits.forEach((l, n) => {
      const value = l.value(r, part.params), max = l.max(part.params), k = value / max, key = `${part.uuid}:${n}`;
      const info = { uuid: part.uuid, ref: part.ref, label: l.label, value, max, unit: l.unit, fix: l.fix };
      if (k > 1.02) this.warnings.push(info);
      const s = (this.stress.get(key) ?? 0) + ((h / l.tau) * ((k / l.breakAt) ** 2 - (this.stress.get(key) ?? 0)));
      this.stress.set(key, s);
      if (s > 0.99 && k > l.breakAt * 0.9 && !failed) { failed = true; this.broken.add(part.uuid); this.failures.push(info); }
    });
    return failed;
  }
}

/** წინაღობა ორ ხვრელს შორის გამორთულ წრედში; undefined ნიშნავს გაწყვეტილს. */
export function measureResistance(p: Project): number | undefined {
  const m = p.meter;
  if (!m?.red || !m.black) return undefined;
  const { els, con } = build(p, { meter: m, withoutSupply: true });
  if (con.netOfHole(m.red) === con.netOfHole(m.black)) return 0;
  const c = new Circuit(); c.setElements(els);
  if (!c.operatingPoint()) return undefined;
  const a = els.find((e) => e.key === 'meter')!, i = -c.current('meter')[0], u = c.voltage(a.node.a) - c.voltage(a.node.b);
  const r = u / i;
  return i > 0 && r < 4e7 ? r : undefined;
}
