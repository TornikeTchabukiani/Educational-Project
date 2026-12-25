import { describe, expect, it } from 'vitest';
import * as P from '../src/lab/physics';
import * as M from '../src/lab/motion';
import type { LabDef, LabItem } from '../src/lab/types';
import { chapters } from '../src/content/chapters';
import { experiments, open } from '../src/lab/experiments';
import { labItems } from '../src/lab/items';
import { parseLab } from '../src/lab/store';
import { fit } from '../src/ui/LabChart';

let n = 0;
const item = (def: LabDef, x: number, z: number, q = 0, more: Partial<LabItem> = {}): LabItem => ({ uuid: `i${n++}`, def, x, z, q, rot: 0, ...more });
const NC = 1e-9;
const calm = (b: LabItem, items = [b]) => { let a: P.Arm = { angle: 40, speed: 0 }; for (let i = 0; i < 1500; i++) a = P.stepArm(b, items, a, 0.02); return a.angle; };

describe('ლაბორატორიის ფიზიკა', () => {
  it('ერთი ბურთულის ველი და პოტენციალი კულონის კანონს ემთხვევა', () => {
    const { sources } = P.solve([item('ball', 0, 0, 20)]), [ex, ez, v] = P.fieldAt(sources, 0.1, 0);
    expect(ex).toBeCloseTo((P.K * 20 * NC) / 0.01, 3); expect(ez).toBeCloseTo(0, 6); expect(v).toBeCloseTo((P.K * 20 * NC) / 0.1, 6);
    expect(P.fieldAt(sources, 0.005, 0)).toEqual([0, 0, (P.K * 20 * NC) / 0.02]);
  });
  it('ლითონის ბურთულის ზედაპირი გარე ველშიც ერთ პოტენციალზეა', () => {
    const { sources } = P.solve([item('ball', 0, 0, 0), item('ball', 12, 0, 40)]), at = [0, 1, 2, 3, 4, 5].map((k) => P.fieldAt(sources, 0.0201 * Math.cos(k), 0.0201 * Math.sin(k))[2]);
    expect((Math.max(...at) - Math.min(...at)) / at[0]).toBeLessThan(0.05); expect(P.fieldAt(sources, 0, 0)[0]).toBe(0);
  });
  it('ველი პოტენციალის კლების მიმართულებითაა და მის დახრილობას უდრის', () => {
    const { sources } = P.solve([item('ball', 0, 0, 20), item('plate', 10, 12, -30, { rot: 30 }), item('ebonite', 30, -10, -25)]), h = 1e-5, x = 0.07, z = 0.03, [ex, ez] = P.fieldAt(sources, x, z);
    expect(-(P.fieldAt(sources, x + h, z)[2] - P.fieldAt(sources, x - h, z)[2]) / (2 * h) / ex).toBeCloseTo(1, 3); expect(-(P.fieldAt(sources, x, z + h)[2] - P.fieldAt(sources, x, z - h)[2]) / (2 * h) / ez).toBeCloseTo(1, 3);
  });
  it('ორ ფირფიტას შორის ველი თითქმის ერთგვაროვანია', () => {
    const { sources } = P.solve([item('plate', 0, -2.5, 40), item('plate', 0, 2.5, -40)]), e = [-1, 0, 1].map((z) => P.fieldAt(sources, 0, z / 100)[1]); expect(Math.max(...e) / Math.min(...e)).toBeLessThan(1.06);
    const inf = (40 * NC) / (0.16 * 0.12) / 8.854e-12; expect(e[1]).toBeGreaterThan(0.6 * inf); expect(e[1]).toBeLessThan(inf);
  });
  it('შეხებული ერთნაირი ბურთულები მუხტს შუაზე იყოფს', () => {
    const a = item('ball', 0, 0, 30), b = item('ball', 4, 0, 0), [x, y] = P.settle([a, b], [a, b]); expect(x.q).toBeCloseTo(15, 2); expect(y.q).toBeCloseTo(15, 2);
  });
  it('დამუხტული ჯოხის სიახლოვეს შეხებულ ბურთულებს საპირისპირო მუხტი აქვს', () => {
    const a = item('ball', 0, 0), b = item('ball', 4, 0), r = item('ebonite', 28, 0, -40), [x, y] = P.settle([a, b, r], [a, b, r]); expect(x.q).toBeLessThan(-1); expect(y.q).toBeGreaterThan(1); expect(x.q + y.q).toBeCloseTo(0, 4);
  });
  it('ხახუნისას მუხტების ჯამი უცვლელია და ნიშანი ტრიბოელექტრულ რიგს შეესაბამება', () => {
    for (const [rod, cloth, sign] of [['ebonite', 'wool', -1], ['glass', 'silk', 1], ['glass', 'wool', 1], ['ebonite', 'silk', -1]] as const) { const [r, c] = P.rub(item(rod, 0, 0), item(cloth, 0, 0), 60); expect(Math.sign(r.q)).toBe(sign); expect(r.q + c.q).toBeCloseTo(0, 9); }
    let list = [item('ebonite', 10, 0), item('wool', 0, 0)]; for (let i = 0; i < 40; i++) list = P.settle(list, [{ ...list[0], x: 10 + (i % 2) * 4 }, list[1]]); expect(list[0].q).toBeLessThan(-50); expect(list[0].q + list[1].q).toBeCloseTo(0, 4);
  });
  it('ელექტროსკოპი: მიახლოება, შეხება და დამუხტვა გავლენით', () => {
    const e = item('electroscope', 0, 0), far = item('ebonite', 60, 30, -50), close = { ...far, x: 25, z: 0 }, deg = (list: LabItem[]) => P.leafAngle(P.solve(list).leaves.get(e.uuid)!);
    expect(deg([e, far])).toBeLessThan(12); expect(deg([e, close])).toBeGreaterThan(20);
    // მიახლოებისას მუხტი არ იცვლება, ფურცლებზე კი ჯოხის ნიშნის მუხტია
    expect(P.solve([e, close]).charge.get(e.uuid)).toBeCloseTo(0, 6); expect(P.solve([e, close]).leaves.get(e.uuid)!).toBeLessThan(0);
    const [held] = P.settle([e, close], [{ ...e, ground: true }, close]); expect(held.q).toBeGreaterThan(1); expect(P.solve([held, close]).leaves.get(e.uuid)!).toBeCloseTo(0, 6);
    expect(P.solve([{ ...held, ground: false }]).leaves.get(e.uuid)!).toBeGreaterThan(1);
    const touch = { ...far, x: 22.1, z: 0 }, [charged] = P.settle([e, close], [e, touch]); expect(charged.q).toBeLessThan(-3);
  });
  it('ფურცლების კუთხე მუხტთან ერთად იზრდება', () => { expect(P.leafAngle(0)).toBeLessThan(0.01); expect(P.leafAngle(4)).toBeGreaterThan(P.leafAngle(2)); expect(P.leafAngle(-4)).toBe(P.leafAngle(4)); });
  it('გრეხითი სასწორით კულონის კანონი მიიღება', () => {
    const rows = [0, 40, 90, 160, 260].map((head) => { const b = item('balance', 0, 0, 20, { q2: 20, head }); return P.armReading(b, calm(b)); });
    for (const w of rows) expect(w.contact).toBe(false); const x = rows.map((w) => Math.log(w.r)), y = rows.map((w) => Math.log(w.force)), mx = x.reduce((a, b) => a + b) / 5, my = y.reduce((a, b) => a + b) / 5, slope = x.reduce((a, v, i) => a + (v - mx) * (y[i] - my), 0) / x.reduce((a, v) => a + (v - mx) ** 2, 0);
    expect(slope).toBeGreaterThan(-2.05); expect(slope).toBeLessThan(-1.9); const w = rows[0]; expect((w.force * 1e-3 * (w.r / 100) ** 2) / (20 * NC) ** 2 / P.K).toBeCloseTo(1, 1);
  });
  it('სხვადასხვა ნიშნის მუხტები სასწორში ერთმანეთს ეხება', () => { const b = item('balance', 0, 0, 20, { q2: -20 }); let a: P.Arm = { angle: 40, speed: 0 }, hit = false; for (let i = 0; i < 600; i++) { const s = P.stepArm(b, [b], a, 0.02); a = s; hit ||= s.contact; } expect(hit).toBe(true); });
  it('საგნები ერთმანეთში არ გადის', () => {
    const b = item('ball', 0, 0); for (const o of [item('ball', 1, 0.5), item('plate', 0, 1, 0, { rot: 20 }), item('electroscope', 1, 1), item('wool', 0, 0)]) { const q = P.place(o, [b]); expect(P.gap(q, b, false)).toBeGreaterThan(-0.05); expect(P.gap(q, b, true)).toBeGreaterThan(-0.05); }
    const rod = P.place(item('ebonite', 12, 0.4), [b]); expect(P.gap(rod, b, true)).toBeGreaterThan(-0.05);
  });
  it('ეკვიპოტენციალი წრეა, ველის წირი კი მუხტიდან მუხტამდე მიდის', () => {
    const one = P.solve([item('ball', 0, 0, 20)]).sources, c = P.contour(P.potentialGrid(one), 1000), r = (P.K * 20 * NC) / 1000 * 100; expect(c.length).toBeGreaterThan(40); for (let i = 0; i < c.length; i += 2) expect(Math.abs(Math.hypot(c[i], c[i + 1]) - r)).toBeLessThan(0.15);
    const lines = P.fieldLines(P.solve([item('ball', -10, 0, 20), item('ball', 10, 0, -20)]).sources), done = lines.filter((l) => { const [x, z] = l[l.length - 1]; return Math.hypot(x - 10, z) < 2.6; }); expect(lines.length).toBeGreaterThan(14); expect(done.length).toBeGreaterThan(10);
  });
});

