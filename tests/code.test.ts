import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { explain } from '../src/code/explain';
import { fresh, readLabels, readProgram, stamp } from '../src/code/program';
import { numbers, piece, SerialLog } from '../src/code/serial';
import { likeOf } from '../src/model/copy';
import type { Lang } from '../src/model/types';
import { emptyProject, parseProject, store } from '../src/ui/store';

/** ნამდვილი კომპილატორის ჟურნალები: კოდი, რომელშიც ერთი შეცდომაა დაშვებული, და avr-gcc-ის პასუხი. */
const cases = JSON.parse(readFileSync(new URL('./fixtures/errors.json', import.meta.url), 'utf8')) as Record<string, { lang: Lang; code: string; log: string }>;
const of = (k: string) => { const c = cases[k]; return explain(c.log, c.code, c.lang); };

describe('კომპილატორის შეცდომები ქართულად', () => {
  it.each([
    ['semicolon', 6, 25, 'წერტილმძიმე ; აკლია'], ['semicolon-end', 6, 13, 'წერტილმძიმე'], ['semicolon-var', 1, 13, 'წერტილმძიმე'], ['brace-end', 8, 1, '} აკლია'], ['brace-func', 4, 1, 'მეორის შიგნით'], ['brace-extra', 4, 1, 'ზედმეტი ფრჩხილია'], ['paren', 6, 24, ') აკლია'], ['paren-if', 6, 30, ') აკლია'],
    ['case', 6, 3, 'digitalWrite'], ['case2', 6, 3, 'Serial'], ['case3', 6, 20, 'HIGH'], ['undeclared', 6, 16, 'სახელი led'], ['undeclared-fn', 6, 3, 'ფუნქცია blinkTwice'], ['type', 1, 1, 'int'], ['member', 6, 10, 'printn'], ['few', 6, 18, 'მას 2 მნიშვნელობა'], ['many', 6, 13, 'მას 1 მნიშვნელობა'],
    ['georgian', 6, 7, 'ქართული ასოა'], ['quotes', 6, 18, 'ბრჭყალები'], ['string', 6, 18, 'დამხურავი "'], ['header', 1, 10, 'LiquidCrystal.h'], ['redef', 2, 5, 'პირველ ხაზზე'], ['redef-fn', 8, 6, 'მე-5 ხაზზე'], ['global-call', 1, 8, 'ფუნქციის გარეთ'], ['global-assign', 2, 1, 'ფუნქციის გარეთ'], ['else', 8, 3, 'if'],
    ['const', 7, 9, 'მუდმივაა'], ['lvalue', 6, 24, 'შედარება'], ['define', 1, 15, 'ზედმეტია'], ['for', 6, 21, 'for'], ['comma', 6, 19, 'მძიმე აკლია'], ['hash', 1, 2, '#inclde'], ['c-semicolon', 3, 17, 'წერტილმძიმე'], ['c-undeclared', 2, 3, 'DDRB'], ['c-header', 1, 10, 'avr/oi.h'], ['c-few', 4, 3, 'მას 1 მნიშვნელობა'],
  ] as const)('%s', (k, line, col, text) => { const [p] = of(k); expect([p.line, p.col]).toEqual([line, col]); expect(p.text).toContain(text); });
  it('დაკავშირების შეცდომას ხაზი არ აქვს, მაგრამ მიზეზი ჩანს', () => { expect(of('loop-missing')[0].line).toBeUndefined(); expect(of('loop-missing')[0].text).toContain('loop'); expect(of('c-nomain')).toHaveLength(1); expect(of('c-nomain')[0].text).toContain('main'); expect(of('c-delay')[0]).toMatchObject({ line: 3, hint: expect.stringContaining('util/delay.h') }); });
  it('ერთ შეცდომას გამოძახილები არ მოსდევს', () => { for (const [k, c] of Object.entries(cases)) if (c.log) expect(of(k), k).toHaveLength(1); });
  it('ყოველ ახსნას ინგლისური ვარიანტიც აქვს, კომპილატორის ტექსტი კი უცვლელია', () => {
    for (const [k, c] of Object.entries(cases)) if (c.log) for (const p of of(k)) { expect(p.en.text, k).toMatch(/^[\x20-\x7e…]+$/); expect(!!p.en.hint, k).toBe(!!p.hint); expect(p.text, k).toMatch(/[ა-ჰ]/); expect(c.log, k).toContain(p.raw.replace(/^(sketch\.ino|main\.c):[\d:]+ (error: )?/, '')); }
    expect(of('semicolon')[0].raw).toBe("sketch.ino:7:3: error: expected ';' before 'delay'");
  });
  it('უცნობი შეცდომაც ჩანს და ახსნაში კოდი HTML-ად არ რჩება', () => { expect(of('pointer')[0].raw).toContain('pointer'); expect(explain('რაღაც სხვა', '', 'ino')[0].raw).toBe('რაღაც სხვა'); });
});

