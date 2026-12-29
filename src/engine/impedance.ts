import { ideal, thermal } from '../model/real';
import type { Lcr, Project } from '../model/types';
import { build } from './build';
import { filamentR } from './filament';
import type { Placed } from './circuit';

type C = [number, number];
const div = ([a, b]: C, [c, d]: C): C => { const m = c * c + d * d; return [(a * c + b * d) / m, (b * c - a * d) / m]; };
/** ელემენტის გამტარობა f სიხშირეზე გამორთულ წრედში, მცირე სიგნალისთვის: [კვანძი, კვანძი, Y]. */
function admittance(e: Placed, w: number, vt: number): [string, string, C][] {
  const N = e.node;
  switch (e.k) {
    case 'R': case 'V': return [[N.a, N.b, [1 / e.r, 0]]];
    case 'F': return [[N.a, N.b, [1 / filamentR(e, e.ta), 0]]];
    case 'C': return [[N.a, N.b, div([1, 0], [e.esr, -1 / (w * e.c)])]];
    case 'L': return [[N.a, N.b, div([1, 0], [e.dcr, w * e.l])]];
    case 'D': return [[N.a, N.b, [e.is / (e.n * vt), 0]]];
    case 'Q': return [[N.b, N.e, [e.is / e.bf / vt, 0]], [N.b, N.c, [e.is / e.br / vt, 0]], [N.c, N.e, [e.is / vt, 0]]];
    case 'M': return e.vto < 0 ? [[N.d, N.s, [-e.kp * e.vto, 0]]] : [];
    case 'U': return [[N.o, N.vn, [1 / e.r, 0]]];
    case 'G': return e.logic.ties.map((t) => [N[t.a], N[t.b], [1e-10, 0]]);
  }
}
/** წინაღობა ორ კვანძს შორის: 1 A დენს ვუშვებთ და ძაბვას ვითვლით. */
export function impedance(els: Placed[], a: string, b: string, f: number, vt = 0.02585): C | undefined {
  const names = [...new Set(els.flatMap((e) => Object.values(e.node)))].filter((n) => n !== b), index = new Map(names.map((n, i) => [n, i])), n = names.length; if (!index.has(a)) return undefined;
  const re = names.map(() => new Float64Array(n + 1)), im = names.map(() => new Float64Array(n + 1)), add = (r: number, c: number, y: C) => { re[r][c] += y[0]; im[r][c] += y[1]; };
  names.forEach((_, i) => (re[i][i] = 1e-12));
  for (const e of els) for (const [p, q, y] of admittance(e, 2 * Math.PI * f, vt)) { const i = index.get(p), j = index.get(q); if (i !== undefined) add(i, i, y); if (j !== undefined) add(j, j, y); if (i !== undefined && j !== undefined && i !== j) { add(i, j, [-y[0], -y[1]]); add(j, i, [-y[0], -y[1]]); } else if (i !== undefined && i === j) { add(i, i, [-2 * y[0], -2 * y[1]]); } }
  re[index.get(a)!][n] = 1;
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.hypot(re[r][c], im[r][c]) > Math.hypot(re[p][c], im[p][c])) p = r;
    [re[p], re[c]] = [re[c], re[p]]; [im[p], im[c]] = [im[c], im[p]]; const d: C = [re[c][c], im[c][c]]; if (Math.hypot(...d) < 1e-300) return undefined;
    for (let r = 0; r < n; r++) { if (r === c || (!re[r][c] && !im[r][c])) continue; const [x, y] = div([re[r][c], im[r][c]], d); for (let k = c; k <= n; k++) { const u = re[c][k], v = im[c][k]; if (u || v) { re[r][k] -= x * u - y * v; im[r][k] -= x * v + y * u; } } }
  }
  const i = index.get(a)!; return div([re[i][n], im[i][n]], [re[i][i], im[i][i]]);
}
/** r: მიმდევრობითი წინაღობა (ESR ან მავთულის წინაღობა), q: ვარგისიანობა, z: სრული წინაღობის სიდიდე. */
export interface Measured { kind: 'L' | 'C' | 'R' | 'open'; value: number; r: number; q: number; z: number; angle: number }
/** LC მეტრის ჩვენება. შუპებს შორის ყველაფერი იზომება, რაც წრედშია, ამიტომ კომპონენტი ცალკე უნდა გაიზომოს. */
export function measureLC(p: Project, m: Lcr): Measured | undefined {
  if (!m.red || !m.black) return undefined;
  const { els, con } = build(p, { withoutSupply: true }), name = (h: string) => { const n = con.netOfHole(h); return n === 'GND' ? '0' : n; }, a = name(m.red), b = name(m.black);
  if (a === b) return { kind: 'R', value: 0, r: 0, q: 0, z: 0, angle: 0 };
  const w = 2 * Math.PI * m.f, Z = impedance(els, a, b, m.f, thermal((p.conditions ?? ideal).temp)); if (!Z) return { kind: 'open', value: Infinity, r: Infinity, q: 0, z: Infinity, angle: 0 };
  const z = Math.hypot(...Z), base = { r: Z[0], q: Math.abs(Z[1]) / Math.max(1e-12, Z[0]), z, angle: (Math.atan2(Z[1], Z[0]) * 180) / Math.PI };
  if (z > 1e9) return { kind: 'open', value: Infinity, ...base };
  const kind = m.as !== 'auto' ? m.as : Math.abs(Z[1]) < 0.02 * Math.abs(Z[0]) ? 'R' : Z[1] > 0 ? 'L' : 'C';
  return { kind, value: kind === 'L' ? Z[1] / w : kind === 'C' ? -1 / (w * Z[1]) : Z[0], ...base };
}
