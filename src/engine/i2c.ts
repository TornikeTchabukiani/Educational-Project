/** I²C შეგირდი: მოწყობილობა, რომელსაც დაფა მისამართით მიმართავს (ეკრანი, საათი, სენსორი). */
export interface Target {
  readonly address: number;
  /** კვება აქვს და პასუხის გაცემა შეუძლია. */
  readonly ready: boolean;
  /** ახალი მიმართვა ამ მისამართზე. */
  start(read: boolean): void;
  /** დაფის გაგზავნილი ბაიტი; პასუხი დადასტურების ბიტია. */
  send(byte: number): boolean;
  /** ბაიტი, რომელსაც დაფა კითხულობს. */
  recv(): number;
  stop(): void;
}

/**
 * სწრაფი გზა: როცა მაგისტრალს ხელსაწყო არ უყურებს, ბაიტი ბიტების დახატვის გარეშე გადაეცემა.
 * ხანგრძლივობა იგივეა, რაც ნამდვილ გადაცემას აქვს, ეკრანი კი რეალურ დროში იხატება.
 */
export class Bus {
  private who?: Target;
  constructor(private targets: () => Target[]) {}
  start() { this.who?.stop(); this.who = undefined; }
  call(byte: number) { this.who = this.targets().find((q) => q.ready && q.address === byte >> 1); this.who?.start(!!(byte & 1)); return !!this.who; }
  send(byte: number) { return this.who?.ready ? this.who.send(byte) : false; }
  recv() { return this.who?.ready ? this.who.recv() : 0xff; }
  stop() { this.who?.stop(); this.who = undefined; }
}

/** შეგირდი ბიტების დონეზე: ხაზების დონეებს უყურებს და SDA-ს საჭირო დროს 0-ზე წევს. */
export class Slave {
  /** true: მოწყობილობა SDA ხაზს 0-ზე წევს. */
  low = false;
  private at = { sda: true, scl: true }; private n = -1; private byte = 0; private mode: 'call' | 'take' | 'give' | 'none' = 'none'; private out = 0xff;
  constructor(private target: Target) {}
  /** ახალი დონეები; პასუხი true, თუ ხაზი უნდა შეიცვალოს. */
  level(sda: boolean, scl: boolean): boolean {
    const was = this.at, low = this.low; this.at = { sda, scl }; if (!this.target.ready) { this.mode = 'none'; this.low = false; return low; }
    if (was.scl && scl && was.sda !== sda) { if (sda) { if (this.mode !== 'none') this.target.stop(); this.mode = 'none'; this.low = false; } else { this.mode = 'call'; this.n = 0; this.byte = 0; this.low = false; } }
    else if (!was.scl && scl) this.rise(sda); else if (was.scl && !scl) this.fall(); return this.low !== low;
  }
  private rise(sda: boolean) { if (this.mode === 'none') return; if (this.n < 8) { if (this.mode !== 'give') this.byte = ((this.byte << 1) | +sda) & 255; this.n++; } else { if (this.mode === 'give' && sda) this.mode = 'none'; this.n = 9; } }
  private fall() {
    if (this.mode === 'none') { this.low = false; return; }
    if (this.n === 8) {
      if (this.mode === 'give') { this.low = false; return; }
      if (this.mode === 'call') { if (this.byte >> 1 !== this.target.address) { this.mode = 'none'; return; } this.target.start(!!(this.byte & 1)); this.low = true; return; }
      this.low = this.target.send(this.byte); return;
    }
    if (this.n === 9) { if (this.mode === 'call') this.mode = this.byte & 1 ? 'give' : 'take'; this.n = 0; this.byte = 0; this.low = false; if (this.mode === 'give') this.out = this.target.recv(); }
    if (this.mode === 'give' && this.n < 8) this.low = !((this.out >> (7 - this.n)) & 1);
  }
}
