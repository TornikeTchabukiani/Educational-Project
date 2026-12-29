import { describe, expect, it } from 'vitest';
import { readPages, tooEarly } from '../src/content/order';
import { terms } from '../src/content/terms';

const pages = readPages();
describe('ლოგიკური ჯაჭვი', () => {
  it('ყოველ ტერმინს თავისი სტატია აქვს', () => { for (const [n, , home] of terms) expect(pages.findIndex((q) => q.id === home), n).toBeGreaterThanOrEqual(0); });
  it('ახსნამდე გამოყენებულ ტერმინს ბმული ახლავს', () => { expect(tooEarly(pages).map((b) => `${b.page}: ${b.term} → ${b.home || 'სტატია ჯერ არ არსებობს'}: …${b.near}…`)).toEqual([]); });
});
