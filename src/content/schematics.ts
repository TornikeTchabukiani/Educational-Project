import { defOf } from '../model/library';
import { connections } from '../model/board';
import type { Project } from '../model/types';

/**
 * სქემის ნახაზები ცნობარისთვის. ერთეული ბადის ბიჯია (2.54 mm), y ქვემოთ იზრდება.
 * ელემენტი: "x,y[,rot[,m]]"; m სიმბოლოს სარკისებურად აბრუნებს. სადენები: ტეხილები, ";"-ით გამოყოფილი.
 * ტესტი ამოწმებს, რომ ნახაზის შეერთებები დაფისას ემთხვევა.
 */
export interface Drawing { parts: Record<string, string>; meters?: string[]; wires: string }
export type XY = [number, number];

const rc: Drawing = {
  parts: { V1: '0,6', SW1: '4,0', R1: '9,0,90', C1: '14,6', SW2: '20,3,270', R2: '20,8' }, meters: ['25,6'],
  wires: '0,4 0,0 2,0; 6,0 7,0; 11,0 25,0 25,4; 14,0 14,4; 20,0 20,1; 20,5 20,6; 14,8 14,12; 20,10 20,12; 25,8 25,12 0,12 0,8',
};
const divider: Drawing = { parts: { V1: '0,5', R1: '7,2', R2: '7,8' }, meters: ['13,8'], wires: '0,3 0,0 7,0; 7,4 7,6; 7,5 13,5 13,6; 13,10 0,10 0,7; 7,10 7,10' };
export const drawings: Record<string, Drawing> = {
  voltage: { parts: { V1: '0,4' }, meters: ['7,4'], wires: '0,2 0,0 7,0 7,2; 7,6 7,8 0,8 0,6' },
  current: { parts: { V1: '0,4', R1: '11,0,90', R2: '16,4' }, meters: ['5,0,90', '8,8,270'], wires: '0,2 0,0 3,0; 7,0 9,0; 13,0 16,0 16,2; 16,6 16,8 10,8; 6,8 0,8 0,6' },
  resistance: { parts: { R1: '0,2', R2: '11,2', R3: '22,2' }, meters: ['5,2', '16,2', '27,2'], wires: '0,0 5,0; 0,4 5,4; 11,0 16,0; 11,4 16,4; 22,0 27,0; 22,4 27,4' },
  ohm: { parts: { V1: '0,4', R1: '6,0,90' }, meters: ['11,4'], wires: '0,2 0,0 4,0; 8,0 11,0 11,2; 11,6 11,8 0,8 0,6' },
  power: { parts: { V1: '0,4', R1: '11,4' }, meters: ['5,0,90', '17,4'], wires: '0,2 0,0 3,0; 7,0 17,0 17,2; 11,0 11,2; 11,6 11,8; 17,6 17,8 0,8 0,6' },
  rheostat: { parts: { V1: '0,6', R1: '6,0,90', RV1: '11,4' }, meters: ['17,8'], wires: '0,4 0,0 4,0; 8,0 11,0 11,2; 13,4 17,4 17,6; 17,10 17,12 0,12 0,8' },
  series: { parts: { V1: '0,8', R1: '7,2', R2: '7,8', R3: '7,14' }, meters: ['13,2', '13,8', '13,14'], wires: '0,6 0,0 13,0; 7,4 7,6; 7,4 13,4; 7,6 13,6; 7,10 7,12; 7,10 13,10; 7,12 13,12; 13,16 0,16 0,10' },
  divider,
  parallel: { parts: { V1: '0,6', R1: '10,3', R2: '16,3', R3: '22,3' }, meters: ['10,8', '16,8', '22,8', '4,0,90'], wires: '0,4 0,0 2,0; 6,0 22,0 22,1; 10,0 10,1; 16,0 16,1; 10,5 10,6; 16,5 16,6; 22,5 22,6; 10,10 10,12; 16,10 16,12; 22,10 22,12 0,12 0,8' },
  sources: { parts: { V1: '0,9', V2: '0,3' }, meters: ['6,9', '6,3', '12,6'], wires: '0,5 0,7; 0,6 6,6; 6,5 6,7; 0,1 0,0 12,0 12,4; 6,0 6,1; 0,11 0,12 12,12 12,8; 6,11 6,12' },
  capacitor: rc, rc,
  capjoin: { parts: { V1: '0,6', R1: '6,0,90', C1: '11,3', C2: '11,9' }, meters: ['17,3', '17,9'], wires: '0,4 0,0 4,0; 8,0 17,0 17,1; 11,0 11,1; 11,5 11,7; 11,6 17,6; 17,5 17,7; 11,11 11,12; 17,11 17,12 0,12 0,8' },
  coil: { parts: { V1: '0,7', SW1: '4,0', R1: '9,0,90', L1: '14,4' }, meters: ['14,10'], wires: '0,5 0,0 2,0; 6,0 7,0; 11,0 14,0 14,2; 14,6 14,8; 14,12 14,14 0,14 0,9' },
  relay: { parts: { V1: '0,9', SW1: '6,2,270', K1: '10,9', R1: '22,6' }, meters: ['22,12'], wires: '0,7 0,0 18,0 18,15 14,15 14,12; 6,4 6,6; 6,12 6,18; 15,6 15,3 22,3 22,4; 22,8 22,10; 22,14 22,18 0,18 0,11' },
  ac: { parts: { G1: '0,4', R1: '6,4' }, meters: ['12,4', '18,4'], wires: '0,2 0,0 18,0 18,2; 6,0 6,2; 12,0 12,2; 6,6 6,8; 12,6 12,8; 18,6 18,8 0,8 0,6' },
  filter: { parts: { G1: '-2,4', R1: '10,0,90', C1: '15,4' }, meters: ['5,4', '21,4'], wires: '-2,2 -2,0 8,0; 5,0 5,2; 12,0 21,0 21,2; 15,0 15,2; 5,6 5,8; 15,6 15,8; 21,6 21,8 -2,8 -2,6' },
  photo: divider,
  thermistor: { ...divider, parts: { V1: divider.parts.V1, R1: divider.parts.R1, TH1: divider.parts.R2 } },
  speaker: { parts: { G1: '0,4', LS1: '10,4' }, meters: ['5,0,90', '16,4'], wires: '0,2 0,0 3,0; 7,0 16,0 16,2; 10,0 10,2; 10,6 10,8; 16,6 16,8 0,8 0,6' },
  microphone: { parts: { V1: '0,8', R1: '7,2', MK1: '7,9', C1: '17,6,90', R2: '22,9' }, meters: ['13,9', '28,9'], wires: '0,6 0,0 7,0; 7,4 7,7; 7,6 15,6; 13,6 13,7; 19,6 28,6 28,7; 22,6 22,7; 7,11 7,12; 13,11 13,12; 22,11 22,12; 28,11 28,12 0,12 0,10' },
  photodiode: { parts: { V1: '0,8', D1: '7,2,180', R1: '7,13' }, meters: ['7,8', '13,13'], wires: '0,6 0,0 7,0; 7,4 7,6; 7,10 7,11; 7,10 13,10 13,11; 7,15 7,16; 13,15 13,16 0,16 0,10' },
  darlington: { parts: { V1: '0,12', SW1: '4,3,270', R1: '4,8', Q1: '13,14', Q2: '19,18', D1: '20,6', R2: '20,2' }, meters: ['8,14,90', '20,10'], wires: '0,10 0,0 20,0; 4,0 4,1; 4,5 4,6; 4,10 4,14 6,14; 10,14 11,14; 14,12 20,12 20,16; 14,16 14,18 17,18; 20,20 20,22 0,22 0,14' },
  diode: { parts: { V1: '0,6', R1: '6,0,90', D1: '11,3' }, meters: ['17,3', '11,9'], wires: '0,4 0,0 4,0; 8,0 17,0 17,1; 11,0 11,1; 11,5 11,7; 11,6 17,6 17,5; 11,11 11,12 0,12 0,8' },
  rectifier: { parts: { G1: '0,4', D1: '5,0,90', C1: '10,4', R1: '16,4' }, meters: ['22,4', '28,4'], wires: '0,2 0,0 3,0; 7,0 28,0 28,2; 10,0 10,2; 16,0 16,2; 22,0 22,2; 10,6 10,8; 16,6 16,8; 22,6 22,8; 28,6 28,8 0,8 0,6' },
  led: { parts: { V1: '0,4', R1: '6,0,90', D1: '11,4' }, wires: '0,2 0,0 4,0; 8,0 11,0 11,2; 11,6 11,8 0,8 0,6' },
  transistor: { parts: { V1: '-5,11', RV1: '1,14,180,m', R1: '13,14,90', Q1: '20,14', D1: '21,6', R2: '21,2' }, meters: ['7,14,90', '21,10'], wires: '-5,9 -5,0 21,0; 1,0 1,12; 3,14 5,14; 9,14 11,14; 15,14 18,14; 1,16 1,20; 21,16 21,20 -5,20 -5,13' },
  night: { parts: { V1: '0,8', R2: '7,4', R3: '7,13', Q1: '14,10', D1: '15,6', R1: '15,2' }, wires: '0,6 0,0 15,0; 7,0 7,2; 7,6 7,11; 7,10 12,10; 7,15 7,16; 15,12 15,16 0,16 0,10' },
  delay: { parts: { V1: '0,8', SW1: '4,0', R2: '9,4', C1: '9,13', Q1: '19,10', D1: '20,6', R1: '20,2' }, meters: ['14,13'], wires: '0,6 0,0 2,0; 6,0 20,0; 9,0 9,2; 9,6 9,11; 9,10 17,10; 14,10 14,11; 9,15 9,16; 14,15 14,16; 20,12 20,16 0,16 0,10' },
  blinker: {
    parts: { V1: '-14,9', R1: '4,2', R2: '11,2', R3: '17,2', R4: '24,2', C1: '8,7,90', C2: '20,10,270', Q1: '5,14,0,m', Q2: '23,14', D1: '-4,15', D2: '29,15' }, meters: ['-9,15'],
    wires: '-14,7 -14,0 24,0; 4,4 4,12; 4,7 6,7; 10,7 17,7; 24,4 24,12; 24,10 22,10; 18,10 11,10; 11,4 11,14 7,14; 17,4 17,14 21,14; 4,10 -9,10 -9,13; -4,10 -4,13; 24,11 29,11 29,13; -9,17 -9,18; -4,17 -4,18; 4,16 4,18; 24,16 24,18; 29,17 29,18 -14,18 -14,11',
  },
};

