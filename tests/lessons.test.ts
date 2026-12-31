import { describe, expect, it } from 'vitest';
import { everyProgram } from '../src/blocks/build';
import { filesOf, pack } from '../src/code/image';
import { stamp } from '../src/code/program';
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
  it('დაფა ბრძანებას ასრულებს', async () => {
    expect((await heard('echo', 0.6, [[0.3, 'a5\n']])).slice(1)).toEqual(['a\tკოდი: 97', '5\tკოდი: 53', '', '\tკოდი: 10']); expect(await heard('lampcmd', 0.8, [[0.2, '1\n'], [0.5, '0\n']])).toEqual(['დაწერე 1 ან 0', 'ჩაირთო', 'გამოირთო']);
    expect((await heard('tempo', 3, [[0.5, '200\n']])).at(-1)).toBe('დაყოვნება: 200');
  });
  it('ჰაერში დარჩენილი ანალოგური ფეხი ყოველ ჩართვაზე სხვა რიცხვს იძლევა', async () => { const a = await heard('greenhouse', 3.2), b = await heard('greenhouse', 3.2), c = await heard('greenhouse', 3.2); expect(new Set([a, b, c].map(String)).size).toBeGreaterThan(1); });
});
