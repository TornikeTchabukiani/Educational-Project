import { useSyncExternalStore } from 'react';

/** წაკითხული სტატიები მხოლოდ ამ ბრაუზერში ინახება: ანგარიში საჭირო არ არის. */
const KEY = 'gonieri.read';
const load = (): string[] => { try { const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]'); return Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === 'string'))] : []; } catch { return []; } };
let list = load();
const listeners = new Set<() => void>();
const changed = () => listeners.forEach((f) => f());
export const isRead = (id: string) => list.includes(id);
export function mark(id: string, on = true) {
  if (isRead(id) === on) return;
  list = on ? [...list, id] : list.filter((x) => x !== id);
  try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { /* ნიშანი მხოლოდ ამ ვიზიტს გაჰყვება */ } changed();
}
// სტატია შეიძლება მეორე ჩანართშიც იყოს გახსნილი
if (typeof addEventListener === 'function') addEventListener('storage', (e) => { if (e.key === KEY) { list = load(); changed(); } });
export const useRead = () => useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, () => list, () => list);
