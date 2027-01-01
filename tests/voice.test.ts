import { describe, expect, it } from 'vitest';
import { circuits } from '../src/content/circuits';
import { Ear, RATE } from '../src/engine/ear';
import { Engine } from '../src/engine/host';
import { Simulation } from '../src/engine/simulation';
import type { Project } from '../src/model/types';
import { noteOf, periodOf, sound, Voice } from '../src/ui/voice';

const wave = (f: number, n: number, square = false) => Float32Array.from({ length: n }, (_, i) => { const s = Math.sin((2 * Math.PI * f * i) / RATE + 0.3); return 0.01 * (square ? Math.sign(s) : s); });
describe('დინამიკის ხმა', () => {
  it('დენი თანაბარ ბიჯზე გადადის და მისი საშუალო უცვლელია', () => {
    const e = new Ear(); let sum = 0, time = 0; for (let k = 0; k < 4000; k++) { const h = 1e-6 * (1 + ((k * 37) % 90)), i = (k % 7) - 3; e.add(i, h); sum += i * h; time += h; }
    const x = e.take(); expect(Math.abs(x.length - time * RATE)).toBeLessThan(1.001); expect(Math.abs(x.reduce((a, b) => a + b, 0) / RATE - sum)).toBeLessThan(1e-4); expect(e.take().length).toBe(0);
  });
  it('სიხშირე და ნოტა სწორად გამოიცნობა, ხმაური კი ნოტა არ არის', () => {
    for (const f of [110, 262, 440, 1000, 3000]) for (const q of [false, true]) expect(Math.abs(RATE / periodOf(wave(f, 2600, q), 0.01) - f) / f).toBeLessThan(0.006);
    expect(periodOf(Float32Array.from({ length: 2600 }, (_, i) => Math.sin(i * i * 0.01) * 0.01), 0.01)).toBe(0); expect([262, 294, 330, 349, 392, 440, 494, 523].map(noteOf)).toEqual(['დო', 'რე', 'მი', 'ფა', 'სოლ', 'ლა', 'სი', 'დო']); expect(noteOf(450)).toBeUndefined();
  });
  it('მუდმივი დენი ხმას არ იძლევა, სიძლიერე კი ამპლიტუდასთან ერთად იზრდება', () => {
    const v = new Voice(); for (let k = 0; k < 80; k++) v.hear(new Float32Array(800).fill(0.5)); expect(v.level).toBeLessThan(0.02);
    const at = (a: number) => { const q = new Voice(); for (let k = 0; k < 8; k++) q.hear(wave(440, 1200).map((x) => x * 100 * a)); return q; }; expect(at(0.01).level).toBeGreaterThan(0.1); expect(at(0.5).level).toBeGreaterThan(at(0.05).level * 1.5); expect(Math.abs(at(0.01).pitch - 440)).toBeLessThan(3);
  });
  it('გენერატორის სიგნალი დინამიკიდან იმავე სიხშირით ისმის', () => {
    const p = circuits.speaker as Project, id = p.parts.find((q) => q.def === 'speaker')!.uuid, f = p.parts.find((q) => q.def === 'generator')!.params.frequency, s = new Simulation(p), v = new Voice(); for (let k = 0; k < 10; k++) { s.advance(0.02, 1); v.hear(s.hear(id)!); } expect(Math.abs(v.pitch - f) / f).toBeLessThan(0.02); expect(v.level).toBeGreaterThan(0.3);
  });
  it('ნელ დროში ხმა არ იგზავნება', () => { const p = circuits.speaker as Project, e = new Engine(); e.take({ k: 'start', project: p }); const wait = () => { const t = performance.now(); while (performance.now() - t < 25); }; wait(); expect(e.take({ k: 'tick', speed: 1 })!.hum[0][1].length).toBeGreaterThan(100); wait(); expect(e.take({ k: 'tick', speed: 0.1 })!.hum.length).toBe(0); });
  it('თუ გამოთვლა ჩამორჩა, ბოლო პერიოდები მეორდება: ბგერა უწყვეტია და სიმაღლე უცვლელი', () => {
    const played: number[] = []; let now = 0, end = 0, gaps = 0;
    class Fake { state = 'running'; destination = {}; get currentTime() { return now; } resume() {} createGain() { return { gain: { setTargetAtTime() {} }, connect() {} }; } createBuffer(_: number, n: number) { const d = new Float32Array(n); return { getChannelData: () => d, d }; } createBufferSource() { const s = { buffer: undefined as unknown as { d: Float32Array }, connect() {}, start: (t: number) => { if (played.length && Math.abs(t - end) > 1e-6) gaps++; played.push(...s.buffer.d); end = t + s.buffer.d.length / RATE; } }; return s; } }
    (globalThis as any).AudioContext = Fake; sound.set(true); const v = new Voice(); let i = 0;
    for (let k = 0; k < 200; k++) { const n = 480; v.hear(Float32Array.from({ length: n }, () => 0.01 * Math.sin((2 * Math.PI * 440 * i++) / RATE))); now += 0.0167; }
    delete (globalThis as any).AudioContext; expect(gaps).toBe(0); const body = played.slice(4000, -500), jump = body.slice(1).reduce((m, x, k) => Math.max(m, Math.abs(x - body[k])), 0), top = body.reduce((m, x) => Math.max(m, x), 0); expect(jump).toBeLessThan(top * 0.11); expect(played.length / RATE).toBeGreaterThan(3); expect(Math.abs(RATE / periodOf(body.slice(-2600), top) - 440)).toBeLessThan(3);
  });
});
