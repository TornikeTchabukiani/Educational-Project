import type { El, Instrument, Meter, Part, Project, Reading, Wave } from '../model/types';
import { connections, type Connections } from '../model/connect';
import { defOf, isSource, polesOf } from '../model/library';
import { stripOf } from '../model/board';
import { spiceLogic } from '../model/logic';
import { elementsIn, ideal } from '../model/real';
import { spiceFilament } from './filament';
import { IDLE, type Circuit, type Placed } from './circuit';

const NODES = { R: ['a', 'b'], F: ['a', 'b'], C: ['a', 'b'], L: ['a', 'b'], V: ['a', 'b'], D: ['a', 'b'], Q: ['c', 'b', 'e'], M: ['d', 'g', 's'], U: ['p', 'n', 'vp', 'vn', 'o'] } as const;
/** ელემენტის ფეხები: [სახელი ელემენტში, კომპონენტის კონტაქტი]. */
export const termsOf = (e: El): [string, string][] => (e.k === 'G' ? e.logic.nodes.map((n) => [n, n]) : NODES[e.k].map((t) => [t, (e as unknown as Record<string, string>)[t]]));
export const nodeName = (net: string) => (net === 'GND' ? '0' : net);

export interface BuildOptions { broken?: ReadonlySet<string>; instruments?: Instrument[]; withoutSupply?: boolean; /** რელეს ღუზის მდგომარეობა. */ relays?: ReadonlyMap<string, number>; /** ელემენტების დარჩენილი მუხტი, %. */ charge?: ReadonlyMap<string, number> }

const stateOf = (part: Part, o: BuildOptions) => ({ relay: o.relays?.get(part.uuid), broken: o.broken?.has(part.uuid), charge: o.charge?.get(part.uuid) });
/** დაფის კონტაქტები: ყოველი ზოლი ცალკე კვანძია, სადენი კი ორი კონტაქტისა და მავთულის წინაღობა. */
function split(p: Project, con: Connections): Connections {
  // ათვლის კვანძში ერთი ზოლი უნდა დარჩეს: ის, რომელშიც კვების მინუსია
  const zero = p.parts.flatMap((q) => { const pole = polesOf(q); return pole ? [stripOf(q.board[pole[1]][0])] : q.def === 'nano' ? [stripOf(q.board.GND[0])] : []; }).find((s) => con.netOfHole(s0(p, s)) === 'GND');
  // კომპონენტის ორმაგი ფეხი (ღილაკი) თავის ზოლებს შიგნიდან აერთებს
  const twin = new Map<string, string>(); for (const q of p.parts) for (const l of Object.values(q.board)) for (const h of l.slice(1)) twin.set(stripOf(h), stripOf(l[0]));
  const name = (hole: string) => { const s = twin.get(stripOf(hole)) ?? stripOf(hole); return s === zero ? 'GND' : `${con.netOfHole(hole)}~${s}`; };
  return { nets: con.nets, netOfHole: name, netOfPin: (id, pin) => name(p.parts.find((q) => q.uuid === id)!.board[pin][0]) };
}
const s0 = (p: Project, strip: string) => p.parts.flatMap((q) => Object.values(q.board).flat()).find((h) => stripOf(h) === strip)!;
/** სადენის წინაღობა 10 სანტიმეტრზე, Ω. */
const WIRE = 0.01;

/** შეერთებები იმ სახელებით, რომლებსაც გამოთვლა იყენებს. */
export const wiring = (p: Project): Connections => (p.source === 'board' && (p.conditions ?? ideal).contact ? split(p, connections(p)) : connections(p));

