import { defaults, defOf, elementsOf } from './library';
import type { Conditions, El, Params, Part } from './types';

/** SPICE-ის ნომინალური ტემპერატურა: მოდელების პარამეტრები ამ ტემპერატურას შეესაბამება. */
export const T0 = 27;
export const ideal: Conditions = { temp: T0, spread: false, seed: 1, contact: 0, drain: 0 };
/** Monte Carlo-ს განაწილება: თანაბარი ან ნორმალური, σ = ტოლერანსი / 3. */
export type Spread = 'flat' | 'gauss';
export const thermal = (t: number) => (1.380649e-23 * (t + 273.15)) / 1.602176634e-19;

/** ერთი და იმავე ტექსტისთვის ყოველთვის ერთი და იგივე შემთხვევითი რიცხვი 0-დან 1-მდე. */
export function chance(text: string): number {
  let h = 2166136261; for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h ^= h >>> 16; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16; return ((h >>> 0) + 0.5) / 4294967296;
}
function deviation(key: string, kind: Spread): number {
  if (kind === 'flat') return 2 * chance(key) - 1;
  // ±3σ-ს გარეთ მოხვედრილ ეგზემპლარს ქარხანა იწუნებს
  for (let k = 0; ; k++) { const z = Math.sqrt(-2 * Math.log(chance(`${key}a${k}`))) * Math.cos(2 * Math.PI * chance(`${key}b${k}`)); if (Math.abs(z) <= 3) return z / 3; }
}
/** კომპონენტის ნამდვილი პარამეტრები: ნომინალური მნიშვნელობა ტოლერანსის ფარგლებში იცვლება. */
export function actual(part: Part, c: Conditions = ideal, kind: Spread = 'gauss'): Params {
  const d = defOf(part.def), p = { ...defaults(d), ...part.params }; if (!c.spread) return p;
  const out = { ...p };
  for (const q of d.params) if (q.spread !== undefined) { const s = typeof q.spread === 'string' ? p[q.spread] : q.spread; out[q.key] = p[q.key] * (1 + (s / 100) * deviation(`${c.seed}:${part.uuid}:${q.key}`, kind)); }
  return out;
}

/** ნახევარგამტარის პარამეტრები t ტემპერატურაზე, SPICE-ის ფორმულებით. */
export function warm(e: El, t: number): El {
  if (t === T0) return e;
  const k = (t + 273.15) / (T0 + 273.15), is = (x: number, eg: number, n: number) => x * k ** (3 / n) * Math.exp(((k - 1) * eg) / (n * thermal(t)));
  if (e.k === 'D') return e.eg === 0 ? e : { ...e, is: is(e.is, e.eg ?? 1.11, e.n) };
  if (e.k === 'Q') return { ...e, is: is(e.is, 1.11, 1), bf: e.bf * k ** 1.5 };
  if (e.k === 'M') return { ...e, vto: e.vto - 2e-3 * (t - T0), kp: e.kp * k ** -1.5 };
  return e;
}
export interface State { relay?: number; broken?: boolean; /** დარჩენილი მუხტი, %. */ charge?: number; spread?: Spread }
/** კომპონენტის ელემენტები მოცემულ პირობებში. ორივე ძრავა მხოლოდ ამ სიას კითხულობს. */
export function elementsIn(part: Part, c: Conditions = ideal, s: State = {}): El[] {
  const p = actual(part, c, s.spread); if (s.charge !== undefined) p.soc = s.charge;
  const own = part.control ?? (part.def === 'thermistor' ? (c.temp === T0 ? undefined : c.temp) : undefined);
  return elementsOf(part.def, p, s.relay ?? own, s.broken, c.temp).map((e) => warm(e, c.temp));
}
