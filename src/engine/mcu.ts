import { ADCMuxInputType, ADCReference, AVRADC, AVREEPROM, AVRIOPort, AVRSPI, AVRTimer, AVRUSART, CPU, PinState, adcConfig, avrInstruction, eepromConfig, portBConfig, portCConfig, portDConfig, spiConfig, timer0Config, timer1Config, timer2Config, usart0Config } from 'avr8js';
import { ASLEEP, AWAKE, DOZING, LEAK, nanoAt, nanoIO, OPEN, OUT, PULL, TIED, WATCHED } from '../model/mcu';
import type { Circuit, Placed } from './circuit';
import { blink } from './blink';
import { Dog, SpiLines } from './dog';
import type { Bus } from './i2c';
import { Twi } from './twi';

/** ტაქტის სიხშირე, Hz. */
export const CLOCK = 16e6;
/** ამდენ ტაქტში ერთხელ ითვლება, რამდენჯერ გადაირთო ფეხი (0.5 ms). */
const SLOT = 8000;
/** მიკროკონტროლერი ამ ძაბვებს შორის ირთვება და ითიშება, V. */
const WAKE = 2.8, SLEEP = 2.6;
/** ADC ახალ გამოთვლას ითხოვს, თუ წრედი ამდენი წამით ჩამორჩება. */
const FRESH = 2e-4;

type PortName = 'B' | 'C' | 'D';
type Resistor = Extract<Placed, { k: 'R' }>;
interface Pin { id: string; port: PortName; bit: number; up?: Resistor; down?: Resistor; state: PinState; /** რამდენჯერ გადაირთო და რამდენ ტაქტს იყო მაღალი ამ მონაკვეთში. */ flips: number; high: number; since: number; fast: boolean; /** მაღალი დონის წილი, როცა ფეხი ძალიან სწრაფად ირთვება. */ share: number; level?: boolean; /** წინაღობები, რომლებიც წრედის აწყობის შემდეგაც უნდა აღდგეს. */ ru: number; rd: number }

/** წრედი მიკროკონტროლერის თვალით. */
export interface Host {
  circuit: Circuit;
  /** წრედს ამ მომენტამდე ითვლის. */
  reach(t: number): void;
  /** ფეხი გადაირთო: შემდეგი ნაბიჯი მცირედან უნდა დაიწყოს. */
  kick(): void;
  /** ახალი ძაბვები მაშინვე უნდა ჩანდეს: პროგრამამ შეიძლება ფეხი შემდეგივე ბრძანებით წაიკითხოს. */
  settle(): void;
}
/** რეალური დაფის ანალოგური შესავლის ხმაური, V: დაახლოებით ორი საფეხური. */
const NOISE = 0.01;
const gauss = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());
/** შენახული პროგრამა (base64) → მეხსიერება. */
export const readImage = (b64: string) => decode(b64);
/** ცარიელი დაფა: პროცესორი ერთ ადგილას ტრიალებს. */
export const idle = () => new Uint16Array(0x4000).fill(0xcfff);
const decode = (b64: string) => { const s = atob(b64), m = new Uint8Array(0x8000).fill(0xff); for (let i = 0; i < s.length; i++) m[i] = s.charCodeAt(i); return new Uint16Array(m.buffer); };
/** Intel HEX ფორმატის პროგრამა → მეხსიერება. */
export function readHex(hex: string): Uint16Array {
  const m = new Uint8Array(0x8000).fill(0xff);
  for (const l of hex.split('\n')) if (l[0] === ':' && l.slice(7, 9) === '00') { const n = parseInt(l.slice(1, 3), 16), a = parseInt(l.slice(3, 7), 16); for (let i = 0; i < n; i++) m[a + i] = parseInt(l.slice(9 + 2 * i, 11 + 2 * i), 16); }
  return new Uint16Array(m.buffer);
}
/**
 * avr8js მიღებულ, მაგრამ ჯერ წაუკითხავ ბაიტს კარგავს, თუ პროგრამა ამ დროს UCSR0B რეგისტრს წერს (Serial.print ამას ყოველ ასოზე აკეთებს).
 * ნამდვილ მიკროკონტროლერში ბაიტი ბუფერში რჩება, ამიტომ მის ნიშანს აღვადგენთ.
 */
