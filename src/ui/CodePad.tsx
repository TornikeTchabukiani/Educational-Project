import { useEffect, useMemo, useRef, useState } from 'react';
import built from 'virtual:lessons';
import { CodeError, compile } from '../code/compiler';
import type { Problem } from '../code/explain';
import { stamp } from '../code/program';
import type { SerialLog } from '../code/serial';
import type { Lines } from '../blocks/mount';
import { programs, type Lesson } from '../content/programs';
import type { Lang, PlotLabels, Program } from '../model/types';
import { BlockEditor } from './BlockEditor';
import { Problems, Serial } from './Code';
import { CodeEditor } from './CodeEditor';

/** საიტის აწყობისას თარგმნილი პროგრამა; თუ ასეთი არ არის, კოდს ბრაუზერი თარგმნის. */
const ready = (lang: Lang, code: string): Program | undefined => { const of = stamp(lang, code), b = built[of]; return b && { lang, code, of, ...b }; };
/** პროგრამა სტატიიდან, რომელიც წრედთან ერთად სახელოსნოში გადადის. */
export const lessonProgram = (id: string): Program => { const p = programs[id] as Lesson, lang = p.lang ?? 'ino'; return ready(lang, p.code) ?? { lang, code: p.code }; };

export interface Pad { spec: Lesson; id: string; lang: Lang; tab: 'code' | 'blocks'; setTab(t: 'code' | 'blocks'): void; code: string; setCode(c: string): void; edited: boolean; reset(): void; busy: boolean; problems: Problem[]; error: string; on: boolean; run(): void; stop(): void; /** რა წერია ახლა Nano-ში. */ loaded?: Program; /** რედაქტორში მდგომი პროგრამა, სახელოსნოში გასატანად. */ current(): Program; fromBlocks(blocks: object, code: string, first: boolean): void; round: number }
const RUN = 'gonieri.run';

/** სტატიის პროგრამა: კოდის შეცვლა, თარგმნა და გაშვება. ერთდროულად მხოლოდ ერთი პროგრამა მუშაობს. */
export function usePad(id: string | undefined, auto: boolean, team?: React.RefObject<object>): Pad | undefined {
  const spec = (id ? programs[id] : undefined) as Lesson | undefined, lang = spec?.lang ?? 'ino', own = useRef({}), me = team ?? own, origin = useRef('');
  const [tab, setTab] = useState<'code' | 'blocks'>(spec?.blocks && spec.first === 'blocks' && innerWidth > 760 ? 'blocks' : 'code'), [code, setCode] = useState(spec?.code ?? ''), [drawn, setDrawn] = useState<{ code: string; blocks?: object }>({ code: '' }), [state, setState] = useState<{ busy?: boolean; problems?: Problem[]; error?: string }>({}), [loaded, setLoaded] = useState<Program | undefined>(() => (spec && auto ? ready(lang, spec.code) : undefined)), [on, setOn] = useState(auto && !!loaded), [round, setRound] = useState(0);
  useEffect(() => { const other = (e: Event) => { if ((e as CustomEvent).detail !== me.current) setOn(false); }; addEventListener(RUN, other); return () => removeEventListener(RUN, other); }, []);
  if (!spec || !id) return undefined;
  const now = tab === 'blocks' ? drawn.code : code, blocks = tab === 'blocks' ? { blocks: drawn.blocks ?? spec.blocks } : {};
  const start = (p: Program) => { setState({}); setLoaded(p); setOn(false); dispatchEvent(new CustomEvent(RUN, { detail: me.current })); requestAnimationFrame(() => setOn(true)); };
  const run = async () => {
    const p = ready(lang, now); if (p) return start(p); setOn(false); setState({ busy: true });
    try { const b = await compile(lang, now); start({ lang, code: now, of: stamp(lang, now), image: b.image, flash: b.flash, ram: b.ram }); }
    catch (e) { setState(e instanceof CodeError ? { problems: e.problems } : { error: (e as Error).message }); }
  };
  return { spec, id, lang, tab, setTab, code, setCode: (c) => { setCode(c); setState((s) => (s.problems ? {} : s)); }, edited: tab === 'code' ? code !== spec.code : !!drawn.blocks, reset: () => { setState({}); setCode(spec.code); setDrawn({ code: '' }); setRound((r) => r + 1); }, busy: !!state.busy, problems: state.problems ?? NONE, error: state.error ?? '', on, run: () => void run(), stop: () => setOn(false), loaded, current: () => ({ ...(ready(lang, now) ?? { lang, code: now }), ...blocks }), fromBlocks: (b, c, first) => { if (first) origin.current = c; setDrawn(c === origin.current ? { code: c } : { code: c, blocks: b }); }, round };
}
const NONE: Problem[] = [];

