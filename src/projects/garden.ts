/** სარწყავი სისტემის ფიზიკა: მიწის სამი ადგილი საწვეთურების ქვეშ, მცენარეები, ავზი და მილი. */
export interface Spot { /** ტენიანობა, 0-დან 1-მდე. */ m: number; /** ზედაპირზე დაგროვილი წყალი, მლ. */ top: number; /** დარგულია თუ არა მცენარე. */ plant: boolean; /** მცენარის მდგომარეობა: 1 ჯანმრთელია, 0 დამჭკნარი. */ vigor: number; /** საწვეთურის ონკანი. */ open: boolean }
export interface Garden {
  spots: Spot[]; /** ავზში დარჩენილი წყალი, მლ. */ tank: number; /** მილის რა ნაწილია წყლით სავსე. */ hose: number; /** წყლის ნაკადი, მლ/წმ. */ flow: number;
  /** სენსორის ადგილი ყუთში (მმ, შუიდან) და ჩარჭობილია თუ არა. */ probe: { x: number; on: boolean };
  /** რა სიმაღლეზე რთავს ტივტივა, სმ. */ float: number; /** მაგიდაზე დაღვრილი წყალი, მლ. */ spilt: number; /** რამდენი წყალი გადაქაჩა ტუმბომ. */ used: number; /** გასული დრო, დღეებში. */ days: number; /** რამდენი წამია, რაც ტუმბო არ მუშაობს. */ rest: number; /** მილი გადაკეცილია. */ kink: boolean;
}
/** საწვეთურების ადგილი ყუთის შუიდან, მმ. */
export const SPOTS = [-74, 0, 74];
/** რამდენი წყალი სჭირდება ერთ ადგილს 0-დან 100 %-მდე, მლ. */
export const CAP = 170;
/** ავზი: ფუძე 13 × 9 სმ. */
export const BASE = 117, FULL = 1170;
/** ტუმბოს ხარჯი 18650 აკუმულატორით, მლ/წმ, და ბრუნვა, რომელზეც ის მიიღება (5 V-ის წილი). */
export const RATE = 14, TURN = 0.68;
/** წყლის დონე, რომლის ქვემოთაც ტუმბო ჰაერს იღებს, სმ. */
export const DRY = 1.5;
/** ზედაპირიდან მიწაში შეწოვის დრო, წმ. */
const SOAK = 3.5;
/** მილის ავსების დრო, წმ. */
const FILL = 1.1;
export type Sky = 'cloud' | 'sun' | 'heat';
/** რამდენი წყალი ორთქლდება ერთი ადგილიდან დღეში, მლ: შიშველი მიწიდან და მცენარის ფოთლებიდან. */
export const LOSS: Record<Sky, [soil: number, plant: number]> = { cloud: [4, 8], sun: [11, 22], heat: [22, 44] };

export const fresh = (): Garden => ({ spots: [0.42, 0.4, 0.44].map((m) => ({ m, top: 0, plant: true, vigor: 1, open: true })), tank: 1000, hose: 0, flow: 0, probe: { x: 30, on: true }, float: 5, spilt: 0, used: 0, days: 0, rest: 99, kink: false });
export const level = (g: Garden) => g.tank / BASE;
export const enough = (g: Garden) => level(g) >= g.float;
/** ტენიანობა ყუთის x წერტილში: საწვეთურებს შორის მიწა უფრო მშრალია. */
export function wetAt(g: Garden, x: number): number {
  let a = 0, b = 0; for (const [i, s] of g.spots.entries()) { const k = Math.exp(-(((x - SPOTS[i]) / 26) ** 2)); a += k * s.m; b += k; }
  const near = Math.min(...SPOTS.map((q) => Math.abs(q - x))); return (a / Math.max(b, 1e-9)) * (1 - 0.18 * Math.min(1, near / 37) ** 2);
}
/** რას გრძნობს სენსორი: ჰაერში ის სრულიად მშრალ მიწას აჩვენებს. */
export const sensed = (g: Garden) => (g.probe.on ? Math.min(1, wetAt(g, g.probe.x)) : 0);
/** ტენიანობა ამ სცენაში სენსორის დაკალიბრებული პროცენტია; სენსორის მოდელს კი წყლის წილი სჭირდება, რომელიც ჩვენებასთან მრუდითაა დაკავშირებული. */
export const gauge = (m: number) => -Math.log(1 - Math.min(0.9999, Math.max(0, m)) * (1 - Math.exp(-2.2))) / 2.2;
/** რამდენ წყალს აორთქლებს ბაღი დღეში, მლ. მშრალ მიწაში აორთქლება ნელდება. */
export const thirst = (s: Spot, sky: Sky) => (LOSS[sky][0] + (s.plant ? LOSS[sky][1] * (0.25 + 0.75 * s.vigor) : 0)) * Math.min(1, s.m / 0.3);

