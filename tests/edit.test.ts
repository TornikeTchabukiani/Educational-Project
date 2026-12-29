import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseAst } from 'vite';
import { extract, type Parse } from '../src/edit/extract';
import { apply, compose, fits, locate, norm, parts, plain, tidy, type Edit, type Token } from '../src/edit/units';

const parse: Parse = (code, tsx) => parseAst(code, { lang: tsx ? 'tsx' : 'ts' });
const list = (d: string) => (readdirSync(d, { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f)).map((f) => `${d}/${f.replaceAll('\\', '/')}`);
const load = (d: string) => Object.fromEntries(list(d).map((f) => [f, readFileSync(f, 'utf8')]));
const files = load('src'), index = extract(files, load('tests'), parse);
const edit = (u: (typeof index.units)[number], t: Token[] = u.t): Edit => ({ f: u.f, s: u.s, src: u.src, pre: u.pre, kind: u.kind, t });

describe('ტექსტის რედაქტორი', () => {
  it('ერთეულის ადგილი კოდში სწორია', () => { expect(index.units.length).toBeGreaterThan(5000); for (const u of index.units) expect(files[u.f].slice(u.s, u.s + u.src.length)).toBe(u.src); });
  it('ყველა ტექსტის ხელახლა ჩაწერა კოდს არ ცვლის', () => {
    const again: Record<string, string> = {};
    for (const f of Object.keys(files)) { const r = apply(files[f], index.units.filter((u) => u.f === f).map((u) => edit(u))); expect(r.lost, f).toEqual([]); again[f] = r.text; }
    const b = extract(again, {}, parse), a = extract(files, {}, parse), show = (t: Token[]): unknown => tidy(t).map((x) => (typeof x === 'string' ? x : 'lock' in x ? { l: x.label } : { t: x.tag, k: show(x.kids) }));
    expect(b.units.map((u) => [u.f, show(u.t)])).toEqual(a.units.map((u) => [u.f, show(u.t)]));
  });
  it('განსაკუთრებული ნიშნები ყველა სახის ტექსტში უსაფრთხოა', () => {
    const wild = 'ა < ბ & {გ} > `${დ}` \' " \\ &amp; ე';
    for (const kind of ['jsx', 'str', 'attr', 'tpl'] as const) {
      const u = index.units.find((x) => x.kind === kind && !x.tex && x.t.length === 1 && x.src.length > 20)!, r = apply(files[u.f], [edit(u, [wild])]), n = extract({ [u.f]: r.text }, {}, parse);
      expect(n.units.some((x) => plain(x.t) === wild), kind).toBe(true); expect(n.units.length).toBe(index.units.filter((x) => x.f === u.f).length);
    }
  });
  const code = "const a = <p>ერთი <F>{'x^2'}</F> ორი <Ref id=\"ohm\">სამი</Ref>.</p>, b = 'ოთხი', c = 'ოთხი';", one = extract({ 'a.tsx': code }, {}, parse).units, p = one.find((u) => u.kind === 'jsx')!, tex = one.find((u) => u.tex)!;
  it('სიტყვის რიგი, მუქი ტექსტი და შიდა ფორმულა ერთდროულად იცვლება', () => {
    const [t1, f, t2, r, dot] = p.t;
    expect(apply(code, [edit(p, [r, ' ', t1, f, { tag: 'b', kids: ['ახალი'] }, dot]), edit(tex, ['y'])]).text).toContain('<p><Ref id="ohm">სამი</Ref> ერთი <F>{\'y\'}</F><b>ახალი</b>.</p>'); void t2;
  });
  it('კოდის გადაადგილების შემდეგ ადგილი მოიძებნება, ბუნდოვანი კი არა', () => {
    const moved = `// ახალი სტრიქონი\n${code}`; expect(apply(moved, [edit(p, ['ტექსტი'])]).text).toContain('<p>ტექსტი</p>');
    const b = one.find((u) => u.src === "'ოთხი'")!; expect(locate(moved, b, b.src)).toBe(moved.indexOf("'ოთხი'")); expect(locate(moved, { ...b, pre: '?' }, b.src)).toBe(-1);
    expect(apply(code.replace('ერთი', 'სხვა'), [edit(p, ['ტექსტი'])]).lost.length).toBe(1);
  });
  it('გამოქვეყნებული ტექსტის განმეორებითი შეცვლა', () => {
    const e1 = edit(p, ['პირველი']), t = apply(code, [e1]).text; expect(apply(t, [{ ...edit(p, ['მეორე']), at: compose(e1) }]).text).toContain('<p>მეორე</p>');
    const e2 = edit(tex, ['y']), t2 = apply(code, [e2]).text; expect(apply(t2, [edit(p, [p.t[1], ' ბოლო'])], [e2]).text).toContain("<p><F>{'y'}</F> ბოლო</p>");
  });
  it('ეკრანის ტექსტი ნიმუშს ერგება', () => { expect(fits('ერთი x2 ორი სამი.', parts(p.t))).toBe(true); expect(fits('ერთი x2 ორი.', parts(p.t))).toBe(false); expect(norm('B⃗')).toBe('B'); });
});
