import type { Reading } from './types';

/** 7-სეგმენტიანი ინდიკატორის სეგმენტები; ეს რიგი ყველგან ერთნაირია. */
export const SEGMENTS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'dp'] as const;
export type Segment = (typeof SEGMENTS)[number];
/** რომელ სეგმენტებს რთავს 74HC4511 0-დან 9-მდე ციფრისთვის. */
export const digits = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'cdefg', 'abc', 'abcdefg', 'abcfg'];
type P2 = [number, number];
/** სეგმენტების მრავალკუთხედები. w ციფრის სიგანეა, h ნახევარსიმაღლე, t სისქე; ცენტრი (0, 0)-შია, y ზემოთ იზრდება და ციფრი ოდნავ დახრილია. */
export function segmentShapes(w: number, h: number, t: number): { bars: Record<string, P2[]>; dot: P2 } {
  const g = t * 0.1, X = (w - t) / 2, k = 0.1, lean = (p: P2[]) => p.map(([x, y]): P2 => [x + y * k, y]);
  const flat = (y: number) => lean([[-X + g, y], [-X + t / 2 + g, y + t / 2], [X - t / 2 - g, y + t / 2], [X - g, y], [X - t / 2 - g, y - t / 2], [-X + t / 2 + g, y - t / 2]]);
  const tall = (x: number, a: number) => { const b = a + h; return lean([[x, a + g], [x + t / 2, a + t / 2 + g], [x + t / 2, b - t / 2 - g], [x, b - g], [x - t / 2, b - t / 2 - g], [x - t / 2, a + t / 2 + g]]); };
  return { bars: { a: flat(h), b: tall(X, 0), c: tall(X, -h), d: flat(-h), e: tall(-X, -h), f: tall(-X, 0), g: flat(0) }, dot: [w / 2 + t * 0.75 - h * k, -h] };
}
/** სეგმენტის დენი მისი მიმართულების მიუხედავად: საერთო ანოდის დროს დენი სეგმენტის ფეხიდან გამოდის. */
export const segmentCurrents = (r: Reading, anode: boolean) => SEGMENTS.map((s) => Math.max(0, (anode ? -1 : 1) * (r.i[s] ?? 0)));
/** ოთხციფრიანი ინდიკატორის ციფრების საერთო ფეხები მარცხნიდან მარჯვნივ. */
export const DIGITS = ['D1', 'D2', 'D3', 'D4'] as const;
/** ოთხციფრიანი ინდიკატორის 32 სეგმენტის დენი, ციფრ-ციფრ. სეგმენტის ფეხი ოთხივე ციფრისთვის საერთოა, ამიტომ მისი დენი ციფრებს ძაბვის მიხედვით ნაწილდება, როგორც პარალელურ დიოდებში. vt: დიოდის n·kT/q. */
export function digitCurrents(r: Reading, anode: boolean, vt: number): number[] {
  const k = anode ? -1 : 1, v = DIGITS.map((d) => k * (r.v[d] ?? 0)), low = Math.min(...v), w = v.map((x) => Math.exp((low - x) / vt)), sum = w.reduce((a, b) => a + b, 0);
  return w.flatMap((x) => SEGMENTS.map((s) => (Math.max(0, k * (r.i[s] ?? 0)) * x) / sum));
}
/** თვალი სიკაშკაშეს არაწრფივად აღიქვამს, ამიტომ ფესვი. */
export const shine = (i: number, max: number) => Math.min(1.3, Math.sqrt(Math.max(0, i) / max));
