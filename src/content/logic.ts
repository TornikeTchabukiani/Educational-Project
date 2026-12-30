/* ბულის ალგებრა რიცხვებით: ჭეშმარიტების ცხრილიდან უმარტივეს გამოსახულებამდე (ქვაინ-მაკკლასკის მეთოდი). */
export type Bit = 0 | 1;
/** ცხრილის უჯრა: 2 ნიშნავს, რომ პასუხს მნიშვნელობა არ აქვს. */
export type Cell = 0 | 1 | 2;
/** ნამრავლი: mask-ში ის ცვლადებია, რომლებიც ნამრავლში რჩება, value კი მათი მნიშვნელობაა. */
export interface Term { mask: number; value: number }
export const letters = 'ABCD';
/** გრეის კოდი: მეზობელი რიცხვები მხოლოდ ერთი ბიტით განსხვავდება. */
export const gray = (n: number) => n ^ (n >> 1);
export const ungray = (g: number) => { let n = 0; for (; g; g >>= 1) n ^= g; return n; };
export const count = (n: number) => { let k = 0; for (; n; n &= n - 1) k++; return k; };
export const covers = (t: Term, m: number) => (m & t.mask) === t.value;

/** ყველა უდიდესი ჯგუფი, რომელიც მხოლოდ 1-ებსა და უმნიშვნელო უჯრებს მოიცავს. */
export function primes(f: Cell[]): Term[] {
  let layer: Term[] = f.flatMap((v, m) => (v ? [{ mask: f.length - 1, value: m }] : [])); const out: Term[] = [], key = (t: Term) => `${t.mask}/${t.value}`;
  while (layer.length) {
    const next = new Map<string, Term>(), used = new Set<string>();
    layer.forEach((a, i) => layer.slice(i + 1).forEach((b) => { const d = a.value ^ b.value; if (a.mask !== b.mask || count(d) !== 1) return; used.add(key(a)).add(key(b)); const t = { mask: a.mask & ~d, value: a.value & ~d }; next.set(key(t), t); }));
    out.push(...layer.filter((t) => !used.has(key(t)))); layer = [...next.values()];
  }
  return out;
}
/** უმარტივესი ნამრავლების ჯამი: ჯერ ჯგუფების რაოდენობა მცირდება, შემდეგ ცვლადებისა. */
export function minimize(f: Cell[]): Term[] {
  const ones = f.flatMap((v, m) => (v === 1 ? [m] : [])), all = primes(f).filter((t) => ones.some((m) => covers(t, m))); let best: Term[] | undefined, cost = Infinity; const price = (l: Term[]) => l.length * 100 + l.reduce((s, t) => s + count(t.mask), 0);
  const go = (left: number[], took: Term[]) => { if (took.length * 100 >= cost) return; if (!left.length) { const c = price(took); if (c < cost) { cost = c; best = took; } return; } const m = left.reduce((a, b) => (all.filter((t) => covers(t, b)).length < all.filter((t) => covers(t, a)).length ? b : a)); for (const t of all) if (covers(t, m)) go(left.filter((x) => !covers(t, x)), [...took, t]); };
  go(ones, []); return (best ?? []).sort((a, b) => count(a.mask) - count(b.mask) || b.value - a.value);
}
/** ნამრავლი ფორმულად (LaTeX). */
export const product = (t: Term, n: number) => { const s = Array.from({ length: n }, (_, i) => { const bit = 1 << (n - 1 - i); return t.mask & bit ? (t.value & bit ? letters[i] : `\\overline{${letters[i]}}`) : ''; }).filter(Boolean).join('\\,'); return s || '1'; };
export const sum = (l: Term[], n: number) => (l.length ? l.map((t) => product(t, n)).join(' + ') : '0');
export const literals = (l: Term[]) => l.reduce((s, t) => s + count(t.mask), 0);

/** რვაბიტიანი რიცხვის წაკითხვა ნიშნით: უფროსი ბიტის წონა −128-ია. */
export const signed = (v: number, n = 8) => (v >> (n - 1) ? v - 2 ** n : v);
/** ათობითი რიცხვის ორზე გაყოფის ნაბიჯები: გასაყოფი, განაყოფი, ნაშთი. */
export const halves = (v: number): [number, number, number][] => { const l: [number, number, number][] = []; do { l.push([v, v >> 1, v & 1]); v >>= 1; } while (v); return l; };
/** ლოგიკური სერიები 5 V (LVC: 3.3 V) კვების დროს: შესავლისა და გამოსავლის გარანტირებული ზღვრები. */
export const families = [
  { name: '74LS (TTL)', vcc: 5, vil: 0.8, vih: 2, vol: 0.5, voh: 2.7 },
  { name: '74HC (CMOS)', vcc: 5, vil: 1.5, vih: 3.5, vol: 0.1, voh: 4.9 },
  { name: '74HCT (CMOS)', vcc: 5, vil: 0.8, vih: 2, vol: 0.1, voh: 4.9 },
  { name: '74LVC (3.3 V)', vcc: 3.3, vil: 0.8, vih: 2, vol: 0.2, voh: 3.1 },
];
/** ხმაურის მარაგი: რამდენით შეიძლება დამახინჯდეს სიგნალი გზაში. */
export const margins = (out: number, into: number) => ({ low: families[into].vil - families[out].vol, high: families[out].voh - families[into].vih });
