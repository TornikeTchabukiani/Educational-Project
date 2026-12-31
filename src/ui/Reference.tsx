import { useState } from 'react';
import { usePhone } from './device';
import { chapters, type Chapter, type Page } from '../content/chapters';
import { guides } from '../content/guides';
import { mathChapters } from '../content/mathematics';
import { titles } from '../content/titles';
import { offered } from '../model/library';
import { Contents } from './Contents';
import { visit } from './Learn';

/** ცნობარის ორი განყოფილება: ნუმერაცია და „წინა/შემდეგი“ თითოეულში ცალკეა. */
const divisions: { href: string; name: string; lead: string; chapters: Chapter[] }[] = [
  { href: '#reference', name: 'ფიზიკა და ელექტრონიკა', lead: 'სტატიები თანმიმდევრობით წაიკითხე, რადგან ყოველი მათგანი მხოლოდ უკვე ახსნილ ცნებებს ეყრდნობა. სტატიაში მოცემული წრედი ერთი ღილაკით სახელოსნოში გადადის, სადაც მის შეცვლას შეძლებ.', chapters },
  { href: '#reference/maths', name: 'მათემატიკა', lead: 'აქ სკოლის ის მათემატიკაა აღწერილი, რომელიც ფიზიკის სტატიებში გვხვდება. შეგიძლია თავიდან თანმიმდევრობით წაიკითხო, ან მხოლოდ ის სტატია გახსნა, რომელიც ახლა გჭირდება. ყოველ სტატიაში თამაშია, რომელიც ახალ ამოცანებს უსასრულოდ გთავაზობს.', chapters: mathChapters },
];
const every: Page[] = divisions.flatMap((d) => d.chapters.flatMap((c) => c.pages));

/** აკეცილი თავები ბრაუზერში ინახება, რომ შემდეგ ვიზიტზეც ასე დახვდეს. */
const FOLDS = 'gonieri.folds';
const readFolds = (): string[] => { try { const v: unknown = JSON.parse(localStorage.getItem(FOLDS) ?? '[]'); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []; } catch { return []; } };
const PARTS = 'როგორ მუშაობს კომპონენტი?';

export function Reference({ id }: { id?: string }) {
  const phone = usePhone(), [folds, setFolds] = useState(readFolds);
  const fold = (list: string[]) => { setFolds(list); try { localStorage.setItem(FOLDS, JSON.stringify(list)); } catch { /* არ არის აუცილებელი */ } };
  const division = divisions.find((d) => d.chapters.some((c) => c.pages.some((q) => q.id === id)));
  if (division) {
    const { chapters } = division, all = chapters.flatMap((c) => c.pages), n = all.findIndex((e) => e.id === id), page = all[n], k = chapters.findIndex((c) => c.pages.includes(page)), link = (q: Page | undefined, text: string) => q && <a href={`#reference/${q.id}`}><small>{text}</small>{titles[q.id] ?? q.title}</a>;
    return <div className="reading"><Contents key={page.id} id={page.id} /><div className="page">
      {(visit.back || visit.from === 'lab') && <p className="return"><a className="button" href={visit.from === 'lab' ? '#lab' : '#workshop'}>← {visit.from === 'lab' ? 'ლაბორატორიაში' : 'სახელოსნოში'} დაბრუნება</a></p>}
      <p className="back"><a href={division.href}>← ცნობარი: {division.name}</a><span>თავი {k + 1}: {chapters[k].title}</span>{page.needs && <span>ეყრდნობა: {page.needs.map((x, i) => <span key={x}>{i > 0 && ', '}<a href={`#reference/${x}`}>{every.find((q) => q.id === x)!.title}</a></span>)}</span>}</p>
      <div key={page.id}>{page.view}</div>
      <nav className="pager" aria-label="სტატიები">{link(all[n - 1], '← წინა')}<span />{link(all[n + 1], 'შემდეგი →')}</nav>
    </div></div>;
  }
  const shown = divisions[id === 'maths' ? 1 : 0], names = [...shown.chapters.map((c) => c.title), ...(shown === divisions[0] ? [PARTS] : [])], all = names.every((x) => folds.includes(x));
  const head = (name: string, text: string, n?: number) => { const shut = folds.includes(name); return <h2><button className="fold" aria-expanded={!shut} onClick={() => fold(shut ? folds.filter((x) => x !== name) : [...folds, name])}><i aria-hidden="true">{shut ? '▸' : '▾'}</i><span>{text}</span>{shut && n ? <small>{n} სტატია</small> : null}</button></h2>; };
  return (
    <div className="catalog">
      <h1>ცნობარი</h1>
      <div className="catalogbar"><nav className="divisions" aria-label="განყოფილება">{divisions.map((d) => <a key={d.href} href={d.href} aria-current={d === shown ? 'page' : undefined}>{d.name}</a>)}</nav><button onClick={() => fold(all ? folds.filter((x) => !names.includes(x)) : [...new Set([...folds, ...names])])}>{all ? 'თავების გაშლა' : 'თავების აკეცვა'}</button></div>
      <p className="lead">{phone ? shown.lead.replace('ერთი ღილაკით სახელოსნოში გადადის, სადაც მის შეცვლას შეძლებ', 'იქვე ირთვება, მის შეცვლას კი ლეპტოპზე ან ტაბლეტზე შეძლებ') : shown.lead}</p>
      {shown.chapters.map((c, k) => { const start = shown.chapters.slice(0, k).reduce((s, x) => s + x.pages.length, 0); return (
        <section key={c.title} data-shut={folds.includes(c.title) || undefined}>{head(c.title, `${k + 1}. ${c.title}`, c.pages.length)}{!folds.includes(c.title) && <><p className="about">{c.about}</p>
          <ol className="index" style={{ counterReset: `n ${start}` }}>{c.pages.map((e) => <li key={e.id}><a href={`#reference/${e.id}`}>{titles[e.id] ?? e.title}{e.circuit && <small className="tag">წრედი</small>}</a><span>{e.summary}</span></li>)}</ol></>}</section>); })}
      {shown === divisions[0] && <section data-shut={folds.includes(PARTS) || undefined}>{head(PARTS, PARTS)}{!folds.includes(PARTS) && <><p className="about">აქ სახელოსნოს ნებისმიერი კომპონენტისა და ხელსაწყოს მუშაობის პრინციპს იპოვი.</p>
        <dl className="parts">{[...new Set(offered.map((d) => d.group))].map((g) => [g, offered.filter((d) => d.group === g)] as const).map(([g, list]) => <div key={g}><dt>{g}</dt><dd>{list.map((d) => <a key={d.id} href={`#reference/${d.article}`}>{d.name}</a>)}</dd></div>)}
          <div><dt>ხელსაწყოები</dt><dd>{tools.map(([k, name]) => <a key={k} href={`#reference/${guides[k]}`}>{name}</a>)}</dd></div></dl></>}</section>}
    </div>
  );
}
const tools: [keyof typeof guides, string][] = [['meter', 'მულტიმეტრი'], ['scope', 'ოსცილოსკოპი'], ['board', 'სამაკეტო დაფა და სადენი'], ['ground', 'მიწა'], ['spice', 'SPICE-ის ინსტრუქცია'], ['solver', 'SPICE-ის მუშაობის პრინციპი'], ['workshop', 'სახელოსნოს სახელმძღვანელო']];
