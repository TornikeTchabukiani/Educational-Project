import { describe, expect, it } from 'vitest';
import { everyProgram } from '../src/blocks/build';
import { filesOf, pack } from '../src/code/image';
import { stamp } from '../src/code/program';
import { circuits } from '../src/content/circuits';
import { buttonLevel, calm, crossing, guesses, kick, lampRow, lightCode, pwmOf, spread, rhythm, WEEK, ctc, frame, i2cBits, noticed, received, shifted } from '../src/content/FigMcu';
import { bytesOf, DAYS, halving, ramUse } from '../src/content/FigCode';
import { parseProject } from '../src/ui/store';
import { seen, TURNS } from '../src/content/FigDisplay';
import { readDigit } from '../src/content/ComboLab';
import { SEGMENTS } from '../src/model/segments';
import { inspect } from '../src/model/check';
import { drawings, withSheet } from '../src/content/schematics';
import { addWire } from '../src/model/sheet';
import { remoteFree, remoteSpot } from '../src/model/board';
import { soilVolts, starting } from '../src/content/FigModule';
import { meanCurrent, respond, swapped } from '../src/content/FigAuto';
import { filtered, groupOf, noteHz, pulseSpan, samples } from '../src/content/FigMeasure';
import { programs } from '../src/content/programs';
import { Steer } from '../src/engine/servo';
import { Simulation } from '../src/engine/simulation';
import { nanoPins } from '../src/model/mcu';
import type { Part, Project } from '../src/model/types';
import { compiler } from '../vendor/avr/node';