describe('ლაბორატორიის ცდები და ფაილი', () => {
  const pages = new Set(chapters.flatMap((c) => c.pages.map((q) => q.id)));
  it('ყველა საგანსა და ცდას არსებული სტატია აქვს', () => { for (const d of Object.values(labItems)) expect(pages.has(d.article), d.id).toBe(true); for (const e of experiments) expect(pages.has(e.article), e.id).toBe(true); });
  it('ცდის საგნები ერთმანეთს არ ეხება და დასაწყისში ნაბიჯი შესრულებული არ არის', () => { for (const e of experiments) { const p = open(e); p.items.forEach((a, i) => p.items.slice(i + 1).forEach((b) => { expect(P.gap(a, b, false)).toBeGreaterThan(0); expect(P.gap(a, b, true)).toBeGreaterThan(0); })); for (const s of e.steps.slice(0, 1)) expect(s.done({ project: p, solved: P.solve(p.items), motion: M.still(), axis: 'r' })).toBe(false); } });
  it('ფაილი უცვლელად იხსნება, უცხო ფაილი კი არა', () => { for (const e of experiments) { const p = open(e); expect(parseLab(JSON.stringify(p))).toEqual(p); } expect(() => parseLab('{"format":"electro-project"}')).toThrow('სახელოსნოში'); expect(() => parseLab('{}')).toThrow(); expect(() => parseLab(JSON.stringify({ ...open(experiments[0]), items: [{ uuid: 'a', def: 'toString', x: 0, z: 0 }] }))).toThrow('უცნობი'); });
  it('გრაფიკის წრფე ნულზე გადის', () => { const f = fit([1, 2, 3].map((x) => ({ x, y: 2 * x, group: 0 })))!; expect(f.slope).toBeCloseTo(2, 9); expect(f.off).toBeCloseTo(0, 9); });
});

