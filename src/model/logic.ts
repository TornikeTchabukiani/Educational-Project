/**
 * ლოგიკური მიკროსქემის აღწერა. ცოცხალი სიმულაცია მას მოვლენებად ითვლის, SPICE-ის ნეტლისტი კი
 * იმავე გამოსახულებებს მართვად წყაროებად გარდაქმნის, ამიტომ ორივე ერთსა და იმავე მიკროსქემას აღწერს.
 */
export interface Sense {
  id: string;
  /** ძაბვა a-სა და b-ს შორის; rel: ზღვარი კვების ძაბვის ნაწილია და არა ვოლტი. */
  a: string; b: string; rel?: boolean;
  /** ჩაირთვება hi-ზე მაღლა, გამოირთვება lo-ზე დაბლა. */
  lo: number; hi: number;
}
/** მეხსიერება. clk: აღმავალი ფრონტი, en: გამჭვირვალობა; set და rst დაუყოვნებლივ მოქმედებს, rst უპირატესია. */
export interface Cell { q: string; d?: string; clk?: string; en?: string; set?: string; rst?: string }
/** გამოსავალი ორი გასაღებია: ერთი პლიუსთან (drop ვარდნით), მეორე მინუსთან. */
export interface Drive { pin: string; on: string; oe?: string; r: number; drop?: number; /** ღია კოლექტორი: მხოლოდ ქვედა გასაღები. */ open?: boolean }
/** ანალოგური გასაღები ორ ფეხს შორის. */
export interface Tie { a: string; b: string; on: string; r: number }
export interface Logic { vp: string; vn: string; /** ამაზე დაბალ კვებაზე მიკროსქემა არ მუშაობს. */ vmin: number; senses: Sense[]; sig: [string, string][]; cells: Cell[]; drives: Drive[]; ties: Tie[]; /** ყველა კვანძი, რომელსაც ელემენტი ეხება. */ nodes: string[] }

export type Ast = { o: 'v'; n: string } | { o: '0' | '1' } | { o: '!'; a: Ast } | { o: '&'; a: Ast; b: Ast } | { o: '|'; a: Ast; b: Ast } | { o: '^'; a: Ast; b: Ast };
const cache = new Map<string, Ast>();
/** "!(A&B)|C" → ხე. პრიორიტეტი: !, &, ^, |. */
export function parse(text: string): Ast {
  const hit = cache.get(text); if (hit) return hit;
  const t = text.match(/\w+|[!&|^()]/g) ?? []; let i = 0;
  const unary = (): Ast => {
    const x = t[i++]; if (x === '!') return { o: '!', a: unary() };
    if (x === '(') { const e = or(); if (t[i++] !== ')') throw new Error(`ფრჩხილი: ${text}`); return e; }
    if (x === undefined || !/^\w+$/.test(x)) throw new Error(`გამოსახულება: ${text}`);
    return x === '0' || x === '1' ? { o: x } : { o: 'v', n: x };
  };
  const chain = (op: '&' | '|' | '^', next: () => Ast) => (): Ast => { let a = next(); while (t[i] === op) { i++; a = { o: op, a, b: next() } as Ast; } return a; };
  const and = chain('&', unary), xor = chain('^', and), or = chain('|', xor);
  const e = or(); if (i < t.length) throw new Error(`გამოსახულება: ${text}`);
  cache.set(text, e); return e;
}
export const names = (e: Ast): string[] => ('n' in e ? [e.n] : 'b' in e ? [...names(e.a), ...names(e.b)] : 'a' in e ? names(e.a) : []);
export function truth(e: Ast, get: (n: string) => boolean): boolean {
  switch (e.o) { case 'v': return get(e.n); case '0': return false; case '1': return true; case '!': return !truth(e.a, get); case '&': return truth(e.a, get) && truth(e.b, get); case '|': return truth(e.a, get) || truth(e.b, get); default: return truth(e.a, get) !== truth(e.b, get); }
}

/** მიკროსქემის მიმდინარე მდგომარეობა. drives: 1 მაღალი, 0 დაბალი, −1 გათიშული. */
export interface Memory { on: boolean; sense: Record<string, boolean>; val: Record<string, boolean>; clk: Record<string, boolean>; drives: number[]; ties: boolean[] }
export const blank = (g: Logic): Memory => ({ on: false, sense: {}, val: {}, clk: {}, drives: g.drives.map(() => -1), ties: g.ties.map(() => false) });

