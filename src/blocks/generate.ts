import * as Blockly from 'blockly/core';
import { looped } from './clash';
import { RESERVED } from './reserved';

const LATIN: Record<string, string> = { ა: 'a', ბ: 'b', გ: 'g', დ: 'd', ე: 'e', ვ: 'v', ზ: 'z', თ: 't', ი: 'i', კ: 'k', ლ: 'l', მ: 'm', ნ: 'n', ო: 'o', პ: 'p', ჟ: 'zh', რ: 'r', ს: 's', ტ: 't', უ: 'u', ფ: 'p', ქ: 'q', ღ: 'gh', ყ: 'y', შ: 'sh', ჩ: 'ch', ც: 'ts', ძ: 'dz', წ: 'ts', ჭ: 'ch', ხ: 'kh', ჯ: 'j', ჰ: 'h' };
/** ქართული სახელი კოდში ლათინურად იწერება: კომპილატორი სხვა ასოებს ვერ კითხულობს. */
export const latin = (name: string) => { const s = [...name.slice(0, 24)].map((c) => LATIN[c] ?? c).join('').replace(/\W+/g, '_').replace(/^(\d)/, '_$1').replace(/^_+$/, '') || 'x'; return RESERVED.has(s) || /^(servo\d+|k\d*|_+)$/.test(s) ? `${s}_` : s; };

