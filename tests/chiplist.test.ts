import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { library, offered } from '../src/model/library';

it('ცნობარი მხოლოდ იმ მიკროსქემებს ასახელებს, რომლებიც სახელოსნოში არის', () => {
  const number = (name: string) => /^74HC(\d+)/.exec(name)?.[1], gone = new Set([...library.values()].filter((d) => d.retired).map((d) => number(d.name)!)), here = new Set(offered.map((d) => number(d.name)).filter(Boolean)), dir = new URL('../src/content/', import.meta.url); expect(gone.size).toBeGreaterThan(40);
  for (const f of readdirSync(dir).filter((x) => /\.tsx?$/.test(x))) for (const m of readFileSync(new URL(f, dir), 'utf8').matchAll(/74HC(\d{2,4})/g)) { expect(gone.has(m[1]), `${f}: ${m[0]}`).toBe(false); expect(here.has(m[1]), `${f}: ${m[0]}`).toBe(true); }
});
