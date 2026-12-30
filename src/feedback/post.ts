import { ENDPOINT } from './config';
import type { Report } from './report';

/* გაუგზავნელი შენიშვნა ბრაუზერში რჩება და ინტერნეტის დაბრუნებისას თავად იგზავნება. */
const open = () => new Promise<IDBDatabase>((ok, no) => { const r = indexedDB.open('gonieri-feedback', 1); r.onupgradeneeded = () => r.result.createObjectStore('wait', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const run = async <T,>(mode: IDBTransactionMode, f: (s: IDBObjectStore) => IDBRequest<T>) => { const db = await open(); try { return await new Promise<T>((ok, no) => { const r = f(db.transaction('wait', mode).objectStore('wait')); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); } finally { db.close(); } };
export const waiting = () => run<Report[]>('readonly', (s) => s.getAll()).catch(() => []), hold = (r: Report) => run('readwrite', (s) => s.put(r)).then(() => true, () => false), forget = (id: string) => run('readwrite', (s) => s.delete(id)).catch(() => {});

export type Answer = 'ok' | 'later' | 'never';
/** Google-ის სკრიპტი მხოლოდ მარტივ მოთხოვნას იღებს, ამიტომ JSON ჩვეულებრივ ტექსტად იგზავნება. */
export async function send(r: Report, to = ENDPOINT): Promise<Answer> {
  if (!to || !navigator.onLine) return 'later'; const stop = new AbortController(), t = setTimeout(() => stop.abort(), 60000);
  try { const a = await fetch(to, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(r), signal: stop.signal, redirect: 'follow' }), j = (await a.json()) as { ok?: boolean; drop?: boolean }; return j.ok ? 'ok' : j.drop ? 'never' : 'later'; } catch { return 'later'; } finally { clearTimeout(t); }
}
let busy = false;
export async function flush() { if (busy || !ENDPOINT || !navigator.onLine) return; busy = true; try { for (const r of await waiting()) { const a = await send(r); if (a === 'later') break; await forget(r.id); } } finally { busy = false; } }
export function save(r: Report) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(r)], { type: 'application/json' })); a.download = `gonieri-${r.time.sent.slice(0, 16).replace(/[:T]/g, '-')}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
