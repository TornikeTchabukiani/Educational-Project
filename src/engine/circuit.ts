import { filamentR, steady, warmUp } from './filament';
import { blank, margins, update, type Memory } from '../model/logic';
import type { El, Wave } from '../model/types';

/** ლოგიკური მიკროსქემის დაყოვნება. */
const DELAY = 1e-8;
/** ერთ ნაბიჯში მეტი გადართვა რხევას ნიშნავს, რომელიც ამ ნაბიჯზე ბევრად სწრაფია. */
const BUSY = 400;
const GMIN = 1e-12;

/** ელემენტი გლობალური კვანძებით; key ერთი კომპონენტის მდგომარეობას გადაწყობის შემდეგაც პოულობს. */
export type Placed = El & { key: string; node: Record<string, string> };

interface State { x1: number; x2: number; i: number; vj: [number, number] }

/**
 * კვანძური ანალიზი. არაწრფივობას ნიუტონის მეთოდი ხსნის, დროს კი BDF2:
 * ის მკვეთრი გადართვის შემდეგ ტრაპეციის მეთოდივით არ რხევს.
 */
export class Circuit {
  time = 0;
  private names: string[] = [];
  private index = new Map<string, number>();
  private x = new Float64Array(0);
  private state = new Map<string, State>();
  private els: Placed[] = [];
  private lastH = 0;
  private A: Float64Array[] = [];
  private rhs = new Float64Array(0);
  private hold?: { g: number; x: Float64Array };
  private currents = new Map<string, number[]>();
  private memory = new Map<string, Memory>();
  private chips: Extract<Placed, { k: 'G' }>[] = [];
  /** გადართვის შემდეგ ნაბიჯი მცირედან იზრდება. */
  private grow = Infinity;

  /** vt: სითბური ძაბვა kT/q ოთახის ტემპერატურაზე. */
  constructor(private vt = (1.380649e-23 * 300.15) / 1.602176634e-19) {}

  /** ცვლის ელემენტებს, კონდენსატორების მუხტსა და კოჭების დენს კი ინარჩუნებს. */
  setElements(els: Placed[]) {
    const old = new Map(this.names.map((n, i) => [n, this.x[i]]));
    this.els = els; this.chips = els.filter((e) => e.k === 'G');
    const parent = new Map<string, string>();
    const find = (q: string): string => { let r = q; while (parent.get(r) !== r) r = parent.get(r)!; return r; };
    for (const e of els) {
      const ns = Object.values(e.node);
      for (const n of ns) if (!parent.has(n)) parent.set(n, n);
      for (const n of ns) parent.set(find(n), find(ns[0]));
    }
    // ყოველ განცალკევებულ ნაწილს ათვლის ერთი წერტილი სჭირდება
    const refs = new Map<string, string>();
    if (parent.has('0')) refs.set(find('0'), '0');
    for (const n of parent.keys()) if (!refs.has(find(n))) refs.set(find(n), n);
    const grounded = new Set(refs.values());
    // ჯერ ის კვანძები გამოირიცხება, რომლებსაც ცოტა მეზობელი ჰყავს: მატრიცა თითქმის ცარიელი რჩება და ამოხსნა რამდენჯერმე სწრაფია
    const degree = new Map<string, number>(); for (const e of els) for (const n of new Set(Object.values(e.node))) degree.set(n, (degree.get(n) ?? 0) + 1);
    this.names = [...parent.keys()].filter((n) => !grounded.has(n)).sort((a, b) => degree.get(a)! - degree.get(b)!);
    this.index = new Map(this.names.map((n, i) => [n, i]));
    this.x = Float64Array.from(this.names, (n) => old.get(n) ?? 0);
    this.A = this.names.map(() => new Float64Array(this.names.length));
    this.rhs = new Float64Array(this.names.length);
    const next = new Map<string, State>();
    for (const e of els) next.set(e.key, this.state.get(e.key) ?? { x1: 0, x2: 0, i: 0, vj: e.k === 'U' ? [1, 0] : [0, 0] });
    this.state = next;
    this.memory = new Map(this.chips.map((e) => [e.key, this.memory.get(e.key) ?? blank(e.logic)]));
    this.lastH = 0;
  }
  /** იგივე წრედი სხვა რიცხვებით: მაგალითად, ელემენტის ძაბვა დაცლისას. */
  tune(els: Placed[], vt = this.vt) { this.vt = vt; if (els.length !== this.els.length || els.some((e, i) => e.key !== this.els[i].key)) this.setElements(els); else { this.els = els; this.chips = els.filter((e) => e.k === 'G'); } }
  /** ელემენტის წინაღობა ნახტომით შეიცვალა: წინა ნაბიჯები მომავლის გამოსათვლელად აღარ გამოდგება. */
  kick() { this.lastH = 0; }
  /** რომელი გასაღებები მუშაობს: ხელსაწყოები და ტესტები კითხულობს. */
  logic(key: string): Memory | undefined { return this.memory.get(key); }
  /** single: თუ გამოსავლები დიდხანს ვერ მყარდება, ისინი სათითაოდ იცვლება. ნამდვილ ლაჩშიც ერთი ელემენტი ყოველთვის უფრო სწრაფია. */
  private gates(single = false): boolean { let moved = false; for (const e of this.chips) if (update(e.logic, this.memory.get(e.key)!, (n) => this.v(e.node[n]), single)) { moved = true; if (single) break; } return moved; }

