import { useRef, useState, type ReactNode } from 'react';
import { distortion, peaks, spectrum, type Spectrum } from '../engine/fft';
import { measureLC, type Measured } from '../engine/impedance';
import type { Trace } from '../engine/simulation';
import { eng } from '../model/library';
import type { Analyzer, Channel, Lcr, Project, Scope, Window } from '../model/types';
import { channelColors } from '../three/scene';
import { Plot, type Line } from './Plot';
import { cut } from './Scope';
import type { Snapshot } from './useSimulation';

const windows: [Window, string][] = [['hann', 'ჰანის'], ['flat', 'ბრტყელი'], ['rect', 'მართკუთხა']];
const db = (a: number) => 20 * Math.log10(Math.max(a, 1e-15) / Math.SQRT2);
/** ამპლიტუდის სპექტრი მრუდად: 0 dBV 1 V მოქმედ ძაბვას შეესაბამება. */
function line(s: Spectrum, name: string, color: string, unit: 'V' | 'A', to: number): Line {
  const n = s.f.findIndex((f) => f > to * 1.0001), end = n < 0 ? s.f.length : n, y = s.a.slice(1, end).map(db), top = Math.max(...y);
  return { name, color, unit: `dB${unit}`, x: s.f.slice(1, end), y: y.map((v) => Math.max(v, top - 100)) };
}
/** ჩანაწერის სიგრძე ბოლო სიხშირის პერიოდებში. FFT მის ნახევარს მაინც იყენებს, ამიტომ ნაბიჯი დაახლოებით to / 800-ია. */
const LINES = 1250;

