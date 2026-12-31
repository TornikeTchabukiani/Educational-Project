import type { Lang } from '../model/types';
import { explain, type Problem } from './explain';

/** მზა პროგრამა: image მეხსიერების შიგთავსია (base64), flash და ram დაკავებული ადგილი ბაიტებში. */
export interface Built { image: string; flash: number; ram: number; ms: number }
export class CodeError extends Error { constructor(readonly problems: Problem[], readonly log: string) { super(problems[0]?.text ?? log); } }

/** Nano-ს მეხსიერება: 32 KB-დან 2 KB ჩამტვირთავს უჭირავს. */
export const FLASH = 30720, RAM = 2048;

interface Pack { code?: string; files: Record<string, string> }
type Reply = { id: number; hex: string; sizes: { flash: number; ram: number }; ms: number } | { id: number; log: string } | { id: number; crash: string };
const packs = () => (window as unknown as { gonieriAvr?: Partial<Record<'main' | 'c', Pack>> }).gonieriAvr;

/** კომპილატორი ცალკე ფაილშია, რომელიც პირველი ჩაწერისას იტვირთება. სკრიპტად იმიტომ ერთვება, რომ დისკიდან გახსნილ გვერდზეც იმუშაოს. */
function load(file: string, part: 'main' | 'c'): Promise<Pack> {
  const have = packs()?.[part]; if (have) return Promise.resolve(have);
  return new Promise((done, fail) => {
    const s = document.createElement('script'); s.src = new URL(file, document.baseURI).href;
    s.onload = () => { s.remove(); const p = packs()?.[part]; if (p) done(p); else fail(new Error(`ფაილი ${file} დაზიანებულია.`)); };
    s.onerror = () => { s.remove(); fail(new Error(location.protocol.startsWith('http') ? `ფაილი ${file} ვერ ჩაიტვირთა. ინტერნეტთან კავშირი შეამოწმეთ და თავიდან სცადეთ.` : `ფაილი ${file} ვერ მოიძებნა. ის simulator.html-ის გვერდით, იმავე საქაღალდეში უნდა იდოს.`)); };
    document.head.append(s);
  });
}
let worker: Promise<Worker> | undefined, pure: Promise<void> | undefined, last = 0;
const waiting = new Map<number, { ok(r: Reply): void; no(e: Error): void }>();
/** ნაკადი ერთხელ იქმნება. warm: ხელსაწყოები წინასწარ მზადდება, რომ პირველი ჩაწერაც სწრაფი იყოს. */
function start(): Promise<Worker> {
  return (worker ??= load('avr.js', 'main').then((p) => {
    const w = new Worker(URL.createObjectURL(new Blob([p.code!], { type: 'text/javascript' })));
    w.onmessage = (e: MessageEvent<Reply>) => { waiting.get(e.data.id)?.ok(e.data); waiting.delete(e.data.id); };
    w.onerror = (e) => { for (const q of waiting.values()) q.no(new Error(`კომპილატორი მოულოდნელად გაჩერდა: ${e.message}`)); waiting.clear(); worker = pure = undefined; w.terminate(); };
    w.postMessage({ add: p.files, warm: true }); p.files = {}; return w;
  }).catch((e) => { worker = undefined; throw e; }));
}
/** კომპილატორს წინასწარ ტვირთავს: მაგალითად, როცა მოსწავლე კოდის პანელს ხსნის. */
export const warm = () => { start().catch(() => {}); };

const pack = (hex: string) => {
  let end = 0; const m = new Uint8Array(0x8000).fill(0xff);
  for (const l of hex.split('\n')) if (l[0] === ':' && l.slice(7, 9) === '00') { const n = parseInt(l.slice(1, 3), 16), a = parseInt(l.slice(3, 7), 16); for (let i = 0; i < n; i++) m[a + i] = parseInt(l.slice(9 + 2 * i, 11 + 2 * i), 16); end = Math.max(end, a + n); }
  let s = ''; for (let i = 0; i < end; i++) s += String.fromCharCode(m[i]); return btoa(s);
};
/** რა ფაილებად გადაეცემა კოდი კომპილატორს. */
export const filesOf = (lang: Lang, code: string) => ({ main: 'sketch.ino', files: lang === 'c' ? [{ name: 'sketch.ino', content: '' }, { name: 'main.c', content: code }] : [{ name: 'sketch.ino', content: code }] });

export async function compile(lang: Lang, code: string): Promise<Built> {
  const w = await start();
  if (lang === 'c') await (pure ??= load('avr-c.js', 'c').then((p) => { w.postMessage({ add: p.files }); p.files = {}; }).catch((e) => { pure = undefined; throw e; }));
  const id = ++last, r = await new Promise<Reply>((ok, no) => { waiting.set(id, { ok, no }); w.postMessage({ id, sketch: filesOf(lang, code) }); });
  if ('crash' in r) throw new Error(`კომპილატორის შეცდომა: ${r.crash.slice(0, 300)}`);
  if ('log' in r) throw new CodeError(explain(r.log, code, lang), r.log);
  const { flash, ram } = r.sizes;
  if (flash > FLASH || ram > RAM) { const big = flash > FLASH, [now, most] = big ? [flash, FLASH] : [ram, RAM]; throw new CodeError([{ text: `პროგრამა მეხსიერებაში არ ეტევა: ${big ? 'ის' : 'ცვლადები'} ${now} ბაიტს იკავებს, Nano-ს კი ${most} აქვს.`, hint: big ? 'ზედმეტი ბიბლიოთეკები და ფუნქციები ამოიღეთ.' : 'მასივები შეამცირეთ, უცვლელი ტექსტები კი F("…") სახით ჩაწერეთ.', en: { text: `The program does not fit: ${big ? 'it takes' : 'its variables take'} ${now} bytes, and the Nano has ${most}.`, hint: big ? 'Remove libraries and functions you do not need.' : 'Make the arrays smaller and write constant texts as F("…").' }, raw: `${big ? 'Sketch uses' : 'Global variables use'} ${now} bytes, maximum is ${most} bytes.` }], ''); }
  return { image: pack(r.hex), flash, ram, ms: r.ms };
}
