import { describe, expect, it } from 'vitest';
import { filesOf, pack } from '../src/code/image';
import { stamp } from '../src/code/program';
import { circuits } from '../src/content/circuits';
import { programs } from '../src/content/programs';
import { Simulation } from '../src/engine/simulation';
import type { Project } from '../src/model/types';
import { enough, fresh, FULL, gauge, level, pour, sensed, step, type Garden, type Sky } from '../src/projects/garden';
import { STAGES, stage } from '../src/projects/stages';
import { groups, ready } from '../src/projects/names';
import { compiler } from '../vendor/avr/node';

const base = circuits.irrigation as Project, id = (ref: string) => base.parts.find((q) => q.ref === ref)!.uuid;
/** სისტემა ნამდვილ პროგრამასთან და ბაღთან ერთად: ერთი ნაბიჯი 20 მწმ. */
async function farm(program: string, edit: (code: string) => string = (c) => c, sky: Sky = 'sun', perDay = 60) {
  const code = edit(programs[program].code), r = await (await compiler())(filesOf('ino', code)); if (!('hex' in r)) throw new Error(JSON.stringify(r)); const g = fresh(), of = stamp('ino', code), image = pack(r.hex);
  const view = (): Project => ({ ...base, parts: base.parts.map((q) => (q.def === 'nano' ? { ...q, program: { lang: 'ino', code, of, image, flash: 1, ram: 1 } } : q.def === 'soil' ? { ...q, control: gauge(sensed(g)) } : q.def === 'float' ? { ...q, control: enough(g) ? 0.8 : 0.1 } : q)) }); const s = new Simulation(view()); let turn = 0, n = 0;
  return { g, s, run: (sec: number, each?: (g: Garden) => void) => { for (let t = 0; t < sec; t += 0.02) { for (let k = 0; k < 20; k++) s.tick(1e-3); turn = s.spin(id('M1')) ?? turn; step(g, 0.02, 0.02 / perDay, sky, turn); if (++n % 10 === 0) s.update(view()); each?.(g); } }, text: () => new TextDecoder().decode(Uint8Array.from(s.board(id('A1'))!.sent)).split('\r\n') };
}