/** პროექტი → ელემენტები გლობალური კვანძებით. ხელსაწყოებიც ნამდვილი დატვირთვაა. */
export function build(p: Project, o: BuildOptions = {}): { els: Placed[]; con: Connections } {
  const c = p.conditions ?? ideal, rc = p.source === 'board' ? c.contact : 0, con = wiring(p);
  const els: Placed[] = [];
  if (rc) for (const j of p.jumpers) { const node = { a: nodeName(con.netOfHole(j.from)), b: nodeName(con.netOfHole(j.to)) }; if (node.a !== node.b) els.push({ k: 'R', a: 'a', b: 'b', r: 2 * rc + WIRE, key: j.uuid, node }); }
  for (const part of p.parts) {
    if (o.withoutSupply && isSource(part.def)) continue;
    const list = elementsIn(o.withoutSupply && part.def === 'nano' ? { ...part, control: 0 } : part, c, stateOf(part, o)), uses = new Map<string, number>(); for (const e of list) for (const [, name] of termsOf(e)) uses.set(name, (uses.get(name) ?? 0) + 1);
    // ფეხის კონტაქტი: უმეტესად ელემენტის საკუთარ წინაღობას ემატება, სხვაგან კი ცალკე კვანძი სჭირდება
    const inner = new Set<string>(), quiet = new Set(list.flatMap((e) => (e.k === 'G' ? e.logic.senses.flatMap((s) => [s.a, s.b]).filter((n) => !e.logic.drives.some((d) => d.pin === n) && !e.logic.ties.some((t) => t.a === n || t.b === n) && n !== e.logic.vp && n !== e.logic.vn) : e.k === 'U' ? [e.p, e.n] : e.k === 'M' ? [e.g] : []).filter((n) => uses.get(n) === 1)));
    const serial = (e: El, name: string) => uses.get(name) === 1 && (e.k === 'R' || e.k === 'V' || e.k === 'C' || e.k === 'L');
    list.forEach((e0, i) => {
      let more = 0;
      const node = Object.fromEntries(termsOf(e0).map(([t, name]) => {
        if (name.startsWith('_')) return [t, `${part.uuid}${name}`]; const net = nodeName(con.netOfPin(part.uuid, name));
        if (!rc || quiet.has(name)) return [t, net]; if (serial(e0, name)) { more += rc; return [t, net]; }
        const own = `${part.uuid}^${name}`; if (!inner.has(name)) { inner.add(name); els.push({ k: 'R', a: 'a', b: 'b', r: rc, key: `${own}`, node: { a: net, b: own } }); } return [t, own];
      })), e = !more ? e0 : e0.k === 'C' ? { ...e0, esr: e0.esr + more } : e0.k === 'L' ? { ...e0, dcr: e0.dcr + more } : e0.k === 'R' || e0.k === 'V' ? { ...e0, r: e0.r + more } : e0;
      els.push({ ...e, key: `${part.uuid}:${i}`, node } as Placed);
    });
  }
  const between = (key: string, red: string | undefined, black: string | undefined, e: { k: 'R'; r: number } | { k: 'V'; v: number; r: number }) => {
    if (!red || !black) return;
    const node = { a: nodeName(con.netOfHole(red)), b: nodeName(con.netOfHole(black)) };
    if (node.a !== node.b) els.push({ ...e, a: 'a', b: 'b', key, node } as Placed);
  };
  // ვოლტმეტრი და ოსცილოსკოპი 10 MΩ-ია, სპექტრის ანალიზატორი 1 MΩ, ამპერმეტრი 0.1 Ω, ომმეტრი კი სუსტ სასინჯ დენს აწვდის
  for (const q of o.instruments ?? []) {
    if (q.kind === 'meter') between(q.uuid, q.red, q.black, q.mode === 'R' ? { k: 'V', v: 0.3, r: 1000 } : { k: 'R', r: q.mode[0] === 'V' ? 1e7 : 0.1 });
    else if (q.kind === 'spectrum') between(q.uuid, q.red, q.black, { k: 'R', r: 1e6 });
    else if (q.kind === 'logic') for (const c of q.channels) between(c.id, c.red, q.black, { k: 'R', r: 1e6 });
    else if (q.kind === 'scope') for (const c of q.channels) if (c.source === 'V') between(c.id, c.red, c.black, { k: 'R', r: 1e7 });
  }
  return { els, con };
}

/** რომელი კვანძებიდან და ელემენტებიდან იკითხება კომპონენტი. წრედის აწყობამდე არ იცვლება, ამიტომ ერთხელ ითვლება. */
export interface Plan { pins: [id: string, node: string][]; terms: [key: string, names: string[]][] }
export function planOf(con: Connections, part: Part, broken = false): Plan {
  const pins = defOf(part.def).pins.map((q): [string, string] => [q.id, nodeName(con.netOfPin(part.uuid, q.id))]), own = new Set(pins.map((q) => q[0]));
  // დენების რიგი მხოლოდ ელემენტების შემადგენლობაზეა დამოკიდებული და არა მნიშვნელობებზე
  return { pins, terms: elementsIn(part, ideal, { broken }).map((e, k): [string, string[]] => [`${part.uuid}:${k}`, termsOf(e).map(([, name]) => (own.has(name) ? name : ''))]) };
}
export function readPlan(c: Circuit, plan: Plan): Reading {
  const v: Reading['v'] = {}, i: Reading['i'] = {}; let power = 0;
  for (const [id, node] of plan.pins) { v[id] = c.voltage(node); i[id] = 0; }
  for (const [key, names] of plan.terms) { const cur = c.current(key); for (let n = 0; n < names.length; n++) if (names[n]) i[names[n]] += cur[n] ?? 0; }
  for (const [id] of plan.pins) power += v[id] * i[id];
  return { v, i, power };
}
export const readPart = (c: Circuit, con: Connections, part: Part, broken = false): Reading => readPlan(c, planOf(con, part, broken));
export function readVoltage(c: Circuit, con: Connections, red?: string, black?: string): number | undefined {
  return red && black ? c.voltage(nodeName(con.netOfHole(red))) - c.voltage(nodeName(con.netOfHole(black))) : undefined;
}
export function readMeter(c: Circuit, con: Connections, m: Meter): number | undefined {
  if (!m.red || !m.black || m.mode === 'R') return undefined;
  if (m.mode[0] === 'V') return readVoltage(c, con, m.red, m.black);
  return con.netOfHole(m.red) === con.netOfHole(m.black) ? 0 : c.current(m.uuid)[0] ?? 0;
}

