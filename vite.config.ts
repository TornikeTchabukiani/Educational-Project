import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig, parseAst, type Plugin } from 'vite';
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
export default defineConfig({ plugins: [react(), viteSingleFile(), ngspice(), texts()], worker: { format: 'iife' }, build: { chunkSizeWarningLimit: 60000 } });