type Volt = (node: string) => number;
const level = (s: Sense, g: Logic, v: Volt) => { const x = v(s.a) - v(s.b); return s.rel ? x / Math.max(0.1, v(g.vp) - v(g.vn)) : x; };
/** რამდენად ახლოა ყოველი შესავალი გადართვასთან: დადებითი რიცხვი გადართვას ნიშნავს. */
export function margins(g: Logic, m: Memory, v: Volt): number[] {
  const u = v(g.vp) - v(g.vn), out = [m.on ? g.vmin * 0.95 - u : u - g.vmin];
  if (m.on) for (const s of g.senses) { const x = level(s, g, v); out.push(m.sense[s.id] ? s.lo - x : x - s.hi); } else for (const _ of g.senses) out.push(-1);
  return out;
}
/** ახალი მდგომარეობა ძაბვების მიხედვით; true, თუ რომელიმე გამოსავალი შეიცვალა. single: მხოლოდ ერთი გამოსავალი იცვლება, ამიტომ ორი ერთმანეთზე შეკრული ელემენტი უსასრულოდ აღარ ირხევა. */
export function update(g: Logic, m: Memory, v: Volt, single = false): boolean {
  const u = v(g.vp) - v(g.vn), was = m.on; m.on = m.on ? u >= g.vmin * 0.95 : u > g.vmin;
  if (m.on) {
    for (const s of g.senses) { const x = level(s, g, v); m.sense[s.id] = m.sense[s.id] ? x >= s.lo : x > s.hi; }
    const get = (n: string) => m.sense[n] ?? m.val[n] ?? false, is = (t?: string) => !!t && truth(parse(t), get);
    for (let k = 0; k < 64; k++) {
      let moved = false;
      for (const [n, e] of g.sig) { const x = truth(parse(e), get); if (x !== (m.val[n] ?? false)) { m.val[n] = x; moved = true; } }
      // მეხსიერების ყველა უჯრედი ძველ მნიშვნელობებს კითხულობს და ერთდროულად იცვლება
      const next = g.cells.map((c): boolean => {
        const old = m.val[c.q] ?? false; if (is(c.rst)) return false; if (is(c.set)) return true;
        if (c.en) return is(c.en) ? is(c.d) : old;
        return c.clk && was && is(c.clk) && m.clk[c.q] === false ? is(c.d) : old;
      });
      for (const c of g.cells) if (c.clk) m.clk[c.q] = is(c.clk);
      g.cells.forEach((c, i) => { if ((m.val[c.q] ?? false) !== next[i]) { m.val[c.q] = next[i]; moved = true; } });
      if (!moved) break;
    }
    const drives = g.drives.map((d) => (d.oe && !is(d.oe) ? -1 : is(d.on) ? (d.open ? -1 : 1) : 0)), ties = g.ties.map((t) => is(t.on));
    if (single) { const i = drives.findIndex((x, k) => x !== m.drives[k]); if (i >= 0) { m.drives = m.drives.map((x, k) => (k === i ? drives[i] : x)); return true; } }
    const changed = drives.some((x, i) => x !== m.drives[i]) || ties.some((x, i) => x !== m.ties[i]); m.drives = drives; m.ties = ties; return changed;
  }
  if (!was && m.drives.every((x) => x === -1) && !m.ties.includes(true)) return false;
  Object.assign(m, blank(g)); return true;
}

