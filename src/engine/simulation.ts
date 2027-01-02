import { Ear } from './ear';
import { Echo } from './echo';
import { Steer } from './servo';
import { Bus, Slave } from './i2c';
import { Ssd1306 } from './oled';
import { digitCurrents, DIGITS, SEGMENTS, segmentCurrents } from '../model/segments';
import type { Channel, Instrument, Meter, Part, Project, Reading } from '../model/types';
import type { Connections } from '../model/connect';
import { defOf, FAR, ledColors } from '../model/library';
import { nanoAt, nanoIO } from '../model/mcu';
import { fresh } from '../code/program';
import { build, nodeName, planOf, readMeter, readPart, readPlan, readVoltage, type Plan } from './build';
import { ideal, thermal } from '../model/real';
import { Circuit, type Placed } from './circuit';
import { idle, Nano, readImage } from './mcu';

export interface Failure { uuid: string; ref: string; label: string; value: number; max: number; unit: string; fix: string }
/** ოსცილოსკოპის ჩანაწერი: საერთო დრო და ყოველი არხის მნიშვნელობები. */
export interface Trace { t: number[]; y: Map<string, number[]> }

/** რეალურ წამში ამდენ სიმულაციურ ნაბიჯს ვაკეთებთ; გენერატორი უფრო წვრილ ნაბიჯს ითხოვს. */
const STEPS_PER_SECOND = 1000;
/** ნამდვილი კონტაქტი ყოველ დაჭერაზე სხვადასხვანაირად ვიბრირებს, ზოგჯერ კი საერთოდ არა. */
const TIMES = [6, 2, 4, 0, 2, 0, 0];
/** ვიბრაციის მომენტები: ლუწი რაოდენობა, ამიტომ კონტაქტი ბოლოს იმ მდგომარეობაში რჩება, რომელშიც მოსწავლემ დატოვა. */
export const flips = (bounce: number, seed: number) => [0.12, 0.24, 0.4, 0.55, 0.75, 1].slice(0, TIMES[(seed - 1) % TIMES.length]).map((x, i) => bounce * Math.min(1, x + 0.06 * Math.sin(seed * 7.3 + i * 2.1) * (i < 5 ? 1 : 0)));
/** ცვლადი ძაბვის ერთ პერიოდზე ნაბიჯების უმცირესი რაოდენობა. */
const PER_PERIOD = 40;
/** ოსცილოსკოპის მეხსიერება წერტილებში. */
export const MEMORY = 30000;
/** ხელსაწყოს ჩვენება რეალურ დროში ამდენ წამში ერთხელ ახლდება. */
const REFRESH = 0.1;
/** ერთ კადრზე გამოთვლას ამაზე მეტი დრო არ მიაქვს (ms); თუ არ ეყო, სიმულაცია უფრო ნელა მიდის. ტესტში დროის ზღვარი არ მოქმედებს: შედეგი კომპიუტერის სისწრაფეზე არ უნდა იყოს დამოკიდებული. */
const BUDGET = import.meta.env.MODE === 'test' ? Infinity : 12;
/** რამდენიმე მიკროკონტროლერი ერთმანეთს ამ ბიჯით ელოდება, რომ ერთის გაგზავნილი სიგნალი მეორემ დროულად წაიკითხოს, s. */
const TURN = 2e-5;
/** ამდენ ხანში ერთხელ ხედავს პროგრამა სხვა მიკროსქემის ან გენერატორის სიგნალს, s. */
const NOTICE = 1e-4;
/** რელეს ჩართვის და გამორთვის დენი ნომინალურის ნაწილად და გადართვის დრო. */
const PULL = 0.75, DROP = 0.1, TRAVEL = 5e-3;

class Mean {
  private s = 0; private q = 0; private n = 0;
  /** w: რამდენ ხანს გაგრძელდა ეს მნიშვნელობა. თანაბარი ნაბიჯებისას ყველა ერთნაირია. */
  add(x: number, w = 1) { this.s += x * w; this.q += x * x * w; this.n += w; }
  get count() { return this.n; }
  get mean() { return this.n ? this.s / this.n : 0; }
  get square() { return this.n ? this.q / this.n : 0; }
  /** ცვლადი ნაწილის მოქმედი მნიშვნელობა. */
  get ac() { return Math.sqrt(Math.max(0, this.square - this.mean ** 2)); }
}
/** მონიშნული კომპონენტის გასაშუალოებული მდგომარეობა; uac და iac მხოლოდ ორფეხიანისთვისაა. */
export interface Detail { uuid: string; reading: Reading; uac: number; iac: number }

