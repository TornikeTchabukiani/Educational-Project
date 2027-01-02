/** SG90 სერვოძრავა წრედის გარეთ: მართვის იმპულსს ზომავს და ღერძს საჭირო კუთხემდე აბრუნებს. */
/** 0° და 180° იმპულსის ხანგრძლივობა, s: Arduino-ს Servo ბიბლიოთეკის საზღვრები. */
export const SHORTEST = 544e-6, LONGEST = 2400e-6;
/** სიჩქარე უდატვირთოდ, °/წმ; მაქსიმალური მომენტი, კგ·სმ; გაჭედილი ძრავის დენი, A. ყველა 4,8 V-ზე. */
export const RATE = 600, STALL = 1.8, JAM = 0.65;
const V0 = 4.8, BAND = 3, TAU = 0.03, FADE = 0.06;
export const angleOf = (width: number) => Math.max(0, Math.min(180, ((width - SHORTEST) / (LONGEST - SHORTEST)) * 180));

export class Steer {
  /** ღერძის კუთხე, °; სიჩქარე, °/წმ; ძრავის დენი, A. */
  angle = 90; speed = 0; current = 0; /** ბოლო იმპულსი, s. */ width?: number;
  private target?: number; private rise?: number; private heard = -1; private live = false;
  /** ერთი ნაბიჯი: high მართვის ფეხის დონეა, t ნაბიჯის დასასრული, load დატვირთვის მომენტი (კგ·სმ), რომელიც კუთხეს ამცირებს. */
  run(high: boolean, t: number, h: number, volts: number, load: number) {
    this.live = this.live ? volts > 3.2 : volts > 3.6; if (!this.live) { this.rise = this.target = undefined; this.speed = this.current = 0; return; }
    if (high) this.rise ??= t - h; else if (this.rise !== undefined) { const w = t - h - this.rise; this.rise = undefined; if (w > 3e-4 && w < 3e-3) { this.width = w; this.target = angleOf(w); this.heard = t; } }
    if (t - this.heard > FADE) this.target = undefined;
    // სიგნალის გარეშე ძრავა გამორთულია და ღერძს გადაცემათა კოლოფი აკავებს
    const k = volts / V0; if (this.target === undefined) { this.speed = this.current = 0; return; }
    const u = Math.max(-1, Math.min(1, (this.target - this.angle) / BAND)), want = RATE * (u * k - load / STALL); this.speed += (want - this.speed) * (1 - Math.exp(-h / TAU)); const a = this.angle + this.speed * h; this.angle = Math.max(0, Math.min(180, a)); if (a !== this.angle) this.speed = 0;
    this.current = Math.min(k, Math.abs(u * k - this.speed / RATE)) * JAM + 0.1 * Math.min(1, Math.abs(this.speed) / RATE);
  }
}
