import { useEffect, useMemo, useRef, useState } from 'react';
import { connections, sheetView } from '../model/connect';
import { defOf, eng, isSource } from '../model/library';
import type { Analysis, Part, Project, SpiceSetup } from '../model/types';
import { canStop, simulate, SpiceError, stop, type Run } from '../spice/engine';
import { evaluate, parseList, unitOf, type Curve } from '../spice/expr';
import { metersOf, netlist, ownAnalysis, sourceName } from '../spice/netlist';
import { guides } from '../content/guides';
import { Learn } from './Learn';
import { ParamField } from './Num';
import { spectrum } from '../engine/fft';
import { ideal, type Spread } from '../model/real';
import { measures, type Chance } from '../model/types';
import { Hist } from './Hist';
import { Plot, type Line } from './Plot';

export const newSetup = (): SpiceSetup => ({ analysis: { k: 'tran', stop: 0.1, step: 1e-4, start: 0, zero: false }, directives: '', traces: [] });
const kinds: [Analysis['k'], string, string][] = [['op', 'მუდმივი რეჟიმი', '.op'], ['tran', 'დროში', '.tran'], ['ac', 'სიხშირის მიხედვით', '.ac'], ['dc', 'ძაბვის ცვლილება', '.dc']];
const colors = ['#5ff0a8', '#ffb454', '#6fb7ff', '#ff7d9c', '#d7a3ff', '#f4ef6b', '#7de3e8', '#ff9d6b'];
const LIMIT = 200000;
interface Result { runs: { label: string; run: Run; project: Project }[]; stale: string }

interface Props { project: Project; edit(s: SpiceSetup): void; picking: boolean; pick(on: boolean): void; onTags(t?: Map<string, string>): void; onClose(): void; pro: boolean; save(name: string, data: string): void }
const field = (label: string, unit: string, min: number, max: number) => ({ key: label, label, unit, min, max, default: min, level: 'hobby' as const });
const swept = (q: Part) => defOf(q.def).params.filter((d) => !d.options && !/max|power|iMax|vMax|^tol$|^tcr$|capacity/i.test(d.key));

