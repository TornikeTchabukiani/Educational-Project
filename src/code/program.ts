import type { Lang, PlotLabels, Program } from '../model/types';

/** კოდის უდიდესი სიგრძე და თარგმნილი პროგრამის უდიდესი ზომა base64 ჩანაწერში. */
const LONGEST = 60000, IMAGE = 44000;
/** კოდის ანაბეჭდი: ერთი და იგივე კოდი ყოველთვის ერთსა და იმავე ტექსტს იძლევა. */
export function stamp(lang: Lang, code: string): string {
  let a = 0x811c9dc5, b = 0x9e3779b9; const s = `${lang}\n${code}`;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 16777619); b = Math.imul(b ^ c, 2246822519) ^ (b >>> 13); }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
/** თარგმნილი პროგრამა ახლანდელ კოდს შეესაბამება. */
export const fresh = (p: Program): boolean => !!p.image && p.of === stamp(p.lang, p.code);

/** პროგრამა ფაილიდან: საეჭვო ან მოძველებული თარგმანი იკარგება, კოდი კი რჩება. */
export function readProgram(v: unknown): Program | undefined {
  const p = v as Partial<Program> | undefined; if (!p || typeof p !== 'object' || typeof p.code !== 'string') return undefined;
  const out: Program = { lang: p.lang === 'c' ? 'c' : 'ino', code: p.code.slice(0, LONGEST), ...(p.blocks && typeof p.blocks === 'object' ? { blocks: p.blocks, ...(p.own ? { own: true } : {}) } : {}) }, size = (x: unknown) => (typeof x === 'number' && x >= 0 && x <= 32768 ? Math.round(x) : 0);
  if (typeof p.image === 'string' && p.image.length <= IMAGE && /^[A-Za-z0-9+/]*={0,2}$/.test(p.image) && p.of === stamp(out.lang, out.code)) Object.assign(out, { image: p.image, of: p.of, flash: size(p.flash), ram: size(p.ram) });
  return out;
}

/** პლოტერის წარწერები ფაილიდან. */
export function readLabels(v: unknown): PlotLabels | undefined {
  const p = v as PlotLabels | undefined; if (!p || typeof p !== 'object') return undefined; const text = (x: unknown, n: number) => (typeof x === 'string' ? x.slice(0, n) : undefined), out: PlotLabels = {};
  for (const k of ['title', 'x', 'y'] as const) { const s = text(p[k], 60); if (s !== undefined) out[k] = s; }
  if (p.names && typeof p.names === 'object') { const names = Object.entries(p.names).slice(0, 16).flatMap(([k, x]): [string, string][] => { const s = text(x, 30); return s ? [[k.slice(0, 30), s]] : []; }); if (names.length) out.names = Object.fromEntries(names); }
  return Object.keys(out).length ? out : undefined;
}

/** ახალი პროგრამის ნიმუში. */
export const starter: Record<Lang, string> = {
  ino: `// ეს ფუნქცია ჩართვისას ერთხელ სრულდება
void setup() {
  pinMode(13, OUTPUT);
}

// ეს კი განუწყვეტლივ მეორდება
void loop() {
  digitalWrite(13, HIGH);
  delay(500);
  digitalWrite(13, LOW);
  delay(500);
}
`,
  c: `#include <avr/io.h>
#include <util/delay.h>

// D13 ფეხი B პორტის მე-5 ბიტია
int main(void) {
  DDRB |= (1 << DDB5);
  while (1) {
    PORTB ^= (1 << PORTB5);
    _delay_ms(500);
  }
}
`,
};
