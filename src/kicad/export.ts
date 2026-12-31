import type { ComponentDef, Meter, Net, Part, PinDef, Prim, Project, SchematicView } from '../model/types';
import { connections, isGround, meterPins, sheetView } from '../model/connect';
import { at as place, dots, round, STEP, type Placed as Pose, type XY } from '../model/geometry';
import { defOf } from '../model/library';
import { bounds, labelSide, sheetOf } from '../model/sheet';

/** KiCad 8-ის ფორმატი: მას KiCad 8, 9 და 10 ხსნის. */
const SCH_VERSION = 20231120;
const LIB = 'EduSim';
const q = (s: string) => `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
const font = (extra = '') => `(effects (font (size 1.27 1.27))${extra})`;
const stroke = '(stroke (width 0.254) (type default))';

/** განმეორებადი UUID: ერთი და იგივე პროექტი ყოველთვის ერთსა და იმავე ფაილს იძლევა. */
export function stableUuid(seed: string): string {
  let h = [0x811c9dc5, 0x01000193, 0x9e3779b9, 0x85ebca6b];
  for (const ch of seed) h = h.map((v, i) => Math.imul(v ^ (ch.codePointAt(0)! + i * 131), 16777619) >>> 0);
  const x = h.map((v) => v.toString(16).padStart(8, '0')).join('');
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-4${x.slice(13, 16)}-8${x.slice(17, 20)}-${x.slice(20, 32)}`;
}

function prim(g: Prim): string {
  const at = (p: [number, number]) => `${p[0]} ${p[1]}`;
  if (g.t === 'poly') return `(polyline (pts ${g.pts.map((p) => `(xy ${at(p)})`).join(' ')}) ${stroke} (fill (type ${g.fill ? 'outline' : 'none'})))`;
  if (g.t === 'rect') return `(rectangle (start ${at(g.a)}) (end ${at(g.b)}) ${stroke} (fill (type none)))`;
  return `(circle (center ${at(g.c)}) (radius ${g.r}) ${stroke} (fill (type none)))`;
}

function symbol(d: ComponentDef, prefix: string): string {
  const prop = (k: string, v: string, y: number, hide = false) => `(property ${q(k)} ${q(v)} (at 3.81 ${y} 0) ${font(hide ? ' (hide yes)' : ' (justify left)')})`;
  return `(symbol ${q(prefix + d.id)} ${d.box || d.named ? '(pin_names (offset 0.762))' : '(pin_numbers hide) (pin_names (offset 0) hide)'} (exclude_from_sim no) (in_bom yes) (on_board yes)
    ${prop('Reference', d.refPrefix, 1.27)} ${prop('Value', d.id, -1.27)} ${prop('Footprint', d.footprint, 0, true)} ${prop('Datasheet', '~', 0, true)} ${prop('Description', d.description.hobby, 0, true)}
    (symbol ${q(`${d.id}_0_1`)} ${d.graphics.map(prim).join('\n      ')})
    (symbol ${q(`${d.id}_1_1`)} ${d.pins.map((p) => `(pin passive line (at ${p.x} ${p.y} ${p.dir}) (length ${p.length}) (name ${q(d.box && /[A-Z0-9]n$/.test(p.id) ? `~{${p.id.slice(0, -1)}}` : d.id === 'nano' ? p.id.replace(/^(GND|RST)2$/, '$1') : p.id)} ${font()}) (number ${q(p.number)} ${font()}))`).join('\n      ')})
  )`;
}

type Placed = Part & { sch: Pose };

