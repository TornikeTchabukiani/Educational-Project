import type { CPU } from 'avr8js';
import type { Bus } from './i2c';

/** TWI კვანძის რეგისტრები და ბიტები (ATmega328P). */
const TWBR = 0xb8, TWSR = 0xb9, TWAR = 0xba, TWDR = 0xbb, TWCR = 0xbc, TWAMR = 0xbd;
const INT = 0x80, EA = 0x40, STA = 0x20, STO = 0x10, EN = 0x04, IE = 0x01;
const IDLE = 0xf8, LOST = 0x38;
/** რას ელოდება ოსტატი: ტაქტების რაოდენობას, SCL ხაზის აწევას ან თავისუფალ მაგისტრალს. */
type Wait = number | 'high' | 'free';
type Steps = Generator<Wait, void, void>;
/** ხაზის შეცვლის შემდეგ ამდენი ტაქტი გადის, სანამ მეორე ხაზი შეიცვლება: 1 µs. */
const HOLD = 16;

/**
 * I²C კავშირი ბიტების დონეზე. კვანძი ხაზს მხოლოდ 0-ზე წევს ან ათავისუფლებს, ხოლო რა წერია ხაზზე სინამდვილეში, წრედიდან იკითხება.
 * ამიტომ ამწევი რეზისტორი, რამდენიმე შეგირდი, დადასტურების ბიტი და საათის შეჩერება ისე მუშაობს, როგორც ნამდვილ დაფაზე.
 */
export class Twi {
  /** კვანძი ჩართულია და A4, A5 ფეხებს თვითონ მართავს. false ნიშნავს, რომ ხაზი 0-ზეა დაწეული. */
  on = false; sda = true; scl = true;
  /** მაგისტრალზე გადაცემა მიმდინარეობს. */
  busy = false;
  private at = { sda: true, scl: true };
  private master = false; private steps?: Steps; private wait?: Wait; private token = 0;
  private mode: 'none' | 'address' | 'take' | 'give' = 'none'; private n = 0; private byte = 0; private acked = false; private last = false;
  private irq = { address: 0x30, flagRegister: TWCR, flagMask: INT, enableRegister: TWCR, enableMask: IE };

  /** changed: ხაზი უნდა შეიცვალოს; late: რამდენი ტაქტით ჩამორჩება პროცესორის დრო წრედისას. */
  constructor(private cpu: CPU, private changed: () => void, private late: () => number, /** სწრაფი გზა მოწყობილობებამდე, თუ მაგისტრალს ხელსაწყო არ უყურებს. */ private quick: () => Bus | undefined = () => undefined) {
    cpu.data[TWSR] = IDLE; cpu.data[TWAR] = 0xfe; cpu.data[TWDR] = 0xff;
    cpu.writeHooks[TWSR] = (v) => { cpu.data[TWSR] = (cpu.data[TWSR] & 0xf8) | (v & 3); return true; };
    cpu.writeHooks[TWCR] = (v, old) => {
      cpu.data[TWCR] = (v & ~INT) | (old & INT) | (old & STO & (v | (this.steps ? STO : 0))); cpu.updateInterruptEnable(this.irq, v);
      if (!(v & EN)) { cpu.clearInterruptByFlag(this.irq, INT); this.stop(); this.on = false; this.put(true, true); return true; }
      this.on = true; if (v & INT) { cpu.clearInterruptByFlag(this.irq, v); this.act(v); } return true;
    };
  }
  private get pending() { return !!(this.cpu.data[TWCR] & INT); }
  private get half() { return Math.max(HOLD + 4, 8 + this.cpu.data[TWBR] * 4 ** (this.cpu.data[TWSR] & 3)); }
  private put(sda = this.sda, scl = this.scl) { if (sda === this.sda && scl === this.scl) return; this.sda = sda; this.scl = scl; this.changed(); }
  private tell(status: number) { this.cpu.data[TWSR] = (this.cpu.data[TWSR] & 3) | status; this.cpu.setInterruptFlag(this.irq); }
  private stop() { this.token++; this.steps = undefined; this.wait = undefined; this.master = false; this.mode = 'none'; this.fast = undefined; }
  private fast?: Bus;

