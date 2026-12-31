// კომპილატორი Node.js-ში: საიტის აწყობისას და ტესტებში სტატიების პროგრამებს თარგმნის.
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { build } from 'vite';

const dir = new URL('./', import.meta.url), base = (f: string) => readFileSync(new URL(f, dir)).toString('base64');
export interface Kit { code: string; files: Record<string, string>; c: Record<string, string> }
let made: Promise<Kit> | undefined;
/** კომპილატორის კოდი და ხელსაწყოები, რომლებიც avr.js და avr-c.js ფაილებში ჯდება. */
export const kit = (): Promise<Kit> => (made ??= (async () => {
  const out = await build({ configFile: false, logLevel: 'error', build: { write: false, minify: true, lib: { entry: fileURLToPath(new URL('entry.js', dir)), formats: ['iife'], name: 'x' }, rollupOptions: { external: [/^node:/, 'module', 'fs', 'path', 'url'] } } });
  const code = (Array.isArray(out) ? out[0] : out) as { output: { code: string }[] }, libs = readdirSync(new URL('libs/', dir)).map((f) => `libs/${f}`), tools = ['cc1plus', 'as', 'ld', 'objcopy', 'ctags'];
  return { code: code.output[0].code, files: Object.fromEntries([...tools.map((t) => [`${t}.wasm`, base(`${t}.wasm.gz`)]), ['sysroot.bin.gz', base('sysroot.bin.gz')], ...libs.map((f) => [f, base(f)])]), c: { 'cc1.wasm': base('cc1.wasm.gz') } };
})());

export type Answer = { hex: string; sizes: { flash: number; ram: number } } | { log: string } | { crash: string };
interface Sketch { main: string; files: { name: string; content: string }[] }
let ready: Promise<(s: Sketch) => Promise<Answer>> | undefined;
/** თარგმნის ფუნქცია. კომპილატორი ბრაუზერის ნაკადისთვის არის აწყობილი, ამიტომ მას ცალკე გარემო სჭირდება, სადაც Node.js არ ჩანს. */
export const compiler = () => (ready ??= kit().then((k) => {
  const waiting = new Map<number, (r: Answer) => void>(); let last = 0;
  const box: Record<string, unknown> = { console, WebAssembly, TextDecoder, TextEncoder, Response, Blob, DecompressionStream, URL, setTimeout, clearTimeout, queueMicrotask, atob, btoa, performance, crypto, importScripts() {}, WorkerGlobalScope: class {}, location: { href: 'file:///x' }, postMessage: (m: Answer & { id: number }) => { waiting.get(m.id)?.(m); waiting.delete(m.id); } };
  box.self = box; vm.createContext(box); vm.runInContext(k.code, box); const send = (data: unknown) => (box.onmessage as (e: { data: unknown }) => void)({ data }); send({ add: { ...k.files, ...k.c } });
  return (sketch: Sketch) => new Promise<Answer>((done) => { const id = ++last; waiting.set(id, done); send({ id, sketch }); });
}));