export function AnalyzerBody({ q, snap, change, probes }: { q: Analyzer; snap?: Snapshot; change(q: Analyzer): void; probes: ReactNode }) {
  const past = useRef<{ key: string; t: number; list: Spectrum[] }>({ key: '', t: -1, list: [] }), key = JSON.stringify([q.red, q.black, q.sred, q.sblack, q.to, q.window, q.average, !!snap]), p = past.current;
  if (p.key !== key) past.current = { key, t: -1, list: [] };
  const trace = snap?.trace, need = LINES / q.to, end = trace?.t.at(-1) ?? 0, channel: Channel = { id: q.uuid, source: 'V' }, ready = trace && trace.t.length > 2 ? Math.min(1, (end - trace.t[0]) / need) : 0, now = past.current;
  // ახალი სპექტრი მხოლოდ მაშინ ითვლება, როდესაც ჩანაწერის მეოთხედი მაინც განახლდა
  if (trace && ready >= 0.25 && (end - now.t > need / 4 || end < now.t)) { const c = cut(trace, need, [channel]), s = spectrum(c.t, c.y[0], q.window, 32768); if (s) { if (now.list.length && now.list[0].a.length !== s.a.length) now.list = []; now.list = [...now.list, s].slice(-q.average); } now.t = end; }
  const list = snap ? now.list : [], s = list.length ? { ...list[list.length - 1], a: list[0].a.map((_, i) => Math.sqrt(list.reduce((m, x) => m + x.a[i] ** 2, 0) / list.length)) } : undefined;
  const top = s && peaks(s, 5).filter((x) => x.f <= q.to), thd = s && top?.length ? distortion(s, Math.min(...top.filter((x) => x.a > top[0].a * 0.5).map((x) => x.f))) : undefined;
  return <div className="analyzer">
    {s ? <Plot lines={[line(s, 'სპექტრი', channelColors[0], 'V', q.to)]} xUnit="Hz" xName="სიხშირე" xLog={q.log} /> : <div className="screen off">{!snap ? 'ჩართეთ წრედი' : !q.red && !q.sred ? 'შუპები დადეთ' : `იწერება… ${Math.round(ready * 100)}%`}</div>}
    <div className="scopebar"><label>ბოლო სიხშირე <select value={q.to} onChange={(e) => change({ ...q, to: +e.target.value })}>{[100, 500, 1000, 5000, 20000, 100000, 500000].map((v) => <option key={v} value={v}>{eng(v, 'Hz')}</option>)}</select></label>
      <label>ფანჯარა <select value={q.window} onChange={(e) => change({ ...q, window: e.target.value as Window })}>{windows.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label>
      <label>საშუალო <select value={q.average} onChange={(e) => change({ ...q, average: +e.target.value })}>{[1, 4, 16].map((v) => <option key={v} value={v}>{v}</option>)}</select></label>
      <button aria-pressed={q.log} onClick={() => change({ ...q, log: !q.log })}>ლოგარითმული</button></div>
    {probes}
    {s && <p className="fine">გარჩევადობა: {eng(s.step * (q.window === 'rect' ? 1 : q.window === 'hann' ? 1.5 : 3.8), 'Hz')}. მუდმივი მდგენელი: {eng(s.a[0] < 1e-6 ? 0 : s.a[0], 'V')}.</p>}
    {top && top.length > 0 && <table className="peaks"><thead><tr><th>პიკი</th><th>სიხშირე</th><th>ამპლიტუდა</th><th>დონე</th></tr></thead><tbody>{top.map((x, i) => <tr key={i}><td>{i + 1}</td><td>{eng(x.f, 'Hz')}</td><td>{eng(x.a, 'V')}</td><td>{db(x.a).toFixed(1)} dBV</td></tr>)}</tbody></table>}
    {thd !== undefined && <p className="fine">ჰარმონიული დამახინჯება (THD): {(thd * 100).toPrecision(2)}%</p>}
  </div>;
}
/** ოსცილოსკოპის ჩანაწერის სპექტრი. */
export function ScopeFft({ s, trace }: { s: Scope; trace: Trace }) {
  const [w, setW] = useState<Window>('hann'), c = cut(trace, s.span, s.channels), lines = s.channels.flatMap((q, i): Line[] => { const x = spectrum(c.t, c.y[i], w); return x ? [line(x, `არხი ${i + 1}`, channelColors[i], q.source, Infinity)] : []; });
  return <div className="analyzer">{lines.length ? <Plot lines={lines} xUnit="Hz" xName="სიხშირე" xLog /> : <div className="screen off">სიგნალი ჯერ არ არის</div>}<div className="scopebar"><label>ფანჯარა <select value={w} onChange={(e) => setW(e.target.value as Window)}>{windows.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></label></div><p className="fine">სპექტრი ეკრანზე ნაჩვენები დროის მონაკვეთიდან ითვლება. რაც უფრო გრძელია მონაკვეთი, მით უკეთ ირჩევა ახლოს მდებარე სიხშირეები.</p></div>;
}

const shown = (m: Measured) => (m.kind === 'open' ? 'O.L' : m.kind === 'R' ? eng(m.value, 'Ω') : m.value < 0 ? '– – –' : eng(m.value, m.kind === 'L' ? 'H' : 'F'));
export function LcrBody({ q, view, seen, snap, change, probes }: { q: Lcr; view: Project; seen: Lcr; snap?: Snapshot; change(q: Lcr): void; probes: ReactNode }) {
  const m = snap ? undefined : measureLC(view, seen), ok = m && m.kind !== 'open' && m.kind !== 'R' && m.value > 0;
  return <>
    <output className="lcd">{snap ? 'გამორთეთ' : !m ? '– – –' : shown(m)}</output>
    <div className="segmented" role="group" aria-label="რეჟიმი">{([['auto', 'ავტო'], ['L', 'L'], ['C', 'C']] as const).map(([k, n]) => <button key={k} aria-pressed={q.as === k} onClick={() => change({ ...q, as: k })}>{n}</button>)}</div>
    <div className="scopebar"><label>საზომი სიხშირე <select value={q.f} onChange={(e) => change({ ...q, f: +e.target.value })}>{[100, 1000, 10000, 100000].map((v) => <option key={v} value={v}>{eng(v, 'Hz')}</option>)}</select></label></div>
    {probes}
    {ok && <dl className="stats"><div><dt>{m.kind === 'L' ? 'მავთულის წინაღობა' : 'ESR'}</dt><dd>{eng(m.r, 'Ω')}</dd></div><div><dt>ვარგისიანობა Q</dt><dd>{m.q > 9999 ? '> 9999' : m.q.toPrecision(3)}</dd></div><div><dt>|Z|</dt><dd>{eng(m.z, 'Ω')}</dd></div><div><dt>ფაზა</dt><dd>{m.angle.toFixed(1)}°</dd></div></dl>}
    {!m && !snap && <p className="fine">შუპები კონდენსატორის ან კოჭის ფეხებს შეახეთ. წრედი გამორთული უნდა იყოს.</p>}
    {m && m.value < 0 && <p className="warn">ამ სიხშირეზე წრედი {m.kind === 'L' ? 'ტევადობასავით' : 'ინდუქტივობასავით'} იქცევა. ავტომატური რეჟიმი ან სხვა სიხშირე აირჩიეთ.</p>}
  </>;
}
