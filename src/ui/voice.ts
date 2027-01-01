import { RATE } from '../engine/ear';

const KEY = 'gonieri.sound', HIGHPASS = Math.exp((-2 * Math.PI * 40) / RATE), FADE = 0.9995, MEMORY = 6000;
/** დაგვიანება, რომელიც ბგერას შეუფერხებელს ხდის, წამი. */
const LEAD = 0.07;
const NAMES = ['დო', 'დო#', 'რე', 'რე#', 'მი', 'ფა', 'ფა#', 'სოლ', 'სოლ#', 'ლა', 'ლა#', 'სი'];
/** ნოტის სახელი, თუ სიხშირე მას 0,6 პროცენტის სიზუსტით ემთხვევა. */
export function noteOf(f: number) { if (!(f > 60 && f < 4300)) return undefined; const n = 12 * Math.log2(f / 440), k = Math.round(n); return Math.abs(2 ** ((n - k) / 12) - 1) < 0.006 ? NAMES[(((k + 9) % 12) + 12) % 12] : undefined; }
/** პერიოდი წერტილებში: ნულის აღმავალ კვეთებს შორის საშუალო მანძილი. თუ მანძილები განსხვავდება, ბგერა ნოტა არ არის და პასუხია 0. */
export function periodOf(y: ArrayLike<number>, size: number): number {
  const at: number[] = []; let low = false;
  for (let i = 1; i < y.length; i++) { if (y[i] < -size * 0.25) low = true; if (low && y[i - 1] < 0 && y[i] >= 0) { at.push(i - y[i] / (y[i] - y[i - 1])); low = false; } }
  if (at.length < 3) return 0; const last = at.slice(-12), p = (last.at(-1)! - last[0]) / (last.length - 1);
  return last.slice(1).every((x, i) => Math.abs(x - last[i] - p) < Math.max(1.6, p * 0.06)) ? p : 0;
}

let on = true; try { on = localStorage.getItem(KEY) !== '0'; } catch { /* არჩევანი მხოლოდ ამ გვერდზე ემახსოვრება */ }
let ctx: AudioContext | undefined, out: GainNode | undefined, armed = false; const ears = new Set<() => void>();
/** ბრაუზერი ხმას მხოლოდ მომხმარებლის პირველი დაჭერის შემდეგ უშვებს. */
function wake() {
  if (!on || typeof AudioContext === 'undefined') return;
  if (!ctx) { try { ctx = new AudioContext({ sampleRate: RATE, latencyHint: 'interactive' }); } catch { return; } out = ctx.createGain(); out.connect(ctx.destination); }
  if (ctx.state !== 'running') void ctx.resume();
}
function arm() { if (armed || typeof addEventListener === 'undefined') return; armed = true; for (const e of ['pointerup', 'keydown']) addEventListener(e, wake, { capture: true, passive: true }); }
export const sound = {
  get on() { return on; },
  set(x: boolean) { on = x; try { localStorage.setItem(KEY, x ? '1' : '0'); } catch { /* იხილეთ ზემოთ */ } if (x) wake(); if (ctx && out) out.gain.setTargetAtTime(x ? 1 : 0, ctx.currentTime, 0.012); ears.forEach((f) => f()); },
  listen(f: () => void) { ears.add(f); return () => { ears.delete(f); }; },
};

/** ერთი დინამიკის ხმა: დენის ჩანაწერს ბგერად აქცევს და მის სიძლიერესა და სიხშირეს ითვლის. */
export class Voice {
  /** ბგერის სიძლიერე 0-დან 1-მდე და სიხშირე Hz-ებში; 0, თუ ნოტა ვერ გამოიცნო. */
  level = 0; pitch = 0;
  private was = 0; private hp = 0; private peak = 0; private past = new Float32Array(0); private next = 0;
  constructor() { arm(); }
  /** x: დინამიკის დენი ამპერებში წინა კადრის შემდეგ. */
  hear(x: Float32Array) {
    const y = new Float32Array(x.length); let loud = 0;
    for (let i = 0; i < x.length; i++) {
      // მუდმივი დენი ბგერას არ ქმნის; სიძლიერე ყურის აღქმის მიხედვით იზრდება
      this.hp = HIGHPASS * (this.hp + x[i] - this.was); this.was = x[i]; this.peak = Math.max(Math.abs(this.hp), this.peak * FADE);
      loud = this.peak > 1e-4 ? Math.min(1, (this.peak / 1.3) ** 0.3) : 0; y[i] = loud ? (this.hp / this.peak) * loud * 0.5 : 0;
    }
    if (x.length) { this.level = loud; const all = new Float32Array(Math.min(MEMORY, this.past.length + y.length)), keep = all.length - y.length; if (keep >= 0) { all.set(this.past.subarray(this.past.length - keep)); all.set(y, keep); this.past = all; } else this.past = y.slice(-MEMORY); }
    const p = loud ? periodOf(this.past.subarray(-2600), loud * 0.5) : 0; this.pitch = p ? RATE / p : 0; this.play(y, p);
  }
  /** ნაწილები ერთმანეთს ზუსტად ებმის. თუ გამოთვლა ჩამორჩა, ბოლო სრული პერიოდები მეორდება, ამიტომ ნოტის სიმაღლე არ იცვლება. */
  private play(y: Float32Array, p: number) {
    if (!on || !ctx || !out || ctx.state !== 'running') { this.next = 0; return; }
    const now = ctx.currentTime; if (this.next > now + 0.3) return; if (!this.next || this.next < now) this.next = now + LEAD;
    if (!y.length) return; const short = Math.round((now + LEAD * 0.6 - this.next) * RATE) - y.length; let z = y;
    if (short > 0 && p) { const n = Math.round(Math.ceil(short / p) * p); if (n <= this.past.length) { z = new Float32Array(y.length + n); z.set(y); z.set(this.past.subarray(this.past.length - n), y.length); } }
    const b = ctx.createBuffer(1, z.length, RATE), s = ctx.createBufferSource(); b.getChannelData(0).set(z); s.buffer = b; s.connect(out); s.start(this.next); this.next += z.length / RATE;
  }
}
