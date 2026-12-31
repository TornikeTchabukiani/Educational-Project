import type * as Blockly from 'blockly/core';

export interface Clash { id: string; text: string }
const at = (b: Blockly.Block, n: string) => String(b.getFieldValue(n) ?? ''), name = (p: string) => (/^\d/.test(p) ? `D${p}` : p), num = (b: Blockly.Block, i: string) => { const t = b.getInputTargetBlock(i); return t?.type === 'num' ? Number(t.getFieldValue('NUM')) : undefined; };
const LOOPS = new Set(['repeat', 'count', 'while_do']), OUT = new Set(['pin_write', 'pin_pwm', 'tone_on', 'servo_turn']), IN = new Set(['pin_read', 'button_down', 'analog_raw', 'analog_volts']);
/** ბლოკი ციკლის შიგნით დგას. */
export function looped(b: Blockly.Block): boolean { for (let q = b.getSurroundParent(); q; q = q.getSurroundParent()) if (LOOPS.has(q.type)) return true; return false; }

/** ბლოკები, რომლებიც ერთმანეთს უშლის ხელს ან თავის საქმეს ვერ შეასრულებს. */
export function clashes(ws: Blockly.Workspace): Clash[] {
  const all = ws.getAllBlocks(true).filter((b) => b.isEnabled() && ['on_start', 'on_loop'].includes(b.getRootBlock().type)), has = (...t: string[]) => all.some((b) => t.includes(b.type)), out: Clash[] = [], add = (b: Blockly.Block, text: string) => { if (!out.some((c) => c.id === b.id)) out.push({ id: b.id, text }); };
  const servo = has('servo_turn'), tone = has('tone_on'), serial = has('serial_text', 'serial_value', 'serial_has', 'serial_number'), writes = new Set(all.filter((b) => OUT.has(b.type)).map((b) => at(b, 'PIN'))); if (has('led_l')) writes.add('13');
  for (const b of all) {
    const p = at(b, 'PIN');
    if (b.type === 'pin_pwm' && servo && (p === '9' || p === '10')) add(b, `სერვოძრავა იმავე ტაიმერს იყენებს, რომელიც D9 და D10 ფეხებზე PWM სიგნალს ქმნის, ამიტომ ${name(p)} ფეხზე ეს ბლოკი ვერ იმუშავებს. აირჩიეთ D3, D5, D6 ან D11.`);
    if (b.type === 'pin_pwm' && tone && (p === '3' || p === '11')) add(b, `ბგერას იგივე ტაიმერი ქმნის, რომელიც D3 და D11 ფეხებზე PWM სიგნალს მართავს, ამიტომ ${name(p)} ფეხზე სიმძლავრე არასწორი იქნება. აირჩიეთ D5, D6, D9 ან D10.`);
    if (serial && (p === '0' || p === '1')) add(b, `D0 და D1 ფეხებით Nano კომპიუტერთან მონაცემებს ცვლის. სანამ პროგრამაში სერიალური კავშირის ბლოკია, ${name(p)} ფეხი სხვა საქმისთვის არ გამოდგება.`);
    if (IN.has(b.type) && writes.has(p)) add(b, `${name(p)} ფეხი ამავე პროგრამაში გამოსავლად არის გამოყენებული, ამიტომ აქ ის საკუთარ სიგნალს წაიკითხავს. ერთ-ერთ ბლოკში სხვა ფეხი აირჩიეთ.`);
    if (b.type === 'leave' && !looped(b)) add(b, 'ეს ბლოკი მხოლოდ ციკლის შიგნით მუშაობს. ჩასვით ის „გაიმეორე“ ან „შეცვალე“ ბლოკში.');
    if (b.type === 'count') { const [f, t, s] = ['A', 'B', 'S'].map((i) => num(b, i)); if (s === 0) add(b, 'ნულოვანი ბიჯით რიცხვი არ იცვლება და ციკლი არასოდეს დამთავრდება.'); else if (f !== undefined && t !== undefined && s !== undefined && (t - f) * s < 0) add(b, `${f}-დან ${t}-მდე ამ ბიჯით ვერ მივალთ, ამიტომ ციკლი არ შესრულდება. ბიჯს ნიშანი შეუცვალეთ.`); }
  }
  return out;
}
