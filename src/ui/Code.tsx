import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { FLASH, RAM } from '../code/compiler';
import type { Problem } from '../code/explain';
import { fresh, starter } from '../code/program';
import { samples } from '../code/samples';
import type { SerialLog } from '../code/serial';
import type { Lang, Level, Part, PlotLabels, Program } from '../model/types';
import type { Lines } from '../blocks/mount';
import { blockSamples, emptyBlocks } from '../blocks/samples';
import { BlockEditor } from './BlockEditor';
import { CodeEditor } from './CodeEditor';
import { PopButton, Popped, type Place } from './Pane';
import { SerialPlot } from './SerialPlot';

export interface Build { busy?: boolean; problems?: Problem[]; error?: string }
const percent = (a: number, b: number) => `${Math.round((a / b) * 100)}%`;
const SPEAK = 'gonieri.errors', recall = () => { try { return localStorage.getItem(SPEAK) === 'en' ? 'en' : 'ka'; } catch { return 'ka'; } };

/** შეცდომების ახსნა ქართულად ან ინგლისურად. ინგლისურ ხედში კომპილატორის ნამდვილი ტექსტიც ჩანს, რადგან სხვა გარემოში მოსწავლე სწორედ მას შეხვდება. */
export function Problems({ list, go }: { list: Problem[]; go(p: Problem): void }) {
  const [tongue, setTongue] = useState<'ka' | 'en'>(recall), pick = (x: 'ka' | 'en') => { setTongue(x); try { localStorage.setItem(SPEAK, x); } catch { /* არჩევანი მხოლოდ ამ ჩანართში დარჩება */ } }, en = tongue === 'en';
  return <div className="problems" role="alert" lang={tongue}>
    <div className="ptop"><b>{en ? (list.length > 1 ? `${list.length} errors` : 'Error') : list.length > 1 ? `${list.length} შეცდომა` : 'შეცდომა'}</b><span className="segmented" role="group" aria-label="ახსნის ენა"><button aria-pressed={!en} onClick={() => pick('ka')}>ქართულად</button><button aria-pressed={en} onClick={() => pick('en')}>English</button></span></div>
    {list.slice(0, 4).map((p, i) => <button key={i} onClick={() => go(p)}>{en && p.raw && <code>{p.raw}</code>}<b>{p.line ? (en ? `Line ${p.line}. ` : `ხაზი ${p.line}. `) : ''}{en ? p.en.text : p.text}</b>{(en ? p.en.hint : p.hint) && <span>{en ? p.en.hint : p.hint}</span>}</button>)}</div>;
}

