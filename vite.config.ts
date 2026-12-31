import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { build, defineConfig, parseAst, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { extract } from './src/edit/extract';

/** ngspice მთავარ ფაილში არ შედის (12 MB): ngspice.js გვერდით იდება და მხოლოდ SPICE-ის გამოთვლისას იტვირთება. */
function ngspice(): Plugin {
  const code = () => {
    const src = readFileSync(new URL('./node_modules/eecircuit-engine/dist/eecircuit-engine.umd.js', import.meta.url), 'utf8'); let n = 0;
    // პაკეტი WebAssembly-ს ორჯერ შეიცავს: მეორე მხოლოდ Node.js-ს სჭირდება. პირველის მისამართი კი import.meta-ს გარეშე ბრაუზერში არ იხსნება
    const out = src.replace(/new URL\(`data:application\/wasm;base64,([^`]*)`,``\+\{\}\.url\)/g, (_, wasm: string) => (n++ ? '{href:``,protocol:``}' : `{href:\`data:application/wasm;base64,${wasm}\`}`));
    if (n !== 2) throw new Error(`eecircuit-engine შეიცვალა: WebAssembly ${n}-ჯერ მოიძებნა და არა 2-ჯერ. შეამოწმეთ vite.config.ts.`);
    return out;
  };
  return {
    name: 'ngspice', generateBundle() { this.emitFile({ type: 'asset', fileName: 'ngspice.js', source: code() }); },
    configureServer(server) { server.middlewares.use('/ngspice.js', (_, res) => { res.setHeader('Content-Type', 'text/javascript'); res.end(code()); }); },
  };
}

/** მიკროკონტროლერის კომპილატორი: avr.js Arduino-ს კოდისთვის (8 MB), avr-c.js სუფთა C-სთვის (5 MB). ორივე მხოლოდ პროგრამის ჩაწერისას იტვირთება. */
function avr(): Plugin {
  const dir = new URL('./vendor/avr/', import.meta.url), base = (f: string) => readFileSync(new URL(f, dir)).toString('base64');
  let made: Promise<Record<string, string>> | undefined;
  const make = async () => {
    const out = await build({ configFile: false, logLevel: 'error', build: { write: false, minify: true, lib: { entry: fileURLToPath(new URL('entry.js', dir)), formats: ['iife'], name: 'x' }, rollupOptions: { external: [/^node:/, 'module', 'fs', 'path', 'url'] } } });
    const code = (Array.isArray(out) ? out[0] : out as Exclude<typeof out, unknown[]>) as { output: { code?: string }[] }, libs = readdirSync(new URL('libs/', dir)).map((f) => `libs/${f}`), tools = ['cc1plus', 'as', 'ld', 'objcopy', 'ctags'];
    const pack = (part: string, x: object) => `(self.gonieriAvr??={}).${part}=${JSON.stringify(x)}`;
    return {
      'avr.js': pack('main', { code: code.output[0].code, files: Object.fromEntries([...tools.map((t) => [`${t}.wasm`, base(`${t}.wasm.gz`)]), ['sysroot.bin.gz', base('sysroot.bin.gz')], ...libs.map((f) => [f, base(f)])]) }),
      'avr-c.js': pack('c', { files: { 'cc1.wasm': base('cc1.wasm.gz') } }),
    };
  };
  return {
    name: 'avr', async generateBundle() { for (const [fileName, source] of Object.entries(await (made ??= make()))) this.emitFile({ type: 'asset', fileName, source }); },
    configureServer(server) { for (const f of ['avr.js', 'avr-c.js']) server.middlewares.use(`/${f}`, async (_, res) => { res.setHeader('Content-Type', 'text/javascript'); res.end((await (made ??= make()))[f]); }); },
  };
}

/** ბლოკებით პროგრამირების რედაქტორი (Blockly): blocks.js მხოლოდ ბლოკების გახსნისას იტვირთება. */
function blocks(): Plugin {
  const make = async () => { const out = await build({ configFile: false, logLevel: 'error', build: { write: false, minify: true, lib: { entry: fileURLToPath(new URL('./src/blocks/mount.ts', import.meta.url)), formats: ['iife'], name: 'gonieriBlocks' } } }); return ((Array.isArray(out) ? out[0] : out) as { output: { code: string }[] }).output[0].code.replace(/^var gonieriBlocks=/, 'window.gonieriBlocks='); };
  return {
    name: 'blocks', async generateBundle() { this.emitFile({ type: 'asset', fileName: 'blocks.js', source: await make() }); },
    configureServer(server) { server.middlewares.use('/blocks.js', async (_, res) => { res.setHeader('Content-Type', 'text/javascript'); res.end(await make()); }); },
  };
}

/** საიტის ყველა ტექსტი თავისი მისამართით კოდში: texts.js მხოლოდ რედაქტირებისას იტვირთება. */
function texts(): Plugin {
  const load = (d: string) => Object.fromEntries((readdirSync(new URL(`./${d}`, import.meta.url), { recursive: true }) as string[]).filter((f) => /\.tsx?$/.test(f)).map((f) => `${d}/${f.replaceAll('\\', '/')}`).sort().map((f) => [f, readFileSync(new URL(`./${f}`, import.meta.url), 'utf8')]));
  const make = () => `window.gonieriTexts=${JSON.stringify(extract(load('src'), load('tests'), (code, tsx) => parseAst(code, { lang: tsx ? 'tsx' : 'ts' })))}`, code = make();
  return {
    name: 'texts', config: () => ({ define: { __BUILD__: JSON.stringify(`${new Date().toISOString().slice(0, 10)} ${(process.env.GITHUB_SHA ?? 'local').slice(0, 7)}`), __TEXTS__: JSON.stringify(createHash('md5').update(code).digest('hex').slice(0, 10)) } }),
    generateBundle() { this.emitFile({ type: 'asset', fileName: 'texts.js', source: code }); },
    configureServer(server) { server.middlewares.use('/texts.js', (_, res) => { res.setHeader('Content-Type', 'text/javascript'); res.end(make()); }); },
  };
}

// ერთი ფაილი, რომელიც სერვერის გარეშე, ორმაგი დაჭერით იხსნება
export default defineConfig({ plugins: [react(), viteSingleFile(), ngspice(), avr(), blocks(), texts()], worker: { format: 'iife' }, build: { chunkSizeWarningLimit: 60000 } });
