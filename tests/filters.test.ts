import { describe, expect, it } from 'vitest';
import { computeAll } from '../src/content/Analysis';
import { circuits } from '../src/content/circuits';
import { ripple, rlcParts } from '../src/content/FigFilter';
import { Simulation } from '../src/engine/simulation';
import type { Project } from '../src/model/types';

const meters = (p: Project, f: number, seconds: number) => { const s = new Simulation({ ...p, parts: p.parts.map((q) => (q.def === 'generator' ? { ...q, params: { ...q.params, frequency: f } } : q)) }); for (let i = 0; i < seconds * 60; i++) s.advance(1 / 60, 1); return [...s.meters().values()] as number[]; };
const near = (v: number, goal: number, part = 0.02) => { expect(v).toBeGreaterThan(goal * (1 - part)); expect(v).toBeLessThan(goal * (1 + part)); };

describe('ფილტრები და რეზონანსი', () => {
  it('გრაფიკის სიმულაცია ფორმულას ემთხვევა', () => { const a = computeAll(); for (const k of ['rl', 'rlHigh', 'rlc'] as const) { const [s, f] = a[k].chart.series, top = Math.max(...f.y); s.y.forEach((v, i) => expect(Math.abs(v - f.y[i]) / top, `${k} ${s.x[i]}`).toBeLessThan(0.03)); } });
  it('LC ფილტრი დეკადაზე 40 dB-ით ასუსტებს', () => { const s = computeAll().lc.chart.series[0], at = (x: number) => s.y[s.x.findIndex((v) => v >= x * 0.999)]; expect(at(1591) - at(503)).toBeLessThan(-18); near(-at(1591.5), 41, 0.05); });
  it('გამყოფი სიგნალს 20 dB-ით ამცირებს', () => { const [a, b] = meters(circuits.decibel, 50, 1); expect(20 * Math.log10(b / a)).toBeCloseTo(-20, 1); });
  it('RL ფილტრი ზღვრულ სიხშირეზე', () => { const [a, b] = meters(circuits.rl, 159, 1.5); near(b / a, 1000 / Math.hypot(1005, 2 * Math.PI * 159)); });
  it('რეზონანსის დროს კონდენსატორის ძაბვა წყაროსას აღემატება', () => { const [r, c] = meters(circuits.rlc, 159, 2), i = 5 / Math.SQRT2 / 155; near(r, i * 100, 0.05); near(c, i * 1000, 0.05); });
  it('LC ფილტრი სიმულაციაში', () => { const [a, b] = meters(circuits.lc, 1000, 1.5), w = 2 * Math.PI * 1000, u = 1 - w * w * 1e-6; near(b / a, 1 / Math.hypot(u, w / 680), 0.04); });
  it('ანიმაციების ფორმულები', () => { const q = rlcParts(1, 0.25); expect(q.ur).toBeCloseTo(1); expect(q.uc).toBeCloseTo(4); expect(ripple(true).ac).toBeLessThan(ripple(false).ac); });
});