describe('ურთიერთქმედება', () => {
  const pair = (a: LabItem, b: LabItem) => { const s = P.solve([a, b]).sources; return [P.forceOn(s, a.uuid), P.forceOn(s, b.uuid)]; };
  it('მოქმედება უკუქმედების ტოლია ყველა საგანს შორის', () => {
    const list = [item('ball', 0, 0, 30), item('plate', 9, 1, -40, { rot: 70 }), item('metal', -9, 2, 20, { rot: 80 }), item('ebonite', 30, -8, -40), item('pendulum', 2, 14, 5)], s = P.solve(list).sources; let x = 0, z = 0, top = 0;
    for (const q of list) { const f = P.forceOn(s, q.uuid); x += f[0]; z += f[1]; top = Math.max(top, Math.hypot(...f)); expect(Math.hypot(...f)).toBeGreaterThan(1e-6); } expect(Math.hypot(x, z) / top).toBeLessThan(1e-6);
  });
  it('შორს მდგომ ბურთულებს შორის ძალა კულონის კანონს ემთხვევა', () => { const [f] = pair(item('ball', 0, 0, 30), item('ball', 25, 0, 30)); expect(f[0] / -((P.K * (30 * NC) ** 2) / 0.0625)).toBeCloseTo(1, 2); });
  it('დამუხტული ფირფიტა ნეიტრალურ ბურთულას იზიდავს', () => { const [, f] = pair(item('plate', 0, 0, 60), item('ball', 0, 6, 0)); expect(f[1]).toBeLessThan(-1e-5); });
  it('ლითონის ფირფიტა ერთ პოტენციალზეა და მასთან ახლოს ველი მართობულია', () => {
    const p = item('metal', 0, 0, 0), s = P.solve([p, item('ball', 0, 8, 40)]); expect(s.charge.get(p.uuid)).toBeCloseTo(0, 3); const v = [-6, -3, 0, 3, 6].map((x) => P.fieldAt(s.sources, x / 100, 0)[2]); expect((Math.max(...v) - Math.min(...v)) / v[2]).toBeLessThan(0.12);
    const q = s.sources.filter((o) => o.owner === p.uuid); expect(q[8].q).toBeLessThan(0); expect(q[0].q).toBeGreaterThan(0);
  });
  it('დამიწებულ ფირფიტაზე საპირისპირო მუხტი ჩნდება', () => { const p = item('metal', 0, 0, 0, { ground: true }), [q] = P.relax([p, item('ball', 0, 6, 40)]); expect(q.q).toBeLessThan(-12); expect(q.q).toBeGreaterThan(-40); });
  it('ფირფიტასთან შეხებისას მუხტი ნაწილდება, ჯამი კი უცვლელია', () => { const a = item('metal', 0, 0, 40), b = item('ball', 0, 2.3, 0), r = P.relax([a, b]); expect(r[0].q + r[1].q).toBeCloseTo(40, 3); expect(r[1].q).toBeGreaterThan(2); expect(r[1].q).toBeLessThan(15); });
  it('ორ დამუხტულ ფირფიტას შორის ამონახსნი მდგრადია', () => { const s = P.solve([item('metal', 0, -2, 60), item('metal', 0, 2, -60)]), [a, b] = [...s.volts.values()]; expect(a).toBeGreaterThan(1000); expect(a + b).toBeCloseTo(0, -1); const c = (120 * NC) / (a - b) / 2, ideal = (8.854e-12 * 0.16 * 0.12) / 0.04; expect(c / ideal).toBeGreaterThan(1); expect(c / ideal).toBeLessThan(2.6); });
  it('ნაპერწკალი მხოლოდ ძლიერ ველში ჩნდება და პოტენციალებს ათანაბრებს', () => {
    const a = item('ball', 0, 0, 100), b = item('ball', 4.6, 0, 0), far = { ...b, x: 12 }; expect(P.spark([a, far], P.solve([a, far]))).toBeUndefined(); const hit = P.spark([a, b], P.solve([a, b])); expect(hit).toEqual([a.uuid, b.uuid]);
    const r = P.relax([a, b], {}, [hit!]); expect(r[0].q).toBeCloseTo(50, 0); expect(P.spark(r, P.solve(r))).toBeUndefined();
  });
});

