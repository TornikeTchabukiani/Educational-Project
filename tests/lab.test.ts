import * as R from '../src/lab/rigs';
import { labs } from '../src/content/labs';
import { experiments as allExperiments } from '../src/lab/experiments';
import { labItems as info } from '../src/lab/items';
import { describe, expect, it } from 'vitest';
import * as P from '../src/lab/physics';
import * as M from '../src/lab/motion';
import * as G from '../src/lab/magnet';
import * as D from '../src/lab/devices';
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
  it('ეკვიპოტენციალი წრეა, ძალწირი კი მუხტიდან მუხტამდე მიდის', () => {
    const one = P.solve([item('ball', 0, 0, 20)]).sources, c = P.contour(P.potentialGrid(one), 1000), r = (P.K * 20 * NC) / 1000 * 100; expect(c.length).toBeGreaterThan(40); for (let i = 0; i < c.length; i += 2) expect(Math.abs(Math.hypot(c[i], c[i + 1]) - r)).toBeLessThan(0.15);
    const lines = P.fieldLines(P.solve([item('ball', -10, 0, 20), item('ball', 10, 0, -20)]).sources), done = lines.filter((l) => { const [x, z] = l[l.length - 1]; return Math.hypot(x - 10, z) < 2.6; }); expect(lines.length).toBeGreaterThan(14); expect(done.length).toBeGreaterThan(10);
  });
});