/** რა ემატება გაგზავნილ ტექსტს ბოლოში. */
const endings: [string, string][] = [['\n', 'ახალი ხაზი'], ['', 'არაფერი'], ['\r', 'CR'], ['\r\n', 'CR + LF']];
/** სერიალური კავშირი: მონიტორი და პლოტერი. ბრძანების გაგზავნა ორივედან შეიძლება. */
export function Serial({ log, version, running, usb, labels, setLabels, onSend, refresh, pop }: { log: SerialLog; version: number; running: boolean; usb: boolean; labels: PlotLabels; setLabels(l: PlotLabels): void; onSend(text: string): void; refresh(): void; pop?: ReactNode }) {
  const [tab, setTab] = useState(log.view.tab), [text, setText] = useState(''), [end, setEnd] = useState('\n'), past = useRef<string[]>([]), at = useRef(0), pre = useRef<HTMLPreElement>(null), stick = useRef(true);
  log.view.tab = tab;
  useEffect(() => { const e = pre.current; if (e && stick.current) e.scrollTop = e.scrollHeight; }, [version, tab]);
  const send = () => { if (!text && !end) return; onSend(text + end); if (text) { past.current = [...past.current.filter((x) => x !== text), text].slice(-30); if (log.on) log.mark(log.now, text, true); } at.current = 0; setText(''); refresh(); };
  const older = (k: number) => { const n = Math.min(past.current.length, Math.max(0, at.current + k)); at.current = n; setText(n ? past.current[past.current.length - n] : ''); };
  return <section className={`serial${tab === 'plot' ? ' plotting' : ''}`}>
    <div className="tabs"><span className="segmented" role="group" aria-label="სერიალური კავშირი"><button aria-pressed={tab === 'text'} onClick={() => setTab('text')}>სერიალური მონიტორი</button><button aria-pressed={tab === 'plot'} onClick={() => setTab('plot')}>პლოტერი</button></span>{tab === 'text' && <button onClick={() => { log.clear(); refresh(); }} disabled={!log.lines.length}>გასუფთავება</button>}{pop}</div>
    {tab === 'text' ? <pre ref={pre} tabIndex={0} onScroll={(e) => { const q = e.currentTarget; stick.current = q.scrollHeight - q.scrollTop - q.clientHeight < 30; }}>{log.lines.length ? log.lines.slice(-600).map((l) => l.text).join('\n') : <i>{!usb ? 'USB კაბელი გამორთულია, ამიტომ კომპიუტერი დაფას ვერ უკავშირდება.' : running ? 'დაფიდან ჯერ არაფერი მოსულა.' : 'აქ ის ტექსტი გამოჩნდება, რომელსაც პროგრამა Serial.print ბრძანებით გამოგზავნის.'}</i>}</pre> : <SerialPlot log={log} version={version} labels={labels} setLabels={setLabels} refresh={refresh} />}
    <form onSubmit={(e) => { e.preventDefault(); send(); }}><input aria-label="ბრძანება დაფისთვის" placeholder="ბრძანება დაფისთვის" value={text} disabled={!running || !usb} maxLength={200} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'ArrowUp') { e.preventDefault(); older(1); } if (e.key === 'ArrowDown') { e.preventDefault(); older(-1); } }} /><select aria-label="რა ემატება ბოლოში" title="რა ემატება გაგზავნილ ტექსტს ბოლოში" value={end} onChange={(e) => setEnd(e.target.value)}>{endings.map(([v, n]) => <option key={n} value={v}>{n}</option>)}</select><button disabled={!running || !usb || (!text && !end)}>გაგზავნა</button></form>
  </section>;
}