  /** ვარვარა ძაფის ტემპერატურა, K. */
  heat(key: string): number { return this.state.get(key)?.x1 ?? 0; }
  /** ყოველი კვანძის ძაბვა ერთად. */
  volts(): Map<string, number> { return new Map(this.names.map((n, i) => [n, this.x[i]])); }
  voltage(node: string): number { const i = this.index.get(node); return i === undefined ? 0 : this.x[i]; }
  /** დენი, რომელიც ელემენტის კონტაქტებში შედის, node-ის თანმიმდევრობით. */
  current(key: string): number[] { return this.currents.get(key) ?? []; }

  /** მუდმივი რეჟიმი: კონდენსატორი გაწყვეტილია, კოჭა მხოლოდ თავისი წინაღობაა. */
  operatingPoint(): boolean {
    // ლოგიკური მიკროსქემების მდგომარეობა ძაბვებს ცვლის, ძაბვები კი მდგომარეობას, ამიტომ ორივე ერთმანეთის მიყოლებით ითვლება
    for (let k = 0; ; k++) { if (!this.rest()) return false; if (!this.chips.length || k > 200 || !this.gates(k > 40)) return true; }
  }
  private rest(): boolean {
    if (this.newton(0)) { this.commit(0); return true; }
    // წყაროების თანდათანობითი ჩართვა რთულ არაწრფივ წრედებს შველის
    this.x.fill(0);
    for (let s = 1; s <= 20; s++) if (!this.newton(0, s / 20)) return false;
    this.commit(0);
    return true;
  }

  /** ერთი ნაბიჯი დროში. გენერატორის ფრონტზე ნაბიჯი იყოფა და მის შემდეგ მცირედან იწყება. */
  step(h: number): boolean {
    if (this.chips.length) return this.track(h);
    if (!this.els.some((e) => e.k === 'V' && e.wave?.shape)) return this.advance(h);
    const end = this.time + h;
    while (end - this.time > h * 1e-6) {
      let next = Infinity, fresh = false, period = Infinity;
      for (const e of this.els) if (e.k === 'V' && e.wave?.shape) {
        const { f, duty } = e.wave, p = this.time * f, x = p - Math.floor(p + 1e-6); period = Math.min(period, 1 / f);
        if (Math.abs(x) < 1e-6 || Math.abs(x - duty) < 1e-6) fresh = true;
        next = Math.min(next, this.time + (x < duty - 1e-6 ? duty - x : 1 - x) / f);
      }
      const to = next < end - period * 1e-6 ? next : end, d = to - this.time;
      if (fresh) this.lastH = 0;
      for (const k of fresh ? [32, 32, 16, 8, 4, 2] : [1]) if (!this.advance(d / k)) return false;
      this.time = to;
    }
    return true;
  }