describe('მოძრავი საგნები', () => {
  const run = (list: LabItem[], seconds: number, m = M.still(), each?: (l: LabItem[], m: M.Motion) => void) => { let dirty = true; for (let t = 0; t < seconds; t += 0.016) { const r = M.advance(list, m, 0.016, dirty); dirty = r.moving || r.items !== list; list = r.items; each?.(list, m); } return { list, m }; };
  it('ძაფზე დაკიდებული ბურთულა ძალის შესაბამისი კუთხით გადაიხრება', () => {
    const a = item('pendulum', 0, 0, 10), b = item('ball', 12, 0, 20), { list, m } = run([a, b], 8), s = m.swings[a.uuid], f = P.forceOn(P.solve(list, M.pose(m)).sources, a.uuid); expect(s.x).toBeLessThan(-1);
    expect(s.x / Math.sqrt(22 ** 2 - s.x ** 2) / (f[0] / (M.BALL_MASS * 9.81))).toBeCloseTo(1, 1);
  });
  it('ნეიტრალური ბურთულა დამუხტულს მიეკვრება, მისგან მუხტს იღებს და განიზიდება', () => { const a = item('pendulum', 0, 0, 0), b = item('ball', 4.5, 0, 60), { list, m } = run([a, b], 5); expect(list[0].q).toBeGreaterThan(1); expect(m.swings[a.uuid].x).toBeLessThan(0); expect(list[0].q + list[1].q).toBeCloseTo(60, 2); });
  it('ბურთულა ორ დამუხტულ ლითონის ფირფიტას შორის ქანაობს და მუხტს გადაიტანს', () => {
    let hits = 0, side = 0; const a = item('metal', 0, -3, 60), b = item('metal', 0, 3, -60), p = item('pendulum', 0, 0, 0), { list } = run([a, b, p], 4, { ...M.still(), swings: { [p.uuid]: { x: 0, z: 1.66, vx: 0, vz: 20, touch: [] } } }, (_, m) => { const z = m.swings[p.uuid].z, s = z > 1.4 ? 1 : z < -1.4 ? -1 : 0; if (s && s !== side) { side = s; hits++; } });
    expect(hits).toBeGreaterThan(5); expect(Math.abs(list[0].q)).toBeLessThan(55); expect(list.reduce((x, q) => x + q.q, 0)).toBeCloseTo(0, 2);
  });
  it('ელექტრონი ველის საწინააღმდეგოდ მოძრაობს და ენერგიას პოტენციალთა სხვაობის მიხედვით იძენს', () => {
    const plus = item('ball', 20, 0, 40), e = item('particle', 0, 0, -1), f = M.launch(e), list = [plus, e], s = P.solve(list).sources, v0 = P.fieldAt(s, 0, 0)[2]; for (let i = 0; i < 400 && f.x < 12; i++) M.fly(e, f, list, {}, 0.01); expect(f.x).toBeGreaterThan(11); expect(Math.abs(f.z)).toBeLessThan(0.01);
    const v = M.speedOf(e, f), dv = P.fieldAt(s, f.x / 100, 0)[2] - v0; expect(v ** 2 / (2 * M.RATIO.electron * dv)).toBeCloseTo(1, 1); for (let i = 0; i < 400 && !f.over; i++) M.fly(e, f, list, {}, 0.01); expect(f.hit).toBe(plus.uuid);
  });
  it('დამუხტული ჯოხი ქაღალდის ნაგლეჯებს იზიდავს, დაუმუხტავი კი არა', () => { const t = item('bits', 0, 0), rod = (q: number) => item('ebonite', 10, 0, q), up = (q: number) => run([t, rod(q)], 1).m.bits[t.uuid].filter((b) => b.mode === 'stuck').length; expect(up(0)).toBe(0); expect(up(-50)).toBeGreaterThan(6); });
});
