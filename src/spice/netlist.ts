import { spiceAmp, spiceWave, termsOf } from '../engine/build';
import { spiceFilament } from '../engine/filament';
import { spiceLogic } from '../model/logic';
import { elementsIn, ideal, type Spread } from '../model/real';
import { connections, type Connections } from '../model/connect';
import { defOf, elementsOf } from '../model/library';
import type { Analysis, Meter, Part, Project } from '../model/types';

/** რიცხვი SPICE-ის ჩაწერით: 4700 → 4.7k, 1e6 → 1meg. */
export function sv(x: number): string {
  if (!x || !Number.isFinite(x)) return '0';
  const a = Math.abs(x);
  for (const [k, s] of [[1e12, 't'], [1e9, 'g'], [1e6, 'meg'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'u'], [1e-9, 'n'], [1e-12, 'p']] as [number, string][]) if (a >= k * 0.9999999) return a / k < 1000 ? `${Number((x / k).toPrecision(6))}${s}` : x.toExponential(5);
  return x.toExponential(5);
}
/** მწარმოებლის მოდელი ამ კომპონენტებს შეიძლება მივცეთ; ფეხების რიგი ისეთივეა, როგორც .subckt-ებში მიღებულია. */
export const modelPins: Record<string, { letter: string; pins: string[]; kind: string }> = {
  diode: { letter: 'D', pins: ['A', 'K'], kind: 'D' }, led: { letter: 'D', pins: ['A', 'K'], kind: 'D' },
  npn: { letter: 'Q', pins: ['C', 'B', 'E'], kind: 'NPN' }, pnp: { letter: 'Q', pins: ['C', 'B', 'E'], kind: 'PNP' }, nmos: { letter: 'M', pins: ['D', 'G', 'S'], kind: 'NMOS' },
  zener: { letter: 'D', pins: ['A', 'K'], kind: 'D' }, njfet: { letter: 'J', pins: ['D', 'G', 'S'], kind: 'NJF' },
};
/** გადასასვლელების ტევადობა მხოლოდ SPICE-შია: მის გარეშე სწრაფი გადართვა უსასრულოდ მოკლე იქნებოდა და ngspice ჩერდება. ტიპური მნიშვნელობები. */
const CAPS: Record<string, string> = { npn: ' CJE=8p CJC=4p TF=0.3n', pnp: ' CJE=8p CJC=6p TF=0.4n', diode: ' CJO=4p TT=5n', led: ' CJO=30p TT=10n', sevenseg: ' CJO=30p TT=10n', digit4: ' CJO=30p TT=10n', photodiode: ' CJO=70p', zener: ' CJO=80p', njfet: ' CGS=3p CGD=3p', nmos: ' CGSO=3e-7 CGDO=5e-8' };
const named = (letter: string, ref: string, j: number) => (j === 0 && ref[0].toUpperCase() === letter ? ref : `${letter}${ref}${j ? `_${j}` : ''}`);
/** წყაროს ელემენტის სახელი .dc ანალიზისთვის. */
export function sourceName(part: Part): string | undefined { const i = elementsOf(part.def, part.params, part.control).findIndex((e) => e.k === 'V'); return i < 0 ? undefined : named('V', part.ref, i); }

export const analysisLine = (a: Analysis, p: Project): string => {
  if (a.k === 'op') return '.op';
  if (a.k === 'tran') return `.tran ${sv(a.step)} ${sv(a.stop)} ${sv(a.start)} ${sv(a.step)}${a.zero ? ' uic' : ''}`;
  if (a.k === 'ac') return `.ac dec ${Math.round(a.points)} ${sv(a.from)} ${sv(a.to)}`;
  const part = p.parts.find((q) => q.uuid === a.part); return `.dc ${part ? sourceName(part) : 'V?'} ${sv(a.from)} ${sv(a.to)} ${sv(a.step)}`;
};
const ANALYSIS = /^\s*\.(op|tran|ac|dc|noise|tf|pz|sens)\b/i, REFUSED = /^\s*\.(include|inc|lib|control|endc|end|exec)\b/i;
export const ownAnalysis = (directives: string) => directives.split('\n').some((l) => ANALYSIS.test(l));

export interface NetlistOptions { analysis: Analysis; directives: string; /** ყოველ ფეხზე 0 V წყარო დენის გასაზომად; მხოლოდ გამოთვლისთვის. */ sense?: boolean; spread?: Spread }
/** ამპერმეტრები სქემაზე ნომრებით, როგორც ნახაზზე წერია. */
export const metersOf = (p: Project) => p.instruments.filter((q): q is Meter => q.kind === 'meter' && !!q.red);