describe('პროგრამა წრედის ფაილში', () => {
  const p = { lang: 'ino' as const, code: 'void setup() {}', image: 'AAAA', of: stamp('ino', 'void setup() {}'), flash: 3, ram: 1 };
  it('თარგმანი მხოლოდ იმ კოდს ეკუთვნის, რომლიდანაც მიიღეს', () => { expect(fresh(p)).toBe(true); expect(fresh({ ...p, code: 'void setup() { }' })).toBe(false); expect(fresh({ ...p, lang: 'c' })).toBe(false); });
  it('დაზიანებული ჩანაწერი კოდს არ კარგავს', () => { expect(readProgram(p)).toEqual(p); expect(readProgram({ ...p, image: '<b>' })).toEqual({ lang: 'ino', code: p.code }); expect(readProgram({ ...p, of: 'x' })).toEqual({ lang: 'ino', code: p.code }); expect(readProgram({ code: 5 })).toBeUndefined(); expect(readProgram(undefined)).toBeUndefined(); });
  it('ფაილის გახსნისას პროგრამა რჩება, ასლსაც მიჰყვება', () => {
    const part = { uuid: 'a', ref: 'A1', def: 'nano', params: {}, board: {}, sch: { x: 0, y: 0, rot: 0 }, program: p }, j = { format: 'electro-project', version: 2, uuid: 'p', title: 't', source: 'schematic', parts: [part], jumpers: [], instruments: [] }, q = parseProject(JSON.stringify(j));
    expect(q.parts[0].program).toEqual(p); expect(likeOf(q.parts[0]).program).toEqual(p); expect(parseProject(JSON.stringify({ ...j, parts: [{ ...part, program: undefined }] })).parts[0].program).toBeUndefined();
  });
  it('„უკან“ წრედს აბრუნებს, კოდს კი არ ეხება', () => {
    const q = { uuid: 'n1', ref: 'A1', def: 'nano', params: {}, board: {}, sch: { x: 0, y: 0, rot: 0 } }; store.edit({ ...emptyProject(), parts: [q] }); store.edit({ ...store.get().project, title: 'ორი' });
    store.edit({ ...store.get().project, parts: [{ ...q, program: p }] }, false); store.undo(); expect(store.get().project.title).toBe('ჩემი წრედი'); expect(store.get().project.parts[0].program).toEqual(p); store.redo(); expect(store.get().project.parts[0].program).toEqual(p);
  });
});

