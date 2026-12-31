/** სერიალური კავშირით მოსული ხაზი; ბოლო შეიძლება ჯერ დაუმთავრებელი იყოს. */
export interface Line { t: number; text: string }
/** ნიშნული გრაფიკზე. sent: ის დაფაზე გაგზავნილი ბრძანებაა. */
export interface Mark { id: number; t: number; text: string; sent?: boolean }
export interface Series { t: number[]; v: number[] }
/** მონიტორში დარჩენილი ხაზების და ერთი სიგნალის წერტილების უდიდესი რაოდენობა. */
const KEEP = 2000, POINTS = 200000;
/** ერთდროულად ნაჩვენები სიგნალების უდიდესი რაოდენობა. */
export const SIGNALS = 8;

/**
 * ხაზში ჩაწერილი რიცხვები. ორი ჩანაწერი მუშაობს: სახელებით, „U:2.5, I:0.1“, ან მხოლოდ რიცხვებით, „2.5 0.1“.
 * ჩვეულებრივი წინადადება, რომელშიც რიცხვი წერია, სიგნალად არ ითვლება.
 */
export function numbers(text: string): [name: string, value: number][] {
  const s = text.trim(), pairs = [...s.matchAll(/([^\s,;:=\d+-][^,;:=\t]*?)\s*[:=]\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(?=$|[\s,;])/gi)];
  if (pairs.length) return pairs.map((m) => [m[1].trim(), Number(m[2])]);
  const words = s.split(/[\s,;]+/); return s && words.every((w) => /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(w)) ? words.map((w, i) => [String(i + 1), Number(w)]) : [];
}
/** ორჯერ ნაკლები წერტილი: ოთხიდან უმცირესი და უდიდესი რჩება, ამიტომ მოკლე ნახტომი არ იკარგება. */
export function thin({ t, v }: Series): Series {
  const out: Series = { t: [], v: [] };
  for (let i = 0; i < t.length; i += 4) { let a = i, b = i; for (let k = i; k < Math.min(i + 4, t.length); k++) { if (v[k] < v[a]) a = k; if (v[k] > v[b]) b = k; } for (const k of a === b ? [a] : [Math.min(a, b), Math.max(a, b)]) { out.t.push(t[k]); out.v.push(v[k]); } }
  return out;
}
const place = (t: number[], x: number) => { let a = 0, b = t.length; while (a < b) { const m = (a + b) >> 1; if (t[m] < x) a = m + 1; else b = m; } return a; };
/** a-დან b-მდე დროში მოხვედრილი წერტილები; თუ ბევრია, ყოველი სვეტიდან უმცირესი და უდიდესი. */
export function piece(s: Series, a: number, b: number, columns: number): [number, number][] {
  const i = Math.max(0, place(s.t, a) - 1), j = Math.min(s.t.length, place(s.t, b) + 1), n = j - i; if (n <= columns * 2) return s.t.slice(i, j).map((t, k) => [t, s.v[i + k]]);
  const out: [number, number][] = [];
  for (let c = 0; c < columns; c++) { const from = i + Math.floor((c * n) / columns), to = i + Math.floor(((c + 1) * n) / columns); let lo = from, hi = from; for (let k = from; k < to; k++) { if (s.v[k] < s.v[lo]) lo = k; if (s.v[k] > s.v[hi]) hi = k; } for (const k of lo === hi ? [lo] : [Math.min(lo, hi), Math.max(lo, hi)]) out.push([s.t[k], s.v[k]]); }
  return out;
}

/** ერთი დაფის სერიალური კავშირი: მონიტორის ტექსტი და პლოტერის ჩანაწერი. წრედის გაჩერების შემდეგაც რჩება. */
export class SerialLog {
  lines: Line[] = [];
  /** ჩანაწერი პლოტერის ჩართვიდან გამორთვამდე მთლიანად ინახება. */
  on = true; start = 0; end = 0; series = new Map<string, Series>(); marks: Mark[] = [];
  now = 0;
  /** რა ჩანს ეკრანზე: ცალკე ფანჯარაში გადასვლისას იგივე ხედი რჩება. */
  view: { tab: 'text' | 'plot'; span: number; zoom?: [number, number]; off: ReadonlySet<string> } = { tab: 'text', span: 0, off: new Set() };
  private decoder = new TextDecoder(); private rest = ''; private last = 0;
  /** წრედის ხელახლა ჩართვა: დრო ნულიდან იწყება. */
  restart() { this.lines = []; this.rest = ''; this.open = false; this.decoder = new TextDecoder(); this.now = 0; if (this.on) this.record(true); }
  clear() { this.lines = this.rest ? [{ t: this.now, text: this.rest }] : []; this.open = !!this.rest; }
  /** პლოტერის ჩართვა ახალ ჩანაწერს იწყებს, გამორთვა კი მას აჩერებს და ეკრანზე ტოვებს. */
  record(on: boolean) { this.on = on; if (on) { this.series = new Map(); this.marks = []; this.start = this.end = this.now; } }
  tick(t: number) { this.now = t; if (this.on) this.end = t; }
  /** times: ყოველი დასრულებული ხაზის დრო. */
  feed(bytes: Uint8Array, times: ArrayLike<number>) {
    const parts = this.decoder.decode(bytes, { stream: true }).replace(/\r/g, '').split('\n');
    parts.forEach((x, i) => {
      const t = times[i] ?? this.now; this.rest += x; if (this.lines.length && this.open) this.lines[this.lines.length - 1] = { ...this.lines[this.lines.length - 1], text: this.rest }; else if (this.rest || i < parts.length - 1) { this.lines.push({ t, text: this.rest }); this.open = true; }
      if (i < parts.length - 1) { this.note(t, this.rest); this.rest = ''; this.open = false; }
    });
    if (this.lines.length > KEEP * 1.2) this.lines = this.lines.slice(-KEEP); else this.lines = [...this.lines];
  }
  private open = false;
  private note(t: number, text: string) {
    if (!this.on) return;
    for (const [name, x] of numbers(text)) { let s = this.series.get(name); if (!s) { if (this.series.size >= SIGNALS) continue; this.series.set(name, (s = { t: [], v: [] })); } s.t.push(t); s.v.push(x); if (s.t.length > POINTS) this.series.set(name, thin(s)); }
  }
  mark(t: number, text: string, sent = false): number { const id = ++this.last; this.marks = [...this.marks, { id, t, text, ...(sent ? { sent } : {}) }].sort((a, b) => a.t - b.t); return id; }
  unmark(id: number) { this.marks = this.marks.filter((m) => m.id !== id); }
  rename(id: number, text: string) { this.marks = this.marks.map((m) => (m.id === id ? { ...m, text } : m)); }
}