  /** პროგრამამ TWINT ბიტი გაასუფთავა: კვანძი შემდეგ ნაბიჯს იწყებს. */
  private act(v: number) {
    const status = this.cpu.data[TWSR] & 0xf8;
    if (this.master) {
      if (v & STO) return this.go(this.finish(!!(v & STA)));
      if (v & STA) return this.go(this.begin(true));
      if (status === 0x08 || status === 0x10 || status === 0x18 || status === 0x28) return this.go(this.write(this.cpu.data[TWDR], status < 0x18));
      if (status === 0x40 || status === 0x50) return this.go(this.read(!!(v & EA)));
      return;
    }
    if (v & STO) { this.cpu.data[TWCR] &= ~STO; this.mode = 'none'; this.put(true, true); return; }
    if (this.mode !== 'none' && !this.scl) { this.go(this.serve()); if (!(v & STA)) return; }
    if (v & STA && !this.steps) this.go(this.begin(false));
  }
  private go(s: Steps) { this.token++; this.steps = s; this.next(); }
  private next() {
    const s = this.steps; if (!s) return; const r = s.next(); if (this.steps !== s) return;
    if (r.done) { this.steps = undefined; this.wait = undefined; return; }
    this.wait = r.value; const mine = this.token;
    if (typeof r.value === 'number') this.cpu.addClockEvent(() => { if (mine === this.token) this.next(); }, Math.round(r.value));
    else if (r.value === 'free' && !this.busy && this.at.sda && this.at.scl) this.cpu.addClockEvent(() => { if (mine === this.token) this.next(); }, this.half);
  }

  private *begin(again: boolean): Steps {
    const q = again ? this.fast : this.at.sda && this.at.scl && this.sda && this.scl ? this.quick() : undefined; this.fast = q;
    if (q) { this.master = true; this.mode = 'none'; yield this.half * 2; q.start(); this.cpu.data[TWCR] &= ~STA; this.tell(again ? 0x10 : 0x08); return; }
    if (again) { yield HOLD; this.put(true); yield this.half; this.put(true, true); yield 'high'; yield this.half + this.late(); }
    else { do yield 'free'; while (this.busy); this.master = true; this.mode = 'none'; }
    this.put(false); yield this.half; this.put(false, false); yield HOLD; this.cpu.data[TWCR] &= ~STA; this.tell(again ? 0x10 : 0x08);
  }
  private *finish(more: boolean): Steps {
    const q = this.fast; if (q) { yield this.half * 2; q.stop(); this.fast = undefined; this.master = false; this.cpu.data[TWCR] &= ~STO; this.cpu.data[TWSR] = (this.cpu.data[TWSR] & 3) | IDLE; if (more) { yield this.half; yield* this.begin(false); } return; }
    yield HOLD; this.put(false); yield this.half; this.put(false, true); yield 'high'; yield this.half + this.late(); this.put(true); this.master = false;
    this.cpu.data[TWCR] &= ~STO; this.cpu.data[TWSR] = (this.cpu.data[TWSR] & 3) | IDLE; if (more) { yield this.half; yield* this.begin(false); }
  }
  /** ერთი ბიტი: ხაზი დაბალი საათის დროს იცვლება, მაღალი საათის დროს კი იკითხება. */
  private *bit(x: boolean): Generator<Wait, boolean, void> {
    this.put(x); yield this.half - HOLD; this.put(x, true); yield 'high'; const seen = this.at.sda; yield this.half + this.late(); this.put(x, false); yield HOLD; return seen;
  }
  private *write(byte: number, address: boolean): Steps {
    const q = this.fast; if (q) { yield this.half * 18; const ok = address ? q.call(byte) : q.send(byte); this.tell(!address ? (ok ? 0x28 : 0x30) : byte & 1 ? (ok ? 0x40 : 0x48) : ok ? 0x18 : 0x20); return; }
    for (let i = 7; i >= 0; i--) { const x = !!((byte >> i) & 1); if (!(yield* this.bit(x)) && x) { this.master = false; this.put(true, true); this.tell(LOST); return; } }
    const ack = !(yield* this.bit(true)); this.tell(!address ? (ack ? 0x28 : 0x30) : byte & 1 ? (ack ? 0x40 : 0x48) : ack ? 0x18 : 0x20);
  }
  private *read(ack: boolean): Steps {
    const q = this.fast; if (q) { yield this.half * 18; this.cpu.data[TWDR] = q.recv(); this.tell(ack ? 0x50 : 0x58); return; }
    let byte = 0; for (let i = 0; i < 8; i++) byte = (byte << 1) | +(yield* this.bit(true));
    yield* this.bit(!ack); this.cpu.data[TWDR] = byte; this.tell(ack ? 0x50 : 0x58);
  }
  /** შეგირდი საათს ათავისუფლებს: გადაცემა გრძელდება. */
  private *serve(): Steps { if (this.mode === 'give') { this.byte = this.cpu.data[TWDR]; this.last = !(this.cpu.data[TWCR] & EA); this.put(!!(this.byte & 0x80)); yield HOLD; } this.put(this.sda, true); }