function keepByte(cpu: CPU, uart: AVRUSART, waiting: () => boolean, read: () => void) {
  const { UCSRA, UCSRB, UDR } = usart0Config, flag = (uart as unknown as { RXC: Parameters<CPU['setInterruptFlag']>[0] }).RXC, take = cpu.readHooks[UDR];
  cpu.readHooks[UDR] = (addr) => { read(); return take(addr); };
  for (const r of [UCSRA, UCSRB]) { const write = cpu.writeHooks[r]; cpu.writeHooks[r] = (value, old, addr, mask) => { const done = write(value, old, addr, mask); if (!uart.rxEnable) read(); else if (waiting()) cpu.setInterruptFlag(flag); return done; }; }
}
const portOf = (id: string): [PortName, number] => { if (id === 'TX') return ['D', 1]; if (id === 'RX') return ['D', 0]; const n = +id.slice(1); return id[0] === 'A' ? ['C', n] : n < 8 ? ['D', n] : ['B', n - 8]; };

/** ტაიმერის ის ნაწილი, რომელსაც ბიბლიოთეკა ტიპებში არ აჩვენებს. */
interface Inside { timerMode: number; divider: number; compA: number; compB: number; nextOcrA: number; nextOcrB: number; updateCompPin(comp: number, pin: 'A' | 'B', bottom?: boolean): void }
/**
 * სწრაფ PWM რეჟიმში (timerMode 3) OCR = 0 ფეხს პერიოდში მხოლოდ ერთი ტაქტით რთავს. avr8js ამ დროს ფეხს მუდმივად ჩართულს ტოვებს,
 * რადგან დამთხვევას პერიოდის დასაწყისამდე ამუშავებს. ამიტომ ნულოვანი დამთხვევა ერთი ტაქტის შემდეგ მეორდება.
 */
class Timer extends AVRTimer {
  constructor(cpu: CPU, config: ConstructorParameters<typeof AVRTimer>[1]) {
    super(cpu, config); const t = this as unknown as Inside, set = t.updateCompPin.bind(this);
    t.updateCompPin = (comp, pin, bottom) => { set(comp, pin, bottom); if (bottom && comp > 1 && t[`nextOcr${pin}`] === 0) cpu.addClockEvent(() => { if (t.timerMode === 3 && t[`comp${pin}`] === comp) set(comp, pin); }, Math.max(1, t.divider)); };
  }
}
/** Arduino Nano წრედში: ATmega328P ნამდვილ მანქანურ კოდს ასრულებს, მისი ფეხები კი წრედის წინაღობებია. */
export class Nano {
  on = false;
  /** სერიალური პორტით კომპიუტერთან გაგზავნილი ბაიტები; total მათი რაოდენობაა ჩართვიდან. */
  sent: number[] = []; total = 0;
  /** ყოველი გაგზავნილი ხაზის დასრულების დრო, s. */
  ends: number[] = [];
  /** დაფა USB კაბელით კომპიუტერთან არის მიერთებული. */
  usb = false;
  /** რამდენ გადართვამდე ითვლება ყოველი ფრონტი ცალ-ცალკე ერთ მონაკვეთში; უფრო სწრაფი სიგნალი საშუალო მნიშვნელობით გადადის წრედში. */
  exact = 4;
  /** ამ ფეხების სიგნალს სხვა ციფრული კომპონენტი ან ხელსაწყო კითხულობს: ყოველი ფრონტი დროულად უნდა მივიდეს. */
  near: ReadonlySet<string> = new Set();
  /** ეს ფეხები რამესთან არის მიერთებული. */
  wired: ReadonlySet<string> = new Set();
  private cpu!: CPU; private ports!: Record<PortName, AVRIOPort>;
  private base = 0; private idle: number; private slot = 0; private dirty = false; private held = false;
  private aref?: Resistor; private ref = TIED; private node: Record<string, string> = {};
  private seen = { tx: -1, rx: -1 };
  /** ძილის ბრძანება ნებადართულია (SMCR რეგისტრის SE ბიტი). */
  private drowsy = false;
  /** ძილის რეჟიმი: 0 ფხიზელი, 1 თვლემს (ტაიმერები მუშაობს), 2 ღრმად სძინავს (ტაქტი გაჩერებულია). */
  nap: 0 | 1 | 2 = 0;
  private chip?: Resistor; private dog!: Dog; private bus4!: SpiLines;
  /** EEPROM მეხსიერება: არც გადატვირთვა შლის, არც კვების გამორთვა და არც ახალი პროგრამა. romAt ყოველ ჩაწერაზე იზრდება. */
  rom = new Uint8Array(1024).fill(0xff); romAt = 0;
  /** I²C მოწყობილობები, რომლებსაც ბიტების დახატვის გარეშე ველაპარაკებით. */
  quick?: Bus;
  private twi!: Twi; private uart!: AVRUSART; private line = true; private hearing = false; private queue: number[] = [];
  private pins: Pin[] = nanoIO.map((id) => { const [port, bit] = portOf(id); return { id, port, bit, state: PinState.Input, flips: 0, high: 0, since: 0, fast: false, share: 0, ru: LEAK, rd: OPEN }; });

