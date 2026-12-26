import { useEffect, useRef, useState } from 'react';
import { ask, offers, unknown, type Answer, type Offer, type Table } from '../bot/brain';
import { visit } from './Learn';

const Read = ({ page, head, text }: { page: string; head?: string; text: string }) => <a className="button" href={`#reference/${page}`} onClick={() => { visit.from = 'lab'; visit.back = undefined; visit.head = head; }}>{text}</a>;
/** ბოლო პასუხი: ფანჯრის დახურვის შემდეგ არ იკარგება. */
let last: { id: string; q: string; a: Answer } | undefined;
/** საუბარი ხუთკუნჭულასთან: მზა კითხვები, საკუთარი კითხვა და მოკლე პასუხი ბმულით. */
export function BotChat({ table, look, think, rest, close }: { close: () => void; table: () => Table; /** რომელ საგანს ეხება პასუხი. */ look: (at?: string) => void; think: (on: boolean) => void; rest: () => void }) {
  const [text, setText] = useState(''), [said, setSaid] = useState<{ q: string; a?: Answer } | undefined>(() => (last?.id === table().project.uuid ? last : undefined)), [list, setList] = useState<Offer[]>(() => offers(table())), [missed, setMissed] = useState<string[]>(), field = useRef<HTMLInputElement>(null), body = useRef<HTMLDivElement>(null), turn = useRef(0);
  useEffect(() => { if (innerWidth > 720) field.current?.focus({ preventScroll: true }); return () => { turn.current = -1; look(); think(false); }; }, []);
  useEffect(() => { body.current?.scrollTo({ top: 0 }); }, [said]);
  const show = (q: string, a: Answer) => { setSaid({ q, a }); last = { id: table().project.uuid, q, a }; look(a.at); setList(offers(table()).filter((o) => o.ask !== q)); };
  const put = async (q: string, reply?: () => Answer) => {
    if (!q.trim()) return; const n = ++turn.current; setText(''); setMissed(undefined); setSaid({ q }); think(true);
    // მცირე პაუზა, რომ ახალი პასუხი ძველში არ აირიოს
    const [a] = await Promise.all([Promise.resolve(reply ? reply() : ask(q, table())).catch((): Answer => ({ kind: 'unknown', body: 'რაღაც ამერია. კიდევ ერთხელ მკითხეთ.' })), new Promise((r) => setTimeout(r, 320))]); if (turn.current !== n) return; think(false); show(q, a);
  };
  const a = said?.a;
  return (
    <div className="botchat" onKeyDown={(e) => { if (e.key === 'Escape') close(); }}>
      <div className="botsaid" ref={body} aria-live="polite">
        {missed ? <><p><b>კითხვები, რომლებზეც პასუხი არ მქონდა</b></p><ul>{missed.map((q) => <li key={q}>{q}</li>)}</ul><p className="fine">სია მხოლოდ ამ ბრაუზერში ინახება.</p><div className="labrow"><button onClick={() => { void navigator.clipboard?.writeText(missed.join('\n')); }}>კოპირება</button><button onClick={() => { unknown.clear(); setMissed(undefined); }}>გასუფთავება</button></div></>
          : !said ? <p>რა გაინტერესებთ?</p>
          : <><p className="asked">{said.q}</p>{!a ? <p className="fine">ვფიქრობ…</p> : <><div className="botbody">{a.body}</div></>}</>}
      </div>
      {!missed && a && <>{(a.next || a.link || a.more?.length) && <div className="labrow">{a.next && <button className="primary" onClick={() => { const next = a.next!.reply(); show(said.q, { ...next, at: next.at ?? a.at }); }}>{a.next.text}</button>}{a.link && <Read {...a.link} text="სტატიაში ვრცლად" />}</div>}
            {!!a.more?.length && <p className="botmore">{a.kind === 'maybe' ? '' : 'ამავე თემაზე: '}{a.more.map((m) => <Read key={m.page} {...m} />)}</p>}</>}
      {!missed && <div className="chips">{list.slice(0, said ? 1 : 4).map((o) => <button key={o.ask} disabled={!!said && !a} onClick={() => void put(o.ask, o.reply)}>{o.ask}</button>)}</div>}
      <form onSubmit={(e) => { e.preventDefault(); void put(text); }}><input ref={field} value={text} maxLength={160} placeholder="დაწერეთ კითხვა" aria-label="კითხვა ხუთკუნჭულას" enterKeyHint="send" onChange={(e) => setText(e.target.value)} /><button className="primary" disabled={!text.trim()}>კითხვა</button></form>
      <div className="botfoot"><button onClick={rest} title="ხუთკუნჭულა კუთხეში დაიძინებს. გასაღვიძებლად მას დააჭირეთ.">დაისვენე</button>{!missed && unknown.list().length > 0 && <button onClick={() => setMissed(unknown.list())}>უპასუხოდ დარჩა: {unknown.list().length}</button>}{missed && <button onClick={() => setMissed(undefined)}>უკან</button>}</div>
    </div>
  );
}
