import { stripOf } from './board';
import { at, inside, type Placed, type XY } from './geometry';
import { defOf, isSource } from './library';
import type { Instrument, Net, Part, Project } from './types';

class Union {
  private parent = new Map<string, string>();
  find(x: string): string { const q = this.parent.get(x); if (q === undefined || q === x) return x; const r = this.find(q); this.parent.set(x, r); return r; }
  join(a: string, b: string) { this.parent.set(this.find(a), this.find(b)); }
}

/** netOfHole: დაფაზე ხვრელის სახელს იღებს, სქემაზე კი წერტილს "@x,y". */
export interface Connections { nets: Net[]; netOfPin(uuid: string, pin: string): string; netOfHole(hole: string): string }

export const spot = (p: XY) => `@${p[0]},${p[1]}`;
export const spotAt = (s: string): XY => s.slice(1).split(',').map(Number) as XY;
export const isSpot = (s: unknown): s is string => typeof s === 'string' && /^@-?\d{1,4},-?\d{1,4}$/.test(s);
export const pinAt = (part: Part, pin: string): XY => { const d = defOf(part.def).pins.find((q) => q.id === pin)!; return at(part.sch!, d.x, d.y); };
/** ხელსაწყოს სიმბოლოს ფეხები: ჯერ წითელი, შემდეგ შავი. */
export const meterPins = (p: Placed): [XY, XY] => [at(p, 0, 5.08), at(p, 0, -5.08)];

export const onBoard = (q: Part) => Object.keys(q.board).length > 0;
/** მხოლოდ ის, რაც დაფაზეა. */
export const boardView = (p: Project): Project => ({ ...p, source: 'board', parts: p.parts.filter(onBoard), instruments: p.instruments.filter((q) => q.kind === 'scope' || q.red || q.black || !q.sch) });
/** მხოლოდ ის, რაც სქემაზეა; ხელსაწყოს შუპები მის ფეხებზე გადადის. */
export const sheetView = (p: Project): Project => ({
  ...p, source: 'schematic', parts: p.parts.filter((q) => q.sch),
  instruments: p.instruments.flatMap((q): Instrument[] => {
    if (q.kind === 'scope') return [{ ...q, channels: q.channels.map((c) => ({ ...c, red: c.sred, black: c.sblack })) }];
    if (!q.sch) return [];
    const [red, black] = meterPins(q.sch); return [{ ...q, red: spot(red), black: spot(black) }];
  }),
});
/** ხედი, რომელიც ითვლება და ირთვება. */
export const activeView = (p: Project) => (p.source === 'schematic' ? sheetView(p) : boardView(p));

function finish(p: Project, u: Union, names: Map<string, string>, rootOf: (q: Part, pin: string) => string, netOfHole: (h: string) => string): Connections {
  const nets = new Map<string, Net>(); let n = 1; const taken = new Set(names.values());
  for (const q of p.parts) for (const pin of defOf(q.def).pins) {
    const root = u.find(rootOf(q, pin.id));
    if (!names.has(root)) { while (taken.has(`N${n}`)) n++; names.set(root, `N${n++}`); }
    const name = names.get(root)!;
    if (!nets.has(name)) nets.set(name, { name, pins: [] });
    nets.get(name)!.pins.push({ part: q.ref, pin: pin.id });
  }
  const map = new Map(p.parts.map((q) => [q.uuid, q]));
  return { nets: [...nets.values()], netOfHole, netOfPin: (id, pin) => names.get(u.find(rootOf(map.get(id)!, pin)))! };
}
const mainSource = (parts: Part[]) => parts.find((q) => q.def === 'supply') ?? parts.find((q) => isSource(q.def));

/** შეერთებები დაფიდან: ხვრელების ზოლები და სადენები. კვების მინუსი GND-ია. */
function boardConnections(all: Project): Connections {
  const p = all.parts.every(onBoard) ? all : { ...all, parts: all.parts.filter(onBoard) };
  const u = new Union(), names = new Map<string, string>();
  for (const j of p.jumpers) u.join(stripOf(j.from), stripOf(j.to));
  for (const q of p.parts) for (const list of Object.values(q.board)) for (const h of list.slice(1)) u.join(stripOf(h), stripOf(list[0]));
  const supply = mainSource(p.parts);
  if (supply) { names.set(u.find(stripOf(supply.board['-'][0])), 'GND'); const plus = u.find(stripOf(supply.board['+'][0])); if (!names.has(plus)) names.set(plus, 'VCC'); }
  return finish(p, u, names, (q, pin) => stripOf(q.board[pin][0]), (h) => names.get(u.find(stripOf(h))) ?? `H${u.find(stripOf(h))}`);
}

