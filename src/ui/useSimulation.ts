import { useCallback, useEffect, useRef, useState } from 'react';
import { SerialLog } from '../code/serial';
import type { Frame, Report } from '../engine/host';
import { Runner } from '../engine/runner';
import type { Trace } from '../engine/simulation';
import type { Project } from '../model/types';
import type { BoardScene } from '../three/scene';

export interface Snapshot extends Omit<Report, 'strip' | 'volts' | 'serial' | 'rom'> { trace: Trace }

/** წრედს რეალურ დროში უშვებს და შედეგს 3D სცენასა და ინტერფეისს აწვდის. */
export function useSimulation(project: Project, running: boolean, speed: number, scene: React.RefObject<BoardScene | undefined>, focus?: string) {
  const sim = useRef<Runner>(undefined), latest = useRef({ project, speed, focus });
  const [snap, setSnap] = useState<Snapshot>();
  latest.current = { project, speed, focus };
  /** სერიალური კავშირის ჩანაწერები დაფების მიხედვით; წრედის გაჩერების შემდეგაც რჩება. */
  const logs = useRef(new Map<string, SerialLog>()), logOf = useCallback((uuid: string) => { let l = logs.current.get(uuid); if (!l) logs.current.set(uuid, (l = new SerialLog())); return l; }, []);
  useEffect(() => { if (sim.current) sim.current.update(project); }, [project]);
  useEffect(() => {
    if (!running) return;
    let id = 0; for (const l of logs.current.values()) l.restart();
    const show = (f: Frame) => {
      const { report } = f, parts = latest.current.project.parts;
      // დაფის კომპონენტები მხოლოდ მაშინ ანათებს, როცა თავად დაფაა ჩართული
      const view = latest.current.project.source === 'board' ? scene.current : undefined;
      if (view) {
        for (const q of f.burnt) view.burn(q); for (const [q, x] of f.glow) view.glow(q, x); for (const [q, x] of f.faces) view.segments(q, x); for (const [q, x] of f.relays) view.control(q, x); for (const [q, x] of f.lamps) view.lamps(q, x);
        if (report) for (const p of parts) {
          const r = report.readings.get(p.uuid);
          if (p.def === 'generator') view.display(p.uuid, { v: 0, i: 0, on: true, limiting: false });
          else if (p.def === 'supply' && r) view.display(p.uuid, { v: r.v['+'] - r.v['-'], i: Math.max(0, -r.i['+']), on: true, limiting: report.limiting.has(p.uuid) });
        }
      }
      if (report) { const { strip: _, volts: __, rom: ___, serial: news, ...rest } = report;
        for (const l of logs.current.values()) l.tick(report.time);
        for (const [q, bytes, ends] of news) logOf(q).feed(bytes, ends);
        setSnap({ ...rest, trace: s.trace.now }); }
    };
    const s: Runner = new Runner(latest.current.project, show); sim.current = s;
    const loop = () => { s.tick(latest.current.speed, latest.current.focus); id = requestAnimationFrame(loop); };
    id = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(id); s.stop(); sim.current = undefined; setSnap(undefined);
      for (const p of latest.current.project.parts) { scene.current?.glow(p.uuid, 0); scene.current?.lamps(p.uuid, [0, 0, 0, 0]); if (p.def === 'relay') scene.current?.control(p.uuid, 0); if (p.def === 'supply' || p.def === 'generator') scene.current?.display(p.uuid, { v: p.params.voltage, i: 0, on: false, limiting: false }); }
    };
  }, [running, scene, project.source, logOf]);
  return { snap, sim, logOf };
}
