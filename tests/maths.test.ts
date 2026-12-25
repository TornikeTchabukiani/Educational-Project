import { describe, expect, it } from 'vitest';
import type { Entry } from '../src/content/Article';
import { chapters } from '../src/content/chapters';
import { absorbs, linkLevels } from '../src/content/FigPhysics';
import { mathOf } from '../src/content/maths';

const ids = chapters.flatMap((c) => c.pages.map((q) => q.id)), entry = (id: string) => chapters.flatMap((c) => c.pages).find((q) => q.id === id) as unknown as Entry;
const has = (id: string) => mathOf(entry(id)).map((t) => t.id);

describe('სტატიის მათემატიკა', () => {
  it('ფორმულებში გამოყენებული ცნებები თავად მოიძებნება', () => {
    expect(has('gauss')).toEqual(expect.arrayContaining(['cos', 'circle', 'sci']));
    expect(has('rc')).toEqual(expect.arrayContaining(['exp', 'ln']));
    expect(has('breadboard')).not.toContain('cos');
  });
  it('მათემატიკური სტატიის ბმული არსებულ სტატიაზე მიუთითებს', () => { for (const id of ids) for (const t of mathOf(entry(id))) if (t.home) expect(ids).toContain(t.home); });
});
describe('ენერგეტიკული დონეების ანიმაცია', () => {
  it('გამოსხივებისას საბოლოო დონე ყოველთვის დაბალია, შთანთქმისას კი მაღალი', () => {
    for (const m of [0, 1]) for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) for (const key of ['a', 'b', 'm']) {
      if (key === 'm' && a === b) continue;
      const v = linkLevels(key === 'm' ? { m, a: m ? Math.max(a, b) : Math.min(a, b), b: m ? Math.min(a, b) : Math.max(a, b) } : { m, a, b }, key);
      expect(m ? v.b > v.a : v.b < v.a).toBe(true); expect(Math.min(v.a, v.b)).toBeGreaterThanOrEqual(1); expect(Math.max(v.a, v.b)).toBeLessThanOrEqual(6);
    }
  });
  it('ატომი მხოლოდ შესაბამისი ენერგიის ფოტონს შთანთქავს', () => { expect([9, 10.2, 11.5, 12.09, 15].map(absorbs)).toEqual([0, 2, 0, 3, Infinity]); });
});
