import type { Instrument, Meter, Part, Project, Reading, Wave } from '../model/types';
import { connections, type Connections } from '../model/connect';
import { defOf, elementsOf, isSource } from '../model/library';
import { IDLE, type Circuit, type Placed } from './circuit';

const NODES = { R: ['a', 'b'], C: ['a', 'b'], L: ['a', 'b'], V: ['a', 'b'], D: ['a', 'b'], Q: ['c', 'b', 'e'], M: ['d', 'g', 's'], U: ['p', 'n', 'vp', 'vn', 'o'] } as const;
export const nodeName = (net: string) => (net === 'GND' ? '0' : net);

export interface BuildOptions { broken?: ReadonlySet<string>; instruments?: Instrument[]; withoutSupply?: boolean; /** რელეს ღუზის მდგომარეობა. */ relays?: ReadonlyMap<string, number> }

/** პროექტი → ელემენტები გლობალური კვანძებით. ხელსაწყოებიც ნამდვილი დატვირთვაა. */
export function build(p: Project, o: BuildOptions = {}): { els: Placed[]; con: Connections } {
  const con = connections(p);
  const els: Placed[] = [];
  for (const part of p.parts) {
    if (o.withoutSupply && isSource(part.def)) continue;
    elementsOf(part.def, part.params, o.relays?.get(part.uuid) ?? part.control, o.broken?.has(part.uuid)).forEach((e, i) => {
      const node = Object.fromEntries(NODES[e.k].map((t) => {
        const name = (e as unknown as Record<string, string>)[t];
        return [t, name.startsWith('_') ? `${part.uuid}${name}` : nodeName(con.netOfPin(part.uuid, name))];
      }));
      els.push({ ...e, key: `${part.uuid}:${i}`, node } as Placed);
    });
  }
  const between = (key: string, red: string | undefined, black: string | undefined, e: { k: 'R'; r: number } | { k: 'V'; v: number; r: number }) => {
    if (!red || !black) return;
    const node = { a: nodeName(con.netOfHole(red)), b: nodeName(con.netOfHole(black)) };
    if (node.a !== node.b) els.push({ ...e, a: 'a', b: 'b', key, node } as Placed);
  };
  // ვოლტმეტრი და ოსცილოსკოპი 10 MΩ-ია, ამპერმეტრი 0.1 Ω, ომმეტრი კი სუსტ სასინჯ დენს აწვდის
  for (const q of o.instruments ?? []) {
    if (q.kind === 'meter') between(q.uuid, q.red, q.black, q.mode === 'R' ? { k: 'V', v: 0.3, r: 1000 } : { k: 'R', r: q.mode[0] === 'V' ? 1e7 : 0.1 });
    else for (const c of q.channels) if (c.source === 'V') between(c.id, c.red, c.black, { k: 'R', r: 1e7 });
  }
  return { els, con };
}

export function readPart(c: Circuit, con: Connections, part: Part, broken = false, relay?: number): Reading {
  const def = defOf(part.def), v: Reading['v'] = {}, i: Reading['i'] = {};
  for (const pin of def.pins) { v[pin.id] = c.voltage(nodeName(con.netOfPin(part.uuid, pin.id))); i[pin.id] = 0; }
  elementsOf(part.def, part.params, relay ?? part.control, broken).forEach((e, k) => {
    const cur = c.current(`${part.uuid}:${k}`);
    NODES[e.k].forEach((t, n) => { const name = (e as unknown as Record<string, string>)[t]; if (name in i) i[name] += cur[n] ?? 0; });
  });
  return { v, i, power: def.pins.reduce((s, pin) => s + v[pin.id] * i[pin.id], 0) };
}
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
export function toSpice(els: Placed[], analysis: string[]): string {
  const ids = new Map<string, string>([['0', '0']]);
  const n = (x: string) => { if (!ids.has(x)) ids.set(x, `n${ids.size}`); return ids.get(x)!; };
  const lines = ['* electro-project'];
  els.forEach((e, i) => {
    const N = e.node;
    if (e.k === 'R') lines.push(`R${i} ${n(N.a)} ${n(N.b)} ${e.r}`);
    if (e.k === 'V' && e.lim === undefined) lines.push(`V${i} x${i} ${n(N.b)} ${e.wave ? `DC ${e.v} ${spiceWave(e.v, e.wave)}` : `DC ${e.v}`}`, `Rs${i} x${i} ${n(N.a)} ${e.r}`);
    if (e.k === 'V' && e.lim !== undefined) lines.push(`B${i} ${n(N.b)} ${n(N.a)} I = min((${e.v} - V(${n(N.a)},${n(N.b)}))/${e.r}, ${e.lim})`);
    if (e.k === 'C') lines.push(`C${i} ${n(N.a)} x${i} ${e.c} IC=0`, `Rs${i} x${i} ${n(N.b)} ${e.esr}`);
    if (e.k === 'L') lines.push(`L${i} ${n(N.a)} x${i} ${e.l} IC=0`, `Rs${i} x${i} ${n(N.b)} ${e.dcr}`);
    if (e.k === 'D') lines.push(`D${i} ${n(N.a)} ${n(N.b)} MD${i}`, `.model MD${i} D(IS=${e.is} N=${e.n})`);
    if (e.k === 'Q') lines.push(`Q${i} ${n(N.c)} ${n(N.b)} ${n(N.e)} MQ${i}`, `.model MQ${i} ${e.pnp ? 'PNP' : 'NPN'}(IS=${e.is} BF=${e.bf} BR=${e.br} VAF=${e.vaf})`);
    if (e.k === 'M' && e.vto < 0) lines.push(`J${i} ${n(N.d)} ${n(N.g)} ${n(N.s)} MJ${i}`, `.model MJ${i} NJF(VTO=${e.vto} BETA=${e.kp / 2} LAMBDA=${e.lambda} IS=1e-30)`);
    else if (e.k === 'M') lines.push(`M${i} ${n(N.d)} ${n(N.g)} ${n(N.s)} ${n(N.s)} MM${i} W=100u L=100u`, `.model MM${i} NMOS(LEVEL=1 VTO=${e.vto} KP=${e.kp} LAMBDA=${e.lambda} IS=1e-20)`);
    if (e.k === 'U') lines.push(...spiceAmp(String(i), `x${i}`, [N.p, N.n, N.vp, N.vn, N.o].map(n), e));
  });
  return [...lines, ...analysis, '.end', `* ${JSON.stringify([...ids])}`].join('\n');
}
