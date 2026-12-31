/** შენახული ბლოკების აღწერა Blockly-ის ფორმატით. */
export interface Saved { type: string; id?: string; x?: number; y?: number; deletable?: boolean; fields?: Record<string, unknown>; inputs?: Record<string, { block?: Saved; shadow?: Saved }>; next?: { block: Saved } }
export interface Blocks { blocks: { languageVersion: 0; blocks: Saved[] }; variables?: { name: string; id: string }[] }

type Value = number | Saved;
/** ჩასასმელ ადგილას რიცხვი ან სხვა ბლოკი დგას. */
const put = (v: Value) => { const n = { type: 'num', fields: { NUM: typeof v === 'number' ? v : 0 } }; return typeof v === 'number' ? { shadow: n } : { block: v }; };
const chain = (list: Saved[]): Saved => { const [a, ...rest] = list; return rest.length ? { ...a, next: { block: chain(rest) } } : a; };
export const b = (type: string, fields: Record<string, unknown> = {}, values: Record<string, Value> = {}, bodies: Record<string, Saved[]> = {}): Saved => ({ type, fields, inputs: { ...Object.fromEntries(Object.entries(values).map(([k, v]) => [k, put(v)])), ...Object.fromEntries(Object.entries(bodies).filter(([, l]) => l.length).map(([k, l]) => [k, { block: chain(l) }])) } });
export const program = (start: Saved[], loop: Saved[], names: string[] = []): Blocks => ({ blocks: { languageVersion: 0, blocks: [{ ...b('on_start', {}, {}, { DO: start }), x: 20, y: 20, deletable: false }, { ...b('on_loop', {}, {}, { DO: loop }), x: 20, y: 170, deletable: false }] }, ...(names.length ? { variables: names.map((name) => ({ name, id: name })) } : {}) });
export const note = (T: string) => b('note', { T }), wait = (T: number, U = 's') => b('wait', { U }, { T }), pin = (PIN: string, V: string) => b('pin_write', { PIN, V }), led = (V: string) => b('led_l', { V }), get = (id: string) => b('variables_get', { VAR: { id } }), set = (id: string, VALUE: Value) => b('variables_set', { VAR: { id } }, { VALUE });

/** ახალი Nano-ს პროგრამა ბლოკებით: L შუქდიოდის ციმციმი. */
export const emptyBlocks = program([], [led('HIGH'), wait(1), led('LOW'), wait(1)]);
export const blockSamples: { name: string; blocks: Blocks }[] = [
  { name: 'შუქდიოდის ციმციმი', blocks: emptyBlocks },
  { name: 'ღილაკი და შუქდიოდი', blocks: program([note('ღილაკი: D2 და GND'), note('შუქდიოდი რეზისტორით: D13 და GND')], [b('if_else', {}, { IF: b('button_down', { PIN: '2' }) }, { DO: [pin('13', 'HIGH')], ELSE: [pin('13', 'LOW')] })]) },
  { name: 'შუქნიშანი', blocks: program([note('შუქდიოდები: D10 წითელი, D11 ყვითელი, D12 მწვანე'), note('ყოველ შუქდიოდს თავისი რეზისტორი სჭირდება')], [pin('10', 'HIGH'), wait(3), pin('10', 'LOW'), pin('12', 'HIGH'), wait(3), pin('12', 'LOW'), pin('11', 'HIGH'), wait(1), pin('11', 'LOW')]) },
  { name: 'სიკაშკაშის თანდათანობითი შეცვლა', blocks: program([note('შუქდიოდი რეზისტორით: D9 და GND')], [b('count', { VAR: { id: 'სიკაშკაშე' } }, { A: 0, B: 255, S: 5 }, { DO: [b('pin_pwm', { PIN: '9' }, { V: get('სიკაშკაშე') }), wait(20, 'ms')] }), b('count', { VAR: { id: 'სიკაშკაშე' } }, { A: 255, B: 0, S: -5 }, { DO: [b('pin_pwm', { PIN: '9' }, { V: get('სიკაშკაშე') }), wait(20, 'ms')] })], ['სიკაშკაშე']) },
  { name: 'სიკაშკაშის მართვა პოტენციომეტრით', blocks: program([note('პოტენციომეტრი: შუა ფეხი A0-ზე, კიდურები 5V-სა და GND-ზე'), note('შუქდიოდი რეზისტორით: D9 და GND')], [set('სიკაშკაშე', b('rescale', {}, { X: b('analog_raw', { PIN: 'A0' }), A: 0, B: 1023, C: 0, D: 255 })), b('pin_pwm', { PIN: '9' }, { V: get('სიკაშკაშე') }), wait(20, 'ms')], ['სიკაშკაშე']) },
  { name: 'ძაბვის გაზომვა და პლოტერი', blocks: program([note('პოტენციომეტრი: შუა ფეხი A0-ზე, კიდურები 5V-სა და GND-ზე')], [b('serial_value', { T: 'U' }, { V: b('analog_volts', { PIN: 'A0' }) }), wait(50, 'ms')]) },
  { name: 'საუბარი კომპიუტერთან', blocks: program([note('L შუქდიოდი Nano-ზეა, მიერთება საჭირო არ არის'), b('serial_text', { T: 'დაწერეთ 1 ან 0' })], [b('if_do', {}, { IF: b('serial_has') }, { DO: [set('ბრძანება', b('serial_number')), b('if_else', {}, { IF: b('compare', { OP: '==' }, { A: get('ბრძანება'), B: 1 }) }, { DO: [led('HIGH'), b('serial_text', { T: 'ჩაირთო' })], ELSE: [led('LOW'), b('serial_text', { T: 'გამოირთო' })] })] })], ['ბრძანება']) },
];
