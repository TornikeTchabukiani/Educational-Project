import type { ReactNode } from 'react';
import { LiveBoard } from '../ui/LiveBoard';
import { analyses } from './Analysis';
import { circuits, type CircuitId } from './circuits';
import { MathBox } from './maths';
import { titles } from './titles';

/** კითხვა: პირობა, მინიშნება (შეიძლება ცარიელი იყოს) და ამოხსნა ნაბიჯებად. */
export type Question = [ask: ReactNode, hint: ReactNode, answer: ReactNode];
/** სტატია მონაცემებად: ყოველს ერთი და იგივე აგებულება აქვს, ხოლო შიგთავსი თავისი. */
export interface Entry {
  id: string; title: string; summary: string;
  /** პირდაპირ რომელ სტატიებს ეყრდნობა. */
  needs: string[];
  brief: ReactNode;
  /** რას შეძლებს მოსწავლე სტატიის შემდეგ. */
  goals: string[];
  /** კითხვა, რომელზეც პასუხი ჯერ თავად უნდა სცადოს; პასუხს სტატია იძლევა. */
  think?: ReactNode;
  body: ReactNode;
  /** ცოცხალი წრედი: განმარტება და, თუ საჭიროა, საკუთარი დაფა მართვით. */
  live?: ReactNode; board?: ReactNode;
  after?: ReactNode;
  uses: [title: string, text: ReactNode][];
  myths?: [wrong: string, right: ReactNode][];
  change?: ReactNode; remember: ReactNode;
  /** სულ მცირე ხუთი, მარტივიდან რთულისკენ. */
  quiz: Question[];
  /** დამატებით წასაკითხი. */
  more?: ReactNode;
  /** მათემატიკის სტატია: მას მათემატიკის მინიშნებები აღარ სჭირდება. */
  maths?: boolean;
}

const has = (id: string): id is CircuitId => id in circuits;
const ranks = ['გახსენება', 'გაგება', 'გამოთვლა', 'გამოყენება', 'გამოწვევა'];

export function Article({ entry: e }: { entry: Entry }) {
  const Analyse = analyses[e.id], board = e.board ?? (has(e.id) && <LiveBoard initial={circuits[e.id as CircuitId]} origin={{ id: e.id, title: e.title }} off={e.id === 'resistance' || e.id === 'lcmeter'} />);
  return (
    <article>
      <h1>{titles[e.id] ?? e.title}</h1>
      <div className="brief"><h2>მოკლედ</h2><p>{e.brief}</p></div>
      <h2>რას ვისწავლით?</h2><ul className="goals">{e.goals.map((g) => <li key={g}>{g}</li>)}</ul>
      {!e.maths && <MathBox entry={e} />}
      {e.think && <div className="think"><p><b>დავფიქრდეთ.</b> {e.think}</p></div>}
      {e.body}
      {board && <><h2>შევისწავლოთ მოქმედი წრედი</h2>{e.live}{board}</>}
      {Analyse && <Analyse />}
      {e.after}
      <h2>გამოყენების მაგალითები</h2><div className="uses">{e.uses.map(([t, x]) => <div key={t}><h3>{t}</h3><p>{x}</p></div>)}</div>
      {e.myths && <><h2>ხშირი შეცდომები</h2>{e.myths.map(([w, r]) => <div className="myth" key={w}><p className="no">✗ „{w}“</p><p>✓ {r}</p></div>)}</>}
      {e.change && <><h2>სცადე შენ თვითონ</h2><p>{e.change}</p></>}
      <p className="remember"><b>დავიმახსოვროთ!</b> {e.remember}</p>
      <h2>შეამოწმე შენი ცოდნა</h2><p>კითხვები მარტივიდან რთულისკენ არის დალაგებული. პასუხის გაცემა ჯერ თავად სცადე და ამოხსნა მხოლოდ ამის შემდეგ გახსენი.</p>
      <ol className="quiz">{e.quiz.map(([q, h, a], i) => <li key={i}><div className="ask"><span className="rank">{i + 1}. {ranks[Math.min(i, 4)]}</span>{q}</div>{h && <details><summary>მინიშნება</summary><div>{h}</div></details>}<details><summary>ამოხსნა</summary><div>{a}</div></details></li>)}</ol>
      {e.more && <footer>{e.more}</footer>}
    </article>
  );
}
