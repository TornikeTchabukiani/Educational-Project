import { useEffect, useRef, useState } from 'react';
import { Simulation, type Detail, type Failure, type Trace } from '../engine/simulation';
import { shine } from '../model/segments';
import type { Project, Reading } from '../model/types';
import type { BoardScene } from '../three/scene';

export interface Snapshot { time: number; readings: Map<string, Reading>; meters: Map<string, number | undefined>; failures: Failure[]; warnings: Failure[]; limiting: Set<string>; stuck: boolean; trace: Trace; detail?: Detail; pace: number; /** ელემენტების დარჩენილი მუხტი, %. */ charge: Map<string, number> }

/** წრედს რეალურ დროში უშვებს და შედეგს 3D სცენასა და ინტერფეისს აწვდის. */
export function useSimulation(project: Project, running: boolean, speed: number, scene: React.RefObject<BoardScene | undefined>, focus?: string) {
  const sim = useRef<Simulation>(undefined), latest = useRef({ project, speed, focus });
  const [snap, setSnap] = useState<Snapshot>();
  latest.current = { project, speed, focus };
  useEffect(() => { if (sim.current) sim.current.update(project); }, [project]);
  useEffect(() => {
    if (!running) return;
    const s = new Simulation(latest.current.project); sim.current = s;
    let id = 0, last = performance.now(), shown = 0;
    const loop = (now: number) => {
      s.focus = latest.current.focus; s.advance(Math.min(0.1, (now - last) / 1000), latest.current.speed); last = now;
      const show = now - shown > 80;
      // დაფის კომპონენტები მხოლოდ მაშინ ანათებს, როცა თავად დაფაა ჩართული
      const view = latest.current.project.source === 'board' ? scene.current : undefined;
      for (const p of latest.current.project.parts) {
        const r = s.readings.get(p.uuid);
        if (s.isBroken(p.uuid)) view?.burn(p.uuid);
        // თვალი სიკაშკაშეს არაწრფივად აღიქვამს, ამიტომ ფესვი
        else if (p.def === 'lamp') { const T = s.brightness(p.uuid); if (T !== undefined) view?.glow(p.uuid, T < 900 ? 0 : Math.min(1.35, (T / 2400) ** 7)); }
        else if (p.def === 'led') { const i = s.brightness(p.uuid); if (i !== undefined) view?.glow(p.uuid, shine(i, p.params.iMax)); }
        else if (p.def === 'sevenseg') { const l = s.segments(p.uuid); if (l) view?.segments(p.uuid, l.map((i) => shine(i, p.params.iMax))); }
        else if (p.def === 'relay') view?.control(p.uuid, s.relay(p.uuid));
        else if (p.def === 'generator' && show) view?.display(p.uuid, { v: 0, i: 0, on: true, limiting: false });
        else if (p.def === 'supply' && show && r) view?.display(p.uuid, { v: r.v['+'] - r.v['-'], i: Math.max(0, -r.i['+']), on: true, limiting: s.limiting.has(p.uuid) });
      }
      if (show) { shown = now; setSnap({ time: s.circuit.time, readings: new Map(s.readings), meters: s.meters(), failures: [...s.failures], warnings: s.warnings, limiting: new Set(s.limiting), stuck: s.stuck, trace: s.trace, detail: s.detail, pace: s.pace, charge: new Map(latest.current.project.parts.flatMap((p) => { const v = s.left(p.uuid); return v === undefined ? [] : [[p.uuid, v] as const]; })) }); }
      id = requestAnimationFrame(loop);
    };
    id = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(id); sim.current = undefined; setSnap(undefined);
      for (const p of latest.current.project.parts) { scene.current?.glow(p.uuid, 0); if (p.def === 'relay') scene.current?.control(p.uuid, 0); if (p.def === 'supply' || p.def === 'generator') scene.current?.display(p.uuid, { v: p.params.voltage, i: 0, on: false, limiting: false }); }
    };
  }, [running, scene, project.source]);
  return { snap, sim };
}
