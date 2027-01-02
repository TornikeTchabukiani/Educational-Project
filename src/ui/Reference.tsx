import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { usePhone } from './device';
import { divisions, inDivision, inTrack, pageOf, placeOf, routes, trackHref, type Division, type Route, type Track } from '../content/divisions';
import type { Page } from '../content/chapters';
import { guides } from '../content/guides';
import { titles } from '../content/titles';
import { UsedIn } from '../content/UsedIn';
import { offered } from '../model/library';
import { Contents } from './Contents';
import { Finder } from './Finder';
import { visit } from './Learn';
import { isRead, mark, useRead } from './read';

const name = (q: Page) => titles[q.id] ?? q.title;
/** აკეცილი თავები ბრაუზერში ინახება, რომ შემდეგ ვიზიტზეც ასე დახვდეს. */
const FOLDS = 'gonieri.folds';
const readFolds = (): string[] => { try { const v: unknown = JSON.parse(localStorage.getItem(FOLDS) ?? '[]'); return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []; } catch { return []; } };

/** რამდენი სტატიაა წაკითხული. სანამ არც ერთი არ არის, მხოლოდ რაოდენობა ჩანს. */
function Progress({ pages }: { pages: Page[] }) {
  const read = useRead(), n = pages.filter((q) => read.includes(q.id)).length;
  return <span className="progress">{n > 0 && <i aria-hidden="true"><b style={{ width: `${(100 * n) / pages.length}%` }} /></i>}<small>{n > 0 ? `${n} / ${pages.length} წაკითხულია` : `${pages.length} სტატია`}</small></span>;
}
const List = ({ pages, from = 0, way }: { pages: Page[]; from?: number; way?: string }) => { const read = useRead(); return <ol className="index" style={{ counterReset: `n ${from}` }}>{pages.map((e) => <li key={e.id} data-read={read.includes(e.id) || undefined}><a href={`#reference/${e.id}${way ? `/${way}` : ''}`}>{name(e)}{e.circuit && <small className="tag">წრედი</small>}{read.includes(e.id) && <small className="sr">წაკითხულია</small>}</a><span>{e.summary}</span></li>)}</ol>; };

/** `id` სტატია, განყოფილება, ქვემიმართულება ან სასწავლო გზაა; `way` ის გზაა, რომლითაც სტატიას კითხულობენ. */
export function Reference({ id, way }: { id?: string; way?: string }) {
  const place = id ? placeOf(id) : undefined; if (place) return <Reading key={id} page={pageOf(id!)!} route={routes.find((r) => r.id === way && r.pages.some((q) => q.id === id))} />;
  const route = routes.find((r) => r.id === id); if (route) return <RoutePage route={route} />;
  const division = divisions.find((d) => d.id === id || d.tracks.some((t) => t.id === id)); if (division) return <Catalog key={division.id} division={division} track={division.tracks.find((t) => t.id === id)} />;
  return <Hub />;
}

function Reading({ page, route }: { page: Page; route?: Route }) {
  const { division, track, chapter } = placeOf(page.id)!, all = route?.pages ?? (division.whole ? inDivision(division) : inTrack(track)), n = all.indexOf(page), tail = route ? `/${route.id}` : '';
  const link = (q: Page | undefined, text: string) => q && <a href={`#reference/${q.id}${tail}`}><small>{text}</small>{name(q)}</a>;
  // სტატიიდან სხვა სტატიაში გადასვლისას კითხვის ადგილს ვიმახსოვრებთ
  const keep = (e: MouseEvent) => { if ((e.target as Element).closest('a[href^="#"]')) history.replaceState({ y: scrollY }, ''); };
  return <div className="reading" onClickCapture={keep}><Contents id={page.id} /><div className="page">
    <Finder drop example={track.example} />
    {(visit.back || visit.from === 'lab' || visit.from === 'projects' || visit.from === 'robotics') && <p className="return"><a className="button" href={`#${visit.from ?? 'workshop'}`}>← {visit.from === 'lab' ? 'ლაბორატორიაში' : visit.from === 'projects' ? 'პროექტების ოთახში' : visit.from === 'robotics' ? 'რობოტიკის ოთახში' : 'სახელოსნოში'} დაბრუნება</a></p>}
    {route && <p className="wayline"><a href={`#reference/${route.id}`}>სასწავლო გზა: {route.name}</a><span>{n + 1} / {all.length}</span></p>}
    <p className="back"><a href={trackHref(division, track)}>← {division.name}{track.name !== chapter.title && `: ${track.name}`}</a><span>თავი: {chapter.title}</span>
      {!!page.needs?.length && <span>ეყრდნობა: {page.needs.map((x, i) => { const other = placeOf(x)!.division; return <span key={x}>{i > 0 && ', '}<a href={`#reference/${x}`}>{pageOf(x)!.title}</a>{other !== division && ` (${other.name.toLowerCase()})`}</span>; })}</span>}</p>
    <div>{page.view}</div>
    {division.whole && <article><footer><UsedIn id={page.id} /></footer></article>}
    <ReadMark id={page.id} />
    <nav className="pager" aria-label="სტატიები">{link(all[n - 1], '← წინა')}<span />{link(all[n + 1], 'შემდეგი →') ?? (route && <a href={`#reference/${route.id}`}><small>გზის დასასრული</small>{route.name}</a>)}</nav>
  </div></div>;
}

