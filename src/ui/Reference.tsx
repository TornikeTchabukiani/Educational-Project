import type { ReactNode } from 'react';
import { Charge, Current, Resistance, Voltage } from '../content/Basics';
import { Ohm } from '../content/Ohm';
import { standard, StandardArticle } from '../content/Standard';

interface Page { id: string; title: string; summary: string; needs?: string[]; view: ReactNode }
/** სტატიები სასწავლო თანმიმდევრობით: ყოველი შემდეგი მხოლოდ უკვე ახსნილ ცნებებს იყენებს. */
const laws: Page[] = [
  { id: 'charge', title: 'ელექტრული მუხტი', summary: 'ატომი, მუხტის ნიშანი, კულონის კანონი და ელექტრული ველი.', view: <Charge /> },
  { id: 'voltage', title: 'ელექტრული ძაბვა', summary: 'რა აიძულებს მუხტს იმოძრაოს. ბატარეა და მისი ტევადობა.', view: <Voltage /> },
  { id: 'current', title: 'ელექტრული დენი', summary: 'მუხტების მიმართული მოძრაობა და ამპერმეტრი.', view: <Current /> },
  { id: 'resistance', title: 'ელექტრული წინაღობა', summary: 'რატომ ეწინააღმდეგება ნივთიერება დენს. ფერადი კოდი.', view: <Resistance /> },
  { id: 'ohm', title: 'ომის კანონი', summary: 'როგორ უკავშირდება ერთმანეთს დენი, ძაბვა და წინაღობა.', view: <Ohm /> },
];
const ready: Page[] = standard.map((e) => ({ ...e, view: <StandardArticle key={e.id} entry={e} /> }));
const all = [...laws, ...ready];

export function Reference({ id }: { id?: string }) {
  const n = all.findIndex((e) => e.id === id);
  if (n >= 0) {
    const page = all[n], link = (q: Page | undefined, text: string) => q && <a href={`#reference/${q.id}`}><small>{text}</small>{q.title}</a>;
    return <>
      <p className="back"><a href="#reference">← ცნობარი</a>{page.needs && <span>ჯერ წაიკითხეთ: {page.needs.map((x, i) => <span key={x}>{i > 0 && ', '}<a href={`#reference/${x}`}>{all.find((q) => q.id === x)!.title}</a></span>)}</span>}</p>
      <div key={page.id}>{page.view}</div>
      <nav className="pager" aria-label="სტატიები">{link(all[n - 1], '← წინა')}<span />{link(all[n + 1], 'შემდეგი →')}</nav>
    </>;
  }
  const list = (items: Page[]) => <ol className="index">{items.map((e) => <li key={e.id}><a href={`#reference/${e.id}`}>{e.title}</a><span>{e.summary}</span></li>)}</ol>;
  return (
    <div className="catalog">
      <h1>ცნობარი</h1>
      <p className="lead">წაიკითხეთ თანმიმდევრობით: ყოველი სტატია წინაზე დგას. წრედები ცოცხალია და სახელოსნოში ერთი დაჭერით იხსნება.</p>
      <section><h2>მოვლენები და კანონები</h2>{list(laws)}</section>
      <section><h2>სტანდარტული წრედები</h2>{list(ready)}</section>
    </div>
  );
}
