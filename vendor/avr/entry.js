// The compiler's Web Worker. Messages: {files} adds base64 files, {id, files: sketch, main} compiles.
import { compile, preload, CompileError } from './compiler.js'

const FILES = (globalThis.FILES ||= {})
const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
globalThis.onmessage = async ({ data }) => {
  if (data.add) { for (const [name, b64] of Object.entries(data.add)) FILES[name] = bytes(b64); if (data.warm) preload().catch(() => {}); return }
  const t = performance.now()
  try {
    const { hex, sizes } = await compile('nano', data.sketch)
    postMessage({ id: data.id, hex, sizes, ms: performance.now() - t })
  } catch (e) { postMessage(e instanceof CompileError ? { id: data.id, log: e.log } : { id: data.id, crash: String(e?.stack ?? e) }) }
}
