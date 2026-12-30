import { useEffect, useRef, useState } from 'react';
import { ENDPOINT } from './config';
import { flush, forget, hold, save, send } from './post';
import { kinds, make, pace, roles, visit, where, type Place, type Report, type Who } from './report';
import { fromFile, shoot } from './shot';
import { trail } from './trail';

const KEY = 'gonieri.who', nobody: Who = { role: 'teacher', name: '', school: '', contact: '' };
const recall = (): Who => { try { return { ...nobody, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') }; } catch { return nobody; } };
/** მოსწავლის მონაცემები ბრაუზერში არ რჩება: სკოლის კომპიუტერს ბევრი იყენებს. */
const remember = (w: Who) => { try { if (w.role === 'student') localStorage.removeItem(KEY); else localStorage.setItem(KEY, JSON.stringify(w)); } catch { /* ყოველ ჯერზე შეავსებს */ } };
interface Session { opened: Date; place: Place; shot?: string; fps?: number }

export function Feedback() {
  const [on, setOn] = useState<Session>(), [taking, setTaking] = useState(false);
  useEffect(() => { visit(); void flush(); const f = () => void flush(), t = setInterval(f, 120000); addEventListener('online', f); return () => { clearInterval(t); removeEventListener('online', f); }; }, []);
  const start = async () => { if (taking || on) return; setTaking(true); const place = where(), opened = new Date(), shot = await shoot().catch(() => undefined); setTaking(false); setOn({ opened, place, shot }); };
  if (!ENDPOINT) return null;
  return <div className="fbk"><button className="fbkopen" aria-label="შენიშვნის გაგზავნა" title="შენიშვნის გაგზავნა" disabled={taking} onClick={() => void start()}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H10l-5 4v-4H4zM12 8v3.4M12 13.6v.1" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" /></svg><span>{taking ? 'მზადდება…' : 'შენიშვნა'}</span></button>{on && <Form at={on} close={() => setOn(undefined)} />}</div>;
}

function Form({ at, close }: { at: Session; close: () => void }) {
  const box = useRef<HTMLDialogElement>(null), area = useRef<HTMLTextAreaElement>(null), named = useRef<HTMLInputElement>(null), fps = useRef<number>(undefined);
  const [kind, setKind] = useState<string>(trail().faults.length ? 'bug' : kinds[0][0]), [words, setWords] = useState(''), [who, setWho] = useState(recall), [withShot, setShot] = useState(!!at.shot), [images, setImages] = useState<string[]>([]), [error, setError] = useState<'' | 'words' | 'name'>(''), [state, setState] = useState<'' | 'sending' | 'ok' | 'later' | 'never'>(''), [sent, setSent] = useState<Report>();
  useEffect(() => { box.current?.showModal(); area.current?.focus(); void pace().then((n) => { fps.current = n; }); }, []);
  const student = who.role === 'student', put = (c: Partial<Who>) => { setWho({ ...who, ...c }); if (error === 'name') setError(''); };
  const attach = async (l: Iterable<File>) => { for (const f of l) if (f.type.startsWith('image/')) { const m = await fromFile(f).catch(() => ''); if (m) setImages((o) => [...o, m].slice(0, 3)); } };
  const go = async () => {
    if (!words.trim()) { setError('words'); area.current?.focus(); return; } if (!student && !who.name.trim()) { setError('name'); named.current?.focus(); return; }
    remember(who); const r = make(kind, words, student ? { ...who, school: '', contact: '' } : who, { opened: at.opened, place: at.place, fps: fps.current }, { shot: withShot ? at.shot : undefined, images }); setSent(r); setState('sending'); const kept = await hold(r), a = await send(r); if (a !== 'later') await forget(r.id); setState(a === 'later' && !kept ? 'never' : a);
  };
  return (
    <dialog ref={box} className="fbkbox" aria-labelledby="fbkh" onClose={close} onKeyDown={(e) => e.stopPropagation()} onPaste={(e) => { if (e.clipboardData.files.length) { e.preventDefault(); void attach(e.clipboardData.files); } }}>
      <button className="x" aria-label="დახურვა" onClick={() => box.current?.close()}>×</button>
      {state === 'ok' || state === 'later' || state === 'never' ? (
        <div className="fbkdone" role="status"><h2 id="fbkh">{state === 'ok' ? 'მადლობა, შენიშვნა მივიღეთ!' : state === 'later' ? 'შენიშვნა შენახულია' : 'შენიშვნა ვერ გაიგზავნა'}</h2><p>{state === 'ok' ? 'თითოეულ მათგანს ვკითხულობთ და საიტს მათი დახმარებით ვასწორებთ.' : state === 'later' ? 'ახლა კავშირი ვერ დამყარდა. შენიშვნა ამ ბრაუზერში დარჩა და თავად გაიგზავნება, როცა საიტს ინტერნეტთან ერთად ისევ გახსნით.' : 'ფაილად შეინახეთ და გამოგვიგზავნეთ, რომ არ დაიკარგოს.'}</p>
          <p className="fbkend">{state !== 'ok' && sent && <button onClick={() => save(sent)}>ფაილად შენახვა</button>}<button className="primary" onClick={() => box.current?.close()}>საიტზე დაბრუნება</button></p></div>
      ) : (
        <form noValidate onSubmit={(e) => { e.preventDefault(); void go(); }}>
          <h2 id="fbkh">დაგვეხმარეთ საიტის გაუმჯობესებაში</h2>
          <div className="fbkkinds" role="group" aria-label="შენიშვნის ტიპი">{kinds.map(([k, n]) => <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)}>{n}</button>)}</div>
          <label className="fbkf"><span>{kinds.find(([k]) => k === kind)![2]}</span><textarea ref={area} rows={4} maxLength={6000} value={words} aria-invalid={error === 'words'} aria-describedby="fbkw" onChange={(e) => { setWords(e.target.value); if (error === 'words') setError(''); }} /></label><p id="fbkw" className="fbkerr" aria-live="polite">{error === 'words' ? 'ჯერ ორიოდე სიტყვით აღწერეთ.' : ''}</p>
          <div className="fbkkinds small" role="group" aria-label="ვინ ხართ">{roles.map(([k, n]) => <button key={k} type="button" aria-pressed={who.role === k} onClick={() => put({ role: k, ...(k === 'student' && !student ? { name: '' } : {}) })}>{n}</button>)}</div>
          <label className="fbkf"><span>{student ? 'სახელი (სურვილისამებრ)' : 'სახელი და გვარი'}</span><input ref={named} value={who.name} maxLength={120} autoComplete={student ? 'off' : 'name'} aria-invalid={error === 'name'} aria-describedby="fbkn" onChange={(e) => put({ name: e.target.value })} /></label><p id="fbkn" className="fbkerr" aria-live="polite">{error === 'name' ? 'სახელი და გვარი მიუთითეთ.' : ''}</p>
          {!student && <div className="fbktwo"><label className="fbkf"><span>სკოლა ან ორგანიზაცია</span><input value={who.school} maxLength={160} onChange={(e) => put({ school: e.target.value })} /></label><label className="fbkf"><span>ელფოსტა ან ტელეფონი</span><input value={who.contact} maxLength={160} onChange={(e) => put({ contact: e.target.value })} /></label></div>}
          <div className="fbkpics">
            {at.shot && <label className="fbkpic" data-off={!withShot || undefined}><img src={at.shot} alt="გვერდის სურათი, რომელიც შენიშვნას დაერთვება" /><span><input type="checkbox" checked={withShot} onChange={(e) => setShot(e.target.checked)} />ეკრანის სურათი</span></label>}
            {images.map((m, i) => <div className="fbkpic" key={i}><img src={m} alt={`დამატებული სურათი ${i + 1}`} /><button type="button" onClick={() => setImages(images.filter((_, k) => k !== i))}>ამოღება</button></div>)}
            {images.length < 3 && <label className="fbkadd"><input type="file" accept="image/*" multiple onChange={(e) => { void attach([...(e.target.files ?? [])]); e.target.value = ''; }} /><span>სურათის დამატება</span></label>}
          </div>
          <details><summary>რა გაიგზავნება შენიშვნასთან ერთად?</summary><ul><li>თარიღი, დრო და გვერდი, რომელზეც ახლა ხართ: {at.place.title}.</li><li>ლაბორატორიის მაგიდა ან წრედი, თუ ის გახსნილია.</li><li>ბოლო მოქმედებები საიტზე: რომელ ღილაკებს დააჭირეთ. ჩაწერილი ტექსტი მათში არ შედის.</li><li>პროგრამული შეცდომები, ბრაუზერი, მოწყობილობა და ეკრანის ზომა.</li><li>ამ ბრაუზერის შემთხვევითი ნომერი, რომელიც თქვენს შენიშვნებს ერთმანეთთან აკავშირებს.</li></ul><p>ამ მონაცემებს მხოლოდ საიტის გასასწორებლად ვიყენებთ.</p></details>
          <p className="fbkend"><button type="button" onClick={() => box.current?.close()}>გაუქმება</button><button className="primary" disabled={state === 'sending'}>{state === 'sending' ? 'იგზავნება…' : 'გაგზავნა'}</button></p>
        </form>
      )}
    </dialog>
  );
}
