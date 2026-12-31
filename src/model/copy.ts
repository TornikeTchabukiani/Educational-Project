import { defOf } from './library';
import { sheetOf } from './sheet';
import type { Part, Project, SchematicView } from './types';
import { newId } from './uuid';

export function nextRef(p: Project, prefix: string) { let n = 1; while (p.parts.some((q) => q.ref === `${prefix}${n}`)) n++; return `${prefix}${n}`; }
/** რა გადადის ასლში: მნიშვნელობები, ჩამრთველის მდგომარეობა, SPICE-ის მოდელი და მიკროკონტროლერის პროგრამა. */
export type Like = Pick<Part, 'params' | 'control' | 'model' | 'program' | 'plot'>;
export const likeOf = (q: Part): Like => ({ params: { ...q.params }, ...(q.control !== undefined && defOf(q.def).control?.kind !== 'hold' ? { control: q.control } : {}), ...(q.model ? { model: q.model } : {}), ...(q.program ? { program: q.program } : {}), ...(q.plot ? { plot: q.plot } : {}) });
/** სქემის მონიშნული ნაწილი. */
export interface Clip extends SchematicView { parts: Part[] }
export function clipOf(p: Project, ids: ReadonlySet<string>): Clip {
  const v = sheetOf(p), has = (q: { uuid: string }) => ids.has(q.uuid); return { parts: p.parts.filter((q) => q.sch && has(q)), wires: v.wires.filter(has), grounds: v.grounds.filter(has), labels: v.labels.filter(has) };
}
export const isEmpty = (c: Clip) => !c.parts.length && !c.wires.length && !c.grounds.length && !c.labels.length;
/** ასლი სქემაზე: ახალი ნომრებით, საწყისიდან dx, dy უჯრით დაშორებით. */
export function paste(p: Project, c: Clip, dx: number, dy: number): { project: Project; ids: string[] } {
  const ids: string[] = [], id = () => { const n = newId(); ids.push(n); return n; }, v = sheetOf(p); let next: Project = { ...p, parts: [...p.parts] };
  for (const q of c.parts) next = { ...next, parts: [...next.parts, { uuid: id(), ref: nextRef(next, defOf(q.def).refPrefix), def: q.def, ...likeOf(q), board: {}, sch: { ...q.sch!, x: q.sch!.x + dx, y: q.sch!.y + dy } }] };
  const wires = c.wires.map((w) => ({ ...w, uuid: id(), from: [w.from[0] + dx, w.from[1] + dy] as typeof w.from, to: [w.to[0] + dx, w.to[1] + dy] as typeof w.to })), move = <T extends { x: number; y: number }>(q: T): T => ({ ...q, uuid: id(), x: q.x + dx, y: q.y + dy });
  return { project: { ...next, schematic: { wires: [...v.wires, ...wires], grounds: [...v.grounds, ...c.grounds.map(move)], labels: [...v.labels, ...c.labels.map(move)] } }, ids };
}