const G = 5e-4, C = '1p';
/** იგივე მიკროსქემა ngspice-ისთვის. სიგნალი 0-დან 1-მდე რიცხვია, უჯრედი კი კონდენსატორი, რომელიც მდგომარეობას თავად ინარჩუნებს; დაყოვნება რამდენიმე ნანოწამია. */
export function spiceLogic(id: string, g: Logic, node: (n: string) => string): string[] {
  const own = (n: string) => `${id}_${n}`.toLowerCase(), V = (n: string) => `V(${own(n)})`, P = (n: string) => `V(${node(n)})`;
  const sg = (x: string, k: number) => `0.5*(1+tanh(${k}*(${x})))`, sq = (x: string) => sg(`${x}-0.5`, 8), at = (t: string) => term(parse(t));
  const term = (e: Ast): string => { switch (e.o) { case 'v': return V(e.n); case '0': case '1': return e.o; case '!': return `(1-${term(e.a)})`; case '&': return `${term(e.a)}*${term(e.b)}`; case '|': return `(1-(1-${term(e.a)})*(1-${term(e.b)}))`; default: { const a = term(e.a), b = term(e.b); return `(${a}+${b}-2*${a}*${b})`; } } };
  const out: string[] = [], set = (n: string, x: string) => out.push(`B${own(n)} ${own(n)} 0 V = ${x}`), store = (n: string, x: string) => out.push(`B${own(n)} 0 ${own(n)} I = ${G}*(${x})`, `C${own(n)} ${own(n)} 0 ${C}`, `.nodeset v(${own(n)})=0`);
  set('ok', sg(`${P(g.vp)}-${P(g.vn)}-${g.vmin}`, 20));
  for (const s of g.senses) {
    const x = s.rel ? `(${P(s.a)}-${P(s.b)})/max(0.1,${P(g.vp)}-${P(g.vn)})` : `(${P(s.a)}-${P(s.b)})`, mid = (s.lo + s.hi) / 2, snap = s.id !== s.a, half = Math.max((s.hi - s.lo) / 2, snap ? (s.rel ? 0.0016 : 0.008) : 0), k = snap ? (s.rel ? 1500 : 300) : 60;
    // ჰისტერეზისს შესავლის საკუთარი მდგომარეობა ქმნის
    // ტაიმერის კომპარატორს მცირე ჰისტერეზისი აუცილებლად სჭირდება: მის გარეშე ნელი სიგნალი კონდენსატორს ზღვარზე შუალედურ მდგომარეობაში გააჩერებდა
    if (snap || half > 0.02) store(s.id, `${sg(`${x}-${mid}+${2 * half}*(${V(s.id)}-0.5)`, k)}-${V(s.id)}`); else set(s.id, sg(`${x}-${mid}`, k));
  }
  for (const [n, e] of g.sig) set(n, at(e));
  for (const c of g.cells) {
    const q = V(c.q), r = c.rst ? at(c.rst) : '0', s = c.set ? `${at(c.set)}*(1-${r})` : '0', free = `(1-${r})*(1-${s})`, force = `${s}*(1-#)-${r}*#`;
    if (c.clk) {
      const m = `${c.q}_m`, k = `${c.q}_c`; set(k, at(c.clk)); const low = sg(`0.35-${V(k)}`, 30), high = sg(`${V(k)}-0.65`, 30), hold = (x: string, open: string, from: string) => `${free}*(${open}*(${from}-${x})+(1-${open})*(${sq(x)}-${x}))+${force.replace(/#/g, x)}`;
      store(m, hold(V(m), low, at(c.d!))); store(c.q, hold(q, high, V(m)));
    } else if (c.en) { set(`${c.q}_e`, sg(`${at(c.en)}-0.5`, 30)); const e = V(`${c.q}_e`); store(c.q, `${free}*(${e}*(${at(c.d!)}-${q})+(1-${e})*(${sq(q)}-${q}))+${force.replace(/#/g, q)}`); }
    else store(c.q, `${free}*(${sq(q)}-${q})+${force.replace(/#/g, q)}`);
  }
  // CMOS შესავლის გაჟონვა: მიუერთებელ ფეხს ngspice-ში სხვანაირად არანაირი წინაღობა არ ექნებოდა
  g.nodes.filter((q) => q !== g.vp && q !== g.vn && !q.startsWith('_')).forEach((q, i) => out.push(`R${own(`k${i}_`)} ${node(q)} ${node(g.vn)} 1e9`));
  // ngspice-ის ინტეგრირებისას უჯრედი 1-ის გარშემო ოდნავ ირხევა. გასაღები ამას არ უნდა გრძნობდეს, თორემ გათიშული გამოსავალი დენს გაატარებდა
  const open = (x: string) => sg(`${x}-0.5`, 20);
  g.drives.forEach((d, i) => {
    const n = `d${i}_`, on = `V(ok)*${d.oe ? at(d.oe) : '1'}`.replace('V(ok)', V('ok')), o = node(d.pin); store(n, `${at(d.on)}-${V(n)}`); const c = open(V(n));
    if (!d.open) out.push(`B${own(`h${i}_`)} ${node(g.vp)} ${o} I = (V(${node(g.vp)})-V(${o})-${d.drop ?? 0})/${d.r}*${c}*${on}`);
    out.push(`B${own(`l${i}_`)} ${o} ${node(g.vn)} I = (V(${o})-V(${node(g.vn)}))/${d.r}*(1-${c})*${on}`);
  });
  g.ties.forEach((t, i) => out.push(`B${own(`t${i}_`)} ${node(t.a)} ${node(t.b)} I = (V(${node(t.a)})-V(${node(t.b)}))*(1e-10+${open(at(t.on))}*${V('ok')}/${t.r})`));
  return out;
}