describe('სარწყავი სისტემა', () => {
  it('ბაღი: მიწა შრება, წყალი შეიწოვება და წყლის რაოდენობა არ იკარგება', () => {
    const g = fresh(), water = (q: Garden) => q.tank + q.spilt + q.spots.reduce((s, x) => s + x.m * 170 + x.top, 0); let w = water(g); for (let k = 0; k < 500; k++) step(g, 0.02, 0, 'sun', 0.68); expect(Math.abs(water(g) - w)).toBeLessThan(16); expect(g.used).toBeGreaterThan(110); expect(g.used).toBeLessThan(145);
    const dry = (sky: Sky) => { const q = fresh(); for (let k = 0; k < 100; k++) step(q, 0, 0.01, sky, 0); return q.spots[1].m; }; expect(dry('heat')).toBeLessThan(dry('sun')); expect(dry('sun')).toBeLessThan(dry('cloud')); expect(0.4 - dry('sun')).toBeGreaterThan(0.1); expect(0.4 - dry('sun')).toBeLessThan(0.3);
    const wilt = fresh(); for (let k = 0; k < 400; k++) step(wilt, 0, 0.01, 'heat', 0); expect(wilt.spots[0].vigor).toBeLessThan(0.3); pour(wilt, 300); for (let k = 0; k < 300; k++) step(wilt, 0.1, 0.005, 'sun', 0); expect(wilt.spots[0].vigor).toBeGreaterThan(0.9);
    const shut = fresh(); shut.spots.forEach((s) => { s.open = false; }); for (let k = 0; k < 200; k++) step(shut, 0.02, 0, 'sun', 0.68); expect(shut.used).toBe(0); w = FULL; const low = fresh(); low.tank = 100; for (let k = 0; k < 200; k++) step(low, 0.02, 0, 'sun', 0.68); expect(low.used).toBe(0); expect(level(low)).toBeLessThan(1);
  });
  // გრძელი სიმულაცია ცალკე ტესტებადაა დაყოფილი: GitHub-ის სერვერი ნელია და ყოველ მათგანს თავისი ზღვარი აქვს
  it('სრული პროგრამა რწყავს და ჩერდება', async () => {
    const f = await farm('irrigation'), m: number[] = []; f.g.spots.forEach((q) => { q.m = 0.355; }); f.run(6, (g) => { m.push(sensed(g)); }); for (let k = 0; k < 9 && Math.max(...m) < 0.6; k++) f.run(5, (g) => { m.push(sensed(g)); }); f.run(3, (g) => { m.push(sensed(g)); }); 
    expect(Math.min(...m)).toBeGreaterThan(0.28); expect(Math.max(...m)).toBeGreaterThan(0.58); expect(Math.max(...m)).toBeLessThan(0.78); expect(f.s.failures).toEqual([]); expect(f.g.spilt).toBe(0); expect(f.g.spots.every((s) => s.vigor > 0.9)).toBe(true); expect(f.text().some((x) => /^ტენიანობა:\d+,ტუმბო:20$/.test(x))).toBe(true);
  }, 600000);
  it('სრული პროგრამა ცარიელ ავზს ამჩნევს', async () => {
    const f = await farm('irrigation'); f.g.tank = 450; f.run(1); const used = f.g.used; for (const s of f.g.spots) s.m = 0.1; f.run(3); expect(f.g.used - used).toBeLessThan(1); f.g.tank = FULL; f.run(6); expect(f.g.used).toBeGreaterThan(used + 20);
  }, 600000);
  it('სრული პროგრამა სენსორის შეცდომას პოულობს', async () => {
    const lost = await farm('irrigation', (c) => c.replace('SHEWOVA = 6000', 'SHEWOVA = 500')); lost.g.probe.on = false; lost.run(30); const end = lost.g.used; expect(end).toBeGreaterThan(200); lost.run(5); expect(lost.g.used).toBe(end);
  }, 600000);
  it('აწყობის ნაბიჯები: ყოველი ნაბიჯი მუშაობს და ბოლოს ყველა ნაწილი ადგილზეა', async () => {
    expect(stage(3).parts.length).toBe(base.parts.length); expect(stage(3).jumpers.length).toBe(base.jumpers.length); expect(new Set(STAGES.flatMap((s) => s.wires)).size).toBe(base.jumpers.length);
    const run = async (k: number, sec: number, control: Record<string, number> = {}) => { const code = programs[STAGES[k].program].code, r = await (await compiler())(filesOf('ino', code)); if (!('hex' in r)) throw new Error(JSON.stringify(r)); const p = stage(k), s = new Simulation({ ...p, parts: p.parts.map((q) => (q.def === 'nano' ? { ...q, program: { lang: 'ino', code, of: stamp('ino', code), image: pack(r.hex), flash: 1, ram: 1 } } : q.def in control ? { ...q, control: control[q.def] } : q)) }); for (let t = 0; t < sec; t += 1e-3) s.tick(1e-3); return { s, lit: [...(s.screen(id('DS1'))?.picture() ?? [])].reduce((a, b) => a + b.toString(2).replace(/0/g, '').length, 0), text: new TextDecoder().decode(Uint8Array.from(s.board(id('A1'))!.sent)).trim().split('\r\n') }; };
    expect((await run(0, 0.3)).lit).toBeGreaterThan(300); expect(+(await run(1, 0.5, { soil: gauge(0.5) })).text[0]).toBeGreaterThan(47); expect(+(await run(1, 0.5, { soil: gauge(0.5) })).text[0]).toBeLessThan(53);
    expect((await run(2, 0.3, { float: 0.8 })).lit).not.toBe((await run(2, 0.3, { float: 0.1 })).lit); const on = await run(3, 0.6); expect(Math.abs(on.s.readings.get(id('M1'))!.i['+'])).toBeGreaterThan(0.12); const off = await run(3, 1.8); expect(Math.abs(off.s.readings.get(id('M1'))!.i['+'])).toBeLessThan(1e-3);
  }, 600000);
  it('პროექტების სია: სახელები არ მეორდება და მზა პროექტს მისამართი აქვს', () => { const all = groups.flatMap((g) => g.list.map((x) => x[0])); expect(all.length).toBe(18); expect(new Set(all).size).toBe(18); expect(ready.map((q) => q.id)).toEqual(['irrigation', 'tower', 'arm']); });
});