/** ციფრული მოწყობილობა წრედში: მიკროსქემა, მისი I²C ხაზი და კვების წინაღობა. */
interface Gadget { chip: Ssd1306; slave: Slave; node: Record<string, string>; pull?: Placed & { k: 'R' }; feed?: Placed & { k: 'R' }; drawn: number; quick: boolean }
const OPEN = 1e9;
/** HC-SR04 წრედში: ECHO ფეხის ზედა და ქვედა გასაღები. */
interface Sonar { echo: Echo; node: Record<string, string>; up?: Placed & { k: 'R' }; down?: Placed & { k: 'R' }; cm: number; temp: number }
/** ECHO ფეხის გამოსავალი წინაღობა, Ω, და ბიჯი, რომლითაც დაფა სენსორს უყურებს, s. */
const DRIVE = 200, LISTEN = 2e-4;
/** გაშვებული წრედი: დრო, მართვა, გაზომვა და დაზიანება. */
export class Simulation {
  readonly circuit: Circuit;
  readonly failures: Failure[] = [];
  trace: Trace = { t: [], y: new Map() };
  warnings: Failure[] = [];
  readings = new Map<string, Reading>();
  /** კვების ბლოკები, რომლებიც დენის შეზღუდვის რეჟიმშია. */
  limiting = new Set<string>();
  /** კომპონენტი, რომლის საშუალო მნიშვნელობებიც გვაინტერესებს. */
  focus?: string;
  detail?: Detail;
  /** მიღწეული სიჩქარის წილი არჩეულთან; 1-ზე ნაკლებია, როცა კომპიუტერი ვერ ასწრებს. */
  pace = 1;
  stuck = false;
  private con!: Connections;
  private broken = new Set<string>();
  private stress = new Map<string, number>();
  private debt = 0;
  private speed = 1;
  private relays = new Map<string, number>();
  private moving = new Map<string, number>();
  private elapsed = 0;
  private sums = new Map<string, Mean>();
  private shown = new Map<string, Mean>();
  private light = new Map<string, Mean>();
  private ears = new Map<string, Ear>();
  /** დინამიკის დენი წინა კადრის შემდეგ, თანაბარი ბიჯით. */
  hear(uuid: string) { return this.ears.get(uuid)?.take(); }
  /** კონტაქტი ახლახან გადაირთო: პირველი ნაბიჯები ძალიან წვრილი უნდა იყოს. */
  private jolt = false;
  private boards = new Map<string, Nano>();
  private plans = new Map<string, Plan>();
  /** ახლანდელი ნაბიჯის სიგრძე: გასაშუალოებისას მნიშვნელობის წონაა. */
  private weight = 1;
  /** ერთ კადრზე გამოთვლის დროის ზღვარი, ms. ცალკე ნაკადში მეტია, რადგან გვერდს არ აყოვნებს. */
  budget = BUDGET;
  /** ელემენტების დარჩენილი მუხტი, %, და ის მნიშვნელობა, რომლითაც წრედი ახლა ითვლება. */
  private charge = new Map<string, number>(); private used = new Map<string, number>();

  /** rom: დაფების EEPROM მეხსიერება წინა გაშვებიდან. */
  constructor(private project: Project, private rom?: ReadonlyMap<string, Uint8Array>) { this.circuit = new Circuit(thermal((project.conditions ?? ideal).temp)); this.rebuild(); this.watch(); }

