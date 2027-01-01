import { local } from './libs';
import type { Lang } from '../model/types';

/** მზა პროგრამა: image მეხსიერების შიგთავსია (base64), flash და ram დაკავებული ადგილი ბაიტებში. */
export interface Built { image: string; flash: number; ram: number }
/** კომპილატორის პასუხი, Intel HEX, მეხსიერების შიგთავსად. */
export const pack = (hex: string) => {
  let end = 0; const m = new Uint8Array(0x8000).fill(0xff);
  for (const l of hex.split('\n')) if (l[0] === ':' && l.slice(7, 9) === '00') { const n = parseInt(l.slice(1, 3), 16), a = parseInt(l.slice(3, 7), 16); for (let i = 0; i < n; i++) m[a + i] = parseInt(l.slice(9 + 2 * i, 11 + 2 * i), 16); end = Math.max(end, a + n); }
  let s = ''; for (let i = 0; i < end; i++) s += String.fromCharCode(m[i]); return btoa(s);
};
/** რა ფაილებად გადაეცემა კოდი კომპილატორს. */
/** პროგრამის ფაილები კომპილატორისთვის. ჩვენი ბიბლიოთეკა მაშინ ემატება, როცა პროგრამა მას #include ხაზით ითხოვს. */
export const filesOf = (lang: Lang, code: string) => {
  if (lang === 'c') return { main: 'sketch.ino', files: [{ name: 'sketch.ino', content: '' }, { name: 'main.c', content: code }] };
  const extra = Object.entries(local).filter(([name]) => new RegExp(`^\\s*#\\s*include\\s*["<]${name.replace('.', '\\.')}[">]`, 'm').test(code)); for (const [name] of extra) code = code.replaceAll(`<${name}>`, `"${name}"`);
  return { main: 'sketch.ino', files: [{ name: 'sketch.ino', content: code }, ...extra.map(([name, content]) => ({ name, content }))] };
};
