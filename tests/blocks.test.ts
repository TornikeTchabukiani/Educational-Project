import * as Blockly from 'blockly/core';
import { beforeAll, describe, expect, it } from 'vitest';
import { clashes } from '../src/blocks/clash';
import { prepare, toolbox, types } from '../src/blocks/define';
import { arduino, latin } from '../src/blocks/generate';
import { blockSamples, emptyBlocks } from '../src/blocks/samples';
import { readProgram, stamp } from '../src/code/program';

beforeAll(prepare);
type S = Record<string, unknown>;
const num = (n: number) => ({ shadow: { type: 'num', fields: { NUM: n } } }), of = (type: string, fields: S = {}, inputs: S = {}) => ({ block: { type, fields, inputs } }), chain = (l: { block: S }[]): S => (l.length ? { block: { ...l[0].block, ...(l.length > 1 ? { next: chain(l.slice(1)) } : {}) } } : {});
const open = (loop: { block: S }[], start: { block: S }[] = [], names: string[] = [], more: S[] = []) => { const ws = new Blockly.Workspace(), root = (type: string, l: { block: S }[]) => ({ type, inputs: l.length ? { DO: chain(l) } : {} }); Blockly.serialization.workspaces.load({ variables: names.map((name) => ({ name, id: name })), blocks: { languageVersion: 0, blocks: [root('on_start', start), root('on_loop', loop), ...more] } }, ws); return ws; };
const code = (...a: Parameters<typeof open>) => arduino.program(open(...a)), get = (id: string) => of('variables_get', { VAR: { id } }), set = (id: string, v: S) => of('variables_set', { VAR: { id } }, { VALUE: v }), op = (OP: string, A: S, B: S) => of('arith', { OP }, { A, B });
const say = (v: S) => of('serial_value', { T: 'x' }, { V: v }), line = (c: string, has: string) => c.split('\n').find((l) => l.includes(has))?.trim();

