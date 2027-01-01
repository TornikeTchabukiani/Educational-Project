import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { readPages, tooEarly } from '../src/content/order';
import { terms } from '../src/content/terms';
import { titles } from '../src/content/titles';

const pages = readPages();
describe('ლოგიკური ჯაჭვი', () => {
  it('ყოველ ტერმინს თავისი სტატია აქვს', () => { for (const [n, , home] of terms) expect(pages.findIndex((q) => q.id === home), n).toBeGreaterThanOrEqual(0); });
  it('ახსნამდე გამოყენებულ ტერმინს ბმული ახლავს', () => { expect(tooEarly(pages).map((b) => `${b.page}: ${b.term} → ${b.home || 'სტატია ჯერ არ არსებობს'}: …${b.near}…`)).toEqual([]); });
  it('სტატიის ყოველი ბმული არსებულ სტატიაზე მიდის', () => { const lost: string[] = []; for (const f of readdirSync('src/content')) if (f.endsWith('.tsx')) for (const m of readFileSync(`src/content/${f}`, 'utf8').matchAll(/<(?:Ref|Later) id="(\w+)"/g)) if (!(m[1] in titles)) lost.push(`${f}: ${m[1]}`); expect(lost).toEqual([]); });
});