  /** ნაბიჯი ლოგიკურ მიკროსქემებთან ერთად: გადართვის მომენტი ზუსტად მოიძებნება და გამოთვლა იქიდან გრძელდება. */
  private track(h: number): boolean {
    const end = this.time + h, least = Math.max(h * 1e-4, 1e-9), waves = this.els.flatMap((e) => (e.k === 'V' && e.wave?.shape ? [e.wave] : []));
    const probe = () => this.chips.flatMap((e) => margins(e.logic, this.memory.get(e.key)!, (n) => this.v(e.node[n])));
    if (this.gates()) { this.lastH = 0; this.grow = DELAY; }
    for (let busy = 0; end - this.time > h * 1e-6; ) {
      let d = Math.min(end - this.time, busy > BUSY ? Infinity : this.grow), fresh = false;
      for (const w of waves) { const p = this.time * w.f, x = p - Math.floor(p + 1e-6), near = Math.abs(x) < 1e-6 || Math.abs(x - w.duty) < 1e-6; if (near) fresh = true; const next = (x < w.duty - 1e-6 ? w.duty - x : 1 - x) / w.f; if (next < d) d = next; }
      if (fresh && busy <= BUSY) { this.lastH = 0; d = Math.min(d, Math.max(h / 256, DELAY)); this.grow = d; }
      const before = probe(), x = this.x.slice(), state = new Map([...this.state].map(([k, s]) => [k, { ...s, vj: [...s.vj] as [number, number] }])), time = this.time, last = this.lastH;
      if (!this.advance(d)) return false;
      if (d > least && busy <= BUSY) {
        let first = 1; probe().forEach((m, i) => { if (m > 0 && before[i] <= 0) first = Math.min(first, -before[i] / (m - before[i])); });
        if (first < 0.995) { this.x = x; this.state = state; this.time = time; this.lastH = last; if (!this.advance(Math.max(least, Math.min(d, d * first * 1.001)))) return false; }
      }
      if (this.gates(busy > 12)) { busy++; this.lastH = 0; this.grow = DELAY; } else this.grow = this.grow <= DELAY ? Math.max(1e-6 < h ? 1e-6 : h / 16, DELAY * 2) : this.grow * 2.3;
      if (this.grow > h) this.grow = Infinity;
    }
    return true;
  }

  /** ნაბიჯი უწყვეტი წყაროებით. თუ არ იკრიბება, ნაბიჯს ანაწევრებს. */
  private advance(h: number, depth = 0): boolean {
    const x = this.x.slice(), vj = this.els.map((e) => [...this.state.get(e.key)!.vj] as [number, number]);
    const restore = () => { this.x = x.slice(); this.els.forEach((e, i) => { this.state.get(e.key)!.vj = [...vj[i]]; }); };
    if (this.newton(h)) { this.commit(h); this.time += h; return true; }
    restore();
    if (depth < 2) {
      this.lastH = 0;
      const ok = this.advance(h / 2, depth + 1) && this.advance(h / 2, depth + 1);
      this.lastH = 0;
      return ok;
    }
    if (!this.settle(h)) { restore(); return false; }
    this.commit(h); this.time += h;
    return true;
  }

  /**
   * ტრიგერის გადართვისას წრედი ახალ მდგომარეობაში ხტება და ნიუტონის მეთოდი ძველიდან ვერ აღწევს.
   * ყოველ კვანძს დროებით პარაზიტული ტევადობის მსგავს ინერციას ვაძლევთ და თანდათან ვაცლით,
   * ამიტომ წრედი იქით მიდის, საითაც რეალური წავიდოდა.
   */
  private settle(h: number): boolean {
    let g = 1;
    for (let k = 0; k < 400; k++) {
      const before = this.x.slice();
      this.hold = { g, x: before };
      const ok = this.newton(h);
      this.hold = undefined;
      if (!ok) { this.x = before; g *= 8; if (g > 1e9) return false; continue; }
      g /= 2;
      if (g < 1e-13) return this.newton(h);
    }
    return false;
  }

  private v(n: string) { const i = this.index.get(n); return i === undefined ? 0 : this.x[i]; }
  private g(a: string, b: string, g: number) {
    const i = this.index.get(a), j = this.index.get(b);
    if (i !== undefined) { this.A[i][i] += g; if (j !== undefined) this.A[i][j] -= g; }
    if (j !== undefined) { this.A[j][j] += g; if (i !== undefined) this.A[j][i] -= g; }
  }
  /** დენი a-დან b-სკენ, ელემენტის გავლით. */
  private src(a: string, b: string, i: number) {
    const p = this.index.get(a), q = this.index.get(b);
    if (p !== undefined) this.rhs[p] -= i;
    if (q !== undefined) this.rhs[q] += i;
  }
  /** a-დან b-სკენ დენი, რომელსაც c-d ძაბვა მართავს. */
  private vccs(a: string, b: string, c: string, d: string, g: number) {
    for (const [r, sr] of [[a, 1], [b, -1]] as const) for (const [k, sk] of [[c, 1], [d, -1]] as const) {
      const i = this.index.get(r), j = this.index.get(k);
      if (i !== undefined && j !== undefined) this.A[i][j] += sr * sk * g;
    }
  }