type Mode = 'blocks' | 'split' | 'code';
interface Props { level: Level; parts: Part[]; id: string; pick(id: string): void; running: boolean; build: Build; log: SerialLog; onProgram(p: Program | undefined): void; onLabels(l: PlotLabels): void; onUpload(): void; onSend(text: string): void; onClose(): void; place: Place; setPlace(p: Place): void }
/** მიკროკონტროლერის პროგრამა: რედაქტორი, შეცდომები და სერიალური კავშირი. კოდიც და სერიალური კავშირიც ცალკე ფანჯარაში გადის. */
export function CodePanel({ level, parts, id, pick, running, build, log, onProgram, onLabels, onUpload, onSend, onClose, place, setPlace }: Props) {
  const part = parts.find((q) => q.uuid === id) ?? parts[0], program = part.program ?? { lang: 'ino' as const, code: starter.ino }, [menu, setMenu] = useState(false), [go, setGo] = useState<{ line: number; col: number }>(), [away, setAway] = useState<Place>('dock'), [version, setVersion] = useState(0), refresh = () => setVersion((v) => v + 1);
  const kept = useRef<Partial<Record<string, Program>>>({}), ready = part.program ? fresh(part.program) : false, problems = useMemo(() => build.problems ?? [], [build.problems]), see = (p?: Problem) => { if (p?.line) setGo({ line: p.line, col: p.col ?? 1 }); };
  // შეცდომის შემდეგ რედაქტორი იმ ადგილს აჩვენებს, სადაც ის იპოვეს
  useEffect(() => see(problems[0]), [problems]);
  // რეჟიმს მოსწავლე ირჩევს. სანამ აირჩევს, საწყის დონეზე ახალი პროგრამა ბლოკებით იწყება, დანარჩენზე კი კოდით
  const [chosen, setChosen] = useState<Record<string, Mode>>({}), [asked, setAsked] = useState<Mode>(), [lines, setLines] = useState<Lines>(), [drawnCode, setDrawnCode] = useState('');
  const byBlocks = part.program ? !!program.blocks && !program.own : true, first: Mode = part.program ? (byBlocks ? 'split' : 'code') : level === 'child' ? 'split' : 'code', mode = byBlocks ? chosen[part.uuid] ?? first : 'code', drawn = mode !== 'code', shown = drawn && !part.program ? drawnCode : program.code;
  const setMode = (m: Mode) => { setAsked(undefined); setChosen({ ...chosen, [part.uuid]: m }); }, enter = (m: Mode) => { onProgram({ lang: 'ino', code: program.code, blocks: program.blocks ?? emptyBlocks }); setMode(m); };
  // ხელით დაწერილი კოდი ბლოკებად ვერ იქცევა, ამიტომ ბლოკებზე გადასვლამდე თანხმობა საჭიროა
  const show = (m: Mode) => { if (m === 'code' || byBlocks) { if (m === 'code' && drawn && !part.program) onProgram({ lang: 'ino', code: drawnCode || starter.ino, ...(drawnCode ? { blocks: emptyBlocks } : {}) }); setMode(m); } else setAsked(m); };
  // ბლოკების გახსნა პროგრამას ჯერ არ ცვლის: Nano-ში ისევ ის წერია, რაც მანამდე
  const born = useRef(''), fromBlocks = (blocks: object, code: string, opened: boolean) => {
    setDrawnCode(code); if (opened) born.current = code; const same = part.program && code === program.code;
    if (opened ? !part.program || same : !part.program && code === born.current) return;
    // გადაადგილებული ბლოკი კოდს არ ცვლის, ამიტომ თარგმნილი პროგრამაც ძალაში რჩება
    onProgram(same ? { ...program, blocks } : { lang: 'ino', code, blocks });
  };
  const send = () => { if (drawn && !part.program) onProgram({ lang: 'ino', code: drawnCode, blocks: emptyBlocks }); onUpload(); };
  // მეორე ენაზე გადასვლისას პირველი ენის კოდი არ იკარგება
  const turn = (lang: Lang) => { if (lang === program.lang) return; kept.current[`${part.uuid}${program.lang}`] = program; onProgram(kept.current[`${part.uuid}${lang}`] ?? { lang, code: starter[lang], ...(program.blocks ? { blocks: program.blocks, own: true } : {}) }); };
  const serial = (pop?: ReactNode) => <Serial key={part.uuid} log={log} version={log.lines.length + log.end + version} running={running} usb={part.control !== 0} labels={part.plot ?? {}} setLabels={onLabels} onSend={onSend} refresh={refresh} pop={pop} />;
  const body = <>
    <div className="codehead">
      {parts.length > 1 ? <span className="segmented" role="group" aria-label="დაფა">{parts.map((q) => <button key={q.uuid} aria-pressed={q === part} onClick={() => pick(q.uuid)}>{q.ref}</button>)}</span> : <h2>{part.ref}{place !== 'dock' && <small> Nano</small>}</h2>}
      <span className="segmented" role="group" aria-label="როგორ იწერება პროგრამა">{([['blocks', 'ბლოკები'], ['split', 'ბლოკები + კოდი'], ['code', 'კოდი']] as const).map(([k, n]) => <button key={k} aria-pressed={mode === k} onClick={() => show(k)}>{n}</button>)}</span>
      {!drawn && <i className="brk" />}{!drawn && <span className="segmented" role="group" aria-label="ენა"><button aria-pressed={program.lang === 'ino'} onClick={() => turn('ino')}>Arduino</button><button aria-pressed={program.lang === 'c'} onClick={() => turn('c')}>სუფთა C</button></span>}
      <span className="samples"><button aria-expanded={menu} onClick={() => setMenu(!menu)}>ნიმუშები ▾</button>{menu && <div className="menu" role="menu">{drawn ? blockSamples.map((s) => <button key={s.name} role="menuitem" onClick={() => { onProgram({ lang: 'ino', code: shown, blocks: structuredClone(s.blocks) }); setMenu(false); }}><b>{s.name}</b></button>) : samples[program.lang].map((s) => <button key={s.name} role="menuitem" onClick={() => { onProgram({ lang: program.lang, code: s.code }); setMenu(false); }}><b>{s.name}</b></button>)}</div>}</span>
      {place === 'dock' && <span className="ends"><PopButton title="კოდის გატანა მოძრავ ფანჯარაში" onClick={() => setPlace('float')} /><button className="x" aria-label="კოდის პანელის დახურვა" title="დახურვა" onClick={onClose}>×</button></span>}
    </div>
    {asked && <div className="fromblocks" role="alert"><span>{program.blocks ? 'კოდში ხელით შეტანილი ცვლილებები ბლოკებში ვერ გადავა და დაიკარგება.' : 'ხელით დაწერილი კოდი ბლოკებად ვერ იქცევა. ბლოკებით პროგრამა თავიდან იწყება, ახლანდელი კოდი კი წაიშლება.'}</span><button onClick={() => enter(asked)}>ბლოკებზე გადასვლა</button><button onClick={() => setAsked(undefined)}>კოდის დატოვება</button></div>}
    {!drawn && !asked && part.program?.blocks && !program.own && <div className="fromblocks">ეს კოდი ბლოკებმა დაწერა. თუ მას ხელით შეცვლით, ბლოკები არ შეიცვლება.</div>}
    <div className="writes"><div className={`writepair as-${mode}`}>
    {drawn && <BlockEditor id={part.uuid} blocks={program.blocks ?? emptyBlocks} onPick={setLines} onChange={fromBlocks} />}
    {mode !== 'blocks' && <CodeEditor id={part.uuid} lang={program.lang} code={shown} problems={problems} go={go} fixed={drawn} lines={drawn ? lines : undefined} onUpload={send} onChange={(code) => { if (code !== program.code) onProgram({ ...program, code, ...(program.blocks ? { own: true } : {}) }); }} />}
    </div></div>
    {problems.length > 0 && <Problems list={problems} go={see} />}
    {build.error && <p className="warn" role="alert">{build.error}</p>}
    <div className="upload"><button className="primary" disabled={build.busy} onClick={send} title="Ctrl+Enter">{build.busy ? 'ითარგმნება…' : running ? 'ჩაწერა' : 'ჩაწერა და ჩართვა'}</button>
      <span>{ready ? <>პროგრამა {part.program!.flash} ბაიტი <small>({percent(part.program!.flash ?? 0, FLASH)})</small>, ცვლადები {part.program!.ram} ბაიტი <small>({percent(part.program!.ram ?? 0, RAM)})</small></> : part.program ? 'კოდი შეიცვალა და Nano-ში ჯერ არ ჩაწერილა.' : 'Nano-ში ქარხნული პროგრამა წერია.'}</span></div>
    {away === 'dock' ? serial(<PopButton title="სერიალური კავშირის გატანა მოძრავ ფანჯარაში" onClick={() => setAway('float')} />) : <div className="awaynote">სერიალური კავშირი ცალკე ფანჯარაშია. <button onClick={() => setAway('dock')}>დაბრუნება</button></div>}
  </>;
  return <>
    {place === 'dock' ? <aside className="side code" aria-label="პროგრამის კოდი">{body}</aside> : <Popped title={`${part.ref}: პროგრამის კოდი`} place={place} setPlace={setPlace} size={[drawn ? 980 : 620, Math.min(760, innerHeight - 40)]} className="codepop code">{body}</Popped>}
    <Popped title={`${part.ref}: სერიალური კავშირი`} place={away} setPlace={setAway} size={[640, 420]} at={[236, innerHeight - 440]} className="codepop">{serial()}</Popped>
  </>;
}
