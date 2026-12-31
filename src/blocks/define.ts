import * as Blockly from 'blockly/core';
import 'blockly/blocks';
import * as en from 'blockly/msg/en';
import { messages } from './messages';

const digital: [string, string][] = [...Array.from({ length: 12 }, (_, i): [string, string] => [`D${i + 2}`, `${i + 2}`]), ...Array.from({ length: 6 }, (_, i): [string, string] => [`A${i}`, `A${i}`]), ['D0 (RX)', '0'], ['D1 (TX)', '1']];
const pwm: [string, string][] = [9, 10, 11, 3, 5, 6].map((n) => [`D${n}`, `${n}`]), analog: [string, string][] = Array.from({ length: 8 }, (_, i) => [`A${i}`, `A${i}`]);
const pin = (name: string, options: [string, string][], first?: string) => ({ type: 'field_dropdown', name, options: first ? [...options].sort((a, b) => +(b[1] === first) - +(a[1] === first)) : options });
const number = (name: string, value: number, check = 'Number') => ({ type: 'input_value', name, check, value });
const line = { previousStatement: null, nextStatement: null, inputsInline: true };

/** ბლოკების აღწერა. წარწერა მიკროკონტროლერისთვის მიცემული ბრძანებაა და ზმნით მთავრდება. */
const list = [
  { type: 'on_start', message0: 'ჩართვისას ერთხელ შეასრულე', message1: '%1', args1: [{ type: 'input_statement', name: 'DO' }], style: 'root_blocks', tooltip: 'ეს ბრძანებები Nano-ს ჩართვის ან გადატვირთვის შემდეგ ერთხელ სრულდება. კოდში ეს setup ფუნქციაა.' },
  { type: 'on_loop', message0: 'განუწყვეტლივ გაიმეორე', message1: '%1', args1: [{ type: 'input_statement', name: 'DO' }], style: 'root_blocks', tooltip: 'ეს ბრძანებები მუდმივად მეორდება, სანამ დაფა ჩართულია. კოდში ეს loop ფუნქციაა.' },

  { type: 'led_l', message0: 'L შუქდიოდი %1', args0: [{ type: 'field_dropdown', name: 'V', options: [['ჩართე', 'HIGH'], ['გამორთე', 'LOW'], ['გადართე', 'FLIP']] }], ...line, style: 'output_blocks', tooltip: 'დაფის საკუთარი შუქდიოდი. ის D13 ფეხზეა მიერთებული.' },
  { type: 'pin_write', message0: '%1 ფეხი %2', args0: [pin('PIN', digital, '13'), { type: 'field_dropdown', name: 'V', options: [['ჩართე', 'HIGH'], ['გამორთე', 'LOW'], ['გადართე', 'FLIP']] }], ...line, style: 'output_blocks', tooltip: 'ჩართულ ფეხზე 5 V ჩნდება, გამორთულზე კი 0 V.' },
  { type: 'pin_pwm', message0: '%1 ფეხზე სიმძლავრე %2 დააყენე', args0: [pin('PIN', pwm), number('V', 128)], ...line, style: 'output_blocks', tooltip: 'PWM სიგნალი 0-დან 255-მდე: შუქდიოდის სიკაშკაშეს ან ძრავის სიჩქარეს ცვლის.' },
  { type: 'tone_on', message0: '%1 ფეხზე %2 Hz ბგერა ჩართე', args0: [pin('PIN', digital, '8'), number('F', 440)], ...line, style: 'output_blocks', tooltip: 'ფეხზე მიერთებული დინამიკი ამ სიხშირით ირხევა.' },
  { type: 'tone_off', message0: '%1 ფეხზე ბგერა გამორთე', args0: [pin('PIN', digital, '8')], ...line, style: 'output_blocks' },
  { type: 'servo_turn', message0: '%1 ფეხის სერვოძრავა %2 ° კუთხეზე დააყენე', args0: [pin('PIN', pwm), number('A', 90)], ...line, style: 'output_blocks', tooltip: 'კუთხე 0°-დან 180°-მდე.' },

  { type: 'pin_read', message0: '%1 ფეხზე ძაბვა მაღალია', args0: [pin('PIN', digital, '2')], output: 'Boolean', style: 'input_blocks', tooltip: 'პასუხი „დიახ“ არის, თუ ფეხზე დაახლოებით 5 V-ია.' },
  { type: 'button_down', message0: '%1 ფეხის ღილაკი დაჭერილია', args0: [pin('PIN', digital, '2')], output: 'Boolean', style: 'input_blocks', tooltip: 'ღილაკი ფეხსა და GND-ს შორის ჩართეთ. გარე რეზისტორი საჭირო არ არის, რადგან შიდა ამწევი რეზისტორი ირთვება.' },
  { type: 'analog_raw', message0: '%1 ფეხის ჩვენება (0–1023)', args0: [pin('PIN', analog)], output: 'Number', style: 'input_blocks', tooltip: '0 ნიშნავს 0 V-ს, 1023 კი 5 V-ს.' },
  { type: 'analog_volts', message0: '%1 ფეხის ძაბვა, V', args0: [pin('PIN', analog)], output: 'Number', style: 'input_blocks' },
  { type: 'clock_ms', message0: 'ჩართვიდან გასული დრო, %1', args0: [{ type: 'field_dropdown', name: 'U', options: [['მილიწამი', 'ms'], ['წამი', 's']] }], output: 'Number', style: 'input_blocks' },

  { type: 'serial_text', message0: 'მონიტორში %1 დაწერე', args0: [{ type: 'field_input', name: 'T', text: 'გამარჯობა' }], ...line, style: 'serial_blocks', tooltip: 'ტექსტი სერიალურ მონიტორში ახალ ხაზზე გამოჩნდება.' },
  { type: 'serial_value', message0: 'მონიტორში %1 = %2 დაწერე', args0: [{ type: 'field_input', name: 'T', text: 'x' }, { type: 'input_value', name: 'V' }], ...line, style: 'serial_blocks', tooltip: 'რიცხვი სახელთან ერთად იწერება, ამიტომ პლოტერი მას სიგნალად ხატავს.' },
  { type: 'serial_has', message0: 'კომპიუტერიდან ბრძანება მოვიდა', output: 'Boolean', style: 'serial_blocks' },
  { type: 'serial_number', message0: 'კომპიუტერიდან მოსული რიცხვი', output: 'Number', style: 'serial_blocks' },

  { type: 'wait', message0: '%1 %2 დაელოდე', args0: [number('T', 1), { type: 'field_dropdown', name: 'U', options: [['წამი', 's'], ['მილიწამი', 'ms']] }], ...line, style: 'control_blocks' },
  { type: 'if_do', message0: 'თუ %1', args0: [{ type: 'input_value', name: 'IF', check: 'Boolean' }], message1: '%1', args1: [{ type: 'input_statement', name: 'DO' }], previousStatement: null, nextStatement: null, style: 'control_blocks' },
  { type: 'if_else', message0: 'თუ %1', args0: [{ type: 'input_value', name: 'IF', check: 'Boolean' }], message1: '%1', args1: [{ type: 'input_statement', name: 'DO' }], message2: 'სხვა შემთხვევაში', message3: '%1', args3: [{ type: 'input_statement', name: 'ELSE' }], previousStatement: null, nextStatement: null, style: 'control_blocks' },
  { type: 'repeat', message0: '%1 -ჯერ გაიმეორე', args0: [number('N', 5)], message1: '%1', args1: [{ type: 'input_statement', name: 'DO' }], previousStatement: null, nextStatement: null, style: 'control_blocks' },
  { type: 'count', message0: '%1 შეცვალე %2 -დან %3 -მდე, ბიჯი %4', args0: [{ type: 'field_variable', name: 'VAR', variable: 'i' }, number('A', 0), number('B', 255), number('S', 5)], message1: '%1', args1: [{ type: 'input_statement', name: 'DO' }], previousStatement: null, nextStatement: null, inputsInline: true, style: 'control_blocks' },
  { type: 'while_do', message0: 'სანამ %1 , გაიმეორე', args0: [{ type: 'input_value', name: 'IF', check: 'Boolean' }], message1: '%1', args1: [{ type: 'input_statement', name: 'DO' }], previousStatement: null, nextStatement: null, style: 'control_blocks' },
  { type: 'leave', message0: 'ციკლიდან გამოდი', previousStatement: null, style: 'control_blocks' },

  { type: 'num', message0: '%1', args0: [{ type: 'field_number', name: 'NUM', value: 0 }], output: 'Number', style: 'math_blocks' },
  { type: 'arith', message0: '%1 %2 %3', args0: [number('A', 1), { type: 'field_dropdown', name: 'OP', options: [['+', '+'], ['−', '-'], ['×', '*'], ['÷', '/']] }, number('B', 1)], inputsInline: true, output: 'Number', style: 'math_blocks' },
  { type: 'compare', message0: '%1 %2 %3', args0: [number('A', 0), { type: 'field_dropdown', name: 'OP', options: [['=', '=='], ['≠', '!='], ['<', '<'], ['>', '>'], ['≤', '<='], ['≥', '>=']] }, number('B', 500)], inputsInline: true, output: 'Boolean', style: 'math_blocks' },
  { type: 'both', message0: '%1 %2 %3', args0: [{ type: 'input_value', name: 'A', check: 'Boolean' }, { type: 'field_dropdown', name: 'OP', options: [['და', '&&'], ['ან', '||']] }, { type: 'input_value', name: 'B', check: 'Boolean' }], inputsInline: true, output: 'Boolean', style: 'math_blocks' },
  { type: 'not', message0: 'არ არის ისე, რომ %1', args0: [{ type: 'input_value', name: 'A', check: 'Boolean' }], output: 'Boolean', style: 'math_blocks' },
  { type: 'rescale', message0: '%1 შკალით %2 … %3 → %4 … %5', args0: [number('X', 0), number('A', 0), number('B', 1023), number('C', 0), number('D', 255)], inputsInline: true, output: 'Number', style: 'math_blocks', tooltip: 'მაგალითად, 0–1023 დიაპაზონის ჩვენება PWM სიგნალის 0–255 დიაპაზონში გადაჰყავს.' },
  { type: 'dice', message0: 'შემთხვევითი რიცხვი %1 -დან %2 -მდე', args0: [number('A', 1), number('B', 6)], inputsInline: true, output: 'Number', style: 'math_blocks' },
  { type: 'note', message0: '// %1', args0: [{ type: 'field_input', name: 'T', text: 'შენიშვნა' }], previousStatement: null, nextStatement: null, style: 'note_blocks', tooltip: 'განმარტება მკითხველისთვის. პროგრამა მას არ ასრულებს.' },
];
/** ჩასასმელ ადგილს თავიდანვე რიცხვი უდევს, რომ ბლოკი ცარიელი არ იყოს. */
const shadow = (type: string) => { const inputs: Record<string, object> = {}, d = list.find((q) => q.type === type) as Record<string, unknown>; for (const [k, v] of Object.entries(d)) if (/^args/.test(k)) for (const a of v as { name: string; value?: number }[]) if (a.value !== undefined && 'check' in a) inputs[a.name] = { shadow: { type: 'num', fields: { NUM: a.value } } }; return Object.keys(inputs).length ? { inputs } : {}; };
const block = (type: string, more = {}) => ({ kind: 'block', type, ...shadow(type), ...more }), gap = (n: string) => ({ kind: 'label', text: n });
const colors: Record<string, string> = { root: '#0b6b4f', output: '#1f6fb2', input: '#7a3fa0', serial: '#0d7280', control: '#a85a00', math: '#2e7d32', note: '#66706c', variable: '#b3304a' };
export const types = list.map((d) => d.type);
export const toolbox = {
  kind: 'categoryToolbox', contents: [
    { kind: 'category', name: 'გამოსავალი', categorystyle: 'output', contents: ['led_l', 'pin_write', 'pin_pwm', 'servo_turn', 'tone_on', 'tone_off'].map((t) => block(t)) },
    { kind: 'category', name: 'შესავალი', categorystyle: 'input', contents: ['button_down', 'pin_read', 'analog_raw', 'analog_volts', 'clock_ms'].map((t) => block(t)) },
    { kind: 'category', name: 'მართვა', categorystyle: 'control', contents: ['wait', 'if_do', 'if_else', 'repeat', 'count', 'while_do', 'leave', 'note'].map((t) => block(t)) },
    { kind: 'category', name: 'მათემატიკა', categorystyle: 'math', contents: [block('num'), block('arith'), block('rescale'), block('dice'), gap('შედარება'), block('compare'), block('both'), block('not')] },
    { kind: 'category', name: 'ცვლადები', categorystyle: 'variable', custom: 'GVARS' },
    { kind: 'category', name: 'სერიალური', categorystyle: 'serial', contents: ['serial_text', 'serial_value', 'serial_has', 'serial_number'].map((t) => block(t)) },
  ],
};
/** ბლოკის კიდე იმავე ფერის უფრო მუქი ტონია. */
const dark = (c: string) => `#${[1, 3, 5].map((i) => Math.round(parseInt(c.slice(i, i + 2), 16) * 0.72).toString(16).padStart(2, '0')).join('')}`;
export const theme = Blockly.Theme.defineTheme('gonieri', {
  name: 'gonieri', base: Blockly.Themes.Zelos, blockStyles: { ...Object.fromEntries(Object.entries(colors).map(([k, c]) => [`${k}_blocks`, { colourPrimary: c, colourSecondary: '#ffffff', colourTertiary: dark(c), hat: k === 'root' ? 'cap' : '' }])) },
  categoryStyles: Object.fromEntries(Object.entries(colors).map(([k, c]) => [k, { colour: c }])), fontStyle: { family: "'Noto Sans Georgian Variable','Segoe UI',Sylfaen,sans-serif", weight: '600', size: 11 },
  componentStyles: { workspaceBackgroundColour: '#fbfcfc', toolboxBackgroundColour: '#ffffff', flyoutBackgroundColour: '#eef3f1', flyoutOpacity: 1, scrollbarColour: '#a9b8b1', insertionMarkerColour: '#17231f', insertionMarkerOpacity: 0.25 },
});
/** ცვლადების ჯგუფი: ახალი ცვლადის ღილაკი და ყოველი ცვლადის ბლოკები. */
export function variables(ws: Blockly.WorkspaceSvg): Blockly.utils.toolbox.FlyoutItemInfoArray {
  const all = ws.getVariableMap().getAllVariables().sort((a, b) => a.getName().localeCompare(b.getName(), 'ka')), last = all.at(-1), VAR = last && { id: last.getId() }, zero = (n: number) => ({ shadow: { type: 'num', fields: { NUM: n } } });
  return [{ kind: 'button', text: messages.NEW_VARIABLE, callbackkey: 'NEW' }, ...(VAR ? [{ kind: 'block', type: 'variables_set', fields: { VAR }, inputs: { VALUE: zero(0) } }, { kind: 'block', type: 'math_change', fields: { VAR }, inputs: { DELTA: zero(1) } }] : [{ kind: 'label', text: 'ცვლადი სახელდებული ადგილია, სადაც' }, { kind: 'label', text: 'პროგრამა რიცხვს იმახსოვრებს.' }]), ...all.map((v) => ({ kind: 'block', type: 'variables_get', fields: { VAR: { id: v.getId() } } }))] as Blockly.utils.toolbox.FlyoutItemInfoArray;
}
let ready = false;
export function prepare() {
  if (ready) return; ready = true; Blockly.Field.prototype.maxDisplayLength = 70; Blockly.setLocale({ ...(en as unknown as Record<string, string>), ...messages }); Blockly.common.defineBlocksWithJsonArray(list);
  // კონტექსტურ მენიუში მხოლოდ ის რჩება, რაც მოსწავლეს სჭირდება
  for (const id of ['blockComment', 'blockInline', 'blockCollapseExpand', 'blockDisable', 'blockHelp', 'collapseWorkspace', 'expandWorkspace', 'workspaceDelete']) if (Blockly.ContextMenuRegistry.registry.getItem(id)) Blockly.ContextMenuRegistry.registry.unregister(id);
}