  /** მართვის ელემენტის, პარამეტრის ან ხელსაწყოს შეცვლა გაშვებულ წრედში. */
  update(project: Project) {
    const channels = (p: Project) => JSON.stringify(listen(p));
    const changed = channels(project) !== channels(this.project);
    // მუხტი თავიდან მხოლოდ მაშინ ითვლება, თუ ის თავად შეცვალეს
    for (const q of project.parts) if (this.project.parts.find((x) => x.uuid === q.uuid)?.params.soc !== q.params.soc) this.charge.delete(q.uuid);
    for (const q of project.parts) if (q.params.bounce > 0) { const was = this.project.parts.find((x) => x.uuid === q.uuid)?.control ?? 0, now = q.control ?? 0; if (was !== now) this.bounces.set(q.uuid, { to: now, at: this.circuit.time, flips: flips(q.params.bounce, ++this.presses), now }); }
    this.project = project; this.rebuild(); this.jolt = true;
    if (changed) this.watch();
  }
  private watch() { this.trace = { t: [], y: new Map(this.channels().map((c) => [c.id, []])) }; }
  private channels() { return listen(this.project); }
  private get drain() { return (this.project.conditions ?? ideal).drain; }
  /** დარჩენილი მუხტი, თუ დაცლა ითვლება. */
  left(uuid: string) { return this.drain ? this.charge.get(uuid) : undefined; }
  /** ლითონის კონტაქტი შეხებისას ვიბრირებს: დაჭერის შემდეგ მდგომარეობა რამდენჯერმე იცვლება, სანამ დამყარდება. */
  private bounces = new Map<string, { to: number; at: number; flips: number[]; now: number }>();
  private presses = 0;
  private bouncing(): boolean {
    let changed = false; const t = this.circuit.time;
    for (const [uuid, b] of this.bounces) { const n = b.flips.filter((f) => t - b.at >= f).length, now = n % 2 ? 1 - b.to : b.to; if (now !== b.now) { b.now = now; changed = true; } if (n === b.flips.length) this.bounces.delete(uuid); }
    return changed;
  }
  private rebuild() {
    // ომმეტრი მხოლოდ გამორთულ წრედში მუშაობს
    const instruments = this.project.instruments.filter((q) => q.kind !== 'meter' || q.mode !== 'R');
    const { els, con } = build(this.bounces.size ? { ...this.project, parts: this.project.parts.map((q) => { const b = this.bounces.get(q.uuid); return b ? { ...q, control: b.now } : q; }) } : this.project, { broken: this.broken, instruments, relays: this.relays, charge: this.drain ? this.charge : undefined });
    this.con = con; this.used = new Map(this.charge); this.plans.clear(); if (this.project.parts.some((q) => q.def === 'nano')) this.spare(els); this.circuit.tune(els, thermal((this.project.conditions ?? ideal).temp));
    for (const id of this.boards.keys()) if (!this.project.parts.some((q) => q.uuid === id)) this.boards.delete(id);
    for (const q of this.project.parts) if (q.def === 'nano') {
      const want = q.program ? (fresh(q.program) ? q.program.image! : '') : undefined; let b = this.boards.get(q.uuid);
      if (!b) { this.boards.set(q.uuid, (b = want === undefined ? new Nano(q.uuid, this) : new Nano(q.uuid, this, want ? readImage(want) : idle()))); this.loaded.set(q.uuid, want); const kept = this.rom?.get(q.uuid); if (kept) b.rom.set(kept); }
      b.bind(els); b.usb = q.control !== 0; b.noisy = !!this.project.conditions?.noise; if (this.loaded.get(q.uuid) !== want) { this.loaded.set(q.uuid, want); b.load(want ? readImage(want) : idle()); }
    }
    for (const id of this.gadgets.keys()) if (!this.project.parts.some((q) => q.uuid === id && q.def === 'oled')) this.gadgets.delete(id);
    for (const q of this.project.parts) if (q.def === 'oled') {
      let g = this.gadgets.get(q.uuid); if (!g) { const chip = new Ssd1306(q.params.address); this.gadgets.set(q.uuid, (g = { chip, slave: new Slave(chip), node: {}, drawn: -1, quick: false })); }
      const R = (i: number) => els.find((e) => e.key === `${q.uuid}:${i}`) as Gadget['pull']; g.feed = R(0); g.pull = R(3); if (g.pull) g.pull.r = g.slave.low ? 30 : OPEN; g.drawn = -1; for (const id of ['VCC', 'GND', 'SCL', 'SDA']) g.node[id] = nodeName(con.netOfPin(q.uuid, id));
    }
    for (const id of this.sonars.keys()) if (!this.project.parts.some((q) => q.uuid === id && q.def === 'sonar')) this.sonars.delete(id);
    for (const q of this.project.parts) if (q.def === 'sonar') {
      let g = this.sonars.get(q.uuid); if (!g) this.sonars.set(q.uuid, (g = { echo: new Echo(), node: {}, cm: 0, temp: 20 })); const R = (i: number) => els.find((e) => e.key === `${q.uuid}:${i}`) as Sonar['up'];
      g.cm = q.control ?? defOf('sonar').control!.default; if (g.cm > FAR && g.cm <= FAR + 1) g.cm = Infinity; g.temp = q.params.temp ?? 20; g.up = R(2); g.down = R(3); this.drive(g); for (const id of ['VCC', 'GND', 'TRIG']) g.node[id] = nodeName(con.netOfPin(q.uuid, id));
    }
    for (const q of this.project.parts) if (q.def === 'pump') { let m = this.motors.get(q.uuid); if (!m) this.motors.set(q.uuid, (m = { emf: 0, mean: new Mean() })); m.el = els.find((e) => e.key === `${q.uuid}:1`) as Placed & { k: 'V' } | undefined; if (m.el) m.el.v = m.emf; }
    for (const id of this.servos.keys()) if (!this.project.parts.some((q) => q.uuid === id && q.def === 'servo')) this.servos.delete(id);
    for (const q of this.project.parts) if (q.def === 'servo') { let m = this.servos.get(q.uuid); if (!m) this.servos.set(q.uuid, (m = { arm: new Steer() })); m.el = els.find((e) => e.key === `${q.uuid}:1`) as Placed & { k: 'R' } | undefined; }
    if (this.boards.size) this.wire();
    this.smooth = els.some((e) => e.k === 'C' || e.k === 'L');
  }
  /** მიუერთებელი ფეხის კვანძი და დაფა: მისი ძაბვა წრედის გარეშეც ცნობილია. */
  private free = new Map<string, [board: string, pin: string]>();
  /** Nano-ს ფეხს, რომელსაც არაფერი უერთდება, წრედში გამოთვლა არ სჭირდება: ასე ორი დაფაც რეალურ დროში მუშაობს. */
  private spare(els: Placed[]) {
    this.free.clear(); const touched = new Set((JSON.stringify(this.project.instruments).match(/"([a-j]\d+|[BF][PN]\d+)"/g) ?? []).map((h) => this.con.netOfHole(h.slice(1, -1)).replace(/~.*/, ''))), drop = new Set<string>();
    for (const q of this.project.parts) if (q.def === 'nano') nanoIO.forEach((id, k) => {
      if (id === 'D13' || (id === 'RX' && q.control !== 0)) return; const net = this.con.nets.find((n) => n.pins.some((x) => x.part === q.ref && x.pin === id)); if (!net || net.pins.length > 1 || touched.has(net.name.replace(/~.*/, ''))) return;
      for (let i = 0; i < 4; i++) drop.add(`${q.uuid}:${nanoAt.pin(k) + i}`); drop.add(`${q.uuid}^${id}`); this.free.set(nodeName(this.con.netOfPin(q.uuid, id)), [q.uuid, id]);
    });
    if (drop.size) els.splice(0, els.length, ...els.filter((e) => !drop.has(e.key)));
  }
  /** წრედის ყოველი კვანძის ძაბვა, მიუერთებელი ფეხებისაც. */
  volts() { const v = this.circuit.volts(); for (const [node, [b, pin]] of this.free) v.set(node, this.boards.get(b)?.spare(pin) ?? 0); return v; }
  private loaded = new Map<string, string | undefined>();
  private gadgets = new Map<string, Gadget>(); private motors = new Map<string, { emf: number; el?: Placed & { k: 'V' }; mean: Mean }>();
  /** ტუმბოს ბრუნვა: 1 შეესაბამება 5 V-ს. */
  spin(uuid: string) { const m = this.motors.get(uuid); if (!m?.mean.count) return undefined; const x = m.mean.mean / 5; m.mean = new Mean(); return x; }
  private servos = new Map<string, { arm: Steer; el?: Placed & { k: 'R' } }>();
  /** სერვოძრავის ღერძი: კუთხე, სიჩქარე და დენი. */
  servo(uuid: string) { return this.servos.get(uuid)?.arm; }
  private sonars = new Map<string, Sonar>();
  private drive(g: Sonar) { if (g.up) g.up.r = g.echo.out ? DRIVE : OPEN; if (g.down) g.down.r = g.echo.out ? OPEN : DRIVE; }
  /** სენსორი TRIG ფეხს და კვებას უყურებს. */
  private listen() {
    let moved = false; for (const [id, g] of this.sonars) { const v = (n: string) => this.circuit.voltage(g.node[n]) - this.circuit.voltage(g.node.GND), vcc = this.broken.has(id) ? 0 : v('VCC'); if (g.echo.power(vcc > 3.6)) { this.drive(g); moved = true; } g.echo.trigger(v('TRIG') > 1.8, this.circuit.time, g.cm, g.temp, this.project.conditions?.noise ? 7e-6 * (Math.random() + Math.random() + Math.random() - 1.5) * 2 : 0); }
    if (moved) this.kick();
  }
  /** უახლოესი მომენტი, როცა რომელიმე სენსორის ECHO ფეხი გადაირთვება. */
  private get due() { let t = Infinity; for (const g of this.sonars.values()) t = Math.min(t, g.echo.due ?? Infinity); return t; }
  private ring() { let moved = false; for (const g of this.sonars.values()) if (g.echo.run(this.circuit.time)) { this.drive(g); moved = true; } if (moved) { this.kick(); if (this.boards.size) this.settle(); } }
  /** სენსორის ბოლო გაზომვა: რამდენი წამის წინ დაიწყო და რამდენ ხანს გაგრძელდა ექო. */
  echo(uuid: string) { const l = this.sonars.get(uuid)?.echo.last; return l && { ago: this.circuit.time - l.t, width: l.width }; }
  screen(uuid: string) { return this.gadgets.get(uuid)?.chip; }
  /** მოწყობილობები ახალ ძაბვებს უყურებს. პასუხი true, თუ რომელიმემ წრედი შეცვალა. */
  private respond(): boolean {
    let moved = false; for (const [id, g] of this.gadgets) {
      const v = (n: string) => this.circuit.voltage(g.node[n]) - this.circuit.voltage(g.node.GND), vcc = this.broken.has(id) ? 0 : v('VCC'); g.chip.power(g.chip.ready ? vcc > 2.4 : vcc > 2.8);
      if (!g.quick && g.pull && g.slave.level(v('SDA') > vcc * 0.5, v('SCL') > vcc * 0.5)) { g.pull.r = g.slave.low ? 30 : OPEN; moved = true; }
      if (g.feed && g.drawn !== g.chip.version && !(g.chip.version && g.slave.low)) { g.drawn = g.chip.version; const r = Math.min(OPEN, 3.3 / Math.max(1e-9, g.chip.current())); if (Math.abs(r / g.feed.r - 1) > 0.1) { g.feed.r = r; moved = true; } }
    }
    if (moved) this.kick(); return moved;
  }
  /** რომელ ფეხს რა უერთდება: ამაზეა დამოკიდებული, რამდენად წვრილად უნდა ითვლებოდეს სიგნალი. */
  private wire() {
    const parts = new Map(this.project.parts.map((q) => [q.ref, q])), plain = (n: string) => n.replace(/~.*/, ''), probed = new Set(this.project.instruments.flatMap((q) => (q.kind === 'scope' || q.kind === 'logic' ? q.channels.map((c) => c.red) : [])).flatMap((h) => (h ? [plain(this.con.netOfHole(h))] : [])));
    this.lively = this.project.parts.some((q) => q.def === 'generator' || (defOf(q.def).box && q.def !== 'nano'));
    for (const [id, b] of this.boards) {
      const me = this.project.parts.find((q) => q.uuid === id)!, near = new Set<string>(), wired = new Set<string>();
      for (const net of this.con.nets) { const mine = net.pins.filter((q) => q.part === me.ref); if (!mine.length) continue; const others = net.pins.length > mine.length || mine.length > 1, digital = probed.has(plain(net.name)) || net.pins.some((q) => q.part !== me.ref && defOf(parts.get(q.part)!.def).box) || mine.length > 1; for (const q of mine) { if (others || digital) wired.add(q.pin); if (digital) near.add(q.pin); } }
      const bus = (['A4', 'A5'] as const).map((pin) => this.con.nets.find((n) => n.pins.some((q) => q.part === me.ref && q.pin === pin))), plainBus = bus.every((n) => n && !probed.has(plain(n.name)) && n.pins.every((q) => q.part === me.ref || ['oled', 'resistor'].includes(parts.get(q.part)!.def)));
      const mine = this.project.parts.filter((q) => q.def === 'oled' && ([['SDA', 0], ['SCL', 1]] as const).every(([pin, k]) => bus[k]?.pins.some((x) => x.part === q.ref && x.pin === pin))), quick = plainBus && mine.length > 0;
      for (const q of mine) this.gadgets.get(q.uuid)!.quick = quick; b.quick = quick ? new Bus(() => mine.flatMap((q) => { const g = this.gadgets.get(q.uuid); return g ? [g.chip] : []; })) : undefined; if (!quick && mine.length) for (const pin of ['A4', 'A5']) { near.add(pin); wired.add(pin); }
      b.near = near; b.wired = wired;
    }
  }
  /** წრედში თავისით ცვალებადი სიგნალია: პროგრამამ ის დროულად უნდა დაინახოს. */
  private lively = false;
  /** კომპიუტერიდან დაფაზე გაგზავნილი ბაიტები. */
  send(uuid: string, bytes: ArrayLike<number>) { this.boards.get(uuid)?.send(bytes); }
  /** დაფის გადატვირთვის ღილაკი. */
  reset(uuid: string) { this.boards.get(uuid)?.reset(); }
  board(uuid: string) { return this.boards.get(uuid); }
  /** დაფის შუქდიოდების სიკაშკაშე: L, PWR, RX, TX. */
  lamps(uuid: string): [number, number, number, number] {
    const m = this.light.get(uuid), r = this.readings.get(uuid), b = this.boards.get(uuid), v = r ? r.v['5V'] - r.v.GND : 0, talk = b?.on ? b.talk : undefined; if (m) this.light.delete(uuid);
    return [Math.min(1, Math.max(0, m?.mean ?? 0) / 0.0032), this.broken.has(uuid) ? 0 : Math.min(1, Math.max(0, (v - 1.8) / 3)), +!!talk?.rx, +!!talk?.tx];
  }
  isBroken(uuid: string) { return this.broken.has(uuid); }
  relay(uuid: string) { return this.relays.get(uuid) ?? 0; }
  /** ინდიკატორის სეგმენტების საშუალო დენი წინა კადრის შემდეგ, a-დან dp-მდე; ოთხციფრიანს ასეთი რვეული ოთხი აქვს. */
  segments(uuid: string) { const l = this.faces.get(uuid); if (l) this.faces.delete(uuid); return l?.map((m) => m.mean); }
  private faces = new Map<string, Mean[]>();
  /** შუქდიოდის საშუალო დენი წინა კადრის შემდეგ: სწრაფ ციმციმს თვალი საშუალოდ აღიქვამს. */
  brightness(uuid: string) { const m = this.light.get(uuid); if (m) this.light.delete(uuid); return m?.mean; }
  meters(): Map<string, number | undefined> {
    return new Map(this.project.instruments.filter((q): q is Meter => q.kind === 'meter').map((m) => {
      if (readMeter(this.circuit, this.con, m) === undefined) return [m.uuid, undefined];
      const k = `m${m.uuid}${m.mode[0]}${m.red}${m.black}`, q = this.shown.get(k) ?? this.sums.get(k); return [m.uuid, q && (m.mode[1] ? q.ac : q.mean)];
    }));
  }
  private sample(key: string, x: number) { let m = this.sums.get(key); if (!m) this.sums.set(key, (m = new Mean())); m.add(x, this.weight); }
  private get waves() { return this.project.parts.filter((q) => q.def === 'generator' || q.def === 'microphone').map((q) => q.params.frequency); }