/** მზა მაგალითები სქემის გარეშეა ჩაწერილი (საიტიდან ცარიელი სქემა არ გადის): კომპონენტებს ბადეზე ვალაგებთ, კონტაქტებს კი კვანძის სახელს ვაწერთ. */
function autoLayout(p: Project): { parts: Placed[]; nets: Net[] } {
  const box = p.parts.some((q) => defOf(q.def).box), COLUMNS = 6, GAP = 15, ROW = box ? 24 : 15;
  // ამპერმეტრი აქაც სადენით იცვლება, თორემ მისი მოხსნის შემდეგ წრედი გაწყვეტილი დარჩებოდა
  const bridges = p.instruments.flatMap((q) => (q.kind === 'meter' && q.mode[0] === 'A' && q.red && q.black && !q.red.startsWith('@') && !q.black.startsWith('@') ? [{ ...p.jumpers[0], uuid: q.uuid, from: q.red, to: q.black }] : []));
  return { parts: p.parts.map((q, i) => ({ ...q, sch: { x: GAP + (i % COLUMNS) * GAP, y: 12 + Math.floor(i / COLUMNS) * ROW, rot: 0 } })), nets: connections({ ...p, jumpers: [...p.jumpers, ...bridges] }).nets };
}
/** დახატული სქემა: ფურცელზე ვწევთ, რომ მარცხენა ზედა კუთხიდან დაიწყოს. ამპერმეტრი სადენით იცვლება, რადგან ნამდვილ წრედში ის არ რჩება. */
function drawnLayout(all: Project): { parts: Placed[]; view: SchematicView; meters: Meter[] } {
  const p = sheetView(all), b = bounds(p) ?? [0, 0, 0, 0], dx = 12 - Math.floor(b[0]), dy = 12 - Math.floor(b[1]), v = sheetOf(p), move = <T extends { x: number; y: number }>(q: T): T => ({ ...q, x: q.x + dx, y: q.y + dy }), go = (q: XY): XY => [q[0] + dx, q[1] + dy];
  const list = p.instruments.filter((q): q is Meter => q.kind === 'meter').map((q) => ({ ...q, sch: move(q.sch!) }));
  const bridges = list.filter((q) => q.mode[0] === 'A').flatMap((q) => { const [from, to] = meterPins(q.sch); return [{ uuid: q.uuid, from, to }]; });
  return { parts: p.parts.map((q) => ({ ...q, sch: move(q.sch!) })), meters: list.filter((q) => q.mode[0] !== 'A'), view: { wires: [...v.wires.map((w) => ({ ...w, from: go(w.from), to: go(w.to) })), ...bridges], grounds: v.grounds.map(move), labels: v.labels.map(move) } };
}
/** KiCad სარკეს შემობრუნების შემდეგ იყენებს, ჩვენ კი მანამდე. */
const angle = (s: Pose) => (s.mirror ? (360 - s.rot) % 360 : s.rot);
/** მიწის ნიშანი და ვოლტმეტრი KiCad-ის ბიბლიოთეკისთვის. */
const extras = (prefix: string, kinds: string[]) => kinds.map((k) => {
  const power = k === 'GND' || k === 'PWR_FLAG', prop = (n: string, v: string, hide: boolean, y = 0) => `(property ${q(n)} ${q(v)} (at 0 ${y} 0) ${font(hide ? ' (hide yes)' : '')})`;
  const art = k === 'GND' ? prim({ t: 'poly', pts: [[0, 0], [0, -1.27], [1.27, -1.27], [0, -2.54], [-1.27, -1.27], [0, -1.27]] }) : k === 'PWR_FLAG' ? prim({ t: 'poly', pts: [[0, 0], [0, 1.27], [-1.016, 1.905], [0, 2.54], [1.016, 1.905], [0, 1.27]] }) : `${prim({ t: 'circle', c: [0, 0], r: 2.794 })} (text ${q(k === 'OHMMETER' ? 'R' : 'V')} (at 0 0 0) ${font()})`;
  const pin = (n: string, type: string, y: number, dir: number, length: number) => `(pin ${type} line (at 0 ${y} ${dir}) (length ${length}) (name ${q(k === 'GND' ? 'GND' : k === 'PWR_FLAG' ? 'pwr' : '~')} ${font()}) (number ${q(n)} ${font()}))`;
  const pins = k === 'GND' ? pin('1', 'power_in', 0, 270, 0) : k === 'PWR_FLAG' ? pin('1', 'power_out', 0, 90, 0) : `${pin('1', 'passive', 5.08, 270, 2.286)} ${pin('2', 'passive', -5.08, 90, 2.286)}`;
  return `(symbol ${q(prefix + k)} ${power ? '(power) ' : ''}(pin_numbers hide) (pin_names (offset 0) hide) (exclude_from_sim no) (in_bom ${power ? 'yes' : 'no'}) (on_board ${power ? 'yes' : 'no'})
    ${prop('Reference', k === 'GND' ? '#PWR' : k === 'PWR_FLAG' ? '#FLG' : 'P', true)} ${prop('Value', k, true)} ${prop('Footprint', '', true)} ${prop('Datasheet', '~', true)} ${prop('Description', '', true)}
    (symbol ${q(`${k}_0_1`)} ${art}) (symbol ${q(`${k}_1_1`)} ${pins}))`;
});
/** წარწერა კონტაქტისგან გარეთ არის მიმართული. */
const outward: Record<PinDef['dir'], [number, string]> = { 270: [90, 'left bottom'], 90: [270, 'right bottom'], 0: [180, 'right bottom'], 180: [0, 'left bottom'] };

