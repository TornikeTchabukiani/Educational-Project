import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { experiments, open, type View } from '../lab/experiments';
import { labGroups, labItems, labName } from '../lab/items';
import { armReading, freePlace, isCloth, isRod, leafAngle, place, restAngle, sense, settle, solve, stepArm, type Arm, type Solved } from '../lab/physics';
import { emptyLab, lab, parseLab, useLab } from '../lab/store';
import { TABLE, type LabDef, type LabItem, type LabProject, type Layers, type Row, type RowKind } from '../lab/types';
import { newId } from '../model/uuid';
import { labelHeight, LabScene, labThumbnails } from '../three/lab';
import { fit, LabChart } from './LabChart';
import { Learn } from './Learn';

const signed = (v: number, d = 1) => { const s = Math.abs(v) < 0.5 * 10 ** -d ? '0' : Math.abs(v).toFixed(d).replace(/\.0+$/, ''); return s === '0' ? s : `${v > 0 ? '+' : '−'}${s}`; };
const plain = (v: number, d: number) => { const s = v.toFixed(d); return s.replace('-', '−'); };
const layerNames: [keyof Layers, string][] = [['signs', 'მუხტები'], ['lines', 'ველის წირები'], ['levels', 'ეკვიპოტენციალები'], ['map', 'პოტენციალის ფერი']];
const columns: Record<RowKind, [string, string, string]> = { balance: ['r, cm', 'F, mN', 'q₁·q₂, nC²'], sensor: ['r, cm', 'E, kV/m', 'V, kV'] };
const axes = ['r', '1/r', '1/r²'] as const, power = { r: 1, '1/r': -1, '1/r²': -2 } as const;
/** შესრულებული ნაბიჯები; სხვა გვერდიდან დაბრუნებისას არ იკარგება. */
const progress = new Map<string, number>();
type Drag = { k: 'item'; id: string; height: number; dx: number; dz: number; from: LabProject; moved: boolean; x: number; y: number } | { k: 'new'; def: LabDef; x: number; y: number; moved: boolean };

