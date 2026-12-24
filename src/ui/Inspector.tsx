import { wireColors } from '../model/board';
import { defOf, eng, trustLabel, visibleAt } from '../model/library';
import type { Jumper, Level, Params, Part, Reading } from '../model/types';
import { colorCode } from '../three/parts';
import { ParamField } from './Num';

interface Props {
  part?: Part; jumper?: Jumper; reading?: Reading; running: boolean; broken: boolean; level: Level; empty: boolean;
  onParams(p: Params): void; onControl(v: number): void; onRotate(): void; onRemove(): void; onColor(c: string): void;
}

export function Control({ part, set }: { part: Part; set: (v: number) => void }) {
  const c = defOf(part.def).control;
  if (!c) return null;
  const v = part.control ?? c.default;
  if (c.kind === 'slider') return <label className="field range"><span>{c.label} <b>{c.text(v)}</b></span><input type="range" min={c.min} max={c.max} step={(c.max - c.min) / 200} value={v} onChange={(e) => set(+e.target.value)} /></label>;
  if (c.kind === 'toggle') return <button className="wide" aria-pressed={!!v} onClick={() => set(v ? 0 : 1)}>{part.ref}: {c.text(v)}</button>;
  return <button className="wide" aria-pressed={!!v} onPointerDown={() => set(1)} onPointerUp={() => set(0)} onPointerLeave={() => v && set(0)} onKeyDown={(e) => { if (e.code === 'Space' && !e.repeat) set(1); }} onKeyUp={() => set(0)}>{part.ref}: დააჭირეთ და გეჭიროთ</button>;
}

export function Inspector(p: Props) {
  if (p.jumper) return (
    <section className="panel"><h2>სადენი</h2><p>აკავშირებს ხვრელებს <b>{p.jumper.from}</b> და <b>{p.jumper.to}</b>. ბოლოები ცალ-ცალკე გადააქვთ.</p>
      {!p.running && <><div className="colors" role="group" aria-label="ფერი">{wireColors.map((c) => <button key={c} aria-label={`ფერი ${c}`} aria-pressed={p.jumper!.color === c} style={{ background: c }} onClick={() => p.onColor(c)} />)}</div><div className="row"><button onClick={p.onRemove}>წაშლა</button></div></>}
    </section>
  );
  if (!p.part) return (
    <section className="panel"><h2>როგორ ავაწყოთ</h2>
      <ol><li>გახსენით ჯგუფი მარცხნივ და გადმოიტანეთ კომპონენტი დაფაზე.</li><li>დააჭირეთ „სადენს“ და შეაერთეთ ორი ხვრელი.</li><li>დააჭირეთ „ჩართვას“.</li></ol>
      <p>მიუახლოვეთ კურსორი ხვრელს: მწვანედ მონიშნული ხვრელები დაფის შიგნით ერთმანეთთანაა შეერთებული.</p>
    </section>
  );
  const { part, level, reading } = p, d = defOf(part.def), pins = d.pins;
  const params = d.params.filter((q) => visibleAt(q.level, level));
  return (
    <section className="panel">
      <h2>{d.name} <small>{part.ref}</small></h2>
      {p.broken && <p className="warn">კომპონენტი დაზიანებულია. სიმულაციის გაჩერების შემდეგ ახლით შეიცვლება.</p>}
      <p>{d.description[level]}</p>
      <Control part={part} set={p.onControl} />
      {p.running && reading && <dl>
        {pins.length === 2 && <div><dt>ძაბვა</dt><dd>{eng(reading.v[pins[0].id] - reading.v[pins[1].id], 'V')}</dd></div>}
        {pins.length === 2 ? <div><dt>დენი</dt><dd>{eng(Math.abs(reading.i[pins[0].id]), 'A')}</dd></div> : pins.map((q) => <div key={q.id}><dt>{q.label}</dt><dd>{eng(reading.v[q.id], 'V')} · {eng(reading.i[q.id], 'A')}</dd></div>)}
        <div><dt>{part.def === 'supply' ? 'გასცემს' : 'მოიხმარს'}</dt><dd>{eng(Math.abs(reading.power), 'W')}</dd></div>
        {level !== 'child' && d.limits.map((l) => { const v = l.value(reading, part.params), m = l.max(part.params); return v < m * 0.005 ? null : <div key={l.label} className={v > m * 1.02 ? 'over' : ''}><dt>დატვირთვა ({l.label.toLowerCase()})</dt><dd>{Math.round((v / m) * 100)}%</dd></div>; })}
      </dl>}
      {params.map((q) => <ParamField key={part.uuid + q.key} def={q} value={part.params[q.key]} presets={q.level === 'child'} slider={d.place.kind === 'leads'} set={(v) => p.onParams({ ...part.params, [q.key]: v })} />)}
      {part.def === 'resistor' && <p className="bands" aria-hidden="true">{colorCode(part.params.resistance).map((c, i) => <i key={i} style={{ background: c }} />)}</p>}
      {level !== 'child' && <p className="fine">{pins.some((q) => q.label) && <>ფეხები: {pins.map((q) => `${q.id} – ${q.label ?? q.id} (${part.board[q.id][0]})`).join(', ')}.</>}{level === 'pro' && <><br />მოდელი: {trustLabel[d.trust]}. {d.source}.</>}</p>}
      {!p.running && <div className="row">{d.place.kind !== 'leads' && <button onClick={p.onRotate} title="R">შემობრუნება</button>}<button onClick={p.onRemove} title="Delete">წაშლა</button></div>}
    </section>
  );
}