/** სტატია წაკითხულად ითვლება, თუ მოსწავლე ბოლომდე ჩავიდა და გვერდზე საკმარისი დრო დაჰყო. ნიშანი ხელითაც იცვლება. */
const ENOUGH = 30_000;
function ReadMark({ id }: { id: string }) {
  const box = useRef<HTMLParagraphElement>(null), done = useRead().includes(id);
  useEffect(() => {
    if (isRead(id)) return; const since = Date.now(); let seen = false, timer = 0;
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; }); io.observe(box.current!);
    timer = window.setInterval(() => { if (seen && Date.now() - since > ENOUGH) { mark(id); clearInterval(timer); } }, 1500);
    return () => { io.disconnect(); clearInterval(timer); };
  }, [id]);
  return <p className="readmark" ref={box}><button aria-pressed={done} onClick={() => mark(id, !done)}>{done ? '✓ წაკითხულია' : 'წაკითხულად მონიშვნა'}</button></p>;
}

const Tabs = ({ now }: { now?: Division }) => <nav className="divisions" aria-label="განყოფილება">{divisions.map((d) => <a key={d.id} href={`#reference/${d.id}`} aria-current={d === now ? 'page' : undefined}>{d.name}</a>)}</nav>;

/** განყოფილების გვერდი: ქვემიმართულებები, თავები და სტატიები. */
function Catalog({ division, track: asked }: { division: Division; track?: Track }) {
  const phone = usePhone(), [folds, setFolds] = useState(readFolds), [busy, setBusy] = useState(false), here = useRef<HTMLDivElement>(null);
  const fold = (list: string[]) => { setFolds(list); try { localStorage.setItem(FOLDS, JSON.stringify(list)); } catch { /* არ არის აუცილებელი */ } };
  const track = asked ?? division.tracks[0], chapters = division.whole ? division.tracks.flatMap((t) => t.chapters) : track.chapters, titlesHere = chapters.map((c) => c.title), all = titlesHere.every((x) => folds.includes(x));
  const jump = (t: Track) => { const n = division.tracks.indexOf(t); if (folds.includes(t.name)) fold(folds.filter((x) => x !== t.name)); requestAnimationFrame(() => here.current?.querySelectorAll('section.chapter')[n]?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })); };
  // ერთგვერდიან განყოფილებაში ქვემიმართულების ბმული შესაბამის თავთან ჩადის
  useEffect(() => { if (division.whole && asked) { const t = setTimeout(() => jump(asked), 80); return () => clearTimeout(t); } }, [division, asked]);
  const lead = phone ? division.lead.replace('ერთი ღილაკით სახელოსნოში გადადის, სადაც მის შეცვლას შეძლებ', 'იქვე ირთვება, მის შეცვლას კი ლეპტოპზე ან ტაბლეტზე შეძლებ') : division.lead;
  return (
    <div className="catalog" ref={here}>
      <p className="up"><a href="#reference">← ცნობარი</a></p>
      <Tabs now={division} />
      <Finder example={track.example} onQuery={setBusy} />
      {!busy && <>
        <nav className="tracks" aria-label="ქვემიმართულება">{division.tracks.map((t) => division.whole ? <button key={t.id} onClick={() => jump(t)}>{t.name}</button> : <a key={t.id} href={`#reference/${t.id}`} aria-current={t === track ? 'page' : undefined}>{t.name}</a>)}</nav>
        <h1>{division.whole ? division.name : track.name}</h1>
        <p className="lead">{lead}</p>
        <div className="catalogbar"><Progress pages={division.whole ? inDivision(division) : inTrack(track)} /><button onClick={() => fold(all ? folds.filter((x) => !titlesHere.includes(x)) : [...new Set([...folds, ...titlesHere])])}>{all ? 'თავების გაშლა' : 'თავების აკეცვა'}</button></div>
        {chapters.map((c, k) => { const shut = folds.includes(c.title); return (
          <section className="chapter" key={c.title} data-shut={shut || undefined}><h2><button className="fold" aria-expanded={!shut} onClick={() => fold(shut ? folds.filter((x) => x !== c.title) : [...folds, c.title])}><i aria-hidden="true">{shut ? '▸' : '▾'}</i><span>{k + 1}. {c.title}</span>{shut && <small>{c.pages.length} სტატია</small>}</button></h2>
            {!shut && <><p className="about">{c.about}</p><List pages={c.pages} from={chapters.slice(0, k).reduce((s, x) => s + x.pages.length, 0)} /></>}</section>); })}
      </>}
    </div>
  );
}