describe('ლაბორატორიის ცდები და ფაილი', () => {
  const pages = new Set(chapters.flatMap((c) => c.pages.map((q) => q.id)));
  it('ყველა საგანსა და ცდას არსებული სტატია აქვს', () => { for (const d of Object.values(labItems)) expect(pages.has(d.article), d.id).toBe(true); for (const e of experiments) expect(pages.has(e.article), e.id).toBe(true); });
  it('ცდის საგნები ერთმანეთს არ ეხება და დასაწყისში ნაბიჯი შესრულებული არ არის', () => { for (const e of experiments) { const p = open(e); p.items.forEach((a, i) => p.items.slice(i + 1).forEach((b) => { expect(P.gap(a, b, false)).toBeGreaterThan(0); expect(P.gap(a, b, true)).toBeGreaterThan(0); })); for (const s of e.steps.slice(0, 1)) expect(s.done({ project: p, solved: P.solve(p.items), motion: M.still(), axis: 'r', grain: 2.4 })).toBe(false); } });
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

describe('ფარადეის გალია', () => {
  it('გალიის შიგნით გარე მუხტის ველი თითქმის ქრება', () => { const b = item('ball', -20, 0, 60), c = item('cage', 10, 0), e = (l: LabItem[]) => Math.hypot(...P.fieldAt(P.solve(l).sources, 0.1, 0).slice(0, 2) as [number, number]); expect(e([b, c]) / e([b])).toBeLessThan(0.08); expect(e([b, { ...c, lift: true }])).toBeCloseTo(e([b]), 6); });
  it('გალიის შიგნით მოთავსებული მუხტი გარეთაც ჩანს, დამიწების შემდეგ კი თითქმის ქრება', () => { const b = item('ball', 10, 0, 40), c = item('cage', 10, 0), at = (l: LabItem[]) => P.fieldAt(P.solve(l).sources, -0.1, 0)[0]; const open = at([b, c]), closed = at(P.relax([b, { ...c, ground: true }])); expect(Math.abs(open)).toBeGreaterThan(5000); expect(Math.abs(closed / open)).toBeLessThan(0.02); });
  it('დამიწებული გალია შიგნით მოთავსებული მუხტის ტოლ საპირისპირო მუხტს იღებს', () => { const s = P.solve([item('ball', 1, 0, 100), item('cage', 0, 0, 0, { ground: true })]); expect(s.charge.get('cage-1') ?? [...s.charge.values()][1]).toBeCloseTo(-100, 0); });
  it('გალიის კედელში საგანი არ გადის, შიგნით კი ეტევა', () => { const c = item('cage', 0, 0); expect(P.gap(item('sensor', 0, 0), c, false)).toBeGreaterThan(5); const q = P.place(item('ball', 7.5, 0), [c]); expect(Math.abs(Math.hypot(q.x, q.z) - 8)).toBeGreaterThan(2.3); });
});

describe('მაგნიტური ველი', () => {
  it('სადენის ველი 1/r-ის პროპორციულია და წრეზეა მიმართული', () => { const f = G.magnetics([item('wire', 0, 0, 0, { p: { current: 10 } })]), [x, z] = G.bAt(f, 0.05, 0); expect(x).toBeCloseTo(0, 9); expect(z).toBeCloseTo(-4e-5, 8); expect(G.bAt(f, 0, 0.1)[0]).toBeCloseTo(2e-5, 8); });
  it('ერთი მიმართულების დენები ერთმანეთს იზიდავს', () => { const a = item('wire', 0, 0, 0, { p: { current: 20 } }), b = item('wire', 5, 0, 0, { p: { current: 20 } }), f = G.mForce(G.magnetics([a, b]), a); expect(f.x).toBeCloseTo((2e-7 * 400 * 0.4) / 0.05, 6); expect(G.mForce(G.magnetics([a, { ...b, p: { current: -20 } }]), a).x).toBeLessThan(0); });
  it('მაგნიტის ველი ჩრდილოეთ პოლუსიდან გამოდის და შორს 1/r³-ის პროპორციულია', () => { const f = G.magnetics([item('magnet', 0, 0)]); expect(G.bAt(f, 0.08, 0)[0]).toBeGreaterThan(1e-3); expect(G.bAt(f, 0.3, 0)[0] / G.bAt(f, 0.6, 0)[0]).toBeCloseTo(8.3, 0); });
  it('საპირისპირო პოლუსები იზიდავს, ერთნაირი განიზიდავს და მაგნიტები თავად მოძრაობს', () => {
    const a = item('magnet', -8, 0), b = item('magnet', 4.5, 0), run = (l: LabItem[]) => { for (let i = 0; i < 200; i++) l = G.slide(l, 0.03, l[0].uuid); return l[1]; }; expect(run([a, b]).x).toBeLessThan(3.2); const c = run([a, { ...b, rot: 180 }]); expect(Math.hypot(c.x + 8, c.z)).toBeGreaterThan(12);
  });
  it('რკინის ბურთულას ორივე პოლუსი იზიდავს', () => { const i = item('iron', 9, 0); for (const rot of [0, 180]) { const m = item('magnet', 0, 0, 0, { rot }); expect(G.mForce(G.magnetics([m, i]), i).x).toBeLessThan(-0.01); } });
  it('კოჭაში ძაბვა მხოლოდ ნაკადის ცვლილებისას ჩნდება და სიჩქარესა და ხვიების რიცხვს მიჰყვება', () => {
    const peak = (speed: number, turns: number) => { let l = [item('coil', 0, 0, 0, { p: { turns } }), item('magnet', -24, 0)]; const m = M.still(); m.coils[l[0].uuid] = { emf: 0, peak: 0, run: { id: l[1].uuid, at: -24, from: -24, speed, done: false } }; for (let t = 0; t < 48 / speed + 1; t += 0.004) l = M.advance(l, m, 0.004, false).items; expect(Math.abs(m.coils[l[0].uuid].emf)).toBeLessThan(1e-3); return Math.abs(m.coils[l[0].uuid].peak); };
    const a = peak(20, 300); expect(a).toBeGreaterThan(0.02); expect(peak(40, 300) / a).toBeGreaterThan(1.75); expect(peak(20, 600) / a).toBeCloseTo(2, 1);
  });
  it('კომპასი დედამიწის ველს უჩვენებს, დენიან სადენთან კი გადაიხრება', () => { const c = item('compass', 5, 0), w = item('wire', 0, 0, 0, { p: { current: 0 } }), run = (l: LabItem[]) => { const m = M.still(); for (let i = 0; i < 600; i++) M.advance(l, m, 0.016, false); return m.needles[c.uuid].angle; }; expect(run([c, w])).toBeCloseTo(-90, 0); const d = item('compass', 0, 5), m = M.still(); for (let i = 0; i < 600; i++) M.advance([d, { ...w, p: { current: 10 } }], m, 0.016, false); expect(m.needles[d.uuid].angle).toBeCloseTo((-Math.atan(25 / 40) * 180) / Math.PI, 0); });
  it('მაგნიტის ძალწირი ჩაკეტილია: სამხრეთ პოლუსზე ბრუნდება', () => { const q = item('magnet', 0, 0), l = G.bLines(G.magnetics([q]), [q], 14, [60, 35]); expect(l.length).toBeGreaterThan(8); expect(l.filter((x) => { const e = x[x.length - 1]; return Math.hypot(e[0] + 4.6, e[1]) < 2; }).length).toBeGreaterThan(5); });
});

describe('ხელსაწყოები', () => {
  it('ელექტრონების კონის რადიუსი mv/eB-ია და e/m სწორად გამოდის', () => { const q = item('beam', 0, 0, 0, { p: { volt: 250, current: 1.5 } }), { r, b } = D.beam(q); expect(r).toBeGreaterThan(3); expect(r).toBeLessThan(6); expect((2 * 250) / (b * r * 0.01) ** 2).toBeCloseTo(1.7588e11, -9); expect(D.beamPath({ ...q, p: { volt: 150, current: 2 } }).closed).toBe(true); });
  it('მაგნიტი სპილენძის მილში წამობით ვარდება, პლასტმასის მილში კი თავისუფლად', () => { const t = (p: Record<string, number>) => D.fallTime(item('pipe', 0, 0, 0, { p })); expect(t({ stuff: 3 })).toBeCloseTo(Math.sqrt(0.8 / 9.81), 2); expect(t({ stuff: 0, wall: 1.5 })).toBeGreaterThan(4); expect(t({ stuff: 0, wall: 3 }) / t({ stuff: 0, wall: 1.5 })).toBeCloseTo(2, 1); expect(t({ stuff: 0, wall: 1.5, slit: 1 })).toBeLessThan(1.2); });
  it('წვეთის მუხტი შემაჩერებელი ძაბვითა და ვარდნის სიჩქარით ელემენტარული მუხტის ჯერადი გამოდის', () => { for (let i = 0; i < 40; i++) { const o = D.newDroplet(), v = -D.dropSpeed(o, 0); let a = 0, b = 700; for (let k = 0; k < 60; k++) { const m = (a + b) / 2; if (D.dropSpeed(o, m) < 0) a = m; else b = m; } expect(a).toBeLessThan(500); expect(D.dropCharge(v, a).q / D.E_CHARGE).toBeCloseTo(o.n, 4); } const q = [1, 2, 3, 5].map((n) => n * 1.6); expect(D.misfit(q, 1.6)).toBeLessThan(1e-9); expect(D.misfit(q, 2.2)).toBeGreaterThan(0.15); });
});
describe('შეერთებული მაგნიტები', () => { it('ერთმანეთს მიკრული წყვილი თავისით აღარ მოძრაობს', () => { let l = [item('magnet', -6, 0), item('magnet', 6, 3, 0, { rot: 30 })]; for (const dt of [0.016, 0.05]) { l = [item('magnet', -6, 0), item('magnet', 6, 3, 0, { rot: 30 })]; for (let i = 0; i < 200; i++) l = G.slide(l, dt); const a = l; expect(P.gap(l[0], l[1], false)).toBeLessThan(0.3); for (let i = 0; i < 400; i++) l = G.slide(l, dt); expect(Math.hypot(l[0].x - a[0].x, l[0].z - a[0].z)).toBeLessThan(0.05); expect(Math.hypot((l[0].x + l[1].x) / 2, (l[0].z + l[1].z) / 2 - 1.5)).toBeLessThan(4); } }); });

describe('სტატიებში ჩასმული ცდები', () => {
  it('ყოველი მზა ცდა ერთ სტატიაშია და ბმულებიც ერთმანეთს ემთხვევა', () => {
    expect(Object.values(labs).map((l) => l.experiment).sort()).toEqual(allExperiments.map((e) => e.id).sort()); const pages = chapters.flatMap((c) => c.pages.map((p) => p.id));
    for (const l of Object.values(labs)) { expect(l.article).toBe(allExperiments.find((e) => e.id === l.experiment)!.article); expect(pages).toContain(l.article); for (const c of l.controls) { expect(l.items[c.i], l.experiment).toBeTruthy(); if (c.k === 'param') expect(info[l.items[c.i].def].params!.some((p) => p.key === c.key)).toBe(true); } }
  });
});
describe('დამოუკიდებელი ხელსაწყოები', () => {
  const run = (def: R.RigDef, p: Record<string, number>, time: number, s = { ...R.rigs[def].init }) => { const q = { p } as any, get = R.paramOf(R.rigs[def], q); for (let t = 0; t < time; t += 0.02) R.rigs[def].step(get, s, 0.02); return s; }, act = (def: R.RigDef, n: number, s: R.RigState) => R.rigs[def].acts![n].run(R.paramOf(R.rigs[def], {}), s);
  it('კოლექტორის გარეშე ჩარჩო ჩერდება, კოლექტორით კი ბრუნავს', () => { const a = run('frame', { mode: 0, ring: 2, current: 1.5 }, 8), b = run('frame', { mode: 0, ring: 1, current: 1.5 }, 8); expect(Math.abs(a.w)).toBeLessThan(0.05); expect(Math.abs(Math.sin(a.phi))).toBeLessThan(0.05); expect(b.w).toBeGreaterThan(8); expect(run('frame', { mode: 0, ring: 1, current: -1.5 }, 8).w).toBeLessThan(-8); expect(run('frame', { mode: 0, ring: 1, current: 3, b: 300 }, 8).w).toBeGreaterThan(24); });
  it('გენერატორის ძაბვის პიკი NBSω-ს უდრის', () => { const s = run('frame', { mode: 1, speed: 2 }, 6), g = R.paramOf(R.rigs.frame, { p: { mode: 1, speed: 2 } }); expect(R.rigs.frame.row!(g, s)!.values[1]).toBeCloseTo(50 * 0.2 * 2e-3 * 4 * Math.PI * 1000, -1); });
  it('ცირკულაცია მხოლოდ შიგა დენზეა დამოკიდებული', () => { const sum = (p: Record<string, number>) => { const s = { ...R.rigs.loop.init }; run('loop', p, 0.02, s); act('loop', 0, s); return run('loop', p, 6, s).sum / 1.25664; }; expect(sum({ r: 1, i1: 10, i2: 0 })).toBeCloseTo(10, 2); expect(sum({ r: 0, i1: 10, i2: 15 })).toBeCloseTo(10, 1); expect(sum({ r: 1, i1: 10, i2: 15 })).toBeCloseTo(10, 1); expect(sum({ r: 2, i1: 10, i2: -15 })).toBeCloseTo(-5, 1); });
  it('ზეგამტარზე მაგნიტი ჰაერში ჩერდება, ჩაჭერილი კი გადმობრუნებულიც არ ვარდება', () => {
    const s = { ...R.rigs.supercon.init }, on = { mag: 1 }; run('supercon', on, 2, s); expect(s.y).toBe(0); expect(s.place).toBe(2); run('supercon', {}, 0.1, s); expect(s.place).toBe(0); act('supercon', 0, s); run('supercon', {}, 6, s); expect(s.T).toBeLessThan(R.TC); run('supercon', on, 3, s); expect(s.y).toBeCloseTo(1.4, 1); expect(s.lev).toBeGreaterThan(0.6); expect(act('supercon', 1, s)).toEqual({ mag: 0 });
    act('supercon', 0, s); run('supercon', {}, 20, s); act('supercon', 0, s); run('supercon', { mag: 1, pad: 1 }, 6, s); expect(s.place).toBe(1); run('supercon', on, 2, s); expect(s.trap).toBe(1); expect(s.y).toBeCloseTo(0.8, 1); act('supercon', 1, s); run('supercon', on, 2, s); expect(s.hang).toBeGreaterThan(1); act('supercon', 0, s); run('supercon', on, 20, s); expect(s.flip).toBe(0); expect(R.rigs.supercon.settle!(R.paramOf(R.rigs.supercon, { p: on }), s)).toEqual({ mag: 0 });
  });
  it('რბილი რკინა სამაგრებს უშვებს, ფოლადი კი რამდენიმეს იჭერს', () => { const s = run('emagnet', { core: 1, current: 3 }, 4); expect(s.n).toBeGreaterThan(15); expect(run('emagnet', { core: 1, current: 0 }, 2, s).n).toBe(0); const f = run('emagnet', { core: 2, current: 3 }, 4); expect(run('emagnet', { core: 2, current: 0 }, 3, f).n).toBeGreaterThanOrEqual(2); });
  it('ვან დე გრააფი: გარღვევის ველი, ტენიანობა და მუხტის შენახვა', () => {
    expect(R.sparkU(0.1, 2.5) / 0.1).toBeCloseTo(30, 0); expect(R.DOME.c).toBeCloseTo((0.05 / 8.9875e9) * 1e12, 1); expect(R.DOME.top).toBe(3e6 * 0.05 / 1000);
    const dry = run('vdg', { speed: 100, d: 4 }, 6); expect(dry.n).toBeGreaterThan(1); expect(dry.last).toBeCloseTo(R.sparkU(4, 2.5), 5); expect(dry.most).toBeLessThanOrEqual(R.sparkU(4, 2.5) + 1);
    const wet = run('vdg', { speed: 100, d: 4, humid: 80 }, 20); expect(wet.n).toBe(0); expect(wet.u).toBeCloseTo(0.35 * 0.5e3 * 10 ** -2, 1);
  });
  it('ვიმსჰერსტი: ქილები ძაბვას არ ცვლის, ენერგიასა და დროს კი C-ის პროპორციულად ზრდის', () => {
    const a = run('wims', { turn: 2, gap: 2 }, 40), b = run('wims', { turn: 2, gap: 2, jars: 1 }, 40); expect(a.last).toBe(b.last); expect(b.big / a.big).toBeCloseTo(R.JAR.on / R.JAR.off, 5); expect(b.wait / a.wait).toBeGreaterThan(7); expect(b.wait / a.wait).toBeLessThan(10); expect(run('wims', { turn: 0 }, 5).n).toBe(0);
  });
  it('ხალიჩა: ნაბიჯები, ტენიანობა და სამაჯური', () => {
    const walk = (p: Record<string, number>) => { const s = { ...R.rigs.carpet.init, phase: 1 }; return run('carpet', p, 15, s); }, few = walk({ steps: 4 }).u, many = walk({ steps: 30 }).u; expect(few).toBeGreaterThan(4); expect(many).toBeGreaterThan(few); expect(many).toBeLessThan(15); expect(walk({ steps: 10, humid: 70 }).u).toBeLessThan(1.5); expect(walk({ steps: 10, strap: 1 }).u).toBe(0); expect(R.sparkW(100, 6)).toBeCloseTo(1.8, 5);
    const s = walk({ steps: 10 }); act('carpet', 1, s); run('carpet', { steps: 10 }, 5, s); expect(s.last).toBeGreaterThan(8); expect(s.u).toBe(0); expect(s.phase).toBe(0);
    const z = { ...R.rigs.carpet.init, phase: 1 }, g = R.paramOf(R.rigs.carpet, { p: { steps: 2, strap: 1 } } as any); let last = true; while (z.phase) last = R.rigs.carpet.step(g, z, 0.05); expect(last, 'ბოლო კადრი უნდა დაიხატოს').toBe(true);
  });
  it('დომენები: რბილი რკინა თითქმის სრულად განმაგნიტდება, ფოლადი კი არა', () => {
    const cycle = (core: number, list: number[]) => { const s: R.RigState = { ...R.rigs.domains.init, core }; for (const current of list) run('domains', { core, current }, 0.5, s); return s.m; }; expect(cycle(0, [3])).toBeGreaterThan(0.99); expect(Math.abs(cycle(0, [3, 0]))).toBeLessThan(0.1); expect(cycle(1, [3, 0])).toBeGreaterThan(0.8); expect(Math.abs(cycle(1, [3, 0, -1]))).toBeLessThan(0.05); expect(cycle(1, [3, 0, -3])).toBeLessThan(-0.95); expect(R.fluxB(1, 3, 0)).toBeCloseTo(2.1, 1);
  });
  it('ლიანდაგი: U = Bℓv, შეკრულ წრედში კი ღერო მუხრუჭდება', () => {
    const s = run('rails', { v: 30, b: 300 }, 3, { ...R.rigs.rails.init, run: 1, v: 0.3 }); expect(s.peak).toBeCloseTo(0.3 * 0.08 * 0.3 * 1000, 5); const free = run('rails', { b: 500, shut: 0 }, 5, { ...R.rigs.rails.init, run: 2, v: 0.5 }), shut = run('rails', { b: 500, shut: 1 }, 5, { ...R.rigs.rails.init, run: 2, v: 0.5 }); expect(free.reach).toBe(1); const tau = (R.RAIL.m * R.RAIL.r) / (0.5 * R.RAIL.l) ** 2; expect(shut.reach * R.RAIL.way).toBeCloseTo(0.5 / (1 / tau + 0.15), 2);
  });
  it('გრიგალური მუხრუჭი დენის კვადრატის პროპორციულია', () => { const half = (i: number, disk = 0) => run('brake', { i, disk }, 60, { ...R.rigs.brake.init, i, disk, w: R.DISK.f, on: 1 }).half, rate = (i: number) => Math.LN2 / half(i) - 1 / R.DISK.drag; expect(rate(4) / rate(2)).toBeCloseTo(4, 0); expect(half(3, 1)).toBeGreaterThan(8 * half(3)); });
  it('სამფაზა ველი ბრუნავს, ერთი ფაზა კი უძრავ როტორს ვერ ძრავს', () => {
    const go = (p: Record<string, number>, t = 12, more = {}) => run('stator', { rotor: 1, ...p }, t, { ...R.rigs.stator.init, on: 1, kind: 1, ...more }); const free = go({}).w, load = go({ load: 30 }).w; expect(free).toBeGreaterThan(0.99); expect(load).toBeLessThan(free); expect(load).toBeGreaterThan(0.93); expect(go({ swap: 1 }).w).toBeLessThan(-0.99); expect(go({ phases: 1 }).w).toBe(0); expect(go({ phases: 1 }, 12, { w: 0.5 }).w).toBeGreaterThan(0.9); expect(Math.abs(run('stator', { swap: 1 }, 3, { ...R.rigs.stator.init, on: 1, kind: 0 }).w + 1)).toBeLessThan(0.01);
  });
  it('კომპასი დედამიწის ველს ზომავს', () => { expect(R.coilB(100)).toBeCloseTo(31.4, 1); const s = run('earth', { turn: 0, i: 80 }, 12); expect(R.coilB(80) / Math.tan(s.th)).toBeCloseTo(24, 1); expect(run('earth', { turn: 40, i: 0 }, 12).th).toBeCloseTo(0, 3); });
  it('ლენცის რგოლი მაგნიტს გაურბის და მიჰყვება, გაჭრილი კი უძრავია', () => {
    const go = (p: Record<string, number>, s: R.RigState, d: number) => { s.go = d; return run('lenz', p, 4, s); }; for (const pole of [0, 1]) { const s = go({ pole }, { ...R.rigs.lenz.init }, 1), away = s.phi; expect(away).toBeGreaterThan(0.3); expect(go({ pole }, s, -1).phi).toBeLessThan(away); } expect(go({ ring: 1 }, { ...R.rigs.lenz.init, ring: 1 }, 1).phi).toBe(0);
  });
  it('ფარადეის კანონი: 96485 C ერთ მოლ ვერცხლს გამოყოფს', () => { expect(R.deposit(1, 96485)).toBeCloseTo(107.87, 1); expect(R.deposit(0, 96485)).toBeCloseTo(31.78, 1); const s = run('bath', { salt: 0, i: 2 }, 10, { ...R.rigs.bath.init, salt: 0, i: 2, on: 1 }); expect(s.q).toBeCloseTo(1200, -1); expect(s.m).toBeCloseTo(R.deposit(0, s.q), 6); expect(run('bath', { salt: 2, i: 2 }, 10, { ...R.rigs.bath.init, salt: 2, i: 2, on: 1 }).m).toBe(0); });
  it('აკუმულატორი მუხტის 90%-ს აბრუნებს, ენერგიის კი ნაკლებს', () => { const s = { ...R.rigs.accu.init }; run('accu', { mode: 1 }, 20, s); expect(s.full).toBe(1); run('accu', { mode: 2 }, 20, s); expect(s.dead).toBe(1); expect(s.out / s.in).toBeCloseTo(0.9, 1); expect(s.wo / s.wi).toBeGreaterThan(0.6); expect(s.wo / s.wi).toBeLessThan(0.82); });
  it('პაშენის მრუდს მინიმუმი აქვს', () => { const min = Math.min(...Array.from({ length: 400 }, (_, i) => R.paschen(0, 0.5 + i * 0.02))); expect(min).toBeGreaterThan(280); expect(min).toBeLessThan(340); expect(R.paschen(0, 0.2)).toBe(Infinity); expect(R.paschen(0, 40)).toBeGreaterThan(1500); expect(R.paschen(1, 4)).toBeLessThan(R.paschen(0, 4)); });
  it('ვაკუუმური დიოდი: 3/2 ხარისხის კანონი და გაჯერება', () => { expect(R.valveI(40, 2200) / R.valveI(10, 2200)).toBeGreaterThan(7); expect(R.valveI(120, 2200) / R.emission(2200)).toBeGreaterThan(0.95); expect(R.valveI(-10, 2200)).toBeLessThan(1e-6); expect(R.valveI(100, 293)).toBe(0); expect(R.emission(2200) / R.emission(2000)).toBeGreaterThan(11); });
  it('YBCO-ს წინაღობა 92 K-ზე ქრება, სპილენძისა კი არა', () => { expect(R.sampleR(0, 85)).toBeLessThan(1e-4); expect(R.sampleR(0, 95)).toBeGreaterThan(20); expect(R.sampleR(1, 77.4) / R.sampleR(1, 300)).toBeCloseTo(0.118, 2); expect(R.cryoR((k) => (k === 'w' ? 2 : 0), { T: 80 })).toBeGreaterThan(800); });
  it('თერმოწყვილის ძაბვა ცხრილს ემთხვევა', () => { expect(R.seebeck(0, 100, 0)).toBeCloseTo(4.28, 2); expect(R.seebeck(1, 100, 0)).toBeCloseTo(5.27, 1); expect(R.seebeck(2, 100, 0)).toBe(0); expect(R.seebeck(0, 60, 60)).toBe(0); });
  it('პიეზოელემენტი: ძაბვა ძალის პროპორციულია, დროთა განმავლობაში ქრება, მოშვებისას კი ნიშანს იცვლის', () => { const s: R.RigState = { ...R.rigs.piezo.init, down: 1, goal: 300 }; run('piezo', { f: 300 }, 0.3, s); expect(s.peak).toBeCloseTo((300 * 0.3) / 0.7, -1); run('piezo', { f: 300 }, 40, s); expect(Math.abs(s.u)).toBeLessThan(2); expect(s.dry).toBe(1); s.down = 0; run('piezo', { f: 300 }, 0.3, s); expect(s.back).toBeLessThan(-100); });
  it('ამპერის სასწორი F = BIl sin α ფორმულას იცავს და დენის მიმართულებას გრძნობს', () => { const g = (p: Record<string, number>) => run('scales', p, 4).g; expect(g({ i: 4, l: 4, b: 120 })).toBeCloseTo(19.2 / 9.81, 2); expect(g({ i: -4, l: 4, b: 120 })).toBeCloseTo(-19.2 / 9.81, 2); expect(g({ i: 5, l: 2, b: 60, ang: 30 })).toBeCloseTo(3 / 9.81, 2); expect(g({ i: 5, l: 2, ang: 0 })).toBeCloseTo(0, 6); expect(g({ i: 5, l: 8, ang: 0 })).toBeCloseTo(48 / 9.81, 2); });
  it('ორი კოჭა: ბიძგი ნაკადის ცვლილების პროპორციულია, უცვლელი დენი კი ისარს არ ხრის', () => { const s: R.RigState = { ...R.rigs.pulse.init }, get = R.paramOf(R.rigs.pulse, { p: { core: 1, i: 1 } } as any), go = () => { for (let i = 0; i < 400; i++) R.rigs.pulse.step(get, s, 0.016); }; R.rigs.pulse.acts![0].run(get, s); go(); expect(s.peak).toBeCloseTo(R.mutual(1, 0) * 2.222, 0); expect(s.a).toBe(0); const on = s.peak; R.rigs.pulse.acts![0].run(get, s); go(); expect(s.peak).toBeCloseTo(-on, 1); });
  it('ხაზის ენერგიის ბალანსი სრულდება და მაღალი ძაბვა დანაკარგს ამცირებს', () => { for (const n of [1, 2, 5]) for (const r of [5, 10, 20]) { const g = R.gridAt(n, r); expect(g.load + g.lost).toBeCloseTo(6 * g.i, 3); } expect(R.gridAt(1, 20).part).toBeGreaterThan(55); expect(R.gridAt(2, 20).part).toBeLessThan(25); expect(R.gridAt(5, 20).part).toBeLessThan(5); });
  it('დისკოები მხოლოდ ალთან იცლება და რაც უფრო ახლოსაა ალი, მით უფრო სწრაფად', () => { const half = (d: number, lit: number) => { const s: R.RigState = { ...R.rigs.flame.init }, get = R.paramOf(R.rigs.flame, { p: { d } } as any); s.lit = lit; R.rigs.flame.acts![0].run(get, s); for (let i = 0; i < 2000 && !s.half; i++) R.rigs.flame.step(get, s, 0.016); return s.half; }; expect(half(0, 1)).toBeCloseTo(Math.log(2), 2); expect(half(8, 1)).toBeGreaterThan(3 * half(0, 1)); expect(half(0, 0)).toBe(0); });
  it('ნათურის წინაღობა გახურებისას ათჯერ იზრდება, 12 V-ზე კი ძაფი იწვება', () => { expect(R.lampR(R.lampT(6)) / R.lampR(295)).toBeGreaterThan(10); expect(6 / R.lampR(R.lampT(6))).toBeCloseTo(0.3, 2); expect(run('filament', { u: 9 }, 5).burnt).toBe(0); expect(run('filament', { u: 12 }, 5).burnt).toBe(1); });
  it('გაზომვის ჩაწერა იმავე კადრში იხსნება, რომელიც ეკრანზე ბოლოს იხატება', () => {
    for (const [def, p] of [['filament', { u: 4 }], ['couple', { hot: 80 }], ['valve', { heat: 4, u: 60 }], ['cryo', {}]] as [R.RigDef, Record<string, number>][]) { const s: R.RigState = { ...R.rigs[def].init, cool: 1 }, get = R.paramOf(R.rigs[def], { p } as any); let drawn = false, now = false; for (let i = 0; i < 4000; i++) { const live = R.rigs[def].step(get, s, 0.016); now = !!R.rigs[def].row!(get, s); if (live) drawn = now; else break; } expect(now, def).toBe(true); expect(drawn, def).toBe(true); }
  });
  it('წინაღობის, ჰოლის ძაბვისა და ლიმონის რიცხვები სწორია', () => { expect(R.wireR(3, 1, 0.3, 20)).toBeCloseTo(15.56, 1); expect(R.wireR(0, 1, 1, 200) / R.wireR(0, 1, 1, 20)).toBeCloseTo(1.702, 2); expect(R.hallU(0, 20, 300)).toBeCloseTo(-0.03745, 4); const c = (n: number) => R.cell(R.paramOf(R.rigs.lemon, { p: { a: 1, b: 3, count: n, load: 1 } })); expect(c(1).i).toBe(0); expect(c(2).i).toBeGreaterThan(2e-5); expect(c(3).i).toBeGreaterThan(c(2).i * 2); });
});
