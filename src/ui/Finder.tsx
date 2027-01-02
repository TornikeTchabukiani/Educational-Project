import { useDeferredValue, useMemo, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import { circuits, type CircuitId } from '../content/circuits';
import { pageOf } from '../content/divisions';
import { drawings, withSheet } from '../content/schematics';
import { experiments, open } from '../lab/experiments';
import { labItems } from '../lab/items';
import { lab } from '../lab/store';
import { defOf } from '../model/library';
import { ready, roomOf } from '../projects/names';
import { find, ownerOf, type Hit, type Kind } from '../search/find';
import { usePhone } from './device';
import { visit } from './Learn';
import { store } from './store';

const names: Record<Kind, string> = { project: 'პროექტები', article: 'სტატიები', circuit: 'მზა წრედები', part: 'სახელოსნოს კომპონენტები', lab: 'ცდები', tool: 'ლაბორატორიის ხელსაწყოები' };
/** რა იხსნება დაჭერისას: ეს კურსორის მიტანისას იწერება. */
const opens: Record<Kind, string> = { project: 'პროექტის გახსნა', article: 'სტატიის გახსნა', circuit: 'წრედის სახელოსნოში გახსნა', part: 'სახელოსნოში პოვნა', lab: 'ცდის ლაბორატორიაში გახსნა', tool: 'ლაბორატორიაში პოვნა' };
const FEW = 5;

/** მზა წრედი სახელოსნოში იხსნება; წინა წრედი ღილაკით „უკან“ ბრუნდება. */
export function openCircuit(id: string) {
  const c = circuits[id as CircuitId], owner = ownerOf(id), drawing = drawings[id];
  const own = ready.find((q) => q.id === id); store.open(drawing ? withSheet(c, drawing) : c, own ? { id, title: own.title, page: roomOf(own.id) } : { id: owner, title: pageOf(owner)?.title ?? c.title });
}
function go(h: Hit) {
  if (h.kind === 'circuit') { openCircuit(h.id); location.hash = 'workshop'; }
  else if (h.kind === 'lab') { const e = experiments.find((x) => x.id === h.id)!; lab.open(open(e), e.article); location.hash = 'lab'; }
  else if (h.kind === 'part') { visit.seek = defOf(h.id).name.split(' · ')[0]; location.hash = 'workshop'; }
  else if (h.kind === 'tool') { visit.seek = labItems[h.id as keyof typeof labItems].name; location.hash = 'lab'; }
}
/** სტატია სახელოსნოდან ან ლაბორატორიიდან იხსნება: დაბრუნების ღილაკმა უნდა იცოდეს, საიდან მოვედით. */
const leave = () => { const at = location.hash; if (at !== '#lab' && at !== '#workshop') return; visit.from = at === '#lab' ? 'lab' : 'workshop'; visit.back = visit.from === 'lab' ? undefined : visit.now; };

/** ისრებით გადაადგილება საძიებო ველსა და შედეგებს შორის. */
export function walk(e: KeyboardEvent<HTMLElement>, clear: () => void) {
  if (e.key === 'Escape') { clear(); return; } if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
  const list = [...e.currentTarget.querySelectorAll<HTMLElement>('input[type=search],.hit')], n = list.indexOf(document.activeElement as HTMLElement); if (n < 0) return;
  e.preventDefault(); list[Math.max(0, Math.min(list.length - 1, n + (e.key === 'ArrowDown' ? 1 : -1)))].focus();
}

/** შედეგები სახეობების მიხედვით. `take` მაშინ გვჭირდება, როცა შედეგი იმავე გვერდზე იხსნება. */
export function Results({ q, kinds, take, busy, title, none }: { q: string; kinds: readonly Kind[]; take?: (h: Hit) => boolean; /** სიმულაცია ჩართულია: წრედის შეცვლა ახლა არ შეიძლება. */ busy?: boolean; title?: string; none?: string }) {
  const late = useDeferredValue(q), found = useMemo(() => find(late, kinds), [late, kinds]), [more, setMore] = useState<Kind[]>([]);
  if (!found.size) return none && late.trim().length > 1 ? <p className="nohit" role="status">{none}</p> : null;
  return (
    <div className="hits">{title && <p className="hitshead">{title}</p>}
      {kinds.filter((k) => found.has(k)).map((k) => { const list = found.get(k)!, all = more.includes(k); return (
        <section key={k} aria-label={names[k]}><h3>{names[k]}</h3><ul>
          {(all ? list : list.slice(0, FEW)).map((h) => <li key={h.id}>{k === 'article' || k === 'project'
            ? <a className="hit" href={`#${k === 'project' ? roomOf(h.id) : 'reference'}/${h.id}`} onClick={leave}><b>{h.title}</b><small>{h.note}</small></a>
            : <button className="hit" title={opens[k]} disabled={busy && k === 'circuit'} onClick={() => { if (!take?.(h)) go(h); }}><b>{h.title}</b><small>{h.note}</small></button>}</li>)}
        </ul>{list.length > FEW && <button className="morehits" aria-expanded={all} onClick={() => setMore(all ? more.filter((x) => x !== k) : [...more, k])}>{all ? 'ნაკლების ჩვენება' : `კიდევ ${list.length - FEW}`}</button>}</section>); })}
    </div>
  );
}

const ALL: Kind[] = ['project', 'article', 'circuit', 'lab', 'part', 'tool'], READ: Kind[] = ['project', 'article'];
/** ცნობარის ძებნა. სტატიის გვერდზე (`drop`) შედეგები ველის ქვეშ იშლება. */
export function Finder({ drop, example, onQuery }: { drop?: boolean; /** მაგალითი იმ თემიდან, რომელიც ახლა გახსნილია. */ example: string; onQuery?: (on: boolean) => void }) {
  const [q, put] = useState(''), box = useRef<HTMLDivElement>(null), phone = usePhone(), set = (v: string) => { put(v); onQuery?.(v.trim().length > 1); };
  return (
    <div className={`finder${drop ? ' drop' : ''}`} role="search" ref={box} onKeyDown={(e) => walk(e, () => { set(''); focusIn(box); })} onBlur={(e) => { if (drop && !e.currentTarget.contains(e.relatedTarget)) set(''); }}>
      <input type="search" aria-label="ძებნა" placeholder={phone ? 'სტატიის ძებნა' : `ძებნა, მაგ. ${example}`} value={q} onChange={(e) => set(e.target.value.slice(0, 60))} />
      <Results q={q} kinds={phone ? READ : ALL} none="ვერაფერი მოიძებნა. სხვა სიტყვა სცადე." />
    </div>
  );
}
const focusIn = (box: RefObject<HTMLDivElement | null>) => box.current?.querySelector('input')?.focus();
