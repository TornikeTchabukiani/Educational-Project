import { useEffect, useRef, useState } from 'react';
import { arrows } from '../content/Formula';
import { labs, type LabControl, type LiveLabId, type LiveLabSpec } from '../content/labs';
import { beam, beamPath, dropCharge, dropSpeed } from '../lab/devices';
import { experiments, open } from '../lab/experiments';
import { labItems, param } from '../lab/items';
import { advance, isElectron, launch, pose, still, topSpeed } from '../lab/motion';
import { place, settle, solve, type Solved } from '../lab/physics';
import { emptyLab, lab } from '../lab/store';
import type { LabItem, LabProject } from '../lab/types';
import { labelHeight, LabScene } from '../three/lab';
import { captionOf, carry, FORCED, forcesOf, layerNames, Param, passMagnet, Slide, speeds, tesla } from './labParts';
import { usePhone } from './device';
import { scrollKey } from './LiveBoard';
import { RigPanel } from './RigPanel';
import { Microscope } from './Microscope';

const first = (id: string, s: LiveLabSpec): LabProject => ({ ...emptyLab(), items: s.items.map((q, i) => ({ uuid: `${id}-${i}`, rot: 0, q: 0, ...q }) as LabItem), layers: { ...emptyLab().layers, forces: false, ...s.layers } });

