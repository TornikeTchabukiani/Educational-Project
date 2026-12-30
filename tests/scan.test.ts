import { describe, expect, it } from 'vitest';
import { bitAt, bitsOf, edge, follow, words, written } from '../src/engine/scan';
import { Simulation } from '../src/engine/simulation';
import { circuits } from '../src/content/circuits';
import { RATES, sampled, wave } from '../src/content/Scan';
import { sheetView } from '../src/model/connect';
import type { LogicScan, Project } from '../src/model/types';
import { newLogic, parseProject } from '../src/ui/store';
import { leadNames } from '../src/ui/Logic';

const t = Array.from({ length: 101 }, (_, i) => i / 10), sq = (T: number) => t.map((x) => (x % (2 * T) < T ? 0 : 5));
describe('ლოგიკური ანალიზატორი', () => {
  it('ბიტები, ფრონტები და რიცხვები', () => {
    const a = bitsOf(t, sq(1), 2.5, 0, 10), b = bitsOf(t, sq(2), 2.5, 0, 10); expect(a.first).toBe(0); expect(a.at).toHaveLength(10); expect(bitAt(a, 1.5)).toBe(1); expect(bitAt(a, 2.5)).toBe(0);
    expect(words([a, b], 0, 8).map((w) => w.value)).toEqual([0, 1, 2, 3, 0, 1, 2, 3]); expect(bitsOf(t, sq(1), 6, 0, 10).at).toEqual([]);
    expect(edge(t, sq(1), 2.5, true, 1.5, 10)).toBe(3); expect(edge(t, sq(1), 2.5, false, 1.5, 10)).toBe(2); expect(edge(t, sq(1), 2.5, true, 0, 10, true)).toBe(9);
    expect([written(10, 4, 10), written(10, 5, 2), written(10, 8, 16)]).toEqual(['10', '01010', '0A']);
  });
  it('მთვლელის ჩანაწერი 0-დან 9-მდე ითვლის', () => {
    const p = circuits.logicanalyzer as Project, q = p.instruments[0] as LogicScan, s = new Simulation(p); for (let i = 0; i < 160; i++) s.advance(0.02, 1);
    const n = s.trace.t.at(-1)!, w = words(q.channels.filter((c) => c.bus).map((c) => bitsOf(s.trace.t, s.trace.y.get(c.id)!, q.level, 0, n)), 0, n).filter((x) => x.to - x.from > 0.01).map((x) => x.value); expect(w.length).toBeGreaterThan(10); w.forEach((v, i) => i && expect(v).toBe((w[i - 1] + 1) % 10));
    expect(leadNames(p, q.channels).slice(0, 5)).toEqual(['CLK', 'QA', 'QB', 'QC', 'QD']);
    const f = follow(s.trace, { ...q, trigger: 4, edge: 'down', span: 0.5 }); expect(f.hit).toBeDefined(); expect(f.hit! - f.from).toBeCloseTo(0.075);
  });
  it('ფაილში ინახება და სქემაზე სხვა წერტილები აქვს', () => {
    const p = circuits.logicanalyzer as Project, back = parseProject(JSON.stringify(p)).instruments[0] as LogicScan; expect(back).toEqual(JSON.parse(JSON.stringify(p.instruments[0]))); expect(newLogic().channels).toHaveLength(8);
    const v = sheetView({ ...p, instruments: [{ ...back, sblack: '@1,1', channels: back.channels.map((c, i) => (i ? c : { ...c, sred: '@2,2' })) }] }).instruments[0] as LogicScan; expect(v.black).toBe('@1,1'); expect(v.channels[0].red).toBe('@2,2'); expect(v.channels[1].red).toBeUndefined();
  });
  it('სტატიის იმპულსს მხოლოდ სწრაფი ამოკითხვა ხედავს', () => {
    const seen = (f: number) => { for (let x = 2.7; x < 2.99; x += 0.001) if (sampled(x, f)) return true; return false; }; expect(wave(2.85)).toBe(1); expect(RATES.map(seen)).toEqual([false, false, false, true]);
  });
});
