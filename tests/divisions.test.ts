import { describe, expect, it } from 'vitest';
import { chapters } from '../src/content/chapters';
import { divisions, every, inDivision, inTrack, pageOf, placeOf, routes } from '../src/content/divisions';
import { mathChapters } from '../src/content/mathematics';
import { readPages, tooEarly } from '../src/content/order';
import { circuits } from '../src/content/circuits';
import { titles } from '../src/content/titles';
import { openCircuit } from '../src/ui/Finder';
import { store } from '../src/ui/store';
import { find, meetsAll, ownerOf, type Kind } from '../src/search/find';

const all = [...chapters, ...mathChapters].flatMap((c) => c.pages).map((q) => q.id), placed = divisions.flatMap(inDivision).map((q) => q.id);
describe('ცნობარის დაყოფა', () => {
  it('ყოველი სტატია ზუსტად ერთ ადგილასაა', () => { expect([...placed].sort()).toEqual([...all].sort()); expect(new Set(placed).size).toBe(placed.length); expect(every).toHaveLength(all.length); });
  it('ცარიელი განყოფილება ან თავი არ არის და მისამართები არ მეორდება', () => {
    for (const d of divisions) for (const t of d.tracks) { expect(t.chapters.length, t.id).toBeGreaterThan(0); for (const c of t.chapters) { expect(c.pages.length, c.title).toBeGreaterThan(0); expect(c.about.length, c.title).toBeGreaterThan(20); } }
    const ids = [...divisions.map((d) => d.id), ...divisions.flatMap((d) => d.tracks.map((t) => t.id)), ...routes.map((r) => r.id), ...all]; expect(new Set(ids).size).toBe(ids.length);
    const names = divisions.flatMap((d) => d.tracks.flatMap((t) => t.chapters.map((c) => c.title))); expect(new Set(names).size).toBe(names.length);
  });
  it('ძველი მისამართები ისევ მუშაობს', () => { expect(divisions.some((d) => d.id === 'maths')).toBe(true); for (const id of all) expect(placeOf(id), id).toBeTruthy(); });
  it('ქვემიმართულების შიგნით სტატია მხოლოდ უკვე წაკითხულს ეყრდნობა', () => {
    for (const list of divisions.flatMap((d) => (d.whole ? [inDivision(d)] : d.tracks.map(inTrack)))) list.forEach((q, i) => { for (const n of q.needs ?? []) { const at = list.findIndex((x) => x.id === n); expect(at, `${q.id} → ${n}`).toBeLessThan(i); } });
  });
  it('ახალ თანმიმდევრობაშიც ყოველი ტერმინი ახსნილია ან ბმული ახლავს', () => { const at = (id: string) => placed.indexOf(id); expect(tooEarly(readPages().sort((a, b) => at(a.id) - at(b.id)))).toEqual([]); });
});
describe('სასწავლო გზა', () => {
  it('სტატიები needs-ს არ ეწინააღმდეგება და არ მეორდება', () => { for (const r of routes) { const ids = r.pages.map((q) => q.id); expect(new Set(ids).size, r.id).toBe(ids.length); ids.forEach((id, i) => { for (const n of pageOf(id)!.needs ?? []) if (ids.includes(n)) expect(ids.indexOf(n), `${r.id}: ${id} → ${n}`).toBeLessThan(i); }); } });
});
describe('ძებნა', () => {
  const KINDS: Kind[] = ['article', 'circuit', 'lab', 'part', 'tool'], ids = (q: string, k: Kind = 'article') => (find(q, KINDS).get(k) ?? []).map((h) => h.id);
  it('ყოველი სტატია თავისი სათაურით იძებნება', () => { for (const id of all) expect(ids(titles[id]).slice(0, 3), titles[id]).toContain(id); }, 60_000);
  it('საძიებო ველის მაგალითი თავისივე ქვემიმართულების სტატიას პოულობს', () => { for (const t of divisions.flatMap((d) => d.tracks)) expect(inTrack(t).map((q) => q.id), t.example).toContain(ids(t.example)[0]); });
  it('ყოველი მზა წრედი თავის სტატიას უკავშირდება და იძებნება', () => { for (const [id, c] of Object.entries(circuits)) { expect(all, id).toContain(ownerOf(id)); expect(ids(c.title, 'circuit'), c.title).toContain(id); } });
  it('ბრუნვას, შეცდომასა და ლათინურად აკრეფილ სიტყვას ცნობს', () => {
    for (const q of ['რეზონანსი', 'რეზონანსს', 'rezonansi', 'რეზონასი']) expect(ids(q)[0], q).toBe('rlc');
    expect(ids('კონდესატორი')[0]).toBe('capacitor'); expect(ids('omis kanoni')[0]).toBe('ohm'); expect(ids('კონდ')[0]).toBe('capacitor'); expect(ids('led')[0]).toBe('led'); expect(ids('ჩიპი')[0]).toBe('microchip'); expect(ids('წილადი')[0]).toBe('fraction');
  });
  it('მარკით კომპონენტი იძებნება', () => { expect(ids('595', 'part')).toEqual(['hc595']); expect(ids('npn', 'part')).toEqual(['npn']); expect(ids('კომპასი', 'tool')).toContain('compass'); });
  it('ძებნიდან ყოველი მზა წრედი იხსნება და უკან დაბრუნება წინა წრედს აღადგენს', () => { for (const id of Object.keys(circuits)) { const was = store.get().project; openCircuit(id); expect(store.get().project.parts.length, id).toBeGreaterThan(0); expect(store.get().origin?.id, id).toBe(['irrigation', 'tower', 'arm'].includes(id) ? id : ownerOf(id)); store.undo(); expect(store.get().project, id).toBe(was); expect(store.get().origin, id).toBeUndefined(); } });
  it('უაზრო ან ერთასოიან ტექსტზე შედეგი არ არის', () => { for (const q of ['', ' ', 'რ', 'xyzq', 'ჟჟჟჟჟჟ']) expect(find(q, KINDS).size, q).toBe(0); });
  it('მოთხოვნილი სახეობების გარდა არაფერი ჩანს', () => { expect([...find('დიოდი', ['article']).keys()]).toEqual(['article']); });
  it('პანელის ფილტრი', () => { expect(meetsAll('შუქდიოდს', 'შუქდიოდი LED Red')).toBe(true); expect(meetsAll('კომპასი', 'კომპარატორი')).toBe(false); });
});
