import type { ReactNode } from 'react';
import { LiveBoard } from '../ui/LiveBoard';
import { analyses } from './Analysis';
import { circuits, type CircuitId } from './circuits';
import { Book } from './Formula';

/** სტატია მონაცემებად: ყოველს ერთი და იგივე აგებულება აქვს, შიგთავსი კი თავისი. */
export interface Entry {
  id: keyof typeof analyses; title: string; summary: string;
  /** უშუალოდ რომელ სტატიებს ეყრდნობა. */
  needs: string[];
  brief?: ReactNode;
  /** ფიზიკური შინაარსი და მათემატიკა. */
  body: ReactNode;
  /** ცოცხალი წრედი: განმარტება და, თუ საჭიროა, საკუთარი დაფა მართვით. */
  live?: ReactNode; board?: ReactNode;
  after?: ReactNode; change?: ReactNode; remember?: ReactNode;
  quiz?: [question: string, answer: ReactNode][];
  pages: string;
}

/** წყვეტს, რომელი დაფა ეკუთვნის სტატიას; მაგნიტურ ველს წრედის ნაცვლად ნახაზი აქვს. */
const has = (id: string): id is CircuitId => id in circuits;

export function Article({ entry: e, circuit = false }: { entry: Entry; circuit?: boolean }) {
  const Analyse = analyses[e.id], board = e.board ?? (has(e.id) && <LiveBoard initial={circuits[e.id as CircuitId]} origin={{ id: e.id, title: e.title }} />);
  return (
    <article>
      <h1>{e.title}</h1>
      {circuit ? <><p className="lead">{e.summary}</p>{board}<h2>როგორ მუშაობს</h2>{e.body}</>
        : <>{e.brief && <div className="brief"><h2>მოკლედ</h2><p>{e.brief}</p></div>}{e.body}{board && <><h2>ცოცხალი წრედი</h2>{e.live}{board}</>}</>}
      <Analyse />
      {e.after}
      {e.change && <><h2>სცადეთ თავად</h2><p>{e.change}</p></>}
      {e.remember && <p className="remember"><b>დავიმახსოვროთ!</b> {e.remember}</p>}
      {e.quiz && <><h2>შევამოწმოთ თავი</h2>{e.quiz.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</>}
      <footer><b>წყარო.</b> <Book pages={e.pages} /></footer>
    </article>
  );
}
