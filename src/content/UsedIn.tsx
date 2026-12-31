import type { Entry } from './Article';
import { divisions } from './divisions';
import { mathOf } from './maths';
import { titles } from './titles';

/** რომელი სტატიები იყენებს ამ მათემატიკას. სია თავად დგება, ამიტომ ახალი სტატია მასში ავტომატურად ჩაიწერება. */
export const usedIn = (id: string) => divisions.filter((d) => !d.whole).flatMap((d) => d.tracks).flatMap((t) => t.chapters).map((c) => ({ title: c.title, pages: c.pages.filter((q) => mathOf(q as unknown as Entry).some((t) => t.home === id)) })).filter((c) => c.pages.length > 0);
export function UsedIn({ id }: { id: string }) {
  const list = usedIn(id); if (!list.length) return null;
  return <div className="usedin"><h2>რომელ სტატიებში დაგჭირდება ეს ცოდნა?</h2><dl className="parts">{list.map((c) => <div key={c.title}><dt>{c.title}</dt><dd>{c.pages.map((q) => <a key={q.id} href={`#reference/${q.id}`} title={titles[q.id]}>{q.title}</a>)}</dd></div>)}</dl></div>;
}
