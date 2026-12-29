/**
 * საიტის ტექსტის რედაქტორის მოდელი. ერთეული კოდის ის მონაკვეთია, რომელიც ერთ ტექსტს შეიცავს (აბზაცი, სათაური, წარწერა).
 * რედაქტორი მხოლოდ ტექსტს ცვლის, დანარჩენი კოდი (ფორმულა, გამოთვლილი რიცხვი, ბმულის მისამართი) უცვლელად გადააქვს.
 * ფარდობითი მისამართები ერთეულის დასაწყისიდან აითვლება.
 */
export type Token =
  | string
  /** დაცული კოდი. `tex`: უცვლელი ფორმულა, რომელიც ცალკე ერთეულია. */
  | { lock: [number, number]; label: string; tex?: boolean }
  /** ტექსტის გარსი: <b>, ბმული და სხვა. `open` არ აქვს მას, რაც რედაქტორში გაჩნდა (მხოლოდ <b>). */
  | { tag: string; open?: [number, number]; close?: [number, number]; kids: Token[] };
/** jsx: ელემენტის შიგთავსი; str: '…' ან "…"; attr: JSX ატრიბუტი; tpl: `…`; tex: ფორმულა JSX ტექსტად, raw: String.raw. */
export type Kind = 'jsx' | 'str' | 'attr' | 'tpl' | 'raw';
export interface Unit { f: string; s: number; src: string; kind: Kind; tex?: boolean; pre: string; t: Token[] }
/** ზუსტი ტექსტის ყველა ადგილი კოდსა და ტესტებში: მათი შეცვლა მხოლოდ ერთად შეიძლება. */
export interface Place { f: string; s: number; src: string; pre: string; kind: Kind }
export interface Index { units: Unit[]; linked: Record<string, Place[]>; needles: [text: string, file: string][] }
export interface Edit { f: string; s: number; src: string; pre: string; kind: Kind; t: Token[]; /** ის, რაც რეპოზიტორიაში ახლა წერია, თუ `src`-ის შემდეგ უკვე გამოქვეყნდა ცვლილება. */ at?: string }

export const plain = (t: Token[]): string => t.map((x) => (typeof x === 'string' ? x : 'lock' in x ? (x.tex ? x.label : '…') : plain(x.kids))).join('');
export const same = (a: Token[], b: Token[]) => JSON.stringify(tidy(a)) === JSON.stringify(tidy(b));
/** მეზობელი ტექსტების გაერთიანება და ცარიელი ნაწილების წაშლა. */
export function tidy(t: Token[]): Token[] {
  const out: Token[] = [];
  for (const x of t) {
    if (typeof x === 'string') { if (!x) continue; if (typeof out.at(-1) === 'string') out[out.length - 1] += x; else out.push(x); }
    else if ('lock' in x) out.push(x);
    else { const kids = tidy(x.kids); if (kids.length) out.push({ ...x, kids }); }
  }
  return out;
}

