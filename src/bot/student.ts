/*
 * რა ახსოვს ხუთკუნჭულას კონკრეტულ მოსწავლეზე. ახლა ყველა ერთი, ადგილობრივი მოსწავლეა და მონაცემები
 * მხოლოდ ბრაუზერში ინახება. როდესაც ანგარიშები გაჩნდება, საკმარისი იქნება signIn(id, shelf): shelf იგივე
 * მონაცემებს სერვერზე შეინახავს, დანარჩენი კოდი კი არ შეიცვლება.
 */
export interface Shelf { load: (key: string) => string | null; save: (key: string, value: string) => void; drop: (key: string) => void; keys: () => string[] }
const browser: Shelf = {
  load: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, save: (k, v) => { try { localStorage.setItem(k, v); } catch { /* შენახვა მიუწვდომელია; მუშაობა გრძელდება */ } },
  drop: (k) => { try { localStorage.removeItem(k); } catch { /* არ არის აუცილებელი */ } }, keys: () => { try { return Object.keys(localStorage); } catch { return []; } },
};
let who = 'local', shelf = browser; const path = (key: string) => `gonieri.student.${who}.${key}`;
export const student = {
  get id() { return who; },
  signIn(id: string, store: Shelf = browser) { who = id; shelf = store; },
  read<T>(key: string, fallback: T): T { const s = shelf.load(path(key)); if (s === null) return fallback; try { const v = JSON.parse(s) as T; return typeof v === typeof fallback && Array.isArray(v) === Array.isArray(fallback) ? v : fallback; } catch { return fallback; } },
  write(key: string, value: unknown) { shelf.save(path(key), JSON.stringify(value)); },
  /** ყველაფერი, რაც ამ მოსწავლეზე ვიცით, იშლება; სხვა მოსწავლის მონაცემები რჩება. */
  forget() { for (const k of shelf.keys()) if (k.startsWith(path(''))) shelf.drop(k); },
};
