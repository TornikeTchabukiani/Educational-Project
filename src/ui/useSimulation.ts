import { useEffect, useRef, useState } from 'react';
import { Simulation, type Failure } from '../engine/simulation';
import type { BoardScene } from '../three/scene';
import type { Project, Reading } from '../model/types';

export interface Snapshot { time: number; readings: Map<string, Reading>; meter?: number; failures: Failure[]; warnings: Failure[]; tripped: boolean; stuck: boolean; trace: { t: number[]; y: number[] } }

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
      for (const p of latest.current.project.parts) {
        if (s.isBroken(p.uuid)) scene.current?.burn(p.uuid);
        // თვალი სიკაშკაშეს არაწრფივად აღიქვამს, ამიტომ ფესვი
        else if (p.def === 'led') scene.current?.glow(p.uuid, Math.min(1.3, Math.sqrt(Math.max(0, s.readings.get(p.uuid)?.i.A ?? 0) / p.params.iMax)));
      }
      if (now - shown > 80) { shown = now; setSnap({ time: s.circuit.time, readings: new Map(s.readings), meter: s.meter(), failures: [...s.failures], warnings: s.warnings, tripped: s.tripped, stuck: s.stuck, trace: { t: s.trace.t.slice(), y: s.trace.y.slice() } }); }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(id); sim.current = undefined; setSnap(undefined); for (const p of latest.current.project.parts) scene.current?.glow(p.uuid, 0); };
  }, [running, scene]);
  return { snap, sim };
}