const jsx: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '{': '&#123;', '}': '&#125;' };
export function escape(text: string, kind: Kind, quote = "'"): string {
  const line = text.replace(/[\r\n]+/g, ' ');
  if (kind === 'jsx') return line.replace(/[&<>{}]/g, (c) => jsx[c]);
  if (kind === 'attr') return line.replace(/&/g, '&amp;').replaceAll(quote, quote === '"' ? '&quot;' : '&#39;');
  if (kind === 'raw') { if (/`|\$\{|\\$/.test(text)) throw new Error('ფორმულაში ` და ${ დაუშვებელია'); return text; }
  if (kind === 'tpl') return text.replace(/\\/g, '\\\\').replace(/`/g, '\\`').replace(/\$\{/g, '\\${');
  return text.replace(/\\/g, '\\\\').replaceAll(quote, `\\${quote}`).replace(/\r?\n/g, '\\n');
}

/** ერთეულის ახალი კოდი. `inner` დაცულ ნაწილში ჩადგმულ სხვა ერთეულების ცვლილებებს ითვალისწინებს. */
export function compose(e: Edit, all: Edit[] = []): string {
  const quote = e.src[0], inner = all.filter((x) => x !== e && x.f === e.f && x.s >= e.s && x.s + x.src.length <= e.s + e.src.length && x.src.length < e.src.length);
  const code = ([a, b]: [number, number]) => patch(e.src.slice(a, b), e.s + a, inner);
  const go = (t: Token[]): string => t.map((x) => typeof x === 'string' ? escape(x, e.kind, quote) : 'lock' in x ? code(x.lock) : x.open && x.close ? code(x.open) + go(x.kids) + code(x.close) : `<b>${go(x.kids)}</b>`).join('');
  const body = go(tidy(e.t));
  if (e.kind === 'jsx') return body;
  if (e.kind === 'raw') return `String.raw\`${body}\``;
  return quote + body + quote;
}
/** `text` კოდის ის ნაწილია, რომელიც ფაილში `from` ადგილიდან იწყება. */
function patch(text: string, from: number, edits: Edit[]): string {
  const mine = edits.filter((x) => x.s >= from && x.s + x.src.length <= from + text.length), top = mine.filter((x) => !mine.some((y) => y !== x && holds(y, x))).sort((a, b) => b.s - a.s);
  for (const x of top) text = text.slice(0, x.s - from) + compose(x, edits) + text.slice(x.s - from + x.src.length);
  return text;
}
const holds = (y: Edit, x: Edit) => y.s <= x.s && y.s + y.src.length >= x.s + x.src.length && y.src.length > x.src.length;

/** სად წერია ეს კოდი ფაილის ახლანდელ ვერსიაში? თუ ადგილი ცალსახა არ არის, -1. */
export function locate(file: string, e: { s: number; pre: string }, src: string): number {
  if (file.startsWith(src, e.s) && file.slice(0, e.s).endsWith(e.pre)) return e.s;
  const all: number[] = []; for (let i = file.indexOf(src); i >= 0; i = file.indexOf(src, i + 1)) all.push(i);
  const near = all.filter((i) => file.slice(0, i).endsWith(e.pre));
  return near.length === 1 ? near[0] : all.length === 1 && src.length > 30 ? all[0] : -1;
}
/** ფაილის ახალი ტექსტი და ის ცვლილებები, რომელთა ადგილიც ვეღარ მოიძებნა. `past`: უკვე გამოქვეყნებული ცვლილებები. */
export function apply(file: string, edits: Edit[], past: Edit[] = []): { text: string; lost: Edit[] } {
  const lost: Edit[] = [], spots: { at: number; len: number; code: string }[] = [], all = [...edits, ...past.filter((p) => !edits.some((e) => e.f === p.f && e.s === p.s))];
  for (const e of edits.filter((x) => !edits.some((y) => y !== x && y.f === x.f && holds(y, x)))) {
    // გარე ტექსტი შეიძლება უკვე შეიცავდეს შიდა ერთეულის გამოქვეყნებულ ცვლილებას
    const now = e.at ?? patch(e.src, e.s, past.filter((p) => p.f === e.f && holds(e, p))), at = locate(file, e, now);
    if (at < 0) lost.push(e); else spots.push({ at, len: now.length, code: compose(e, all) });
  }
  spots.sort((a, b) => b.at - a.at);
  for (const s of spots) file = file.slice(0, s.at) + s.code + file.slice(s.at + s.len);
  return { text: file, lost };
}

/* ---- ეკრანზე ნაჩვენები ტექსტის პოვნა ---- */
/** ვექტორის ისარი ეკრანზე ცალკე იხატება, ამიტომ შედარებისას არ ითვლება. */
export const norm = (s: string) => s.replace(/\u20d7/g, '');
/** უცვლელი ნაწილები; null: აქ ნებისმიერი რამ შეიძლება იყოს. */
export function parts(t: Token[]): (string | null)[] {
  const out: (string | null)[] = [];
  const add = (x: string | null) => { if (x === null) { if (out.at(-1) !== null || !out.length) out.push(null); } else if (typeof out.at(-1) === 'string') out[out.length - 1] += x; else out.push(x); };
  const go = (l: Token[]) => { for (const x of l) if (typeof x === 'string') add(norm(x)); else if ('lock' in x) add(null); else { go(x.kids); if (/^[A-Z]/.test(x.tag)) add(null); } };
  go(t); return out;
}
export function fits(text: string, p: (string | null)[]): boolean {
  let i = 0;
  for (let k = 0; k < p.length; k++) {
    const x = p[k]; if (x === null) continue;
    if (k === p.length - 1) return k === 0 ? text === x : p[k - 1] === null ? text.length - x.length >= i && text.endsWith(x) : text.slice(i) === x;
    if (k === 0) { if (!text.startsWith(x)) return false; i = x.length; } else { const at = text.indexOf(x, i); if (at < 0) return false; i = at + x.length; }
  }
  return true;
}
