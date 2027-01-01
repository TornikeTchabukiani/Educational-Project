import { useCallback, useEffect, useRef, useState } from 'react';
import { SerialLog } from '../code/serial';
import type { Frame, Report } from '../engine/host';
import { Runner } from '../engine/runner';
import type { Trace } from '../engine/simulation';
import type { Project } from '../model/types';
import type { BoardScene } from '../three/scene';
import type { Ring } from './SoundButton';
import { Voice } from './voice';

export interface Snapshot extends Omit<Report, 'strip' | 'volts' | 'serial' | 'rom'> { trace: Trace }

/** წრედს რეალურ დროში უშვებს და შედეგს 3D სცენასა და ინტერფეისს აწვდის. */
export function useSimulation(project: Project, running: boolean, speed: number, scene: React.RefObject<BoardScene | undefined>, focus?: string, /** ბგერის ნიშანი. */ ring?: React.RefObject<Ring | null>, /** ეკრანზე არ ჩანს: გამოთვლა ჩერდება, მაგრამ დრო, გრაფიკი და პროგრამის მდგომარეობა რჩება. */ paused = false) {
  const sim = useRef<Runner>(undefined), latest = useRef({ project, speed, focus, paused });
  const [snap, setSnap] = useState<Snapshot>();
  latest.current = { project, speed, focus, paused };
  /** სერიალური კავშირის ჩანაწერები დაფების მიხედვით; წრედის გაჩერების შემდეგაც რჩება. */
  const logs = useRef(new Map<string, SerialLog>()), logOf = useCallback((uuid: string) => { let l = logs.current.get(uuid); if (!l) logs.current.set(uuid, (l = new SerialLog())); return l; }, []);
  useEffect(() => { if (sim.current) sim.current.update(project); }, [project]);
  useEffect(() => {
    if (!running) return;
    const voices = new Map<string, Voice>();
    let id = 0; for (const l of logs.current.values()) l.restart();
    const show = (f: Frame) => {
      const { report } = f, parts = latest.current.project.parts;
      // დაფის კომპონენტები მხოლოდ მაშინ ანათებს, როცა თავად დაფაა ჩართული
      const view = latest.current.project.source === 'board' ? scene.current : undefined;
      let loud = 0, pitch = 0;
      for (const [q, x] of f.hum) { let v = voices.get(q); if (!v) voices.set(q, (v = new Voice())); v.hear(x); view?.sound(q, v.level, v.pitch); if (v.level > loud) { loud = v.level; pitch = v.pitch; } }
      if (voices.size) { ring?.current?.(f.hum.length ? loud : 0, pitch); if (!f.hum.length) for (const q of voices.keys()) view?.sound(q, 0, 0); }
      if (view) {
        for (const q of f.burnt) view.burn(q); for (const [q, x] of f.glow) view.glow(q, x); for (const [q, x] of f.faces) view.segments(q, x); for (const [q, x, k] of f.screens) view.screen(q, x, k); for (const [q, x] of f.relays) view.control(q, x); for (const [q, x] of f.lamps) view.lamps(q, x);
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
    let still = false; const loop = () => { id = requestAnimationFrame(loop); if (latest.current.paused) { if (!still) { still = true; ring?.current?.(0, 0); for (const [q, v] of voices) { v.hear(new Float32Array(0)); scene.current?.sound(q, 0, 0); } } return; } still = false; s.tick(latest.current.speed, latest.current.focus); };
    id = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(id); s.stop(); sim.current = undefined; setSnap(undefined);
      ring?.current?.(0, 0); for (const q of voices.keys()) scene.current?.sound(q, 0, 0);
      for (const p of latest.current.project.parts) { scene.current?.glow(p.uuid, 0); scene.current?.lamps(p.uuid, [0, 0, 0, 0]); if (p.def === 'relay') scene.current?.control(p.uuid, 0); if (p.def === 'supply' || p.def === 'generator') scene.current?.display(p.uuid, { v: p.params.voltage, i: 0, on: false, limiting: false }); }
    };
  }, [running, scene, project.source, logOf, ring]);
  return { snap, sim, logOf };
}
