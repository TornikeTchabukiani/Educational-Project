/*
 * ბოლო მოქმედებები და პროგრამული შეცდომები მეხსიერებაში რჩება და მხოლოდ შენიშვნას მიჰყვება.
 * ჩაწერილ ტექსტს, პაროლსა და გასაღებს არასდროს ვინახავთ: მხოლოდ ღილაკის სახელს.
 */
export interface Mark { /** წამი გვერდის გახსნიდან. */ t: number; what: string }
const steps: Mark[] = [], faults: Mark[] = [], now = () => Math.round(performance.now() / 100) / 10;
const push = (l: Mark[], what: string, max: number) => { const last = l.at(-1); if (last && last.what === what && now() - last.t < 0.3) return; l.push({ t: now(), what: what.replace(/\s+/g, ' ').trim().slice(0, 600) }); if (l.length > max) l.shift(); };
export const step = (what: string) => push(steps, what, 80), fault = (what: string) => push(faults, what, 20);
export const trail = () => ({ steps: [...steps], faults: [...faults] });

/** რას დააჭირა: ღილაკის, ბმულის ან ველის სახელი, შიგთავსის გარეშე. */
export function nameOf(el: Element | null): string | undefined {
  const o = el?.closest('button,a,summary,label,input,select,textarea,[role=button],canvas'); if (!o) return undefined;
  if (o instanceof HTMLCanvasElement) return `3D: ${o.title || 'ცარიელი ადგილი'}`;
  const field = o.matches('input,select,textarea'), text = o.getAttribute('aria-label') || (field ? (o as HTMLInputElement).labels?.[0]?.textContent : o.textContent) || o.getAttribute('title') || ''; return `${field ? 'ველი' : o.tagName === 'A' ? 'ბმული' : 'ღილაკი'}: ${text.replace(/\s+/g, ' ').trim().slice(0, 70) || '?'}`;
}
let on = false;
export function watch() {
  if (on) return; on = true; step(`გახსნა ${location.hash || '#home'}`);
  addEventListener('hashchange', () => step(`გადასვლა ${location.hash}`));
  document.addEventListener('click', (e) => { const el = e.target as Element; if (el.closest?.('.fbk')) return; const n = nameOf(el); if (n) step(n); }, true);
  document.addEventListener('change', (e) => { const el = e.target as HTMLInputElement; if (el.closest?.('.fbk') || !el.matches?.('input[type=range],input[type=checkbox],select')) return; step(`${nameOf(el)} = ${el.type === 'checkbox' ? el.checked : el.value}`); }, true);
  addEventListener('error', (e) => fault(`${e.message} @ ${(e.error?.stack as string | undefined)?.split('\n').slice(1, 5).join(' ') ?? `${e.lineno}:${e.colno}`}`));
  addEventListener('unhandledrejection', (e) => fault(`Promise: ${String((e.reason as Error)?.stack ?? e.reason)}`));
  const say = console.error; console.error = (...a: unknown[]) => { fault(`console: ${a.map((x) => (x instanceof Error ? x.message : String(x))).join(' ')}`); say(...a); };
}
