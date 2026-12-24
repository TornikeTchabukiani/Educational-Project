import type { ComponentDef, Net, Part, PinDef, Prim, Project, SchematicView } from '../model/types';
import { connections } from '../model/board';
import { defOf } from '../model/library';
import { junctions, pinPos, round } from '../model/geometry';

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
  return `(symbol ${q(prefix + d.id)} (pin_numbers hide) (pin_names (offset 0) hide) (exclude_from_sim no) (in_bom yes) (on_board yes)
    ${prop('Reference', d.refPrefix, 1.27)} ${prop('Value', d.id, -1.27)} ${prop('Footprint', d.footprint, 0, true)} ${prop('Datasheet', '~', 0, true)} ${prop('Description', d.description.hobby, 0, true)}
    (symbol ${q(`${d.id}_0_1`)} ${d.graphics.map(prim).join('\n      ')})
    (symbol ${q(`${d.id}_1_1`)} ${d.pins.map((p) => `(pin passive line (at ${p.x} ${p.y} ${p.dir}) (length ${p.length}) (name ${q(p.id)} ${font()}) (number ${q(p.number)} ${font()}))`).join('\n      ')})
  )`;
}

type Placed = Part & { sch: NonNullable<Part['sch']> };

/** დაფიდან აწყობილ წრედს სქემა ჯერ არ აქვს: კომპონენტებს ბადეზე ვალაგებთ, კონტაქტებს კი კვანძის სახელს ვაწერთ. */
function autoLayout(p: Project): { parts: Placed[]; view: SchematicView } {
  const COLUMNS = 6, STEP = 15 * 2.54;
  const parts = p.parts.map((q, i) => ({ ...q, sch: { sheet: 'main', x: round(15 * 2.54 + (i % COLUMNS) * STEP), y: round(12 * 2.54 + Math.floor(i / COLUMNS) * STEP), rot: 0 as const } }));
  return { parts, view: { sheets: [{ id: 'main', name: 'main' }], nets: connections(p).nets, wires: [] } };
}
/** წარწერა კონტაქტისგან გარეთ არის მიმართული. */
const outward: Record<PinDef['dir'], [number, string]> = { 270: [90, 'left bottom'], 90: [270, 'right bottom'], 0: [180, 'right bottom'], 180: [0, 'left bottom'] };

/** პროექტი → KiCad-ის საქაღალდის ფაილები. */
export function toKicad(p: Project, name: string): Record<string, string> {
  const drawn = p.source === 'schematic' && p.schematic && p.parts.every((q) => q.sch);
  const { parts, view } = drawn ? { parts: p.parts as Placed[], view: p.schematic! } : autoLayout(p);
  if (view.sheets.length !== 1) throw new Error('ჯერ მხოლოდ ერთფურცლიანი სქემა გადადის');
  const sheet = view.sheets[0].id;
  const defs = [...new Set(parts.map((x) => x.def))].map(defOf);
  const id = (s: string) => q(stableUuid(p.uuid + s));
  const symbols = parts.map((part) => {
    const d = defOf(part.def), { x, y } = part.sch;
    const horizontal = d.place.kind === 'rigid' && d.pins.length === 2, left = d.id === 'potentiometer';
    const text = (dy: number) => (horizontal ? `${x} ${round(y - 6.35 + dy)} 0` : `${round(x + (left ? -2.54 : d.id === 'relay' ? 16.51 : 5.08))} ${round(y - 1.27 + dy)} 0`);
    const j = horizontal ? '' : ` (justify ${left ? 'right' : 'left'})`;
    const prop = (k: string, v: string, at: string, hide = false) => `(property ${q(k)} ${q(v)} (at ${at}) ${font(hide ? ' (hide yes)' : j)})`;
    const o = `${x} ${y} 0`;
    return `(symbol (lib_id ${q(`${LIB}:${d.id}`)}) (at ${x} ${y} ${part.sch.rot}) (unit 1) (exclude_from_sim no) (in_bom yes) (on_board yes) (dnp no) (uuid ${q(part.uuid)})
    ${prop('Reference', part.ref, text(0))} ${prop('Value', d.valueText(part.params), text(2.54))} ${prop('Footprint', d.footprint, o, true)} ${prop('Datasheet', '~', o, true)} ${prop('Description', d.description.hobby, o, true)}
    ${d.pins.map((pin) => `(pin ${q(pin.number)} (uuid ${id(part.uuid + pin.number)}))`).join(' ')}
    (instances (project ${q(name)} (path ${q(`/${p.uuid}`)} (reference ${q(part.ref)}) (unit 1)))))`;
  });
  const wires = view.wires.map((w, i) => `(wire (pts (xy ${w.from.join(' ')}) (xy ${w.to.join(' ')})) (stroke (width 0) (type default)) (uuid ${id(`w${i}`)}))`);
  const dots = junctions(parts, view, sheet).map((j) => `(junction (at ${j.join(' ')}) (diameter 0) (color 0 0 0 0) (uuid ${id(`j${j}`)}))`);
  const label = (n: Net, at: [number, number], angle: number, justify: string, key: string) => `(label ${q(n.name)} (at ${at.join(' ')} ${angle}) ${font(` (justify ${justify})`)} (uuid ${id(`l${key}`)}))`;
  const pinAt = (c: Net['pins'][number]) => { const part = parts.find((x) => x.ref === c.part)!, pin = defOf(part.def).pins.find((x) => x.id === c.pin)!; return { at: pinPos(part, pin), pin }; };
  const labels = view.nets.flatMap((n) => {
    if (drawn) {
      const own = view.wires.filter((w) => w.net === n.name), wire = own.find((w) => w.from[1] === w.to[1]) ?? own[0];
      return [label(n, wire ? wire.from : pinAt(n.pins[0]).at, 0, 'left bottom', n.name)];
    }
    return n.pins.map((c) => {
      const { at, pin } = pinAt(c);
      if (n.pins.length === 1) return `(no_connect (at ${at.join(' ')}) (uuid ${id(`n${c.part}${c.pin}`)}))`;
      const [angle, justify] = outward[pin.dir];
      return label(n, at, angle, justify, c.part + c.pin);
    });
  });
  const sch = `(kicad_sch (version ${SCH_VERSION}) (generator "electro_simulator") (generator_version "0.1")
  (uuid ${q(p.uuid)}) (paper "A4") (title_block (title ${q(name)}))
  (lib_symbols ${defs.map((d) => symbol(d, `${LIB}:`)).join('\n  ')})
  ${[...dots, ...wires, ...labels, ...symbols].join('\n  ')}
  (sheet_instances (path "/" (page "1")))
)\n`;
  return {
    [`${name}.kicad_sch`]: sch,
    [`${name}.kicad_pro`]: `${JSON.stringify({ meta: { filename: `${name}.kicad_pro`, version: 1 }, sheets: [[p.uuid, 'Root']] }, null, 2)}\n`,
    [`${LIB}.kicad_sym`]: `(kicad_symbol_lib (version ${SCH_VERSION}) (generator "electro_simulator") (generator_version "0.1")\n  ${defs.map((d) => symbol(d, '')).join('\n  ')}\n)\n`,
    'sym-lib-table': `(sym_lib_table\n  (version 7)\n  (lib (name "${LIB}")(type "KiCad")(uri "\${KIPRJMOD}/${LIB}.kicad_sym")(options "")(descr ""))\n)\n`,
  };
}
