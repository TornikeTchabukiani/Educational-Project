import type { AVRSPI, CPU } from 'avr8js';

const WDTCSR = 0x60, WDIE = 0x40, WDCE = 0x10, WDE = 8, GUARDED = 0x2f;
/**
 * მოდარაჯე ტაიმერი. საკუთარი 128 kHz გენერატორი აქვს, ამიტომ ღრმა ძილის დროსაც ითვლის და მისი დრო წამებშია, არა პროცესორის ტაქტებში.
 */
export class Dog {
  /** როდის ამოიწურება დრო, s; undefined, თუ გამორთულია. */
  at?: number; private open = 0;
  constructor(private cpu: CPU, private now: () => number) {
    cpu.onWatchdogReset = () => this.pat();
    cpu.writeHooks[WDTCSR] = (v, old) => {
      if (v & WDCE && v & WDE) { this.open = cpu.cycles + 4; v = (v & ~GUARDED & ~WDCE) | (old & GUARDED); } else if (cpu.cycles > this.open) v = (v & ~GUARDED) | (old & GUARDED);
      cpu.data[WDTCSR] = v & ~0x90; cpu.clearInterruptByFlag(this.line as never, v); this.pat(); return true;
    };
  }
  private line = { address: 0x0c, flagRegister: WDTCSR, flagMask: 0x80, enableRegister: WDTCSR, enableMask: WDIE };
  private get mode() { return this.cpu.data[WDTCSR]; }
  /** დროის ათვლა თავიდან იწყება: 16 ms-დან 8 წამამდე. */
  private pat() { const m = this.mode; this.at = m & (WDE | WDIE) ? this.now() + 0.016 * 2 ** (((m & 0x20) >> 2) | (m & 7)) : undefined; }
  /** დრო ამოიწურა. პასუხია true, თუ მიკროკონტროლერი უნდა გადაიტვირთოს. */
  bark(): boolean {
    const m = this.mode; if (!(m & WDIE)) return true;
    this.cpu.setInterruptFlag(this.line as never); if (m & WDE) this.cpu.data[WDTCSR] &= ~WDIE; this.pat(); return false;
  }
}

/** SPI სადენების დონეები: avr8js ბაიტს გადასცემს, მაგრამ ფეხებს არ ამოძრავებს. */
export class SpiLines {
  sck = false; mosi = false;
  constructor(private cpu: CPU, private spi: AVRSPI, wired: () => boolean, miso: () => boolean, moved: () => void) {
    const set = cpu.writeHooks[0x4c]; cpu.writeHooks[0x4c] = (v, old, addr, mask) => { const done = set(v, old, addr, mask); this.sck = !!(v & 8); moved(); return done; };
    spi.onByte = (b) => {
      const half = spi.clockDivider / 2, { mode } = this, rest = !!(mode & 2), lsb = spi.dataOrder === 'lsbFirst', bit = (i: number) => (lsb ? i : 7 - i); let got = 0;
      if (!wired() || !spi.isMaster) { cpu.addClockEvent(() => spi.completeTransfer(miso() ? 255 : 0), spi.transferCycles); return; }
      const read = (i: number) => { if (miso()) got |= 1 << bit(i); };
      for (let i = 0; i < 8; i++) {
        // CPHA = 0: ბიტი ჯერ ჩნდება, შემდეგ ფრონტზე იკითხება; CPHA = 1: პირიქით
        cpu.addClockEvent(() => { this.mosi = !!((b >> bit(i)) & 1); this.sck = mode & 1 ? !rest : rest; moved(); }, 2 * i * half);
        cpu.addClockEvent(() => { read(i); this.sck = mode & 1 ? rest : !rest; moved(); }, (2 * i + 1) * half);
      }
      cpu.addClockEvent(() => { this.sck = rest; moved(); spi.completeTransfer(got); }, 16 * half);
    };
  }
  /** SPI ჩართულია და ეს დაფა ოსტატია. */
  get on() { return !!(this.cpu.data[0x4c] & 0x40) && this.spi.isMaster; }
  /** CPOL და CPHA ბიტები: 0-დან 3-მდე. */
  private get mode() { return (this.cpu.data[0x4c] >> 2) & 3; }
}