/** სტატიაში ჩასმული ცდა: საგნები მაგიდაზე გადაადგილდება, სრული ცდა კი ღილაკით ლაბორატორიაში იხსნება. */
export function LiveLab({ id }: { id: LiveLabId }) {
  const spec: LiveLabSpec = labs[id], exp = experiments.find((e) => e.id === spec.experiment)!;
  const phone = usePhone(), host = useRef<HTMLDivElement>(null), tags = useRef<HTMLDivElement>(null), scene = useRef<LabScene>(undefined), motion = useRef(still()), solved = useRef<Solved>(undefined), forces = useRef(new Map<string, [number, number]>()), dirty = useRef(true), held = useRef<{ id: string; height: number; dx: number; dz: number }>(undefined);
  const project = useRef<LabProject>(undefined), [, tick] = useState(0), [view, setView] = useState<'angle' | 'top'>('angle'), [failed, setFailed] = useState(false), [speed, setSpeed] = useState(20);
  if (!project.current) { project.current = first(id, spec); solved.current = solve(project.current.items); }
  const p = project.current, put = (next: LabProject) => { project.current = next; dirty.current = true; tick((k) => k + 1); };
  const change = (items: LabItem[]) => put({ ...project.current!, items: settle(project.current!.items, items, pose(motion.current)) });
  const edit = (q: LabItem, c: Partial<LabItem>) => change(project.current!.items.map((o) => (o.uuid === q.uuid ? { ...o, ...c } : o)));

  useEffect(() => {
    const el = host.current!; let s: LabScene; try { s = scene.current = new LabScene(el); } catch { setFailed(true); return; }
    let shown = 0, framed = false; dirty.current = true;
    s.onFrame = (dt) => {
      const m = motion.current, now = project.current!, r = advance(now.items, m, dt, dirty.current, held.current?.id); if (r.items !== now.items) { project.current = { ...now, items: r.items }; dirty.current = true; }
      for (const c of Object.values(m.coils)) if (c.run?.done) c.run = undefined;
      if (r.moving || dirty.current) { dirty.current = false; const next = project.current!; solved.current = solve(next.items, pose(m)); forces.current = forcesOf(next, solved.current); s.set(next, solved.current, m, forces.current); if (!framed) { framed = true; s.view('angle'); } if (performance.now() - shown > 90 || !r.moving) { shown = performance.now(); tick((k) => k + 1); } }
      const taken: [number, number, number][] = [];
      for (const t of tags.current?.children ?? []) { const q = project.current!.items.find((o) => o.uuid === (t as HTMLElement).dataset.id); if (!q) continue; const [x, y] = s.screen(q.x, labelHeight[q.def], q.z), half = (t as HTMLElement).offsetWidth / 2; let up = y - (s.top && q.def !== 'balance' ? 24 : 0); for (let i = 0; i < 5 && taken.some(([a, b, c]) => Math.abs(a - x) < half + c + 3 && Math.abs(b - up) < 23); i++) up -= 24; up = Math.max(26, up); taken.push([x, up, half]); (t as HTMLElement).style.transform = `translate(${Math.max(half + 4, Math.min(el.clientWidth - half - 4, x)).toFixed(1)}px,${up.toFixed(1)}px) translate(-50%,-100%)`; }
    };
    const io = new IntersectionObserver(([e]) => { s.paused = !e.isIntersecting; }); io.observe(el);
    const down = (e: PointerEvent) => { if (e.target !== s.canvas || e.button) return; const h = s.hit(e.clientX, e.clientY); s.controls.enabled = !h; const q = h && project.current!.items.find((o) => o.uuid === h.id), at = h && s.pointAt(e.clientX, e.clientY, h.height); if (q && at) held.current = { id: q.uuid, height: h.height, dx: q.x - at[0], dz: q.z - at[1] }; };
    const move = (e: PointerEvent) => {
      const d = held.current; if (!d) { if (e.target === s.canvas && e.pointerType === 'mouse' && !e.buttons) s.canvas.style.cursor = s.hit(e.clientX, e.clientY) ? 'grab' : ''; return; }
      const at = s.pointAt(e.clientX, e.clientY, d.height), now = project.current!; if (at) { const items = carry(now.items, d.id, at[0] + d.dx, at[1] + d.dz, pose(motion.current)); if (items !== now.items) { project.current = { ...now, items }; dirty.current = true; } } s.canvas.style.cursor = 'grabbing';
    };
    const up = () => { if (!held.current) { s.controls.enabled = true; return; } held.current = undefined; dirty.current = true; s.controls.enabled = true; s.canvas.style.cursor = ''; };
    el.addEventListener('pointerdown', down, true); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    return () => { io.disconnect(); el.removeEventListener('pointerdown', down, true); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); s.dispose(); scene.current = undefined; };
  }, []);

  const again = () => { motion.current = still(); put(first(id, spec)); setView('angle'); requestAnimationFrame(() => requestAnimationFrame(() => scene.current?.view('angle'))); };
  const go = () => { try { sessionStorage.setItem(scrollKey(spec.article), String(scrollY)); } catch { /* დაბრუნებისას სტატია თავიდან გაიხსნება */ } lab.open(open(exp), spec.article); location.hash = 'lab'; };
  const control = (c: LabControl) => {
    const q = p.items[c.i]; if (!q) return null; const m = motion.current;
    if (c.k === 'param') { const x = labItems[q.def].params!.find((o) => o.key === c.key)!; return <Param x={x} value={param(q, c.key)} set={(v) => { if (q.def === 'pipe') delete m.falls[q.uuid]; edit(q, { p: { ...q.p, [c.key]: v } }); }} />; }
    if (c.k === 'rig') return <>{labItems[q.def].params!.filter((x) => !c.hide?.includes(x.key) && (!x.when || x.when((k) => param(q, k)))).map((x) => <Param key={x.key} x={x} value={param(q, x.key)} set={(v) => edit(q, { p: { ...q.p, [x.key]: v } })} />)}<RigPanel q={q} motion={motion} patch={(n) => edit(q, { p: { ...q.p, ...n } })} wake={() => { dirty.current = true; tick((k) => k + 1); }} /></>;
    if (c.k === 'charge') return <Slide name={c.name} unit=" nC" min={-c.max} max={c.max} step={1} value={q.q} sign set={(v) => edit(q, { q: v })} />;
    if (c.k === 'pair' || c.k === 'gap') {
      const b = p.items[c.j]; if (c.k === 'pair') return <Slide name="ფირფიტების მუხტი, ±Q" unit=" nC" min={0} max={c.max} step={1} value={Math.abs(q.q)} set={(v) => change(p.items.map((o) => (o === q ? { ...q, q: v } : o === b ? { ...b, q: -v } : o)))} />;
      const d = Math.abs(b.z - q.z), u = Math.abs((solved.current!.volts.get(q.uuid) ?? 0) - (solved.current!.volts.get(b.uuid) ?? 0)) / 1000; return <><Slide name="მანძილი ფირფიტებს შორის" unit=" cm" min={c.min} max={c.max} step={0.5} digits={1} value={d} set={(v) => change(p.items.map((o) => (o === q ? { ...q, z: -v / 2 } : o === b ? { ...b, z: v / 2 } : o)))} /><dl className="labreads"><div><dt>ძაბვა U</dt><dd>{u.toFixed(2)} kV</dd></div><div><dt>ენერგია QU/2</dt><dd>{((u * Math.abs(q.q)) / 2).toFixed(1)} µJ</dd></div></dl></>;
    }
    if (c.k === 'charge0') return <button className="wide" onClick={() => { delete m.swings[q.uuid]; edit(q, { q: c.to }); }}>{c.name}</button>;
    if (c.k === 'clear') return <button className="wide" onClick={() => edit(q, { q: Math.abs(q.q) < 1 ? -45 : 0 })}>{Math.abs(q.q) < 1 ? 'ჯოხის ისევ დამუხტვა' : 'ჯოხის განმუხტვა'}</button>;
    if (c.k === 'gun') { const e = isElectron(q); return <><div className="chips">{([[-1, 'ელექტრონი', 20], [1, 'პროტონი', 0.4]] as const).map(([v, t, speed]) => <button key={v} aria-pressed={e === v < 0} onClick={() => { delete m.flights[q.uuid]; edit(q, { q: v, speed }); }}>{t}</button>)}</div><Slide name="საწყისი სიჩქარე" unit="·10⁶ m/s" digits={e ? 0 : 2} min={0} max={topSpeed(q)} step={e ? 1 : 0.02} value={q.speed ?? 0} set={(speed) => edit(q, { speed })} /><button className="wide" onClick={() => { m.flights[q.uuid] = launch(q); dirty.current = true; }}>ნაწილაკის გაშვება</button></>; }
    if (c.k === 'head') return <Slide name="თავის შემობრუნება" unit="°" min={0} max={540} step={5} value={q.head ?? 0} set={(head) => edit(q, { head })} />;
    if (c.k === 'ground') return <button className="wide" aria-pressed={!!q.ground} onClick={() => edit(q, { ground: q.ground ? undefined : true })}>{q.ground ? 'თითის მოცილება' : q.def === 'electroscope' ? 'ელექტროსკოპზე თითის შეხება' : 'ლითონის ფირფიტაზე თითის შეხება'}</button>;
    if (c.k === 'lift') return <button className="wide" onClick={() => { const others = p.items.filter((o) => o !== q); change(p.items.map((o) => (o === q ? (q.lift ? place({ ...q, lift: undefined }, others) : { ...q, lift: true }) : o))); }}>{q.lift ? 'გალიის დაშვება' : 'გალიის აწევა'}</button>;
    if (c.k === 'flip') return <button className="wide" onClick={() => { const others = p.items.filter((o) => o !== q); change(p.items.map((o) => (o === q ? place({ ...q, rot: (q.rot + 180) % 360 }, others) : o))); }}>მეორე მაგნიტის პოლუსების გაცვლა</button>;
    if (c.k === 'drop') { const f = m.falls[q.uuid], busy = !!f && !f.done; return <button className="wide" disabled={busy} onClick={() => { m.falls[q.uuid] = { t: 0, done: false }; dirty.current = true; }}>{busy ? `ვარდება: ${f.t.toFixed(1)} s` : 'მაგნიტის ჩაგდება'}</button>; }
    if (c.k === 'beam') { const b = beam(q), closed = beamPath(q).closed; return <dl className="labreads"><div><dt>ინდუქცია B</dt><dd>{tesla(b.b)}</dd></div><div><dt>წრის რადიუსი</dt><dd>{closed ? `${b.r.toFixed(1)} cm` : 'კონა მინას ეჯახება'}</dd></div></dl>; }
    if (c.k === 'pass') { const o = m.coils[q.uuid], magnet = p.items.find((k) => k.def === 'magnet')!; return <><div className="field"><span>მაგნიტის სიჩქარე, cm/s</span><div className="chips">{speeds.map((v) => <button key={v} aria-pressed={v === speed} onClick={() => setSpeed(v)}>{v}</button>)}</div></div><button className="wide" disabled={!!o?.run} onClick={() => change(passMagnet(p.items, q, magnet, speed, m))}>მაგნიტის გატარება</button><dl className="labreads"><div><dt>უდიდესი ძაბვა</dt><dd>{(Math.abs(o?.peak ?? 0) * 1000).toFixed(0)} mV</dd></div></dl></>; }
    const o = m.oil[q.uuid], d = o?.drops.find((k) => k.id === o.chosen), u = param(q, 'volt'), v0 = d ? -dropSpeed(d, 0) : 0, v = d ? dropSpeed(d, u) : 0, calm = !!d && u > 0 && Math.abs(v) < 0.025 * v0, volt = (n: number) => edit(q, { p: { ...q.p, volt: Math.max(0, Math.min(600, n)) } }), e19 = calm ? dropCharge(v0, u).q * 1e19 : 0;
    return <div className="labdrop"><Microscope motion={motion} id={q.uuid} volt={u} pick={(n) => { o.chosen = n; tick((k) => k + 1); }} /><div><Slide name="ფირფიტების ძაბვა" unit=" V" min={0} max={600} step={1} value={u} set={volt} /><div className="chips">{[-5, -1, 1, 5].map((k) => <button key={k} onClick={() => volt(u + k)}>{k > 0 ? '+' : '−'}{Math.abs(k)} V</button>)}</div><p className="fine" role="status">{!d ? 'წვეთი აირჩიე: მას დააჭირე.' : calm ? `წვეთი გაჩერდა. მისი მუხტია ${e19.toFixed(1)}·10⁻¹⁹ C, ანუ დაახლოებით ${Math.round(e19 / 1.602)} e.` : v > 0 ? 'წვეთი ადის, ძაბვა ზედმეტია.' : 'წვეთი ეშვება, ძაბვა არ ჰყოფნის.'}</p></div></div>;
  };
  return (
    <section className="livelab">
      <h3>{exp.title}</h3><p>{arrows(spec.text)}</p>
      <div className="liveboard">
        <div className="stage" ref={host}>
          <div className="labtags" ref={tags}>{p.items.map((q) => { const t = captionOf(q, p, solved.current!, motion.current, forces.current); return t && <span key={q.uuid} data-id={q.uuid} className={FORCED.has(q.def) && q.def !== 'electroscope' && Math.abs(q.q) >= 0.05 ? (q.q > 0 ? 'pos' : 'neg') : ''}>{arrows(t)}</span>; })}</div>
          {failed && <p className="notice bad">ამ ბრაუზერში 3D გრაფიკის ჩართვა ვერ მოხერხდა.</p>}
          <div className="views"><button onClick={() => { const v = view === 'top' ? 'angle' : 'top'; setView(v); scene.current?.view(v); }}>{view === 'top' ? '3D' : 'ზემოდან'}</button><button onClick={again}>თავიდან</button></div>
        </div>
        <div className="under">
          <div className="knobs">{spec.controls.map((c, i) => <div key={i}>{control(c)}</div>)}
            {spec.flags && <div className="labflags">{spec.flags.map((k) => <label key={k}><input type="checkbox" checked={p.layers[k]} onChange={(e) => put({ ...project.current!, layers: { ...project.current!.layers, [k]: e.target.checked } })} />{layerNames.find(([n]) => n === k)![1]}</label>)}</div>}</div>
          {phone ? <p className="fine onlybig">სრული ცდა ლეპტოპზე ან ტაბლეტზე იხსნება.</p> : <button className="primary" onClick={go}>ლაბორატორიაში გახსნა</button>}
        </div>
      </div>
    </section>
  );
}
