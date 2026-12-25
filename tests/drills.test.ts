import { describe, expect, it } from 'vitest';
import { drills, seeded } from '../src/content/drills';

describe('სავარჯიშო თამაში', () => {
  it.each(Object.entries(drills))('%s: ოთხი განსხვავებული პასუხი და სრული ტექსტი', (id, d) => {
    for (let s = 0; s < 600; s++) { const t = d(seeded(s * 7919)); expect(new Set(t.options).size, `${id} ${s}: ${t.ask} ${t.options}`).toBe(4); expect(`${t.ask}${t.options}${t.why}`, `${id} ${s}`).not.toMatch(/NaN|undefined|Infinity/); }
  });
});
