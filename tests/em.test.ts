import { describe, expect, it } from 'vitest';
import { bandOf, circulation, magnetise, strips } from '../src/content/FigEm';

describe('ელექტრომაგნეტიზმის ანიმაციები', () => {
  it('ცირკულაცია მხოლოდ წირის შიგნით გამავალ დენზეა დამოკიდებული', () => { for (const i of [-3, 0, 2]) { expect(circulation(0, i)).toBeCloseTo(2, 2); expect(circulation(1, i)).toBeCloseTo(2, 2); expect(circulation(2, i)).toBeCloseTo(2 + i, 1); expect(circulation(3, i)).toBeCloseTo(0, 2); } });
  it('ხისტ მასალას მეტი ნარჩენი დამაგნიტება აქვს, მარყუჟი კი ჩაკეტილია', () => { expect(magnetise(1, 0, -1, 1)).toBeGreaterThan(0.9); expect(magnetise(0, 0, -1, 1)).toBeLessThan(0.3); for (const h of [0, 1]) for (const a of [0.6, 1]) expect(Math.abs(magnetise(h, a, 1, a) - magnetise(h, a, -1, a))).toBeLessThan(0.12); });
  it('ზოლების ჯამი ზუსტ ფართობს უახლოვდება', () => { expect(strips(0, 6)).toBeGreaterThan(8); expect(strips(0, 4000)).toBeCloseTo(8, 2); expect(strips(1, 4000)).toBeCloseTo(16 / 3, 2); expect(strips(2, 4000)).toBeCloseTo(4 * Math.PI, 2); });
  it('სიხშირეს სწორი უბანი შეესაბამება', () => { expect(bandOf(8)[1]).toBe('რადიოტალღა'); expect(bandOf(9.4)[1]).toBe('მიკროტალღა'); expect(bandOf(14.75)[1]).toBe('ხილული სინათლე'); expect(bandOf(18)[1]).toBe('რენტგენის სხივი'); });
});
