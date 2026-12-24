/** სქემის გეომეტრია. ერთეული ბადის ბიჯია (2.54 mm), y ქვემოთ იზრდება. */
export type XY = [number, number];
/** სიმბოლოს მდებარეობა. mirror სიმბოლოს მარცხნიდან მარჯვნივ აბრუნებს, rot კი საათის ისრის საწინააღმდეგოდ. */
export interface Placed { x: number; y: number; rot: number; mirror?: boolean }

export const STEP = 2.54;
export const round = (v: number) => Math.round(v * 1e4) / 1e4 + 0;
/** სიმბოლოს წერტილი (mm, y ზემოთ) → ნახაზის წერტილი ბადის ბიჯებში. */
export function at(p: Placed, x: number, y: number): XY {
  let [a, b] = [(p.mirror ? -x : x) / STEP, -y / STEP];
  for (let r = 0; r < p.rot; r += 90) [a, b] = [b, -a];
  return [Math.round((p.x + a) * 1000) / 1000 + 0, Math.round((p.y + b) * 1000) / 1000 + 0];
}
export const same = (a: XY, b: XY) => a[0] === b[0] && a[1] === b[1];
/** წერტილი მონაკვეთზე, ბოლოების ჩათვლით. */
export const inside = (a: XY, b: XY, p: XY) => (b[0] - a[0]) * (p[1] - a[1]) === (b[1] - a[1]) * (p[0] - a[0]) && Math.min(a[0], b[0]) <= p[0] && p[0] <= Math.max(a[0], b[0]) && Math.min(a[1], b[1]) <= p[1] && p[1] <= Math.max(a[1], b[1]);
/** შეერთების წერტილები: სადაც სამი ან მეტი გამტარი ხვდება. */
export function dots(pins: XY[], wires: XY[][]): XY[] {
  const ends = [...pins, ...wires.flatMap((w) => [w[0], w[w.length - 1]])], uniq = [...new Map(ends.map((p) => [p.join(), p])).values()];
  return uniq.filter((p) => pins.filter((q) => q.join() === p.join()).length + wires.reduce((s, w) => { let n = 0; const e = w[0].join() === p.join() || w[w.length - 1].join() === p.join(); for (let i = 1; i < w.length; i++) if (inside(w[i - 1], w[i], p)) { n = e ? 1 : 2; break; } return s + n; }, 0) >= 3);
}
