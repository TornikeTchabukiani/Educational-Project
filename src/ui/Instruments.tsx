import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { clampPin, measureResistance, type Trace } from '../engine/simulation';
import { defOf, eng } from '../model/library';
import type { Channel, Instrument, LogicScan, LogicLead, Meter, MeterMode, Project, Scope } from '../model/types';
import { newId } from '../model/uuid';
import { channelColors } from '../three/scene';
import { guides } from '../content/guides';
import { Learn } from './Learn';
import { cut, ScopeScreen, stats } from './Scope';
import { AnalyzerBody, LcrBody, ScopeFft } from './Pro';
import { newLogic, spans } from './store';
import { LogicBody, leadNames } from './Logic';
import { leadColors } from '../three/pod';
import type { Snapshot } from './useSimulation';

/** რას ელოდება ხელსაწყო: შუპის ადგილს ან კომპონენტს, რომელზეც მომჭერი დაედება. */
export interface Aim { id: string; channel?: string; side: 'red' | 'black' | 'clamp' }

const modes: [MeterMode, string, string][] = [
  ['V', 'ძაბვა', 'შუპები იმ ორ წერტილს შეახეთ, რომელთა შორისაც ძაბვის გაზომვა გსურთ.'],
  ['A', 'დენი', 'ამპერმეტრი წრედში მიმდევრობით ჩართეთ: წრედი ერთ ადგილას გაწყვიტეთ და შუპებით შეკარით.'],
  ['R', 'წინაღობა', 'წინაღობა მხოლოდ გამორთულ წრედში იზომება.'],
];
/** რეჟიმი მუდმივ/ცვლად გადამრთველამდე. */
const kind = (m: MeterMode) => m[0] as 'V' | 'A' | 'R';
const units = { V: 'V', A: 'A', R: 'Ω' };
export function display(m: Meter, project: Project, snap?: Snapshot): string {
  if (!m.red || !m.black) return '– – –';
  if (m.mode === 'R') { if (snap) return 'გამორთეთ'; const r = measureResistance(project, m); return r === undefined ? 'O.L' : eng(r, 'Ω'); }
  const v = snap?.meters.get(m.uuid); const k = kind(m.mode);
  // ნამდვილი მულტიმეტრის მსგავსად, 0.1 mV-სა და 0.1 µA-ზე ნაკლებს ნულად აჩვენებს
  return v === undefined ? '– – –' : eng(Math.abs(v) < (k === 'V' ? 1e-4 : 1e-7) ? 0 : v, units[k]);
}

interface Common { project: Project; /** სქემა აქტიურია: შუპები სქემის წერტილებს ეხება. */ sheet?: boolean; view: Project; name(at?: string): string | undefined; /** ხელსაწყოს სიმბოლოს დადება სქემაზე. */ draw(id?: string): void; snap?: Snapshot; speed: number; aim?: Aim; setAim(a?: Aim): void; change(q: Instrument): void; /** მაღალი დონე. */ pro?: boolean }

