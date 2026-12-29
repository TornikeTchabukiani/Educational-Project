import katex from 'katex';
import { fits, norm, parts, type Token, type Unit } from './units';

/** ეკრანის კვანძები, რომლებიც ერთეულის თითოეულ ნაწილს შეესაბამება. */
export interface Hit { unit: Unit; nodes: Node[]; map: Map<Token, Node[]>; /** ტექსტი სხვა ტექსტის შუაშია. */ part?: boolean }
const NONE: Node[] = [];
type Walk = { i: number; map: [Token, Node[]][] };
const vec = (n: Node) => n instanceof Element && n.classList.contains('vec');
/** კოდის ნაწილების შედარება ეკრანის კვანძებთან, `i`-დან დაწყებული. დაცული ნაწილი ნებისმიერ რაოდენობას იკავებს. */
function align(nodes: Node[], i: number, t: Token[], k: number): Walk | null {
  if (k === t.length) return { i, map: [] };
  const x = t[k], next = (j: number, used: Node[], more: [Token, Node[]][] = []): Walk | null => { const r = align(nodes, j, t, k + 1); return r && { i: r.i, map: [[x, used], ...more, ...r.map] }; };
  if (typeof x === 'string') {
    let left = norm(x), j = i;
    while (left) { const n = nodes[j]; if (!n || !(n.nodeType === 3 || vec(n))) return null; const s = norm(n.textContent ?? ''); if (!s && n.nodeType !== 3) return null; if (!left.startsWith(s)) return null; left = left.slice(s.length); j++; }
    return next(j, nodes.slice(i, j));
  }
  if ('lock' in x) { for (const n of k === t.length - 1 ? [1, 0] : [1, 0, 2, 3, 4]) if (i + n <= nodes.length) { const r = next(i + n, nodes.slice(i, i + n)); if (r) return r; } return null; }
  const n = nodes[i]; if (!(n instanceof Element)) return null;
  const inner = align([...n.childNodes], 0, x.kids, 0); if (!inner || inner.i < n.childNodes.length) return null;
  return next(i + 1, [n], inner.map) ?? (nodes[i + 1]?.nodeType === 3 ? next(i + 2, [n, nodes[i + 1]], inner.map) : null);
}
const longest = (t: Token[]) => parts(t).reduce<string>((a, b) => (b && b.length > a.length ? b : a), '');
const weight = (t: Token[]) => parts(t).reduce((s, x) => s + (x?.trim().length ?? 0), 0);

/** არის თუ არა ეს ტექსტი ამ ერთეულის ნაწილი? */
export function match(node: Node, unit: Unit): Hit | null {
  const d = norm(node.textContent ?? ''); if (!d.trim()) return null;
  if (unit.kind !== 'jsx') {
    const p = parts(unit.t); if (fits(d, p)) return { unit, nodes: [node], map: new Map() };
    // სტრიქონში ვექტორის ისარი ტექსტს რამდენიმე კვანძად ყოფს
    if (unit.t.length === 1) { const near = [...(node.parentNode?.childNodes ?? NONE)]; for (let i = near.indexOf(node as ChildNode); i >= 0; i--) { const r = align(near, i, unit.t, 0); if (r && near.indexOf(node as ChildNode) < r.i) return { unit, nodes: near.slice(i, r.i), map: new Map(r.map) }; } }
    const s = longest(unit.t); return s.trim().length > 2 && d.includes(s) ? { unit, nodes: [node], map: new Map(), part: true } : null;
  }
  if (!parts(unit.t).some((x) => x && (x.includes(d) || d.includes(x)))) return null;
  let kid: Node = node;
  for (let el = node.parentElement, n = 0; el && n < 4; kid = el, el = el.parentElement, n++) {
    const near = [...el.childNodes], at = near.indexOf(kid as ChildNode);
    for (let i = at; i >= 0; i--) { const r = align(near, i, unit.t, 0); if (r && r.i > at) return { unit, nodes: near.slice(i, r.i), map: new Map(r.map) }; }
  }
  return null;
}
/** ტექსტის ყველაზე სრული ერთეული; რამდენიმე თანაბარია, თუ ერთი და იგივე ტექსტი კოდში რამდენჯერმე წერია. */
export function find(node: Node, units: Unit[]): Hit[] {
  const hits: [number, Hit][] = [];
  for (const u of units) { if (u.tex) continue; const h = match(node, u); if (h) hits.push([weight(u.t) - (h.part ? 1e6 : 0), h]); }
  const top = Math.max(...hits.map(([w]) => w));
  return byPlace(hits.filter(([w]) => w === top).map(([, h]) => h), units);
}
let formulas: Map<string, Unit[]> | undefined;
export const tex = (t: string) => { try { return katex.renderToString(t, { output: 'html' }); } catch { return ''; } };
export const texText = (t: string) => { const d = document.createElement('span'); d.innerHTML = tex(t); return d.textContent ?? ''; };
export function findTex(el: Element, units: Unit[]): Unit[] {
  if (!formulas) { formulas = new Map(); for (const u of units) if (u.tex) { const k = texText(u.t[0] as string); formulas.set(k, [...(formulas.get(k) ?? []), u]); } }
  return byPlace((formulas.get(el.textContent ?? '') ?? []).map((unit) => ({ unit, nodes: [el], map: new Map() })), units).map((h) => h.unit);
}
/** ერთნაირი ტექსტებიდან ვტოვებთ იმას, რომლის მეზობელი ტექსტებიც ეკრანზე ჩანს. */
function byPlace(hits: Hit[], units: Unit[]): Hit[] {
  if (hits.length < 2) return hits;
  const page = norm(document.body.textContent ?? ''), score = hits.map(({ unit }) => { const i = units.indexOf(unit); let s = 0; for (const d of [-4, -3, -2, -1, 1, 2, 3, 4]) { const u = units[i + d]; if (u && u.f === unit.f && !u.tex) { const x = longest(u.t); if (x.length > 7 && page.includes(x)) s += 5 - Math.abs(d); } } return s; }), top = Math.max(...score);
  return hits.filter((_, i) => score[i] === top);
}
/** კურსორის ქვეშ მყოფი ტექსტი. */
export function textAt(target: Element, x: number, y: number): Node | undefined {
  const w = document.createTreeWalker(target, NodeFilter.SHOW_TEXT), all: Node[] = [], r = document.createRange();
  for (let n = w.nextNode(); n; n = w.nextNode()) if (n.textContent?.trim()) { all.push(n); r.selectNodeContents(n); for (const b of r.getClientRects()) if (x >= b.left - 2 && x <= b.right + 2 && y >= b.top - 2 && y <= b.bottom + 2) return n; }
  return all.length < 4 || target.matches('p,li,h1,h2,h3,h4,button,a,td,th,summary,label') ? all[0] : undefined;
}
