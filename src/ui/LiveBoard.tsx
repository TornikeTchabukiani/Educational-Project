import { useEffect, useRef, useState } from 'react';
import { defOf } from '../model/library';
import type { Project } from '../model/types';
import { BoardScene } from '../three/scene';
import { Control } from './Inspector';
import { display } from './MeterPanel';
import { Scope } from './Scope';
import { store } from './store';
import { useSimulation } from './useSimulation';

/** სტატიის ცოცხალი წრედი. initial-ის შეცვლა (მაგ. სლაიდერით) გაშვებულ წრედზე აისახება. */
export function LiveBoard({ initial, children, scope }: { initial: Project; children?: React.ReactNode; scope?: boolean }) {
  const host = useRef<HTMLDivElement>(null), scene = useRef<BoardScene>(undefined), held = useRef<string>(undefined);
  const [control, setControl] = useState<Record<string, number>>({}), [failed, setFailed] = useState(false), [visible, setVisible] = useState(true), [view, setView] = useState<'angle' | 'top'>('angle');
  const project: Project = { ...initial, parts: initial.parts.map((p) => (p.uuid in control ? { ...p, control: control[p.uuid] } : p)) };
  const key = JSON.stringify(project), stable = useRef({ key, project });
  if (stable.current.key !== key) stable.current = { key, project };
  const current = stable.current.project;
  const { snap } = useSimulation(current, visible && !failed, 1, scene);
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

  const controls = current.parts.filter((p) => defOf(p.def).control), m = current.meter;
  return (
    <div className="liveboard">
      <div className="stage" ref={host}>{failed && <p className="notice bad">ამ ბრაუზერში 3D გრაფიკა ვერ ჩაირთო.</p>}<div className="views"><button onClick={() => { const v = view === 'top' ? 'angle' : 'top'; setView(v); scene.current?.view(v); }}>{view === 'top' ? '3D' : 'ზემოდან'}</button></div></div>
      <div className="under">
        <div className="knobs">{children}{controls.map((p) => <Control key={p.uuid} part={p} set={(v) => set(p.uuid, v)} />)}</div>
        {m && <div className="reads"><span>{m.mode === 'A' ? 'ამპერმეტრი' : 'ვოლტმეტრი'}</span><output className="lcd">{display(m, true, snap?.meter)}</output></div>}
        <button className="primary" onClick={() => { store.open(current); location.hash = 'workshop'; }}>გახსენი სახელოსნოში</button>
      </div>
      {scope && snap && snap.trace.t.length > 1 && <Scope trace={snap.trace} window={2} unit={m?.mode === 'A' ? 'A' : 'V'} />}
    </div>
  );
}
