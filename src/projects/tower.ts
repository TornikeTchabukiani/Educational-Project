/** წყალსადენი კოშკის ფიზიკა: ჭა, ტუმბო, ზედა ავზი, ონკანი, გადამღვრელი მილი და ჭიქა. სიმაღლე სანტიმეტრებშია, წყალი მილილიტრებში. */
import { BASE, DRY, level, RATE, TURN, type Garden } from './garden';

/** ზედა ავზის შიდა ფუძე, სმ², და გადამღვრელი მილის სიმაღლე ფსკერიდან. */
export const AREA = 104, PORT = 8.8;
/** სენსორის პირის სიმაღლე ავზის ფსკერიდან. */
export const EYE = 13.6;
/** კოშკის თაროს სიმაღლე მაგიდიდან. */
export const STAND = 16.6;
/** ჭიქის ფუძე, სმ², და ტევადობა. */
export const GLASS = 41.8, CUP = 360;
/** ონკანის ნახვრეტი ფსკერიდან ამ სიმაღლეზეა; ხარჯი წყლის სიმაღლის ფესვის პროპორციულია, მლ/წმ. */
export const TAP = 1.2, DRAW = 1.42;
/** ტუმბოს ხარჯი ნულოვან სიმაღლეზე (3,7 V) და უდიდესი სიმაღლე 5 V-ზე. */
const FREE = RATE + 3, HEAD = 110;
/** მილის ბოლოს სიმაღლე ზედა ავზში: წყლის ზემოთ და წყალში ჩაშვებული. */
export const ABOVE = 10, UNDER = 3;

export interface Tower { /** წყალი ზედა ავზში. */ up: number; cup: number; /** ონკანიდან, გადამღვრელი მილიდან და სიფონით უკან წასული ნაკადი, მლ/წმ. */ tap: number; over: number; back: number; /** სულ ატანილი და დახარჯული წყალი. */ lifted: number; drawn: number }
export const full = (): Tower => ({ up: 6.4 * AREA, cup: 60, tap: 0, over: 0, back: 0, lifted: 0, drawn: 0 });
export const height = (w: Tower) => w.up / AREA;
/** ტუმბოს ხარჯი, როცა წყალი h სანტიმეტრზე უნდა ავიდეს; spin ბრუნვაა 5 V-ის წილად. */
export const lift = (spin: number, h: number) => (spin <= 0.12 ? 0 : ((FREE * (spin - 0.12)) / (TURN - 0.12)) * Math.max(0, 1 - Math.max(0, h) / (HEAD * spin * spin)));
/** ონკანის ხარჯი ტორიჩელის ფორმულით. */
export const draw = (open: number, cm: number) => open * DRAW * Math.sqrt(Math.max(0, cm - TAP));

export interface Layout {
  /** ტუმბო წყალშია. */ wet: boolean; kink: boolean; /** სად მთავრდება ტუმბოს მილი. */ end: 'upper' | 'tank' | 'table' | 'none'; /** მილის ბოლო ზედა ავზის წყალშია ჩაშვებული. */ dip: boolean;
  /** ზედა ავზის ფსკერის სიმაღლე მაგიდიდან. undefined: ავზი მაგიდაზე არ დგას. */ floor?: number; tap: number; /** რა დგას ონკანისა და გადამღვრელი მილის ქვეშ. */ spout: 'cup' | 'tank' | 'table'; port: 'tank' | 'table';
}
/** ერთი ნაბიჯი, dt წამი. აბრუნებს, საიდან დაიღვარა წყალი მაგიდაზე. */
export function flow(w: Tower, g: Garden, dt: number, spin: number, q: Layout): 'hose' | 'tap' | 'port' | 'cup' | undefined {
  let lost: ReturnType<typeof flow>; const spill = (ml: number, from: NonNullable<typeof lost>) => { if (ml > 1e-9) { g.spilt += ml; lost = from; } };
  const low = level(g) + 0.2, wet = q.wet && level(g) > DRY, floor = q.floor ?? 0, high = floor + height(w), inside = q.end === 'upper' && q.dip && height(w) > UNDER, out = q.end === 'upper' ? (inside ? high : floor + (q.dip ? UNDER : ABOVE)) : q.end === 'tank' ? 11 : 0.4, peak = Math.max(out, q.end === 'upper' ? floor + 14 : 12), open = q.end !== 'none' && !q.kink, primed = g.hose >= 1;
  const push = open && wet ? lift(spin, (primed ? out : peak) - low) : 0, fall = open && primed && q.wet && push < 0.5 ? (q.end === 'table' && wet ? low - out : inside ? out - low : 0) : 0, siphon = fall > 0 ? 2.6 * Math.sqrt(fall) : 0;
  g.rest = spin > 0.2 ? 0 : g.rest + dt; w.back = inside && siphon ? siphon : 0;
  if (w.back) { const ml = Math.min(w.up - UNDER * AREA, siphon * dt); w.up -= ml; g.tank += ml; g.flow = 0; }
  else { const ml = Math.min(g.tank, Math.max(push, siphon) * dt); g.flow = dt > 0 ? ml / dt : 0; if (primed) { g.tank -= ml; if (q.end === 'tank') g.tank += ml; else { g.used += ml; if (q.end === 'upper') { w.up += ml; w.lifted += ml; } else spill(ml, 'hose'); } } }
  g.hose = Math.max(0, Math.min(1, g.hose + (push > 0.3 || siphon > 0.3 ? dt / 1.4 : -dt / 5)));
  // ონკანი
  const ml = q.floor === undefined ? 0 : Math.min(w.up, draw(q.tap, height(w)) * dt); w.up -= ml; w.drawn += ml; w.tap = dt > 0 ? ml / dt : 0; if (q.spout === 'cup') { w.cup += ml; if (w.cup > CUP) { spill(w.cup - CUP, 'cup'); w.cup = CUP; } } else if (q.spout === 'tank') g.tank += ml; else spill(ml, 'tap');
  // გადამღვრელი მილი პროგრამისგან დამოუკიდებლად მუშაობს
  const extra = Math.min(Math.max(0, w.up - PORT * AREA), 40 * dt); w.up -= extra; w.over = dt > 0 ? extra / dt : 0; if (q.port === 'tank') g.tank += extra; else spill(extra, 'port');
  const brim = g.tank - 10.9 * BASE; if (brim > 0) { g.tank -= brim; spill(brim, 'port'); }
  g.spilt = Math.max(0, g.spilt - 1.2 * dt); return lost;
}