  /** რეაქტიული ელემენტის ეკვივალენტი: i = g·v + ieq. */
  private companion(e: Extract<Placed, { k: 'C' | 'L' }>, h: number): [number, number] {
    const s = this.state.get(e.key)!;
    if (h === 0) return e.k === 'C' ? [0, 0] : [1 / e.dcr, 0];
    // BDF2 ცვლადი ნაბიჯით; w = h / წინა ნაბიჯი, 2.4-ზე მეტი ზრდა მდგრადი აღარ არის
    const w = this.lastH > 0 ? h / this.lastH : Infinity, bdf2 = w < 2.4;
    const a = (bdf2 ? (1 + 2 * w) / (1 + w) : 1) / h;
    const hist = (bdf2 ? -(1 + w) * s.x1 + ((w * w) / (1 + w)) * s.x2 : -s.x1) / h;
    if (e.k === 'C') { const d = 1 + e.c * a * e.esr; return [(e.c * a) / d, (e.c * hist) / d]; }
    const d = e.dcr + e.l * a;
    return [1 / d, (-e.l * hist) / d];
  }

  private newton(h: number, scale = 1): boolean {
    const n = this.names.length;
    for (let it = 0; it < 80; it++) {
      let limited = false;
      for (const row of this.A) row.fill(0);
      this.rhs.fill(0);
      for (let i = 0; i < n; i++) { this.A[i][i] = GMIN + (this.hold?.g ?? 0); if (this.hold) this.rhs[i] = this.hold.g * this.hold.x[i]; }
      for (const e of this.els) {
        const N = e.node, s = this.state.get(e.key)!;
        switch (e.k) {
          case 'R': this.g(N.a, N.b, 1 / e.r); break;
          case 'F': {
            // დროში ძაფი ნელა ცხელდება, ამიტომ ნაბიჯის განმავლობაში მისი წინაღობა მუდმივია; მუდმივ რეჟიმში ტემპერატურა ძაბვას მიჰყვება
            const v = this.v(N.a) - this.v(N.b); if (h) { this.g(N.a, N.b, 1 / filamentR(e, s.x1 || e.ta)); break; }
            const at = (u: number) => u / filamentR(e, steady(e, u)), d = Math.max(1e-4, Math.abs(v) * 1e-3), i = at(v), g = (at(v + d) - at(v - d)) / (2 * d); this.g(N.a, N.b, g); this.src(N.a, N.b, i - g * v); break;
          }
          case 'V': {
            const v = this.v(N.a) - this.v(N.b), [i, g] = source(e, v, h ? this.time + h : undefined, scale);
            this.g(N.a, N.b, g); this.src(N.a, N.b, i - g * v); break;
          }
          case 'C': case 'L': { const [g, i] = this.companion(e, h); this.g(N.a, N.b, g); this.src(N.a, N.b, i); break; }
          case 'D': {
            const vt = e.n * this.vt, raw = this.v(N.a) - this.v(N.b), v = limitJunction(raw, s.vj[0], vt, e.is);
            if (Math.abs(v - raw) > 1e-9) limited = true;
            s.vj[0] = v;
            const [i, g] = junction(v, vt, e.is);
            this.g(N.a, N.b, g); this.src(N.a, N.b, i - g * v); break;
          }
          case 'Q': {
            const p = e.pnp ? -1 : 1;
            const rbe = p * (this.v(N.b) - this.v(N.e)), rbc = p * (this.v(N.b) - this.v(N.c));
            const vbe = limitJunction(rbe, s.vj[0], this.vt, e.is), vbc = limitJunction(rbc, s.vj[1], this.vt, e.is);
            if (Math.abs(vbe - rbe) > 1e-9 || Math.abs(vbc - rbc) > 1e-9) limited = true;
            s.vj = [vbe, vbc];
            const q = bjt(vbe, vbc, e, this.vt);
            // ბაზის დენი ორ დიოდად, კოლექტორ-ემიტერის დენი კი მართვად წყაროდ
            this.g(N.b, N.e, q.gf / e.bf); this.src(N.b, N.e, p * (q.f / e.bf - (q.gf / e.bf) * vbe));
            this.g(N.b, N.c, q.gr / e.br); this.src(N.b, N.c, p * (q.r / e.br - (q.gr / e.br) * vbc));
            this.vccs(N.c, N.e, N.b, N.e, q.dbe); this.vccs(N.c, N.e, N.b, N.c, q.dbc);
            this.src(N.c, N.e, p * (q.ict - q.dbe * vbe - q.dbc * vbc)); break;
          }
          case 'M': {
            const m = mos(this.v(N.d), this.v(N.g), this.v(N.s), e);
            this.vccs(m.d, m.s, N.g, m.s, m.gm); this.g(m.d, m.s, m.gds);
            this.src(m.d, m.s, m.id - m.gm * m.vgs - m.gds * m.vds); break;
          }
          case 'G': {
            const m = this.memory.get(e.key)!, g = e.logic, up = N[g.vp], down = N[g.vn];
            g.drives.forEach((q, i) => { const x = m.drives[i], o = N[q.pin]; if (x === 1) { this.g(up, o, 1 / q.r); if (q.drop) this.src(up, o, -q.drop / q.r); } else if (x === 0) this.g(o, down, 1 / q.r); });
            g.ties.forEach((q, i) => this.g(N[q.a], N[q.b], m.ties[i] ? 1 / q.r : 1e-10)); break;
          }
          case 'U': {
            // გაჯერებულ მდგომარეობებს შორის პირდაპირ გადახტომა უკუკავშირიან წრედში უსასრულოდ მეორდება: ჯერ წრფივ უბანს ვცდით, მეორედ კი გადართვას ვუშვებთ
            if (it === 0) s.vj[1] = 0;
            const raw = this.v(N.p) - this.v(N.n), far = (3 * Math.max(1, Math.abs(this.v(N.vp) - this.v(N.vn)))) / e.gain; let vd = raw;
            if (Math.abs(raw) > far && Math.abs(s.vj[0]) > far && raw > 0 !== s.vj[0] > 0 && s.vj[1]++ % 2 === 0) { vd = 0; limited = true; }
            s.vj[0] = vd;
            const a = amplify(vd, this.v(N.vp), this.v(N.vn), this.v(N.o), e), at = [N.p, N.n, N.vp, N.vn, N.o], x = [vd, 0, this.v(N.vp), this.v(N.vn), this.v(N.o)];
            for (const [node, j, d] of [[N.vp, a.up, a.dup], [N.vn, -a.down, a.ddown.map((q) => -q)], [N.o, a.down - a.up, a.ddown.map((q, k) => q - a.dup[k])]] as [string, number, number[]][]) {
              const row = this.index.get(node); if (row === undefined) continue;
              this.rhs[row] -= j - d.reduce((q, g, k) => q + g * x[k], 0);
              d.forEach((g, k) => { const col = this.index.get(at[k]); if (col !== undefined) this.A[row][col] += g; });
            }
            break;
          }
        }
      }
      if (!solve(this.A, this.rhs)) return false;
      let worst = 0;
      for (let i = 0; i < n; i++) {
        const d = this.rhs[i] - this.x[i];
        worst = Math.max(worst, Math.abs(d) / (1e-6 + 1e-5 * Math.abs(this.rhs[i])));
        this.x[i] = this.rhs[i];
      }
      if (!Number.isFinite(worst)) return false;
      if (worst < 1 && !limited && it > 0) return true;
    }
    return false;
  }

