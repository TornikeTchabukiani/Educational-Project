import { clampPin } from '../engine/simulation';
import type { Connections } from '../model/connect';
import { defOf } from '../model/library';
import type { Project } from '../model/types';
import type { Run } from './engine';

/** მრუდი: ნამდვილი ან კომპლექსური მნიშვნელობები და განზომილება [ვოლტის ხარისხი, ამპერის ხარისხი]. */
export interface Curve { re: number[]; im?: number[]; dim: [number, number] | undefined }
export interface Context { run: Run; project: Project; con: Connections }

const units: Record<string, string> = { '1,0': 'V', '0,1': 'A', '1,1': 'W', '1,-1': 'Ω', '-1,1': 'S', '0,0': '' };
export const unitOf = (c: Curve) => (c.dim ? units[c.dim.join()] ?? '' : '');
const SUFFIX: Record<string, number> = { t: 1e12, g: 1e9, meg: 1e6, k: 1e3, m: 1e-3, u: 1e-6, µ: 1e-6, n: 1e-9, p: 1e-12, f: 1e-15, '': 1 };

/** ანგარიშობს გამოსახულებას: V(out), V(a,b), I(R1), I(Q1:B), P(R1), + − * /, abs, sqrt, db, ph, ln, log10, exp. */
export function evaluate(text: string, c: Context): Curve {
  const n = c.run.re.values().next().value?.length ?? 1, tokens = text.match(/\d*\.?\d+(?:e[-+]?\d+)?[a-zµ]*|[A-Za-z_][\w]*(?::[\w+-]+)?|[-+*/(),]|\S/giu) ?? [];
  let i = 0; const bad = (why: string): never => { throw new Error(why); }, eat = (t: string) => { if (tokens[i] !== t) bad(`გამოსახულებაში აკლია „${t}“.`); i++; };
  const fill = (v: number): Curve => ({ re: new Array(n).fill(v), dim: [0, 0] });
  const net = (name: string): Curve => {
    if (/^(0|gnd)$/i.test(name)) return { ...fill(0), dim: [1, 0] };
    const k = `v(${name.toLowerCase()})`, re = c.run.re.get(k); if (!re) return bad(`კვანძი „${name}“ სქემაზე არ არის.`);
    return { re, im: c.run.im?.get(k), dim: [1, 0] };
  };
  const vec = (k: string): Curve => { const re = c.run.re.get(k); return re ? { re, im: c.run.im?.get(k), dim: [0, 1] } : bad('ეს დენი შედეგებში არ არის.'); };
  const map2 = (a: Curve, b: Curve, f: (ar: number, ai: number, br: number, bi: number) => [number, number], dim: Curve['dim']): Curve => {
    const re = new Array<number>(n), im = new Array<number>(n), cx = !!(a.im || b.im); for (let k = 0; k < n; k++) { const [x, y] = f(a.re[k], a.im?.[k] ?? 0, b.re[k], b.im?.[k] ?? 0); re[k] = x; im[k] = y; } return cx ? { re, im, dim } : { re, dim };
  };
  const add = (a: Curve, b: Curve, s: number) => map2(a, b, (p, q, r, t) => [p + s * r, q + s * t], a.dim && b.dim && a.dim.join() === b.dim.join() ? a.dim : a.dim?.join() === '0,0' ? b.dim : b.dim?.join() === '0,0' ? a.dim : undefined);
  const mul = (a: Curve, b: Curve) => map2(a, b, (p, q, r, t) => [p * r - q * t, p * t + q * r], a.dim && b.dim ? [a.dim[0] + b.dim[0], a.dim[1] + b.dim[1]] : undefined);
  const div = (a: Curve, b: Curve) => map2(a, b, (p, q, r, t) => { const d = r * r + t * t; return [(p * r + q * t) / d, (q * r - p * t) / d]; }, a.dim && b.dim ? [a.dim[0] - b.dim[0], a.dim[1] - b.dim[1]] : undefined);
  const partOf = (ref: string) => c.project.parts.find((q) => q.ref.toLowerCase() === ref.toLowerCase());
  const into = (ref: string, pin?: string): Curve => {
    const meter = /^a(\d+)$/i.exec(ref); if (meter && !partOf(ref)) return vec(`i(va${meter[1]})`);
    const part = partOf(ref) ?? bad(`კომპონენტი „${ref}“ სქემაზე არ არის.`), pins = defOf(part.def).pins, want = pin ?? clampPin(part), k = pins.findIndex((q) => q.id.toLowerCase() === want.toLowerCase());
    if (k < 0) return bad(`${part.ref}: ფეხი „${pin}“ არ არსებობს.`);
    if (k < pins.length - 1) return vec(`i(vs_${part.ref.toLowerCase()}_${k})`);
    let s: Curve = { ...fill(0), dim: [0, 1] }; for (let j = 0; j < k; j++) s = add(s, vec(`i(vs_${part.ref.toLowerCase()}_${j})`), -1); return s;
  };
  const real = (a: Curve, f: (r: number, m: number) => number, dim: Curve['dim']): Curve => ({ re: a.re.map((x, k) => f(x, a.im?.[k] ?? 0)), dim });
  const functions: Record<string, (a: Curve) => Curve> = {
    abs: (a) => real(a, Math.hypot, a.dim), db: (a) => real(a, (x, y) => 20 * Math.log10(Math.hypot(x, y)), [0, 0]), ph: (a) => real(a, (x, y) => (Math.atan2(y, x) * 180) / Math.PI, [0, 0]),
    sqrt: (a) => real(a, (x, y) => Math.sqrt(y ? Math.hypot(x, y) : x), undefined), ln: (a) => real(a, (x, y) => Math.log(Math.hypot(x, y)), [0, 0]), log10: (a) => real(a, (x, y) => Math.log10(Math.hypot(x, y)), [0, 0]), exp: (a) => real(a, Math.exp, [0, 0]),
  };
  const name = () => { let s = ''; while (i < tokens.length && tokens[i] !== ')' && tokens[i] !== ',') s += tokens[i++]; return s || bad('ფრჩხილებში სახელი აკლია.'); };
  const primary = (): Curve => {
    const t = tokens[i++]; if (t === undefined) return bad('გამოსახულება დაუსრულებელია.');
    if (t === '(') { const v = sum(); eat(')'); return v; }
    if (t === '-') return add(fill(0), primary(), -1);
    if (t === '+') return primary();
    const num = /^(\d*\.?\d+(?:e[-+]?\d+)?)([a-zµ]*)$/iu.exec(t); if (num) { const s = num[2].toLowerCase(), k = /^meg/.test(s) ? 'meg' : s[0] ?? ''; return fill(+num[1] * (SUFFIX[k] ?? 1)); }
    const f = t.toLowerCase();
    if (f === 'time' && c.run.xKind === 'time') return { re: c.run.x!, dim: undefined };
    if (tokens[i] !== '(') return bad(`„${t}“ ვერ გავიგე. მაგალითი: V(OUT)-V(IN) ან I(R1).`);
    i++;
    if (f === 'v') { const a = net(name()); if (tokens[i] === ',') { i++; const b = net(name()); eat(')'); return add(a, b, -1); } eat(')'); return a; }
    if (f === 'i') { const [ref, pin] = name().split(':'); eat(')'); return into(ref, pin); }
    if (f === 'p') { const ref = name(), part = partOf(ref) ?? bad(`კომპონენტი „${ref}“ სქემაზე არ არის.`); eat(')'); if (c.run.im) bad('სიმძლავრე სიხშირულ ანალიზში არ ითვლება.'); return defOf(part.def).pins.reduce<Curve>((s, q) => add(s, mul(net(c.con.netOfPin(part.uuid, q.id)), into(ref, q.id)), 1), { ...fill(0), dim: [1, 1] }); }
    if (functions[f]) { const a = sum(); eat(')'); return functions[f](a); }
    return bad(`ფუნქცია „${t}“ არ არსებობს.`);
  };
  const product = (): Curve => { let a = primary(); while (tokens[i] === '*' || tokens[i] === '/') { const f = tokens[i++] === '*' ? mul : div; a = f(a, primary()); } return a; };
  const sum = (): Curve => { let a = product(); while (tokens[i] === '+' || tokens[i] === '-') { const s = tokens[i++] === '+' ? 1 : -1; a = add(a, product(), s); } return a; };
  const out = sum(); if (i < tokens.length) bad(`ზედმეტი სიმბოლო „${tokens[i]}“.`); return out;
}
/** "1k 2.2k 4.7k" → რიცხვები. */
export function parseList(text: string): number[] {
  return text.split(/[\s,;]+/).filter(Boolean).map((t) => { const m = /^([-+]?\d*\.?\d+(?:e[-+]?\d+)?)(meg|[tgkmunpµ]?)[a-zΩ]*$/iu.exec(t); if (!m) throw new Error(`„${t}“ რიცხვი არ არის.`); return Number((+m[1] * (m[2] === 'M' ? 1e6 : SUFFIX[m[2].toLowerCase()] ?? 1)).toPrecision(12)); });
}
