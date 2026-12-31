import { describe, expect, it } from 'vitest';
import type { Entry } from '../src/content/Article';
import { chapters } from '../src/content/chapters';
import { absorbs, linkLevels } from '../src/content/FigPhysics';
import { mathOf, topics } from '../src/content/maths';
import { mathChapters } from '../src/content/mathematics';
import { usedIn } from '../src/content/UsedIn';
import { drills } from '../src/content/drills';

const ids = chapters.flatMap((c) => c.pages.map((q) => q.id)), entry = (id: string) => chapters.flatMap((c) => c.pages).find((q) => q.id === id) as unknown as Entry;
const mathIds = mathChapters.flatMap((c) => c.pages.map((q) => q.id));
const has = (id: string) => mathOf(entry(id)).map((t) => t.id);

describe('სტატიის მათემატიკა', () => {
  it('ფორმულებში გამოყენებული ცნებები თავად მოიძებნება', () => {
    expect(has('gauss')).toEqual(expect.arrayContaining(['cos', 'circle', 'sci']));
    expect(has('rc')).toEqual(expect.arrayContaining(['exp', 'ln']));
    expect(has('breadboard')).not.toContain('cos');
  });
  it('ყოველ მათემატიკურ ცნებას თავისი სტატია აქვს', () => { for (const t of topics) expect(mathIds, t.id).toContain(t.home); });
});
describe('მათემატიკის განყოფილება', () => {
  const pages = mathChapters.flatMap((c) => c.pages) as unknown as Entry[];
  it('სტატია მხოლოდ უკვე ახსნილს ეყრდნობა', () => { pages.forEach((q, i) => { for (const n of q.needs) { const k = mathIds.indexOf(n); expect(k, `${q.id} → ${n}`).toBeGreaterThanOrEqual(0); expect(k, `${q.id} → ${n}`).toBeLessThan(i); } }); });
  it('ფიზიკისა და მათემატიკის სტატიებს სხვადასხვა id აქვს', () => { expect(new Set([...ids, ...mathIds, 'maths']).size).toBe(ids.length + mathIds.length + 1); });
  it('ყოველ სტატიას ხუთი კითხვა, თამაში და გამოყენების მაგალითები აქვს', () => { for (const q of pages) { expect(q.quiz.length, q.id).toBeGreaterThanOrEqual(5); expect(q.uses.length, q.id).toBeGreaterThanOrEqual(3); expect(drills[q.id], q.id).toBeTypeOf('function'); } });
  it('ტექსტში მითითებული ყოველი სტატია არსებობს და ყოველი მათემატიკური სტატია ფიზიკას უკავშირდება', () => {
    const links = (n: unknown): string[] => (Array.isArray(n) ? n.flatMap(links) : n && typeof n === 'object' && 'props' in n ? [...(typeof (n.props as { id?: string }).id === 'string' ? [(n.props as { id: string }).id] : []), ...links((n.props as { children?: unknown }).children)] : []);
    for (const q of pages) { const l = links([q.body, q.uses, q.quiz]); for (const x of l) expect([...ids, ...mathIds], `${q.id} → ${x}`).toContain(x); expect(l.some((x) => ids.includes(x)), q.id).toBe(true); }
  });
  it('ფიზიკის სტატიების სია თავად დგება', () => { expect(usedIn('trig').flatMap((c) => c.pages.map((q) => q.id))).toEqual(expect.arrayContaining(['gauss', 'force'])); expect(usedIn('exponent').flatMap((c) => c.pages.map((q) => q.id))).toContain('rc'); });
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
