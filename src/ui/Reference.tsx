import { Ohm } from '../content/Ohm';
import { standard, StandardArticle } from '../content/Standard';

const laws = [{ id: 'ohm', title: 'ომის კანონი', summary: 'როგორ უკავშირდება ერთმანეთს დენი, ძაბვა და წინაღობა.' }];

export function Reference({ id }: { id?: string }) {
  const entry = standard.find((e) => e.id === id);
  if (id === 'ohm' || entry) return <><p className="back"><a href="#reference">← ცნობარი</a></p>{entry ? <StandardArticle key={entry.id} entry={entry} /> : <Ohm />}</>;
  const list = (items: { id: string; title: string; summary: string }[]) => <ul className="index">{items.map((e) => <li key={e.id}><a href={`#reference/${e.id}`}>{e.title}</a><span>{e.summary}</span></li>)}</ul>;
  return (
    <div className="catalog">
      <h1>ცნობარი</h1>
      <p className="lead">თეორია და მზა წრედები. ყოველი წრედი ცოცხალია და სახელოსნოში ერთი დაჭერით იხსნება.</p>
      <section><h2>მოვლენები და კანონები</h2>{list(laws)}</section>
      <section><h2>სტანდარტული წრედები</h2>{list(standard)}</section>
    </div>
  );
}
