import { useEffect, useRef, useState } from 'react';
import { defOf } from '../model/library';
import type { Analyzer, Lcr, LogicScan, Meter, Project } from '../model/types';
import { BoardScene } from '../three/scene';
import { drawings, withSheet } from '../content/schematics';
import { usePhone } from './device';
import { Control } from './Inspector';
import { Schematic } from './Schematic';
import { display } from './Instruments';
import { AnalyzerBody, LcrBody } from './Pro';
import { LogicBody } from './Logic';
import { ScopeScreen } from './Scope';
import { store, type Origin } from './store';
import { useSimulation } from './useSimulation';

const names = { V: 'ვოლტმეტრი', A: 'ამპერმეტრი', R: 'ომმეტრი', 'V~': 'ვოლტმეტრი, ცვლადი (RMS)', 'A~': 'ამპერმეტრი, ცვლადი (RMS)' };
export const scrollKey = (id: string) => `wredebi.scroll.${id}`;

/** სტატიის ცოცხალი წრედი. initial-ის შეცვლა (მაგ. სლაიდერით) გაშვებულ წრედზე აისახება. off: წრედი გამორთულია, ომმეტრისთვის. */
export function LiveBoard({ initial, origin, sheet = origin.id, children, off, flip }: { initial: Project; origin: Origin; /** ნახაზის სახელი, თუ ის სტატიისას არ ემთხვევა */ sheet?: string; children?: React.ReactNode; off?: boolean; /** ნახაზზე შემობრუნებული კომპონენტები; "M" ხელსაწყოს აბრუნებს. */ flip?: string[] }) {
  const host = useRef<HTMLDivElement>(null), scene = useRef<BoardScene>(undefined), held = useRef<string>(undefined);
  const [control, setControl] = useState<Record<string, number>>({}), [failed, setFailed] = useState(false), [visible, setVisible] = useState(true), [tuned, setTuned] = useState<Analyzer | Lcr | LogicScan>(), [view, setView] = useState<'angle' | 'top'>('angle');
  const project: Project = { ...initial, parts: initial.parts.map((p) => (p.uuid in control ? { ...p, control: control[p.uuid] } : p)) };
  const key = JSON.stringify(project), stable = useRef({ key, project });
  if (stable.current.key !== key) stable.current = { key, project };
  const current = stable.current.project, phone = usePhone();
  const { snap } = useSimulation(current, visible && !failed && !off, 1, scene);
  const set = (id: string, v: number) => setControl((c) => ({ ...c, [id]: v }));
  const latest = useRef(current); latest.current = current;

  useEffect(() => {
    const el = host.current!;
    try { scene.current = new BoardScene(el); scene.current.setProject(latest.current); scene.current.view('angle'); } catch { setFailed(true); return; }
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting)); io.observe(el);
    const down = (e: PointerEvent) => {
      const s = scene.current!; s.controls.enabled = true;
      const p = latest.current.parts.find((q) => q.uuid === s.itemAt(e.clientX, e.clientY)), c = p && defOf(p.def).control;
      if (!p || !c || c.kind === 'slider') return;
      s.controls.enabled = false;
      if (c.kind === 'toggle') set(p.uuid, (p.control ?? c.default) ? 0 : 1); else { held.current = p.uuid; set(p.uuid, 1); }
    };
    const up = () => { if (held.current) set(held.current, 0); held.current = undefined; if (scene.current) scene.current.controls.enabled = true; };
    el.addEventListener('pointerdown', down, true); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    return () => { io.disconnect(); el.removeEventListener('pointerdown', down, true); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); scene.current?.dispose(); scene.current = undefined; };
  }, []);
  useEffect(() => scene.current?.setProject(current), [current]);

  const controls = current.parts.filter((p) => defOf(p.def).control), meters = current.instruments.filter((q): q is Meter => q.kind === 'meter'), scope = current.instruments.find((q) => q.kind === 'scope'), analyzer = current.instruments.find((q) => q.kind === 'spectrum'), lcr = current.instruments.find((q) => q.kind === 'lcr'), logic = current.instruments.find((q) => q.kind === 'logic');
  const open = () => {
    try { sessionStorage.setItem(scrollKey(origin.id), String(scrollY)); } catch { /* დაბრუნებისას სტატია თავიდან გაიხსნება */ }
    store.open(drawings[sheet] ? withSheet(current, drawings[sheet], flip) : current, origin); location.hash = 'workshop';
  };
  return (
    <div className="liveboard">
      <div className="stage" ref={host}>{failed && <p className="notice bad">ამ ბრაუზერში 3D გრაფიკის ჩართვა ვერ მოხერხდა.</p>}<div className="views"><button onClick={() => { const v = view === 'top' ? 'angle' : 'top'; setView(v); scene.current?.view(v); }}>{view === 'top' ? '3D' : 'ზემოდან'}</button></div></div>
      {scope && <div className="livescope">{snap && snap.trace.t.length > 1 ? <ScopeScreen scope={scope} trace={snap.trace} hold={false} /> : <div className="screen off">სიგნალს ველოდებით</div>}</div>}
      {analyzer && <div className="livescope"><AnalyzerBody q={tuned && tuned.kind === 'spectrum' ? tuned : analyzer} snap={snap} change={setTuned} probes={null} /></div>}
      {lcr && <div className="livescope"><LcrBody q={tuned && tuned.kind === 'lcr' ? tuned : lcr} view={current} seen={tuned && tuned.kind === 'lcr' ? tuned : lcr} change={setTuned} probes={null} /></div>}
      {logic && <div className="livescope"><LogicBody q={tuned && tuned.kind === 'logic' ? tuned : logic} view={current} snap={snap} change={setTuned} /></div>}
      <div className="under">
        <div className="knobs">{children}{controls.map((p) => <Control key={p.uuid} part={p} set={(v) => set(p.uuid, v)} />)}</div>
        {meters.map((m, i) => <div className="reads" key={m.uuid}><span>{names[m.mode]}{meters.length > 1 ? ` ${i + 1}` : ''}</span><output className="lcd">{display(m, current, snap)}</output></div>)}
        {phone ? <p className="fine onlybig">წრედის შეცვლა ლეპტოპზე ან ტაბლეტზე შეგიძლია.</p> : <button className="primary" onClick={open}>სახელოსნოში გახსნა</button>}
      </div>
      {drawings[sheet] && <Schematic project={current} drawing={drawings[sheet]} flip={flip} />}
    </div>
  );
}