  private commit(h: number) {
    for (const e of this.els) {
      const N = e.node, s = this.state.get(e.key)!;
      let c: number[] = [];
      switch (e.k) {
        case 'R': { const i = (this.v(N.a) - this.v(N.b)) / e.r; c = [i, -i]; break; }
        case 'F': { const v = this.v(N.a) - this.v(N.b); if (h === 0) s.x1 = steady(e, v); const i = v / filamentR(e, s.x1 || e.ta); if (h) s.x1 = warmUp(e, s.x1 || e.ta, v, h); c = [i, -i]; break; }
        case 'V': { const [i] = source(e, this.v(N.a) - this.v(N.b), h ? this.time + h : undefined); c = [i, -i]; break; }
        case 'C': case 'L': {
          const [g, ieq] = this.companion(e, h), v = this.v(N.a) - this.v(N.b), i = g * v + ieq;
          s.x2 = h === 0 ? 0 : s.x1;
          s.x1 = e.k === 'C' ? v - i * e.esr : i;
          if (h === 0) s.x2 = s.x1;
          c = [i, -i]; break;
        }
        case 'D': { const [i] = junction(this.v(N.a) - this.v(N.b), e.n * this.vt, e.is); c = [i, -i]; break; }
        case 'Q': {
          const p = e.pnp ? -1 : 1, q = bjt(p * (this.v(N.b) - this.v(N.e)), p * (this.v(N.b) - this.v(N.c)), e, this.vt);
          const ib = q.f / e.bf + q.r / e.br, ic = q.ict - q.r / e.br;
          c = [p * ic, p * ib, -p * (ic + ib)]; break;
        }
        case 'M': { const m = mos(this.v(N.d), this.v(N.g), this.v(N.s), e), i = m.d === N.d ? m.id : -m.id; c = [i, 0, -i]; break; }
        case 'G': {
          const m = this.memory.get(e.key)!, g = e.logic, sum = new Map<string, number>(), add = (a: string, b: string, i: number) => { sum.set(a, (sum.get(a) ?? 0) + i); sum.set(b, (sum.get(b) ?? 0) - i); }, V = (n: string) => this.v(N[n]);
          g.drives.forEach((q, i) => { if (m.drives[i] === 1) add(g.vp, q.pin, (V(g.vp) - V(q.pin) - (q.drop ?? 0)) / q.r); else if (m.drives[i] === 0) add(q.pin, g.vn, (V(q.pin) - V(g.vn)) / q.r); });
          g.ties.forEach((q, i) => add(q.a, q.b, (V(q.a) - V(q.b)) * (m.ties[i] ? 1 / q.r : 1e-10)));
          c = g.nodes.map((n) => sum.get(n) ?? 0); break;
        }
        case 'U': { const a = amplify(this.v(N.p) - this.v(N.n), this.v(N.vp), this.v(N.vn), this.v(N.o), e); c = [0, 0, a.up, -a.down, a.down - a.up]; break; }
      }
      this.currents.set(e.key, c);
    }
    this.lastH = h;
  }
}

