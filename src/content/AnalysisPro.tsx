import { impedance } from '../engine/impedance';
import type { Placed } from '../engine/circuit';
import { fft } from '../engine/fft';
import { eng } from '../model/library';
import { chance } from '../model/real';
import type { Params } from '../model/types';
import type { ChartProps } from '../ui/Chart';
import { Circuit } from '../engine/circuit';
import { chipDefs } from '../model/chips';
import { timer } from './FigDigital';

const SIM = '#0b6b4f', FORMULA = '#d9822b', BLUE = '#2463b5';
interface Result { chart: ChartProps; rows: [string, string][] }
const line = (n: number, f: (i: number) => number) => Array.from({ length: n }, (_, i) => f(i));

/** ძაბვის გამყოფის გამოსავალი: ყველაზე ცუდი შემთხვევა ტემპერატურასა და ტოლერანსზე დამოკიდებულებით. */
export function spreadLine(p: Params): Result {
  const x = line(41, (i) => i * 0.25), hi = (t: number) => { const k = t / 100; return (p.u * p.r2 * (1 + k)) / (p.r2 * (1 + k) + p.r1 * (1 - k)); }, lo = (t: number) => hi(-t), mid = hi(0);
  return { chart: { series: [{ name: 'უდიდესი', x, y: x.map(hi), color: '#c62f2f' }, { name: 'ნომინალური', x, y: x.map(() => mid), color: SIM, dashed: true }, { name: 'უმცირესი', x, y: x.map(lo), color: BLUE }], xLabel: 'რეზისტორების ტოლერანსი', yLabel: 'გამოსავალი ძაბვა', format: (v) => eng(v, 'V'), xFormat: (v) => `±${Number(v.toFixed(2))}%` }, rows: [['ნომინალური ძაბვა', eng(mid, 'V')], ...[1, 2, 5, 10].map((t): [string, string] => [`±${t}% რეზისტორებით`, `${lo(t).toFixed(3)} – ${hi(t).toFixed(3)} V`])] };
}
/** LC მეტრის ჩვენება სიხშირის მიხედვით: გამოთვლა კომპლექსური წინაღობით. */
export function lcRead(p: Params): Result {
  const x = line(61, (i) => 10 ** (1 + i / 12)), els = [{ k: 'C', a: 'a', b: 'b', c: p.c, esr: p.r, key: 'c', node: { a: 'x', b: '0' } }] as Placed[], z = (f: number) => Math.hypot(...impedance(els, 'x', '0', f)!), q = (f: number) => 1 / (2 * Math.PI * f * p.c * p.r);
  return { chart: { series: [{ name: 'სრული წინაღობა', x, y: x.map((f) => Math.log10(z(f))), color: SIM }, { name: 'იდეალური კონდენსატორი', x, y: x.map((f) => Math.log10(1 / (2 * Math.PI * f * p.c))), color: FORMULA, dashed: true }], xLabel: 'საზომი სიხშირე', yLabel: 'წინაღობა', xLog: true, yMin: Math.log10(z(1e6)) - 0.5, format: (v) => eng(10 ** v, 'Ω'), xFormat: (v) => eng(v, 'Hz') }, rows: [100, 1000, 10000, 100000].map((f) => [`${eng(f, 'Hz')}: |Z| და Q`, `${eng(z(f), 'Ω')}, ${Number(q(f).toPrecision(3))}`]) };
}
/** მართკუთხა სიგნალის სპექტრი შევსების კოეფიციენტის მიხედვით: FFT და ფორმულა. */
export function dutySpectrum(p: Params): Result {
  const N = 4096, d = p.d / 100, re = Float64Array.from({ length: N }, (_, i) => (i / N < d ? p.u : 0)), im = new Float64Array(N); fft(re, im); const n = line(16, (i) => i), a = n.map((k) => (Math.hypot(re[k], im[k]) / N) * (k ? 2 : 1)), f = n.map((k) => (k ? Math.abs((2 * p.u * Math.sin(Math.PI * k * d)) / (Math.PI * k)) : p.u * d));
  const comb = (y: number[], w: number) => ({ x: n.flatMap((k) => [k - w, k - w, k + w, k + w]), y: y.flatMap((v) => [0, v, v, 0]) });
  return { chart: { series: [{ name: 'FFT', ...comb(a, 0.18), color: SIM }, { name: 'ფორმულა', x: n, y: f, color: FORMULA, dashed: true }], xLabel: 'ჰარმონიკის ნომერი', yLabel: 'ამპლიტუდა', format: (v) => eng(v, 'V'), xFormat: (v) => String(Math.round(v)) }, rows: [['მუდმივი მდგენელი', eng(a[0], 'V')], ...[1, 2, 3, 5].map((k): [string, string] => [`${k}-ე ჰარმონიკა`.replace('1-ე', 'პირველი'), eng(a[k], 'V')])] };
}
/** RC ფილტრის ზღვრული სიხშირის განაწილება. */
export function cutoffs(p: Params): Result {
  const n = Math.round(p.n), g = (key: string) => { const z = Math.sqrt(-2 * Math.log(chance(`${key}a`))) * Math.cos(2 * Math.PI * chance(`${key}b`)); return Math.max(-1, Math.min(1, z / 3)); }, f0 = 1 / (2 * Math.PI * 1000 * 1e-6), f = line(n, (i) => f0 / ((1 + (p.r / 100) * g(`r${i}`)) * (1 + (p.c / 100) * g(`c${i}`)))), m = f.reduce((a, b) => a + b, 0) / n, s = Math.sqrt(f.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, n - 1)), w = Math.max(1, (4 * s) / 10), x: number[] = [], y: number[] = [];
  for (let a = m - 4 * s; a < m + 4 * s; a += w) { const c = f.filter((v) => v >= a && v < a + w).length; x.push(a, a, a + w, a + w); y.push(0, c, c, 0); }
  const e = Math.hypot(p.r, p.c) / 3;
  return { chart: { series: [{ name: 'ეგზემპლარები', x, y, color: SIM }], xLabel: 'ზღვრული სიხშირე', yLabel: 'რაოდენობა', format: (v) => String(Math.round(v)), xFormat: (v) => eng(v, 'Hz') }, rows: [['ნომინალური სიხშირე', eng(f0, 'Hz')], ['საშუალო', eng(m, 'Hz')], ['გადახრა σ', `${((s / m) * 100).toFixed(2)}%`], ['ფორმულით', `${e.toFixed(2)}%`], ['ყველაზე ცუდი შემთხვევა', `+${((1 / ((1 - p.r / 100) * (1 - p.c / 100)) - 1) * 100).toFixed(1)}%`]] };
}
/** 555 გენერატორი: ძრავის გამოთვლა და ფორმულა. */
export function timerRun(p: Params): Result {
  const q = timer(p.r1, p.r2, p.c), T = q.high + q.low, d = chipDefs.find((x) => x.id === 'ne555')!, gnd = (n: string) => (n === 'GND' ? '0' : n), c = new Circuit(), h = T / 400;
  c.setElements([{ k: 'V', a: 'a', b: 'b', v: 5, r: 0.01, key: 'v', node: { a: 'VCC', b: '0' } }, { k: 'R', a: 'a', b: 'b', r: p.r1, key: 'r1', node: { a: 'VCC', b: 'DIS' } }, { k: 'R', a: 'a', b: 'b', r: p.r2, key: 'r2', node: { a: 'DIS', b: 'THR' } }, { k: 'C', a: 'a', b: 'b', c: p.c, esr: 0.05, key: 'c', node: { a: 'THR', b: '0' } }, { k: 'R', a: 'a', b: 'b', r: 1, key: 'w', node: { a: 'THR', b: 'TRIG' } },
    ...d.elements({}, 0, 27).map((e, i) => ({ ...e, key: `u${i}`, node: e.k === 'G' ? Object.fromEntries(e.logic.nodes.map((n) => [n, gnd(n)])) : { a: gnd((e as { a: string }).a), b: gnd((e as { b: string }).b) } }))] as Placed[]);
  const t: number[] = [], u: number[] = [], o: number[] = [], ups: number[] = []; let was = 0; for (let k = 0; k < 1500; k++) { if (!c.step(h)) break; const x = c.voltage('OUT'); if (x > 2 && was < 2 && k > 2) ups.push(c.time); was = x; if (k % 3 === 0) { t.push(c.time); u.push(c.voltage('THR')); o.push(x); } }
  const f = ups.length > 1 ? (ups.length - 1) / (ups[ups.length - 1] - ups[0]) : 0;
  return { chart: { series: [{ name: 'კონდენსატორი', x: t, y: u, color: BLUE }, { name: 'გამოსავალი', x: t, y: o, color: SIM }], xLabel: 'დრო', yLabel: 'ძაბვა', format: (v) => eng(v, 'V'), xFormat: (v) => eng(v, 's'), mark: { y: 10 / 3, text: '2U/3' } }, rows: [['სიხშირე, სიმულაცია', eng(f, 'Hz')], ['სიხშირე, ფორმულა', eng(1 / T, 'Hz')], ['ჩართული დრო', eng(q.high, 's')], ['გამორთული დრო', eng(q.low, 's')], ['შევსების კოეფიციენტი', `${((q.high / T) * 100).toFixed(0)}%`]] };
}