/** სქემა → SPICE-ის ნეტლისტი იმავე სახელებით, რომლებიც ნახაზზე წერია. p სქემის ხედი უნდა იყოს. */
export function netlist(p: Project, o: NetlistOptions): { text: string; con: Connections } {
  const con = connections(p), cond = p.conditions ?? ideal, tnom = cond.temp === 27 ? '' : ` TNOM=${cond.temp}`, node = (n: string) => (n === 'GND' ? '0' : n.replace(/[^A-Za-z0-9_]/g, '_'));
  const lines: string[] = [], models: string[] = [], sense: string[] = [], bad = o.directives.split('\n').find((l) => REFUSED.test(l));
  if (bad) throw new Error(`დირექტივა „${bad.trim().slice(0, 40)}“ აქ არ მუშაობს. მოდელი პირდაპირ, .model ან .subckt სტრიქონის სახით ჩასვით.`);
  if (!con.nets.some((n) => n.name === 'GND')) throw new Error('SPICE-ის გამოთვლას ათვლის წერტილი სჭირდება. სქემას მიწის სიმბოლო დაუმატეთ.');
  for (const part of p.parts) {
    const { ref } = part, pins = defOf(part.def).pins, net = (pin: string) => node(con.netOfPin(part.uuid, pin));
    const term = (n: string) => { if (n.startsWith('_')) return `${ref}${n}`; const i = pins.findIndex((q) => q.id === n); return o.sense && i < pins.length - 1 ? `${ref}_p${i}` : net(n); };
    if (o.sense) pins.slice(0, -1).forEach((q, i) => sense.push(`VS_${ref}_${i} ${net(q.id)} ${ref}_p${i} 0`));
    const own = part.model && modelPins[part.def];
    if (own) {
      const sub = new RegExp(`^\\s*\\.subckt\\s+${part.model!.replace(/[^\w-]/g, '')}\\s`, 'im').test(o.directives), nodes = own.pins.map(term);
      if (!sub && !new RegExp(`^\\s*\\.model\\s+${part.model!.replace(/[^\w-]/g, '')}[\\s(]`, 'im').test(o.directives)) throw new Error(`${ref}: მოდელი „${part.model}“ დირექტივებში არ არის. შესაბამისი .model ან .subckt სტრიქონი ჩასვით.`);
      lines.push(sub ? `X${ref} ${nodes.join(' ')} ${part.model}` : `${named(own.letter, ref, 0)} ${[...nodes, ...(own.letter === 'M' ? [nodes[2]] : [])].join(' ')} ${part.model}${own.letter === 'M' ? ' W=100u L=100u' : ''}`);
      continue;
    }
    elementsIn(part, cond, { spread: o.spread }).forEach((e, j) => {
      const name = named(e.k, ref, j), n = e.k === 'G' ? [] : termsOf(e).map(([, t]) => term(t)), tail = `${ref}_s${j}`, rs = `RS_${ref}_${j}`, md = `${name}_mod`;
      if (e.k === 'R') lines.push(`${name} ${n.join(' ')} ${sv(e.r)}`);
      if (e.k === 'F') lines.push(...spiceFilament(`${ref}_${j}`, n[0], n[1], e));
      if (e.k === 'V') lines.push(`${name} ${tail} ${n[1]} DC ${sv(e.v)}${e.wave ? ` AC 1 ${spiceWave(e.v, e.wave)}` : ''}`, `${rs} ${n[0]} ${tail} ${sv(e.r)}`);
      if (e.k === 'C') lines.push(`${name} ${n[0]} ${tail} ${sv(e.c)}`, `${rs} ${tail} ${n[1]} ${sv(e.esr)}`);
      if (e.k === 'L') lines.push(`${name} ${n[0]} ${tail} ${sv(e.l)}`, `${rs} ${tail} ${n[1]} ${sv(e.dcr)}`);
      if (e.k === 'D') { lines.push(`${name} ${n.join(' ')} ${md}`); models.push(`.model ${md} D(IS=${e.is.toPrecision(5)} N=${Number(e.n.toPrecision(5))}${part.def === 'nmos' ? ' CJO=40p TT=50n' : part.def === 'njfet' ? '' : CAPS[part.def] ?? ''}${tnom})`); }
      if (e.k === 'Q') { lines.push(`${name} ${n.join(' ')} ${md}`); models.push(`.model ${md} ${e.pnp ? 'PNP' : 'NPN'}(IS=${e.is} BF=${e.bf} BR=${e.br} VAF=${e.vaf}${CAPS[part.def] ?? ''}${tnom})`); }
      if (e.k === 'M' && e.vto < 0) { lines.push(`${named('J', ref, j)} ${n.join(' ')} ${md}`); models.push(`.model ${md} NJF(VTO=${e.vto} BETA=${e.kp / 2} LAMBDA=${e.lambda} IS=1e-30${CAPS[part.def] ?? ''}${tnom})`); }
      else if (e.k === 'M') { lines.push(`${name} ${n.join(' ')} ${n[2]} ${md} W=100u L=100u`); models.push(`.model ${md} NMOS(LEVEL=1 VTO=${e.vto} KP=${e.kp} LAMBDA=${e.lambda} IS=1e-20${CAPS[part.def] ?? ''}${tnom})`); }
      // მცირე ტევადობის გარეშე დადებითი უკუკავშირის მყისიერ გადართვას ngspice ვერ ითვლის
      if (e.k === 'G') lines.push(...spiceLogic(`${ref}_${j}`, e.logic, term));
      if (e.k === 'U') lines.push(...spiceAmp(`${ref}_${j}`, tail, n, e), `C${ref}_${j}_o ${n[4]} ${n[3]} 20p`);
    });
  }
  metersOf(p).forEach((m, i) => { if (m.mode[0] === 'A') lines.push(`VA${i + 1} ${node(con.netOfHole(m.red!))} ${node(con.netOfHole(m.black!))} 0`); });
  const own = o.directives.split('\n').map((l) => l.trimEnd()).filter(Boolean), title = `* ${p.title.replace(/[^\x20-\x7e]/g, '').trim() || 'circuit'}`;
  return { con, text: [title, ...lines, ...models, ...sense, '.options rshunt=1e12', ...(tnom ? [`.temp ${cond.temp}`] : []), ...own, ...(ownAnalysis(o.directives) ? [] : [analysisLine(o.analysis, p)]), '.end', ''].join('\n') };
}