describe('სერიალური პლოტერი', () => {
  const bytes = (s: string) => new TextEncoder().encode(s);
  it('რიცხვებს სახელებით და უსახელოდაც პოულობს, ჩვეულებრივ წინადადებას კი არ ეხება', () => {
    expect(numbers('U:2.5, I:0.1')).toEqual([['U', 2.5], ['I', 0.1]]); expect(numbers('ტემპერატურა: -3.5\tსინათლე=812')).toEqual([['ტემპერატურა', -3.5], ['სინათლე', 812]]); expect(numbers('1 2.5,-3e2')).toEqual([['1', 1], ['2', 2.5], ['3', -300]]);
    expect(numbers('გავიდა 5 წამი')).toEqual([]); expect(numbers('')).toEqual([]); expect(numbers('sin:0.5,cos:nan')).toEqual([['sin', 0.5]]);
  });
  it('ტექსტი ნაწილებად მოდის: ხაზი და ქართული ასო არ იხლიჩება', () => {
    const l = new SerialLog(), all = bytes('ძაბვა:1.5\r\nძაბვა:2\r\n'); for (let i = 0; i < all.length; i++) { const end = all[i] === 10 ? [i / 100] : []; l.tick(i / 100); l.feed(all.slice(i, i + 1), end); }
    expect(l.lines.map((x) => x.text)).toEqual(['ძაბვა:1.5', 'ძაბვა:2']); expect(l.series.get('ძაბვა')!.v).toEqual([1.5, 2]); expect(l.series.get('ძაბვა')!.t[1]).toBeGreaterThan(l.series.get('ძაბვა')!.t[0]);
    l.feed(bytes('დაუმთ'), []); l.clear(); l.feed(bytes('ავრებელი\n'), [9]); expect(l.lines.at(-1)!.text).toBe('დაუმთავრებელი'); expect(l.lines).toHaveLength(1);
  });
  it('ჩართვიდან გამორთვამდე ყველა მონაცემი რჩება, მოკლე ნახტომიც', () => {
    const l = new SerialLog(); l.record(true); for (let i = 0; i < 500000; i++) if (i % 1000 === 0) { const from = i; l.tick((from + 1000) / 1000); l.feed(bytes(Array.from({ length: 1000 }, (_, k) => `x:${from + k === 123457 ? 99 : ((from + k) % 7) / 10}\n`).join('')), Array.from({ length: 1000 }, (_, k) => (from + k) / 1000)); }
    const s = l.series.get('x')!; expect(s.t[0]).toBe(0); expect(s.t.at(-1)).toBeGreaterThan(499.9); expect(s.v.includes(99)).toBe(true); expect(s.t.length).toBeLessThanOrEqual(200000);
    const p = piece(s, 0, 500, 400); expect(p.length).toBeLessThanOrEqual(800); expect(Math.max(...p.map((q) => q[1]))).toBe(99); for (let i = 1; i < p.length; i++) expect(p[i][0]).toBeGreaterThanOrEqual(p[i - 1][0]);
    l.record(false); l.tick(900); l.feed(bytes('x:5\n'), [900]); expect(l.series.get('x')!.t.at(-1)).toBeLessThan(501); expect(l.end).toBe(500); expect(l.lines.at(-1)!.text).toBe('x:5');
    l.record(true); expect(l.series.size).toBe(0); expect(l.start).toBe(900);
  });
  it('ნიშნულს სახელი ერქმევა და იშლება, მერვის შემდეგ ახალი სიგნალი აღარ ემატება', () => {
    const l = new SerialLog(), id = l.mark(2, 'ჩართვა'); l.mark(1, '5', true); expect(l.marks.map((m) => m.text)).toEqual(['5', 'ჩართვა']); l.rename(id, 'გამორთვა'); expect(l.marks[1].text).toBe('გამორთვა'); l.unmark(id); expect(l.marks).toHaveLength(1);
    l.feed(bytes(`${Array.from({ length: 12 }, (_, i) => `s${String.fromCharCode(97 + i)}:${i}`).join(',')}\n`), [1]); expect(l.series.size).toBe(8);
  });
  it('წარწერები ფაილში ინახება, დაზიანებული ჩანაწერი კი იკარგება', () => { expect(readLabels({ title: 'ა', y: 'U, V', names: { U: 'ძაბვა', x: 5 } })).toEqual({ title: 'ა', y: 'U, V', names: { U: 'ძაბვა' } }); expect(readLabels({ title: 7 })).toBeUndefined(); expect(readLabels('x')).toBeUndefined(); });
});
