import { useEffect, type ReactNode } from 'react';
import { pageOf } from '../content/divisions';
import { usePhone } from '../ui/device';
import { projectOf, type ProjectEntry } from './list';
import { groups, ready, robots, roomOf } from './names';
import type { ProjectId } from './bench';
import { ProjectRoom } from './Room';

const ranks = ['გაგება', 'გამოთვლა', 'გამოყენება', 'გამოყენება', 'გამოწვევა'];
/** პროექტის სრული აღწერა: გამოთვლა, აწყობა, პროგრამა და კითხვები. */
function Reading({ p, top }: { p: ProjectEntry; top?: ReactNode }) {
  const { title, group } = ready.find((q) => q.id === p.id)!; useEffect(() => { document.title = `${title} · გონიერი`; }, [title]);
  return <div className="project"><div className="phead">
    {top ?? <p className="back"><a href={`#${roomOf(p.id)}`}>← {roomOf(p.id) === 'robotics' ? 'რობოტიკა' : 'პროექტები'}</a><span>{group.name}</span></p>}
      <h1>{title}</h1>
      <p className="lead">{p.lead}</p>
      <p className="needs">სანამ დაიწყებ, ეს სტატიები წაიკითხე: {p.needs.map((id, i) => <span key={id}>{i > 0 && ', '}<a href={`#reference/${id}`}>{pageOf(id)!.title}</a></span>)}.</p>
    </div>
    <div className="reading flat"><div className="page"><article>
      {p.body}
      <h2>შეამოწმე შენი ცოდნა</h2>
      <ol className="quiz">{p.quiz.map(([q, h, a], i) => <li key={i}><div className="ask"><span className="rank">{i + 1}. {ranks[i]}</span>{q}</div>{h && <details><summary>მინიშნება</summary><div>{h}</div></details>}<details><summary>ამოხსნა</summary><div>{a}</div></details></li>)}</ol>
    </article></div></div>
  </div>;
}

/** პროექტების განყოფილება: მაგიდა პირდაპირ იხსნება, აღწერა კი ღილაკით ამოდის. ტელეფონზე მხოლოდ აღწერა იკითხება. */
export function Projects({ id, sub, robotics = false }: { id?: string; sub?: string; /** რობოტიკის ოთახი. */ robotics?: boolean }) {
  const home = robotics ? 'arm' : 'irrigation', list = robotics ? robots : groups;
  const phone = usePhone(), p = projectOf(id), guide = sub === 'guide', open = (on: boolean) => { const q = p ?? projectOf(home)!; location.hash = `${roomOf(q.id)}/${q.id}${on ? '/guide' : ''}`; };
  useEffect(() => { if (!guide || phone) return; const f = (e: KeyboardEvent) => { if (e.key === 'Escape') open(false); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [guide, phone]);
  if (phone && p) return <Reading key={p.id} p={p} />;
  if (phone) return <div className="catalog projects">
    <h1>{robotics ? 'რობოტიკა' : 'პროექტები'}</h1>
    <p className="lead">აქ ცალკეული ნაწილებისგან სრულ მოწყობილობებს ვაწყობთ. პროექტის აღწერას ტელეფონზეც წაიკითხავთ, მაგიდა კი დიდ ეკრანზე იხსნება.</p>
    {list.map((g) => <section key={g.id}><h2>{g.name}</h2><p className="about">{g.about}</p><ul className="plist">{g.list.map(([title, about, to]) => <li key={title} data-ready={!!to || undefined}>{to ? <a href={`#${roomOf(to)}/${to}`}><b>{title}</b><span>{about}</span></a> : <div><b>{title}</b><span>{about}</span><small>მზადდება</small></div>}</li>)}</ul></section>)}
  </div>;
  const shown = p ?? projectOf(home)!;
  return <ProjectRoom key={shown.id} project={shown.id as ProjectId} openGuide={open} guide={guide ? <div className="benchread" role="dialog" aria-label="როგორ მუშაობს სისტემა"><Reading p={shown} top={<p className="readbar"><b>როგორ მუშაობს?</b><button onClick={() => open(false)}>დახურვა ×</button></p>} /></div> : undefined} />;
}