  constructor(readonly uuid: string, private host: Host, private flash: Uint16Array = decode(blink)) { this.idle = host.circuit.time; }
  /** რეალურ პირობებში ანალოგური გაზომვა ოდნავ მერყეობს. */
  noisy = false;
  /** დრო, რომლამდეც პროგრამა უკვე შესრულდა, s. */
  get time() { return this.on && !this.held ? this.base + this.cpu.cycles / CLOCK : this.idle; }
  /** წრედის ყოველი აწყობის შემდეგ ფეხებს თავის ელემენტებს ვუბრუნებთ. */
  bind(els: Placed[]) {
    const mine = new Map(els.filter((e) => e.key.startsWith(`${this.uuid}:`)).map((e) => [+e.key.slice(this.uuid.length + 1), e])), R = (i: number) => mine.get(i) as Resistor | undefined;
    this.aref = R(nanoAt.aref); if (this.aref) this.aref.r = this.ref; this.chip = R(nanoAt.chip); if (this.chip) this.chip.r = this.hunger; this.node = {}; if (!mine.size) { this.off(); return; }
    this.pins.forEach((p, k) => { p.up = R(nanoAt.pin(k)); p.down = R(nanoAt.pin(k) + 1); this.put(p, p.ru, p.rd); if (p.up) { this.node[p.id] = p.up.node.b; this.node['5V'] = p.up.node.a; this.node.GND = p.down!.node.b; } });
    for (const e of mine.values()) if (e.k === 'R') for (const [term, name] of [['a', e.a], ['b', e.b]]) if (/^(A6|A7|RST|AREF)$/.test(name)) this.node[name] = e.node[term];
  }
  private put(p: Pin, up: number, down: number) { p.ru = up; p.rd = down; if (p.up) p.up.r = up; if (p.down) p.down.r = down; }
  /** ძაბვა დაფის მიწის მიმართ. */
  private volt(id: string): number { if (!this.node[id] && id !== '5V' && id !== 'GND') { const p = this.pins.find((q) => q.id === id); if (p && !p.up) return this.calm(p); } return this.host.circuit.voltage(this.node[id] ?? '0') - this.host.circuit.voltage(this.node.GND ?? '0'); }

