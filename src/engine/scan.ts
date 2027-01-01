import type { LogicScan, LogicLead } from '../model/types';
import type { Trace } from './simulation';

/** ლოგიკური ანალიზატორი: ძაბვის ჩანაწერიდან ბიტები, ფრონტები და რიცხვები. */
export const LEADS = 8;
/** ეკრანის რა ნაწილი ჩანს გაშვების მომენტამდე. */
export const BEFORE = 0.15;
export interface Bits { /** ბიტი მონაკვეთის დასაწყისში. */ first: number; /** როდის იცვლება ბიტი. */ at: number[] }

const upper = (t: number[], x: number) => { let lo = 0, hi = t.length; while (lo < hi) { const m = (lo + hi) >> 1; if (t[m] <= x) lo = m + 1; else hi = m; } return lo; };

/** ზღვარზე მეტი ძაბვა 1-ია, ნაკლები კი 0. */
export function bitsOf(t: number[], y: number[], level: number, from: number, to: number): Bits {
  const start = Math.max(0, upper(t, from) - 1), end = upper(t, to), at: number[] = []; let was = y[start] > level ? 1 : 0; const first = was;
  for (let i = start + 1; i < end; i++) { const b = y[i] > level ? 1 : 0; if (b !== was) { at.push(t[i]); was = b; } }
  return { first, at };
}
export const bitAt = (b: Bits, x: number) => (b.first + upper(b.at, x)) % 2;

/** გაშვების ფრონტი [from, to] მონაკვეთში: პირველი ან ბოლო. */
export function edge(t: number[], y: number[], level: number, up: boolean, from: number, to: number, last = false): number | undefined {
  const a = Math.max(1, upper(t, from)), b = upper(t, to), hit = (i: number) => (up ? y[i - 1] <= level && y[i] > level : y[i - 1] > level && y[i] <= level);
  if (last) { for (let i = b - 1; i >= a; i--) if (hit(i)) return t[i]; } else for (let i = a; i < b; i++) if (hit(i)) return t[i];
  return undefined;
}

export interface Word { from: number; to: number; value: number }
/** რამდენიმე არხი ერთ რიცხვად; სიაში პირველი არხი უმცროსი ბიტია. */
export function words(list: Bits[], from: number, to: number): Word[] {
  const cuts = [...new Set(list.flatMap((b) => b.at))].filter((x) => x > from && x < to).sort((a, b) => a - b), out: Word[] = [];
  [from, ...cuts].forEach((a, i) => { const value = list.reduce((s, b, k) => s | (bitAt(b, a) << k), 0), end = cuts[i] ?? to, was = out.at(-1); if (was?.value === value) was.to = end; else out.push({ from: a, to: end, value }); });
  return out;
}
export const written = (value: number, bits: number, base: LogicScan['base']) => (base === 10 ? String(value) : base === 2 ? value.toString(2).padStart(bits, '0') : value.toString(16).toUpperCase().padStart(Math.ceil(bits / 4), '0'));

export const wired = (q: LogicScan): LogicLead[] => (q.black ? q.channels.filter((c) => c.red) : []);
/** ბოლო ფრონტი, რომელსაც სიჩუმე უძღვის: ასე სერიალური გადაცემა ეკრანზე ყოველთვის თავიდან ჩანს და არა შუიდან. */
export function opening(t: number[], y: number[], level: number, up: boolean, to: number, quiet: number): number | undefined {
  let found: number | undefined;
  for (let i = upper(t, to) - 1; i >= 1; i--) { const now = y[i] > level; if (now === y[i - 1] > level) continue; if (found !== undefined && found - t[i] >= quiet) return found; found = now === up ? t[i] : undefined; }
  return found !== undefined && found - t[0] >= quiet ? found : undefined;
}
/** ეკრანის მარცხენა კიდე გაშვებულ ჩანაწერში: ბოლო ფრონტი ეკრანის ერთსა და იმავე ადგილას დგას. */
export function follow(trace: Trace, q: LogicScan): { from: number; hit?: number } {
  const end = trace.t.at(-1) ?? 0, c = q.trigger < 0 ? undefined : wired(q).find((x) => x === q.channels[q.trigger]), y = c && trace.y.get(c.id);
  const hit = y && (opening(trace.t, y, q.level, q.edge === 'up', end - (1 - BEFORE) * q.span, q.span / 4) ?? edge(trace.t, y, q.level, q.edge === 'up', trace.t[0], end - (1 - BEFORE) * q.span, true));
  return hit === undefined ? { from: Math.max(0, end - q.span) } : { from: hit - BEFORE * q.span, hit };
}
