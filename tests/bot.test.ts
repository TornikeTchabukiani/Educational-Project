import { describe, expect, it } from 'vitest';
import { ask, local, offers, setSource, type Table } from '../src/bot/brain';
import { BASIC, knowledge, plainText, search } from '../src/bot/knowledge';
import { situations, sparkle } from '../src/bot/situations';
import { shorten } from '../src/bot/text';
import { georgian, stem } from '../src/bot/words';
import { chapters } from '../src/content/chapters';
import { mathChapters } from '../src/content/mathematics';
import { experiments, mend, open, slipOf } from '../src/lab/experiments';
import { labItems } from '../src/lab/items';
import { still } from '../src/lab/motion';
import { solve } from '../src/lab/physics';
import { emptyLab } from '../src/lab/store';
import type { LabProject } from '../src/lab/types';

const table = (project: LabProject = emptyLab(), more: Partial<Table> = {}): Table => ({ project, solved: solve(project.items), motion: still(), axis: 'r', grain: 2.4, passed: 0, ...more });
const start = (id: string) => open(experiments.find((e) => e.id === id)!), every = [...chapters, ...mathChapters].flatMap((c) => c.pages).map((p) => p.id);

describe('ხუთკუნჭულას ცოდნა', () => {
  it('ყველა სტატიას, ხელსაწყოსა და ცდას იცნობს', () => {
    const { docs } = knowledge(); for (const id of every) { const own = docs.filter((d) => d.p.page === id); expect(own.length, id).toBeGreaterThan(4); expect(own.some((d) => d.p.kind === 'brief'), id).toBe(true); expect(own.some((d) => d.p.kind === 'body'), id).toBe(true); }
    for (const t of Object.values(labItems)) expect(docs.some((d) => d.p.kind === 'tool' && d.p.head === t.name), t.name).toBe(true); for (const e of experiments) expect(docs.filter((d) => d.p.step?.id === e.id)).toHaveLength(e.steps.length + 1);
  });
  it('ყველა ბმული არსებულ სტატიაზე მიდის', () => { for (const s of [...situations, sparkle]) { expect(every, s.ask).toContain(s.page); expect(s.found.test(s.ask), s.ask).toBe(true); } for (const [name, page] of BASIC) expect(every, name).toContain(page); });
  it('სიტყვის ბრუნვას, შეცდომასა და ლათინურ ასოებს უძლებს', () => { expect(new Set(['წინაღობა', 'წინაღობას', 'წინაღობის', 'წინაღობით', 'წინაღობაზე'].map(stem)).size).toBe(1); expect(georgian('dzabva')).toBe('ძაბვა'); expect(search('რა არის კონდესატორი')[0].p.page).toBe('capacitor'); expect(search('ra aris dzabva')[0].p.page).toBe('voltage'); });
  const control: [string, string | string[]][] = [['რა არის დენი?', 'current'], ['რა არის ძაბვა?', 'voltage'], ['რა არის წინაღობა', 'resistance'], ['ომის კანონი', 'ohm'], ['რატომ ცხელდება რეზისტორი?', 'power'], ['როგორ მუშაობს ტრანსფორმატორი', 'transformer'], ['როგორ მუშაობს დიოდი', ['diode', 'doping', 'junction']], ['რა არის ზეგამტარი', 'ferro'], ['რა არის ჰოლის ეფექტი', 'hall'], ['რა არის pwm', 'pwm'], ['რა არის LED', 'led'], ['რა არის მაგნიტური ველი', 'magnet'], ['რა არის ელექტრული ველი', 'field'], ['რა არის პოტენციალი', 'potential'], ['რატომ იზიდავს მაგნიტი რკინას', 'magnet'], ['რა სიჩქარით მოძრაობს ელექტრონი სადენში', 'current'], ['რატომ ეკვრის ქაღალდი სავარცხელს', 'charge'], ['რატომ არ კლავს დენი ჩიტს სადენზე', ['voltage', 'safety']], ['რა არის ვექტორი', 'vectors'], ['როგორ ვიპოვო სინუსი', ['trig', 'sinwave']], ['რა არის მაგნიტური ნაკადი', 'induction'], ['რა არის კოლექტორი', 'force'], ['როგორ მუშაობს ძრავა', 'force']];
  it.each(control)('%s', (q, page) => { const [top] = search(q); expect([page].flat()).toContain(top.p.page); });
  it('გრძელ აბზაცს წინადადების ბოლოს წყვეტს', () => { for (const d of knowledge().docs.filter((x) => x.p.kind === 'body').slice(0, 400)) { const s = plainText(shorten(d.p.nodes, 330)).trim(); if (d.p.text.length > 700) expect(s.length, d.p.head).toBeLessThan(d.p.text.length); expect(s.length).toBeGreaterThan(0); } });
});