  /** წრედის გარეთ დარჩენილი ფეხის ძაბვა დაფის მიწის მიმართ. */
  private calm(p: Pin): number { return p.state === PinState.High || p.state === PinState.InputPullUp ? this.volt('5V') * (p.fast ? p.share : 1) : p.fast ? this.volt('5V') * p.share : 0; }
  /** მიუერთებელი ფეხის ძაბვა ათვლის კვანძის მიმართ. */
  spare(id: string) { const p = this.pins.find((q) => q.id === id); return p ? this.host.circuit.voltage(this.node.GND ?? '0') + this.calm(p) : 0; }
  /** გადატვირთვა: პროგრამა თავიდან იწყება. */
  reset() { if (this.on) this.boot(this.host.circuit.time, 2); }
  /** cause: რატომ ჩაირთო (MCUSR): 1 კვება, 2 გადატვირთვის ფეხი, 8 მოდარაჯე ტაიმერი. */
  private boot(t: number, cause = 1) {
    const cpu = (this.cpu = new CPU(this.flash)); this.base = t; this.slot = SLOT; this.on = true; cpu.data[0x54] = cause; this.drowsy = false; this.rouse();
    cpu.writeHooks[0x53] = (v) => { this.drowsy = !!(v & 1); }; this.dog = new Dog(cpu, () => this.time);
    this.ports = { B: new AVRIOPort(cpu, portBConfig), C: new AVRIOPort(cpu, portCConfig), D: new AVRIOPort(cpu, portDConfig) };
    for (const c of [timer0Config, timer1Config, timer2Config]) new Timer(cpu, c);
    const miso = this.pins[nanoIO.indexOf('D12')], spi = new AVRSPI(cpu, spiConfig, CLOCK); this.bus4 = new SpiLines(cpu, spi, () => this.wired.has('D11') || this.wired.has('D12') || this.wired.has('D13'), () => !!miso.level, () => { this.dirty = true; }); this.twi = new Twi(cpu, () => { this.dirty = true; }, () => Math.max(0, (this.host.circuit.time - this.time) * CLOCK), () => this.quick);
    new AVREEPROM(cpu, { readMemory: (a) => this.rom[a % 1024], writeMemory: (a, v) => { this.rom[a % 1024] &= v; this.romAt++; }, eraseMemory: (a) => { this.rom[a % 1024] = 0xff; this.romAt++; } }, { ...eepromConfig, eraseCycles: 27200, writeCycles: 27200 });
    const uart = (this.uart = new AVRUSART(cpu, usart0Config, CLOCK)); this.line = true; this.hearing = false; this.queue = []; let unread = false;
    uart.onByteTransmit = (b) => { this.seen.tx = this.time; if (this.usb) { this.sent.push(b); this.total++; if (b === 10) this.ends.push(this.time); if (this.sent.length > 40000) { this.sent.splice(0, 20000); this.ends = this.ends.slice(-20000); } } if (this.wired.has('TX')) this.frame(b); };
    uart.onConfigurationChange = () => { this.dirty = true; }; uart.onRxComplete = () => { unread = true; this.seen.rx = this.time; this.feed(); };
    keepByte(cpu, uart, () => unread, () => { unread = false; });
    const adc = new AVRADC(cpu, adcConfig), read = adc.onADCRead;
    adc.onADCRead = (input) => {
      const want = adc.referenceVoltageType === ADCReference.AREF ? OPEN : TIED;
      if (want !== this.ref) { this.host.reach(this.time); this.ref = want; if (this.aref) this.aref.r = want; this.host.kick(); }
      if (this.time - this.host.circuit.time > FRESH) this.host.reach(this.time);
      adc.avcc = Math.max(0.1, this.volt('5V')); adc.aref = Math.max(0.1, this.volt('AREF'));
      if (input.type === ADCMuxInputType.SingleEnded) adc.channelValues[input.channel] = this.loose(`A${input.channel}`) ? this.air() : this.volt(`A${input.channel}`) + (this.noisy ? NOISE * gauss() : 0);
      read(input);
    };
    for (const p of Object.values(this.ports)) p.addListener(() => { this.dirty = true; });
    this.free(); this.levels();
  }
  /** ანალოგური შესავალი ჰაერშია: არაფერთან არის მიერთებული და არც შიდა რეზისტორი აქვს. */
  private loose(id: string) { return !this.wired.has(id) && (this.pins.find((p) => p.id === id)?.state ?? PinState.Input) === PinState.Input; }
  /** ასეთი ფეხი ანტენასავით ქსელის 50 Hz ხმაურს იჭერს, ამიტომ მისი ჩვენება ყოველ ჯერზე სხვაა. */
  private air() { return 1.4 + 0.7 * Math.sin(100 * Math.PI * this.time) + 0.5 * Math.random(); }
  /** ერთი ბიტის სიგრძე ტაქტებში. */
  private get bit() { return CLOCK / Math.max(1, this.uart.baudRate); }
  /** გადაცემული ბაიტი TX ფეხზე: საწყისი ნული, რვა ბიტი უმცროსიდან და ბოლო ერთიანი. */
  private frame(b: number) {
    const bits = [0, ...Array.from({ length: 8 }, (_, i) => (b >> i) & 1), 1]; let was = 1;
    bits.forEach((x, i) => { if (x === was) return; was = x; if (!i) { this.line = false; this.dirty = true; } else this.cpu.addClockEvent(() => { this.line = !!x; this.dirty = true; }, Math.round(i * this.bit)); });
  }
  /** RX ფეხის წაკითხვა: საწყისი ნულის შემდეგ ყოველი ბიტის შუა მომენტი მოწმდება. */
  private hear() {
    this.hearing = true; let b = 0; const cpu = this.cpu, pin = this.pins[1];
    for (let i = 0; i < 9; i++) cpu.addClockEvent(() => { if (cpu !== this.cpu) return; if (i < 8) { if (pin.level) b |= 1 << i; } else { this.hearing = false; if (pin.level) this.uart.writeByte(b, true); } }, Math.round((i + 1.5) * this.bit));
  }
  /** კომპიუტერიდან გაგზავნილი ტექსტი. */
  send(bytes: ArrayLike<number>) { if (!this.on || !this.usb) return; this.queue.push(...Array.from(bytes)); this.feed(); }
  private feed() { if (!this.uart.rxEnable) this.queue = []; else if (this.queue.length && !this.uart.rxBusy) { this.seen.rx = this.time; this.uart.writeByte(this.queue.shift()!); } }
  /** სხვა პროგრამის ჩაწერა: დაფა თავიდან იწყებს. */
  load(flash: Uint16Array) { this.flash = flash; this.reset(); }