  holeVoltage(hole: string): number { const n = nodeName(this.con.netOfHole(hole)), f = this.free.get(n); return f ? this.boards.get(f[0])?.spare(f[1]) ?? 0 : this.circuit.voltage(n); }

  /** real: გასული რეალური წამები, speed: დროის მასშტაბი. */
  advance(real: number, speed: number) {
    // სპექტრის ანალიზატორს წამში იმდენი ნიმუში სჭირდება, რომ ეკრანის ბოლო სიხშირე ნაიკვისტის ზღვარზე დაბალი იყოს
    const f = Math.max(0, ...this.waves), most = Math.min(speed / STEPS_PER_SECOND, ...this.project.instruments.flatMap((q) => (q.kind === 'spectrum' && q.red && q.black ? [1 / (2.56 * q.to)] : [])));
    // პერიოდი ნაბიჯების ლუწ რაოდენობად იყოფა, რომ მართკუთხა სიგნალის ფრონტი ზუსტად ნაბიჯზე მოხვდეს
    const h = f ? 1 / (2 * Math.ceil(Math.max(PER_PERIOD, 1 / (f * most)) / 2) * f) : most, end = performance.now() + this.budget;
    this.speed = speed;
    // ოსცილოსკოპზე ყოველი ფრონტი უნდა ჩანდეს, ამიტომ მიერთებული ხელსაწყო უფრო ზუსტ გამოთვლას ითხოვს
    for (const b of this.boards.values()) b.exact = Math.max(4, 4 / speed);
    this.debt = Math.min(this.debt + real * speed, 0.06 * speed);
    const due = this.debt;
    while (this.debt >= h * 0.999 && !this.stuck) { this.tick(h); this.debt -= h; if (performance.now() > end) break; }
    const late = this.debt >= h; this.pace += ((late ? 1 - this.debt / due : 1) - this.pace) * 0.05;
    if (late) this.debt = 0;
  }

