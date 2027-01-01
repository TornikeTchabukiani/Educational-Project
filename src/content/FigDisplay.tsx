import { digits, SEGMENTS, segmentShapes } from '../model/segments';
import { Figure, ink, type Pen } from '../ui/Figure';

/** რამდენ მილიწამს ანათებს ერთი ციფრი. */
export const TURNS = [500, 100, 25, 10, 2];
/** თვალი დაახლოებით ამდენი მილიწამის სინათლეს აერთიანებს. */
export const EYE = 40;
/** რა ნაწილი ანათებდა k ციფრი ბოლო EYE მილიწამში; t დროა, turn კი ერთი ციფრის ჯერი, ორივე მილიწამებში. */
export function seen(k: number, t: number, turn: number): number {
  const P = 4 * turn, upto = (x: number) => { const n = Math.floor(x / P), r = x - n * P - k * turn; return n * turn + Math.min(turn, Math.max(0, r)); };
  return (upto(t) - upto(t - EYE)) / EYE;
}
/** ერთი ციფრი კორპუსზე; on: სიკაშკაშე 0-დან 1-მდე. */
function digit(p: Pen, x: number, y: number, k: number, n: number, on: number) {
  const { bars, dot } = segmentShapes(4.9, 4.25, 0.95), at = ([a, b]: [number, number]): [number, number] => [x + a * k, y - b * k];
  for (const s of SEGMENTS.slice(0, 7)) { p.shape(bars[s].map(at), '#3b4043'); if (digits[n].includes(s) && on > 0.01) p.shape(bars[s].map(at), '#ff4333', Math.min(1, on)); }
  const [u, v] = at(dot); p.ball(u, v, 0.5 * k, '#3b4043');
}
export const TurnsFig = () => <Figure h={318} label="ციფრები რიგრიგობით ინთება, თვალი კი ოთხივეს ერთად ხედავს" knobs={[{ key: 'w', label: 'რამდენ ხანს ანათებს ერთი ციფრი', min: 0, max: 4, def: 0, options: TURNS.map((w) => `${w} მწმ`) }]}
  note={(v) => { const w = TURNS[v.w], f = 1000 / (4 * w); return `ოთხივე ციფრის ერთხელ ანთებას ${4 * w} მილიწამი სჭირდება, ანუ სურათი წამში ${f < 1 ? 'ნახევარჯერ' : `${f % 1 ? f.toFixed(1).replace('.', ',') : f}-ჯერ`} მეორდება. ${f < 15 ? 'ციფრები ცალ-ცალკე ჩანს.' : f < 50 ? 'სურათი ციმციმებს.' : 'ციმციმი აღარ ჩანს, ხოლო სიკაშკაშე ოთხჯერ მცირდება.'}`; }}
  draw={(p, t, v) => {
    const turn = TURNS[v.w], ms = t * 1000, now = Math.floor(ms / turn) % 4, slow = turn >= 100; p.rect(70, 12, 500, 138, '#1f2427', undefined, 8);
    for (let k = 0; k < 4; k++) digit(p, 130 + k * 124, 80, 12, [2, 0, 2, 7][k], turn >= 25 ? Math.sqrt(seen(k, ms, turn)) : 0.5);
    const x0 = 120, W = 500, span = 8 * turn, Y = (k: number) => 180 + k * 29; for (let k = 0; k < 4; k++) {
      const on = slow && k === now; p.text(`${k + 1}-${k ? 'ე' : 'ლი'}`.replace(/^([234])-ე$/, 'მე-$1'), 88, Y(k) + 8, { size: 14.5, bold: on, color: on ? '#b5382b' : ink.soft }); const pts: [number, number][] = [[x0, Y(k) + 16]];
      for (let c = 0; c < 2; c++) { const a = x0 + ((c * 4 + k) * turn * W) / span, b = a + (turn * W) / span; pts.push([a, Y(k) + 16], [a, Y(k)], [b, Y(k)], [b, Y(k) + 16]); } pts.push([x0 + W, Y(k) + 16]); p.curve(pts, { color: '#d2402f', w: 2.6 });
    }
    if (slow) { const x = x0 + ((ms % span) / span) * W; p.line(x, 172, x, 290, { color: ink.minus, w: 2, dash: [5, 5] }); } p.text(`${span} მილიწამი`, x0 + W / 2, 306, { size: 14 });
  }} />;