function Probes({ red, black, on, aim, active }: { red?: string; black?: string; on: string; aim(side: 'red' | 'black'): void; active?: string }) {
  return <div className="probes">{(['red', 'black'] as const).map((s) => { const h = s === 'red' ? red : black; return <button key={s} className={`probe ${s}`} aria-pressed={active === s} onClick={() => aim(s)}>{on}{s === 'red' ? 'წითელი' : 'შავი'}<b>{h ?? 'დასადები'}</b></button>; })}</div>;
}
function MeterBody({ m, view, sheet, draw, snap, aim, setAim, change }: Common & { m: Meter }) {
  const seen = (view.instruments.find((q) => q.uuid === m.uuid) as Meter | undefined) ?? { ...m, red: undefined, black: undefined };
  return <>
    <output className="lcd">{display(seen, view, snap)}</output>
    <div className="segmented" role="group" aria-label="რეჟიმი">{modes.map(([k, name]) => <button key={k} aria-pressed={kind(m.mode) === k} onClick={() => change({ ...m, mode: k })}>{name}</button>)}</div>
    {m.mode !== 'R' && <div className="segmented two wave" role="group" aria-label="დენის სახე">{([['', 'მუდმივი ⎓'], ['~', 'ცვლადი ∼']] as const).map(([k, name]) => <button key={k} aria-pressed={(m.mode[1] ?? '') === k} onClick={() => change({ ...m, mode: (kind(m.mode) + k) as MeterMode })}>{name}</button>)}</div>}
    {sheet ? !m.sch && <button className="wide" onClick={() => draw(m.uuid)}>სქემაზე დადება</button> : <Probes on="" red={m.red} black={m.black} active={aim?.id === m.uuid ? aim.side : undefined} aim={(side) => setAim({ id: m.uuid, side })} />}
    {(sheet ? m.mode[0] === 'A' && m.sch : !m.red || !m.black) && <p className="fine">{sheet ? 'ამპერმეტრი წრედში მიმდევრობით ირთვება. ის პირდაპირ სადენზე დადეთ და სადენი ავტომატურად გაიჭრება.' : modes.find(([k]) => k === kind(m.mode))![2]}</p>}
  </>;
}
function ScopeBody({ s, pro, project, sheet, name, snap, speed, aim, setAim, change }: Common & { s: Scope }) {
  const [frozen, setFrozen] = useState<Trace>();
  const trace = frozen ?? snap?.trace, set = (c: Channel) => change({ ...s, channels: s.channels.map((q) => (q.id === c.id ? c : q)) });
  const piece = trace && cut(trace, s.span, s.channels), ready = trace && trace.t.length > 1;
  const freeze = () => setFrozen(frozen || !snap ? undefined : { t: snap.trace.t.slice(), y: new Map([...snap.trace.y].map(([k, v]) => [k, v.slice()])) });
  useEffect(() => { if (!snap) setFrozen(undefined); }, [!snap]);
  return <>
    {ready && s.view === 'fft' ? <ScopeFft s={s} trace={frozen ?? trace} /> : ready ? <ScopeScreen scope={s} trace={trace} hold={!!frozen} /> : <div className="screen off">ჩართეთ წრედი</div>}
    <div className="scopebar">
      <div className={`segmented ${pro || s.view === 'fft' ? 'three' : 'two'}`} role="group" aria-label="ეკრანის რეჟიმი">{([['yt', 'დრო'], ['xy', 'XY'], ...(pro || s.view === 'fft' ? [['fft', 'FFT']] : [])] as [Scope['view'], string][]).map(([k, n]) => <button key={k} aria-pressed={s.view === k} onClick={() => change({ ...s, view: k })}>{n}</button>)}</div>
      <label>ეკრანი <select value={s.span} onChange={(e) => change({ ...s, span: +e.target.value })}>{spans.map((v) => <option key={v} value={v}>{eng(v, 's')}</option>)}</select></label>
      <button disabled={!ready} title="ეკრანის დროის მასშტაბი პირველი არხის სიხშირის მიხედვით შეირჩევა" onClick={() => { const q = trace && cut(trace, trace.t[trace.t.length - 1], s.channels), f = q && stats(q.t, q.y[0])?.freq, want = f ? 3 / f : 2 * speed; change({ ...s, span: spans.find((v) => v >= want * 0.99) ?? 10 }); }}>ავტო</button>
      <button aria-pressed={!!frozen} disabled={!snap} onClick={freeze}>{frozen ? 'გაგრძელება' : 'გაყინვა'}</button>
    </div>
    {s.view === 'xy' && <p className="fine">X ღერძს პირველი არხი შეესაბამება, Y ღერძს კი მეორე.</p>}
    {s.channels.map((c, k) => {
      const u = c.source, part = project.parts.find((p) => p.uuid === c.part), q = piece && stats(piece.t, piece.y[k]), here = aim?.id === s.uuid && aim.channel === c.id ? aim.side : undefined;
      return (
        <section key={c.id} className="channel" style={{ borderColor: channelColors[k] }}>
          <div className="chhead"><b>არხი {k + 1}</b>
            <select aria-label={`არხი ${k + 1}: რას ზომავს`} value={u} onChange={(e) => set({ ...c, source: e.target.value as 'V' | 'A' })}><option value="V">ძაბვა</option><option value="A">დენი</option></select>
            {s.channels.length > 1 && <button className="icon" aria-label={`არხი ${k + 1}: წაშლა`} onClick={() => change({ ...s, channels: s.channels.filter((x) => x.id !== c.id) })}>×</button>}</div>
          {u === 'V' ? <Probes on="" red={sheet ? name(c.sred) : c.red} black={sheet ? name(c.sblack) : c.black} active={here} aim={(side) => setAim({ id: s.uuid, channel: c.id, side })} />
            : <div className="clamp"><select aria-label="კომპონენტი" value={c.part ?? ''} onChange={(e) => set({ ...c, part: e.target.value || undefined })}><option value="">აირჩიეთ კომპონენტი</option>{project.parts.map((p) => <option key={p.uuid} value={p.uuid}>{p.ref} · {defOf(p.def).name}</option>)}</select>
              <button aria-pressed={here === 'clamp'} onClick={() => setAim({ id: s.uuid, channel: c.id, side: 'clamp' })}>{sheet ? 'სქემაზე' : 'დაფაზე'}</button></div>}
          {u === 'A' && part && defOf(part.def).pins.length > 2 && <p className="fine">იზომება {clampPin(part)} ფეხის დენი.</p>}
          {q && <dl className="stats"><div><dt>მინ.</dt><dd>{eng(q.min, u)}</dd></div><div><dt>მაქს.</dt><dd>{eng(q.max, u)}</dd></div><div><dt>საშ.</dt><dd>{eng(q.mean, u)}</dd></div><div><dt>სიხშირე</dt><dd>{q.freq ? eng(q.freq, 'Hz') : '–'}</dd></div></dl>}
        </section>
      );
    })}
    {s.channels.length < 4 && <button onClick={() => change({ ...s, channels: [...s.channels, { id: newId(), source: 'V' }] })}>+ არხი</button>}
  </>;
}