  /** ყველა ფეხი თავისუფალია: ასეა გადატვირთვისას და კვების გარეშე. */
  private free() { this.dirty = false; for (const p of this.pins) { const was = p.ru !== LEAK || p.rd !== OPEN; Object.assign(p, { state: PinState.Input, flips: 0, high: 0, since: 0, fast: false, level: undefined }); this.put(p, LEAK, OPEN); if (was) this.host.kick(); } }
  private off() { if (!this.on) return; this.nap = 0; this.idle = this.host.circuit.time; this.on = false; this.held = false; this.free(); }

  /** კვება, გადატვირთვის ფეხი და შესავლების დონეები წრედის ახალი მდგომარეობიდან. */
  watch() {
    const vcc = this.volt('5V');
    if (this.on ? vcc < SLEEP : vcc > WAKE) { if (this.on) this.off(); else this.boot(this.host.circuit.time); return; }
    if (!this.on) return;
    const rst = this.volt('RST') / vcc;
    if (!this.held && rst < 0.2) { this.idle = this.time; this.held = true; this.free(); } else if (this.held && rst > 0.6) { this.held = false; this.boot(this.host.circuit.time); }
    if (!this.held) this.levels();
  }
  private sense(p: Pin, level: boolean) { if (level === p.level) return; p.level = level; this.ports[p.port].setPin(p.bit, level); }
  private levels() {
    const vcc = this.volt('5V');
    for (const p of this.pins) { if (!p.up) { this.sense(p, p.state === PinState.High || p.state === PinState.InputPullUp); continue; } const v = this.volt(p.id) / vcc, level = v > 0.6 ? true : v < 0.3 ? false : p.level; if (level !== undefined && level !== p.level) { this.sense(p, level); if (p.id === 'RX' && !level && !this.hearing && this.uart.rxEnable && !this.uart.rxBusy) this.hear(); } }
    if (this.on && this.twi) { this.twi.level(this.pins[this.sda].level ?? true, this.pins[this.sda + 1].level ?? true); if (this.twi.on && this.dirty && this.lines()) this.host.kick(); }
  }
  private sda = nanoIO.indexOf('A4');
  /** I²C კვანძის პასუხი მაშინვე წრედში გადადის, თუნდაც ეს დაფა ამ დროს თავის პროგრამას არ ასრულებდეს. */
  private lines() {
    let moved = false; for (const p of [this.pins[this.sda], this.pins[this.sda + 1]]) { const s = this.stateOf(p); if (s === p.state) continue; p.state = s; p.flips++; this.put(p, ...this.drive(p)); moved = true; }
    if (moved) this.answered = true; return moved;
  }
  /** ამ დაფამ წრედი ახალ დონეებზე პასუხად შეცვალა: ერთი ნაბიჯი კიდევ სჭირდება. */
  answered = false;
  private bus(p: Pin) { return this.twi.on && (p.id === 'A4' || p.id === 'A5'); }
  private stateOf(p: Pin): PinState {
    if (p.id === 'TX' && this.uart.txEnable) return this.line ? PinState.High : PinState.Low; const s = this.ports[p.port].pinState(p.bit);
    if ((p.id === 'D11' || p.id === 'D13') && this.bus4.on && (s === PinState.High || s === PinState.Low)) return (p.id === 'D11' ? this.bus4.mosi : this.bus4.sck) ? PinState.High : PinState.Low;
    return this.bus(p) ? (!(p.id === 'A4' ? this.twi.sda : this.twi.scl) ? PinState.Low : s === PinState.InputPullUp ? s : PinState.Input) : s;
  }