export function Lab() {
  const { project, past, future } = useLab(), host = useRef<HTMLDivElement>(null), scene = useRef<LabScene>(undefined), file = useRef<HTMLInputElement>(null), tags = useRef<HTMLDivElement>(null);
  const [selected, select] = useState<string>(), [view, setView] = useState<'top' | 'angle'>('angle'), [message, setMessage] = useState(''), [broken, setBroken] = useState(false), [pics, setPics] = useState<Record<string, string>>({}), [axis, setAxis] = useState<string>('r'), [kind, setKind] = useState<RowKind>('balance'), [quantity, setQuantity] = useState(1), [passed, setPassed] = useState(() => progress.get(lab.get().project.uuid) ?? 0), [, tick] = useState(0);
  const arms = useRef<Record<string, Arm>>({}), solved = useRef<Solved>(undefined), drag = useRef<Drag>(undefined), dirty = useRef(true), chosen = useRef(selected); chosen.current = selected;
  const angles = () => Object.fromEntries(Object.entries(arms.current).map(([k, a]) => [k, a.angle]));
  if (!solved.current) solved.current = solve(project.items);
  const experiment = experiments.find((e) => e.id === project.experiment), item = project.items.find((q) => q.uuid === selected);

  /** ყველა ცვლილება აქ გადის: ხახუნი, შეხება და გამტარების წონასწორობა ერთდროულად ითვლება. from: „უკან“ ღილაკის მდგომარეობა. */
  const change = useCallback((items: LabItem[], from?: LabProject, more: Partial<LabProject> = {}) => { const p = lab.get().project; lab.edit({ ...p, ...more, items: settle(p.items, items, angles()) }, from); }, []);
  const edit = useCallback((id: string, c: Partial<LabItem>, track = true) => { const p = lab.get().project; change(p.items.map((q) => (q.uuid === id ? { ...q, ...c } : q)), track ? p : undefined); }, [change]);
  const patch = (c: Partial<LabProject>, track = true) => { const p = lab.get().project; lab.edit({ ...p, ...c }, track ? p : undefined); };

  useEffect(() => {
    setPics(labThumbnails()); let s: LabScene; try { s = scene.current = new LabScene(host.current!); } catch { setBroken(true); return; }
    let shown = 0;
    s.onFrame = (dt) => {
      const { project: p } = lab.get(); let moving = false;
      for (const q of p.items) if (q.def === 'balance') {
        const a = arms.current[q.uuid] ??= { angle: restAngle, speed: 0 }, n = stepArm(q, p.items, a, dt); if (Math.abs(n.angle - a.angle) > 1e-3 || Math.abs(n.speed) > 1e-3) moving = true; arms.current[q.uuid] = { angle: n.angle, speed: n.speed };
        // შეხებისას ტოლი ბურთულები მუხტს შუაზე იყოფს
        if (n.contact && Math.abs(q.q - (q.q2 ?? 0)) > 0.01) { const m = (q.q + (q.q2 ?? 0)) / 2; change(p.items.map((o) => (o === q ? { ...o, q: m, q2: m } : o))); setMessage('ბურთულები ერთმანეთს შეეხო და მათი მუხტი გათანაბრდა.'); }
      }
      if (moving || dirty.current) { const now = lab.get().project; dirty.current = false; solved.current = solve(now.items, angles()); s.set(now, solved.current, angles()); if (performance.now() - shown > 90 || !moving) { shown = performance.now(); tick((k) => k + 1); } }
      for (const el of tags.current?.children ?? []) { const q = lab.get().project.items.find((o) => o.uuid === (el as HTMLElement).dataset.id); if (!q) continue; const [x, y] = s.screen(q.x, labelHeight[q.def], q.z); (el as HTMLElement).style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,${s.top && q.def !== 'balance' ? '-24px' : '0px'}) translateY(-100%)`; }
    };
    return () => { s.dispose(); scene.current = undefined; };
  }, [change]);
  useEffect(() => { dirty.current = true; }, [project]);
  useEffect(() => { scene.current?.select(selected); }, [selected, project]);
  useEffect(() => { if (!message) return; const t = setTimeout(() => setMessage(''), 5200); return () => clearTimeout(t); }, [message]);

  const now: View = { project, solved: solved.current, arms: arms.current, axis };
  useEffect(() => { if (experiment && passed < experiment.steps.length && !dirty.current && experiment.steps[passed].done(now)) { progress.set(project.uuid, passed + 1); setPassed(passed + 1); } });
  const start = (p: LabProject) => { const old = lab.get().project; arms.current = {}; select(p.experiment === 'coulomb' ? p.items[0].uuid : undefined); setAxis('r'); setKind(p.experiment === 'coulomb' || p.rows[0]?.kind === 'balance' ? 'balance' : 'sensor'); setPassed(0); lab.edit({ ...p, uuid: newId() }, old); setView('angle'); requestAnimationFrame(() => requestAnimationFrame(() => scene.current?.view('angle'))); };

  const add = (def: LabDef, at?: [number, number]) => {
    const p = lab.get().project; if (p.items.length >= 40) return setMessage('მაგიდაზე მეტი საგანი აღარ ეტევა.');
    const base: LabItem = { uuid: newId(), def, x: at?.[0] ?? 0, z: at?.[1] ?? 0, rot: 0, q: def === 'ball' ? 20 : def === 'plate' ? 40 : def === 'balance' ? 20 : 0, ...(def === 'balance' ? { q2: 20, head: 0 } : {}) }, q = freePlace(base, p.items);
    if (!q) return setMessage('ამ საგნისთვის თავისუფალი ადგილი ვერ მოიძებნა. მაგიდიდან რამე აიღეთ.'); change([...p.items, q], p); select(q.uuid);
  };
  const remove = useCallback((id: string) => { const p = lab.get().project; change(p.items.filter((q) => q.uuid !== id), p); select(undefined); }, [change]);
  const turn = useCallback((id: string, by: number) => { const p = lab.get().project, q = p.items.find((o) => o.uuid === id); if (!q) return; const others = p.items.filter((o) => o !== q), next = place({ ...q, rot: (((q.rot + by) % 360) + 360) % 360 }, others); change(p.items.map((o) => (o === q ? next : o)), p); }, [change]);
  /** საგანი მიზნამდე მცირე ნაბიჯებით მიდის, რომ სხვა საგანს არ გადაახტეს და ხახუნის გზაც სწორად დაითვალოს. */
  const moveTo = useCallback((id: string, x: number, z: number) => {
    const p = lab.get().project; let items = p.items; const q0 = items.find((o) => o.uuid === id); if (!q0) return; const n = Math.max(1, Math.min(30, Math.ceil(Math.hypot(x - q0.x, z - q0.z) / 1.2)));
    for (let i = 0; i < n; i++) { const q = items.find((o) => o.uuid === id)!, k = 1 / (n - i), next = place({ ...q, x: q.x + (x - q.x) * k, z: q.z + (z - q.z) * k }, items.filter((o) => o !== q)); if (Math.hypot(next.x - q.x, next.z - q.z) < 1e-4) break; items = settle(items, items.map((o) => (o === q ? next : o)), angles()); }
    if (items !== p.items) lab.edit({ ...p, items });
  }, []);

  useEffect(() => {
    const el = host.current!, down = (e: PointerEvent) => {
      const s = scene.current; if (!s || e.target !== s.canvas || e.button !== 0) return; const h = s.hit(e.clientX, e.clientY); s.controls.enabled = !h; if (!h) { drag.current = undefined; select(undefined); return; }
      const p = lab.get().project, q = p.items.find((o) => o.uuid === h.id)!, at = s.pointAt(e.clientX, e.clientY, h.height); select(h.id); if (at) drag.current = { k: 'item', id: h.id, height: h.height, dx: q.x - at[0], dz: q.z - at[1], from: p, moved: false, x: e.clientX, y: e.clientY };
    };
    const move = (e: PointerEvent) => {
      const s = scene.current, d = drag.current; if (!s) return; if (!d) { if (e.target === s.canvas && e.pointerType === 'mouse' && !e.buttons) s.canvas.style.cursor = s.hit(e.clientX, e.clientY) ? 'grab' : ''; return; }
      if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4) return; d.moved = true;
      if (d.k === 'item') { const at = s.pointAt(e.clientX, e.clientY, d.height); if (at) moveTo(d.id, at[0] + d.dx, at[1] + d.dz); s.canvas.style.cursor = 'grabbing'; }
      else { const at = s.inside(e.clientX, e.clientY) ? s.pointAt(e.clientX, e.clientY, 0) : undefined, on = at && Math.abs(at[0]) < TABLE.w && Math.abs(at[1]) < TABLE.d; s.ghost(at && { uuid: 'ghost', def: d.def, x: at[0], z: at[1], rot: 0, q: 0 }, !!on); }
    };
    const up = (e: PointerEvent) => {
      const s = scene.current, d = drag.current; drag.current = undefined; if (s) { s.controls.enabled = true; s.ghost(); s.canvas.style.cursor = ''; } if (!d) return;
      if (d.k === 'item') { if (d.moved && lab.get().project !== d.from) lab.edit(lab.get().project, d.from); }
      else if (e.type === 'pointerup') { if (!d.moved) return; const at = s?.inside(e.clientX, e.clientY) ? s.pointAt(e.clientX, e.clientY, 0) : undefined; if (at && Math.abs(at[0]) < TABLE.w && Math.abs(at[1]) < TABLE.d) add(d.def, at); }
    };
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('input:not([type=range]),select,textarea')) return; const id = chosen.current;
      if ((e.ctrlKey || e.metaKey) && ['KeyZ', 'KeyY'].includes(e.code)) { e.preventDefault(); if (e.code === 'KeyY' || e.shiftKey) lab.redo(); else lab.undo(); return; } if (!id || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'Delete' || e.code === 'Backspace') { e.preventDefault(); remove(id); } else if (e.code === 'KeyR') turn(id, e.shiftKey ? -15 : 15); else if (e.code === 'Escape') select(undefined);
      else if (e.code.startsWith('Arrow') && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); const q = lab.get().project.items.find((o) => o.uuid === id), from = lab.get().project; if (q) { moveTo(id, q.x + (e.code === 'ArrowRight' ? 1 : e.code === 'ArrowLeft' ? -1 : 0), q.z + (e.code === 'ArrowDown' ? 1 : e.code === 'ArrowUp' ? -1 : 0)); if (lab.get().project !== from) lab.edit(lab.get().project, from); } }
    };
    el.addEventListener('pointerdown', down, true); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('keydown', key);
    return () => { el.removeEventListener('pointerdown', down, true); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('keydown', key); };
  }, [moveTo, remove, turn]);

  const record = (r: Row) => { setKind(r.kind); patch({ rows: [...lab.get().project.rows, r].slice(-200) }); };
  const save = () => { const url = URL.createObjectURL(new Blob([JSON.stringify(project, null, 1)], { type: 'application/json' })); Object.assign(document.createElement('a'), { href: url, download: `${project.title.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'ცდა'}.lab.json` }).click(); setTimeout(() => URL.revokeObjectURL(url), 10000); };
  const load = async (f?: File) => { if (!f) return; try { start(parseLab(await f.text())); } catch (e) { setMessage((e as Error).message); } };
  const read = (q: LabItem) => armReading(q, arms.current[q.uuid]?.angle ?? restAngle), step = useMemo(() => scene.current?.step(), [project, passed, solved.current]);
  const caption = (q: LabItem): string | undefined => {
    if (q.def === 'sensor') { const m = sense(project, solved.current!.sources, q); return `E = ${plain(m.e, 1)} kV/m, V = ${plain(m.v, 2)} kV`; }
    if (q.def === 'electroscope') return `${leafAngle(solved.current!.leaves.get(q.uuid) ?? 0).toFixed(0)}°`; if (q.def === 'balance') { const m = read(q); return m.contact ? undefined : `r = ${m.r.toFixed(2)} cm, F = ${m.force.toFixed(2)} mN`; }
    return project.layers.signs && Math.abs(q.q) >= 0.05 ? `${signed(q.q)} nC` : undefined;
  };

  return (
    <div className="workshop lab">
      <div className="toolbar" role="toolbar" aria-label="ლაბორატორია">
        <span><button onClick={lab.undo} disabled={!past.length}>უკან</button><button onClick={lab.redo} disabled={!future.length}>წინ</button></span>
        <span className="segmented" role="group" aria-label="ხედი">{([['angle', '3D'], ['top', 'ზემოდან']] as const).map(([k, t]) => <button key={k} aria-pressed={view === k} onClick={() => { setView(k); scene.current?.view(k); }}>{t}</button>)}</span>
        <span role="group" aria-label="რა ჩანდეს">{layerNames.map(([k, t]) => <button key={k} aria-pressed={project.layers[k]} onClick={() => patch({ layers: { ...project.layers, [k]: !project.layers[k] } }, false)}>{t}</button>)}</span>
        <span className="files edit"><input className="title" aria-label="ცდის სახელი" value={project.title} maxLength={80} onChange={(e) => patch({ title: e.target.value }, false)} /><button onClick={() => start(emptyLab())}>ახალი</button><button onClick={() => file.current!.click()}>გახსნა</button><button onClick={save} disabled={!project.items.length}>შენახვა</button><input ref={file} type="file" accept=".json" hidden onChange={(e) => { void load(e.target.files?.[0]); e.target.value = ''; }} /></span>
      </div>
      <div className="palette">
        {labGroups.map((g) => <section key={g}><h2>{g}</h2><div>{Object.values(labItems).filter((d) => d.group === g).map((d) => <button key={d.id} title={d.about} onPointerDown={(e) => { if (e.button === 0) { drag.current = { k: 'new', def: d.id, x: e.clientX, y: e.clientY, moved: false }; (e.target as HTMLElement).releasePointerCapture?.(e.pointerId); } }} onClick={() => { add(d.id); }}>{pics[d.id] && <img src={pics[d.id]} alt="" draggable={false} />}{d.name}</button>)}</div></section>)}
      </div>
      <div className="center">
        <div className="stage" ref={host}>
          <div className="labtags" ref={tags}>{project.items.map((q) => { const t = caption(q); return t && <span key={q.uuid} data-id={q.uuid} className={isRod(q) || isCloth(q) || q.def === 'ball' || q.def === 'plate' ? (q.q > 0 ? 'pos' : 'neg') : ''}>{t}</span>; })}</div>
          {project.layers.levels && step !== undefined && <p className="labscale">მეზობელ ეკვიპოტენციალებს შორის {step >= 1000 ? `${step / 1000} kV` : `${step} V`}</p>}
          {broken && <p className="notice empty">ბრაუზერი 3D გრაფიკას ვერ ხსნის. სცადეთ სხვა ბრაუზერი ან ჩართეთ აპარატული აჩქარება.</p>}
          {!broken && !project.items.length && <p className="notice empty">მაგიდა ცარიელია. მარჯვნივ მზა ცდა აირჩიეთ ან საგნები მარცხენა პანელიდან გადმოიტანეთ.</p>}
          {message && <p className="notice" role="status">{message}</p>}
        </div>
      </div>
      <div className="side">
        {experiment ? <Steps key={project.uuid} e={experiment} passed={passed} skip={() => { progress.set(project.uuid, passed + 1); setPassed(passed + 1); }} leave={() => patch({ experiment: undefined }, false)} restart={() => start(open(experiment))} />
          : <section className="panel instrument"><h2>ექსპერიმენტები</h2><p>მზა ცდა ნაბიჯებად არის დალაგებული. შეგიძლიათ მაგიდაზე საკუთარი ცდაც ააწყოთ.</p>{experiments.map((e) => <button key={e.id} className="labcard" onClick={() => start(open(e))}><b>{e.title}</b><span>{e.summary}</span></button>)}</section>}
        {item && <ItemPanel key={item.uuid} q={item} edit={edit} turn={turn} remove={remove}>
          {item.def === 'balance' && (() => { const m = read(item), calm = Math.abs(arms.current[item.uuid]?.speed ?? 0) < 0.004; return <>
            <dl><div><dt>კუთხე ბურთულებს შორის</dt><dd>{m.angle.toFixed(1)}°</dd></div><div><dt>მანძილი r</dt><dd>{m.r.toFixed(2)} cm</dd></div><div><dt>ძაფის გრეხა</dt><dd>{m.contact ? '–' : `${m.twist.toFixed(1)}°`}</dd></div><div><dt>ძალა F</dt><dd>{m.contact ? '–' : `${m.force.toFixed(2)} mN`}</dd></div></dl>
            <button className="primary wide" disabled={!calm || m.contact} onClick={() => record({ kind: 'balance', values: [Number(m.r.toFixed(2)), Number(m.force.toFixed(3)), Math.round(Math.abs(item.q * (item.q2 ?? 0)))] })}>{m.contact ? 'ბურთულები ერთმანეთს ეხება' : calm ? 'გაზომვის ჩაწერა' : 'ღერო ჯერ მოძრაობს'}</button>
            <Slide name="თავის შემობრუნება" unit="°" min={0} max={540} step={5} value={item.head ?? 0} set={(head, track) => edit(item.uuid, { head }, track)} />
            <Slide name="უძრავი ბურთულის მუხტი" unit=" nC" min={-20} max={20} step={1} value={item.q} sign set={(q, track) => edit(item.uuid, { q }, track)} />
            <Slide name="მოძრავი ბურთულის მუხტი" unit=" nC" min={-20} max={20} step={1} value={item.q2 ?? 0} sign set={(q2, track) => edit(item.uuid, { q2 }, track)} />
            <button className="wide" disabled={Math.abs(item.q) < 0.1} onClick={() => edit(item.uuid, { q: item.q / 2 })}>უძრავი ბურთულის მუხტის განახევრება ნეიტრალური ბურთულის შეხებით</button></>; })()}
          {item.def === 'sensor' && (() => { const m = sense(project, solved.current!.sources, item); return <>
            <dl><div><dt>დაძაბულობა E</dt><dd>{plain(m.e, 1)} kV/m</dd></div><div><dt>პოტენციალი V</dt><dd>{plain(m.v, 2)} kV</dd></div><div><dt>უახლოეს დამუხტულ ბურთულამდე</dt><dd>{m.r === undefined ? '–' : `${m.r.toFixed(1)} cm`}</dd></div></dl>
            <button className="primary wide" disabled={m.r === undefined} onClick={() => record({ kind: 'sensor', values: [Number(m.r!.toFixed(1)), Number(m.e.toFixed(1)), Number(Math.abs(m.v).toFixed(2))] })}>გაზომვის ჩაწერა</button>
            <button className="wide" onClick={() => patch({ marks: [...project.marks, { x: item.x, z: item.z, v: Math.round(m.v * 100) / 100 }].slice(-60) })}>წერტილის მონიშვნა</button></>; })()}
          {item.def === 'electroscope' && <dl><div><dt>ფურცლების კუთხე</dt><dd>{leafAngle(solved.current.leaves.get(item.uuid) ?? 0).toFixed(0)}°</dd></div>{project.layers.signs && <><div><dt>საერთო მუხტი</dt><dd>{signed(item.q)} nC</dd></div><div><dt>აქედან ფურცლებზე</dt><dd>{signed(solved.current.leaves.get(item.uuid) ?? 0)} nC</dd></div></>}</dl>}
        </ItemPanel>}
        {!!project.marks.length && <section className="panel instrument"><h2>მონიშნული წერტილები</h2><p className="labmarks">{project.marks.map((m, i) => <span key={i}>{i + 1}. {plain(m.v, 2)} kV</span>)}</p><button onClick={() => patch({ marks: [] })}>წერტილების წაშლა</button></section>}
        <Rows rows={project.rows} kind={kind} setKind={setKind} axis={axis} setAxis={setAxis} quantity={quantity} setQuantity={setQuantity} clear={() => patch({ rows: project.rows.filter((r) => r.kind !== kind) })} drop={(r) => patch({ rows: project.rows.filter((q) => q !== r) })} />
      </div>
    </div>
  );
}

function Steps({ e, passed, skip, leave, restart }: { e: (typeof experiments)[number]; passed: number; skip: () => void; leave: () => void; restart: () => void }) {
  const left = e.steps.length - passed - 1, row = (i: number) => <li key={i} className={i < passed ? 'done' : 'now'} data-n={i + 1} aria-current={i === passed ? 'step' : undefined}><p>{e.steps[i].text}</p>{i < passed ? <p className="why">{e.steps[i].why}</p> : <button className="skip" onClick={skip}>ნაბიჯის გამოტოვება</button>}</li>;
  return (
    <section className="panel instrument labsteps">
      <div className="labhead"><h2>{e.title}</h2><button onClick={leave}>სხვა ცდა</button></div>
      <p className="ask"><b>დაფიქრდით.</b> {e.question}</p>
      {passed > 1 && <details><summary>წინა ნაბიჯები ({passed - 1})</summary><ol>{e.steps.slice(0, passed - 1).map((_, i) => row(i))}</ol></details>}
      <ol>{e.steps.map((_, i) => i).filter((i) => i >= passed - 1 && i <= passed).map(row)}</ol>
      {left > 0 && <p className="fine">{left === 1 ? 'ამის შემდეგ კიდევ ერთი ნაბიჯი დარჩება.' : `ამის შემდეგ კიდევ ${left} ნაბიჯი დარჩება.`}</p>}
      {passed >= e.steps.length && <p className="remember" role="status"><b>დასკვნა.</b> {e.result}</p>}
      <div className="labrow"><button onClick={restart}>თავიდან</button><Learn id={e.article} text="სტატია ამ თემაზე" /></div>
    </section>
  );
}
/** მცოცი: გადაადგილების დასაწყისი „უკან“ ღილაკში ერთ ნაბიჯად ხვდება. */
function Slide({ name, unit, min, max, step, value, set, sign }: { name: string; unit: string; min: number; max: number; step: number; value: number; set: (v: number, track: boolean) => void; sign?: boolean }) {
  const fresh = useRef(true);
  return <label className="field range"><span>{name} <b>{sign ? signed(value) : value.toFixed(0)}{unit}</b></span><input type="range" min={min} max={max} step={step} value={value} onPointerDown={() => { fresh.current = true; }} onKeyDown={() => { fresh.current = true; }} onChange={(e) => { set(+e.target.value, fresh.current); fresh.current = false; }} /></label>;
}
function ItemPanel({ q, edit, turn, remove, children }: { q: LabItem; edit: (id: string, c: Partial<LabItem>, track?: boolean) => void; turn: (id: string, by: number) => void; remove: (id: string) => void; children?: React.ReactNode }) {
  const d = labItems[q.def], metal = q.def === 'ball' || q.def === 'electroscope';
  return (
    <section className="panel instrument">
      <h2>{labName(q)}</h2><p>{d.about}</p>{children}
      {d.charge && !q.ground && <><Slide name="მუხტი" unit=" nC" min={-d.charge} max={d.charge} step={1} value={q.q} sign set={(v, track) => edit(q.uuid, { q: v }, track)} /><div className="chips">{[-40, -20, 0, 20, 40].map((v) => <button key={v} aria-pressed={Math.abs(q.q - v) < 0.01} onClick={() => edit(q.uuid, { q: v })}>{signed(v)}</button>)}</div></>}
      {(isRod(q) || isCloth(q)) && <dl><div><dt>მუხტი</dt><dd>{signed(q.q)} nC</dd></div></dl>}
      <div className="labrow">
        {metal && <button aria-pressed={!!q.ground} onClick={() => edit(q.uuid, { ground: q.ground ? undefined : true })}>{q.ground ? 'თითის მოცილება' : 'თითის შეხება'}</button>}
        {(isRod(q) || isCloth(q)) && <button disabled={Math.abs(q.q) < 0.01} onClick={() => edit(q.uuid, { q: 0 })}>განმუხტვა</button>}
        {q.def !== 'ball' && q.def !== 'sensor' && <><button aria-label="შემობრუნება საათის ისრის საპირისპიროდ" onClick={() => turn(q.uuid, -15)}>↺ 15°</button><button aria-label="შემობრუნება საათის ისრის მიმართულებით" onClick={() => turn(q.uuid, 15)}>↻ 15°</button></>}
        <button onClick={() => remove(q.uuid)}>წაშლა</button>
      </div>
      {q.ground && <p className="fine">გამტარი თქვენი სხეულით მიწასთან არის შეერთებული, ამიტომ მისი პოტენციალი ნულის ტოლია.</p>}
      <details><summary>მუშაობის პრინციპი</summary><p>{d.how}</p><Learn id={d.article} text="სტატია ამ თემაზე" /></details>
    </section>
  );
}
function Rows({ rows, kind, setKind, axis, setAxis, quantity, setQuantity, clear, drop }: { rows: Row[]; kind: RowKind; setKind: (k: RowKind) => void; axis: string; setAxis: (a: string) => void; quantity: number; setQuantity: (n: number) => void; clear: () => void; drop: (r: Row) => void }) {
  if (!rows.length) return null; const kinds = [...new Set(rows.map((r) => r.kind))], shown = kinds.includes(kind) ? kind : kinds[0], list = rows.filter((r) => r.kind === shown), y = shown === 'balance' ? 1 : quantity, p = power[axis as keyof typeof power];
  const dots = list.map((r) => ({ x: r.values[0] ** p, y: r.values[y], group: shown === 'balance' ? r.values[2] : 0 })), groups = [...new Set(dots.map((d) => d.group))], main = groups.reduce((a, g) => (dots.filter((d) => d.group === g).length > dots.filter((d) => d.group === a).length ? g : a), groups[0]), own = dots.filter((d) => d.group === main), line = p < 0 ? fit(own) : undefined, xName = p === 1 ? 'r, cm' : p === -1 ? '1/r, 1/cm' : '1/r², 1/cm²';
  return (
    <section className="panel instrument">
      <h2>გაზომვები</h2>
      {kinds.length > 1 && <div className="chips">{kinds.map((k) => <button key={k} aria-pressed={k === shown} onClick={() => setKind(k)}>{k === 'balance' ? 'სასწორი' : 'სენსორი'}</button>)}</div>}
      <div className="scroll labtable"><table><thead><tr>{columns[shown].map((c) => <th key={c}>{c}</th>)}<th /></tr></thead><tbody>{list.map((r, i) => <tr key={i}>{r.values.map((v, k) => <td key={k}>{v}</td>)}<td><button className="x" aria-label="სტრიქონის წაშლა" onClick={() => drop(r)}>×</button></td></tr>)}</tbody></table></div>
      <LabChart dots={dots} xName={xName} yName={columns[shown][y]} line={line?.slope} names={shown === 'balance' ? Object.fromEntries(groups.map((g) => [g, `q₁·q₂ = ${g} nC²`])) : undefined} />
      <div className="labrow"><span className="fine">ჰორიზონტალური ღერძი</span>{axes.map((a) => <button key={a} aria-pressed={axis === a} onClick={() => setAxis(a)}>{a}</button>)}</div>
      {shown === 'sensor' && <div className="labrow"><span className="fine">ვერტიკალური ღერძი</span>{['E', 'V'].map((a, i) => <button key={a} aria-pressed={quantity === i + 1} onClick={() => setQuantity(i + 1)}>{a}</button>)}</div>}
      {line && <p className="labfit">{line.off < 6 ? 'წერტილები ნულზე გამავალ წრფეს კარგად ემთხვევა.' : 'წერტილები ნულზე გამავალ წრფეს არ ემთხვევა.'} უდიდესი გადახრა {line.off.toFixed(0)}%-ია.{shown === 'balance' && p === -2 && line.off < 6 && main > 0 && <> წრფის დახრილობიდან k ≈ {((line.slope * 100) / main).toFixed(1)}·10⁹ N·m²/C².</>}</p>}
      <button onClick={clear}>ცხრილის გასუფთავება</button>
    </section>
  );
}
