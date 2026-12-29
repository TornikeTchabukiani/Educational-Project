import type { Change } from './session';
import { match, tex, texText } from './dom';
import { norm, parts, plain, type Token, type Unit } from './units';

/** შესწორებების ჩვენება გვერდზე. React-ის კვანძები ადგილზე რჩება: ძველ ტექსტს ვმალავთ და გვერდით ახალს ვსვამთ. */
interface Shown { undo: () => void }
const shown = new Map<string, Shown[]>(), sets = new WeakMap<Node, { id: string; now: string }>();
let watch: MutationObserver | undefined, list: Change[] = [], units = new Map<string, Unit>(), frame = 0;
const NEW = 'ed-new';
export const changeAt = (n: Node): string | undefined => sets.get(n)?.id ?? (n instanceof Element ? n : n.parentElement)?.closest(`.${NEW}`)?.getAttribute('data-g') ?? undefined;

export function build(t: Token[], map: Map<Token, Node[]>, svg: boolean, from: Token[]): Node[] {
  // შენახული შესწორების ნაწილები სხვა ობიექტებია, ამიტომ შესაბამისობას კოდის მისამართით ვპოულობთ
  const place = (x: Token) => (typeof x === 'string' ? '' : 'lock' in x ? `l${x.lock}` : `t${x.open}`), by = new Map<string, Node[]>(), go = (l: Token[]) => { for (const x of l) if (typeof x !== 'string') { by.set(place(x), map.get(x) ?? []); if ('kids' in x) go(x.kids); } }; go(from);
  const make = (x: Token): Node[] => {
    if (typeof x === 'string') return [document.createTextNode(x)];
    const old = by.get(place(x)) ?? [];
    if ('lock' in x) { if (old.length) return old.map((n) => { const c = n.cloneNode(true); if (c instanceof HTMLElement || c instanceof SVGElement) c.style.display = ''; return c; }); if (x.tex) { const s = document.createElement('span'); s.innerHTML = tex(x.label); return [s]; } return [document.createTextNode(x.label)]; }
    const el = old[0] instanceof Element ? old[0].cloneNode(false) as HTMLElement : svg ? document.createElementNS('http://www.w3.org/2000/svg', 'tspan') : document.createElement('b'); el.style.display = ''; el.append(...x.kids.flatMap(make)); return [el, ...old.slice(1).map((n) => n.cloneNode(true))];
  };
  return t.flatMap(make);
}
function put(c: Change, node: Node): boolean {
  const u = units.get(c.id); if (!u) return false; const h = match(node, u); if (!h) return false;
  const last = h.nodes.at(-1)!, el = last.parentElement; if (!el || el.closest('.edui')) return false;
  const add = (undo: () => void) => shown.set(c.id, [...(shown.get(c.id) ?? []), { undo }]);
  if (u.t.length === 1 && c.to.length === 1 && typeof u.t[0] === 'string' && h.nodes.length === 1) {
    const old = node.textContent ?? '', now = h.part ? old.replace(u.t[0], c.to[0] as string) : c.to[0] as string;
    node.textContent = now; sets.set(node, { id: c.id, now }); el.classList.add('ed-done'); add(() => { if (node.textContent === now) node.textContent = old; sets.delete(node); el.classList.remove('ed-done'); }); return true;
  }
  if (h.part || u.kind !== 'jsx') return false;
  const svg = el.namespaceURI !== 'http://www.w3.org/1999/xhtml', s = svg ? document.createElementNS('http://www.w3.org/2000/svg', 'tspan') : document.createElement('span');
  el.querySelectorAll(`:scope > .${NEW}[data-g="${CSS.escape(c.id)}"]`).forEach((x) => x.remove());
  s.setAttribute('class', NEW); s.setAttribute('data-g', c.id); s.append(...build(c.to, h.map, svg, u.t));
  const undo = h.nodes.map((n) => { if (n.nodeType === 3) { const v = n.textContent; n.textContent = ''; return () => { if (!n.textContent) n.textContent = v; }; } const e = n as HTMLElement, v = e.style.display; e.style.display = 'none'; return () => { e.style.display = v; }; });
  (last as ChildNode).after(s); add(() => { s.remove(); undo.forEach((f) => f()); }); return true;
}
function pass() {
  frame = 0; watch?.disconnect();
  const plainOnes = list.filter((c) => !c.tex).flatMap((c) => { const u = units.get(c.id), s = u && parts(u.t).reduce<string>((a, b) => (b && b.length > a.length ? b : a), ''); return s ? [[c, s] as const] : []; });
  if (plainOnes.length) {
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT), all: Node[] = []; for (let n = w.nextNode(); n; n = w.nextNode()) all.push(n);
    for (const n of all) { const d = norm(n.textContent ?? ''); if (d.length < 1 || sets.get(n)?.now === n.textContent || n.parentElement?.closest(`.edui,.${NEW},script,style`)) continue; for (const [c, s] of plainOnes) if (d === s || (s.length > 5 && d.includes(s)) || (d.length > 7 && s.startsWith(d))) if (put(c, n)) break; }
  }
  for (const c of list) if (c.tex) { const from = texText(plain(c.from)), to = plain(c.to); document.querySelectorAll('.katex').forEach((k) => { const el = k.closest('.katex-display') ?? k, p = el.parentElement; if (!p || p.closest('.edui') || k.textContent !== from) return; const old = p.innerHTML; p.innerHTML = tex(to); p.classList.add('ed-done'); shown.set(c.id, [...(shown.get(c.id) ?? []), { undo: () => { p.innerHTML = old; p.classList.remove('ed-done'); } }]); }); }
  watch?.observe(document.body, { childList: true, subtree: true, characterData: true });
}
/** ჩვენების განახლება: ჯერ ყველაფერი საწყის სახეს უბრუნდება. */
export function show(changes: Change[], all: Unit[]) {
  watch?.disconnect(); for (const l of [...shown.values()].reverse()) for (const s of [...l].reverse()) s.undo(); shown.clear();
  list = changes; const want = new Map(changes.flatMap((c) => c.edits.map((e) => [`${e.f}:${e.s}`, c.id]))); units = new Map(all.flatMap((u) => { const id = want.get(`${u.f}:${u.s}`); return id ? [[id, u]] : []; }));
  if (!list.length) return;
  watch = new MutationObserver((m) => { if (!frame && m.some((x) => !(x.target instanceof Element ? x.target : x.target.parentElement)?.closest('.edui'))) frame = requestAnimationFrame(pass); }); pass();
}