  /** პროგრამას t მომენტამდე ასრულებს. ფეხის გადართვამდე წრედი იმავე მომენტამდე მიჰყავს. */
  run(t: number) {
    while (this.on && !this.held) {
      const cpu = this.cpu, end = (t - this.base) * CLOCK, guard = this.dog.at === undefined ? Infinity : (this.dog.at - this.base) * CLOCK;
      if (cpu.cycles >= guard - 0.5) { if (this.dog.bark()) { this.boot(this.time, 8); continue; } } else if (cpu.cycles >= end - (this.nap === 2 ? 0.5 : 0)) return;
      const stop = Math.min(end, this.slot, guard);
      if (this.nap) this.sleep(this.nap === 2 ? Math.min(end, guard) : stop);
      else while (cpu.cycles < stop && !this.dirty) { if (this.drowsy && this.flash[cpu.pc] === 0x9588) { this.fall(); break; } avrInstruction(cpu); cpu.tick(); if (cpu !== this.cpu) break; }
      if (cpu !== this.cpu || !this.on || this.held) continue;
      if (this.dirty) { this.dirty = false; this.switched(); }
      if (this.on && cpu === this.cpu && cpu.cycles >= this.slot) { this.average(); this.slot += SLOT; }
    }
    this.idle = Math.max(this.idle, t);
  }
  /** SLEEP ბრძანება: პროცესორი ჩერდება, სანამ წყვეტა არ გააღვიძებს. */
  private fall() { const m = (this.cpu.data[0x53] >> 1) & 7; this.cpu.pc++; this.cpu.cycles++; this.nap = m < 2 ? 1 : 2; this.feedChip(); }
  private sleep(stop: number) {
    const cpu = this.cpu, pc = cpu.pc;
    if (this.nap === 1) { const next = (cpu as unknown as { nextClockEvent?: { cycles: number } }).nextClockEvent?.cycles ?? Infinity; cpu.cycles = Math.max(cpu.cycles, Math.ceil(Math.min(stop, next))); cpu.tick(); if (cpu.pc !== pc) this.rouse(); return; }
    // ღრმა ძილში ტაქტი დგას: დრო გადის, ტაიმერები და millis კი არ იცვლება
    cpu.tick(); if (cpu.pc !== pc) { this.rouse(); this.base += 16384 / CLOCK; } else if (stop > cpu.cycles) this.base += (stop - cpu.cycles) / CLOCK;
  }
  private rouse() { if (!this.nap) return; this.nap = 0; this.feedChip(); }
  private get hunger() { return this.nap === 2 ? (this.dog.at === undefined ? ASLEEP : WATCHED) : this.nap ? DOZING : AWAKE; }
  private feedChip() { if (!this.chip) return; this.host.reach(this.time); this.chip.r = this.hunger; this.host.kick(); }
  private limit(p: Pin) { return this.bus(p) ? Infinity : this.near.has(p.id) ? Math.max(100, this.exact) : this.exact; }
  /** სერიალურ კავშირში მონაწილე დაფა სხვა დაფებს ერთ ბიტზე ბევრად ხშირად უნდა დაელოდოს, s. */
  get patience() { if (this.on && !this.held && this.twi.on && this.twi.busy) return 5e-6; return this.on && !this.held && (this.near.has('TX') && this.uart.txEnable || this.near.has('RX') && this.uart.rxEnable) ? this.bit / CLOCK / 6 : Infinity; }
  private drive(p: Pin): [number, number] { return [p.state === PinState.High ? OUT : p.state === PinState.InputPullUp ? PULL : LEAK, p.state === PinState.Low ? OUT : OPEN]; }
  private switched() {
    const now = this.cpu.cycles, turn: Pin[] = [];
    for (const p of this.pins) {
      const s = this.stateOf(p); if (s === p.state) continue;
      if (p.state === PinState.High) p.high += now - p.since; p.since = now; p.flips++; p.state = s; if (!p.up) { this.sense(p, s === PinState.High || s === PinState.InputPullUp); continue; }
      if (!p.fast && p.flips <= this.limit(p)) turn.push(p);
    }
    if (this.twi.on && !(this.pins[this.sda].up && this.pins[this.sda + 1].up)) this.twi.level(!!this.pins[this.sda].level, !!this.pins[this.sda + 1].level);
    if (!turn.length) return;
    const cpu = this.cpu; this.host.reach(this.time); if (!this.on || cpu !== this.cpu) return;
    for (const p of turn) this.put(p, ...this.drive(p)); this.host.kick(); if (turn.some((p) => this.wired.has(p.id) || this.bus(p))) this.host.settle();
  }
  /** მონაკვეთის ბოლოს: ძალიან სწრაფ ფეხს საშუალო ძაბვის წყარო ცვლის, რომლის შიდა წინაღობაც იგივეა. */
  private average() {
    const now = this.cpu.cycles, next: [Pin, number, number][] = [];
    for (const p of this.pins) {
      if (p.state === PinState.High) p.high += now - p.since; const share = Math.min(1, p.high / SLOT), fast = p.flips > this.limit(p); p.since = now; p.high = 0; p.flips = 0;
      if (!p.up) { p.fast = fast; p.share = share; continue; }
      if (fast) { const u = OUT / Math.max(share, 1e-6), d = OUT / Math.max(1 - share, 1e-6); if (!p.fast || Math.abs(u / p.ru - 1) + Math.abs(d / p.rd - 1) > 0.004) next.push([p, u, d]); } else if (p.fast) next.push([p, ...this.drive(p)]);
      p.fast = fast; p.share = share;
    }
    if (!next.length) return;
    const cpu = this.cpu; this.host.reach(this.time); if (!this.on || cpu !== this.cpu) return;
    for (const [p, u, d] of next) this.put(p, u, d); this.host.kick();
  }
  /** რომელი შუქდიოდი ციმციმებს: სერიალური გადაცემის კვალი 50 ms ჩანს. */
  get talk() { const t = this.time, lit = (x: number) => x >= 0 && t - x < 0.05; return { tx: lit(this.seen.tx), rx: lit(this.seen.rx) }; }
}
