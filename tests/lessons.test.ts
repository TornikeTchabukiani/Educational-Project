import { describe, expect, it } from 'vitest';
import { everyProgram } from '../src/blocks/build';
import { filesOf, pack } from '../src/code/image';
import { stamp } from '../src/code/program';
import { circuits } from '../src/content/circuits';
import { programs } from '../src/content/programs';
import { Simulation } from '../src/engine/simulation';
import { nanoPins } from '../src/model/mcu';
import type { Project } from '../src/model/types';
import { compiler } from '../vendor/avr/node';

describe('სტატიების პროგრამები', () => {
  it('ყოველი პროგრამა ნამდვილი კომპილატორით ითარგმნება', async () => { const run = await compiler(); for (const [name, lang, code] of everyProgram()) { const r = await run(filesOf(lang, code)); expect('hex' in r ? '' : JSON.stringify(r), name).toBe(''); } });
  it('განზრახ დაშვებულ შეცდომას კომპილატორიც ხედავს', async () => { const run = await compiler(); for (const [name, p] of Object.entries(programs)) if (p.broken) expect('log' in (await run(filesOf('ino', p.code))), name).toBe(true); });
  /** რას ბეჭდავს პროგრამა პირველ წამებში; say: რა იგზავნება დაფისკენ და როდის. */
  const heard = async (id: string, seconds: number, say: [at: number, text: string][] = []) => {
    const code = programs[id].code, r = await (await compiler())(filesOf('ino', code)); if (!('hex' in r)) throw new Error(id);
    const board = Object.fromEntries(nanoPins.map((q, i) => [q, [i < 15 ? `d${16 + i}` : `h${45 - i}`]])), p: Project = { format: 'electro-project', version: 2, uuid: 'p', title: 't', source: 'board', jumpers: [], instruments: [], parts: [{ uuid: 'n', ref: 'A1', def: 'nano', params: {}, board, program: { lang: 'ino', code, of: stamp('ino', code), image: pack(r.hex), flash: 1, ram: 1 } }] }, s = new Simulation(p);
    for (let t = 0; t < seconds; t += 5e-3) { while (say.length && say[0][0] <= t) s.send('n', new TextEncoder().encode(say.shift()![1])); s.tick(5e-3); } return new TextDecoder().decode(Uint8Array.from(s.board('n')!.sent)).replaceAll('\r', '').trimEnd().split('\n');
  };
  it('სტატიაში აღწერილი პასუხი პროგრამის პასუხს ემთხვევა', async () => {
    expect(await heard('print', 0.1)).toEqual(['abcdefghi', '4', '2 + 2', 'ძაბვა\tდენი', '5 V\t20 mA']); expect(await heard('calc', 0.1)).toEqual(['984']); expect(await heard('divide', 0.1)).toEqual(['3', '1', '3.50', '0', '0.33333']);
    expect(await heard('box', 0.2)).toEqual(['ჯამი: 596', 'box1: 103', 'ჯამი: 596']); expect(await heard('overflow', 0.1)).toEqual(['-32768', '10176', '600000']); expect(await heard('letters', 0.1)).toEqual(['a', '97', 'b', 'Me var Arduino', '14']);
    expect(await heard('compare', 0.1)).toEqual(['0', '1', '1', '1']); expect((await heard('traps', 0.4)).map((l) => l[0])).toEqual(['1', '2', '3', '3']); expect((await heard('clock', 0.5)).length).toBe(5); expect((await heard('stars', 0.2)).at(-1)).toBe('* * * * * *');
  });
  it('ბიტური ოპერაციები და ტაქტების რაოდენობა სტატიაში აღწერილს ემთხვევა', async () => {
    expect((await heard('bits', 0.4)).map((l) => l.slice(-8))).toEqual(['11001010', '00001111', '00001010', '11001111', '11000101', '00110101', '00101000', '00110010']);
    expect(await heard('mask', 0.6)).toEqual(['თავიდან:       00000101', 'ბიტი 3 ჩაირთო:  00001101', 'ბიტი 0 გაითიშა: 00001100', 'ბიტი 7 შეიცვალა:10001100', 'ბიტი 2 ჩართულია']);
    expect(await heard('date', 0.2)).toEqual(['13727', '2', '31.12.2026']); expect(await heard('cycles', 0.2)).toEqual(['digitalWrite: 73', 'PORTB: 2']);
  });
  it('დაფა ბრძანებას ასრულებს', async () => {
    expect((await heard('echo', 0.6, [[0.3, 'a5\n']])).slice(1)).toEqual(['a\tკოდი: 97', '5\tკოდი: 53', '', '\tკოდი: 10']); expect(await heard('lampcmd', 0.8, [[0.2, '1\n'], [0.5, '0\n']])).toEqual(['დაწერე 1 ან 0', 'ჩაირთო', 'გამოირთო']);
    expect((await heard('tempo', 3, [[0.5, '200\n']])).at(-1)).toBe('დაყოვნება: 200');
  });
  /** წრედი თავის Nano-სთან ერთად: ვოლტმეტრის ჩვენება და შუქდიოდების სიკაშკაშე მოცემულ მომენტებში. */
  const lit = async (id: 'digout' | 'crossing' | 'portcount', code: string, times: number[], lang: 'ino' | 'c' = 'ino') => {
    const r = await (await compiler())(filesOf(lang, code)); if (!('hex' in r)) throw new Error(id);
    const c = circuits[id] as Project, p: Project = { ...c, parts: c.parts.map((q) => (q.def === 'nano' ? { ...q, program: { lang, code, of: stamp(lang, code), image: pack(r.hex), flash: 1, ram: 1 } } : q)) }, s = new Simulation(p), out: { u?: number; on: number[] }[] = [];
    for (let t = 0; t <= times[times.length - 1] + 1e-9; t += 5e-3) { if (out.length < times.length && t >= times[out.length] - 1e-9) out.push({ u: [...s.meters().values()][0], on: c.parts.filter((q) => q.def === 'led').map((q) => s.lamps(q.uuid)[0]) }); s.tick(5e-3); if (t < times[out.length] - 0.1) c.parts.forEach((q) => q.def === 'led' && s.lamps(q.uuid)); } return out;
  };
  it('ციფრული გამოსავალი: რეზისტორზე 2,8 V, ერთ ფეხზე ორი შუქდიოდი რიგრიგობით და pinMode-ის გარეშე ორივე მკრთალად', async () => {
    const a = await lit('digout', programs.ledpin.code, [0.8, 1.8]); expect(a[0].u).toBeGreaterThan(2.75); expect(a[0].u).toBeLessThan(2.95); expect(a[0].on[0]).toBeGreaterThan(0.9); expect(a[1].u).toBeCloseTo(0, 2); expect(a[1].on[0]).toBeLessThan(0.02);
    const b = await lit('crossing', programs.crossing.code, [0.4, 0.9]); expect(b.map((q) => q.on.map((x) => x > 0.5))).toEqual([[true, false], [false, true]]);
    const c = await lit('crossing', programs.crossing.code.replace('  pinMode', '  // pinMode'), [0.4, 0.9]); for (const q of c) for (const x of q.on) { expect(x).toBeGreaterThan(0.3); expect(x).toBeLessThan(0.9); }
    const weak = await lit('digout', programs.ledpin.code.replace('  pinMode', '  // pinMode'), [0.8]); expect(weak[0].u! / 330).toBeCloseTo(0.09e-3, 5);
  });
  it('ორობითი მთვლელი: ოთხი შუქდიოდი ერთი ჩაწერით იცვლება', async () => { const q = await lit('portcount', programs.portcount.code, [0.25, 0.75, 1.25, 2.75, 5.25], 'c'); expect(q.map((r) => parseInt([...r.on].reverse().map((x) => (x > 0.5 ? 1 : 0)).join(''), 2))).toEqual([0, 1, 2, 5, 10]); });
  it('ჰაერში დარჩენილი ანალოგური ფეხი ყოველ ჩართვაზე სხვა რიცხვს იძლევა', async () => { const a = await heard('greenhouse', 3.2), b = await heard('greenhouse', 3.2), c = await heard('greenhouse', 3.2); expect(new Set([a, b, c].map(String)).size).toBeGreaterThan(1); });
});