/** SPICE-ის პანელი: ანალიზი, მრუდები, დირექტივები, ნეტლისტი და ჟურნალი. */
export function Spice({ project, edit, picking, pick, onTags, onClose, pro, save }: Props) {
  const setup = project.spice ?? newSetup(), a = setup.analysis, view = useMemo(() => sheetView(project), [project]);
  const [tab, setTab] = useState<'plot' | 'text' | 'net' | 'log'>('plot'), [busy, setBusy] = useState(false), [error, setError] = useState(''), [log, setLog] = useState(''), [result, setResult] = useState<Result>(), [typed, setTyped] = useState(''), [wrong, setWrong] = useState(''), [linear, setLinear] = useState(false), [fft, setFft] = useState(false), [done, setDone] = useState(0), [shape, setShape] = useState<'lines' | 'hist'>('lines');
  const halt = useRef(false), alive = useRef(true); useEffect(() => { alive.current = true; return () => { alive.current = false; onTags(undefined); }; }, []);
  const set = (s: Partial<SpiceSetup>) => edit({ ...setup, ...s }), analysis = (x: Analysis) => set({ analysis: x });
  const text = useMemo(() => { try { return netlist(view, { analysis: a, directives: setup.directives }).text; } catch (e) { return `* ${(e as Error).message}`; } }, [view, a, setup.directives]);
  const sources = view.parts.filter((q) => sourceName(q) && isSource(q.def)), sweep = setup.sweep, sweepPart = view.parts.find((q) => q.uuid === sweep?.part);
  const chance = setup.chance, stamp = JSON.stringify([text, sweep, chance && [chance.runs, chance.spread]]);

  const variants = (): Variant[] => {
    // Monte Carlo: პირველი გამოთვლა ნომინალური მნიშვნელობებით სრულდება, დანარჩენი კი შემთხვევითი ეგზემპლარებით
    if (chance) return Array.from({ length: chance.runs + 1 }, (_, i) => ({ label: i ? `№ ${i}` : 'ნომინალური', project: { ...view, conditions: { ...(view.conditions ?? ideal), spread: i > 0, seed: i } }, spread: chance.spread }));
    if (sweep?.part === 'temp') { const list = parseList(sweep.values.replace(/−/g, '-')); if (!list.length || list.length > 12 || list.some((t) => t < -40 || t > 125)) throw new Error('ტემპერატურები ჩაწერეთ −40 °C-დან 125 °C-მდე, მაგალითად −20, 27, 85.'); return list.map((temp) => ({ label: `${temp} °C`, project: { ...view, conditions: { ...(view.conditions ?? ideal), temp } } })); }
    if (!sweep || !sweepPart) return [{ label: '', project: view }];
    const def = defOf(sweepPart.def).params.find((q) => q.key === sweep.key); if (!def) return [{ label: '', project: view }];
    const list = parseList(sweep.values); if (!list.length) throw new Error('გადასარჩევი მნიშვნელობები ჩაწერეთ, მაგალითად 1k 2,2k 4,7k.'); if (list.length > 12) throw new Error('ერთდროულად მაქსიმუმ 12 მნიშვნელობის გამოთვლაა შესაძლებელი.');
    return list.map((v) => { if (v < def.min || v > def.max) throw new Error(`${sweepPart.ref}: დასაშვებია ${eng(def.min, def.unit)}-დან ${eng(def.max, def.unit)}-მდე.`); return { label: `${sweepPart.ref} = ${eng(v, def.unit)}`, project: { ...view, parts: view.parts.map((q) => (q.uuid === sweepPart.uuid ? { ...q, params: { ...q.params, [sweep.key]: v } } : q)) } }; });
  };
  const go = async () => {
    setError(''); setBusy(true); onTags(undefined);
    try {
      if (!view.parts.length) throw new Error('სქემა ცარიელია.');
      if (!ownAnalysis(setup.directives)) {
        if (a.k === 'tran' && (a.stop - a.start) / a.step > LIMIT) throw new Error('წერტილების რაოდენობა ძალიან დიდია. ბიჯი გაზარდეთ ან დრო შეამცირეთ.');
        if (a.k === 'tran' && a.start >= a.stop) throw new Error('დასაწყისი დასასრულზე ადრე უნდა იყოს.');
        if (a.k === 'ac' && a.from >= a.to) throw new Error('საწყისი სიხშირე საბოლოოზე ნაკლები უნდა იყოს.');
        if (a.k === 'dc') { if (!sources.some((q) => q.uuid === a.part)) throw new Error('ის წყარო აირჩიეთ, რომლის ძაბვაც უნდა შეიცვალოს.'); if (a.from >= a.to || (a.to - a.from) / a.step > LIMIT) throw new Error('ძაბვის დიაპაზონი და ბიჯი შეამოწმეთ.'); }
        if (a.k === 'ac' && !view.parts.some((q) => q.def === 'generator' || q.def === 'microphone')) throw new Error('სიხშირული ანალიზისთვის წრედში სიგნალის გენერატორია საჭირო.');
      }
      const runs: Result['runs'] = [];
      const all = variants(); halt.current = false; for (const q of all) { const run = await simulate(netlist(q.project, { analysis: a, directives: setup.directives, sense: true, spread: q.spread }).text); if (!alive.current) return; runs.push({ ...q, run }); if (all.length > 12) { setDone(runs.length / all.length); await new Promise((r) => setTimeout(r)); if (halt.current) break; } }
      setResult({ runs, stale: stamp }); setLog(runs.slice(0, 12).map((r) => (r.label ? `=== ${r.label} ===\n` : '') + r.run.log).join('\n\n')); setTab('plot');
      const cut = runs.find((q) => q.run.cut); if (cut) setError(`გამოთვლა ბოლომდე ვერ შესრულდა, ამიტომ გრაფიკი არასრულია. ${cut.run.cut}`);
      const r = runs[0].run; if (r.xKind === 'none') { const con = connections(view); onTags(new Map(con.nets.flatMap((n) => { const v = r.re.get(`v(${n.name.toLowerCase()})`)?.[0]; return v === undefined ? [] : [[n.name, eng(Math.abs(v) < 1e-9 ? 0 : v, 'V')] as [string, string]]; }))); } 
      if (!setup.traces.length && (r.xKind !== 'none' || chance)) pick(true);
    } catch (e) { if (alive.current) { setError((e as Error).message); if (e instanceof SpiceError) setLog(e.log); } }
    if (alive.current) { setBusy(false); setDone(0); }
  };

  const curves = useMemo(() => {
    if (!result) return { lines: [] as Line[], bad: new Map<string, string>() };
    const lines: Line[] = [], bad = new Map<string, string>(), crowd = result.runs.length > 12, many = result.runs.length > 1 && !crowd; let n = 0;
    for (const t of setup.traces) for (const [k, r] of [...result.runs.entries()].reverse()) {
      const quiet = crowd && k > 0;
      try {
        const c = evaluate(t, { run: r.run, project: r.project, con: connections(r.project) }), color = colors[(crowd ? setup.traces.indexOf(t) : n++) % colors.length], x = r.run.x ?? [], name = many ? `${t}, ${r.label}` : t;
        if (r.run.xKind === 'frequency') {
          const mag = c.im ? c.re.map((v, i) => Math.hypot(v, c.im![i])) : c.re;
          lines.push(linear || !c.im ? { name, color, quiet, x, y: mag, unit: unitOf(c) } : { name, color, quiet, x, y: mag.map((v) => 20 * Math.log10(v || 1e-30)), unit: 'dB' });
          if (c.im && !linear && !quiet) lines.push({ name: `${name}, ფაზა`, color, dash: true, right: true, x, y: phase(c), unit: '°' });
        } else if (fft && r.run.xKind === 'time') { const s = spectrum(x, c.re, 'hann', 65536); if (s) { const y = s.a.slice(1).map((v) => 20 * Math.log10(v || 1e-30)), top = Math.max(...y); lines.push({ name, color, quiet, x: s.f.slice(1), y: linear ? s.a.slice(1) : y.map((v) => Math.max(v, top - 120)), unit: linear ? unitOf(c) : 'dB' }); } } else lines.push({ name, color, quiet, x, y: c.re, unit: unitOf(c) });
      } catch (e) { bad.set(t, (e as Error).message); }
    }
    return { lines, bad };
  }, [result, setup.traces, linear, fft]);
  const sample = useMemo(() => { if (!result || result.runs.length < 13 || !setup.traces.length) return undefined; try { const list = result.runs.slice(1).map((r) => { const c = evaluate(setup.traces[0], { run: r.run, project: r.project, con: connections(r.project) }); return { v: extract(chance?.measure ?? 'max', c, r.run.x), unit: unitOf(c) }; }); return { values: list.map((q) => q.v), unit: list[0].unit }; } catch { return undefined; } }, [result, setup.traces, chance?.measure]);
  const first = result?.runs[0].run, con = useMemo(() => connections(view), [view]);
  const add = (t: string) => { const v = t.trim(); if (!v) return; if (result) try { const r = result.runs[0]; evaluate(v, { run: r.run, project: r.project, con: connections(r.project) }); } catch (e) { setWrong((e as Error).message); return; } setWrong(''); setTyped(''); if (!setup.traces.includes(v)) set({ traces: [...setup.traces, v].slice(-12) }); };
  const signals = [...con.nets.filter((n) => n.name !== 'GND').map((n) => `V(${n.name})`), ...view.parts.map((q) => `I(${q.ref})`), ...metersOf(view).flatMap((m, i) => (m.mode[0] === 'A' ? [`I(A${i + 1})`] : [])), ...view.parts.map((q) => `P(${q.ref})`)];
  const csv = () => { if (!first?.x) return; const L = curves.lines, same = L.every((l) => l.x === L[0]?.x); const rows = same ? L[0].x.map((x, i) => [x, ...L.map((l) => l.y[i])].join(',')) : L.flatMap((l) => l.x.map((x, i) => `${l.name.replace(/,/g, ';')},${x},${l.y[i]}`)); save('spice.csv', `\ufeff${same ? ['x', ...L.map((l) => `"${l.name} [${l.unit}]"`)].join(',') : 'trace,x,y'}\n${rows.join('\n')}`); };

  return (
    <section className="spice" aria-label="SPICE">
      <div className="spicehead"><b>SPICE</b>
        <select aria-label="ანალიზი" value={a.k} onChange={(e) => { const k = e.target.value as Analysis['k']; analysis(k === 'op' ? { k } : k === 'tran' ? newSetup().analysis : k === 'ac' ? { k, from: 1, to: 1e6, points: 50 } : { k, part: sources[0]?.uuid ?? '', from: 0, to: 5, step: 0.01 }); }}>{kinds.map(([k, n, s]) => <option key={k} value={k}>{n} ({s})</option>)}</select>
        {busy && canStop() ? <button className="primary stopit" onClick={() => { halt.current = true; if (!done) stop(); }}>■ შეწყვეტა</button> : <button className="primary" disabled={busy} onClick={() => void go()}>{busy ? (done ? `ითვლება… ${Math.round(done * 100)}%` : 'ითვლება…') : '▶ გამოთვლა'}</button>}
        <span className="tabs" role="tablist">{([['plot', 'შედეგი'], ['text', 'დირექტივები'], ['net', 'ნეტლისტი'], ['log', 'ჟურნალი']] as const).map(([k, n]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{n}</button>)}</span>
        <span className="help"><Learn id={guides.spice} text="ინსტრუქცია" /><Learn id={guides.solver} /></span>
        <button className="icon" aria-label="SPICE-ის პანელის დახურვა" onClick={onClose}>×</button></div>
      <div className="spicebody">
        <div className="setup">
          {a.k === 'tran' && <><ParamField def={field('დასასრული', 's', 1e-9, 1e4)} value={a.stop} set={(stop) => analysis({ ...a, stop, step: stop / 1000 })} /><ParamField def={field('მაქსიმალური ბიჯი', 's', 1e-12, 1e3)} value={a.step} set={(step) => analysis({ ...a, step })} /><ParamField def={field('შედეგის დასაწყისი', 's', 0, 1e4)} value={a.start} set={(start) => analysis({ ...a, start })} />
            <label className="check"><input type="checkbox" checked={a.zero} onChange={(e) => analysis({ ...a, zero: e.target.checked })} /> დაუმუხტავი კონდენსატორებით</label></>}
          {a.k === 'ac' && <><ParamField def={field('საწყისი სიხშირე', 'Hz', 1e-3, 1e9)} value={a.from} set={(from) => analysis({ ...a, from })} /><ParamField def={field('საბოლოო სიხშირე', 'Hz', 1e-2, 1e10)} value={a.to} set={(to) => analysis({ ...a, to })} /><ParamField def={field('წერტილი დეკადაზე', '', 5, 500)} value={a.points} set={(points) => analysis({ ...a, points: Math.round(points) })} /><p className="fine">გენერატორის ამპლიტუდა აქ 1 V-ად ითვლება, ამიტომ V(OUT) გადაცემის კოეფიციენტის ტოლია.</p></>}
          {a.k === 'dc' && <><label className="field"><span>წყარო</span><select value={a.part} onChange={(e) => analysis({ ...a, part: e.target.value })}><option value="">აირჩიეთ</option>{sources.map((q) => <option key={q.uuid} value={q.uuid}>{q.ref}</option>)}</select></label><ParamField def={field('საწყისი ძაბვა', 'V', -1000, 1000)} value={a.from} set={(from) => analysis({ ...a, from })} /><ParamField def={field('საბოლოო ძაბვა', 'V', -1000, 1000)} value={a.to} set={(to) => analysis({ ...a, to })} /><ParamField def={field('ბიჯი', 'V', 1e-6, 100)} value={a.step} set={(step) => analysis({ ...a, step })} /></>}
          <label className="field"><span>პარამეტრის გადარჩევა</span><select disabled={!!chance} value={sweep?.part === 'temp' ? 'temp' : sweepPart ? sweep!.part : ''} onChange={(e) => { if (e.target.value === 'temp') return set({ sweep: { part: 'temp', key: 'temp', values: '-20, 27, 85' } }); const q = view.parts.find((x) => x.uuid === e.target.value); set({ sweep: q ? { part: q.uuid, key: swept(q)[0].key, values: [0.5, 1, 2].map((k) => eng(q.params[swept(q)[0].key] * k, '').trim()).join(', ') } : undefined }); }}><option value="">არ არის</option><option value="temp">ტემპერატურა, °C</option>{view.parts.filter((q) => swept(q).length).map((q) => <option key={q.uuid} value={q.uuid}>{q.ref}</option>)}</select></label>
          {sweepPart && sweep && <>{swept(sweepPart).length > 1 && <select aria-label="პარამეტრი" value={sweep.key} onChange={(e) => set({ sweep: { ...sweep, key: e.target.value } })}>{swept(sweepPart).map((d) => <option key={d.key} value={d.key}>{d.label}</option>)}</select>}<label className="field"><span>მნიშვნელობები</span><input value={sweep.values} onChange={(e) => set({ sweep: { ...sweep, values: e.target.value.slice(0, 200) } })} /></label></>}
          {sweep?.part === 'temp' && !chance && <label className="field"><span>მნიშვნელობები, °C</span><input value={sweep.values} onChange={(e) => set({ sweep: { ...sweep, values: e.target.value.slice(0, 200) } })} /></label>}
          {(pro || chance) && <><label className="check"><input type="checkbox" checked={!!chance} onChange={(e) => set({ chance: e.target.checked ? { runs: 50, spread: 'gauss', measure: a.k === 'ac' ? 'corner' : 'max' } : undefined })} /> Monte Carlo</label>
            {chance && <><label className="field"><span>რამდენი ეგზემპლარი</span><select value={chance.runs} onChange={(e) => set({ chance: { ...chance, runs: +e.target.value } })}>{[20, 50, 100, 200, 500].map((v) => <option key={v}>{v}</option>)}</select></label>
              <label className="field"><span>განაწილება</span><select value={chance.spread} onChange={(e) => set({ chance: { ...chance, spread: e.target.value as Spread } })}><option value="gauss">ნორმალური (3σ = ტოლერანსი)</option><option value="flat">თანაბარი</option></select></label><p className="fine"><Learn id={guides.chance} /></p></>}</>}
          {view.conditions && <p className="fine">ითვლება რეალურ პირობებში: {Math.round(view.conditions.temp)} °C{view.conditions.spread && !chance ? `, ეგზემპლარების ნაკრები № ${view.conditions.seed}` : ''}.</p>}
          {ownAnalysis(setup.directives) && <p className="fine">ანალიზი დირექტივებში არის მითითებული, ამიტომ აქაური პარამეტრები არ გამოიყენება.</p>}
        </div>
        <div className="output">
          {view.parts.some((q) => q.def === 'nano') && <p className="fine">SPICE მიკროკონტროლერის პროგრამას არ ასრულებს: Nano-ს ფეხები აქ თავისუფალ შესავლებად ითვლება.</p>}
          {error && <p className="warn" role="alert">{error}</p>}
          {tab === 'plot' && <>
            {(first ? first.xKind !== 'none' : a.k !== 'op') || chance ? <div className="traces"><button aria-pressed={picking} onClick={() => pick(!picking)} title="დააჭირეთ სადენს ძაბვისთვის, კომპონენტს დენისთვის">⌖ სქემიდან არჩევა</button>
              <select aria-label="სიგნალის დამატება" value="" onChange={(e) => add(e.target.value)}><option value="">+ სიგნალი</option>{signals.map((s) => <option key={s}>{s}</option>)}</select>
              <form onSubmit={(e) => { e.preventDefault(); add(typed); }}><input aria-label="გამოსახულება" placeholder="მაგ. V(OUT)/V(IN)" value={typed} onChange={(e) => { setTyped(e.target.value); setWrong(''); }} /></form>
              {first?.xKind === 'time' && pro && <button aria-pressed={fft} title="მრუდის სპექტრი: რომელი სიხშირეებისგან შედგება სიგნალი" onClick={() => setFft(!fft)}>FFT</button>}
              {sample && <><button aria-pressed={shape === 'hist'} onClick={() => setShape(shape === 'hist' ? 'lines' : 'hist')}>სტატისტიკა</button></>}
              {(first?.xKind === 'frequency' || (fft && first?.xKind === 'time')) && <button aria-pressed={linear} onClick={() => setLinear(!linear)}>წრფივი სკალა</button>}
              {!!curves.lines.length && first?.x && <button onClick={csv}>CSV</button>}</div> : null}
            {wrong && <p className="warn">{wrong}</p>}
            {!!setup.traces.length && ((first ? first.xKind !== 'none' : a.k !== 'op') || chance) && <div className="tracelist">{setup.traces.map((t) => <span key={t} className={curves.bad.has(t) ? 'bad' : ''} title={curves.bad.get(t)}>{t}<button aria-label={`${t}: მოშორება`} onClick={() => set({ traces: setup.traces.filter((x) => x !== t) })}>×</button></span>)}</div>}
            {result && result.stale !== stamp && <p className="fine">სქემა ან ანალიზი შეიცვალა. შედეგის განახლებისთვის გამოთვლა თავიდან შეასრულეთ.</p>}
            {!result ? <p className="hintbox">ჯერ ღილაკს „გამოთვლა“ დააჭირეთ, შემდეგ კი სქემაზე სადენი (ძაბვისთვის) ან კომპონენტი (დენისთვის) აირჩიეთ და შესაბამისი მრუდი აქ გამოჩნდება. პირველად ngspice-ის ჩატვირთვას რამდენიმე წამი სჭირდება.</p>
              : sample && chance && (shape === 'hist' || first!.xKind === 'none') ? <><div className="traces"><label>სიდიდე <select value={chance.measure} onChange={(e) => set({ chance: { ...chance, measure: e.target.value as Chance['measure'] } })}>{measures.filter((m) => (first!.xKind === 'frequency' ? m !== 'mean' : m !== 'corner' && m !== 'peak')).map((m) => <option key={m} value={m}>{names[m]}</option>)}</select></label><Bound name="ქვედა ზღვარი" value={chance.lo} set={(lo) => set({ chance: { ...chance, lo } })} /><Bound name="ზედა ზღვარი" value={chance.hi} set={(hi) => set({ chance: { ...chance, hi } })} /></div><Hist values={sample.values} unit={chance.measure === 'corner' || chance.measure === 'peak' ? 'Hz' : sample.unit} name={setup.traces[0]} lo={chance.lo} hi={chance.hi} /></>
              : first!.xKind === 'none' ? <OpTable result={{ ...result, runs: result.runs.slice(0, 12) }} />
              : curves.lines.length ? <Plot lines={curves.lines} xUnit={fft && first!.xKind === 'time' ? 'Hz' : { time: 's', frequency: 'Hz', sweep: 'V', none: '' }[first!.xKind]} xName={fft && first!.xKind === 'time' ? 'სიხშირე' : { time: 'დრო', frequency: 'სიხშირე', sweep: 'წყაროს ძაბვა', none: '' }[first!.xKind]} xLog={first!.xKind === 'frequency' || (fft && first!.xKind === 'time')} />
              : <p className="hintbox">გამოთვლა დასრულდა. სქემაზე ის სადენი ან კომპონენტი აირჩიეთ, რომლის მრუდიც გაინტერესებთ.</p>}</>}
          {tab === 'text' && <><textarea aria-label="SPICE-ის დირექტივები" spellCheck={false} value={setup.directives} placeholder={'.model BC547 NPN(IS=7e-15 BF=375 VAF=69)\n.meas tran umax MAX V(OUT)\n.ic V(OUT)=0'} onChange={(e) => set({ directives: e.target.value.slice(0, 20000) })} />
            <p className="fine">აქ მწარმოებლის .model ან .subckt, ასევე .meas, .ic, .options და სხვა სტრიქონები ჩასვით. მოდელის სახელი შემდეგ კომპონენტის პანელში მიუთითეთ. .meas-ის შედეგი ჟურნალში იწერება. ცოცხალი სიმულაცია ამ სტრიქონებს არ ითვალისწინებს.</p></>}
          {tab === 'net' && <><div className="traces"><button onClick={() => void navigator.clipboard?.writeText(text)}>კოპირება</button><button onClick={() => save('circuit.cir', text)}>.cir ფაილი</button></div><pre>{text}</pre></>}
          {tab === 'log' && <pre>{log || 'ჟურნალი ცარიელია, რადგან გამოთვლა ჯერ არ შესრულებულა.'}</pre>}
        </div>
      </div>
    </section>
  );
}
type Variant = { label: string; project: Project; spread?: Spread };
const names: Record<Chance['measure'], string> = { max: 'უდიდესი', min: 'უმცირესი', mean: 'საშუალო', pp: 'პიკიდან პიკამდე', last: 'ბოლო მნიშვნელობა', corner: '−3 dB სიხშირე', peak: 'პიკის სიხშირე' };
/** ერთი რიცხვი მთელი მრუდიდან. */
export function extract(m: Chance['measure'], c: Curve, x?: number[]): number {
  const y = c.im ? c.re.map((v, i) => Math.hypot(v, c.im![i])) : c.re; let lo = Infinity, hi = -Infinity, at = 0; y.forEach((v, i) => { if (v < lo) lo = v; if (v > hi) { hi = v; at = i; } });
  if (m === 'max') return hi; if (m === 'min') return lo; if (m === 'pp') return hi - lo; if (m === 'last') return y[y.length - 1];
  if (m === 'peak') return x?.[at] ?? NaN;
  // საშუალო დროის მიხედვით, რადგან ngspice-ის ბიჯი ცვლადია
  if (m === 'mean') { if (!x || x.length < 2) return y[0]; let s = 0; for (let i = 1; i < y.length; i++) s += ((y[i] + y[i - 1]) / 2) * (x[i] - x[i - 1]); return s / (x[x.length - 1] - x[0]); }
  if (!x) return NaN; const k = hi / Math.SQRT2, cross = (i: number, j: number) => x[i] * (x[j] / x[i]) ** ((y[i] - k) / (y[i] - y[j]));
  for (let i = at + 1; i < y.length; i++) if (y[i] < k) return cross(i - 1, i); for (let i = at - 1; i >= 0; i--) if (y[i] < k) return cross(i + 1, i); return NaN;
}
function Bound({ name, value, set }: { name: string; value?: number; set(v?: number): void }) {
  const [text, setText] = useState(value === undefined ? '' : String(value)), read = () => { try { const [v] = parseList(text); set(v); } catch { setText(''); set(undefined); } };
  return <label>{name} <input className="bound" value={text} placeholder="არ არის" onChange={(e) => setText(e.target.value.slice(0, 20))} onBlur={read} onKeyDown={(e) => { if (e.key === 'Enter') read(); }} /></label>;
}
/** უწყვეტი ფაზა: ±180°-ზე ნახტომის გარეშე. */
function phase(c: Curve): number[] { let last = 0, turn = 0; return c.re.map((v, i) => { const p = (Math.atan2(c.im![i], v) * 180) / Math.PI; if (i) { if (p - last > 180) turn -= 360; else if (p - last < -180) turn += 360; } last = p; return p + turn; }); }

function OpTable({ result }: { result: Result }) {
  const { project } = result.runs[0], con = connections(project), many = result.runs.length > 1;
  const get = (t: string, r: Result['runs'][number]) => { try { const c = evaluate(t, { run: r.run, project: r.project, con: connections(r.project) }); return eng(Math.abs(c.re[0]) < 1e-12 ? 0 : c.re[0], unitOf(c)); } catch { return '–'; } };
  const rows = (list: string[]) => list.map((t) => <tr key={t}><th>{t}</th>{result.runs.map((r, i) => <td key={i}>{get(t, r)}</td>)}</tr>);
  return <div className="scroll optable"><table>{many && <thead><tr><th />{result.runs.map((r) => <th key={r.label}>{r.label}</th>)}</tr></thead>}<tbody>{rows(con.nets.filter((n) => n.name !== 'GND').map((n) => `V(${n.name})`))}{rows(project.parts.flatMap((q) => (defOf(q.def).pins.length === 2 ? [`I(${q.ref})`] : defOf(q.def).pins.map((d) => `I(${q.ref}:${d.id})`))))}{rows(project.parts.map((q) => `P(${q.ref})`))}</tbody></table></div>;
}
