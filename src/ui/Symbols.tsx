import { at, type Placed, type XY } from '../model/geometry';
import { defOf } from '../model/library';
import type { MeterMode, Part } from '../model/types';

/** ბადის ბიჯი პიქსელებში. */
export const U = 20;
export const path = (pts: XY[]) => `M${pts.map((p) => `${p[0] * U} ${p[1] * U}`).join('L')}`;
const letter = { V: 'V', A: 'A', R: 'Ω', 'V~': 'V∼', 'A~': 'A∼' };

function Text({ x, y, a, b, anchor = 'start' }: { x: number; y: number; a: string; b?: string; anchor?: 'start' | 'middle' | 'end' }) {
  return <text x={x * U} y={y * U} textAnchor={anchor}><tspan className="ref">{a}</tspan>{b && <tspan x={anchor === 'middle' ? undefined : x * U} dy={anchor === 'middle' ? 0 : 17} dx={anchor === 'middle' ? 6 : 0}>{b}</tspan>}</text>;
}
/** კომპონენტის სიმბოლო წარწერით. on: ჩამრთველი ჩართულია. */
export function PartArt({ part, sch: p, on }: { part: Part; sch: Placed; on?: boolean }) {
  const d = defOf(part.def), T = (v: XY) => at(p, v[0], v[1]), side = p.rot % 180 === 90 && d.pins.length === 2, flat = d.id === 'switch' || d.id === 'button', wide = side !== flat;
  const value = d.id === 'led' || d.id === 'switch' || d.id === 'button' || d.id === 'photodiode' || d.id === 'microphone' ? undefined : d.id === 'photoresistor' ? 'LDR' : d.id === 'thermistor' ? 'NTC' : part.model ?? d.valueText(part.params);
  const up = d.id === 'button' || d.group === 'წყაროები' ? 1.6 : d.id.startsWith('capacitor') ? 1.55 : 0.95, dy = d.id === 'relay' ? 3.2 : 0;
  const dx = d.id === 'relay' ? -3.5 : d.id === 'button' ? 2.1 : d.id === 'potentiometer' ? -0.8 : d.pins.length === 3 ? (p.mirror ? -1.7 : 1.9) : d.id === 'photodiode' ? 2.1 : d.id === 'led' || d.id === 'generator' ? 1.6 : d.id === 'speaker' ? 1.45 : 1.15, end = dx < 0 && !dy;
  const graphics = on && d.id === 'relay' ? d.graphics.map((g) => (g.t === 'poly' && g.pts.length === 3 ? { ...g, pts: [g.pts[0], g.pts[1], [g.pts[2][0] + 4.4, g.pts[2][1]]] as XY[] } : g)) : on && flat ? d.graphics.map((g) => (g.t !== 'poly' ? g : d.id === 'switch' ? { ...g, pts: [[-1.524, 0], [1.524, 0]] as XY[] } : { ...g, pts: g.pts.map(([x, y]): XY => [x, y - 0.76]) })) : d.graphics;
  return <g>
    {d.pins.map((pin) => { const rad = (pin.dir * Math.PI) / 180; return <path key={pin.id} d={path([T([pin.x, pin.y]), T([pin.x + Math.cos(rad) * pin.length, pin.y + Math.sin(rad) * pin.length])])} />; })}
    {graphics.map((g, i) => (g.t === 'poly' ? <path key={i} d={path(g.pts.map(T))} className={g.fill ? 'fill' : undefined} /> : g.t === 'rect' ? <path key={i} d={`${path([T(g.a), T([g.b[0], g.a[1]]), T(g.b), T([g.a[0], g.b[1]])])}Z`} className="box" /> : <circle key={i} cx={T(g.c)[0] * U} cy={T(g.c)[1] * U} r={(g.r / 2.54) * U} />))}
    {wide ? <Text x={p.x} y={p.y - up} a={part.ref} b={value} anchor="middle" /> : <Text x={p.x + dx} y={p.y + dy - (value ? 0.25 : -0.25)} a={part.ref} b={value} anchor={end ? 'end' : 'start'} />}
  </g>;
}
/** ხელსაწყოს სიმბოლო; no: ნომერი, თუ რამდენიმეა. */
export function MeterArt({ mode, sch: p, no, reading }: { mode: MeterMode; sch: Placed; no?: number; reading?: string }) {
  const side = p.rot % 180 === 90, a = at(p, 0, 5.08), b = at(p, 0, -5.08), k = 0.55, plus: XY = side ? [a[0] + (p.x - a[0]) * 0.3, p.y - 0.45] : [p.x - 0.75, a[1] + (p.y - a[1]) * 0.35], note = [no, reading].filter((q) => q !== undefined).join('  ');
  return <g><path d={path([a, [p.x + (a[0] - p.x) * k, p.y + (a[1] - p.y) * k]])} /><path d={path([[p.x + (b[0] - p.x) * k, p.y + (b[1] - p.y) * k], b])} /><circle cx={p.x * U} cy={p.y * U} r={1.1 * U} className="meter" />
    <text x={p.x * U} y={p.y * U + 6} textAnchor="middle" className="ref">{letter[mode]}</text>{!mode[1] && mode !== 'R' && <text x={plus[0] * U} y={plus[1] * U + 5} textAnchor="middle" className="plus">+</text>}
    {note && (side ? <text x={p.x * U} y={(p.y - 1.4) * U} textAnchor="middle" className={reading ? 'ref' : undefined}>{note}</text> : <text x={(p.x + 1.4) * U} y={p.y * U + 5} className={reading ? 'ref' : undefined}>{note}</text>)}</g>;
}
/** მიწის ნიშანი. */
export const GroundArt = ({ x, y }: { x: number; y: number }) => <g><path d={path([[x, y], [x, y + 0.5]])} /><path d={path([[x - 0.6, y + 0.5], [x + 0.6, y + 0.5]])} /><path d={path([[x - 0.36, y + 0.72], [x + 0.36, y + 0.72]])} /><path d={path([[x - 0.12, y + 0.94], [x + 0.12, y + 0.94]])} /></g>;
