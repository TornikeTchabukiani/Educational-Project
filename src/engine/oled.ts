import type { Target } from './i2c';

export const WIDE = 128, TALL = 64;
/** რამდენი არგუმენტი მოსდევს ბრძანებას. */
const ARGS: Record<number, number> = { 0x20: 1, 0x21: 2, 0x22: 2, 0x26: 6, 0x27: 6, 0x29: 5, 0x2a: 5, 0x81: 1, 0x8d: 1, 0xa3: 2, 0xa8: 1, 0xd3: 1, 0xd5: 1, 0xd9: 1, 0xda: 1, 0xdb: 1 };

/** SSD1306: 128 × 64 წერტილიანი OLED ეკრანის მიკროსქემა. ram: რვა გვერდი, თითოში 128 სვეტი, ბაიტის ნულოვანი ბიტი ზემოთაა. */
export class Ssd1306 implements Target {
  readonly ram = new Uint8Array(1024); ready = false;
  /** ყოველ ცვლილებაზე იზრდება: სცენამ იცის, როდის უნდა გადახატოს. */
  version = 0;
  private lit = false; private pump = false; private all = false; private inverse = false; private contrast = 0x7f; private mirror = false; private flip = false; private line = 0; private offset = 0;
  private mode = 2; private col = 0; private page = 0; private cols: [number, number] = [0, 127]; private pages: [number, number] = [0, 7];
  private first = true; private data = false; private single = false; private cmd: number[] = [];
  constructor(readonly address = 0x3c) { this.power(false); }

  /** კვების ჩართვა: მეხსიერებაში შემთხვევითი წერტილებია, ეკრანი კი გამორთულია. */
  power(on: boolean) {
    if (on === this.ready && on) return; if (!on && !this.ready && this.version) return; this.ready = on; this.version++;
    Object.assign(this, { lit: false, pump: false, all: false, inverse: false, contrast: 0x7f, mirror: false, flip: false, line: 0, offset: 0, mode: 2, col: 0, page: 0, cols: [0, 127], pages: [0, 7], cmd: [], first: true });
    if (on) for (let i = 0, s = 12345; i < 1024; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; this.ram[i] = (s >> 16) & (s >> 9) & 255; }
  }
  start() { this.first = true; }
  stop() { this.first = true; }
  recv() { return this.lit ? 0x03 : 0x43; }
  send(b: number) {
    if (this.first) { this.data = !!(b & 0x40); this.single = !!(b & 0x80); this.first = false; return true; }
    if (this.data) this.put(b); else this.order(b); if (this.single) this.first = true; return true;
  }
  private put(b: number) {
    const i = this.page * 128 + this.col; if (this.ram[i] !== b) { this.ram[i] = b; this.version++; } const [c0, c1] = this.mode === 2 ? [0, 127] : this.cols, [p0, p1] = this.pages;
    if (this.mode === 1) { if (this.page === p1) { this.page = p0; this.col = this.col === c1 ? c0 : (this.col + 1) & 127; } else this.page = (this.page + 1) & 7; return; }
    if (this.col === c1) { this.col = c0; if (this.mode === 0) this.page = this.page === p1 ? p0 : (this.page + 1) & 7; } else this.col = (this.col + 1) & 127;
  }
  private order(b: number) {
    this.cmd.push(b); const [c, x = 0, y = 0] = this.cmd; if (this.cmd.length <= (ARGS[c] ?? 0)) return; this.cmd = []; this.version++;
    if (c < 0x10) this.col = (this.col & 0x70) | c; else if (c < 0x20) this.col = ((c & 7) << 4) | (this.col & 15);
    else if (c === 0x20) this.mode = x & 3; else if (c === 0x21) { this.cols = [x & 127, y & 127]; this.col = x & 127; } else if (c === 0x22) { this.pages = [x & 7, y & 7]; this.page = x & 7; }
    else if (c >= 0x40 && c < 0x80) this.line = c & 63; else if (c === 0x81) this.contrast = x; else if (c === 0x8d) this.pump = !!(x & 4); else if (c === 0xa0 || c === 0xa1) this.mirror = c === 0xa1; else if (c === 0xa4 || c === 0xa5) this.all = c === 0xa5;
    else if (c === 0xa6 || c === 0xa7) this.inverse = c === 0xa7; else if (c === 0xae || c === 0xaf) this.lit = c === 0xaf; else if (c >= 0xb0 && c < 0xb8) this.page = c & 7; else if (c === 0xc0 || c === 0xc8) this.flip = c === 0xc8; else if (c === 0xd3) this.offset = x & 63;
  }
  /** რა ჩანს ეკრანზე: 128 × 64 ბიტი სტრიქონებად, თითო ბაიტში რვა წერტილი, უფროსი ბიტი მარცხნივ. ჩამქრალი ეკრანი ნულებია. */
  picture(): Uint8Array {
    const out = new Uint8Array(1024); if (!this.ready || !this.lit || !this.pump) return out;
    for (let y = 0; y < 64; y++) { const row = ((this.flip ? y : 63 - y) + this.line + this.offset) & 63, p = (row >> 3) * 128, bit = row & 7; for (let x = 0; x < 128; x++) if (this.all || ((this.ram[p + (this.mirror ? x : 127 - x)] >> bit) & 1) !== +this.inverse) out[y * 16 + (x >> 3)] |= 0x80 >> (x & 7); } return out;
  }
  /** სიკაშკაშე 0-დან 1-მდე. */
  get glare() { return 0.35 + (0.65 * this.contrast) / 255; }
  /** მოხმარებული დენი, A: მიკროსქემა და ანთებული წერტილები. */
  current() { if (!this.ready) return 0; if (!this.lit || !this.pump) return 5e-5; let n = 0; for (const b of this.picture()) for (let k = b; k; k &= k - 1) n++; return 0.004 + (0.022 * n * (0.3 + (0.7 * this.contrast) / 255)) / 8192; }
}
