import { boardView, connections, onBoard, sheetView } from './connect';
import { defOf } from './library';
import type { Part, Project } from './types';

/** კომპონენტები, რომელთა ორი ფეხი ერთნაირია. */
export const SYMMETRIC = new Set(['resistor', 'photoresistor', 'thermistor', 'capacitor', 'inductor', 'speaker', 'lamp', 'switch', 'button']);
export interface Pair { /** დაფაზე დევს, სქემაზე არ არის. */ part: Part; /** სქემის იმავე ტიპის კომპონენტები, რომლებიც დაფაზე ჯერ არ დევს. */ options: Part[] }

/** დაფის რომელი კომპონენტი შეიძლება სქემის რომელიმე კომპონენტი იყოს. */
export function pairs(p: Project): Pair[] {
  const lost = p.parts.filter((q) => q.sch && !onBoard(q));
  return p.parts.filter((q) => onBoard(q) && !q.sch).map((part) => ({ part, options: lost.filter((x) => x.def === part.def).sort((a, b) => a.ref.localeCompare(b.ref, 'en', { numeric: true })) })).filter((q) => q.options.length);
}

/** დაფაზე მდგომი from და სქემაზე დახატული to ერთი კომპონენტი ხდება: ადგილი დაფიდან რჩება, სახელი და მნიშვნელობა კი სქემიდან. */
export function link(p: Project, from: string, to: string): Project {
  const a = p.parts.find((q) => q.uuid === from), b = p.parts.find((q) => q.uuid === to); if (!a || !b || a.def !== b.def || !onBoard(a) || a.sch || !b.sch || onBoard(b)) return p;
  const one: Part = { ...b, board: a.board, ...(a.at ? { at: a.at } : {}), ...(a.via ? { via: a.via } : {}), ...(a.control !== undefined ? { control: a.control } : {}) };
  return { ...p, parts: p.parts.filter((q) => q !== a).map((q) => (q === b ? one : q)), instruments: p.instruments.map((q) => (q.kind === 'scope' && q.channels.some((c) => c.part === from) ? { ...q, channels: q.channels.map((c) => (c.part === from ? { ...c, part: to } : c)) } : q)) };
}

/** რომელი კომპონენტები რომელ ფეხებით არის ერთმანეთთან შეერთებული. */
function joints(p: Project, con: ReturnType<typeof connections>, parts: Part[]) {
  const pins = parts.map((q) => defOf(q.def).pins.map((d) => [SYMMETRIC.has(q.def) ? '*' : d.id, con.netOfPin(q.uuid, d.id)] as const));
  return pins.map((a) => pins.map((b) => { const m = new Map<string, number>(); for (const [x, n] of a) for (const [y, k] of b) if (n === k) m.set(`${x}-${y}`, (m.get(`${x}-${y}`) ?? 0) + 1); return m; }));
}
const apart = (a: Map<string, number>, b: Map<string, number>) => { let n = 0; for (const k of new Set([...a.keys(), ...b.keys()])) n += Math.abs((a.get(k) ?? 0) - (b.get(k) ?? 0)); return n; };

/** კომპონენტის ნიშანი წრედში: რომელ კომპონენტებთან, რომელი ფეხებით და რამდენიმე ნაბიჯში როგორ არის დაკავშირებული. ერთნაირი ნიშნის მქონე კომპონენტები ერთსა და იმავე ადგილზე დგას. */
function marks(parts: Part[], j: ReturnType<typeof joints>) {
  const ids = (x: string[], m: Map<string, number>) => x.map((q) => { if (!m.has(q)) m.set(q, m.size); return String(m.get(q)); });
  return (shared: Map<string, number>) => { let now = ids(parts.map((q) => q.def), shared); for (let n = 0; n < 5; n++) now = ids(parts.map((_, i) => `${n}|${now[i]}|${parts.map((_, k) => (k === i || !j[i][k].size ? '' : `${now[k]}:${[...j[i][k]].map(([a, b]) => `${a}${b}`).sort()}`)).filter(Boolean).sort().join(';')}`), shared); return now; };
}

/**
 * შესაბამისობის პოვნა: ყველა განაწილებიდან ის აირჩევა, რომლისთვისაც დაფის შეერთებები სქემისას ყველაზე კარგად ემთხვევა.
 * აბრუნებს წყვილებს [დაფის კომპონენტი, სქემის კომპონენტი]. თავად წრედს არ ცვლის.
 */
export function match(p: Project): [string, string][] {
  const free = pairs(p).map((q) => q.part), fixed = p.parts.filter((q) => q.sch && onBoard(q)), lost = p.parts.filter((q) => q.sch && !onBoard(q)); if (!free.length) return [];
  const B = [...fixed, ...free], S = [...fixed, ...lost], b = joints(p, connections(boardView(p)), B), s = joints(p, connections(sheetView(p)), S), F = fixed.length;
  const shared = new Map<string, number>(), mb = marks(B, b)(shared), ms = marks(S, s)(shared), alike = (i: number, k: number) => (mb[i] === ms[k] ? 0 : 1);
  const worth = (i: number, k: number) => Object.keys(B[i].params).filter((x) => B[i].params[x] !== S[k].params[x]).length * 2;
  const cost = (to: number[]) => { let n = 0; for (let i = 0; i < B.length; i++) { if (to[i] < 0) continue; if (i >= F) n += worth(i, to[i]); for (let j = 0; j < i; j++) if (to[j] >= 0) n += apart(b[i][j], s[to[i]][to[j]]); } return n; };
  let seed = 7; const dice = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let best: number[] | undefined, top = Infinity;
  for (let round = 0; round < 24 && top > 0; round++) {
    const to = B.map((_, i) => (i < F ? i : -1)), pool = S.map((_, k) => k).filter((k) => k >= F);
    for (const i of B.map((_, k) => k).filter((k) => k >= F).sort(() => dice() - 0.5)) { const ok = pool.filter((k) => S[k].def === B[i].def).sort((x, y) => (round % 2 ? dice() - 0.5 : alike(i, x) - alike(i, y) || (round ? dice() - 0.5 : worth(i, x) - worth(i, y)))); if (ok.length) { to[i] = ok[0]; pool.splice(pool.indexOf(ok[0]), 1); } }
    let now = cost(to);
    for (let go = true; go;) {
      go = false;
      for (let i = F; i < B.length; i++) {
        for (let j = F; j < i; j++) { if (B[i].def !== B[j].def || to[i] === to[j]) continue; [to[i], to[j]] = [to[j], to[i]]; const c = cost(to); if (c < now) { now = c; go = true; } else [to[i], to[j]] = [to[j], to[i]]; }
        for (const k of [...pool]) { if (S[k].def !== B[i].def) continue; const was = to[i]; to[i] = k; const c = cost(to); if (c < now) { now = c; go = true; pool.splice(pool.indexOf(k), 1); if (was >= 0) pool.push(was); } else to[i] = was; }
      }
    }
    if (now < top) { top = now; best = [...to]; }
  }
  return best!.flatMap((k, i): [string, string][] => (i >= F && k >= 0 ? [[B[i].uuid, S[k].uuid]] : []));
}
