import { readFileSync } from 'node:fs';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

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

// ერთი ფაილი, რომელიც სერვერის გარეშე, ორმაგი დაჭერით იხსნება
export default defineConfig({ plugins: [react(), viteSingleFile(), ngspice()], worker: { format: 'iife' }, build: { chunkSizeWarningLimit: 60000 } });