describe('ბლოკებიდან კოდი', () => {
  it('ცარიელი პროგრამა L შუქდიოდს აციმციმებს', () => { const ws = new Blockly.Workspace(); Blockly.serialization.workspaces.load(emptyBlocks, ws); expect(arduino.program(ws)).toBe('void setup() {\n  pinMode(13, OUTPUT);\n}\n\nvoid loop() {\n  digitalWrite(13, HIGH);\n  delay(1000);\n  digitalWrite(13, LOW);\n  delay(1000);\n}\n'); });
  it('ყველა ნიმუში გაფრთხილების გარეშე იხსნება', () => { for (const s of blockSamples) { const ws = new Blockly.Workspace(); Blockly.serialization.workspaces.load(s.blocks, ws); expect(clashes(ws), s.name).toEqual([]); expect(arduino.program(ws), s.name).toMatch(/void setup\(\) \{[^]+void loop\(\) \{\n {2}/); } });
  it('პანელის ყოველ ბლოკს კოდი აქვს', () => { for (const t of [...types, 'variables_get', 'variables_set', 'math_change']) expect(arduino.forBlock[t], t).toBeTypeOf('function'); const shown = JSON.stringify(toolbox); for (const t of types) if (!t.startsWith('on_')) expect(shown, t).toContain(`"${t}"`); });
  it('ფეხის რეჟიმი, სერიალური კავშირი და სერვოს ბიბლიოთეკა თავისით ემატება, ოღონდ ერთხელ', () => {
    const c = code([of('pin_write', { PIN: '8', V: 'HIGH' }), of('pin_write', { PIN: '8', V: 'FLIP' }), of('servo_turn', { PIN: '9' }, { A: num(90) }), of('serial_text', { T: 'ა"ბ' }), of('serial_text', { T: 'ბ' }), of('if_do', {}, { IF: of('pin_read', { PIN: '2' }) }), of('if_do', {}, { IF: of('button_down', { PIN: '2' }) })]);
    expect(c.startsWith('#include <Servo.h>\n\nServo servo9;\n\nvoid setup() {\n  Serial.begin(9600);\n  pinMode(2, INPUT_PULLUP);\n  pinMode(8, OUTPUT);\n  servo9.attach(9);\n}')).toBe(true); expect(c).toContain('Serial.println("ა\\"ბ");'); expect(c).toContain('digitalWrite(8, !digitalRead(8));');
  });
  it('ქართული ცვლადი ლათინურად იწერება და სხვა სახელს არ ეჯახება', () => {
    expect(['სიკაშკაშე', 'ჟღერა 2', '3 წამი', 'int', 'k', 'servo9', '☺', 'delay', 'round'].map(latin)).toEqual(['sikashkashe', 'zhghera_2', '_3_tsami', 'int_', 'k_', 'servo9_', 'x', 'delay_', 'round_']);
    const c = code([set('ცა', num(1)), set('წა', num(2))], [], ['ცა', 'წა']); expect(c).toContain('int tsa = 0;  // ცა'); expect(c).toContain('int tsa2 = 0;  // წა');
  });
  it('ცვლადის ტიპი იმაზეა დამოკიდებული, რა იწერება მასში', () => {
    const t = (v: S) => /^(\w+) a = 0;/m.exec(code([set('a', v)], [], ['a']))![1]; expect(t(num(5))).toBe('int'); expect(t(num(2.5))).toBe('float'); expect(t(num(100000))).toBe('long'); expect(t(of('clock_ms', { U: 'ms' }))).toBe('long'); expect(t(of('analog_volts', { PIN: 'A0' }))).toBe('float'); expect(t(op('/', num(1), num(3)))).toBe('float'); expect(t(of('rescale', {}, { X: of('analog_volts', { PIN: 'A0' }), A: num(0), B: num(5), C: num(0), D: num(255) }))).toBe('int');
    const c = code([set('b', get('a')), set('a', num(1.5))], [], ['a', 'b']); expect(c).toContain('float b = 0;');
  });
  it('გაყოფა წილადს არ კარგავს, დიდი ნამრავლი კი int-ს არ სცდება', () => {
    const e = (v: S) => line(code([say(v)], [], ['a']), 'println'); const raw = of('analog_raw', { PIN: 'A0' });
    expect(e(op('/', num(1), num(3)))).toBe('Serial.println(1.0 / 3);'); expect(e(op('/', raw, num(2)))).toBe('Serial.println((float)analogRead(A0) / 2);'); expect(e(op('*', raw, num(100)))).toBe('Serial.println(analogRead(A0) * 100L);'); expect(e(op('*', raw, num(5)))).toBe('Serial.println(analogRead(A0) * 5);'); expect(e(op('*', raw, raw))).toBe('Serial.println((long)analogRead(A0) * analogRead(A0));');
  });
  it('ფრჩხილები მოქმედებების რიგს იცავს', () => {
    const e = (v: S) => line(code([say(v)]), 'println')!.slice(15, -2), n = num; expect(e(op('*', op('+', n(1), n(2)), n(3)))).toBe('(1 + 2) * 3'); expect(e(op('+', op('+', n(1), n(2)), n(3)))).toBe('1 + 2 + 3'); expect(e(op('-', n(1), op('-', n(2), n(3))))).toBe('1 - (2 - 3)'); expect(e(op('-', n(1), n(-2)))).toBe('1 - -2');
    const c = code([of('if_do', {}, { IF: of('not', {}, { A: of('both', { OP: '&&' }, { A: of('button_down', { PIN: '2' }), B: of('compare', { OP: '>' }, { A: n(1), B: n(2) }) }) }) })]); expect(c).toContain('if (!(digitalRead(2) == LOW && 1 > 2)) {');
  });
  it('ციკლები, ლოდინი და ცარიელი პირობა', () => {
    const c = code([of('repeat', {}, { N: num(5), DO: of('repeat', {}, { N: num(2), DO: of('leave') }) }), of('count', { VAR: { id: 'i' } }, { A: num(9), B: num(0), S: num(-3) }), of('wait', { U: 's' }, { T: num(0.25) }), of('wait', { U: 's' }, { T: get('i') }), of('while_do')], [], ['i']);
    for (const x of ['for (int k = 0; k < 5; k++) {', 'for (int k1 = 0; k1 < 2; k1++) {\n      break;', 'for (i = 9; i >= 0; i += -3) {', 'delay(250);', 'delay(i * 1000L);', 'while (false) {']) expect(c).toContain(x);
  });
  it('პროგრამის გარეთ დარჩენილი ბლოკი კოდში არ ხვდება', () => { expect(code([], [], [], [{ type: 'led_l', fields: { V: 'HIGH' } }])).not.toContain('digitalWrite'); });
  it('ყოველი ბრძანება იცის, კოდის რომელი ხაზებია მისი', () => {
    const ws = open([of('if_do', {}, { IF: of('button_down', { PIN: '2' }), DO: of('led_l', { V: 'HIGH' }) }), of('serial_value', { T: 'x' }, { V: num(1) })]), c = arduino.program(ws).split('\n'), at = (t: string) => { const [a, b] = arduino.lines.get(ws.getBlocksByType(t)[0].id)!; return c.slice(a - 1, b).map((l) => l.trim()); };
    expect(at('if_do')).toEqual(['if (digitalRead(2) == LOW) {', 'digitalWrite(13, HIGH);', '}']); expect(at('led_l')).toEqual(['digitalWrite(13, HIGH);']); expect(at('serial_value')).toEqual(['Serial.print("x:");', 'Serial.println(1);']); expect(c.join('')).not.toMatch(/[\u0001-\u0003]/);
  });
});

describe('ბლოკები, რომლებიც ერთმანეთს უშლის ხელს', () => {
  const texts = (...a: Parameters<typeof open>) => clashes(open(...a)).map((c) => c.text), pwm = (PIN: string) => of('pin_pwm', { PIN }, { V: num(5) }), servo = of('servo_turn', { PIN: '6' }, { A: num(9) }), tone = of('tone_on', { PIN: '8' }, { F: num(440) });
  it('სერვო D9-სა და D10-ს უშლის ხელს, ბგერა კი D3-სა და D11-ს', () => { expect(texts([servo, pwm('9'), pwm('5')])).toEqual([expect.stringContaining('D9 ფეხზე')]); expect(texts([tone, pwm('3'), pwm('9')])).toEqual([expect.stringContaining('D3 ფეხზე')]); expect(texts([pwm('9'), pwm('3')])).toEqual([]); });
  it('სერიალური კავშირის ფეხები და ერთი ფეხი ორ როლში', () => { expect(texts([of('serial_text', { T: 'x' }), of('pin_write', { PIN: '1', V: 'HIGH' })])).toEqual([expect.stringContaining('D1 ფეხი')]); expect(texts([of('pin_write', { PIN: '1', V: 'HIGH' })])).toEqual([]); expect(texts([of('led_l', { V: 'HIGH' }), of('if_do', {}, { IF: of('button_down', { PIN: '13' }) })])).toEqual([expect.stringContaining('D13 ფეხი')]); });
  it('ციკლის შეცდომები', () => { const count = (a: number, b: number, s: number) => texts([of('count', { VAR: { id: 'i' } }, { A: num(a), B: num(b), S: num(s) })], [], ['i']); expect(count(0, 9, 0)[0]).toContain('არასოდეს'); expect(count(9, 0, 1)[0]).toContain('ნიშანი'); expect(count(9, 0, -1)).toEqual([]); expect(texts([of('leave')])[0]).toContain('ციკლის შიგნით'); expect(texts([of('repeat', {}, { N: num(2), DO: of('if_do', {}, { DO: of('leave') }) })])).toEqual([]); });
});

describe('ბლოკები წრედის ფაილში', () => {
  it('ბლოკები კოდთან ერთად ინახება, ხელით შეცვლის ნიშანიც', () => { const p = { lang: 'ino' as const, code: 'x', blocks: emptyBlocks }; expect(readProgram(p)).toEqual(p); expect(readProgram({ ...p, own: true })).toEqual({ ...p, own: true }); expect(readProgram({ ...p, blocks: 'x' })).toEqual({ lang: 'ino', code: 'x' }); expect(readProgram({ ...p, image: 'AAAA', of: stamp('ino', 'x'), flash: 1, ram: 1 })?.blocks).toEqual(emptyBlocks); });
});
