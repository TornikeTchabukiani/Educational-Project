/** ბგერის სიჩქარე ჰაერში, მ/წმ; t ტემპერატურაა, °C. */
export const soundSpeed = (t: number) => 331.3 * Math.sqrt(1 + t / 273.15);
/** სენსორის საზღვრები, სმ. */
export const NEAR = 2, REACH = 400;
/** TRIG იმპულსის უმცირესი ხანგრძლივობა, დრო ECHO ფრონტამდე და ECHO იმპულსი, როცა ექო არ დაბრუნდა, s. */
const SHORT = 9e-6, DELAY = 4.5e-4, LOST = 0.038;

/** HC-SR04 წრედის გარეთ: TRIG ფეხს უყურებს და ECHO იმპულსს დროზე რთავს და თიშავს. */
export class Echo {
  /** ECHO ფეხის დონე. */
  out = false; /** მომავალი ფრონტები. */ private next: { t: number; to: boolean }[] = []; private since?: number; private live = false;
  /** ბოლო გაზომვა: როდის წავიდა ბგერა და რამდენ ხანს იარა. */
  last?: { t: number; width: number };
  /** ამ დროს ECHO ფეხი უნდა გადაირთოს. */
  get due() { return this.next[0]?.t; }
  /** კვება გაითიშა ან დაბრუნდა. პასუხი true, თუ გამოსავალი შეიცვალა. */
  power(on: boolean): boolean { if (on === this.live) return false; this.live = on; this.next = []; this.since = undefined; const was = this.out; this.out = false; return was; }
  /** TRIG ფეხის დონე t მომენტში. cm: მანძილი საგნამდე; temp: ჰაერის ტემპერატურა; jitter: რეალური სენსორის ცდომილება, s. */
  trigger(high: boolean, t: number, cm: number, temp: number, jitter = 0) {
    if (!this.live) return; if (high) { this.since ??= t; return; } const from = this.since; this.since = undefined; if (from === undefined || t - from < SHORT || this.next.length) return;
    const width = cm < NEAR || cm > REACH ? LOST : Math.max(1e-4, (2 * cm) / 100 / soundSpeed(temp) + jitter); this.next = [{ t: t + DELAY, to: true }, { t: t + DELAY + width, to: false }]; this.last = { t, width };
  }
  /** t მომენტამდე დაგროვილი ფრონტები. პასუხი true, თუ გამოსავალი შეიცვალა. */
  run(t: number): boolean { let moved = false; while (this.next.length && this.next[0].t <= t + 1e-9) { this.out = this.next.shift()!.to; moved = true; } return moved; }
}