describe('სტატიების პროგრამები', () => {
  it('ყოველი პროგრამა ნამდვილი კომპილატორით ითარგმნება', async () => { const run = await compiler(); for (const [name, lang, code] of everyProgram()) { const r = await run(filesOf(lang, code)); expect('hex' in r ? '' : JSON.stringify(r), name).toBe(''); } }, 600000);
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
  it('ანალოგური შესავალი: ძაბვა, ხმაური და ციმციმის სიჩქარე სახელურით', async () => {
    const say = async (id: string, pot: number, seconds: number, noise: boolean) => {
      const code = programs[id].code, r = await (await compiler())(filesOf('ino', code)); if (!('hex' in r)) throw new Error(id); const c = circuits.analogin;
      const p: Project = { ...c, conditions: noise ? c.conditions : undefined, parts: c.parts.map((q) => (q.def === 'nano' ? { ...q, program: { lang: 'ino', code, of: stamp('ino', code), image: pack(r.hex), flash: 1, ram: 1 } } : q.def === 'potentiometer' ? { ...q, control: pot } : q)) }, s = new Simulation(p), led = c.parts.find((q) => q.def === 'led')!.uuid; let flips = 0, was = false;
      for (let t = 0; t < seconds; t += 5e-3) { s.tick(5e-3); const on = s.lamps(led)[0] > 0.5; if (on !== was) flips++; was = on; }
      return { text: new TextDecoder().decode(Uint8Array.from(s.board(c.parts.find((q) => q.def === 'nano')!.uuid)!.sent)).trim().split('\r\n'), flips };
    };
    expect((await say('potread', 0.2, 0.5, false)).text[0]).toBe('n = 204\tU = 1.00'); expect((await say('potread', 1, 0.5, false)).text[0]).toBe('n = 1023\tU = 5.00');
    const rows = (await say('average', 0.5, 4, true)).text.slice(0, -1).map((l) => l.match(/[\d.]+/g)!.map(Number)), dev = (k: number) => { const x = rows.map((q) => q[k]), m = x.reduce((a, b) => a + b) / x.length; return Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / x.length); };
    expect(rows.length).toBeGreaterThan(40); expect(dev(0)).toBeGreaterThan(1.2); expect(dev(0) / dev(1)).toBeGreaterThan(3.5);
    expect((await say('potblink', 0, 1, true)).flips).toBeGreaterThan(15); expect((await say('potblink', 1, 2.5, true)).flips).toBeLessThan(4);
    expect((await say('potmillis', 0, 1, true)).flips).toBeGreaterThan(15); expect((await say('potmillis', 1, 2.5, true)).flips).toBeLessThan(4);
    const t = (await say('adcreg', 0.5, 1.2, false)).text; expect(t[1]).toMatch(/^51[12]\t.*: 1[01]\d$/);
  });
  it('დრო: ორი რიტმი და გადავსება', async () => {
    expect(await heard('rollover', 0.2)).toEqual(['1000', '0', '1']); const up = (await heard('uptime', 3.5)).map(Number); expect(up.length).toBe(4); expect(up[0]).toBeLessThan(3); expect(up[3]).toBeGreaterThanOrEqual(3000); expect(up[3]).toBeLessThan(3010);
    const q = await lit('commands', programs.tworhythms.code, [0.2, 0.45, 0.69, 0.82, 1.05, 1.32]); expect(q.map((r) => r.on.map((x) => (x > 0.5 ? 1 : 0)).join(''))).toEqual(['00', '10', '00', '01', '11', '01']);
    for (const [d, e] of [[600, 300], [1000, 0], [200, 1950], [450, 900]]) { const a = rhythm('delay', d, 100, e), b = rhythm('millis', d, 100, e); expect(a.seen).toBeGreaterThanOrEqual(e); expect(a.seen - e).toBeLessThanOrEqual(2 * d); expect(b.seen).toBe(e); for (const k of [a, b]) expect(k.flips.every((t, i) => !i || t > k.flips[i - 1])).toBe(true); }
  });
  it('ბიტური ოპერაციები და ტაქტების რაოდენობა სტატიაში აღწერილს ემთხვევა', async () => {
    expect((await heard('bits', 0.4)).map((l) => l.slice(-8))).toEqual(['11001010', '00001111', '00001010', '11001111', '11000101', '00110101', '00101000', '00110010']);
    expect(await heard('mask', 0.6)).toEqual(['თავიდან:       00000101', 'ბიტი 3 ჩაირთო:  00001101', 'ბიტი 0 გაითიშა: 00001100', 'ბიტი 7 შეიცვალა:10001100', 'ბიტი 2 ჩართულია']);
    expect(await heard('date', 0.2)).toEqual(['13727', '2', '31.12.2026']); expect(await heard('cycles', 0.2)).toEqual(['digitalWrite: 73', 'PORTB: 2']);
  });
  /** წრედი პროგრამით: act ყოველ მომენტში ცვლის პროექტს, seen კი შუქდიოდის საშუალო სიკაშკაშეა. */
  const board = async (id: 'buttonin' | 'digout' | 'analogin' | 'pwmrc' | 'portcount' | 'running' | 'stepled' | 'crosswalk' | 'lightsense' | 'lightalarm' | 'tempmeter' | 'lampdrive' | 'relaydrive' | 'shiftleds' | 'tacho' | 'uart' | 'i2c' | 'commands' | 'melody' | 'pulsein' | 'lowvolt' | 'pcint' | 'spi' | 'spiloop' | 'sleepy' | 'control' | 'multiplex' | 'soilsense' | 'floatswitch' | 'sonar' | 'servo' | 'pumpdrive', code: string, lang: 'ino' | 'c' = 'ino') => {
    const r = await (await compiler())(filesOf(lang, code)); if (!('hex' in r)) throw new Error(id); const c = circuits[id] as Project, leds = c.parts.filter((q) => q.def === 'led').sort((a, b) => a.ref.localeCompare(b.ref)), nano = c.parts.find((q) => q.def === 'nano')!.uuid, led = c.parts.find((q) => q.def === 'led')?.uuid ?? '';
    let p: Project = { ...c, conditions: undefined, parts: c.parts.map((q) => (q.def === 'nano' ? { ...q, program: { lang, code, of: stamp(lang, code), image: pack(r.hex), flash: 1, ram: 1 } } : q)) }; const s = new Simulation(p);
    return { s, at: (ref: string, pin: string) => s.readings.get(p.parts.find((q) => q.ref === ref)!.uuid)!.i[pin], run: (sec: number) => { for (let t = 0; t < sec - 1e-9; t += 1e-3) s.tick(1e-3); }, press: (ref: string, v: number) => { p = { ...p, parts: p.parts.map((q) => (q.ref === ref ? { ...q, control: v } : q)) }; s.update(p); }, turn: (def: string, v: number) => { p = { ...p, parts: p.parts.map((q) => (q.def === def ? { ...q, control: v } : q)) }; s.update(p); }, lamp: () => s.lamps(led)[0], row: () => leds.map((q) => (s.lamps(q.uuid)[0] > 0.5 ? 1 : 0)).join(''), say: (t: string) => s.send(nano, new TextEncoder().encode(t)), text: () => new TextDecoder().decode(Uint8Array.from(s.board(nano)!.sent)).trim().split('\r\n') };
  };
  it('ღილაკი: რხევის გამო ათი დაჭერა მეტად ითვლება, რხევამაქრით კი ზუსტად', async () => {
    const press = async (code: string) => { const b = await board('buttonin', code); b.run(0.1); for (let k = 0; k < 10; k++) for (const v of [1, 0]) { b.turn('button', v); b.run(0.06); } return +b.text().at(-1)!; };
    expect(await press(programs.btncount.code)).toBeGreaterThan(13); expect(await press(programs.debounce.code)).toBe(10); expect(await press(programs.debounce.code.replace('PAUZA = 20', 'PAUZA = 0'))).toBeGreaterThan(13);
    for (const [id, lang] of [['btnled', 'ino'], ['btnc', 'c']] as const) { const b = await board('buttonin', programs[id].code, lang), seen: boolean[] = []; b.run(0.05); for (const v of [1, 0, 1]) { b.turn('button', v); b.run(0.02); b.lamp(); b.run(0.05); seen.push(b.lamp() > 0.5); } expect(seen, id).toEqual([true, false, true]); }
    expect([calm(0).count, calm(2).count, calm(3).count, calm(20).count, calm(30).count]).toEqual([5, 2, 1, 1, 0]); expect([0, 1, 2, 3].map((k) => buttonLevel(k, 0))).toEqual([undefined, 1, 1, 0]);
  });
  it('PWM: სიკაშკაშე, სახელური, სიხშირე და RC ფილტრის ძაბვა', async () => {
    for (const [id, lang] of [['fade', 'ino'], ['pwmc', 'c']] as const) { const b = await board('digout', programs[id].code, lang), at: number[] = []; b.run(0.05); for (let k = 0; k < 4; k++) { b.lamp(); b.run(0.02); at.push(b.lamp()); b.run(0.1); } expect(at[0], id).toBeLessThan(0.3); for (let k = 1; k < 4; k++) expect(at[k], id).toBeGreaterThan(at[k - 1]); b.run(2.48); b.lamp(); b.run(0.02); expect(b.lamp(), id).toBeLessThan(0.3); }
    const d = await board('analogin', programs.dimmer.code), on: number[] = []; for (const v of [0, 0.1, 0.2]) { d.turn('potentiometer', v); d.run(0.05); d.lamp(); d.run(0.05); on.push(d.lamp()); } expect(on[0]).toBeCloseTo(0, 6); expect(on[1] / on[2]).toBeGreaterThan(0.44); expect(on[1] / on[2]).toBeLessThan(0.56);
    const v = await board('pwmrc', programs.pwmvolt.code); v.run(10.6); const rows = v.text().map((l) => l.match(/[\d.]+/g)!.map(Number)); expect(rows.length).toBe(6); for (const [want, got] of rows) expect(Math.abs(want - got)).toBeLessThan(0.16);
    const f = await heard('fade', 0.01); expect(f).toEqual(['']); expect(pwmOf(51, false).duty * 5).toBeCloseTo(1, 6); expect(Math.round(pwmOf(1, false).f)).toBe(490); expect(Math.round(pwmOf(1, true).f)).toBe(977);
  });
  it('მასივი: საშუალო, უდიდესი და მორბენალი შუქდიოდები', async () => {
    expect(programs.week.code).toContain(`{${WEEK.join(', ')}}`); expect(await heard('week', 0.3)).toEqual(['საშუალო: 14.00', 'ყველაზე თბილი დღე: 7']);
    const frames = async (id: 'portcount' | 'running', name: string, lang: 'ino' | 'c', step: number, count: number) => { const b = await board(id, programs[name].code, lang), out: string[] = []; b.turn('potentiometer', 0.235); b.run(step / 2); for (let k = 0; k < count; k++) { b.row(); b.run(0.01); out.push(b.row()); b.run(step - 0.01); } return out; };
    expect(await frames('portcount', 'running', 'ino', 0.15, 5)).toEqual(['1000', '0100', '0010', '0001', '1000']); expect(await frames('portcount', 'patterns', 'c', 0.15, 9)).toEqual(['0001', '0011', '0111', '1111', '1110', '1100', '1000', '0000', '0001']);
    expect(await frames('running', 'runpot', 'ino', 0.15, 8)).toEqual(['1000', '0100', '0010', '0001', '0010', '0100', '1000', '0100']);
  });
  it('ფუნქცია: პასუხი, ასლი, SOS და ღილაკით არჩეული შუქდიოდი', async () => {
    expect(await heard('returns', 0.2)).toEqual(['144', '25', '97.88', '15']); expect(await heard('copy', 0.2)).toEqual(['5', '15']);
    const b = await board('stepled', programs.stepled.code), seen: string[] = []; b.run(0.05); for (let k = 0; k < 6; k++) { b.row(); b.run(0.01); seen.push(b.row()); for (const v of [1, 0]) { b.turn('button', v); b.run(0.06); } } expect(seen).toEqual(['100', '010', '001', '100', '010', '001']);
    const col = await board('stepled', programs.stepled.code.replace('i == nomeri', 'i <= nomeri')); col.run(0.05); for (let k = 0; k < 2; k++) for (const v of [1, 0]) { col.turn('button', v); col.run(0.06); } col.row(); col.run(0.01); expect(col.row()).toBe('111');
    const m = await board('portcount', programs.sos.code.replaceAll('LED_BUILTIN', '7')); let line = ''; for (let k = 0; k < 34; k++) { m.run(0.09); m.row(); m.run(0.02); line += m.row()[0]; m.run(0.09); } expect(line).toBe('1010100011101110111000101010000000'); 
  });
  it('თამაში: შემთხვევითი რიცხვი, switch და ორობითი ძებნა', async () => {
    const same = await heard('dice', 0.2); expect(same).toEqual(await heard('dice', 0.2)); expect(same[0].trim().split(' ').length).toBe(10); for (const l of await heard('lcg', 0.3)) { const [a, b] = l.split(/ +/); expect(a).toBe(b); }
    const seeded = programs.dice.code.replace('// random', 'random'), runs = new Set<string>(); for (let k = 0; k < 4; k++) { const b = await board('portcount', seeded); b.run(0.1); runs.add(b.text()[0]); } expect(runs.size).toBeGreaterThan(1);
    expect((await heard('menu', 0.5, [[0.2, 'x\n'], [0.3, '1\n']])).length).toBe(2);
    for (const luck of [1, 0]) {
      const b = await board('portcount', programs.guess.code); b.run(0.1); let lo = 1, hi = 100, n = 0;
      for (; n < 7; ) { const x = luck ? (lo + hi) >> 1 : 1; b.say(`${x}\n`); b.run(0.15); n++; const l = b.text().filter((q) => q.startsWith(`${x}: `)).at(-1)!; if (l.includes('გამოიცანი')) break; if (l.includes('მეტია')) lo = x + 1; else hi = x - 1; }
      b.run(0.4); const all = b.text(); expect(all.filter((q) => q.startsWith('ჩავიფიქრე')).length).toBe(2); if (luck) expect(all.at(-2)).toContain(`ცდების რაოდენობა: ${n}`);
    }
    for (let q = 1; q <= 100; q++) { expect(guesses(q, true).length).toBeLessThanOrEqual(7); expect(guesses(q, false).length).toBe(q); }
  });
  it('შუქნიშანი: პროგრამა სურათზე ნაჩვენებ მდგომარეობებს იმეორებს', async () => {
    const lights = ['00110', '01010', '10001', '10000'];   // D1–D5: მანქანების წითელი, ყვითელი, მწვანე და ფეხით მოსიარულის წითელი, მწვანე
    for (const presses of [[2, 9], [6, 14.25]]) {
      const b = await board('crosswalk', programs.crosswalk.code), plan = crossing(presses); b.run(0.02);
      for (let t = 0; t < 21; t += 0.25) { if (presses.includes(t)) b.turn('button', 1); b.row(); b.run(0.05); if (presses.includes(t)) b.turn('button', 0); b.row(); b.run(0.15); const state = [...plan].reverse().find(([f]) => f <= t)![1], got = b.row(); b.run(0.05); if (state === 3) expect([lights[2], lights[3]], `${presses} ${t}`).toContain(got); else if (!presses.includes(t)) expect(got, `${presses} ${t}`).toBe(lights[state]); }
    }
    const a = await board('crosswalk', programs.traffic.code), seen: string[] = []; for (const w of [1, 2.4, 2, 2.1]) { a.run(w); a.row(); a.run(0.02); seen.push(a.row().slice(0, 3)); } expect(seen).toEqual(['100', '010', '001', '010']);
    const c = await board('crosswalk', programs.crossc.code, 'c'); c.run(6); c.row(); c.run(0.02); expect(c.row()).toBe(lights[0]); c.turn('button', 1); c.run(0.1); c.turn('button', 0); c.run(1); c.row(); c.run(0.02); expect(c.row()).toBe(lights[1]); c.run(2); c.row(); c.run(0.02); expect(c.row()).toBe(lights[2]);
  }, 600000);
  it('სინათლის სენსორი: ღამის სანათი, ორი ზღვარი და ხმა', async () => {
    const last = (b: Awaited<ReturnType<typeof board>>) => +b.text().at(-1)!, a = await board('lightsense', programs.photoread.code); for (const e of [-1, 1, 2, 3]) { a.turn('photoresistor', e); a.run(0.3); expect(Math.abs(last(a) - lightCode(10 ** e, 10000)), String(e)).toBeLessThan(3); }
    const n = await board('lightsense', programs.nightlamp.code), lit: number[] = []; for (const e of [0, 1.3, 3]) { n.turn('photoresistor', e); n.run(0.05); n.lamp(); n.run(0.05); lit.push(n.lamp()); } expect(lit[0]).toBeGreaterThan(0.9); expect(lit[2]).toBeLessThan(0.02);
    const two = await board('lightsense', programs.twothr.code), on: boolean[] = []; for (const e of [2, 0.6, 0.2, 0.6, 1.5]) { two.turn('photoresistor', e); two.run(0.1); two.lamp(); two.run(0.05); on.push(two.lamp() > 0.5); } expect(on).toEqual([false, false, true, true, false]); expect(two.text()).toEqual(['1', '2']);
    const t = await board('lightalarm', programs.lightalarm.code); t.run(0.2); let quiet = 0, loud = 0; for (let k = 0; k < 100; k++) { t.run(0.001); quiet = Math.max(quiet, Math.abs(t.at('LS1', '1'))); } t.turn('photoresistor', 3); for (let k = 0; k < 300; k++) { t.run(0.001); loud = Math.max(loud, Math.abs(t.at('LS1', '1'))); } expect(quiet).toBeLessThan(1e-4); expect(loud).toBeGreaterThan(0.015); expect(loud).toBeLessThan(0.0205);
    expect(lampRow(0).flips).toBeGreaterThan(6); expect(lampRow(100).flips).toBe(2);
  });
  it('თერმომეტრი: ფორმულა, ერთეულები, ზღვრები და ცხრილი', async () => {
    const a = await board('tempmeter', programs.thermo1.code); for (const c of [0, 25, 60]) { a.turn('thermistor', c); a.run(0.7); expect(Math.abs(+a.text().at(-1)! - c), String(c)).toBeLessThan(0.3); }
    const b = await board('tempmeter', programs.thermo.code), on: boolean[] = []; for (const c of [25, 31, 29, 27]) { b.turn('thermistor', c); b.run(1); b.lamp(); b.run(0.1); on.push(b.lamp() > 0.5); } expect(on).toEqual([false, true, true, false]); expect(b.text().at(-1)).toMatch(/^(26\.9|27\.0|27\.1) °C$/); b.say('f'); b.run(1.1); expect(b.text().at(-1)).toMatch(/^80\.[5-7] °F$/); b.say('k'); b.run(1.1); expect(b.text().at(-1)).toMatch(/^300\.[1-2] K$/);
    const c = await board('tempmeter', programs.thermotab.code); c.run(0.2); const [f, g] = c.text().map((l) => l.match(/[\d.]+/g)!.map(Number)); expect(Math.abs(f[0] - g[0])).toBeLessThan(0.7); expect(f[1]).toBeGreaterThan(230); expect(f[1]).toBeLessThan(310); expect(g[1]).toBeLessThan(65);
    expect(spread(1) / spread(16)).toBeGreaterThan(3); expect(spread(1) / spread(16)).toBeLessThan(5);
  });
  it('დიდი დენი: ნათურა ტრანზისტორით და რელეთი', async () => {
    const a = await board('lampdrive', programs.dimlamp.code), avg: number[] = []; for (const v of [0, 0.5, 1]) { a.turn('potentiometer', v); a.run(0.6); let sum = 0; for (let k = 0; k < 300; k++) { a.run(0.001); sum += Math.abs(a.at('LA1', '1')); } avg.push(sum / 300); } expect(avg[0]).toBeLessThan(1e-4); expect(avg[1]).toBeGreaterThan(0.06); expect(avg[2]).toBeGreaterThan(0.14); expect(Math.abs(a.at('A1', 'D3'))).toBeLessThan(0.001);
    const b = await board('relaydrive', programs.relaycmd.code), i: number[] = []; b.run(0.2); for (const c of ['1', '0']) { b.say(c); b.run(0.5); i.push(Math.abs(b.at('LA1', '1'))); if (c === '1') { expect(Math.abs(b.at('A1', 'A1'))).toBeLessThan(0.005); expect(Math.abs(b.at('K1', 'A1'))).toBeGreaterThan(0.028); } } expect(i[0]).toBeGreaterThan(0.29); expect(i[1]).toBeLessThan(1e-6); expect(b.text().slice(1)).toEqual(['ჩართულია', 'გამორთულია']);
    expect(kick(0.02, false)[0]).toBe(60); expect(kick(0.02, true)[0]).toBe(5.7);
  });
  it('წანაცვლების რეგისტრი: რიცხვი, მორბენალი შუქდიოდი, ანიმაცია და გაგზავნის დრო', async () => {
    const rows = async (id: 'shiftman' | 'shiftrun' | 'shiftanim', step: number, n: number) => { const b = await board('shiftleds', programs[id].code), out: string[] = []; b.run(step / 2); for (let k = 0; k < n; k++) { b.row(); b.run(0.01); out.push(b.row()); b.run(step - 0.01); } return out; };
    expect(await rows('shiftman', 0.3, 6)).toEqual([0, 1, 2, 3, 4, 5].map((n) => n.toString(2).padStart(8, '0')));
    expect(await rows('shiftrun', 0.1, 15)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1, 0].map((i) => (1 << i).toString(2).padStart(8, '0')));
    expect(await rows('shiftanim', 0.15, 7)).toEqual(['10000001', '01000010', '00100100', '00011000', '00100100', '01000010', '10000001']);
    const q = await board('shiftleds', programs.shiftspeed.code); q.run(0.3); const [slow, fast] = q.text().map((l) => parseFloat(l.split(': ')[1])); expect(Math.abs(slow - 124)).toBeLessThan(2); expect(fast).toBeCloseTo(8.1, 0);
    const b = await board('shiftleds', programs.shiftman.code.replace('int n = 0', 'int n = 255')); b.run(0.2); expect(b.at('D1', 'A')).toBeGreaterThan(0.0075); expect(b.at('U1', 'VCC')).toBeLessThan(0.07);
    for (let k = 0; k <= 8; k++) expect(shifted(37, k)).toHaveLength(8); expect(shifted(37, 8).join('')).toBe('00100101');
  }, 600000);
  it('გარე წყვეტა: შემოწმებას დაჭერა ეკარგება, წყვეტას არა', async () => {
    const presses = async (id: 'pollbtn' | 'intrbtn' | 'intrclean') => { const b = await board('buttonin', programs[id].code); b.run(0.2); for (let k = 0; k < 8; k++) { b.turn('button', 1); b.run(0.1); b.turn('button', 0); b.run(0.27); } b.run(1.2); return Number(b.text().at(-1)); };
    expect(await presses('pollbtn')).toBeLessThan(4); expect(await presses('intrbtn')).toBeGreaterThan(8); expect(await presses('intrclean')).toBe(8);
    const wait = async (code: string) => { const b = await board('buttonin', code); b.run(0.2); b.turn('button', 1); b.run(0.3); return b.text().length; }; expect(await wait(programs.novolatile.code)).toBe(1); expect(await wait(programs.novolatile.code.replace('bool ', 'volatile bool '))).toBe(2);
    const c = await board('buttonin', programs.intrc.code, 'c'), seen: boolean[] = []; c.run(0.05); for (const v of [1, 0, 1]) { c.turn('button', v); c.run(0.02); c.lamp(); c.run(0.05); seen.push(c.lamp() > 0.5); } expect(seen).toEqual([true, false, true]);
    expect(noticed(1.4, 0.2, 1)).toBeUndefined(); expect(noticed(1.9, 0.2, 1)).toBe(2);
  }, 600000);
  it('შიდა წყვეტა: წამზომი და სიხშირის მთვლელი', async () => {
    const b = await board('buttonin', programs.stopwatch.code); b.run(0.2); b.turn('button', 1); b.run(0.1); b.turn('button', 0); b.run(0.95); b.turn('button', 1); b.run(0.1); b.turn('button', 0); b.run(0.5); const last = Number(b.text().at(-1)); expect(last).toBeGreaterThanOrEqual(1); expect(last).toBeLessThanOrEqual(1.1);
    const f = await board('tacho', programs.freqmeter.code); f.run(3.1); expect(f.text()).toEqual(['250 Hz', '250 Hz', '250 Hz']);
    expect(ctc(256, 31249)).toBe(2); expect(ctc(64, 24999)).toBe(10); expect(ctc(256, 62499)).toBe(1);
  }, 600000);
  /** ორი დაფა ერთ წრედში; rom: EEPROM მეხსიერება წინა გაშვებიდან. */
  const pair = async (id: 'uart' | 'i2c', a: string, b: string, edit: (p: Project) => Project = (p) => p) => {
    const load = async (code: string) => { const r = await (await compiler())(filesOf('ino', code)); if (!('hex' in r)) throw new Error(JSON.stringify(r)); return { lang: 'ino' as const, code, of: stamp('ino', code), image: pack(r.hex), flash: 1, ram: 1 }; }, both = [await load(a), await load(b)]; let k = 0;
    let p = edit({ ...circuits[id], parts: circuits[id].parts.map((q): Part => (q.def === 'nano' ? { ...q, program: both[k++] } : q)) } as Project); const s = new Simulation(p), [A, B] = p.parts.filter((q) => q.def === 'nano').map((q) => q.uuid), led = p.parts.find((q) => q.def === 'led')?.uuid ?? '';
    return { run: (sec: number) => { for (let t = 0; t < sec - 1e-9; t += 1e-3) s.tick(1e-3); }, turn: (def: string, v: number) => { p = { ...p, parts: p.parts.map((q) => (q.def === def ? { ...q, control: v } : q)) }; s.update(p); }, L: (b: 'A' | 'B') => s.lamps(b === 'A' ? A : B)[0], led: () => s.brightness(led) ?? 0, text: () => new TextDecoder().decode(Uint8Array.from(s.board(A)!.sent)).trim().split(/\r?\n/) };
  };
  it('UART: სახელური მეორე დაფის შუქდიოდს მართავს, პასუხი მოწმდება, სხვა სიჩქარით კი კავშირი არ არის', async () => {
    const light = async (v: number, b = programs.uartrecv.code) => { const q = await pair('uart', programs.uartsend.code, b); q.turn('potentiometer', v); q.run(0.4); q.led(); q.run(0.2); return q.led(); }; const lo = await light(0.2), hi = await light(0.9); expect(lo).toBeGreaterThan(0.0005); expect(hi / lo).toBeGreaterThan(3); expect(await light(0.9, programs.uartrecv.code.replace('9600', '4800'))).toBeLessThan(hi / 2);
    const ok = await pair('uart', programs.uartask.code, programs.uartans.code); ok.run(0.5); ok.L('A'); ok.run(0.05); expect(ok.L('A')).toBeGreaterThan(0.9);
    const cut = await pair('uart', programs.uartask.code, programs.uartans.code, (p) => ({ ...p, jumpers: p.jumpers.filter((j) => j.to !== 'c47') })); cut.run(0.9); cut.L('A'); cut.run(0.05); expect(cut.L('A')).toBeLessThan(0.1);
    expect(frame(65)).toEqual([0, 1, 0, 0, 0, 0, 0, 1, 0, 1]); for (const c of [65, 75, 85, 53, 63]) for (const e of [-5, 0, 5]) expect(received(c, e)).toEqual({ code: c, ok: true }); expect(received(65, 12)).not.toEqual({ code: 65, ok: true });
  }, 600000);
  it('I²C: მისამართი, მოთხოვნა, ბრძანება და მოწყვეტილი სადენი', async () => {
    const scan = await pair('i2c', programs.i2cscan.code, programs.i2cslave.code); scan.run(0.15); expect(scan.text()).toEqual(['მისამართი 8', 'დასასრული']);
    const q = await pair('i2c', programs.i2cmaster.code, programs.i2cslave.code); q.run(0.2); const on: number[] = []; for (let k = 0; k < 3; k++) { q.turn('button', 1); q.run(0.1); q.turn('button', 0); q.run(0.6); q.L('B'); q.run(0.03); on.push(Math.round(q.L('B'))); } expect(on).toEqual([1, 0, 1]); expect(q.text().at(-1)).toBe('3');
    for (const to of ['i53', 'j52']) { const cut = await pair('i2c', programs.i2cmaster.code, programs.i2cslave.code, (p) => ({ ...p, jumpers: p.jumpers.filter((j) => j.to !== to) })); cut.run(0.7); expect(cut.text().at(-1), to).toBe('პასუხი არ მოვიდა'); }
    expect(i2cBits(8, 77).map((b) => b.bit).join('')).toBe('000100000010011010'); expect(i2cBits(9, 77)).toHaveLength(9);
  }, 600000);
  it('EEPROM: რიცხვი გამორთვას, ახალ პროგრამასაც უძლებს და სანათიც იგივე რჩება', async () => {
    const rom = new Map<string, Uint8Array>(), once = async (id: 'eeboot' | 'eeread' | 'eeput' | 'eespeed') => { const code = programs[id].code, r = await (await compiler())(filesOf('ino', code)) as { hex: string }, p = { ...circuits.mcu, parts: circuits.mcu.parts.map((q) => ({ ...q, program: { lang: 'ino' as const, code, of: stamp('ino', code), image: pack(r.hex), flash: 1, ram: 1 } })) } as Project, s = new Simulation(p, rom), u = p.parts[0].uuid; for (let t = 0; t < 0.15; t += 1e-3) s.tick(1e-3); rom.set(u, s.board(u)!.rom); return new TextDecoder().decode(Uint8Array.from(s.board(u)!.sent)).trim().split('\r\n'); };
    expect(await once('eeboot')).toEqual(['ჩართვა ნომერი 1']); expect(await once('eeboot')).toEqual(['ჩართვა ნომერი 2']); expect((await once('eeread')).slice(0, 2)).toEqual(['0: 2', '1: 255']); expect(await once('eeput')).toEqual(['21.50', '123456']); expect(parseInt((await once('eespeed'))[0].slice(7))).toBeCloseTo(3404, -2);
    const b = await board('buttonin', programs.eelamp.code); b.run(0.05); for (let k = 0; k < 2; k++) { b.turn('button', 1); b.run(0.1); b.turn('button', 0); b.run(0.1); } b.lamp(); b.run(0.1); const was = b.at('D1', 'A'); expect(was).toBeDefined(); const glow = b.lamp(); expect(glow).toBeGreaterThan(0.001); b.turn('nano', 0); b.run(0.1); b.lamp(); b.run(0.05); expect(b.lamp()).toBeLessThan(1e-6); b.turn('nano', 1); b.run(0.1); b.lamp(); b.run(0.1); expect(Math.abs(b.lamp() - glow) / glow).toBeLessThan(0.1);
  }, 600000);
  it('დაფა ბრძანებას ასრულებს', async () => {
    expect((await heard('echo', 0.6, [[0.3, 'a5\n']])).slice(1)).toEqual(['a\tკოდი: 97', '5\tკოდი: 53', '', '\tკოდი: 10']); expect(await heard('lampcmd', 0.8, [[0.2, '1\n'], [0.5, '0\n']])).toEqual(['დაწერე 1 ან 0', 'ჩაირთო', 'გამოირთო']);
    expect((await heard('tempo', 3, [[0.5, '200\n']])).at(-1)).toBe('დაყოვნება: 200');
  });
  /** წრედი თავის Nano-სთან ერთად: ვოლტმეტრის ჩვენება და შუქდიოდების სიკაშკაშე მოცემულ მომენტებში. */
  const lit = async (id: 'digout' | 'crossing' | 'portcount' | 'commands', code: string, times: number[], lang: 'ino' | 'c' = 'ino') => {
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
  it('ტექსტი: დამამთავრებელი ნული, შედარება, ფორმატი და ქართული ასოები', async () => {
    expect(await heard('chars', 0.2)).toEqual(['4', '5', '0\t78', '1\t97', '2\t110', '3\t111', '4\t0']); expect(await heard('strcompare', 0.2)).toEqual(['0', '1', '1']); expect(await heard('setval', 0.2)).toEqual(['120', '60']); expect(await heard('fmt', 0.2)).toEqual(['07:05:09', 't =  23.5 C']);
    expect(await heard('strobj', 0.2)).toEqual(['3', 'pwm', '201']); expect(await heard('georgian', 0.2)).toEqual(['9', '27', '225', '131', '144']); expect(await heard('digits', 0.2)).toEqual(['4096', '4']); expect(bytesOf('ანა').length).toBe(9); expect(bytesOf('სენსორი').length + 1).toBe(22);
  });
  it('დაფა სიტყვიერ ბრძანებას ასრულებს', async () => {
    const play = async (code: string, words: string[]) => { const b = await board('commands', code), seen: string[] = []; b.run(0.05); for (const w of words) { b.say(`${w}\n`); b.run(0.1); b.row(); b.run(0.01); seen.push(b.row()); } return { seen, text: b.text() }; }, code = programs.orders.code;
    const a = await play(code, ['red on', 'green on', 'red off', 'green off', 'blue on', 'red on and a very long tail of words', 'red on']); expect(a.seen).toEqual(['10', '11', '01', '00', '00', '00', '10']); expect(a.text).toEqual(['უცნობი ბრძანებაა: blue on', 'უცნობი ბრძანებაა: red on and a very l']);
    const open = await play(code.replace("      text[n] = '\\0';\n", ''), ['green off', 'red on']); expect(open.text).toEqual(['უცნობი ბრძანებაა: red onoff']);
    expect((await play(code.replace('text[20]', 'text[60]').replace('"red on"', '"წითელი"'), ['წითელი'])).seen).toEqual(['10']);
  });
  it('სტრუქტურა და ცხრილი: პასუხები და განათების სცენარი', async () => {
    expect(await heard('days', 0.3)).toEqual(['ყველაზე თბილი დღე: სამ', 'ტენიანობა ამ დღეს: 45']); expect(await heard('points', 0.2)).toEqual(['5.00', '5', '6.40']); const t = await heard('table', 0.3); expect(t.map((l) => l.split('\t').slice(0, 4).map(Number))).toEqual(DAYS); expect(t.map((l) => l.split('| ')[1])).toEqual(['13.00', '15.00', '11.00']);
    const heart = await heard('heart', 0.4); expect(heart[0]).toBe('..####..####..'); expect((await heard('packed', 0.4)).slice(0, 6)).toEqual(heart); expect((await heard('packed', 0.4))[6]).toBe('ბაიტი: 6');
    const b = await board('running', programs.lightshow.code), seen: string[] = []; b.turn('potentiometer', 0.2); b.run(0.15); for (const ms of [300, 300, 300, 300, 800, 400]) { b.row(); b.run(0.01); seen.push(b.row()); b.run(ms / 1000 - 0.01 + (ms === 300 ? 0 : 0)); } expect(seen.slice(0, 5)).toEqual(['1001', '0110', '1001', '0110', '1111']);
  });
  it('კლასი: დამოუკიდებელი ობიექტები, სამი რიტმი და ორობითი მთვლელი', async () => {
    expect(await heard('counters2', 0.2)).toEqual(['2', '1', '0', '1']); const b = await board('stepled', programs.blinkers.code), flips = [0, 0, 0]; let last = ''; for (let k = 0; k < 330; k++) { b.row(); b.run(0.01); const r = b.row(); if (last) for (let i = 0; i < 3; i++) if (r[i] !== last[i]) flips[i]++; last = r; } expect(Math.abs(flips[0] - 16)).toBeLessThanOrEqual(1); expect(Math.abs(flips[1] - 10)).toBeLessThanOrEqual(1); expect(Math.abs(flips[2] - 6)).toBeLessThanOrEqual(1);
    const g = await board('stepled', programs.twoclass.code), seen: number[] = []; g.run(0.05); for (let k = 0; k < 8; k++) { for (const v of [1, 0]) { g.turn('button', v); g.run(0.06); } g.row(); g.run(0.01); seen.push(parseInt(g.row(), 2)); } expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7, 0]);
  }, 600000);
  it('შეცდომის ძებნა: ყოველი აღწერილი შედეგი ნამდვილია', async () => {
    const run = await compiler(), log = await run(filesOf('ino', programs.typo.code)) as { log: string }; expect([...log.log.matchAll(/ino:(\d+):\d+: error/g)].map((q) => +q[1])).toEqual([9, 10]);
    expect(await heard('badavg', 0.2)).toEqual(['საშუალო: -310']); const code = programs.badavg.code, open = await board('digout', code.replace('// Serial', 'Serial')); open.run(1); const rows = open.text().map((l) => l.split('\t').map(Number)); expect(rows[31]).toEqual([32, 32000]); expect(rows[32]).toEqual([33, -32536]); expect(rows[33]).toEqual([34, -31536]); const good = await board('digout', code.replace('int jami', 'long jami')); good.run(0.2); expect(good.text()).toEqual(['საშუალო: 1000']);
    for (const fix of [false, true]) { const b = await board('analogin', fix ? programs.wrappwm.code.replace('LED, n', 'LED, n / 4') : programs.wrappwm.code), on: number[] = []; b.run(0.05); for (let k = 0; k <= 40; k++) { b.turn('potentiometer', k / 40); b.run(0.21); b.lamp(); b.run(0.01); on.push(b.lamp()); } const falls = on.filter((x, i) => i && x < on[i - 1] - 0.25).length; expect(falls).toBe(fix ? 0 : 3); }
    expect(await heard('dbg', 0.2)).toEqual(['a = 7', 'b = 5', 'c = 32', 'დასასრული']); const [, short, long] = (await heard('printcost', 0.4)).map(Number); expect(short).toBeLessThan(80); expect(long).toBeGreaterThan(40000); expect(long).toBeLessThan(45000); for (let b = 1; b <= 16; b++) expect(halving(b).length).toBe(4);
  }, 600000);
  it('მეხსიერება: ზომები, მაჩვენებელი, სტეკი და ცხრილი Flash-ში', async () => {
    const run = await compiler(), sizes = async (code: string, lang: 'ino' | 'c' = 'ino') => { const r = await run(filesOf(lang, code)); if (!('hex' in r)) throw new Error('hex'); return r.sizes; }; expect((await sizes(programs.ramtext.code)).ram).toBe(300); expect((await sizes(programs.flashtext.code)).ram).toBe(188); expect(await sizes(programs.sintablec.code, 'c')).toEqual({ flash: 202, ram: 0 });
    const plain = programs.sintable.code; expect((await sizes(plain.replace(' PROGMEM', '').replace('pgm_read_byte(&TALGA[i])', 'TALGA[i]'))).ram - (await sizes(plain)).ram).toBe(32); expect(ramUse(0, false, 0, 0).fixed).toBe(188);
    expect(await heard('address', 0.2)).toEqual(['256', '5', '8']); expect(await heard('swap', 0.2)).toEqual(['7', '3']); expect(await heard('flashtext', 0.4)).toEqual(await heard('ramtext', 0.4)); const free = (await heard('freeram', 0.3)).map((l) => +l.split('\t')[1]); for (let k = 1; k < 5; k++) expect(free[k - 1] - free[k]).toBe(58); expect(free[5]).toBeGreaterThan(free[0]); const [a, b, c] = (await heard('fragment', 0.4)).map(Number); expect(a - b).toBeGreaterThan(200); expect(c).toBe(b);
    for (const [id, lang] of [['sintable', 'ino'], ['sintablec', 'c']] as const) { const q = await board('digout', programs[id].code, lang), on: number[] = []; for (let k = 0; k < 16; k++) { q.run(0.09); q.lamp(); q.run(0.02); on.push(q.lamp()); q.run(0.01); } expect(on[0], id).toBeLessThan(0.1); expect(Math.max(...on.slice(6, 10)), id).toBeGreaterThan(0.95); expect(on[15], id).toBeLessThan(0.15); }
  }, 600000);
  it('სწრაფი PWM: ნულოვანი მნიშვნელობისას შუქდიოდი თითქმის ჩამქრალია', async () => {
    const at = async (x: number, com = 2, cs = 4) => { const b = await board('digout', `#include <avr/io.h>\nint main(void) { DDRD |= (1 << 3); OCR2B = ${x}; TCCR2A = (${com} << COM2B0) | (1 << WGM21) | (1 << WGM20); TCCR2B = ${cs}; while (1); }`, 'c'); b.run(0.1); b.lamp(); b.run(0.1); return b.lamp(); };
    for (const cs of [1, 4]) { const zero = await at(0, 2, cs), half = await at(128, 2, cs), full = await at(255, 2, cs); expect(zero).toBeLessThan(0.05); expect(half).toBeGreaterThan(0.4); expect(full).toBeGreaterThan(0.95); expect(await at(0, 3, cs)).toBeGreaterThan(0.95); }
  }, 600000);
  it('ბგერა: ნოტების სიხშირე და მელოდია დინამიკზე', async () => {
    const rows = (await heard('notefreq', 0.5)).map((l) => +l.split('\t')[1]); rows.forEach((f, i) => expect(Math.abs(f - noteHz(i))).toBeLessThan(0.02)); const gama = [262, 294, 330, 349, 392, 440, 494, 523]; expect([0, 2, 4, 5, 7, 9, 11, 12].map((n) => Math.round(noteHz(n)))).toEqual(gama);
    /** დინამიკის ფეხის სიხშირე: დონის ზრდის რაოდენობა ერთ ფანჯარაში. */
    const hz = (b: Awaited<ReturnType<typeof board>>, sec: number) => { const ls = (circuits.melody as Project).parts.find((q) => q.ref === 'LS1')!.uuid; let n = 0, was = false; for (let t = 0; t < sec; t += 1e-4) { b.s.tick(1e-4); const now = Math.abs(Object.values(b.s.readings.get(ls)!.i)[0] ?? 0) > 5e-3; if (now && !was) n++; was = now; } return n / sec; };
    for (const [id, lang] of [['beep', 'ino'], ['tonec', 'c']] as const) { const b = await board('melody', programs[id].code, lang); b.run(0.05); expect(Math.abs(hz(b, 0.5) - 440), id).toBeLessThan(5); }
    const s = await board('melody', programs.scale.code); s.run(0.02); for (const f of gama) { expect(Math.abs(hz(s, 0.25) - f)).toBeLessThan(9); s.run(0.08); }
    const t = await board('melody', programs.theremin.code); for (const [v, f] of [[0, 262], [0.45, 349], [1, 523]]) { t.turn('potentiometer', v); t.run(0.05); expect(Math.abs(hz(t, 0.25) - f)).toBeLessThan(9); }
    const o = await board('melody', programs.odetojoy.code); o.turn('potentiometer', 1); o.run(0.01); const played: number[] = []; for (let k = 0; k < 8; k++) { played.push(hz(o, 0.16)); o.run(0.04); } [330, 330, 349, 392, 392, 349, 330, 294].forEach((f, k) => expect(Math.abs(played[k] - f), String(k)).toBeLessThan(14));
  }, 600000);
  it('იმპულსი: pulseIn, სიხშირე, შევსების კოეფიციენტი და მორზეს გასაღები', async () => {
    const a = await board('pulsein', programs.pulse1.code); a.run(1.2); for (const x of a.text()) expect(Math.abs(+x - 512)).toBeLessThan(12);
    const b = await board('pulsein', programs.duty.code); for (const v of [0.2, 0.4, 0.8]) { b.turn('potentiometer', v); b.run(0.75); const q = b.text().at(-1)!.match(/[\d.]+/g)!.map(Number); expect(Math.abs(q[1] - 490)).toBeLessThan(8); expect(Math.abs(q[2] - v * 100)).toBeLessThan(2.1); } b.turn('potentiometer', 1); b.run(0.9); expect(b.text().at(-1)).toBe('იმპულსი არ არის');
    const m = await board('buttonin', programs.morsekey.code); m.run(0.05); for (const t of [0.1, 0.5, 0.12]) { m.turn('button', 1); m.run(t); m.turn('button', 0); m.run(0.2); } const marks = m.text(); expect(marks.map((l) => l.at(-1))).toEqual(['.', '-', '.']); expect(Math.abs(parseInt(marks[1]) - 500)).toBeLessThan(15);
    const own = await board('pulsein', programs.ownpulse.code); own.run(0.1); const [x, y] = own.text().map(Number); expect(Math.abs(x - y)).toBeLessThan(12); expect(pulseSpan(0.2, 0.4, true)).toEqual([1, 1.4]); expect(pulseSpan(0.2, 0.4, false)).toEqual([0.4, 1]); expect(pulseSpan(0, 0.5, true)).toEqual([0, 0.5]);
  }, 600000);
  it('ზუსტი ანალოგური გაზომვა: საყრდენი, კვების ძაბვა და ფილტრები', async () => {
    const r = await board('lowvolt', programs.refs.code); r.run(0.5); const [d, i] = r.text().slice(0, 2).map((l) => l.match(/[\d.]+/g)!.map(Number)); expect(Math.abs(d[1] - 510)).toBeLessThan(6); expect(Math.abs(i[1] - 510)).toBeLessThan(2); expect(i[0] / d[0]).toBeGreaterThan(4.4); r.turn('potentiometer', 1); r.run(1.5); expect(+r.text().filter(Boolean).at(-1)!.split('\t')[0]).toBeLessThan(1000);
    expect(Math.abs(+(await heard('vcc', 0.2))[0] - 5)).toBeLessThan(0.05); const mv = await board('lowvolt', programs.millivolt.code); mv.run(0.5); expect(Math.abs(+mv.text().at(-1)!.slice(3) - 510)).toBeLessThan(3);
    const spread = (x: number[]) => { const m = x.reduce((p, q) => p + q, 0) / x.length; return Math.sqrt(x.reduce((p, q) => p + (q - m) ** 2, 0) / x.length); }, rows = async (id: string, sec: number) => { const b = await board('analogin', programs[id].code.replace('random(25)', 'random(12)')); b.s.board((circuits.analogin as Project).parts.find((q) => q.def === 'nano')!.uuid)!.noisy = true; b.run(sec); return b.text().slice(3, -1).map((l) => l.match(/-?[\d.]+/g)!.map(Number)); };
    const sm = (await rows('smooth', 4)).slice(30); expect(spread(sm.map((q) => q[1]))).toBeLessThan(spread(sm.map((q) => q[0])) * 0.6); const me = await rows('median', 6); expect(Math.max(...me.map((q) => q[0]))).toBeGreaterThan(780); expect(Math.max(...me.map((q) => q[1]))).toBeGreaterThan(560); expect(spread(me.map((q) => q[2]))).toBeLessThan(spread(me.map((q) => q[1])) * 0.5);
    const os = await rows('oversample', 8); expect(spread(os.map((q) => q[1]))).toBeLessThan(spread(os.map((q) => q[0])) * 0.7); expect(filtered(samples, 2, 5).slice(8, 46).every((q) => Math.abs(q - 40) < 6)).toBe(true); expect(Math.max(...filtered(samples, 1, 5).slice(8, 46).map((q) => Math.abs(q - 40)))).toBeGreaterThan(5);
  }, 600000);
  it('PCINT: ჯგუფები, ორი ღილაკი და რხევამაქრი', async () => {
    expect(groupOf(10)).toEqual({ g: 0, bit: 2, num: 2, name: 'D10' }); expect(groupOf(14).num).toBe(8); expect(groupOf(7).num).toBe(23); expect(await heard('pcany', 0.2)).toEqual(['1', '10']);
    const a = await board('pcint', programs.pcbasic.code); a.run(0.05); a.press('SW1', 1); a.run(0.1); a.press('SW1', 0); a.run(1.1); expect(+a.text().at(-1)!).toBeGreaterThanOrEqual(2);
    const w = await board('pcint', programs.pcwho.code), seen: string[] = []; w.run(0.1); for (const ref of ['SW1', 'SW2', 'SW1', 'SW1', 'SW2']) { w.press(ref, 1); w.run(0.1); w.press(ref, 0); w.run(0.1); w.row(); w.run(0.01); seen.push(w.row()); } expect(seen).toEqual(['10', '11', '01', '11', '10']); w.run(1.1); expect(w.text().at(-1)).toBe('3\t2');
    const c = await board('pcint', programs.pcc.code, 'c'), out: string[] = []; c.run(0.05); for (const [ref, v] of [['SW1', 1], ['SW2', 1], ['SW1', 0], ['SW2', 0]] as const) { c.press(ref, v); c.run(0.05); c.row(); c.run(0.01); out.push(c.row()); } expect(out).toEqual(['10', '11', '01', '00']);
    const run = await compiler(), clash = await run(filesOf('ino', `#include <SoftwareSerial.h>\nSoftwareSerial s(7, 8);\nISR(PCINT1_vect) {}\nvoid setup() { s.begin(9600); }\nvoid loop() {}`)) as { log: string }; expect(clash.log).toContain('multiple definition of `__vector_4');
  }, 600000);
  it('SPI: ბაიტი სადენით მიდის და მოდის, რეგისტრი კი მას იღებს', async () => {
    const loop = await board('spiloop', programs.spiloop.code); loop.run(0.2); expect(loop.text()).toEqual(['7 -> 7', '57 -> 57', '107 -> 107', '157 -> 157']); const other = await board('spiloop', programs.spiloop.code.replace('SPI_MODE0', 'SPI_MODE3').replace('MSBFIRST', 'LSBFIRST')); other.run(0.2); expect(other.text()[3]).toBe('157 -> 157'); const alone = await heard('spiloop', 0.2); expect(alone[1]).toBe('57 -> 0');
    const [slow, fast] = (await heard('spispeed', 0.3)).map((l) => +l.split(': ')[1]); expect(slow).toBeGreaterThan(110); expect(fast).toBeLessThan(2); expect(slow / fast).toBeGreaterThan(70); for (let n = 0; n <= 8; n++) expect(swapped(n).every((x) => x >= 0 && x < 256)).toBe(true); expect(swapped(8)).toEqual([swapped(0)[1], swapped(0)[0]]);
    const s = await board('spi', programs.spishift.code), seen: string[] = []; s.run(0.04); for (let k = 0; k < 14; k++) { s.row(); s.run(0.01); seen.push(s.row()); s.run(0.07); } expect(seen.map((x) => x.indexOf('1'))).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 6, 5, 4, 3, 2, 1]); expect(seen.every((x) => [...x].filter((q) => q === '1').length === 1)).toBe(true);
    const r = await board('spi', programs.spishift.code.replace('MSBFIRST', 'LSBFIRST')); r.run(0.04); r.row(); r.run(0.01); expect(r.row()).toBe('00000001'); const c = await board('spi', programs.spic.code, 'c'); c.run(1.1); c.row(); c.run(0.01); expect(c.row()).toBe('10100000');
  }, 600000);
  it('ძილი: ღილაკი, watchdog, millis და დენი', async () => {
    const amps = (b: Awaited<ReturnType<typeof board>>) => -b.s.readings.get((circuits.sleepy as Project).parts.find((q) => q.def === 'battery-9v')!.uuid)!.i['+'] * 1000, nano = (b: Awaited<ReturnType<typeof board>>) => b.s.board((circuits.sleepy as Project).parts.find((q) => q.def === 'nano')!.uuid)!;
    const b = await board('sleepy', programs.sleepbtn.code); b.run(1); expect(amps(b)).toBeGreaterThan(24); b.run(1.5); expect(nano(b).nap).toBe(2); expect(amps(b)).toBeGreaterThan(8); expect(amps(b)).toBeLessThan(9.6); b.press('SW1', 1); b.run(0.1); b.press('SW1', 0); b.run(0.3); expect(nano(b).nap).toBe(0); expect(b.lamp()).toBeGreaterThan(0.5); b.run(2); expect(nano(b).nap).toBe(2);
    const w = await board('digout', programs.wdtsleep.code), on: number[] = []; let was = false; for (let k = 0; k < 440; k++) { w.lamp(); w.run(0.01); const now = w.lamp() > 0.5; if (now && !was) on.push(k / 100); was = now; } expect(on.length).toBe(5); for (let k = 1; k < 5; k++) expect(Math.abs(on[k] - on[k - 1] - 1.076)).toBeLessThan(0.03);
    const m = (await heard('millisstop', 4.5)).map(Number); expect(m.length).toBe(5); expect(m[4]).toBeLessThan(25); const again = await heard('wdtreset', 4.3); expect(again.slice(0, 8)).toEqual(['დაფა ჩაირთო', '1', '2', '3', '4', 'პროგრამა გაიჭედა', 'დაფა ჩაირთო', '1']);
    const c = await board('buttonin', programs.sleepc.code, 'c'), shine = () => { c.lamp(); c.run(0.02); return c.lamp() > 0.5; }; c.run(0.5); expect(shine()).toBe(true); c.run(1.7); expect(shine()).toBe(false); c.turn('button', 1); c.run(0.05); c.turn('button', 0); c.run(0.2); expect(shine()).toBe(true); expect(meanCurrent(1000, 10000, 20, 0.01)).toBeCloseTo(2.009, 3);
  }, 600000);
  it('ბატარეის ზომვა: ჩვენება ვოლტმეტრს ემთხვევა და დაცლილზე შუქდიოდი ციმციმებს', async () => {
    const run = await compiler(), code = programs.batmon.code, r = await run(filesOf('ino', code)); if (!('hex' in r)) throw new Error('batmon');
    for (const [soc, blinks] of [[95, false], [10, true]] as const) { const c = circuits.batmon as Project, p: Project = { ...c, parts: c.parts.map((q) => (q.def === 'nano' ? { ...q, control: 1, program: { lang: 'ino', code, of: stamp('ino', code), image: pack(r.hex), flash: 1, ram: 1 } } : q.def === 'battery-9v' ? { ...q, params: { ...q.params, soc } } : q)) }, s = new Simulation(p), n = p.parts.find((q) => q.def === 'nano')!.uuid, led = p.parts.find((q) => q.def === 'led')!.uuid; let flips = 0, was = true; for (let t = 0; t < 2; t += 1e-3) { s.tick(1e-3); const now = s.readings.get(led)!.i.A > 1e-3; if (t > 0.1 && now !== was) flips++; was = now; } const v = s.readings.get(n)!.v, text = new TextDecoder().decode(Uint8Array.from(s.board(n)!.sent)).trim().split('\r\n'); expect(Math.abs(+text.at(-1)! - (v.VIN - v.GND))).toBeLessThan(0.12); expect(flips > 4).toBe(blinks); }
  }, 600000);
  it('რეგულირება: ჩართვა-გამორთვა ირხევა, P ცდომილებას ტოვებს, PID კი მიზანს აღწევს', async () => {
    const track = async (code: string, sec: number) => { const b = await board('control', code); b.run(sec); return b.text().filter((l) => l.startsWith('მიზანი')).slice(0, -1).map((l) => l.match(/[\d.]+/g)!.map(Number)); }, late = (q: number[][]) => q.slice(-40).map((x) => x[1]), goal = (q: number[][]) => q.at(-1)![0];
    const a = await track(programs.onoff.code, 14); expect(Math.max(...late(a)) - Math.min(...late(a))).toBeGreaterThan(0.35); expect(Math.abs(late(a).reduce((x, y) => x + y, 0) / 40 - goal(a))).toBeLessThan(0.15);
    const b = await track(programs.prop.code, 12), K = (5 * 100) / 255; expect(Math.abs(late(b).at(-1)! - (K / (1 + K)) * goal(b))).toBeLessThan(0.04); const c = await track(programs.pid.code, 14); expect(Math.abs(late(c).at(-1)! - goal(c))).toBeLessThan(0.03); expect(Math.max(...c.map((x) => x[1]))).toBeLessThan(goal(c) * 1.1);
    const d = await track(programs.pid.code.replace('KI = 60, KD = 40', 'KI = 300, KD = 0'), 10); expect(Math.max(...d.map((x) => x[1]))).toBeGreaterThan(goal(d) * 1.25); const y = respond(100, 0, 0); expect(Math.abs(y.at(-1)! - (K / (1 + K)) * 2)).toBeLessThan(0.03); expect(Math.abs(respond(120, 60, 40).at(-1)! - 2)).toBeLessThan(0.03);
  }, 600000);
  it('ოთხციფრიანი ინდიკატორი: რიგრიგობით ჩართვა, წამზომი და წყვეტა', async () => {
    const set = async (id: string) => { const b = await board('multiplex', programs[id].code), d = (circuits.multiplex as Project).parts.find((q) => q.def === 'digit4')!.uuid; return { ...b, look: (sec: number) => { b.s.segments(d); b.run(sec); const l = b.s.segments(d)!, top = Math.max(...l); return [0, 1, 2, 3].map((k) => { const on = l.slice(8 * k, 8 * k + 8).map((x) => x > 0.15 * top), n = readDigit(SEGMENTS.filter((_, i) => i < 7 && on[i]).join('')); return `${n ?? '-'}${on[7] ? '.' : ''}`; }).join(''); }, top: (sec: number) => { b.s.segments(d); b.run(sec); return Math.max(...b.s.segments(d)!); } }; };
    const one = await set('digitone'); one.run(0.1); for (let n = 0; n < 10; n++) { expect(one.look(0.1)).toBe(`${n}---`); one.run(0.6); } expect(one.at('A1', 'A3')).toBeGreaterThan(0);
    const slow = await set('muxslow'); slow.run(0.1); for (const q of ['---7', '--2-', '-0--', '2---', '---7']) { expect(slow.look(0.1)).toBe(q); slow.run(0.2); } const bright = slow.top(0.05);
    const watch = await set('multiplex'); watch.run(1.233); const q = watch.look(0.01); expect(q).toMatch(/^01\.2.$/); expect(bright / watch.top(0.2)).toBeGreaterThan(3.5); expect(watch.s.failures).toEqual([]); expect(watch.s.warnings).toEqual([]);
    const timer = await set('muxtimer'); timer.run(0.1); expect(timer.look(0.1)).toBe('0000'); timer.run(1); expect(timer.look(0.1)).toBe('0001');
    for (const w of TURNS) for (let t = 1000; t < 1400; t += 7) { const l = [0, 1, 2, 3].map((k) => seen(k, t, w)); expect(l.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 6); if (w === 10) expect(Math.max(...l) - Math.min(...l)).toBeLessThan(1e-6); }
  }, 600000);
  it('ოთხციფრიანი ინდიკატორი: რეზისტორის გარეშე და მიუერთებელ ფეხზე რჩევა ჩნდება, საერთო ანოდი კი შებრუნებით მუშაობს', () => {
    const p = circuits.multiplex as Project, v = withSheet(p, drawings.multiplex), bad = (q: Project) => inspect(q, false).filter((x) => x.text.includes('DS1')).map((x) => x.text).join(); expect(bad(v)).toBe('');
    expect(bad(addWire(v, [[14, 0], [14, 1], [18, 1], [18, 0]]))).toContain('e სეგმენტი რეზისტორის გარეშეა'); expect(bad({ ...v, schematic: { ...v.schematic!, wires: v.schematic!.wires.filter((w) => w.from[0] !== 46 || w.to[0] !== 46) } })).toContain('DS1: D3 ციფრის საერთო ფეხი');
    const d = p.parts.find((q) => q.def === 'digit4')!, solo = (type: number, plus: string, minus: string): Project => ({ ...p, size: 'full', jumpers: [], parts: [{ uuid: 'v', ref: 'V1', def: 'supply', params: { voltage: 5, current: 1 }, board: { '+': [plus], '-': [minus] } } as Part, { ...d, params: { ...d.params, type } }, { uuid: 'r', ref: 'R1', def: 'resistor', params: { resistance: 1500 }, board: { 1: ['a50'], 2: ['a40'] } } as Part] });
    for (const [type, plus, minus, on] of [[0, 'b40', 'j53', true], [1, 'b40', 'j53', false], [1, 'j53', 'b40', true]] as const) { const s = new Simulation(solo(type, plus, minus)); for (let k = 0; k < 20; k++) s.tick(1e-3); const l = s.segments(d.uuid)!; expect(l[8 + 4] > 1e-3, `${type} ${plus}`).toBe(on); expect(l.filter((x) => x > 1e-4).length).toBe(on ? 1 : 0); }
  });
  it('ნიადაგის სენსორი: პირდაპირი ჩვენება, პროცენტი და ორი ზღვარი', async () => {
    const raw = await board('soilsense', programs.soilraw.code), last = () => +raw.text().at(-1)!.replace(/\D/g, ''); const got: number[] = []; for (const v of [0, 0.35, 0.7, 1]) { raw.turn('soil', v); raw.run(0.65); got.push(last()); } expect(Math.abs(got[0] - 573)).toBeLessThan(3); expect(Math.abs(got[3] - 245)).toBeLessThan(3); expect(got[1]).toBeGreaterThan(got[2]); got.forEach((n, i) => expect(Math.abs(n - (soilVolts([0, 0.35, 0.7, 1][i]) / 5) * 1023)).toBeLessThan(6));
    const b = await board('soilsense', programs.soilmap.code), pct = () => parseInt(b.text().at(-1)!), lit = () => { b.lamp(); b.run(0.05); return b.lamp() > 0.3; }, go = (v: number) => { b.turn('soil', v); b.run(0.7); return [pct(), lit()] as const; };
    const seen = new Map<boolean, number[]>([[true, []], [false, []]]); let on = false; for (const v of [0.6, 0.4, 0.3, 0.25, 0.2, 0.15, 0.1, 0.05, 0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.6]) { const [n, l] = go(v); if (l !== on) seen.get(l)!.push(n); on = l; } expect(seen.get(true)!.length).toBe(1); expect(seen.get(true)![0]).toBeLessThan(30); expect(seen.get(false)!.length).toBe(1); expect(seen.get(false)![0]).toBeGreaterThan(45); expect(b.s.failures).toEqual([]);
  }, 600000);
  it('ულტრაბგერითი სენსორი: დრო, სანტიმეტრი, პარკირება და სუფთა C', async () => {
    const t = await board('sonar', programs.sonartime.code), us = () => parseInt(t.text().at(-1)!); for (const d of [5, 10, 20]) { t.turn('sonar', d); t.run(0.65); expect(Math.abs(us() - (2 * d) / 0.0343), `${d}`).toBeLessThan(15); }
    const c = await board('sonar', programs.sonarcm.code), cm = () => parseFloat(c.text().at(-1)!); for (const d of [3, 12]) { c.turn('sonar', d); c.run(0.65); expect(Math.abs(cm() - d)).toBeLessThan(0.3); } c.turn('sonar', 21); c.run(0.7); expect(c.text().at(-1)).toBe('საგანი არ ჩანს');
    const k = await board('sonar', programs.sonarpark.code), flips = (d: number) => { k.turn('sonar', d); k.run(0.3); let n = 0, was = -1, on = 0; for (let i = 0; i < 200; i++) { k.run(0.005); const l = k.lamp() > 0.3 ? 1 : 0; on += l; if (was >= 0 && l !== was) n++; was = l; } return [n, on / 200]; };
    const near = flips(6)[0], far = flips(14)[0]; expect(near).toBeGreaterThan(far); expect(far).toBeGreaterThan(0); expect(flips(3)).toEqual([0, 1]); expect(flips(19)).toEqual([0, 0]); expect(k.s.failures).toEqual([]);
    const q = await board('sonar', programs.sonarc.code, 'c'), lit = (d: number) => { q.turn('sonar', d); q.run(0.2); q.lamp(); q.run(0.05); return q.lamp() > 0.3; }; expect([15, 9, 11, 4].map(lit)).toEqual([false, true, false, true]);
  }, 600000);
  it('სერვოძრავა: კუთხე, სახელური, მდორე მოძრაობა, სუფთა C და დატვირთვა', async () => {
    const id = (circuits.servo as Project).parts.find((q) => q.def === 'servo')!.uuid, deg = (b: Awaited<ReturnType<typeof board>>) => b.s.servo(id)!.angle;
    const t = await board('servo', programs.servothree.code), got: number[] = []; t.run(0.6); got.push(deg(t)); let top = 0; for (let i = 0; i < 1000; i++) { t.run(0.001); top = Math.max(top, t.s.servo(id)!.current); } got.push(deg(t)); t.run(1); got.push(deg(t)); [0, 90, 180].forEach((d, i) => expect(Math.abs(got[i] - d), got.join()).toBeLessThan(1.5)); expect(top).toBeGreaterThan(0.2); expect(top).toBeLessThan(0.9); expect(t.s.servo(id)!.current).toBeLessThan(0.05); expect(t.s.failures).toEqual([]);
    const k = await board('servo', programs.servoknob.code); for (const v of [0.1, 0.75]) { k.turn('potentiometer', v); k.run(0.8); expect(Math.abs(deg(k) - +k.text().at(-1)!)).toBeLessThan(1.5); } expect(+k.text().at(-1)!).toBeGreaterThan(100);
    const m = await board('servo', programs.servosoft.code); m.run(0.5); const a = deg(m); m.run(0.3); expect(Math.abs(deg(m) - a - 20)).toBeLessThan(3);
    const c = await board('servo', programs.servoc.code, 'c'); c.run(0.8); expect(Math.abs(deg(c) - 44.2)).toBeLessThan(1); c.run(1); expect(Math.abs(deg(c) - 141.2)).toBeLessThan(1);
    const hold = new Steer(), go = (load: number) => { for (let i = 0; i < 3000; i++) { const s = i % 20; hold.run(s < 1, (i + 1) * 1e-3, 1e-3, 5, load); } return hold; }; expect(go(1).current).toBeGreaterThan(0.3); expect(go(1).angle).toBeGreaterThan(40); expect(go(2.5).angle).toBeLessThan(5);
  }, 600000);
  it('ტივტივა: ზღვარი, ტალღის ფილტრი და გაწყვეტილი სადენი', async () => {
    const a = await board('floatswitch', programs.floatread.code), lit = (v: number) => { a.turn('float', v); a.run(0.05); a.lamp(); a.run(0.05); return a.lamp() > 0.3; }; expect([0.9, 0.5, 0.35, 0].map(lit)).toEqual([false, false, true, true]);
    const b = await board('floatswitch', programs.floatcalm.code); b.turn('float', 0.8); b.run(1.5); const n = b.text().length; for (let k = 0; k < 8; k++) for (const v of [0.3, 0.6]) { b.turn('float', v); b.run(0.3); } expect(b.text().length).toBe(n); b.turn('float', 0.1); b.run(1.3); expect(b.text().at(-1)).toContain('დაცარიელდა');
  }, 600000);
  it('ტუმბო: ჩართვის ნახტომი, რბილი ჩართვა და დოზა', async () => {
    const peak = async (id: string, sec: number) => { const b = await board('pumpdrive', programs[id].code); let top = 0, end = 0; for (let t = 0; t < sec; t += 0.002) { b.run(0.002); const i = Math.abs(b.at('M1', '+')); top = Math.max(top, i); end = i; } return { b, top, end }; };
    const hard = await peak('pumptest', 1); expect(hard.top).toBeGreaterThan(0.4); expect(hard.top).toBeLessThan(0.5); expect(hard.end).toBeGreaterThan(0.14); expect(hard.end).toBeLessThan(0.2); expect(hard.b.s.failures).toEqual([]); hard.b.run(2.3); expect(Math.abs(hard.b.at('M1', '+'))).toBeLessThan(1e-3);
    expect(starting(3.7, 0).i).toBeGreaterThan(0.65); expect(starting(3.7, 1000).i).toBeLessThan(0.2);
    const dose = await board('pumpdrive', programs.pumpdose.code); let on = 0; for (let t = 0; t < 3.2; t += 0.01) { dose.run(0.01); if (Math.abs(dose.at('M1', '+')) > 0.05) on += 0.01; } expect(on).toBeGreaterThan(2); expect(on).toBeLessThan(2.35); expect(dose.s.failures).toEqual([]);
  }, 600000);
  it('OLED: ქართული ტექსტი, ფიგურები, ერთნაირი სურათი სწრაფ და ნელ კავშირზე', async () => {
    const c = circuits.oled as Project, uuid = c.parts.find((q) => q.def === 'oled')!.uuid, show = async (code: string, sec: number, slow = false, address = 0) => {
      const r = await (await compiler())(filesOf('ino', code)); if (!('hex' in r)) throw new Error(JSON.stringify(r)); const sda = c.parts.find((q) => q.def === 'oled')!.board.SDA[0];
      const s = new Simulation({ ...c, instruments: slow ? [{ kind: 'logic', uuid: 'l', channels: [{ id: 'a', red: sda.replace(/^./, (x) => (x < 'f' ? 'a' : 'j')) }], black: 'FN1', span: 0.001, trigger: -1, edge: 'up' } as never] : [], parts: c.parts.map((q) => (q.def === 'nano' ? { ...q, program: { lang: 'ino', code, of: stamp('ino', code), image: pack(r.hex), flash: 1, ram: 1 } } : q.def === 'oled' && address ? { ...q, params: { ...q.params, address } } : q)) });
      for (let t = 0; t < sec; t += 1e-3) s.tick(1e-3); const bits = s.screen(uuid)!.picture(), dot = (x: number, y: number) => (bits[y * 16 + (x >> 3)] >> (7 - (x & 7))) & 1; return { s, bits, dot, lit: [...bits].reduce((a, b) => a + b.toString(2).replace(/0/g, '').length, 0) };
    };
    const fast = await show(programs.oledhello.code, 0.3), slow = await show(programs.oledhello.code, 0.5, true); expect(fast.lit).toBeGreaterThan(200); expect([...slow.bits]).toEqual([...fast.bits]); expect(fast.s.failures).toEqual([]);
    const q = await show(programs.oledshapes.code, 0.4); expect([q.dot(0, 0), q.dot(127, 63), q.dot(127, 0), q.dot(104, 16), q.dot(40, 20), q.dot(60, 8)]).toEqual([1, 1, 1, 1, 1, 0]);
    expect((await show(programs.oledhello.code, 0.3, false, 0x3d)).lit).not.toBe(fast.lit);
    const F = await show('#include "Ekrani.h"\nEkrani e;\nvoid setup() { e.begin(); e.println(F("გამარჯობა!")); e.setTextSize(2); e.print(F("გონიერი")); e.display(); }\nvoid loop() {}', 0.3); expect([...F.bits]).toEqual([...fast.bits]);
  }, 600000);
  it('მოდულის ქოთანი და ჭიქა ერთმანეთს არ ეჯახება და ადგილს ინახავს', () => {
    const p = circuits.soilsense as Project, q = p.parts.find((x) => x.def === 'soil')!, at = remoteFree(p, q.board)!; expect(at).toBeDefined(); const [x, z] = remoteSpot(q, p.size); expect(Math.hypot(at[0] - x, at[1] - z)).toBeGreaterThanOrEqual(82); expect(remoteFree(p, q.board, q.uuid)).toBeUndefined();
    const kept = parseProject(JSON.stringify({ ...p, parts: p.parts.map((x) => (x === q ? { ...x, at: [50, -90] } : x)) })); expect(kept.parts.find((x) => x.uuid === q.uuid)!.at).toEqual([50, -90]);
  });
});
