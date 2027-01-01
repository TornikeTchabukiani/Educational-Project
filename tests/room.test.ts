import { describe, expect, it } from 'vitest';
import { themes, tones } from '../src/three/room';

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const colors = (h: number) => Object.values(tones(h)).filter((v): v is string => typeof v === 'string');

describe('ლაბორატორიის ოთახი', () => {
  it('დღის ნებისმიერ დროს ყველა ფერი სწორადაა ჩაწერილი', () => { for (let h = 0; h <= 24; h += 0.1) for (const c of colors(h)) expect(c).toMatch(/^#[0-9a-f]{6}$/); });
  it('ფერი თანდათან იცვლება: ორ წუთში ნახტომი არ ჩანს, შუაღამისას კი დღე დღეს აგრძელებს', () => {
    for (let h = 0; h < 24; h += 1 / 30) { const a = colors(h), b = colors(h + 1 / 30); a.forEach((c, i) => rgb(c).forEach((v, k) => expect(Math.abs(v - rgb(b[i])[k])).toBeLessThan(5))); }
    expect(colors(0)).toEqual(colors(24));
  });
  it('მაგიდა ღამითაც კარგად არის განათებული', () => { for (let h = 0; h <= 24; h += 0.25) expect(tones(h).light).toBeGreaterThanOrEqual(1.5); });
  it('ნახატი კედელზე მკრთალია', () => { const lum = (c: string) => rgb(c).reduce((s, v, i) => s + v * [0.3, 0.59, 0.11][i], 0); for (let h = 0; h <= 24; h += 0.5) { const t = tones(h); expect(Math.abs(lum(t.line) - lum(t.wallLow))).toBeLessThan(75); } });
  it('თემას საკუთარი ნახატები აქვს', () => { expect(themes.electromagnetism.length).toBeGreaterThan(8); expect(themes.projects.length).toBeGreaterThan(8); });
  it('პროექტების ოთახის ოთხივე კედელს საკუთარი დიდი ნახატი აქვს', () => { expect(new Set(themes.projects.posters!.map((p) => p.wall))).toEqual(new Set([0, 1, 2, 3])); const all = themes.projects.posters!; for (const a of all) for (const b of all) if (a !== b && a.wall === b.wall) expect(a.x + a.w <= b.x || b.x + b.w <= a.x).toBe(true); });
});