export interface Placed { x: number; y: number; rot: number; mirror: boolean }
export function placed(s: string, turn = 0): Placed { const [x, y, rot = '0', m] = s.split(','); return { x: +x, y: +y, rot: (+rot + turn) % 360, mirror: m === 'm' }; }
/** სიმბოლოს წერტილი (mm, y ზემოთ) → ნახაზის წერტილი ბადის ბიჯებში. */
export function at(p: Placed, x: number, y: number): XY {
  let [a, b] = [(p.mirror ? -x : x) / 2.54, -y / 2.54];
  for (let r = 0; r < p.rot; r += 90) [a, b] = [b, -a];
  return [Math.round((p.x + a) * 1000) / 1000 + 0, Math.round((p.y + b) * 1000) / 1000 + 0];
}
export const lines = (d: Drawing): XY[][] => d.wires.split(';').map((s) => s.trim().split(' ').map((q) => q.split(',').map(Number) as XY)).filter((l) => l.length > 1 && l[0].join() !== l[1].join());
export const pinsOf = (project: Project, d: Drawing, flip: string[] = []) => [
  ...project.parts.flatMap((q) => defOf(q.def).pins.map((pin) => ({ key: `${q.ref}.${pin.id}`, net: { part: q.uuid, pin: pin.id }, at: at(placed(d.parts[q.ref], flip.includes(q.ref) ? 180 : 0), pin.x, pin.y) }))),
  ...project.instruments.flatMap((q, i) => (q.kind === 'meter' ? (['red', 'black'] as const).map((s) => ({ key: `M${i + 1}.${s}`, net: { hole: q[s]! }, at: at(placed(d.meters![i], flip.includes('M') ? 180 : 0), 0, s === 'red' ? 5.08 : -5.08) })) : [])),
];

