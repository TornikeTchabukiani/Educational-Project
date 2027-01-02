import { shine } from '../model/segments';
import type { Project, Reading } from '../model/types';
import { Simulation, type Detail, type Failure } from './simulation';

/** გვერდი სიმულაციას ამ ბრძანებებს უგზავნის. */
export type Order =
  | { k: 'start'; project: Project; rom?: ReadonlyMap<string, Uint8Array> }
  | { k: 'project'; project: Project }
  | { k: 'tick'; speed: number; focus?: string }
  | { k: 'reset'; uuid: string }
  | { k: 'send'; uuid: string; bytes: Uint8Array };

/** ოსცილოსკოპის ჩანაწერის ახალი ნაწილი; fresh ნიშნავს, რომ ჩანაწერი თავიდან დაიწყო. */
export interface Strip { fresh: boolean; t: Float64Array; y: [id: string, values: Float64Array][] }
/** რიცხვები, რომლებსაც ინტერფეისი წამში რამდენჯერმე კითხულობს. */
export interface Report {
  time: number; readings: Map<string, Reading>; meters: Map<string, number | undefined>; failures: Failure[]; warnings: Failure[]; limiting: Set<string>; stuck: boolean; detail?: Detail; pace: number;
  /** ელემენტების დარჩენილი მუხტი, %. */
  charge: Map<string, number>;
  /** ოთხციფრიანი ინდიკატორის სეგმენტების სიკაშკაშე, 0-დან 1-მდე. */
  faces: Map<string, number[]>;
  /** წრედის ყოველი კვანძის ძაბვა. */
  volts: Map<string, number>; strip: Strip;
  /** მიკროკონტროლერის დაფებიდან სერიალური კავშირით ახლახან მოსული ბაიტები და ხაზების დასრულების დრო. */
  serial: [uuid: string, bytes: Uint8Array, ends: Float64Array][];
  /** დაფები, რომელთა EEPROM მეხსიერება წინა ანგარიშის შემდეგ შეიცვალა. */
  rom: [uuid: string, bytes: Uint8Array][];
}
/** ერთი კადრი 3D სცენისთვის. */
export interface Frame {
  burnt: string[]; glow: [uuid: string, x: number][]; faces: [uuid: string, x: number[]][]; /** OLED ეკრანის გამოსახულება (128 × 64 ბიტი) და სიკაშკაშე. */ screens: [uuid: string, bits: Uint8Array, glare: number][]; relays: [uuid: string, on: number][];
  /** მიკროკონტროლერის დაფის შუქდიოდები: L, PWR, RX, TX. */
  lamps: [uuid: string, x: number[]][];
  /** დინამიკების დენი წინა კადრის შემდეგ; მხოლოდ რეალურ დროში. */
  hum: [uuid: string, i: Float32Array][];
  report?: Report;
}
/** თვალის ინერცია, წამებში. */
const SEE = 0.05;
/** ანგარიშებს შორის უმცირესი დრო, ms. */
const PAUSE = 80;

/** სიმულაცია ინტერფეისის გარეშე: ცალკე ნაკადში ან, თუ ბრაუზერი ნაკადს ვერ ქმნის, თავად გვერდზე მუშაობს. */
export class Engine {
  private sim?: Simulation; private project!: Project; private last = 0; private shown = 0; private sent = -1; private trace?: object;
  constructor(private budget?: number) {}

  take(o: Order): Frame | undefined {
    if (o.k === 'start') { this.project = o.project; this.sim = new Simulation(o.project, o.rom); this.eyes.clear(); this.seen = 0; if (this.budget && this.sim.budget !== Infinity) this.sim.budget = this.budget; this.last = performance.now(); return undefined; }
    if (!this.sim) return undefined;
    if (o.k === 'project') { this.project = o.project; this.sim.update(o.project); return undefined; }
    if (o.k === 'send') { this.sim.send(o.uuid, o.bytes); return undefined; }
    if (o.k === 'reset') { this.sim.reset(o.uuid); return undefined; }
    const now = performance.now(); this.sim.focus = o.focus; this.sim.advance(Math.min(0.1, (now - this.last) / 1000), o.speed); this.last = now;
    const f = this.frame(this.sim, now); if (o.speed !== 1) f.hum = []; return f;
  }

