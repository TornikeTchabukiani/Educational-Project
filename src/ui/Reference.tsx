import { chapters, type Page } from '../content/chapters';
import { guides } from '../content/guides';
import { library } from '../model/library';
import { visit } from './Learn';

const all: Page[] = chapters.flatMap((c) => c.pages);

export function Reference({ id }: { id?: string }) {
  const n = all.findIndex((e) => e.id === id);
  if (n >= 0) {
    const page = all[n], k = chapters.findIndex((c) => c.pages.includes(page)), link = (q: Page | undefined, text: string) => q && <a href={`#reference/${q.id}`}><small>{text}</small>{q.title}</a>;
    return <>
      {visit.back && <p className="return"><a className="button" href="#workshop">← სახელოსნოში დაბრუნება</a></p>}
      <p className="back"><a href="#reference">← ცნობარი</a><span>თავი {k + 1}: {chapters[k].title}</span>{page.needs && <span>ეყრდნობა: {page.needs.map((x, i) => <span key={x}>{i > 0 && ', '}<a href={`#reference/${x}`}>{all.find((q) => q.id === x)!.title}</a></span>)}</span>}</p>
      <div key={page.id}>{page.view}</div>
      <nav className="pager" aria-label="სტატიები">{link(all[n - 1], '← წინა')}<span />{link(all[n + 1], 'შემდეგი →')}</nav>
    </>;
  }
  return (
    <div className="catalog">
      <h1>ცნობარი</h1>
      <p className="lead">წაიკითხეთ თანმიმდევრობით: ყოველი სტატია მხოლოდ იმას იყენებს, რაც მანამდე უკვე ახსნილია. წრედები ცოცხალია და სახელოსნოში ერთი დაჭერით იხსნება.</p>
      {chapters.map((c, k) => { const start = chapters.slice(0, k).reduce((s, x) => s + x.pages.length, 0); return (
        <section key={c.title}><h2>{k + 1}. {c.title}</h2><p className="about">{c.about}</p>
          <ol className="index" style={{ counterReset: `n ${start}` }}>{c.pages.map((e) => <li key={e.id}><a href={`#reference/${e.id}`}>{e.title}{e.circuit && <small className="tag">წრედი</small>}</a><span>{e.summary}</span></li>)}</ol></section>); })}
      <section><h2>რა როგორ მუშაობს</h2><p className="about">ყველაფერი, რასაც სახელოსნოში იყენებთ, და მისი სტატია.</p>
        <dl className="parts">{[...new Set([...library.values()].map((d) => d.group))].map((g) => [g, [...library.values()].filter((d) => d.group === g)] as const).map(([g, list]) => <div key={g}><dt>{g}</dt><dd>{list.map((d) => <a key={d.id} href={`#reference/${d.article}`}>{d.name}</a>)}</dd></div>)}
          <div><dt>ხელსაწყოები</dt><dd>{tools.map(([k, name]) => <a key={k} href={`#reference/${guides[k]}`}>{name}</a>)}</dd></div></dl></section>
    </div>
  );
}
const tools: [keyof typeof guides, string][] = [['meter', 'მულტიმეტრი'], ['scope', 'ოსცილოსკოპი'], ['board', 'სამაკეტო დაფა და სადენი'], ['ground', 'მიწა'], ['spice', 'SPICE-ის ინსტრუქცია'], ['solver', 'SPICE-ის მუშაობის პრინციპი'], ['workshop', 'სახელოსნოს სახელმძღვანელო']];
