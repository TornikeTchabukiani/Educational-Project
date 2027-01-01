import { at, type Placed, type XY } from '../model/geometry';
import { defOf, ledColors } from '../model/library';
import { artBox, labelSide } from '../model/sheet';
import type { MeterMode, Part } from '../model/types';

/** ბადის ბიჯი პიქსელებში. */
export const U = 20;
export const path = (pts: XY[]) => `M${pts.map((p) => `${p[0] * U} ${p[1] * U}`).join('L')}`;
const letter = { V: 'V', A: 'A', R: 'Ω', 'V~': 'V∼', 'A~': 'A∼' };

function Text({ x, y, a, b, anchor = 'start' }: { x: number; y: number; a: string; b?: string; anchor?: 'start' | 'middle' | 'end' }) {
  return <text x={x * U} y={y * U} textAnchor={anchor}><tspan className="ref">{a}</tspan>{b && <tspan x={anchor === 'middle' ? undefined : x * U} dy={anchor === 'middle' ? 0 : 17} dx={anchor === 'middle' ? 6 : 0}>{b}</tspan>}</text>;
}
/** "1CLRn" → 1CLR ხაზით ზემოდან: ასეთი ფეხი დაბალი დონით მუშაობს. */
/** კვების ფეხთან ელემენტის ნახატი თუ ახლოსაა, წარწერა კორპუსის გარეთ იწერება. */
const tight = (def: string, y: number) => defOf(def).graphics.some((g) => g.t === 'poly' && g.pts.some(([a, b]) => Math.abs(a) < 1.8 && Math.abs(b - y) < 5));
export const pinText = (id: string) => (/^(GND|RST)2$/.test(id) ? { t: id.slice(0, -1), bar: false } : /^NC/.test(id) ? { t: 'NC', bar: false } : /[A-Z0-9]n$/.test(id) ? { t: id.slice(0, -1), bar: true } : { t: id, bar: false });
/** მიკროსქემის ფეხების სახელები მართკუთხედის შიგნით და ნომრები გარეთ. */
function PinNames({ def, sch }: { def: string; sch: Placed }) {
  return <>{defOf(def).pins.map((q) => {
    const rad = (q.dir * Math.PI) / 180, out = at(sch, q.x, q.y), edge = at(sch, q.x + Math.cos(rad) * q.length, q.y + Math.sin(rad) * q.length), d: XY = [Math.sign(edge[0] - out[0]), Math.sign(edge[1] - out[1])], { t, bar } = pinText(q.id), X = edge[0] * U, Y = edge[1] * U, power = q.x === 0 || def === 'digit4';
    const number = d[0] ? <text x={X - d[0] * 4} y={Y - 3} textAnchor={d[0] > 0 ? 'end' : 'start'} className="pinno">{q.number}</text> : <text x={X + 4} y={Y - d[1] * 8 + 4} className="pinno">{q.number}</text>;
    const name = d[0] ? <text x={X + d[0] * 5} y={Y + 4} textAnchor={d[0] > 0 ? 'start' : 'end'} className="pinname" textDecoration={bar ? 'overline' : undefined}>{t}</text> : power ? <text x={tight(def, q.y) ? X - 5 : X} y={tight(def, q.y) ? Y - d[1] * 8 + 4 : Y + (d[1] > 0 ? 14 : -5)} textAnchor={tight(def, q.y) ? 'end' : 'middle'} className="pinname">{t}</text> : <text transform={`translate(${X + 4} ${Y + d[1] * 5}) rotate(-90)`} textAnchor={d[1] > 0 ? 'end' : 'start'} className="pinname" textDecoration={bar ? 'overline' : undefined}>{t}</text>;
    return <g key={q.id}>{number}{name}</g>;
  })}</>;
}
/** კომპონენტის სიმბოლო წარწერით. on: ჩამრთველი ჩართულია. */
export function PartArt({ part, sch: p, on, lit }: { part: Part; sch: Placed; on?: boolean; /** სეგმენტების სიკაშკაშე 0-დან 1-მდე. */ lit?: number[] }) {
  const d = defOf(part.def), T = (v: XY) => at(p, v[0], v[1]), flat = d.id === 'switch' || d.id === 'button', where = labelSide(part.def, p), box = artBox(part.def, p), under = d.id === 'relay' && !p.rot && !p.mirror, chip = d.place.kind === 'rigid' && d.place.chip;
  const value = d.id === 'led' || d.id === 'switch' || d.id === 'button' || d.id === 'photodiode' || d.id === 'microphone' ? undefined : d.id === 'photoresistor' ? 'LDR' : d.id === 'thermistor' ? 'NTC' : part.model ?? d.valueText(part.params);
  const up = d.id === 'button' || d.group === 'წყაროები' ? 1.6 : d.id.startsWith('capacitor') ? 1.55 : 0.95;
  const gap = d.id === 'button' ? 2.1 : d.id === 'potentiometer' ? 0.8 : d.pins.length === 3 ? (where === 'left' ? 1.7 : 1.9) : d.id === 'photodiode' ? 2.1 : d.id === 'led' || d.id === 'generator' ? 1.6 : d.id === 'lamp' ? 1.6 : d.id === 'speaker' ? 1.45 : 1.15;
  // წარწერა სიმბოლოს გრაფიკას (მაგალითად, შუქდიოდის ისრებს) ყოველთვის სცილდება
  const spot = d.id === 'nano' && !p.rot ? { x: p.mirror ? p.x + 1.8 : box[0], y: box[1] - 1.05 } : d.named ? { x: p.rot % 180 ? p.x : box[0], y: box[1] - 0.95 } : d.box && p.rot % 180 === 0 ? { x: p.x + 0.9, y: box[1] - 0.95 } : chip ? { x: p.rot % 180 ? box[2] + 0.3 : p.x + (p.rot === 180 !== !!p.mirror ? -1.9 : 0.45), y: box[1] - (p.rot % 180 ? 0 : 0.05) } : under ? { x: p.x - 3.5, y: p.y + 3.2 } : where === 'right' ? { x: Math.max(p.x + gap, box[2] + 0.2), y: p.y } : where === 'left' ? { x: Math.min(p.x - gap, box[0] - 0.2), y: p.y } : where === 'top' ? { x: p.x, y: Math.min(p.y - up, box[1] - 0.35) } : { x: p.x, y: Math.max(p.y + up + 0.6, box[3] + 1) };
  const graphics = on && d.id === 'relay' ? d.graphics.map((g) => (g.t === 'poly' && g.pts.length === 3 ? { ...g, pts: [g.pts[0], g.pts[1], [g.pts[2][0] + 4.4, g.pts[2][1]]] as XY[] } : g)) : on && flat ? d.graphics.map((g) => (g.t !== 'poly' ? g : d.id === 'switch' ? { ...g, pts: [[-1.524, 0], [1.524, 0]] as XY[] } : { ...g, pts: g.pts.map(([x, y]): XY => [x, y - 0.76]) })) : d.graphics;
  return <g>
    {d.pins.map((pin) => { const rad = (pin.dir * Math.PI) / 180; return <path key={pin.id} d={path([T([pin.x, pin.y]), T([pin.x + Math.cos(rad) * pin.length, pin.y + Math.sin(rad) * pin.length])])} />; })}
    {graphics.map((g, i) => (g.t === 'poly' ? <path key={i} d={path(g.pts.map(T))} className={g.fill ? 'fill' : undefined} style={lit && i ? { fill: ledColors[part.params.color].css, stroke: 'none', opacity: 0.1 + 0.9 * Math.min(1, lit[i - 1]) } : undefined} /> : g.t === 'rect' ? <path key={i} d={`${path([T(g.a), T([g.b[0], g.a[1]]), T(g.b), T([g.a[0], g.b[1]])])}Z`} className="box" /> : <circle key={i} cx={T(g.c)[0] * U} cy={T(g.c)[1] * U} r={(g.r / 2.54) * U} className={d.named ? 'fill' : undefined} style={lit ? { fill: ledColors[part.params.color].css, stroke: 'none', opacity: 0.1 + 0.9 * Math.min(1, lit[i - 1]) } : undefined} />))}
    {(d.box || d.named) && <PinNames def={part.def} sch={p} />}
    {(where === 'top' || where === 'bottom') && !under && !chip ? <Text x={spot.x} y={spot.y} a={part.ref} b={value} anchor="middle" /> : <Text x={spot.x} y={spot.y - (value ? 0.25 : -0.25)} a={part.ref} b={value} anchor={where === 'left' && !under ? 'end' : 'start'} />}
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
export const GroundArt = ({ x, y, rot = 0 }: { x: number; y: number; rot?: number }) => <g>{([[[0, 0], [0, -0.5]], [[-0.6, -0.5], [0.6, -0.5]], [[-0.36, -0.72], [0.36, -0.72]], [[-0.12, -0.94], [0.12, -0.94]]] as [XY, XY][]).map((l, i) => <path key={i} d={path(l.map(([a, b]) => at({ x, y, rot }, a * 2.54, b * 2.54)))} />)}</g>;
