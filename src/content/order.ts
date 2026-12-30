import type { ReactNode } from 'react';
import type { Entry } from './Article';
import { chapters } from './chapters';
import { missing, terms } from './terms';

/** თავები, სადაც ლოგიკური ჯაჭვი უკვე დაცულია. ახალი თავის გადაწერის შემდეგ ეს რიცხვი იზრდება. */
const CHECKED = 8;
export interface Read { text: string; links: string[] }
export interface ReadPage extends Read { id: string; chapter: number }
function read(n: ReactNode): Read {
  if (n == null || typeof n === 'boolean') return { text: '', links: [] };
  if (Array.isArray(n)) return n.map(read).reduce((a, b) => ({ text: a.text + b.text, links: [...a.links, ...b.links] }), { text: '', links: [] });
  if (typeof n === 'object' && 'props' in n) { const p = n.props as { children?: ReactNode; id?: string }, c = read(p.children); return { text: ` ${c.text} `.replace(/^ (?=[^<])|(?<=[^>]) $/g, ''), links: p.id ? [p.id, ...c.links] : c.links }; }
  return { text: String(n), links: [] };
}
/** ფიზიკის სტატიები თანმიმდევრობით, უბრალო ტექსტად. */
export const readPages = (): ReadPage[] => chapters.flatMap((c, k) => c.pages.map((q) => { const e = q as unknown as Entry; return { id: q.id, chapter: k + 1, ...read([e.brief, ' ', e.goals.join(' '), ' ', e.think, e.body, ' ', e.live, ' ', e.after, ' ', e.uses.map(([t, x]) => [t, ' ', x, ' ']), e.myths?.map(([t, x]) => [t, ' ', x, ' ']), e.change, ' ', e.remember, ' ', e.quiz.map((x) => [x[0], ' ', x[1], ' ', x[2], ' '])]) }; }));
/** ტერმინი, რომელიც თავის სტატიამდე ბმულის გარეშე გამოიყენება. */
export function tooEarly(pages: ReadPage[]): { page: string; term: string; home: string; near: string }[] {
  const bad: { page: string; term: string; home: string; near: string }[] = [], at = (id: string) => pages.findIndex((q) => q.id === id), near = (t: string, r: RegExp) => t.slice(Math.max(0, t.search(r) - 40), t.search(r) + 30);
  for (const [term, found, home] of terms) { let known = false; for (const q of pages.slice(0, at(home))) { if (q.links.includes(home)) known = true; if (!known && q.chapter <= CHECKED && found.test(q.text)) { bad.push({ page: q.id, term, home, near: near(q.text, found) }); known = true; } } }
  for (const [term, found] of missing) for (const q of pages) if (q.chapter <= CHECKED && found.test(q.text)) bad.push({ page: q.id, term, home: '', near: near(q.text, found) });
  return bad;
}