export const isGround = (text: string) => /^(gnd|0|მიწა)$/i.test(text.trim());
/** შეერთებები სქემიდან. გადაკვეთილი სადენები არ ერთდება; სადენის ბოლო სხვის შუაში კი ერთდება. */
function sheetConnections(all: Project): Connections {
  const p = { ...all, parts: all.parts.filter((q) => q.sch) }, view = p.schematic ?? { wires: [], grounds: [], labels: [] };
  const u = new Union(), names = new Map<string, string>(), key = (q: XY) => q.join();
  const probes = p.instruments.flatMap((q) => (q.kind === 'meter' ? (q.sch ? meterPins(q.sch) : []) : []));
  const points = new Map<string, XY>([...p.parts.flatMap((q) => defOf(q.def).pins.map((d) => pinAt(q, d.id))), ...probes, ...view.wires.flatMap((w) => [w.from, w.to]), ...view.grounds.map((g): XY => [g.x, g.y]), ...view.labels.map((l): XY => [l.x, l.y])].map((q) => [key(q), q]));
  for (const w of view.wires) { u.join(key(w.from), key(w.to)); for (const q of points.values()) if (inside(w.from, w.to, q)) u.join(key(q), key(w.from)); }
  const first = new Map<string, string>();
  const tie = (id: string, q: XY) => { if (first.has(id)) u.join(key(q), first.get(id)!); else first.set(id, key(q)); };
  for (const g of view.grounds) tie('GND', [g.x, g.y]);
  for (const l of view.labels) tie(isGround(l.text) ? 'GND' : `=${l.text.toLowerCase()}`, [l.x, l.y]);
  const supply = mainSource(p.parts);
  // მიწის სიმბოლოს გარეშე ათვლა კვების მინუსიდან იწყება
  if (first.has('GND')) names.set(u.find(first.get('GND')!), 'GND'); else if (supply) names.set(u.find(key(pinAt(supply, '-'))), 'GND');
  for (const l of view.labels) { const r = u.find(key([l.x, l.y])); if (!names.has(r)) names.set(r, l.text); }
  if (supply) { const plus = u.find(key(pinAt(supply, '+'))); if (!names.has(plus) && ![...names.values()].includes('VCC')) names.set(plus, 'VCC'); }
  const netOfHole = (h: string) => {
    const q = spotAt(h), on = points.has(key(q)) ? q : view.wires.find((w) => inside(w.from, w.to, q))?.from ?? q, root = u.find(key(on));
    return names.get(root) ?? `H${root}`;
  };
  return finish(p, u, names, (q, pin) => key(pinAt(q, pin)), netOfHole);
}
export const connections = (p: Project): Connections => (p.source === 'schematic' ? sheetConnections(p) : boardConnections(p));

/** ფეხები, რომლებიც სქემაზე ჯერ არაფერთან არის მიერთებული. */
export function loosePins(p: Project): XY[] {
  const view = p.schematic, count = new Map<string, number>(), pins: XY[] = [];
  const add = (q: XY) => count.set(q.join(), (count.get(q.join()) ?? 0) + 1);
  for (const q of p.parts) if (q.sch) for (const d of defOf(q.def).pins) { const s = pinAt(q, d.id); pins.push(s); add(s); }
  for (const q of p.instruments) if (q.kind === 'meter' && q.sch) for (const s of meterPins(q.sch)) { pins.push(s); add(s); }
  for (const g of view?.grounds ?? []) add([g.x, g.y]);
  for (const l of view?.labels ?? []) add([l.x, l.y]);
  return pins.filter((q) => count.get(q.join()) === 1 && !view?.wires.some((w) => inside(w.from, w.to, q)));
}

export interface BoardIssue { kind: 'open' | 'short'; text: string }
/** ადარებს დაფას სქემას, როცა პროექტს ორივე აქვს. */
export function compareBoard(p: Project): BoardIssue[] {
  if (!p.schematic) return [];
  const board = new Map(connections(boardView(p)).nets.flatMap((n) => n.pins.map((c) => [`${c.part}.${c.pin}`, n.name])));
  const issues: BoardIssue[] = [], seen = new Map<string, string>();
  for (const net of connections(sheetView(p)).nets) {
    const groups = new Map<string | undefined, string[]>();
    for (const c of net.pins) { const k = `${c.part}.${c.pin}`, g = board.get(k); groups.set(g, [...(groups.get(g) ?? []), k]); }
    if (groups.size > 1) {
      const lone = [...groups.values()].sort((a, b) => a.length - b.length)[0];
      issues.push({ kind: 'open', text: `კვანძი ${net.name} გაწყვეტილია: ${lone.map((k) => k.replace(/\.(.+)$/, ' ($1)')).join(', ')} დანარჩენებთან არ არის შეერთებული.` });
    }
    for (const g of groups.keys()) if (g !== undefined) {
      const other = seen.get(g);
      if (other && other !== net.name) issues.push({ kind: 'short', text: `დაფაზე ერთმანეთთან შეერთებულია სხვადასხვა კვანძი: ${other} და ${net.name}.` });
      seen.set(g, net.name);
    }
  }
  return issues;
}