/** ლოგიკური ანალიზატორის სადენები: სად არის ჩაბმული, რა ჰქვია და შედის თუ არა რიცხვში. */
function Leads({ q, view, sheet, name, aim, setAim, change }: Common & { q: LogicScan }) {
  const auto = leadNames(view, (view.instruments.find((x) => x.uuid === q.uuid) as LogicScan | undefined)?.channels ?? q.channels), at = (red?: string, sred?: string) => (sheet ? name(sred) : red), on = (id?: string) => aim?.id === q.uuid && aim.channel === id;
  const set = (i: number, c: Partial<LogicLead>) => change({ ...q, channels: q.channels.map((x, k) => (k === i ? { ...x, ...c } : x)) });
  return <div className="leads">
    <button className="lead" aria-pressed={on()} onClick={() => setAim({ id: q.uuid, side: 'black' })}><i style={{ background: '#6f7774' }} />GND<b>{at(q.black, q.sblack) ?? 'მისაერთებელი'}</b></button>
    {q.channels.map((c, i) => { const h = at(c.red, c.sred); return <div key={c.id} className="leadrow"><button className="lead" aria-pressed={on(c.id)} onClick={() => setAim({ id: q.uuid, channel: c.id, side: 'red' })}><i style={{ background: leadColors[i] }} />D{i}<b>{h ?? '–'}</b></button>
      {h && <><input aria-label={`D${i}: სახელი`} maxLength={8} value={c.name ?? ''} placeholder={auto[i]} onChange={(e) => set(i, { name: e.target.value || undefined })} /><label title="ეს ბიტი რიცხვში შედის"><input type="checkbox" checked={!!c.bus} onChange={(e) => set(i, { bus: e.target.checked || undefined })} />რიცხვში</label><button className="icon" aria-label={`D${i}: მოხსნა`} title="სადენის მოხსნა" onClick={() => set(i, sheet ? { sred: undefined } : { red: undefined })}>×</button></>}</div>; })}
    <p className="fine">რიცხვში მონიშნული არხებიდან პირველი უმცროსი ბიტია.</p></div>;
}