const inside = (a: XY, b: XY, p: XY) => (b[0] - a[0]) * (p[1] - a[1]) === (b[1] - a[1]) * (p[0] - a[0]) && Math.min(a[0], b[0]) <= p[0] && p[0] <= Math.max(a[0], b[0]) && Math.min(a[1], b[1]) <= p[1] && p[1] <= Math.max(a[1], b[1]);
/** შეერთების წერტილები: სადაც სამი ან მეტი გამტარი ხვდება. */
export function dots(pins: XY[], wires: XY[][]): XY[] {
  const ends = [...pins, ...wires.flatMap((w) => [w[0], w[w.length - 1]])], uniq = [...new Map(ends.map((p) => [p.join(), p])).values()];
  return uniq.filter((p) => pins.filter((q) => q.join() === p.join()).length + wires.reduce((s, w) => { let n = 0; const e = w[0].join() === p.join() || w[w.length - 1].join() === p.join(); for (let i = 1; i < w.length; i++) if (inside(w[i - 1], w[i], p)) { n = e ? 1 : 2; break; } return s + n; }, 0) >= 3);
}
/** ნახაზიდან წაკითხული შეერთებები, დაფისასთან შესადარებლად. ორივე სია ერთნაირი სახითაა დალაგებული. */
export function compareDrawing(project: Project, d: Drawing, flip: string[] = []): { drawing: string[]; board: string[] } {
  const pins = pinsOf(project, d, flip), wires = lines(d), group = new Map<string, string>(pins.map((p) => [p.key, p.key]));
  const root = (k: string): string => (group.get(k) === k ? k : root(group.get(k)!));
  const items = [...pins.map((p) => ({ key: p.key, segs: [[p.at, p.at]] as [XY, XY][], ends: [p.at] })), ...wires.map((w, i) => { group.set(`w${i}`, `w${i}`); return { key: `w${i}`, segs: w.slice(1).map((q, k) => [w[k], q] as [XY, XY]), ends: [w[0], w[w.length - 1]] }; })];
  for (const a of items) for (const b of items) if (a !== b && a.ends.some((p) => b.segs.some(([s, e]) => inside(s, e, p)))) group.set(root(a.key), root(b.key));
  const con = connections(project), collect = (net: (p: (typeof pins)[number]) => string) => { const m = new Map<string, string[]>(); for (const p of pins) { const k = net(p); m.set(k, [...(m.get(k) ?? []), p.key]); } return [...m.values()].map((l) => l.sort().join(' ')).sort(); };
  return { drawing: collect((p) => root(p.key)), board: collect((p) => ('hole' in p.net ? con.netOfHole(p.net.hole) : con.netOfPin(p.net.part, p.net.pin))) };
}
