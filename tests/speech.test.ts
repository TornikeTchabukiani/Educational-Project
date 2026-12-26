import { describe as group, expect, it } from 'vitest';
import { describe, offers, type Table } from '../src/bot/brain';
import { BASIC, plainText } from '../src/bot/knowledge';
import { situations, sparkle } from '../src/bot/situations';
import { student, type Shelf } from '../src/bot/student';
import { Bench, perform } from '../src/lab/bench';
import { experiments, open } from '../src/lab/experiments';
import { labItems } from '../src/lab/items';

/** ხუთკუნჭულას მეტყველება: შეცდომები, რომლებიც ტექსტის გადახედვისას ვიპოვეთ, აღარ უნდა დაბრუნდეს. */
const RULES: [why: string, bad: RegExp][] = [
  ['ტირის ნაცვლად მძიმე, კავშირი ან „რომელიც“', /\s[–—]\s/], ['უსულო საგანი მრავლობითშიც მხოლობით ზმნას ითანხმებს', /(?<![ა-ჰ])(ქმნიან|მოძრაობენ|იზიდავენ|განიზიდავენ|მოქმედებენ|არიან|დგანან|ხდებიან)(?![ა-ჰ])/], ['ზმნა წინადადების ბოლოს', /(^|[.!?]\s)(სცადეთ|მიუახლოვეთ|დამუხტეთ|გაზარდეთ|დააჭირეთ|დაამატეთ|დამუხტულია)\s/],
  ['„აქვს“ მიცემითს მოითხოვს', /რადგან (სხვადასხვა|ერთნაირი) ნიშნის მუხტი აქვს/], ['„სხვადასხვას“ შემდეგ სახელი მხოლობითშია', /(?<![ა-ჰ])(სხვადასხვა|რამდენიმე|ორი|სამი|ოთხი|ხუთი|\d+) [ა-ჰ]+ებ(ი|ს|ის|ია|მა|ით)(?![ა-ჰ])/], ['ერთი სიტყვა ზედიზედ ორჯერ', /(?<![ა-ჰ])([ა-ჰ]{3,}) \1(?![ა-ჰ])/], ['ორმაგი ნიშანი ან ცარიელი ადგილი', /\s[.,!?]|\.\.|undefined|NaN|\s{2,}/],
];
const check = (text: string, where: string) => { for (const [why, bad] of RULES) expect(text.match(bad)?.[0], `${why} (${where}): ${text}`).toBeUndefined(); };
const table = (b: Bench, passed: number): Table => ({ ...b.view, passed });

group('ხუთკუნჭულა გამართულად ლაპარაკობს', () => {
  it('მზა პასუხები, განმარტებები და ხელსაწყოების აღწერები', () => { for (const s of [...situations, sparkle]) { check(s.ask, s.ask); check(s.answer, s.ask); } for (const [name, , text] of BASIC) check(text, name); for (const t of Object.values(labItems)) { check(t.about, t.name); check(t.how, t.name); } for (const e of experiments) for (const s of e.steps) for (const x of s.slips ?? []) check(x.text, e.id); });
  it('მაგიდის აღწერა ყველა ცდის ყველა ნაბიჯზე', () => { for (const e of experiments) { let b = new Bench(open(e)); for (let n = 0; n <= e.steps.length; n++) { const l = plainText(describe(table(b, n)).body); check(l.replace(/([.!?])(?=[^\s„“).\d])/g, '$1 '), `${e.id} ${n}`); for (const o of offers(table(b, n))) check(o.ask, e.id); if (n < e.steps.length) b = perform(e, n, b.view)!; } } });
});
group('მეხსიერება კონკრეტულ მოსწავლეზეა მიბმული', () => {
  it('მოსწავლეები ერთმანეთში არ ირევა და წაშლაც ცალკეა', () => {
    const data = new Map<string, string>(), shelf: Shelf = { load: (k) => data.get(k) ?? null, save: (k, v) => void data.set(k, v), drop: (k) => void data.delete(k), keys: () => [...data.keys()] };
    student.signIn('ana', shelf); student.write('unknown', ['ა']); student.signIn('luka', shelf); expect(student.read<string[]>('unknown', [])).toEqual([]); student.write('unknown', ['ბ']); student.forget(); expect(student.read<string[]>('unknown', [])).toEqual([]); student.signIn('ana', shelf); expect(student.read<string[]>('unknown', [])).toEqual(['ა']); expect(student.read('unknown', 5)).toBe(5); student.signIn('local');
  });
});
