import { useSyncExternalStore } from 'react';
import { lessonProgram } from '../ui/CodePad';
import { assembled, nature, parse, type Bench, type Nature } from './bench';

/** მაგიდა ბრაუზერში რჩება, ამიტომ სხვა გვერდიდან დაბრუნებისას იგივე დაგვხვდება. */
const KEY = 'gonieri.bench';
interface State { bench: Bench; past: Bench[]; future: Bench[] }
const read = (): Bench => { try { const s = localStorage.getItem(KEY); if (s) return parse(s); } catch { /* დაზიანებული ჩანაწერი: აწყობილი პროექტით ვიწყებთ */ } return assembled(lessonProgram('irrigation')); };
let state: State | undefined; const listeners = new Set<() => void>(), get = (): State => (state ??= { bench: read(), past: [], future: [] });
/** ფაილში თარგმნილი პროგრამა არ იწერება: ის კოდიდან თავიდან იქმნება. */
export const pack = (b: Bench) => JSON.stringify(b.program ? { ...b, program: { lang: b.program.lang, code: b.program.code } } : b);
const set = (s: State) => { state = s; try { localStorage.setItem(KEY, pack(s.bench)); } catch { /* შენახვა მიუწვდომელია; მუშაობა გრძელდება */ } listeners.forEach((f) => f()); };
/** წყალი და მცენარეები: გვერდის შეცვლისას არ იკარგება. */
export const garden: { now: Nature } = { now: nature() };
export const table = {
  get,
  /** from: მდგომარეობა, რომელსაც „უკან“ ღილაკი დააბრუნებს. მის გარეშე ცვლილება ისტორიაში არ ხვდება. */
  edit(bench: Bench, from?: Bench) { const s = get(); if (bench === s.bench) return; set(from ? { bench, past: [...s.past.slice(-79), from], future: [] } : { ...s, bench }); },
  undo() { const s = get(), p = s.past.at(-1); if (p) set({ bench: p, past: s.past.slice(0, -1), future: [s.bench, ...s.future] }); },
  redo() { const s = get(), p = s.future[0]; if (p) set({ bench: p, future: s.future.slice(1), past: [...s.past, s.bench] }); },
};
export const useTable = () => useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, get);