/** ცვლადი ნაწილის მყისიერი მნიშვნელობა. */
export function waveAt(w: Wave, t: number): number {
  // ფრონტზე წინა მნიშვნელობა მოქმედებს: ნაბიჯი, რომელიც ფრონტით მთავრდება, მთლიანად მის წინ გადის
  const p = t * w.f - 1e-6, x = p - Math.floor(p);
  if (w.shape === 0) return w.amp * Math.sin(2 * Math.PI * x);
  if (w.shape === 1) return x < w.duty ? w.amp : -w.amp;
  return x < w.duty ? w.amp * ((2 * x) / w.duty - 1) : w.amp * (1 - (2 * (x - w.duty)) / (1 - w.duty));
}
/** წყაროს დენი a-დან b-სკენ და მისი წარმოებული. CV-დან CC-ში გადასვლა ოდნავ მომრგვალებულია, რომ მეთოდი იკრიბებოდეს. */
function source(e: Extract<Placed, { k: 'V' }>, v: number, t?: number, scale = 1): [number, number] {
  const out = ((e.v + (e.wave && t !== undefined ? waveAt(e.wave, t) : 0)) * scale - v) / e.r;
  if (e.lim === undefined) return [-out, 1 / e.r];
  const w = e.lim * 1e-3, z = (e.lim - out) / w;
  const soft = z > 40 ? z : z < -40 ? 0 : Math.log1p(Math.exp(z)), slope = z > 40 ? 1 : z < -40 ? 0 : 1 / (1 + Math.exp(-z));
  return [-(e.lim - w * soft), slope / e.r + GMIN];
}
function junction(v: number, vt: number, is: number): [number, number] {
  const u = v / vt;
  if (u > 80) { const e = Math.exp(80); return [is * (e * (1 + u - 80) - 1), (is * e) / vt]; }
  const e = Math.exp(u);
  return [is * (e - 1) + GMIN * v, (is * e) / vt + GMIN];
}
/** SPICE-ის ცნობილი ხერხი: ექსპონენტა ერთ იტერაციაში ძალიან შორს არ უნდა გადახტეს. */
function limitJunction(v: number, old: number, vt: number, is: number): number {
  const crit = vt * Math.log(vt / (Math.SQRT2 * is));
  if (v <= crit || Math.abs(v - old) <= 2 * vt) return v;
  if (old > 0) { const a = 1 + (v - old) / vt; return a > 0 ? old + vt * Math.log(a) : crit; }
  return vt * Math.log(Math.max(v / vt, 1e-3));
}
function bjt(vbe: number, vbc: number, e: { is: number; vaf: number }, vt: number) {
  const [f, gf] = junction(vbe, vt, e.is), [r, gr] = junction(vbc, vt, e.is), k = 1 - vbc / e.vaf;
  return { f, gf, r, gr, ict: (f - r) * k, dbe: gf * k, dbc: -gr * k - (f - r) / e.vaf };
}
function mos(vd: number, vg: number, vs: number, e: Extract<Placed, { k: 'M' }>) {
  const [d, s] = vd >= vs ? [e.node.d, e.node.s] : [e.node.s, e.node.d];
  const vds = Math.abs(vd - vs), vgs = vg - Math.min(vd, vs), on = vgs - e.vto, k = 1 + e.lambda * vds;
  let id = 0, gm = 0, gds = GMIN;
  if (on > 0 && vds >= on) { id = (e.kp / 2) * on * on * k; gm = e.kp * on * k; gds = (e.kp / 2) * on * on * e.lambda + GMIN; }
  else if (on > 0) { const q = on * vds - (vds * vds) / 2; id = e.kp * q * k; gm = e.kp * vds * k; gds = e.kp * ((on - vds) * k + q * e.lambda) + GMIN; }
  return { d, s, vds, vgs, id, gm, gds };
}
/** გამოსავალი საფეხურის საკუთარი დენი: მის გარეშე ნულოვანი დატვირთვისას წარმოებული გაურკვეველია. */
export const IDLE = 1e-4;
/** up: დენი, რომელიც V+-დან გამოსავალზე გადის, down: გამოსავლიდან V−-ში. წარმოებულები [p, n, vp, vn, o] რიგითაა. */
export function amplify(vd: number, vp: number, vn: number, vo: number, e: { gain: number; hi: number; lo: number; r: number }) {
  const w = (vp - e.hi - vn - e.lo) / 2, root = Math.sqrt(w * w + 1e-4), h = (w + root) / 2, dh = (1 + w / root) / 2, u = (e.gain * vd) / h, t = Math.tanh(u), g = 1 - t * t;
  const out = vn + e.lo + h + h * t, dOdh = 1 + t - g * (Math.abs(u) > 30 ? 0 : u), i = (out - vo) / e.r, q = Math.sqrt(i * i + IDLE * IDLE);
  const di = [e.gain * g, -e.gain * g, (dOdh * dh) / 2, 1 - (dOdh * dh) / 2, -1].map((x) => x / e.r), ku = (1 + i / q) / 2, kd = (i / q - 1) / 2;
  return { out, up: (i + q) / 2, down: (q - i) / 2, dup: di.map((x) => x * ku), ddown: di.map((x) => x * kd) };
}
/** გაუსის მეთოდი მთავარი ელემენტის არჩევით; პასუხი b-ში რჩება. */
function solve(A: Float64Array[], b: Float64Array): boolean {
  const n = b.length;
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (Math.abs(A[p][c]) < 1e-300) return false;
    if (p !== c) { [A[p], A[c]] = [A[c], A[p]]; [b[p], b[c]] = [b[c], b[p]]; }
    const pr = A[c];
    for (let r = c + 1; r < n; r++) {
      const f = A[r][c] / pr[c];
      if (f === 0) continue;
      const row = A[r];
      for (let k = c + 1; k < n; k++) row[k] -= f * pr[k];
      b[r] -= f * b[c];
    }
  }
  for (let r = n - 1; r >= 0; r--) { let s = b[r]; for (let k = r + 1; k < n; k++) s -= A[r][k] * b[k]; b[r] = s / A[r][r]; }
  return true;
}