describe('ხუთკუნჭულას პასუხები', () => {
  it('უცნობ კითხვაზე პასუხს არ იგონებს', async () => { for (const q of ['როგორ დავამზადო ომლეტი', 'ვინ არის მესი', 'ფოტოსინთეზი რა არის', 'რატომ არის ცა ლურჯი', 'რა ამინდია თბილისში', 'რა გემო აქვს ნამცხვარს']) expect((await ask(q, table())).kind, q).not.toBe('answer'); });
  it('ცდის დასკვნას დროზე ადრე არ ამბობს', async () => {
    for (const e of experiments) { const a = await ask(e.question, table(start(e.id))); expect(a.kind, e.id).toBe('hint'); expect(a.next!.reply().body).toBe(e.result); const o = offers(table(start(e.id))).find((x) => x.ask.includes('ნაბიჯი'))!.reply!(); expect(o.kind).toBe('hint'); expect(String(o.body)).not.toContain(e.steps[0].why); expect(o.next!.reply().next!.reply().body).toBe(e.steps[0].why); }
    const p = start('motor' in Object.fromEntries(experiments.map((e) => [e.id, 1])) ? 'motor' : experiments.find((e) => e.items[0].def === 'frame')!.id), hidden = search('რატომ ბრუნავს ჩარჩო კოლექტორით', undefined, (x) => x.step?.id === p.experiment); expect(hidden.some((f) => f.p.step?.id === p.experiment)).toBe(false);
  });
  it('მაგიდაზე მომხდარს ხედავს', async () => {
    const p = start(experiments.find((e) => e.items[0].def === 'frame')!.id), q = p.items[0]; q.p = { ...q.p, mode: 0, ring: 2, current: 1.5 }; const t = table(p); t.motion.rigs[q.uuid] = { phi: 0, w: 0, turns: 0, still: 1 };
    expect(offers(t)[0].ask).toBe('რატომ გაჩერდა ჩარჩო?'); const a = await ask('რატომ გაჩერდა?', t); expect(a.kind).toBe('answer'); expect(String(a.body)).toContain('კოლექტორი'); expect(a.at).toBe(q.uuid);
    expect(String((await ask('რატომ გაჩნდა ნაპერწკალი?', table(undefined, { spark: 2 }))).body)).toContain('3 MV/m');
  });
  it('ყოველ მდგომარეობაში 1–4 კითხვას გვთავაზობს და ყველას პასუხობს', async () => { for (const e of experiments) for (let passed = 0; passed <= e.steps.length; passed++) { const t = table(start(e.id), { passed }), list = offers(t); expect(list.length).toBeGreaterThan(0); expect(list.length).toBeLessThan(5); for (const o of list) expect((o.reply?.() ?? (await ask(o.ask, t))).kind, `${e.id}: ${o.ask}`).not.toBe('unknown'); } });
  it('პასუხის წყარო იცვლება (მომავალი ენობრივი მოდელისთვის)', async () => { setSource({ name: 'ცდა', answer: async ({ text, found }) => ({ kind: 'answer', body: `${text}|${found[0].p.page}` }) }); expect((await ask('რა არის ძაბვა?', table())).body).toBe('რა არის ძაბვა?|voltage'); setSource(local); });
});

describe('ცდა შემთხვევითი შეხების შემდეგ არ იჭედება', () => {
  const view = (p: LabProject) => table(p), slips = experiments.flatMap((e) => e.steps.flatMap((s, n) => (s.slips ?? []).map((x) => ({ e, n, x }))));
  const spoil: Record<string, Partial<LabProject['items'][number]>[]> = { electroscope: [{ q: -7 }, { ground: true, q: 0 }, { q: 0 }], influence: [{ q: 12 }, { q: 0 }], cage: [{ q: 30 }] };
  it.each(slips.map((s) => [`${s.e.id} ${s.n + 1}: ${s.x.button}`, s] as const))('%s', (_, { e, n, x }) => {
    const target = e.id === 'electroscope' ? 0 : 1, bad = spoil[e.id].map((c) => { const p = open(e); p.items[target] = { ...p.items[target], ...c }; return p; }).filter((p) => x.when(view(p))); expect(bad.length).toBeGreaterThan(0);
    for (const p of bad) { const items = mend(e, x, p.items), v = view({ ...p, items }); if (x.back === undefined) expect(x.when(v)).toBe(false); expect(items).toHaveLength(p.items.length); }
    expect(slipOf(e, x.back ?? n, view({ ...open(e), items: mend(e, x, bad[0].items) }))?.button).not.toBe(x.button);
  });
});