  /** წრედი t მომენტამდე. ფეხის გადართვის შემდეგ ნაბიჯი 1 µs-დან იზრდება: ოსცილოსკოპზე ფრონტი ვერტიკალურია, კონდენსატორი და კოჭა კი ზუსტად ითვლება. */
  reach(t: number) {
    if (this.stuck) return;
    if (this.jolt) { this.jolt = false; if (this.smooth || this.channels().length) for (let k = 1e-6; this.circuit.time + k < t - 1e-9; k *= this.smooth ? 4 : 1e9) if (!this.move(k)) return; }
    if (t - this.circuit.time > 1e-9) this.move(t - this.circuit.time);
  }
  kick() { this.circuit.kick(); this.jolt = true; }
  settle() { for (let n = 0; n < 4 && !this.stuck; n++) { for (const b of this.boards.values()) b.answered = false; this.replied = false; this.move(1e-6); if (!this.replied && ![...this.boards.values()].some((b) => b.answered)) return; } }
  private replied = false;
  /** წრედში კონდენსატორი ან კოჭაა. */
  private smooth = false;
  private move(h: number): boolean {
    if (!this.circuit.step(h)) { this.stuck = true; return false; }
    this.observe(h); if (this.gadgets.size && this.respond()) this.replied = true; if (this.sonars.size) this.listen(); for (const b of this.boards.values()) b.watch(); return true;
  }
  /** ნაბიჯი მიკროკონტროლერებთან ერთად: წრედს პროგრამის დრო მიჰყავს. */
  private lead(h: number) {
    const end = this.circuit.time + h, all = [...this.boards.values()], lively = this.lively || this.bounces.size > 0, turn = Math.min(h, lively ? NOTICE : h, this.sonars.size ? LISTEN : h, all.length > 1 ? Math.min(TURN, ...all.map((b) => b.patience)) : h);
    for (let t = this.circuit.time; t < end - 1e-9 && !this.stuck;) { t = Math.min(end, t + turn); const due = this.sonars.size ? this.due : Infinity; if (due <= t) { t = Math.max(due, this.circuit.time); for (const b of all) b.run(t); this.reach(t); this.ring(); continue; } for (const b of all) b.run(t); if (lively && t - this.circuit.time >= NOTICE - 1e-9) this.reach(t); }
    this.reach(end);
  }

