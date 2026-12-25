import { materials } from './devices';
import type { Row, RowKind } from './types';

interface Axis { name: string; label: string; f: (v: number[]) => number; /** ამ ღერძზე ნულზე გამავალ წრფეს ვცდით. */ line?: boolean }
export interface Kind { name: string; cols: [string, string, string]; x: Axis[]; y: Axis[]; group?: (v: number[]) => number; groupName?: (g: number) => string; /** რას გვეუბნება წრფის დახრილობა. */ meaning?: (slope: number, x: string, group: number) => string | undefined; cell?: (v: number, k: number) => string }
const power = (n: number, unit = 'cm'): Axis => (n === 1 ? { name: 'r', label: `r, ${unit}`, f: (v) => v[0] } : { name: `1/r${n === -1 ? '' : n === -2 ? '²' : '³'}`, label: `1/r${n === -1 ? '' : n === -2 ? '²' : '³'}, 1/${unit}${n === -1 ? '' : n === -2 ? '²' : '³'}`, f: (v) => v[0] ** n, line: true });
export const pipeName = (g: number) => `${materials[g % 10].name}${g >= 10 ? ', ჭრილით' : ''}`;
export const kinds: Record<RowKind, Kind> = {
  balance: { name: 'სასწორი', cols: ['r, cm', 'F, mN', 'q₁·q₂, nC²'], x: [power(1), power(-1), power(-2)], y: [{ name: 'F', label: 'F, mN', f: (v) => v[1] }], group: (v) => v[2], groupName: (g) => `q₁·q₂ = ${g} nC²`, meaning: (s, x, g) => (x === '1/r²' && g > 0 ? `წრფის დახრილობიდან k ≈ ${((s * 100) / g).toFixed(1)}·10⁹ N·m²/C².` : undefined) },
  sensor: { name: 'ელექტრული ველი', cols: ['r, cm', 'E, kV/m', 'V, kV'], x: [power(1), power(-1), power(-2)], y: [{ name: 'E', label: 'E, kV/m', f: (v) => v[1] }, { name: 'V', label: 'V, kV', f: (v) => v[2] }] },
  hall: { name: 'მაგნიტური ველი', cols: ['r, cm', 'B, µT', 'წყარო'], x: [power(1), power(-1), power(-2), power(-3)], y: [{ name: 'B', label: 'B, µT', f: (v) => v[1] }], group: (v) => v[2], groupName: (g) => (g ? 'სადენი' : 'მაგნიტი'), cell: (v, k) => (k === 2 ? (v ? 'სადენი' : 'მაგნიტი') : String(v)), meaning: (s, x, g) => (x === '1/r' && g ? `წრფის დახრილობა μ₀I/2π-ს უდრის, საიდანაც I ≈ ${(s / 20).toFixed(1)} A.` : undefined) },
  coil: { name: 'ინდუქცია', cols: ['v, cm/s', 'U, mV', 'ხვია'], x: [{ name: 'v', label: 'v, cm/s', f: (v) => v[0], line: true }], y: [{ name: 'U', label: 'U, mV', f: (v) => v[1] }], group: (v) => v[2], groupName: (g) => `${g} ხვია`, meaning: () => 'ძაბვის პიკი მაგნიტის სიჩქარის პროპორციულია.' },
  beam: { name: 'ელექტრონების კონა', cols: ['U, V', 'B, mT', 'r, cm'], x: [{ name: '(B·r)²', label: '(B·r)², mT²·cm²', f: (v) => (v[1] * v[2]) ** 2, line: true }], y: [{ name: '2U', label: '2U, V', f: (v) => 2 * v[0] }], meaning: (s) => `წრფის დახრილობა e/m-ს უდრის: e/m ≈ ${(s / 10).toFixed(2)}·10¹¹ C/kg.` },
  millikan: { name: 'ზეთის წვეთები', cols: ['U, V', 'v, µm/s', 'q, 10⁻¹⁹ C'], x: [], y: [{ name: 'q', label: 'q, 10⁻¹⁹ C', f: (v) => v[2] }] },
  pipe: { name: 'მაგნიტი მილში', cols: ['კედელი, mm', 't, s', 'მილი'], x: [{ name: 'd', label: 'კედლის სისქე, mm', f: (v) => v[0], line: true }], y: [{ name: 't', label: 't, s', f: (v) => v[1] }], group: (v) => v[2], groupName: pipeName, cell: (v, k) => (k === 2 ? pipeName(v) : String(v)), meaning: () => 'ვარდნის დრო კედლის სისქის პროპორციულია.' },
};
export const isKind = (k: unknown): k is RowKind => typeof k === 'string' && Object.hasOwn(kinds, k);
export const valuesOf = (rows: Row[], kind: RowKind) => rows.filter((r) => r.kind === kind).map((r) => r.values);