type Place = 'dock' | 'float' | 'window';
/** ხელსაწყოს ჩარჩო: პანელში, მოძრავ ფანჯარაში ან ბრაუზერის ცალკე ფანჯარაში. */
function Frame({ title, place, setPlace, onRemove, wide, children }: { title: string; place: Place; setPlace(p: Place): void; onRemove(): void; wide: boolean; children: ReactNode }) {
  const [pos, setPos] = useState({ x: Math.max(20, innerWidth - (wide ? 860 : 660)), y: 130 }), grip = useRef<{ x: number; y: number }>(undefined), [host, setHost] = useState<HTMLElement>(), win = useRef<Window>(undefined);
  useEffect(() => {
    if (place !== 'window') return;
    const w = window.open('', '', wide ? 'width=560,height=620' : 'width=360,height=330');
    if (!w) { setPlace('float'); return; }
    w.document.title = title; w.document.documentElement.lang = 'ka';
    for (const s of document.querySelectorAll('style, link[rel=stylesheet]')) w.document.head.append(w.document.importNode(s, true));
    const el = w.document.createElement('div'); el.className = 'popped'; w.document.body.append(el);
    win.current = w; setHost(el);
    const back = () => setPlace('dock'), close = () => w.close();
    w.addEventListener('pagehide', back); addEventListener('pagehide', close);
    return () => { w.removeEventListener('pagehide', back); removeEventListener('pagehide', close); w.close(); setHost(undefined); };
  }, [place === 'window']);
  const head = (
    <div className="ihead" onPointerDown={(e) => { if (place !== 'float' || (e.target as HTMLElement).closest('button')) return; e.currentTarget.setPointerCapture(e.pointerId); grip.current = { x: e.clientX - pos.x, y: e.clientY - pos.y }; }}
      onPointerMove={(e) => { if (grip.current) setPos({ x: Math.min(innerWidth - 80, Math.max(-200, e.clientX - grip.current.x)), y: Math.min(innerHeight - 50, Math.max(0, e.clientY - grip.current.y)) }); }} onPointerUp={() => { grip.current = undefined; }}>
      <h2>{title}</h2>
      {place === 'dock' ? <button onClick={() => setPlace('float')} title="მოძრავ ფანჯარაში გატანა">⧉ გატანა</button> : <>{place === 'float' && <button onClick={() => setPlace('window')} title="ბრაუზერის ცალკე ფანჯარაში, მაგალითად მეორე მონიტორზე">ცალკე ფანჯარა</button>}<button onClick={() => setPlace('dock')}>დაბრუნება</button></>}
      <button className="icon" aria-label={`${title}: წაშლა`} title="წაშლა" onClick={onRemove}>×</button>
    </div>
  );
  const body = <>{head}<div className="ibody">{children}</div></>;
  if (place === 'dock') return <section className="panel instrument">{body}</section>;
  const note = <section className="panel instrument away"><h2>{title}</h2><button onClick={() => setPlace('dock')}>პანელში დაბრუნება</button></section>;
  if (place === 'float') return <>{note}{createPortal(<section className={`floating instrument${wide ? ' wide' : ''}`} style={{ left: pos.x, top: pos.y }}>{body}</section>, document.body)}</>;
  return <>{note}{host && createPortal(<section className="instrument">{body}</section>, host)}</>;
}

