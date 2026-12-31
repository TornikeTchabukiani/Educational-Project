import type { Finding, Issue } from '../model/check';
import { defOf } from '../model/library';
import type { Pair } from '../model/link';

interface Props { findings: Finding[]; issues: Issue[]; hint?: Issue; /** დაფის კომპონენტები, რომლებიც სქემისას შეიძლება შეესაბამებოდეს. */ mates: Pair[]; onLink(from: string, to: string): void; onMatch(): void; drawn: boolean; built: boolean; chosen: string[]; show(ids: string[], where: 'sheet' | 'board'): void; onHint(q?: Issue): void; onClose(): void }
const count = (n: number, one: string) => (n ? [`${n} ${one}`] : []);

/** რომელი სქემის რომელია: დაფაზე მდგომ კომპონენტს სქემის სახელი ენიჭება. */
export function Linker({ mates, onLink, onPick }: { mates: Pair[]; onLink(from: string, to: string): void; onPick?(id: string): void }) {
  return <div className="linker">{mates.map(({ part, options }) => <div key={part.uuid} role="group" aria-label={`${part.ref} სქემაზე`}><span>{onPick ? <button className="plain" title="დაფაზე ჩვენება" onClick={() => onPick(part.uuid)}>{part.ref}</button> : <b>{part.ref}</b>} სქემის რომელია?</span><div className="chips">{options.map((q) => <button key={q.uuid} title={`${part.ref} სქემის ${q.ref}-ია`} onClick={() => onLink(part.uuid, q.uuid)}>{q.ref}<small>{defOf(q.def).params.length ? defOf(q.def).valueText(q.params) : ''}</small></button>)}</div></div>)}</div>;
}

/** სქემის შემოწმება და დაფის შედარება სქემასთან. პროგრამა მხოლოდ მიანიშნებს, დაფას თავად არ აწყობს. */
export function Check({ findings, issues, hint, mates, onLink, onMatch, drawn, built, chosen, show, onHint, onClose }: Props) {
  const wrong = issues.filter((q) => q.k !== 'place' && q.k !== 'wire'), next = mates.length || wrong.find((q) => q.k !== 'extra') ? undefined : issues.find((q) => q.k === 'place' || q.k === 'wire');
  const left = [...count(issues.filter((q) => q.k === 'place').length, 'კომპონენტი'), ...count(issues.filter((q) => q.k === 'wire').length, 'სადენი')];
  const row = (key: string, level: string, text: string, ids: string[], where: 'sheet' | 'board') => <li key={key} className={level}><button disabled={!ids.length} aria-pressed={ids.length > 0 && ids.every((x) => chosen.includes(x))} onClick={() => show(ids, where)}>{text}</button></li>;
  return <section className="panel verify" aria-label="შემოწმება"><h2>შემოწმება<button className="x" aria-label="დახურვა" title="დახურვა" onClick={onClose}>×</button></h2>
    <h3>სქემა</h3>
    {!drawn ? <p>სქემა ცარიელია.</p> : <>{!findings.some((q) => q.level !== 'info') && <p className="good">სქემაზე შეცდომა არ ჩანს.</p>}{findings.length > 0 && <ul>{findings.map((q, i) => row(`${i}`, q.level, q.text, q.ids, 'sheet'))}</ul>}</>}
    <h3>დაფა სქემასთან შედარებით</h3>
    {!drawn ? <p>შედარებისთვის ჯერ სქემა დახაზეთ.</p> : !issues.length ? <p className="good">დაფა სქემას ემთხვევა.</p> : <>
      {wrong.length > 0 && <ul>{wrong.map((q, i) => row(`${i}`, q.k === 'extra' ? 'info' : 'bad', q.text, q.ids, 'board'))}</ul>}
      {mates.length > 0 && <><p>პროგრამამ არ იცის, დაფის ეს კომპონენტები სქემის რომელ კომპონენტებს შეესაბამება. {mates.length > 1 ? 'მიუთითეთ თითოეული ან ღილაკს „შესაბამისობის პოვნა“ დააჭირეთ' : 'ქვემოთ მიუთითეთ'}. დაფაზე ყველაფერი თავის ადგილას დარჩება.</p>
        {mates.length > 1 && <button className="primary" onClick={onMatch}>შესაბამისობის პოვნა</button>}<Linker mates={mates} onLink={onLink} onPick={(id) => show([id], 'board')} /></>}
      {left.length > 0 && mates.length === 0 && <p>{built ? 'დარჩა' : 'დაფა ჯერ ცარიელია. საჭიროა'}: {left.join(' და ')}.</p>}
      {next ? <button className="primary" aria-pressed={!!hint} onClick={() => onHint(hint ? undefined : next)}>{hint ? 'მინიშნების დამალვა' : 'მინიშნება: შემდეგი ნაბიჯი'}</button> : left.length > 0 && !mates.length && <p>ჯერ ზემოთ ნაჩვენები შეცდომა გაასწორეთ.</p>}
      {hint && <p className="step" role="status">{hint.text}{hint.wire ? ` სადენი დადეთ ${hint.wire[0]} და ${hint.wire[1]} ხვრელებს შორის.` : hint.k === 'place' ? ' კომპონენტი მარცხენა პანელში, სიიდან „სქემიდან დაფაზე“, აირჩიეთ.' : ''}</p>}
    </>}
  </section>;
}
