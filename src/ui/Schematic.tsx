import { at, dots, lines, pinsOf, placed, type Drawing, type XY } from '../content/schematics';
import { defOf } from '../model/library';
import type { Project } from '../model/types';

const U = 20;
const path = (pts: XY[]) => `M${pts.map((p) => `${p[0] * U} ${p[1] * U}`).join('L')}`;
const letter = { V: 'V', A: 'A', R: 'Ω', 'V~': 'V∼', 'A~': 'A∼' };

/** წრედის პრინციპული სქემა იმავე სიმბოლოებით, რომლებიც KiCad-ში გადადის. */
export function Schematic({ project, drawing, flip = [] }: { project: Project; drawing: Drawing; flip?: string[] }) {
  const pins = pinsOf(project, drawing, flip), wires = lines(drawing), all = [...pins.map((p) => p.at), ...wires.flat()];
  const x0 = Math.min(...all.map((p) => p[0])) - 3, x1 = Math.max(...all.map((p) => p[0])) + 5.2, y0 = Math.min(...all.map((p) => p[1])) - 2.4, y1 = Math.max(...all.map((p) => p[1])) + 1, n = project.instruments.length;
  const text = (x: number, y: number, a: string, b?: string, anchor: 'start' | 'middle' | 'end' = 'start') => <text x={x * U} y={y * U} textAnchor={anchor}><tspan className="ref">{a}</tspan>{b && <tspan x={anchor === 'middle' ? undefined : x * U} dy={anchor === 'middle' ? 0 : 17} dx={anchor === 'middle' ? 6 : 0}>{b}</tspan>}</text>;
  return (
    <figure className="schematic">
      <figcaption>ელექტრული სქემა</figcaption>
      <svg viewBox={`${x0 * U} ${y0 * U} ${(x1 - x0) * U} ${(y1 - y0) * U}`} style={{ maxWidth: Math.min(700, (x1 - x0) * U) }} role="img" aria-label={`ელექტრული სქემა: ${project.parts.map((q) => q.ref).join(', ')}`}>
        {wires.map((w, i) => <path key={i} d={path(w)} />)}
        {dots(pins.map((p) => p.at), wires).map((p) => <circle key={p.join()} cx={p[0] * U} cy={p[1] * U} r="4" className="fill" />)}
        {project.parts.map((q) => {
          const d = defOf(q.def), p = placed(drawing.parts[q.ref], flip.includes(q.ref) ? 180 : 0), T = (v: XY) => at(p, v[0], v[1]), side = p.rot % 180 === 90 && d.pins.length === 2, flat = d.id === 'switch' || d.id === 'button', wide = side !== flat;
          const value = d.id === 'led' || d.id === 'switch' || d.id === 'button' ? undefined : d.id === 'photodiode' || d.id === 'microphone' ? undefined : d.id === 'photoresistor' ? 'LDR' : d.id === 'thermistor' ? 'NTC' : d.valueText(q.params);
          const up = d.id === 'button' || d.group === 'წყაროები' ? 1.6 : d.id.startsWith('capacitor') ? 1.55 : 0.95, dy = d.id === 'relay' ? 3.2 : 0;
          const dx = d.id === 'relay' ? -3.5 : d.id === 'button' ? 2.1 : d.id === 'potentiometer' ? -0.8 : d.pins.length === 3 ? (p.mirror ? -1.7 : 1.9) : d.id === 'photodiode' ? 2.1 : d.id === 'led' || d.id === 'generator' ? 1.6 : d.id === 'speaker' ? 1.45 : 1.15, end = dx < 0 && !dy;
          return <g key={q.uuid}>
            {d.pins.map((pin) => { const rad = (pin.dir * Math.PI) / 180; return <path key={pin.id} d={path([T([pin.x, pin.y]), T([pin.x + Math.cos(rad) * pin.length, pin.y + Math.sin(rad) * pin.length])])} />; })}
            {d.graphics.map((g, i) => g.t === 'poly' ? <path key={i} d={path(g.pts.map(T))} className={g.fill ? 'fill' : undefined} /> : g.t === 'rect' ? <path key={i} d={`${path([T(g.a), T([g.b[0], g.a[1]]), T(g.b), T([g.a[0], g.b[1]])])}Z`} className="box" /> : <circle key={i} cx={T(g.c)[0] * U} cy={T(g.c)[1] * U} r={(g.r / 2.54) * U} />)}
            {wide ? text(p.x, p.y - up, q.ref, value, 'middle') : text(p.x + dx, p.y + dy - (value ? 0.25 : -0.25), q.ref, value, end ? 'end' : 'start')}
          </g>;
        })}
        {project.instruments.map((q, i) => {
          if (q.kind !== 'meter') return null;
          const p = placed(drawing.meters![i], flip.includes('M') ? 180 : 0), side = p.rot % 180 === 90, a = at(p, 0, 5.08), b = at(p, 0, -5.08), k = 0.55, plus: XY = side ? [a[0] + (p.x - a[0]) * 0.3, p.y - 0.45] : [p.x - 0.75, a[1] + (p.y - a[1]) * 0.35];
          return <g key={q.uuid}><path d={path([a, [p.x + (a[0] - p.x) * k, p.y + (a[1] - p.y) * k]])} /><path d={path([[p.x + (b[0] - p.x) * k, p.y + (b[1] - p.y) * k], b])} /><circle cx={p.x * U} cy={p.y * U} r={1.1 * U} className="meter" />
            <text x={p.x * U} y={p.y * U + 6} textAnchor="middle" className="ref">{letter[q.mode]}</text>{!q.mode[1] && q.mode !== 'R' && <text x={plus[0] * U} y={plus[1] * U + 5} textAnchor="middle" className="plus">+</text>}
            {n > 1 && (side ? <text x={p.x * U} y={(p.y - 1.4) * U} textAnchor="middle">{i + 1}</text> : <text x={(p.x + 1.4) * U} y={p.y * U + 5}>{i + 1}</text>)}</g>;
        })}
      </svg>
    </figure>
  );
}
