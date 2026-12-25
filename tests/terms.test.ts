import { describe, expect, it } from 'vitest';
import type { ReactNode } from 'react';
import type { Entry } from '../src/content/Article';
import { chapters } from '../src/content/chapters';
import { missing, terms } from '../src/content/terms';

/** თავები, სადაც ლოგიკური ჯაჭვი უკვე დაცულია. ახალი თავის გადაწერის შემდეგ ეს რიცხვი იზრდება. */
const CHECKED = 1;
type Node = { text: string; links: string[] };
function read(n: ReactNode): Node {
  if (n == null || typeof n === 'boolean') return { text: '', links: [] };
  if (Array.isArray(n)) return n.map(read).reduce((a, b) => ({ text: a.text + b.text, links: [...a.links, ...b.links] }), { text: '', links: [] });
  if (typeof n === 'object' && 'props' in n) { const p = n.props as { children?: ReactNode; id?: string }, c = read(p.children); return { text: ` ${c.text} `.replace(/^ (?=[^<])|(?<=[^>]) $/g, ''), links: p.id ? [p.id, ...c.links] : c.links }; }
  return { text: String(n), links: [] };
}
const pages = chapters.flatMap((c, k) => c.pages.map((q) => { const e = q as unknown as Entry; return { id: q.id, chapter: k + 1, ...read([e.brief, ' ', e.goals.join(' '), ' ', e.think, e.body, ' ', e.live, ' ', e.after, ' ', e.uses.map(([t, x]) => [t, ' ', x, ' ']), e.myths?.map(([t, x]) => [t, ' ', x, ' ']), e.change, ' ', e.remember, ' ', e.quiz.map((x) => [x[0], ' ', x[1], ' ', x[2], ' '])]) }; }));
const at = (id: string) => pages.findIndex((q) => q.id === id);

describe('ლოგიკური ჯაჭვი', () => {
  it('ყოველ ტერმინს თავისი სტატია აქვს', () => { for (const [n, , home] of terms) expect(at(home), n).toBeGreaterThanOrEqual(0); });
  it('ახსნამდე გამოყენებულ ტერმინს ბმული ახლავს', () => {
    const bad: string[] = [];
    for (const [name, found, home] of terms) { let known = false; for (const q of pages.slice(0, at(home))) { if (q.links.includes(home)) known = true; if (!known && q.chapter <= CHECKED && found.test(q.text)) { bad.push(`${q.id}: ${name} → ${home}: …${q.text.slice(Math.max(0, q.text.search(found) - 40), q.text.search(found) + 30)}…`); known = true; } } }
    for (const [name, found] of missing) for (const q of pages) if (q.chapter <= CHECKED && found.test(q.text)) bad.push(`${q.id}: ${name}, სტატია ჯერ არ არსებობს`);
    expect(bad).toEqual([]);
  });
});