export const spiceWave = (v: number, w: Wave) => {
  if (w.shape === 0) return `SIN(${v} ${w.amp} ${w.f})`;
  const T = 1 / w.f, lo = v - w.amp, hi = v + w.amp;
  return w.shape === 1 ? `PULSE(${hi} ${lo} ${T * w.duty} ${T / 1e5} ${T / 1e5} ${T * (1 - w.duty) - T / 5e4} ${T})` : `PULSE(${lo} ${hi} 0 ${T * w.duty} ${T * (1 - w.duty) * 0.9999} ${T / 1e5} ${T})`;
};
/** U ელემენტი SPICE-ის ენაზე: b შიდა კვანძია. */
export const spiceAmp = (id: string, b: string, [p, n, vp, vn, o]: string[], e: { gain: number; hi: number; lo: number; r: number }) => {
  const w = `(V(${vp})-V(${vn})-${e.hi + e.lo})/2`, h = `((${w}+sqrt((${w})*(${w})+1e-4))/2)`, i = `(V(${b})-V(${o}))/${e.r}`, q = `sqrt((${i})*(${i})+${IDLE * IDLE})`;
  return [`B${id}_e ${b} 0 V = V(${vn})+${e.lo}+${h}*(1+tanh(${e.gain}*(V(${p})-V(${n}))/${h}))`, `B${id}_u ${vp} ${o} I = (${i}+${q})/2`, `B${id}_d ${o} ${vn} I = (${q}-(${i}))/2`];
};
/** იგივე წრედი SPICE-ის ენაზე; ტესტებში ორ ძრავას ერთმანეთს ვადარებთ. */
export function toSpice(els: Placed[], analysis: string[], temp = 27): string {
  const ids = new Map<string, string>([['0', '0']]);
  const n = (x: string) => { if (!ids.has(x)) ids.set(x, `n${ids.size}`); return ids.get(x)!; };
  const lines = ['* electro-project', `.temp ${temp}`], own = ` TNOM=${temp}`;
  els.forEach((e, i) => {
    const N = e.node;
    if (e.k === 'R') lines.push(`R${i} ${n(N.a)} ${n(N.b)} ${e.r}`);
    if (e.k === 'F') lines.push(...spiceFilament(`F${i}`, n(N.a), n(N.b), e));
    if (e.k === 'V' && e.lim === undefined) lines.push(`V${i} x${i} ${n(N.b)} ${e.wave ? `DC ${e.v} ${spiceWave(e.v, e.wave)}` : `DC ${e.v}`}`, `Rs${i} x${i} ${n(N.a)} ${e.r}`);
    if (e.k === 'V' && e.lim !== undefined) lines.push(`B${i} ${n(N.b)} ${n(N.a)} I = min((${e.v} - V(${n(N.a)},${n(N.b)}))/${e.r}, ${e.lim})`);
    if (e.k === 'C') lines.push(`C${i} ${n(N.a)} x${i} ${e.c} IC=0`, `Rs${i} x${i} ${n(N.b)} ${e.esr}`);
    if (e.k === 'L') lines.push(`L${i} ${n(N.a)} x${i} ${e.l} IC=0`, `Rs${i} x${i} ${n(N.b)} ${e.dcr}`);
    if (e.k === 'D') lines.push(`D${i} ${n(N.a)} ${n(N.b)} MD${i}`, `.model MD${i} D(IS=${e.is} N=${e.n}${own})`);
    if (e.k === 'Q') lines.push(`Q${i} ${n(N.c)} ${n(N.b)} ${n(N.e)} MQ${i}`, `.model MQ${i} ${e.pnp ? 'PNP' : 'NPN'}(IS=${e.is} BF=${e.bf} BR=${e.br} VAF=${e.vaf}${own})`);
    if (e.k === 'M' && e.vto < 0) lines.push(`J${i} ${n(N.d)} ${n(N.g)} ${n(N.s)} MJ${i}`, `.model MJ${i} NJF(VTO=${e.vto} BETA=${e.kp / 2} LAMBDA=${e.lambda} IS=1e-30${own})`);
    else if (e.k === 'M') lines.push(`M${i} ${n(N.d)} ${n(N.g)} ${n(N.s)} ${n(N.s)} MM${i} W=100u L=100u`, `.model MM${i} NMOS(LEVEL=1 VTO=${e.vto} KP=${e.kp} LAMBDA=${e.lambda} IS=1e-20${own})`);
    if (e.k === 'G') lines.push(...spiceLogic(`g${i}`, e.logic, (q) => n(N[q])));
    if (e.k === 'U') lines.push(...spiceAmp(String(i), `x${i}`, [N.p, N.n, N.vp, N.vn, N.o].map(n), e));
  });
  return [...lines, ...analysis, '.end', `* ${JSON.stringify([...ids])}`].join('\n');
}
