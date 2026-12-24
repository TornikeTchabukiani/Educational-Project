import { useEffect, useRef, useState } from 'react';
import { Simulation, type Failure, type Trace } from '../engine/simulation';
import type { Project, Reading } from '../model/types';
import type { BoardScene } from '../three/scene';

export interface Snapshot { time: number; readings: Map<string, Reading>; meters: Map<string, number | undefined>; failures: Failure[]; warnings: Failure[]; limiting: boolean; stuck: boolean; trace: Trace }

/** წრედს რეალურ დროში უშვებს და შედეგს 3D სცენასა და ინტერფეისს აწვდის. */
export function useSimulation(project: Project, running: boolean, speed: number, scene: React.RefObject<BoardScene | undefined>) {
  const sim = useRef<Simulation>(undefined), latest = useRef({ project, speed });
  const [snap, setSnap] = useState<Snapshot>();
  latest.current = { project, speed };
  useEffect(() => { if (sim.current) sim.current.update(project); }, [project]);
  useEffect(() => {
    if (!running) return;
    const s = new Simulation(latest.current.project); sim.current = s;
    let id = 0, last = performance.now(), shown = 0;
    const loop = (now: number) => {
      s.advance(Math.min(0.1, (now - last) / 1000), latest.current.speed); last = now;
      const show = now - shown > 80;
      for (const p of latest.current.project.parts) {
        const r = s.readings.get(p.uuid);
        if (s.isBroken(p.uuid)) scene.current?.burn(p.uuid);
        // თვალი სიკაშკაშეს არაწრფივად აღიქვამს, ამიტომ ფესვი
        else if (p.def === 'led') scene.current?.glow(p.uuid, Math.min(1.3, Math.sqrt(Math.max(0, r?.i.A ?? 0) / p.params.iMax)));
        else if (p.def === 'supply' && show && r) scene.current?.display(p.uuid, { v: r.v['+'] - r.v['-'], i: Math.max(0, -r.i['+']), on: true, limiting: s.limiting });
      }
      if (show) { shown = now; setSnap({ time: s.circuit.time, readings: new Map(s.readings), meters: s.meters(), failures: [...s.failures], warnings: s.warnings, limiting: s.limiting, stuck: s.stuck, trace: s.trace }); }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(id); sim.current = undefined; setSnap(undefined);
      for (const p of latest.current.project.parts) { scene.current?.glow(p.uuid, 0); if (p.def === 'supply') scene.current?.display(p.uuid, { v: p.params.voltage, i: 0, on: false, limiting: false }); }
    };
  }, [running, scene]);
  return { snap, sim };
}