export function Instruments(p: Omit<Common, 'change'> & { edit(list: Instrument[]): void; scopeAllowed: boolean }) {
  const [places, setPlaces] = useState<Record<string, Place>>({}), list = p.project.instruments;
  const change = (q: Instrument) => p.edit(list.map((x) => (x.uuid === q.uuid ? q : x)));
  let n = 0;
  const probes = (q: { uuid: string; red?: string; black?: string; sred?: string; sblack?: string }) => <Probes on="" red={p.sheet ? p.name(q.sred) : q.red} black={p.sheet ? p.name(q.sblack) : q.black} active={p.aim?.id === q.uuid ? p.aim.side : undefined} aim={(side) => p.setAim({ id: q.uuid, side })} />;
  return (
    <div className="instruments">
      {list.map((q) => {
        const title = q.kind === 'meter' ? `მულტიმეტრი ${++n}` : { logic: 'ლოგიკური ანალიზატორი', scope: 'ოსცილოსკოპი', spectrum: 'სპექტრის ანალიზატორი', lcr: 'LC მეტრი' }[q.kind];
        return <Frame key={q.uuid} title={title} wide={q.kind === 'scope' || q.kind === 'logic' || q.kind === 'spectrum'} place={places[q.uuid] ?? 'dock'} setPlace={(x) => setPlaces((o) => ({ ...o, [q.uuid]: x }))} onRemove={() => { p.edit(list.filter((x) => x.uuid !== q.uuid)); p.setAim(undefined); }}>
          {q.kind === 'meter' ? <MeterBody {...p} change={change} m={q} /> : q.kind === 'spectrum' ? <AnalyzerBody q={q} snap={p.snap} change={change} probes={probes(q)} /> : q.kind === 'lcr' ? <LcrBody q={q} view={p.view} seen={(p.view.instruments.find((x) => x.uuid === q.uuid) as typeof q | undefined) ?? { ...q, red: undefined }} snap={p.snap} change={change} probes={probes(q)} /> : q.kind === 'logic' ? <LogicBody q={q} seen={p.view.instruments.find((x) => x.uuid === q.uuid) as typeof q | undefined} view={p.view} snap={p.snap} change={change} leads={<Leads {...p} change={change} q={q} />} /> : <ScopeBody {...p} change={change} s={q} />}<p className="learnrow"><Learn id={guides[q.kind]} /></p></Frame>;
      })}
      <section className="panel adders"><h2>ხელსაწყოები</h2>
        <div className="row"><button disabled={list.length > 10} onClick={() => (p.sheet ? p.draw() : p.edit([...list, { kind: 'meter', uuid: newId(), mode: 'V' }]))}>+ მულტიმეტრი</button>
          {p.scopeAllowed && !list.some((q) => q.kind === 'scope') && <button onClick={() => p.edit([...list, { kind: 'scope', uuid: newId(), view: 'yt', span: spans.find((v) => v >= 2 * p.speed) ?? 2, channels: [{ id: newId(), source: 'V' }, { id: newId(), source: 'V' }] }])}>+ ოსცილოსკოპი</button>}
          {p.pro && !list.some((q) => q.kind === 'spectrum') && <button onClick={() => p.edit([...list, { kind: 'spectrum', uuid: newId(), to: 5000, log: false, window: 'hann', average: 1 }])}>+ სპექტრის ანალიზატორი</button>}
          {p.pro && !list.some((q) => q.kind === 'lcr') && <button onClick={() => p.edit([...list, { kind: 'lcr', uuid: newId(), f: 1000, as: 'auto' }])}>+ LC მეტრი</button>}
          {p.pro && !list.some((q) => q.kind === 'logic') && <button onClick={() => p.edit([...list, { ...newLogic(), span: spans.find((v) => v >= 2 * p.speed) ?? 2 }])}>+ ლოგიკური ანალიზატორი</button>}</div>
      </section>
    </div>
  );
}
