import { useSyncExternalStore } from 'react';
import { lessonProgram } from '../ui/CodePad';
import { assembled, nature, parse, type Bench, type Nature, type ProjectId } from './bench';

/** მაგიდა ბრაუზერში რჩება, ამიტომ სხვა გვერდიდან დაბრუნებისას იგივე დაგვხვდება. */
const KEYS: Record<ProjectId, string> = { irrigation: 'gonieri.bench', tower: 'gonieri.bench.tower', arm: 'gonieri.bench.arm' };
interface State { bench: Bench; past: Bench[]; future: Bench[] }
/** ახლა გახსნილი პროექტი: ყოველს საკუთარი მაგიდა და წყალი აქვს. */
let now: ProjectId = 'irrigation';
const read = (): Bench => { try { const s = localStorage.getItem(KEYS[now]); if (s) { const b = parse(s); if (b.project === now) return b; } } catch { /* დაზიანებული ჩანაწერი: აწყობილი პროექტით ვიწყებთ */ } return assembled(lessonProgram(now), now); };
const states: Partial<Record<ProjectId, State>> = {}, waters: Partial<Record<ProjectId, Nature>> = {}, listeners = new Set<() => void>(), get = (): State => (states[now] ??= { bench: read(), past: [], future: [] });
/** ფაილში თარგმნილი პროგრამა არ იწერება: ის კოდიდან თავიდან იქმნება. */
export const pack = (b: Bench) => JSON.stringify(b.program ? { ...b, program: { lang: b.program.lang, code: b.program.code } } : b);
const set = (s: State) => { states[now] = s; try { localStorage.setItem(KEYS[now], pack(s.bench)); } catch { /* შენახვა მიუწვდომელია; მუშაობა გრძელდება */ } listeners.forEach((f) => f()); };
/** წყალი და მცენარეები: გვერდის შეცვლისას არ იკარგება. */
export const garden = { get now(): Nature { return (waters[now] ??= nature()); }, renew() { Object.assign(garden.now, nature()); } };
export const table = {
  get, open(id: ProjectId) { now = id; },
  /** from: მდგომარეობა, რომელსაც „უკან“ ღილაკი დააბრუნებს. მის გარეშე ცვლილება ისტორიაში არ ხვდება. */
  edit(bench: Bench, from?: Bench) { const s = get(); if (bench === s.bench) return; set(from ? { bench, past: [...s.past.slice(-79), from], future: [] } : { ...s, bench }); },
  undo() { const s = get(), p = s.past.at(-1); if (p) set({ bench: p, past: s.past.slice(0, -1), future: [s.bench, ...s.future] }); },
  redo() { const s = get(), p = s.future[0]; if (p) set({ bench: p, future: s.future.slice(1), past: [...s.past, s.bench] }); },
};
export const useTable = () => useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, get);