  private frame(s: Simulation, now: number): Frame {
    const see = 1 - Math.exp(-Math.max(0, s.circuit.time - this.seen) / SEE); this.seen = s.circuit.time;
    const f: Frame = { burnt: [], glow: [], faces: [], screens: [], relays: [], lamps: [], hum: [] };
    for (const p of this.project.parts) {
      if (p.def === 'speaker') { const x = s.hear(p.uuid); if (x) f.hum.push([p.uuid, x]); }
      if (s.isBroken(p.uuid)) { f.burnt.push(p.uuid); if (p.def === 'nano') f.lamps.push([p.uuid, [0, 0, 0, 0]]); }
      // თვალი სიკაშკაშეს არაწრფივად აღიქვამს, ამიტომ ფესვი
      else if (p.def === 'lamp') { const T = s.brightness(p.uuid); if (T !== undefined) f.glow.push([p.uuid, T < 900 ? 0 : Math.min(1.35, (T / 2400) ** 7)]); }
      else if (p.def === 'led') { const i = s.brightness(p.uuid); if (i !== undefined) f.glow.push([p.uuid, shine(i, p.params.iMax)]); }
      else if (p.def === 'sevenseg') { const l = s.segments(p.uuid); if (l) f.faces.push([p.uuid, l.map((i) => shine(i, p.params.iMax))]); }
      // ციფრების გადართვას თვალი კადრზე ოდნავ დიდხანს აერთიანებს; სეგმენტი 3 mA-ზე უკვე კაშკაშაა
      else if (p.def === 'digit4') { const l = s.segments(p.uuid); if (l) { const e = this.eyes.get(p.uuid) ?? l; l.forEach((i, k) => { e[k] += (i - e[k]) * see; }); this.eyes.set(p.uuid, e); f.faces.push([p.uuid, e.map((i) => shine(i, 1.5e-3))]); } }
      else if (p.def === 'pump') { const x = s.spin(p.uuid); if (x !== undefined) f.glow.push([p.uuid, x]); }
      else if (p.def === 'servo') f.glow.push([p.uuid, (s.servo(p.uuid)?.angle ?? 90) / 180]);
      else if (p.def === 'sonar') { const e = s.echo(p.uuid); f.glow.push([p.uuid, e && e.ago < 0.35 ? 1 : 0]); }
      else if (p.def === 'oled') { const c = s.screen(p.uuid); if (c && (c.version !== this.drawn.get(p.uuid) || now - this.shown > PAUSE)) { this.drawn.set(p.uuid, c.version); f.screens.push([p.uuid, c.picture(), c.glare]); } }
      else if (p.def === 'relay') f.relays.push([p.uuid, s.relay(p.uuid)]);
      else if (p.def === 'nano') { const l = s.lamps(p.uuid); if (l) f.lamps.push([p.uuid, l]); }
    }
    if (now - this.shown > PAUSE) { this.shown = now; f.report = this.report(s); }
    return f;
  }
  private report(s: Simulation): Report {
    return {
      faces: new Map([...this.eyes].map(([q, e]) => [q, e.map((i) => shine(i, 1.5e-3))])), time: s.circuit.time, readings: s.readings, meters: s.meters(), failures: s.failures, warnings: s.warnings, limiting: s.limiting, stuck: s.stuck, detail: s.detail, pace: s.pace, volts: s.volts(), strip: this.strip(s), serial: this.serial(s), rom: this.rom(s),
      charge: new Map(this.project.parts.flatMap((p) => { const v = s.left(p.uuid); return v === undefined ? [] : [[p.uuid, v] as const]; })),
    };
  }
  private drawn = new Map<string, number>(); private eyes = new Map<string, number[]>(); private seen = 0;
  private kept = new Map<string, number>();
  private rom(s: Simulation): Report['rom'] { return this.project.parts.flatMap((p): Report['rom'] => { const b = s.board(p.uuid); if (!b || b.romAt === (this.kept.get(p.uuid) ?? 0)) return []; this.kept.set(p.uuid, b.romAt); return [[p.uuid, b.rom.slice()]]; }); }
  private told = new Map<string, number>();
  private serial(s: Simulation): Report['serial'] {
    return this.project.parts.flatMap((p): Report['serial'] => { const b = s.board(p.uuid); if (!b) return []; const n = b.total - (this.told.get(p.uuid) ?? 0); this.told.set(p.uuid, b.total); if (!n) return []; const bytes = Uint8Array.from(b.sent.slice(-Math.min(n, b.sent.length))), lines = bytes.reduce((s, x) => s + +(x === 10), 0); return [[p.uuid, bytes, Float64Array.from(lines ? b.ends.slice(-lines) : [])]]; });
  }
  /** ჩანაწერიდან მხოლოდ ახალი წერტილები გადადის: მთელი ჩანაწერის გადაცემა ყოველ ჯერზე ძვირია. */
  private strip(s: Simulation): Strip {
    const { t, y } = s.trace, fresh = this.trace !== s.trace; this.trace = s.trace; if (fresh) this.sent = -1;
    let from = t.length; while (from > 0 && t[from - 1] > this.sent) from--;
    if (t.length) this.sent = t[t.length - 1];
    return { fresh, t: Float64Array.from(t.slice(from)), y: [...y].map(([id, v]) => [id, Float64Array.from(v.slice(from))]) };
  }
}