/** ცნობარის პირველი გვერდი: ძებნა, განყოფილებები და სასწავლო გზები. */
function Hub() {
  const read = useRead(), [busy, setBusy] = useState(false);
  return (
    <div className="catalog hub">
      <h1>ცნობარი</h1>
      <p className="lead">აირჩიე განყოფილება ან ძებნას მიმართე. თუ არ იცი, საიდან დაიწყო, ერთ-ერთ სასწავლო გზას გაჰყევი.</p>
      <Finder example="კონდენსატორი" onQuery={setBusy} />
      {!busy && <>
        <div className="shelves">{divisions.map((d) => <section key={d.id}><h2><a href={`#reference/${d.id}`}>{d.name}</a></h2><Progress pages={inDivision(d)} />
          <ul>{d.tracks.map((t) => <li key={t.id}><a href={`#reference/${t.id}`}>{t.name}</a>{!d.whole && <span>{t.about}</span>}</li>)}</ul></section>)}</div>
        <h2>სასწავლო გზები</h2>
        <p className="about">სასწავლო გზა მოკლე მარშრუტია, რომელიც სხვადასხვა განყოფილების სტატიებს საჭირო თანმიმდევრობით აერთებს.</p>
        <div className="ways">{routes.map((r) => { const next = r.pages.find((q) => !read.includes(q.id)), begun = r.pages.some((q) => read.includes(q.id)); return <section key={r.id}><h3><a href={`#reference/${r.id}`}>{r.name}</a></h3><p>{r.about}</p><Progress pages={r.pages} />{begun && next && <a className="next" href={`#reference/${next.id}/${r.id}`}>გააგრძელე: {next.title}</a>}</section>; })}</div>
        <Principles />
      </>}
    </div>
  );
}

function RoutePage({ route }: { route: Route }) {
  const read = useRead(), next = route.pages.find((q) => !read.includes(q.id)), begun = route.pages.some((q) => read.includes(q.id));
  return (
    <div className="catalog">
      <p className="up"><a href="#reference">← ცნობარი</a></p>
      <h1>{route.name}</h1><p className="lead">{route.about}</p>
      <div className="catalogbar"><Progress pages={route.pages} />{next && <a className="button go" href={`#reference/${next.id}/${route.id}`}>{begun ? 'გაგრძელება' : 'დაწყება'}</a>}</div>
      <List pages={route.pages} way={route.id} />
    </div>
  );
}

const Principles = () => (
  <><h2>როგორ მუშაობს კომპონენტი?</h2><p className="about">აქ სახელოსნოს ნებისმიერი კომპონენტისა და ხელსაწყოს მუშაობის პრინციპს იპოვი.</p>
    <dl className="parts">{[...new Set(offered.map((d) => d.group))].map((g) => [g, offered.filter((d) => d.group === g)] as const).map(([g, list]) => <div key={g}><dt>{g}</dt><dd>{list.map((d) => <a key={d.id} href={`#reference/${d.article}`}>{d.name}</a>)}</dd></div>)}
      <div><dt>ხელსაწყოები</dt><dd>{tools.map(([k, text]) => <a key={k} href={`#reference/${guides[k]}`}>{text}</a>)}</dd></div></dl></>
);
const tools: [keyof typeof guides, string][] = [['meter', 'მულტიმეტრი'], ['scope', 'ოსცილოსკოპი'], ['board', 'სამაკეტო დაფა და სადენი'], ['ground', 'მიწა'], ['spice', 'SPICE-ის ინსტრუქცია'], ['solver', 'SPICE-ის მუშაობის პრინციპი'], ['workshop', 'სახელოსნოს სახელმძღვანელო']];