/** კოდის ველი, გაშვების ღილაკი და სერიალური კავშირი. lamps: L შუქდიოდის ნიშნები, როცა დაფა სტატიაში არ ჩანს. */
export function CodePad({ pad, log, version, send, lamps, onOpen, boards, board, setBoard, flash }: { /** პროექტების ოთახი: წრედი თვითონ მუშაობს და ღილაკი პროგრამას დაფაში წერს. */ flash?: { live: boolean; tools?: React.ReactNode }; /** ორი დაფა ერთ წრედში: რომლის პროგრამა ჩანს. */ boards?: { name: string; bad: boolean }[]; board?: number; setBoard?(k: number): void; pad: Pad; log: SerialLog; version: number; send(text: string): void; lamps?: { name: string; ref: React.Ref<HTMLElement> }[]; onOpen?(): void }) {
  const [go, setGo] = useState<{ line: number; col: number }>(), [lines, setLines] = useState<Lines>(), [labels, setLabels] = useState<PlotLabels>(pad.spec.labels ?? {}), [, bump] = useState(0), see = (p?: Problem) => { if (p?.line) setGo({ line: p.line, col: p.col ?? 1 }); };
  useEffect(() => see(pad.problems[0]), [pad.problems]);
  useMemo(() => { log.view.tab = pad.spec.view === 'plot' ? 'plot' : 'text'; }, [log]);
  const { spec } = pad, rows = pad.code.split('\n').length, talk = spec.view !== 'none';
  return <div className={`codepad${talk ? '' : ' quiet'}`}>
    <div className="writer">
      <div className="padhead">{boards && <span className="segmented two" role="group" aria-label="რომელი დაფის პროგრამა ჩანს">{boards.map((q, k) => <button key={q.name} aria-pressed={k === board} onClick={() => setBoard!(k)}>{q.name}{q.bad ? ' ⚠' : ''}</button>)}</span>}{flash?.tools ?? <b>{spec.title}</b>}{spec.blocks && <span className="segmented two" role="group" aria-label="როგორ ჩანს პროგრამა"><button aria-pressed={pad.tab === 'blocks'} onClick={() => pad.setTab('blocks')}>ბლოკები</button><button aria-pressed={pad.tab === 'code'} onClick={() => pad.setTab('code')}>კოდი</button></span>}</div>
      {pad.tab === 'blocks' ? <div className="padblocks" key={pad.round}><BlockEditor id={pad.id} blocks={spec.blocks!} onChange={pad.fromBlocks} onPick={setLines} /></div>
        : <div className="padcode" style={{ height: `${Math.min(24, Math.max(6, rows)) * 1.4 + 0.9}rem` }}><CodeEditor id={`lesson-${pad.id}`} lang={pad.lang} code={pad.code} problems={pad.problems} go={go} lines={lines} onUpload={pad.run} onChange={pad.setCode} /></div>}
      {pad.problems.length > 0 && <Problems list={pad.problems} go={see} />}{pad.error && <p className="warn" role="alert">{pad.error}</p>}
      <div className="padbar">{flash ? <button className="primary" disabled={pad.busy} onClick={pad.run}>{pad.busy ? 'ითარგმნება…' : '▶ დაფაში ჩაწერა'}</button> : <><button className={pad.on ? 'stop' : 'primary'} disabled={pad.busy} onClick={() => (pad.on ? pad.stop() : pad.run())}>{pad.busy ? 'ითარგმნება…' : pad.on ? '■ გაჩერება' : '▶ გაშვება'}</button>{pad.on && <button onClick={pad.run}>თავიდან</button>}</>}{pad.edited && <button onClick={pad.reset}>საწყისი პროგრამა</button>}{lamps?.map((q) => <span key={q.name} className="lampmark" title="L შუქდიოდი დაფაზე"><i ref={q.ref} /> {q.name}</span>)}{onOpen && <button className="tolab" onClick={onOpen}>სახელოსნოში გახსნა</button>}</div>
    </div>
    {talk && <Serial log={log} version={version} running={flash ? flash.live : pad.on} usb labels={labels} setLabels={setLabels} onSend={send} refresh={() => bump((k) => k + 1)} />}
  </div>;
}