  /** წრედიდან მოსული დონეები. */
  level(sda: boolean, scl: boolean) {
    const was = this.at; if (was.sda === sda && was.scl === scl) return; this.at = { sda, scl };
    if (was.scl && scl) { this.busy = !sda; if (this.on && !this.master) { if (sda) this.ended(); else this.started(); } }
    else if (this.on && !this.master && this.mode !== 'none') { if (scl) this.rise(sda); else this.fall(); }
    if (!this.on || !this.steps) return;
    if (this.wait === 'high' && scl) this.next(); else if (this.wait === 'free' && sda && scl && !this.busy) { const mine = this.token; this.cpu.addClockEvent(() => { if (mine === this.token) this.next(); }, this.half + this.late()); }
  }
  private started() { if (this.mode === 'take') this.tell(0xa0); this.mode = this.cpu.data[TWCR] & EA ? 'address' : 'none'; this.n = 0; this.byte = 0; }
  private ended() { if (this.mode === 'take') this.tell(0xa0); this.mode = 'none'; this.put(true, true); }
  private rise(sda: boolean) {
    if (this.n === 8) { this.acked = !sda; this.n = 9; } else if (this.n < 8) { if (this.mode !== 'give') this.byte = (this.byte << 1) | +sda; this.n++; }
  }
  private fall() {
    const { data } = this.cpu, ready = !!(data[TWCR] & EA);
    if (this.n === 9) {
      const { mode } = this; this.n = 0; let status: number;
      if (mode === 'address') { const all = !(this.byte >> 1); this.mode = this.byte & 1 ? 'give' : 'take'; status = this.byte & 1 ? 0xa8 : all ? 0x70 : 0x60; }
      else if (mode === 'take') { data[TWDR] = this.byte; status = this.acked ? 0x80 : 0x88; if (!this.acked) this.mode = 'none'; }
      else { status = !this.acked ? 0xc0 : this.last ? 0xc8 : 0xb8; if (status !== 0xb8) this.mode = 'none'; }
      this.byte = 0; this.tell(status); this.put(true, this.mode === 'none'); return;
    }
    if (this.n === 8) {
      if (this.mode === 'give') { this.put(true); return; }
      const mine = this.mode === 'take' || !(((this.byte >> 1) ^ (data[TWAR] >> 1)) & ~(data[TWAMR] >> 1) & 0x7f) || (this.byte === 0 && !!(data[TWAR] & 1));
      if (mine && ready) this.put(false); else if (this.mode === 'address') this.mode = 'none'; return;
    }
    // წინა ბაიტი ჯერ არ წაუკითხავთ: შეგირდი საათს აჩერებს
    if (this.mode === 'give' && this.n) this.put(!!((this.byte >> (7 - this.n)) & 1)); else if (this.pending && this.scl) this.put(this.sda, false);
  }
}
