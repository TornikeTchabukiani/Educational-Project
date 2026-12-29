import type { Index, Kind, Place, Token, Unit } from './units';

/* საიტის კოდიდან ყველა ტექსტის ამოკრება. მხოლოდ აწყობისას მუშაობს (vite.config.ts), ამიტომ პარსერს Vite აწვდის. */
type N = { type: string; start: number; end: number; [k: string]: unknown };
export type Parse = (code: string, tsx: boolean) => unknown;
const GEO = /[\u10d0-\u10ff]/, WORD = /[\p{L}\p{N}]/u, INLINE = /^(b|i|em|strong|small|sub|sup|u|span|a|mark|tspan|Ref|Later)$/;
const entity: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: '\u00a0', apos: "'" };
const decode = (s: string) => s.replace(/&(?:#(\d+)|#x([\da-f]+)|(\w+));/gi, (m, d, x, n) => (d ? String.fromCodePoint(+d) : x ? String.fromCodePoint(parseInt(x, 16)) : entity[n] ?? m));
/** JSX ტექსტი ისე, როგორც ეკრანზე გამოჩნდება: სტრიქონების ბოლო და დასაწყისი ჰარები იკარგება. */
export function shown(raw: string): string {
  const l = raw.split(/\r?\n/); if (l.length === 1) return decode(raw);
  return decode(l.map((x, i) => { let y = x.replace(/\t/g, ' '); if (i) y = y.replace(/^ +/, ''); if (i < l.length - 1) y = y.replace(/ +$/, ''); return y; }).filter(Boolean).join(' '));
}
const isNode = (x: unknown): x is N => !!x && typeof x === 'object' && typeof (x as N).type === 'string';
const kids = (n: N) => Object.entries(n).flatMap(([k, v]) => (k === 'parent' ? [] : Array.isArray(v) ? v.filter(isNode).map((c) => [k, c] as const) : isNode(v) ? [[k, v] as const] : []));
const nameOf = (n: N): string => (n.type === 'JSXElement' ? ((n.openingElement as N).name as N & { name?: string }).name ?? '?' : '');
const str = (n: N | undefined) => (n?.type === 'Literal' && typeof n.value === 'string' ? n.value : undefined);

export function extract(files: Record<string, string>, tests: Record<string, string>, parse: Parse): Index {
  const units: Unit[] = [], places = new Map<string, Place[]>(), hard = new Set<string>(), needles: [string, string][] = [];
  const read = (f: string, code: string, test: boolean) => {
    const place = (n: N, kind: Kind, start = n.start, end = n.end): Place => ({ f, s: start, src: code.slice(start, end), pre: code.slice(Math.max(0, start - 24), start), kind });
    const unit = (n: Place, t: Token[], tex?: boolean) => { if (!test) units.push({ ...n, t, ...(tex && { tex }) }); };
    const inside = (n: N, base: number): Token[] => (n.children as N[]).flatMap((c): Token[] => {
      const at = (x: N): [number, number] => [x.start - base, x.end - base];
      if (c.type === 'JSXText') { const s = shown(code.slice(c.start, c.end)); return s ? [s] : []; }
      if (c.type === 'JSXExpressionContainer') { const e = c.expression as N, s = str(e); return s !== undefined ? [s] : e.type === 'JSXEmptyExpression' ? [] : [{ lock: at(c), label: '…' }]; }
      const name = nameOf(c);
      if (name === 'F') { const x = formula(c); return [{ lock: at(c), label: x ? x[1] : '…', ...(x && { tex: true }) }]; }
      if (INLINE.test(name) && c.closingElement && texty(c)) return [{ tag: name, open: at(c.openingElement as N), close: at(c.closingElement as N), kids: inside(c, base) }];
      return [{ lock: at(c), label: name === 'br' ? '↵' : '…' }];
    });
    const texty = (n: N) => (n.children as N[]).some((c) => (c.type === 'JSXText' && WORD.test(code.slice(c.start, c.end))) || (c.type === 'JSXExpressionContainer' && GEO.test(str(c.expression as N) ?? '')));
    /** უცვლელი ფორმულა: ადგილი კოდში და მისი ტექსტი. */
    const formula = (n: N): [Place, string] | undefined => {
      const c = n.children as N[]; if (c.length !== 1) return;
      if (c[0].type === 'JSXText') return [place(c[0], 'jsx'), shown(code.slice(c[0].start, c[0].end))];
      const e = c[0].expression as N; if (!e) return;
      if (str(e) !== undefined) return [place(e, 'str'), str(e)!];
      const q = (e.type === 'TaggedTemplateExpression' ? e.quasi : e) as N; if (q.type !== 'TemplateLiteral' || (q.expressions as N[]).length) return;
      const v = (q.quasis as { value: { raw: string; cooked: string } }[])[0].value;
      if (e === q) return [place(e, 'tpl'), v.cooked];
      return code.slice((e.tag as N).start, (e.tag as N).end) === 'String.raw' ? [place(e, 'raw'), v.raw] : undefined;
    };
    /** `covered`: ეს ტექსტი გარე ერთეულში უკვე შედის. */
    const walk = (n: N, key: string, up: N | undefined, covered: boolean) => {
      if (/^(Import|ExportAll)/.test(n.type)) return;
      if (n.type === 'JSXElement' || n.type === 'JSXFragment') {
        const name = nameOf(n), c = n.children as N[];
        if (name === 'style' || name === 'script') return;
        for (const a of (n.openingElement as N | undefined)?.attributes as N[] ?? []) walk(a, 'attributes', n, false);
        if (name === 'F') { const x = formula(n); if (x) unit(x[0], [x[1]], true); else for (const k of c) walk(k, 'children', n, false); return; }
        const whole = !covered && texty(n);
        if (whole) { const b = c[0].start; unit(place(n, 'jsx', b, c.at(-1)!.end), inside(n, b)); }
        const inner = covered || whole;
        for (const k of c) if (k.type === 'JSXElement') walk(k, 'children', n, inner && INLINE.test(nameOf(k)) && texty(k)); else if (k.type !== 'JSXText' && !(inner && str(k.expression as N) !== undefined)) walk(k, 'children', n, false);
        return;
      }
      const v = str(n);
      if (v !== undefined) {
        if (!GEO.test(v)) return;
        const p = place(n, up?.type === 'JSXAttribute' ? 'attr' : 'str'), value = p.kind === 'attr' ? decode(v) : v;
        places.set(value, [...(places.get(value) ?? []), p]);
        const call = up?.type === 'CallExpression' && key === 'arguments' ? ((up.callee as N).property as N & { name?: string } | undefined)?.name : undefined, first = (up?.arguments as N[] | undefined)?.[0] === n;
        if (test) { needles.push([value, f]); return; }
        if ((up?.type === 'Property' && key === 'key') || (up?.type === 'MemberExpression' && key === 'property') || up?.type === 'TSLiteralType' || up?.type === 'SwitchCase' || (up?.type === 'BinaryExpression' && /^[!=]==?$/.test(up.operator as string))) hard.add(value);
        else if (call && first && /^(get|has|includes|indexOf|startsWith|endsWith|replace|replaceAll|split)$/.test(call)) { if (/^(get|has|includes|indexOf)$/.test(call)) hard.add(value); else needles.push([value, f]); return; }
        else unit(p, [value]);
        return;
      }
      if (n.type === 'Identifier' && GEO.test(n.name as string)) needles.push([n.name as string, f]);
      if (n.type === 'TemplateLiteral' && up?.type !== 'TaggedTemplateExpression') {
        const q = n.quasis as (N & { value: { cooked: string } })[], e = n.expressions as N[];
        if (q.some((x) => GEO.test(x.value.cooked))) {
          // საზღვრებს კოდიდან ვიღებთ: ნაწილების ადგილს სხვადასხვა პარსერი სხვადასხვანაირად ითვლის
          const t: Token[] = []; let at = n.start + 1;
          q.forEach((x, i) => { t.push(x.value.cooked); if (e[i]) { const a = code.lastIndexOf('${', e[i].start), b = code.indexOf('}', e[i].end) + 1; t.push({ lock: [a - n.start, b - n.start], label: '…' }); at = b; } }); void at;
          if (test) for (const x of q) { if (GEO.test(x.value.cooked)) needles.push([x.value.cooked, f]); } else unit(place(n, 'tpl'), t.filter((x) => x !== ''));
        }
      }
      for (const [k, c] of kids(n)) walk(c, k, n, false);
    };
    const r = parse(code, f.endsWith('x')) as { program?: N }; walk((r.program ?? r) as N, '', undefined, false);
  };
  for (const [f, c] of Object.entries(files)) read(f, c, false);
  const inCode = new Set(places.keys());
  for (const [f, c] of Object.entries(tests)) read(f, c, true);
  const tested = new Set(needles.filter(([, f]) => f.startsWith('tests/')).map(([t]) => t));
  const linked: Index['linked'] = {};
  for (const v of inCode) if ((hard.has(v) || tested.has(v)) && places.get(v)!.length > 1) linked[v] = places.get(v)!;
  return { units, linked, needles: [...new Map(needles.filter(([t]) => t.trim().length > 2).map((x) => [x[0], x])).values()] };
}