  tick(h: number) {
    if (this.boards.size) { this.lead(h); return; }
    if (this.sonars.size || (this.servos.size && this.waves.length)) { const end = this.circuit.time + h; while (this.circuit.time < end - 1e-9 && !this.stuck) { this.ring(); this.jolt = false; if (!this.move(Math.max(1e-6, Math.min(5e-5, end - this.circuit.time, this.due - this.circuit.time)))) return; } return; }
    // გადართვის შემდეგ კოჭის ძაბვა მიკროწამებში იცვლება, ამიტომ ნაბიჯი 1 µs-დან იზრდება
    if (this.jolt) { this.jolt = false; let done = 0; for (let k = 1e-6; done + k < h * 0.5; k *= 2) { if (!this.circuit.step(k)) { this.stuck = true; return; } done += k; this.record(); } h -= done; }
    if (!this.circuit.step(h)) { this.stuck = true; return; }
    this.observe(h); if (this.gadgets.size) this.respond();
  }
  /** ნაბიჯის შემდეგ: ხელსაწყოები, დაზიანება, რელე და მუხტი. */
  private observe(h: number) {
    this.weight = this.boards.size ? h : 1;
    let changed = this.bounces.size > 0 && this.bouncing();
    for (const part of this.project.parts) {
      const broken = this.broken.has(part.uuid); let plan = this.plans.get(part.uuid); if (!plan) this.plans.set(part.uuid, (plan = planOf(this.con, part, broken))); const r = readPlan(this.circuit, plan); if (part.def === 'nano') for (const [b, pin] of this.free.values()) if (b === part.uuid) r.v[pin] = this.boards.get(b)?.spare(pin) ?? 0;
      this.readings.set(part.uuid, r);
      if (part.def === 'supply') { if (-r.i['+'] > part.params.current * 0.99) this.limiting.add(part.uuid); else this.limiting.delete(part.uuid); }
      if (part.def === 'led') { let m = this.light.get(part.uuid); if (!m) this.light.set(part.uuid, (m = new Mean())); m.add(Math.max(0, r.i.A), this.weight); }
      if (part.def === 'nano') { let m = this.light.get(part.uuid); if (!m) this.light.set(part.uuid, (m = new Mean())); m.add(broken ? 0 : this.circuit.current(`${part.uuid}:${nanoAt.led}`)[0] ?? 0, this.weight); }
      if (part.def === 'speaker') { let e = this.ears.get(part.uuid); if (!e) this.ears.set(part.uuid, (e = new Ear())); e.add(broken ? 0 : r.i['1'] ?? 0, h); }
      if (part.def === 'sevenseg') { let l = this.faces.get(part.uuid); if (!l) this.faces.set(part.uuid, (l = SEGMENTS.map(() => new Mean()))); segmentCurrents(r, !!part.params.type).forEach((i, k) => l[k].add(broken ? 0 : i, this.weight)); }
      if (part.def === 'digit4') { let l = this.faces.get(part.uuid); if (!l) this.faces.set(part.uuid, (l = DIGITS.flatMap(() => SEGMENTS.map(() => new Mean())))); digitCurrents(r, !!part.params.type, ledColors[part.params.color].n * 0.02585).forEach((i, k) => l[k].add(broken ? 0 : i, this.weight)); }
      if (part.def === 'servo') {
        // ძრავის დენი წრედში ცვლადი წინაღობაა; მცირე ცვლილების გამო წრედი თავიდან არ ითვლება
        const m = this.servos.get(part.uuid), v = r.v.VCC - r.v.GND; if (m) { m.arm.run(r.v.SIG - r.v.GND > 1.5, this.circuit.time, h, broken ? 0 : v, part.params.load); if (m.el) { const x = broken || m.arm.current < 1e-3 ? 1e6 : Math.min(1e6, Math.max(3, v / m.arm.current)); if (Math.abs(x / m.el.r - 1) > 0.04) { m.el.r = x; this.circuit.kick(); } } }
      }
      if (part.def === 'pump') {
        // ბრუნვა საპირისპირო ემძ-ს ქმნის: დაძვრისას ის ნულია და დენი სამჯერ მეტია
        const e = this.motors.get(part.uuid), v = Math.abs(r.v['+'] - r.v['-']), w = broken ? 0 : v > 0.7 ? 0.74 * (r.v['+'] - r.v['-']) : 0; if (e) { e.emf += (w - e.emf) * (1 - Math.exp(-h / 0.06)); if (e.el) e.el.v = e.emf; e.mean.add(Math.max(0, e.emf) / 0.74, this.weight); }
      }
      if (part.def === 'lamp') { let m = this.light.get(part.uuid); if (!m) this.light.set(part.uuid, (m = new Mean())); m.add(broken ? 0 : this.circuit.heat(`${part.uuid}:0`), this.weight); }
      if (this.drain && 'capacity' in part.params && !broken) changed = this.discharge(part, r, h) || changed;
      if (part.def === 'relay' && !broken) changed = this.armature(part, r, h) || changed;
      if (!broken) changed = this.wear(part, r, h) || changed;
      if (part.uuid === this.focus) this.watchDetail(part, r);
    }
    for (const m of this.project.instruments) if (m.kind === 'meter') { const x = readMeter(this.circuit, this.con, m); if (x !== undefined) this.sample(`m${m.uuid}${m.mode[0]}${m.red}${m.black}`, x); }
    this.record();
    this.elapsed += h;
    if (this.elapsed >= this.window - h / 2) this.publish();
    if (changed) { this.rebuild(); this.jolt = true; } else if (this.worn) { this.worn = false; this.rebuild(); }
  }
  private worn = false;
  /** ამპერსაათები აჩქარებული დროით იხარჯება. ძაბვა მცირე ნაბიჯებით იცვლება, ამიტომ წრედი ამას ნახტომად ვერ შეამჩნევს. */
  private discharge(part: Part, r: Reading, h: number): boolean {
    const was = this.charge.get(part.uuid) ?? part.params.soc ?? 100, now = Math.min(100, Math.max(0, was + (r.i['+'] * h * this.drain * 100) / 3600 / part.params.capacity));
    this.charge.set(part.uuid, now); if (Math.abs(now - (this.used.get(part.uuid) ?? was)) > 0.05 || !this.used.has(part.uuid)) this.worn = true; return false;
  }
  /** გასაშუალოების დრო პერიოდების მთელ რიცხვს მოიცავს, თუ პერიოდი ძალიან გრძელი არ არის. */
  private get window() { const w = REFRESH * this.speed, f = this.waves[0]; return f && 1 / f <= 5 * this.speed ? Math.ceil(w * f - 1e-9) / f : w; }
  private publish() {
    this.elapsed = 0; this.shown = this.sums; this.sums = new Map();
    const get = (k: string) => this.shown.get(k);
    this.warnings = [];
    for (const part of this.project.parts) if (!this.broken.has(part.uuid)) defOf(part.def).limits.forEach((l, n) => {
      const m = get(`l${part.uuid}:${n}`), max = l.max(part.params), value = m ? (l.unit === 'W' ? m.mean : Math.sqrt(m.square)) : 0;
      if (value > max * 1.02) this.warnings.push({ uuid: part.uuid, ref: part.ref, label: l.label, value, max, unit: l.unit, fix: l.fix });
    });
    const part = this.project.parts.find((q) => q.uuid === this.focus), pins = part && defOf(part.def).pins.map((q) => q.id);
    this.detail = part && pins && get(`dv${part.uuid}${pins[0]}`) ? {
      uuid: part.uuid, uac: get(`du${part.uuid}`)?.ac ?? 0, iac: get(`di${part.uuid}${pins[0]}`)!.ac,
      reading: { v: Object.fromEntries(pins.map((k) => [k, get(`dv${part.uuid}${k}`)!.mean])), i: Object.fromEntries(pins.map((k) => [k, get(`di${part.uuid}${k}`)!.mean])), power: get(`dp${part.uuid}`)!.mean },
    } : undefined;
  }
  private watchDetail(part: Part, r: Reading) {
    const pins = Object.keys(r.v);
    for (const k of pins) { this.sample(`dv${part.uuid}${k}`, r.v[k]); this.sample(`di${part.uuid}${k}`, r.i[k]); }
    if (pins.length === 2) this.sample(`du${part.uuid}`, r.v[pins[0]] - r.v[pins[1]]);
    this.sample(`dp${part.uuid}`, r.power);
  }
  /** რელეს ღუზა: ჩასართავად მეტი დენი სჭირდება, ვიდრე შესაკავებლად, და გადართვას დრო მიაქვს. */
  private armature(part: Part, r: Reading, h: number): boolean {
    const on = this.relay(part.uuid), share = (Math.abs(r.i.A1) * part.params.resistance) / part.params.voltage, want = share >= PULL ? 1 : share < DROP ? 0 : on;
    if (want === on) { this.moving.delete(part.uuid); return false; }
    const t = (this.moving.get(part.uuid) ?? 0) + h;
    if (t < TRAVEL) { this.moving.set(part.uuid, t); return false; }
    this.moving.delete(part.uuid); this.relays.set(part.uuid, want); return true;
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
      this.sample(`l${key}`, value);
      const old = this.stress.get(key) ?? 0, s = old + (h / l.tau) * ((k / l.breakAt) ** 2 - old);
      this.stress.set(key, s);
      if (s > 0.99 && k > l.breakAt * 0.9 && !failed) { failed = true; this.broken.add(part.uuid); this.failures.push(info); }
    });
    return failed;
  }
}