const O = { atom: 0, unary: 10, mul: 20, add: 30, rel: 40, eq: 50, and: 60, or: 70, none: 99 };
type Kind = 'int' | 'long' | 'float';
/** ბლოკებიდან Arduino-ს კოდს წერს. ფეხების აწყობა და ცვლადების გამოცხადება კოდს თავისით ემატება. */
class Arduino extends Blockly.CodeGenerator {
  includes = new Set<string>(); globals = new Set<string>(); starts = new Set<string>(); helpers = new Set<string>(); private modes = new Map<string, string>(); names = new Map<string, string>(); kinds = new Map<string, Kind>(); /** რომელი ბლოკი კოდის რომელ ხაზებს წერს. */ lines = new Map<string, [number, number]>(); private n = 0;
  constructor() { super('Arduino'); this.INDENT = '  '; }
  init(ws: Blockly.Workspace) {
    super.init(ws); this.includes.clear(); this.globals.clear(); this.starts.clear(); this.helpers.clear(); this.modes.clear(); this.names.clear(); this.kinds.clear(); this.n = 0; const used = new Set<string>();
    for (const v of ws.getVariableMap().getAllVariables()) { let s = latin(v.getName()), k = 2; while (used.has(s)) s = `${latin(v.getName())}${k++}`; used.add(s); this.names.set(v.getId(), s); this.kinds.set(v.getId(), 'int'); }
    // ცვლადის ტიპი იმაზეა დამოკიდებული, რა იწერება მასში: წილადი რიცხვი float-ს ითხოვს, დრო კი long-ს
    for (let go = true; go;) { go = false; for (const b of ws.getAllBlocks(false)) { const id = b.getFieldValue('VAR') as string | null; if (!id || !this.kinds.has(id) || !b.isEnabled()) continue; const list = b.type === 'variables_set' ? ['VALUE'] : b.type === 'math_change' ? ['DELTA'] : b.type === 'count' ? ['A', 'B', 'S'] : []; for (const i of list) { const k = this.kindOf(b.getInputTargetBlock(i)), was = this.kinds.get(id)!; if (WIDTH[k] > WIDTH[was]) { this.kinds.set(id, k); go = true; } } } }
  }
  kindOf(b: Blockly.Block | null): Kind {
    if (!b) return 'int'; if (b.type === 'num' || b.type === 'math_number') return Number.isInteger(Number(b.getFieldValue('NUM'))) ? (Math.abs(Number(b.getFieldValue('NUM'))) > 32767 ? 'long' : 'int') : 'float';
    if (b.type === 'analog_volts' || b.type === 'serial_number' || (b.type === 'arith' && b.getFieldValue('OP') === '/')) return 'float'; if (b.type === 'clock_ms') return b.getFieldValue('U') === 's' ? 'float' : 'long';
    if (b.type === 'variables_get') return this.kinds.get(b.getFieldValue('VAR') as string) ?? 'int'; if (b.type === 'rescale' || b.type === 'dice') return 'int'; if (b.type === 'arith' && b.getFieldValue('OP') === '*') { const k = ['A', 'B'].map((i) => b.getInputTargetBlock(i)), n = k.map((q) => (q?.type === 'num' ? Math.abs(Number(q.getFieldValue('NUM'))) : undefined)); if (k.some((q) => this.kindOf(q) === 'float')) return 'float'; if (k.some((q) => this.kindOf(q) === 'long') || !n.some((x) => x !== undefined && x < 32)) return 'long'; return 'int'; }
    return b.inputList.map((i) => this.kindOf(i.connection?.targetBlock() ?? null)).reduce((a, k) => (WIDTH[k] > WIDTH[a] ? k : a), 'int' as Kind);
  }
  /** ფეხის რეჟიმი ერთხელ იწერება. გამოსავალს უპირატესობა აქვს, ღილაკს კი შიდა რეზისტორი სჭირდება. */
  mode(pin: string, m: 'OUTPUT' | 'INPUT_PULLUP' | 'INPUT') { const rank = ['INPUT', 'INPUT_PULLUP', 'OUTPUT'], was = this.modes.get(pin); if (!was || rank.indexOf(m) > rank.indexOf(was)) this.modes.set(pin, m); }
  temp() { return `k${this.n++ || ''}`; }
  scrub_(b: Blockly.Block, code: string, only = false) { const next = b.nextConnection?.targetBlock(); if (code && !b.outputConnection) code = `\u0001${b.id}\u0002${code.replace(/\n$/, '')}\u0003${b.id}\u0002\n`; return code + (next && !only ? this.blockToCode(next) : ''); }
  v(b: Blockly.Block, name: string, order = O.none, empty = '0') { return this.valueToCode(b, name, order) || empty; }
  body(b: Blockly.Block, name = 'DO') { return this.statementToCode(b, name); }
  program(ws: Blockly.Workspace): string {
    this.init(ws); const top = (type: string) => { const b = ws.getTopBlocks(true).find((q) => q.type === type); return b ? this.statementToCode(b, 'DO') : ''; }, first = top('on_start'), rest = top('on_loop');
    const used = new Set(ws.getAllBlocks(false).filter((b) => b.isEnabled()).map((b) => b.getFieldValue('VAR') as string | null)), vars = ws.getVariableMap().getAllVariables().filter((v) => used.has(v.getId())).map((v) => { const s = this.names.get(v.getId())!; return `${this.kinds.get(v.getId())} ${s} = 0;${s === v.getName() ? '' : `  // ${v.getName()}`}`; });
    const modes = [...this.modes].sort(([a], [b]) => order(a) - order(b)).map(([p, m]) => `pinMode(${p}, ${m});`), starts = [...this.starts].sort((a, b) => +b.startsWith('Serial') - +a.startsWith('Serial'));
    const parts = [[...this.includes].join('\n'), [...this.globals, ...vars].join('\n'), ...this.helpers, `void setup() {\n${[...starts.filter((s) => s.startsWith('Serial')), ...modes, ...starts.filter((s) => !s.startsWith('Serial'))].map((s) => `  ${s}\n`).join('')}${first}}`, `void loop() {\n${rest}}`]; const from = new Map<string, number>(); this.lines.clear();
    return `${parts.filter(Boolean).join('\n\n')}\n`.split('\n').map((l, i) => l.replace(/([\u0001\u0003])([^\u0002]*)\u0002/g, (_, k: string, id: string) => { if (k === '\u0001') from.set(id, i + 1); else this.lines.set(id, [from.get(id) ?? i + 1, i + 1]); return ''; })).join('\n');
  }
}
const WIDTH: Record<Kind, number> = { int: 0, long: 1, float: 2 };
const order = (p: string) => (/^\d/.test(p) ? Number(p) : 100 + Number(p.slice(1)));
export const arduino = new Arduino();
const on = (type: string, f: (b: Blockly.Block, g: Arduino) => string | [string, number]) => { arduino.forBlock[type] = (b) => f(b, arduino); };
const text = (s: string) => `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`, F = (b: Blockly.Block, n: string) => String(b.getFieldValue(n));
const write = (g: Arduino, pin: string, v: string) => { g.mode(pin, 'OUTPUT'); return v === 'FLIP' ? `digitalWrite(${pin}, !digitalRead(${pin}));\n` : `digitalWrite(${pin}, ${v});\n`; };
on('on_start', () => ''); on('on_loop', () => '');
on('led_l', (b, g) => write(g, '13', F(b, 'V'))); on('pin_write', (b, g) => write(g, F(b, 'PIN'), F(b, 'V')));
on('pin_pwm', (b, g) => { g.mode(F(b, 'PIN'), 'OUTPUT'); return `analogWrite(${F(b, 'PIN')}, ${g.v(b, 'V')});\n`; });
on('tone_on', (b, g) => `tone(${F(b, 'PIN')}, ${g.v(b, 'F')});\n`); on('tone_off', (b) => `noTone(${F(b, 'PIN')});\n`);
on('servo_turn', (b, g) => { const p = F(b, 'PIN'); g.includes.add('#include <Servo.h>'); g.globals.add(`Servo servo${p};`); g.starts.add(`servo${p}.attach(${p});`); return `servo${p}.write(${g.v(b, 'A')});\n`; });
on('pin_read', (b, g) => { g.mode(F(b, 'PIN'), 'INPUT'); return [`digitalRead(${F(b, 'PIN')}) == HIGH`, O.eq]; });
on('button_down', (b, g) => { g.mode(F(b, 'PIN'), 'INPUT_PULLUP'); return [`digitalRead(${F(b, 'PIN')}) == LOW`, O.eq]; });
on('analog_raw', (b) => [`analogRead(${F(b, 'PIN')})`, O.atom]); on('analog_volts', (b) => [`analogRead(${F(b, 'PIN')}) * 5.0 / 1023`, O.mul]);
on('clock_ms', (b) => (F(b, 'U') === 's' ? ['millis() / 1000.0', O.mul] : ['millis()', O.atom]));
const serial = (g: Arduino) => g.starts.add('Serial.begin(9600);');
on('serial_text', (b, g) => { serial(g); return `Serial.println(${text(F(b, 'T'))});\n`; });
on('serial_value', (b, g) => { serial(g); return `Serial.print(${text(`${F(b, 'T')}:`)});\nSerial.println(${g.v(b, 'V')});\n`; });
on('serial_has', (_, g) => { serial(g); return ['Serial.available() > 0', O.rel]; }); on('serial_number', (_, g) => { serial(g); g.helpers.add('// რიცხვს კითხულობს და ხაზის დარჩენილ სიმბოლოებს აგდებს\nfloat readNumber() {\n  float x = Serial.parseFloat();\n  delay(5);\n  while (Serial.available() > 0) Serial.read();\n  return x;\n}'); return ['readNumber()', O.atom]; });
on('wait', (b, g) => { const s = F(b, 'U') === 's', t = b.getInputTargetBlock('T'); return `delay(${s && t?.type === 'num' ? Math.max(0, Math.round(Number(F(t, 'NUM')) * 1000)) : s ? `${g.v(b, 'T', O.mul)} * ${g.kindOf(t) === 'float' ? '1000' : '1000L'}` : g.v(b, 'T')});\n`; });
on('if_do', (b, g) => `if (${g.v(b, 'IF', O.none, 'false')}) {\n${g.body(b)}}\n`); on('if_else', (b, g) => `if (${g.v(b, 'IF', O.none, 'false')}) {\n${g.body(b)}} else {\n${g.body(b, 'ELSE')}}\n`);
on('repeat', (b, g) => { const k = g.temp(); return `for (int ${k} = 0; ${k} < ${g.v(b, 'N', O.rel)}; ${k}++) {\n${g.body(b)}}\n`; });
on('count', (b, g) => { const x = g.names.get(F(b, 'VAR'))!, s = b.getInputTargetBlock('S'), down = Number(s?.getFieldValue('NUM')) < 0; return `for (${x} = ${g.v(b, 'A')}; ${x} ${down ? '>=' : '<='} ${g.v(b, 'B', O.rel)}; ${x} += ${g.v(b, 'S')}) {\n${g.body(b)}}\n`; });
on('while_do', (b, g) => `while (${g.v(b, 'IF', O.none, 'false')}) {\n${g.body(b)}}\n`); on('leave', (b) => (looped(b) ? 'break;\n' : ''));
on('num', (b) => [F(b, 'NUM'), Number(F(b, 'NUM')) < 0 ? O.unary : O.atom]);
on('arith', (b, g) => {
  const op = F(b, 'OP'), o = op === '*' || op === '/' ? O.mul : O.add, A = b.getInputTargetBlock('A'), B = b.getInputTargetBlock('B'), both = g.kindOf(A) === 'int' && g.kindOf(B) === 'int'; let a = g.v(b, 'A', o + 5), c = g.v(b, 'B', op === '-' || op === '/' ? o - 5 : o); const cast = (t: string, x: string) => `(${t})${/^\w+(\([^()]*\))?$/.test(x) ? x : `(${x})`}`;
  // ორი მთელი რიცხვის განაყოფი C++-ში წილადს კარგავს, დიდი ნამრავლი კი int ტიპში ვერ ეტევა
  if (op === '/' && g.kindOf(A) !== 'float' && g.kindOf(B) !== 'float') a = /^\d+$/.test(a) ? `${a}.0` : cast('float', a);
  if (op === '*' && both) { const n = [a, c].map((x) => (/^\d+$/.test(x) ? Number(x) : undefined)); if (n[0] !== undefined && n[0] >= 32) a += 'L'; else if (n[1] !== undefined && n[1] >= 32) c += 'L'; else if (n[0] === undefined && n[1] === undefined) a = cast('long', a); }
  return [`${a} ${op} ${c}`, o];
});
on('compare', (b, g) => { const op = F(b, 'OP'), o = op === '==' || op === '!=' ? O.eq : O.rel; return [`${g.v(b, 'A', o)} ${op} ${g.v(b, 'B', o)}`, o]; });
on('both', (b, g) => { const op = F(b, 'OP'), o = op === '&&' ? O.and : O.or; return [`${g.v(b, 'A', o + 5, 'false')} ${op} ${g.v(b, 'B', o, 'false')}`, o]; }); on('not', (b, g) => [`!${g.v(b, 'A', O.unary, 'false')}`, O.unary]);
on('rescale', (b, g) => [`map(${['X', 'A', 'B', 'C', 'D'].map((n) => g.v(b, n)).join(', ')})`, O.atom]); on('dice', (b, g) => { g.starts.add('randomSeed(analogRead(A7));'); const hi = b.getInputTargetBlock('B'); return [`random(${g.v(b, 'A')}, ${hi?.type === 'num' ? Number(F(hi, 'NUM')) + 1 : `${g.v(b, 'B', O.add)} + 1`})`, O.atom]; });
on('note', (b) => `// ${F(b, 'T').replace(/[\\\s]+$/, '')}\n`);
on('variables_get', (b, g) => [g.names.get(F(b, 'VAR'))!, O.atom]); on('variables_set', (b, g) => `${g.names.get(F(b, 'VAR'))} = ${g.v(b, 'VALUE')};\n`); on('math_change', (b, g) => `${g.names.get(F(b, 'VAR'))} += ${g.v(b, 'DELTA')};\n`); on('math_number', (b) => [F(b, 'NUM'), O.atom]);