/** პროექტი → KiCad-ის საქაღალდის ფაილები. */
export function toKicad(p: Project, name: string): Record<string, string> {
  const drawn = p.parts.some((q) => q.sch) ? drawnLayout(p) : undefined, auto = drawn ? undefined : autoLayout(p), parts = drawn?.parts ?? auto!.parts;
  const defs = [...new Set(parts.map((x) => x.def))].map(defOf), mm = (v: number) => round(v * STEP);
  const id = (s: string) => q(stableUuid(p.uuid + s));
  const instance = (ref: string) => `(instances (project ${q(name)} (path ${q(`/${p.uuid}`)} (reference ${q(ref)}) (unit 1))))`;
  const symbols = parts.map((part) => {
    const d = defOf(part.def), { sch } = part, x = mm(sch.x), y = mm(sch.y);
    const side = labelSide(d.id, sch), horizontal = side === 'top' || side === 'bottom', left = side === 'left';
    const chip = d.place.kind === 'rigid' && d.place.chip;
    const text = (dy: number) => (d.named ? `${round(x - 5.08)} ${round(y - 13.97 + dy)}` : chip ? `${round(x + (d.id === 'nano' && sch.rot === 0 ? -12.7 : 1.27))} ${round(y - (d.box ? (d.pins.find((k) => k.id === 'VCC') ?? d.pins.find((k) => k.id === '5V'))!.y + 1.27 : 6.35) + dy)}` : horizontal ? `${x} ${round(y + (side === 'top' ? -6.35 : 5.08) + dy)}` : `${round(x + (left ? -5.08 : d.id === 'relay' ? 16.51 : 5.08))} ${round(y - 1.27 + dy)}`);
    // KiCad წარწერას სიმბოლოსთან ერთად აბრუნებს, ამიტომ კუთხე და გასწორება უკუმიმართულებით იწერება
    const turn = sch.rot % 180 === 90 ? 90 : 0, back = (sch.rot === 180 || sch.rot === 90) !== !!sch.mirror, j = horizontal ? '' : ` (justify ${left !== back ? 'right' : 'left'})`;
    const prop = (k: string, v: string, at: string, hide = false) => `(property ${q(k)} ${q(v)} (at ${at}) ${font(hide ? ' (hide yes)' : j)})`;
    const o = `${x} ${y} 0`;
    return `(symbol (lib_id ${q(`${LIB}:${d.id}`)}) (at ${x} ${y} ${angle(sch)})${sch.mirror ? ' (mirror y)' : ''} (unit 1) (exclude_from_sim no) (in_bom yes) (on_board yes) (dnp no) (uuid ${q(part.uuid)})
    ${prop('Reference', part.ref, `${text(0)} ${turn}`)} ${prop('Value', d.valueText(part.params), `${text(2.54)} ${turn}`)} ${prop('Footprint', d.footprint, o, true)} ${prop('Datasheet', '~', o, true)} ${prop('Description', d.description.hobby, o, true)}
    ${d.pins.map((pin) => `(pin ${q(pin.number)} (uuid ${id(part.uuid + pin.number)}))`).join(' ')}
    ${instance(part.ref)})`;
  });
  const label = (text: string, at: XY, angle: number, justify: string, key: string) => `(label ${q(text)} (at ${mm(at[0])} ${mm(at[1])} ${angle}) ${font(` (justify ${justify})`)} (uuid ${id(`l${key}`)}))`;
  const small = (kind: string, x: number, y: number, rot: number, ref: string, key: string, pins: string[], mirror = false) => `(symbol (lib_id ${q(`${LIB}:${kind}`)}) (at ${mm(x)} ${mm(y)} ${rot})${mirror ? ' (mirror y)' : ''} (unit 1) (exclude_from_sim no) (in_bom ${pins.length > 1 ? 'no' : 'yes'}) (on_board ${pins.length > 1 ? 'no' : 'yes'}) (dnp no) (uuid ${id(key)})
    (property "Reference" ${q(ref)} (at ${mm(x)} ${mm(y)} 0) ${font(' (hide yes)')}) (property "Value" ${q(kind)} (at ${mm(x)} ${mm(y)} 0) ${font(' (hide yes)')})
    ${pins.map((n) => `(pin ${q(n)} (uuid ${id(key + n)}))`).join(' ')} ${instance(ref)})`;
  let wires: string[] = [], points: string[] = [], labels: string[] = [], kinds: string[] = [];
  if (drawn) {
    const { view, meters } = drawn, turns = view.grounds.map((g) => g.rot ?? 0), grounds: XY[] = [...view.grounds.map((g): XY => [g.x, g.y]), ...view.labels.filter((l) => isGround(l.text)).map((l): XY => [l.x, l.y])];
    wires = view.wires.map((w, i) => `(wire (pts (xy ${w.from.map(mm).join(' ')}) (xy ${w.to.map(mm).join(' ')})) (stroke (width 0) (type default)) (uuid ${id(`w${i}`)}))`);
    const pins = [...parts.flatMap((part) => defOf(part.def).pins.map((d) => place(part.sch, d.x, d.y))), ...meters.flatMap((m) => meterPins(m.sch!)), ...grounds];
    points = dots(pins, view.wires.map((w) => [w.from, w.to])).map((j) => `(junction (at ${mm(j[0])} ${mm(j[1])}) (diameter 0) (color 0 0 0 0) (uuid ${id(`j${j}`)}))`);
    labels = [...view.labels.filter((l) => !isGround(l.text)).map((l) => label(l.text, [l.x, l.y], 0, 'left bottom', l.uuid)), ...grounds.map(([x, y], i) => small('GND', x, y, turns[i] ?? 0, `#PWR${i + 1}`, `g${i}`, ['1'])), ...grounds.slice(0, 1).map(([x, y]) => small('PWR_FLAG', x, y, 0, '#FLG1', 'flag', ['1'])),
      ...meters.map((m, i) => small(m.mode === 'R' ? 'OHMMETER' : 'VOLTMETER', m.sch!.x, m.sch!.y, angle(m.sch!), `P${i + 1}`, m.uuid, ['1', '2'], m.sch!.mirror))];
    kinds = [...(grounds.length ? ['GND', 'PWR_FLAG'] : []), ...(meters.some((m) => m.mode !== 'R') ? ['VOLTMETER'] : []), ...(meters.some((m) => m.mode === 'R') ? ['OHMMETER'] : [])];
  } else labels = auto!.nets.flatMap((n) => n.pins.map((c) => {
    const part = parts.find((x) => x.ref === c.part)!, pin = defOf(part.def).pins.find((x) => x.id === c.pin)!, at = place(part.sch, pin.x, pin.y);
    if (n.pins.length === 1) return `(no_connect (at ${at.map(mm).join(' ')}) (uuid ${id(`n${c.part}${c.pin}`)}))`;
    const [angle, justify] = outward[pin.dir];
    return label(n.name, at, angle, justify, c.part + c.pin);
  }));
  const sch = `(kicad_sch (version ${SCH_VERSION}) (generator "electro_simulator") (generator_version "0.1")
  (uuid ${q(p.uuid)}) (paper "A4") (title_block (title ${q(name)}))
  (lib_symbols ${[...defs.map((d) => symbol(d, `${LIB}:`)), ...extras(`${LIB}:`, kinds)].join('\n  ')})
  ${[...points, ...wires, ...labels, ...symbols].join('\n  ')}
  (sheet_instances (path "/" (page "1")))
)\n`;
  return {
    [`${name}.kicad_sch`]: sch,
    [`${name}.kicad_pro`]: `${JSON.stringify({ meta: { filename: `${name}.kicad_pro`, version: 1 }, sheets: [[p.uuid, 'Root']] }, null, 2)}\n`,
    [`${LIB}.kicad_sym`]: `(kicad_symbol_lib (version ${SCH_VERSION}) (generator "electro_simulator") (generator_version "0.1")\n  ${[...defs.map((d) => symbol(d, '')), ...extras('', kinds)].join('\n  ')}\n)\n`,
    'sym-lib-table': `(sym_lib_table\n  (version 7)\n  (lib (name "${LIB}")(type "KiCad")(uri "\${KIPRJMOD}/${LIB}.kicad_sym")(options "")(descr ""))\n)\n`,
  };
}