/** მორწყვა წამებში მთავრდება, გაშრობა კი დღეებში. ამიტომ, სანამ სისტემა რწყავს და წყალი მიწაში იწოვება, აჩქარებული დრო თითქმის ჩერდება. */
export const slow = (g: Garden) => g.rest < 7;

/** სად მიდის ტუმბოს წყალი. bed: წვეთოვანი მილი მიწის თავზეა; x: მილის ბოლოს ადგილი ყუთში. */
export interface Way { wet: boolean; to: 'line' | 'bed' | 'tank' | 'table' | 'none'; bed: boolean; x?: number }
const PLAIN: Way = { wet: true, to: 'line', bed: true };
/** ერთი ნაბიჯი: dt წამებში ტუმბოსა და წყლისთვის, days დღეებში მზისა და მცენარისთვის. spin: ტუმბოს ბრუნვა. */
export function step(g: Garden, dt: number, days: number, sky: Sky, spin: number, way: Way = PLAIN): void {
  g.rest = spin > 0.2 ? 0 : g.rest + dt; if (slow(g)) days *= 0.04;
  const line = way.to === 'line', open = g.kink || way.to === 'none' ? 0 : line ? g.spots.filter((s) => s.open).length : 3, wet = way.wet && level(g) > DRY, want = wet && open ? (RATE * Math.max(0, spin - 0.12)) / (TURN - 0.12) * [0, 0.55, 0.85, 1][open] : 0;
  const pushed = Math.min(g.tank, want * dt); g.tank -= pushed; g.flow = dt > 0 ? pushed / dt : 0;
  // მილი ჯერ ივსება; როცა ტუმბო დგას, წყალი საწვეთურებიდან ნელ-ნელა იცლება
  const was = g.hose; g.hose = Math.max(0, Math.min(1, g.hose + (want > 0.5 ? dt / FILL : -dt / 9)));
  const out = was >= 1 ? pushed : 0; if (out > 0) { if (way.to !== 'tank') g.used += out; if (way.to === 'tank') g.tank += out; else if (way.to === 'bed') pour(g, out, way.x); else if (line && way.bed) { for (const s of g.spots) if (s.open) s.top += out / open; } else g.spilt += out; } else g.tank += pushed;
  const flows = [0, 0, 0], gone = days;
  for (const [i, s] of g.spots.entries()) for (const j of [i - 1, i + 1]) { const q = g.spots[j]; if (q) flows[i] += (q.m - s.m) * (1 - Math.exp(-0.35 * gone)); }
  for (const [i, s] of g.spots.entries()) {
    const soak = s.top * (1 - Math.exp(-dt / SOAK)); s.top -= soak; s.m += soak / CAP + flows[i] / 2 - (thirst(s, sky) * gone) / CAP;
    if (s.m > 1) { g.spilt += (s.m - 1) * CAP; s.m = 1; } s.m = Math.max(0, s.m);
    if (s.plant) s.vigor = Math.max(0, Math.min(1, s.vigor + (s.m < 0.14 ? -1.1 * (1 - s.m / 0.14) : s.m > 0.94 ? -0.3 : 1.2) * gone));
  }
  g.spilt = Math.max(0, g.spilt - 60 * days); g.days += days;
}
/** მიწაზე დასხმული წყალი, მლ. x: სად ესხმება, მმ ყუთის შუიდან; მის გარეშე წყალი თანაბრად ნაწილდება. */
export function pour(g: Garden, ml: number, x?: number) { const k = SPOTS.map((s) => (x === undefined ? 1 : Math.exp(-(((x - s) / 45) ** 2)))), all = k.reduce((a, b) => a + b, 0); g.spots.forEach((s, i) => { s.top += (ml * k[i]) / all; }); }
/** როგორ გამოიყურება მცენარე. */
export const looks = (s: Spot) => (s.vigor > 0.75 ? 'ჯანმრთელია' : s.vigor > 0.4 ? 'ფოთლები ეშვება' : s.m > 0.8 ? 'ზედმეტმა წყალმა დააზიანა' : 'ჭკნება');
