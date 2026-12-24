import { lines, pinsOf, placed, type Drawing } from '../content/schematics';
import { dots } from '../model/geometry';
import type { Project } from '../model/types';
import { MeterArt, PartArt, path, U } from './Symbols';

/** წრედის პრინციპული სქემა იმავე სიმბოლოებით, რომლებიც KiCad-ში გადადის. */
export function Schematic({ project, drawing, flip = [] }: { project: Project; drawing: Drawing; flip?: string[] }) {
  const pins = pinsOf(project, drawing, flip), wires = lines(drawing), all = [...pins.map((p) => p.at), ...wires.flat()];
  const x0 = Math.min(...all.map((p) => p[0])) - 3, x1 = Math.max(...all.map((p) => p[0])) + 5.2, y0 = Math.min(...all.map((p) => p[1])) - 2.4, y1 = Math.max(...all.map((p) => p[1])) + 1, n = project.instruments.length;
  return (
    <figure className="schematic">
      <figcaption>ელექტრული სქემა</figcaption>
      <svg viewBox={`${x0 * U} ${y0 * U} ${(x1 - x0) * U} ${(y1 - y0) * U}`} style={{ maxWidth: Math.min(700, (x1 - x0) * U) }} role="img" aria-label={`ელექტრული სქემა: ${project.parts.map((q) => q.ref).join(', ')}`}>
        {wires.map((w, i) => <path key={i} d={path(w)} />)}
        {dots(pins.map((p) => p.at), wires).map((p) => <circle key={p.join()} cx={p[0] * U} cy={p[1] * U} r="4" className="fill" />)}
        {project.parts.map((q) => <PartArt key={q.uuid} part={q} sch={placed(drawing.parts[q.ref], flip.includes(q.ref) ? 180 : 0)} />)}
        {project.instruments.map((q, i) => (q.kind === 'meter' ? <MeterArt key={q.uuid} mode={q.mode} sch={placed(drawing.meters![i], flip.includes('M') ? 180 : 0)} no={n > 1 ? i + 1 : undefined} /> : null))}
      </svg>
    </figure>
  );
}
