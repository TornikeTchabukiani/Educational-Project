import { Bench, perform, prepared } from './bench';
import { open, type Experiment, type View } from './experiments';
import { labItems, param } from './items';
import type { LabItem, LabProject } from './types';

/*
 * მოსწავლეს თავისუფლად ცდა შეუძლია და ცდა მაინც არ ირევა. ყოველი ნაბიჯის დასაწყისი იმახსოვრება;
 * თუ ნაბიჯი ვეღარ სრულდება, ხუთკუნჭულა იქ დაბრუნებას გვთავაზობს. ეს ყველა ცდაზე ერთნაირად მუშაობს.
 */
export interface Start { uuid: string; n: number; view: View; /** რომელი ნაბიჯის პირობა იყო თავიდანვე შესრულებული. */ done: boolean[] }
export const begin = (e: Experiment, n: number, v: View): Start => ({ uuid: v.project.uuid, n, view: { ...v, motion: structuredClone(v.motion) }, done: e.steps.map((s) => s.done(v)) });
/** შეიძლება თუ არა ახლანდელი მაგიდიდან ნაბიჯის შესრულება. */
export const possible = (e: Experiment, n: number, v: View) => e.steps[n].done(v) || !!perform(e, n, v);
/** რომელი მომდევნო ნაბიჯი შეასრულა მოსწავლემ დროზე ადრე. */
export function ahead(e: Experiment, start: Start, v: View): number | undefined { if (e.strict || e.steps[start.n].done(v)) return undefined; const k = e.steps.findIndex((s, i) => i > start.n && !start.done[i] && s.done(v)); return k < 0 ? undefined : k; }

/** ნაბიჯის დასაწყისი: მოსწავლის საკუთარი მაგიდა, ხოლო თუ ის აღარ გამოდგება, ინსტრუქციით აწყობილი. გაზომვები რჩება. */
export function comeback(e: Experiment, n: number, start: Start | undefined, now: LabProject): View {
  const keep = (v: View, rows = now.rows): View => ({ ...v, motion: structuredClone(v.motion), project: { ...v.project, uuid: now.uuid, title: now.title, rows: rows.slice(-200) } });
  if (start && start.n === n && start.uuid === now.uuid) { const v = keep(start.view); if (perform(e, n, v)) return v; }
  const b = prepared(e, n, open(e)).view, own = keep(b); return perform(e, n, own) ? own : keep(b, [...now.rows, ...b.project.rows]);
}
/** ნაბიჯს მოსწავლის ნაცვლად ასრულებს: გამოტოვების შემდეგ მომდევნო ნაბიჯი მზა მაგიდაზე იწყება. */
export const skip = (e: Experiment, n: number, start: Start | undefined, v: View): View => (perform(e, n, v) ?? perform(e, n, comeback(e, n, start, v.project)) ?? Bench.of(v)).view;

const list = (l: string[]) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} და ${l[l.length - 1]}` : l[0]);
/** რით განსხვავდება მაგიდა ნაბიჯის დასაწყისისგან, მოსწავლის ენით. */
export function changes(start: Start | undefined, items: LabItem[]): string {
  if (!start) return ''; const gone: string[] = [], knobs: string[] = [], charge: string[] = [], q0 = start.view.project.items;
  for (const a of q0) { const b = items.find((q) => q.uuid === a.uuid), d = labItems[a.def]; if (!b) { gone.push(`„${d.name}“`); continue; } for (const p of d.params ?? []) if (param(a, p.key) !== param(b, p.key)) knobs.push(`„${p.name}“`); if (Math.abs(a.q - b.q) > 2 || !!a.ground !== !!b.ground) charge.push(`„${d.name}“`); }
  const moved = q0.filter((a) => { const b = items.find((q) => q.uuid === a.uuid); return !!b && (Math.hypot(a.x - b.x, a.z - b.z) > 3 || a.rot !== b.rot); }).map((a) => `„${labItems[a.def].name}“`);
  const said = [...(gone.length ? [`მაგიდაზე აღარ არის ${list(gone.slice(0, 3))}`] : []), ...(knobs.length ? [`შეიცვალა ${list([...new Set(knobs)].slice(0, 3))}`] : []), ...(charge.length ? [`სხვა მუხტი აქვს ${new Set(charge).size > 1 ? 'საგნებს' : 'საგანს'} ${list([...new Set(charge)].slice(0, 2))}`] : []), ...(!gone.length && !knobs.length && !charge.length && moved.length ? [`სხვა ადგილას ან სხვა კუთხით დგას ${list([...new Set(moved)].slice(0, 2))}`] : [])]; return said.length ? `${said.slice(0, 2).join(', ')}.` : '';
}
