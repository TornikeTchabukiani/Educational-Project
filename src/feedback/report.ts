import { newId } from '../model/uuid';
import { trail, type Mark } from './trail';

export const kinds = [['bug', 'ხარვეზი', 'რა გააკეთეთ და რა მოხდა?'], ['unclear', 'ვერ გავიგე', 'რა იყო გაუგებარი?'], ['idea', 'რჩევა', 'რას შეცვლიდით ან დაამატებდით?']] as const;
export const roles = [['teacher', 'მასწავლებელი'], ['student', 'მოსწავლე'], ['other', 'სხვა']] as const;
export interface Who { role: string; name: string; school: string; contact: string }
export interface Place { hash: string; page: string; title: string; heading?: string; experiment?: string; step?: string; robot?: string; selected?: string }
/** ჩანაწერი თვითკმარია: მოგვიანებით სერვერზეც უცვლელად გადავა. */
export interface Report {
  format: 'gonieri-feedback'; version: 1; id: string; kind: string; text: string; who: Who;
  time: { /** ფანჯარა გაიხსნა. */ opened: string; /** გაგზავნას დააჭირა. */ sent: string; zone: string; offset: number; /** წამი საიტის გახსნიდან. */ session: number };
  place: Place; site: { build: string; url: string }; device: Record<string, string | number | boolean>; visitor: { id: string; visits: number; session: string };
  steps: Mark[]; faults: Mark[]; /** მაგიდა ან წრედი, რომ ხარვეზი გავიმეოროთ. */ project?: string; shot?: string; images: string[];
}
const cut = (s: string | null | undefined, n: number) => (s ?? '').replace(/\s+/g, ' ').trim().slice(0, n), text = (q: string, n = 300) => cut((document.querySelector(q) as HTMLElement | null)?.innerText, n) || undefined;
const keep = (k: string, v?: string) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { /* შენახვა მიუწვდომელია */ } return null; };
const session = newId(); let visits = 0, visitor = '';
/** ბრაუზერის შემთხვევითი ნომერი: ერთი გამომცდელის შენიშვნებს აკავშირებს. */
export function visit() { if (visits) return; visits = Number(keep('gonieri.visits') ?? 0) + 1; keep('gonieri.visits', String(visits)); visitor = keep('gonieri.visitor') ?? newId(); keep('gonieri.visitor', visitor); }

const KEYS: Record<string, string> = { lab: 'gonieri.lab', workshop: 'wredebi.project' };
const titleOf = (key: string) => { try { const j = JSON.parse(keep(key) ?? '{}') as { title?: string; experiment?: string }; return cut([j.title, j.experiment && `(${j.experiment})`].filter(Boolean).join(' '), 160) || undefined; } catch { return undefined; } };
export function where(): Place {
  const hash = location.hash || '#home', page = hash.slice(1).split('/')[0], heads = [...document.querySelectorAll<HTMLElement>('main h1,main h2,main h3')].filter((h) => h.getBoundingClientRect().top < innerHeight * 0.5), lab = page === 'lab';
  return { hash, page, title: (page === 'reference' && text('main h1', 160)) || document.title, heading: page === 'reference' || page === 'about' ? cut(heads.at(-1)?.innerText, 160) || undefined : undefined, experiment: lab ? titleOf(KEYS.lab) : page === 'workshop' ? titleOf(KEYS.workshop) : undefined, step: lab ? text('.step i') : undefined, robot: text('.thought', 400), selected: cut(getSelection()?.toString(), 400) || text('.labobj h2,.inspector h2', 100) };
}
function gpu() { try { const g = document.createElement('canvas').getContext('webgl'); if (!g) return 'WebGL არ არის'; const e = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); return n; } catch { return '?'; } }
/** ბრაუზერისა და მოწყობილობის მოკლე სახელი. */
export function browserOf(ua: string) { const m = (r: RegExp) => ua.match(r)?.[1]?.split('.')[0], b = m(/Edg\/([\d.]+)/) ? `Edge ${m(/Edg\/([\d.]+)/)}` : m(/OPR\/([\d.]+)/) ? `Opera ${m(/OPR\/([\d.]+)/)}` : m(/Firefox\/([\d.]+)/) ? `Firefox ${m(/Firefox\/([\d.]+)/)}` : m(/(?:Chrome|CriOS)\/([\d.]+)/) ? `Chrome ${m(/(?:Chrome|CriOS)\/([\d.]+)/)}` : m(/Version\/([\d.]+).*Safari/) ? `Safari ${m(/Version\/([\d.]+).*Safari/)}` : '?', o = /Windows/.test(ua) ? 'Windows' : /Android/.test(ua) ? 'Android' : /iPhone|iPad/.test(ua) ? 'iOS' : /Mac OS/.test(ua) ? 'macOS' : /CrOS/.test(ua) ? 'ChromeOS' : /Linux/.test(ua) ? 'Linux' : '?'; return { browser: b, system: o }; }
/** კადრების სიხშირე ერთი წამის განმავლობაში. */
export const pace = () => new Promise<number>((ok) => { let n = 0; const t = performance.now(), f = () => { n++; if (performance.now() - t < 1000) requestAnimationFrame(f); else ok(Math.round((n * 1000) / (performance.now() - t))); }; requestAnimationFrame(f); setTimeout(() => ok(n), 2500); });
export function device(fps?: number): Report['device'] {
  const n = navigator as Navigator & { deviceMemory?: number; connection?: { effectiveType?: string; downlink?: number }; userAgentData?: { platform?: string; mobile?: boolean } }, touch = matchMedia('(pointer: coarse)').matches;
  return { ...browserOf(n.userAgent), agent: n.userAgent, language: n.languages.join(','), screen: `${screen.width}×${screen.height}`, window: `${innerWidth}×${innerHeight}`, scale: devicePixelRatio, touch, points: n.maxTouchPoints, turned: innerHeight > innerWidth, cores: n.hardwareConcurrency ?? 0, memory: n.deviceMemory ?? 0, gpu: gpu(), online: n.onLine, net: n.connection?.effectiveType ?? '', dark: matchMedia('(prefers-color-scheme: dark)').matches, calm: matchMedia('(prefers-reduced-motion: reduce)').matches, zoomed: Math.round((visualViewport?.scale ?? 1) * 100) / 100, ...(fps ? { fps } : {}) };
}
export function make(kind: string, words: string, who: Who, at: { opened: Date; place: Place; fps?: number }, pics: { shot?: string; images: string[] }): Report {
  visit(); const t = new Date(), { steps, faults } = trail(), project = keep(KEYS[at.place.page] ?? '-');
  return { format: 'gonieri-feedback', version: 1, id: newId(), kind, text: words.trim().slice(0, 6000), who: { role: who.role, name: cut(who.name, 120), school: cut(who.school, 160), contact: cut(who.contact, 160) }, time: { opened: at.opened.toISOString(), sent: t.toISOString(), zone: Intl.DateTimeFormat().resolvedOptions().timeZone, offset: -t.getTimezoneOffset(), session: Math.round(performance.now() / 1000) },
    place: at.place, site: { build: __BUILD__, /* ფაილის მისამართში კომპიუტერის მომხმარებლის სახელი წერია */ url: location.protocol === 'file:' ? 'ფაილი' : (location.origin + location.pathname).slice(0, 300) }, device: device(at.fps), visitor: { id: visitor, visits, session }, steps, faults, ...(project && project.length < 400000 ? { project } : {}), ...(pics.shot ? { shot: pics.shot } : {}), images: pics.images.slice(0, 3) };
}