/** ყველაფერი, რაც დროში იწერება: ოსცილოსკოპის არხები და სპექტრის ანალიზატორის შესავალი. */
const listen = (p: Project): Channel[] => p.instruments.flatMap((q): Channel[] => (q.kind === 'scope' ? q.channels : q.kind === 'logic' ? q.channels.flatMap((c): Channel[] => (c.red && q.black ? [{ id: c.id, source: 'V', red: c.red, black: q.black }] : [])) : q.kind === 'spectrum' ? [{ id: q.uuid, source: 'V', red: q.red, black: q.black }] : []));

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
  const c = new Circuit(thermal((p.conditions ?? ideal).temp)); c.setElements(els);
  if (!c.operatingPoint()) return undefined;
  const a = els.find((e) => e.key === m.uuid)!, i = -c.current(m.uuid)[0], u = c.voltage(a.node.a) - c.voltage(a.node.b);
  const r = u / i;
  return i > 0 && r < 4e7 ? r : undefined;
}

/** მუდმივი რეჟიმი ერთი გამოძახებით: ცნობარის გრაფიკებისთვის. */
export function solveDC(p: Project) {
  const { els, con } = build(p, { instruments: p.instruments.filter((q) => q.kind !== 'meter' || q.mode !== 'R') });
  const c = new Circuit(thermal((p.conditions ?? ideal).temp)); c.setElements(els); c.operatingPoint();
  return { part: (ref: string) => readPart(c, con, p.parts.find((q) => q.ref === ref)!), voltage: (red: string, black: string) => readVoltage(c, con, red, black)! };
}
