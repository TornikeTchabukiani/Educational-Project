import { describe as group, expect, it } from 'vitest';
import { ask, offers, type Table } from '../src/bot/brain';
import { plainText } from '../src/bot/knowledge';
import { decline, inventory, stories } from '../src/bot/scene';
import { Bench } from '../src/lab/bench';
import { experiments, open } from '../src/lab/experiments';
import { labItems } from '../src/lab/items';
import { emptyLab } from '../src/lab/store';
import type { LabDef, LabItem } from '../src/lab/types';

const set = (...l: [LabDef, number, number, number?, Partial<LabItem>?][]) => { const b = new Bench({ ...emptyLab(), items: l.map(([def, x, z, q = 0, more], i) => ({ uuid: `i${i}`, def, x, z, q, rot: 0, ...more })) }); b.wait(6); return b; };
const table = (b: Bench): Table => ({ ...b.view, passed: 0 }), say = async (q: string, b: Bench) => { const a = await ask(q, table(b)); return { ...a, text: plainText(a.body) }; };
const swing = () => set(['metal', -20, 0, -40, { rot: 90 }], ['pendulum', 0, 0, 20], ['metal', 25, 0, 40, { rot: 90 }]);

group('ხუთკუნჭულა თავისუფალ მაგიდას აღწერს', () => {
  it('ორ ფირფიტას შორის დაკიდებული ბურთულა', async () => {
    const b = swing(), a = await say('რა ხდება მაგიდაზე?', b); expect(a.text).toContain('ორი ლითონის ფირფიტა'); expect(a.text).toContain('მას უარყოფითი ლითონის ფირფიტა იზიდავს, დადებითი ლითონის ფირფიტა კი განიზიდავს'); expect(a.text).toContain('უარყოფითი ლითონის ფირფიტისკენ არის გადახრილი'); expect(a.link?.page).toBe('coulomb');
    for (const q of ['რატომ გადაიხარა ბურთულა?', 'რატომ მოძრაობს?', 'რა ძალა მოქმედებს ბურთულაზე?', 'აღწერე რა ხდება', 'რა ხდება']) expect((await say(q, b)).text, q).toContain('ბურთულა დადებითად'); expect(offers(table(b)).map((o) => o.ask).slice(0, 2)).toEqual(['რა ხდება მაგიდაზე?', 'რატომ გადაიხარა ბურთულა?']);
  });
  it('მუხტის გარეშე მოვლენას არ იგონებს', async () => { expect((await say('რა ხდება მაგიდაზე', set(['ball', -10, 0], ['ball', 10, 0]))).text).toContain('არც ერთი საგანი არ არის დამუხტული'); expect((await say('რა ხდება მაგიდაზე', set())).text).toContain('მაგიდა ცარიელია'); });
  it('მიზიდვა, განზიდვა და გავლენა', async () => { const t = async (x: number, y: number) => (await say('რა ხდება აქ', set(['ball', -5, 0, x], ['ball', 5, 0, y]))).text; expect(await t(50, 50)).toContain('განიზიდავს'); expect(await t(50, -50)).toContain('სხვადასხვა ნიშნის'); expect(await t(80, 0)).toContain('არმქონე ლითონის ბურთულას იზიდავს'); });
  it('მაგნიტები, კომპასი და სადენი', async () => { expect((await say('რა ხდება მაგიდაზე', set(['magnet', -9, 0], ['magnet', 9, 0]))).text).toContain('სხვადასხვა პოლუსებია'); expect((await say('რატომ მობრუნდა კომპასი', set(['wire', 0, 0, 0, { p: { current: 15 } }], ['compass', 0, 8]))).text).toContain('ველის მიმართულებით დგება'); expect((await say('რა ხდება მაგიდაზე', set(['compass', 0, 8]))).text).toContain('დედამიწის'); });
  it('ზოგადი კითხვა ისევ სტატიიდან პასუხდება', async () => { const b = swing(); expect((await ask('რატომ იზიდავს მაგნიტი რკინას?', table(b))).link?.page).toBe('magnet'); expect((await ask('რა ხდება ტრანსფორმატორში?', table(b))).link?.page).toBe('transformer'); expect((await ask('რა არის ძაბვა?', table(b))).link?.page).toBe('voltage'); });
  it('ნებისმიერ საგანსა და ცდაზე აქვს სათქმელი', async () => {
    for (const d of Object.keys(labItems) as LabDef[]) { const a = await say('რა ხდება მაგიდაზე?', set([d, 0, 0])); expect(a.kind).toBe('answer'); expect(a.text, d).toContain('მაგიდაზე'); expect(a.text, d).not.toMatch(/undefined|NaN|\.\./); }
    for (const e of experiments) { const b = new Bench(open(e)); b.wait(1); const a = await say('რა ხდება მაგიდაზე?', b); expect(a.text, e.id).toContain(inventory(b.project.items)); expect(a.text.length, e.id).toBeGreaterThan(inventory(b.project.items).length); expect(a.text).not.toMatch(/undefined|NaN/); for (const s of stories(b.view)) expect(s.text.length).toBeGreaterThan(15); }
  });
  it('სახელს სწორად აბრუნებს', () => { expect(decline('დაკიდებული ბურთულა', 'dat')).toBe('დაკიდებულ ბურთულას'); expect(decline('უარყოფითი ლითონის ფირფიტა', 'gen')).toBe('უარყოფითი ლითონის ფირფიტის'); expect(decline('ებონიტის ჯოხი', 'dat')).toBe('ებონიტის ჯოხს'); });
});
