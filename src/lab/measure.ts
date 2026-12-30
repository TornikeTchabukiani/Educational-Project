import { working } from './kit';
import { beam, beamPath } from './devices';
import { bAt, magnetics, nearestSource } from './magnet';
import type { Motion } from './motion';
import { armReading, restAngle, sense, type Solved } from './physics';
import type { LabItem, LabProject, Row } from './types';
import { isRig, paramOf, rigs } from './rigs';

/** ორი პარალელური ლითონის ფირფიტა: მანძილი, ძაბვა და მუხტი. */
export function platePair(p: LabProject, solved: Solved, item: LabItem) {
  const other = p.items.find((q) => q.def === 'metal' && q !== item && Math.abs((q.rot - item.rot) % 180) < 1); if (!other) return undefined; const a = (item.rot * Math.PI) / 180, d = Math.abs((other.x - item.x) * -Math.sin(a) + (other.z - item.z) * Math.cos(a)), side = Math.abs((other.x - item.x) * Math.cos(a) + (other.z - item.z) * Math.sin(a)); if (d > 20 || side > 6) return undefined;
  return { other, d, u: Math.abs((solved.volts.get(item.uuid) ?? 0) - (solved.volts.get(other.uuid) ?? 0)) / 1000, q: (Math.abs(item.q) + Math.abs(other.q)) / 2, pair: item.q * other.q < 0 && Math.abs(Math.abs(item.q) - Math.abs(other.q)) < 0.6 };
}
/** რას ჩაწერს რვეულში ღილაკი „გაზომვის ჩაწერა“; undefined, თუ გაზომვა ახლა შეუძლებელია. */
export function measure(p: LabProject, solved: Solved, m: Motion, item: LabItem): Row | undefined {
  if (item.kit && !working(item)) return undefined;
  if (item.def === 'balance') { const a = m.arms[item.uuid], r = armReading(item, a?.angle ?? restAngle); return Math.abs(a?.speed ?? 0) < 0.004 && !r.contact ? { kind: 'balance', values: [Number(r.r.toFixed(2)), Number(r.force.toFixed(3)), Math.round(Math.abs(item.q * (item.q2 ?? 0)))] } : undefined; }
  if (item.def === 'sensor') { const s = sense(p, solved.sources, item); return s.r === undefined ? undefined : { kind: 'sensor', values: [Number(s.r.toFixed(1)), Number(s.e.toFixed(1)), Number(Math.abs(s.v).toFixed(2))] }; }
  if (item.def === 'metal') { const k = platePair(p, solved, item); return k?.pair ? { kind: 'plates', values: [Number(k.d.toFixed(1)), Number(k.u.toFixed(2)), Math.round(k.q)] } : undefined; }
  if (item.def === 'beam') { const b = beam(item); return beamPath(item).closed ? { kind: 'beam', values: [b.u, Number((b.b * 1000).toFixed(3)), Number(b.r.toFixed(1))] } : undefined; }
  if (item.def === 'hall') { const near = nearestSource(item, p.items), b = Math.hypot(...bAt(magnetics(p.items), item.x / 100, item.z / 100)); return near && { kind: 'hall', values: [Number(near.r.toFixed(1)), Number((b * 1e6).toPrecision(3)), near.item.def === 'wire' ? 1 : 0] }; }
  if (isRig(item.def)) { const r = rigs[item.def]; return r.row?.(paramOf(r, item), m.rigs[item.uuid] ?? r.init); }
  return undefined;
}
