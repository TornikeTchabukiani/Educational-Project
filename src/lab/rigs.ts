import type { LabParam } from './items';
import type { LabItem, Row } from './types';

/* დამოუკიდებელი ხელსაწყოები: თითოეულს თავისი პარამეტრები, მდგომარეობა და ჩვენება აქვს და მაგიდის სხვა საგნებთან არ ურთიერთქმედებს. */
export type RigDef = 'frame' | 'trafo' | 'emagnet' | 'supercon' | 'loop' | 'hallplate' | 'gas' | 'hertz' | 'reel' | 'lemon' | 'vdg' | 'wims' | 'carpet';
export interface RigState { [k: string]: number }
type P = (key: string) => number;
export interface Act { text: (p: P, s: RigState) => string; off?: (p: P, s: RigState) => boolean; /** აბრუნებს პარამეტრებს, რომლებიც უნდა შეიცვალოს. */ run: (p: P, s: RigState) => Record<string, number> | void }
export interface Rig {
  params: LabParam[]; init: RigState; /** მაგიდაზე დაკავებული წრის რადიუსი, სმ. */ size: number; /** წარწერის სიმაღლე, სმ. */ tall: number; /** კამერა, როცა ხელსაწყო მარტოა: მზერის სიმაღლე, აწევა, დაშორება. */ look: [number, number, number];
  step: (p: P, s: RigState, dt: number) => boolean; caption?: (p: P, s: RigState) => string | undefined; reads: (p: P, s: RigState) => [string, string][];
  acts?: Act[]; row?: (p: P, s: RigState) => Row | undefined; /** რას ხატავს პატარა ეკრანი: სიდიდეები ახლა, V. */ plot?: { names: string[]; now: (p: P, s: RigState) => number[]; when?: (p: P) => boolean };
}
export const paramOf = (rig: Rig, q: Pick<LabItem, 'p'>): P => (key) => q.p?.[key] ?? rig.params.find((x) => x.key === key)?.def ?? 0;
const n = (v: number, d: number) => { const s = v.toFixed(d); return +s === 0 ? s.replace('-', '') : s.replace('-', '−'); };
const volts = (u: number) => (Math.abs(u) < 1 ? `${n(u * 1000, 0)} mV` : `${n(u, 2)} V`);
const pick = (key: string, name: string, options: [number, string][], def = 0, when?: LabParam['when']): LabParam => ({ key, name, min: options[0][0], max: options[options.length - 1][0], step: 1, def, options, when });

/** ჩარჩო: 50 ხვია, 20 cm². ჩარჩოს მართობსა და ველს შორის კუთხე φ-ია, ამიტომ ნაკადი ერთ ხვიაში BS·cosφ-ის ტოლია. */
const NS = 50 * 2e-3, J = 4e-4, RUB = 2e-3;
export const metals = [{ name: 'სპილენძი', rho: 1.68e-8, a: 0.0039, color: '#c77b43' }, { name: 'ალუმინი', rho: 2.65e-8, a: 0.004, color: '#c5ccd1' }, { name: 'კონსტანტანი', rho: 4.9e-7, a: 0.00002, color: '#b59a6a' }, { name: 'ნიქრომი', rho: 1.1e-6, a: 0.00017, color: '#7d8287' }];
export const wide = [0.2, 0.3, 0.5, 1];
/** სადენის წინააღმდეგობა, Ω. l მეტრებში, d მილიმეტრებში, T გრადუსებში. */
export const wireR = (m: number, l: number, d: number, T: number) => (metals[m].rho * (1 + metals[m].a * (T - 20)) * l) / (Math.PI * (d / 2000) ** 2);
/** ელექტროდის პოტენციალი ლიმონის წვენში სპილენძის მიმართ, V: ცდიდან ცნობილი ტიპური მნიშვნელობები. */
export const plates = [{ name: 'მაგნიუმი', u: -1.6, color: '#c9ced2' }, { name: 'თუთია', u: -0.95, color: '#9aa7ae' }, { name: 'რკინა', u: -0.5, color: '#6b6f73' }, { name: 'სპილენძი', u: 0, color: '#c77b43' }];
/** აირების უძლიერესი ხილული ხაზები: ტალღის სიგრძე ნანომეტრებში და პირობითი სიკაშკაშე. */
const helium: [number, number][] = [[667.8, 0.7], [587.6, 1], [501.6, 0.7], [492.2, 0.4], [471.3, 0.3], [447.1, 0.7]];
export const gases: { name: string; lines: [number, number][]; glow: string }[] = [
  { name: 'წყალბადი', lines: [[656.3, 1], [486.1, 0.7], [434, 0.45], [410.2, 0.25]], glow: '#ff5fa0' }, { name: 'ჰელიუმი', lines: helium, glow: '#ffc98a' },
  { name: 'ნეონი', lines: [[640.2, 1], [633.4, 0.7], [626.6, 0.6], [614.3, 0.9], [609.6, 0.6], [594.5, 0.7], [585.2, 1], [540.1, 0.4]], glow: '#ff5a26' }, { name: 'ვერცხლისწყლის ორთქლი', lines: [[579.1, 0.6], [577, 0.6], [546.1, 1], [435.8, 0.8], [404.7, 0.4]], glow: '#9fc4ff' }, { name: 'ნატრიუმის ორთქლი', lines: [[589.6, 0.9], [589, 1]], glow: '#ffb01f' }, { name: 'უცნობი აირი', lines: helium, glow: '#ffc98a' }];
/** ჰოლის ფირფიტის მასალები: ნიშანი, კონცენტრაცია m⁻³. სისქე 1 mm. */
export const carriers = [{ name: 'n ტიპის გერმანიუმი', sign: -1, n: 1e21 }, { name: 'p ტიპის გერმანიუმი', sign: 1, n: 1.2e21 }, { name: 'სპილენძი', sign: -1, n: 8.5e28 }];
/** ჰოლის ძაბვა, V. */
export const hallU = (m: number, mA: number, mT: number) => (carriers[m].sign * mA * 1e-3 * mT * 1e-3) / (carriers[m].n * 1.602e-19 * 1e-3);
/** მეორე სადენის დაშორება პირველისგან, სმ. */
export const PAIR = 8;
/** ზეგამტარის (YBCO) კრიტიკული ტემპერატურა, K. */
export const TC = 92;
/** რკინის გულარიანი კოჭის ველი პოლუსთან, T, და რამდენ სამაგრს დაიჭერს ის. */
export const magnetB = (core: number, i: number, rest: number) => (core === 1 ? 0.25 * Math.tanh(0.24 * i) : core === 2 ? 0.1 * Math.tanh(0.2 * i) + rest : 0.003 * i);
export const clipsOf = (b: number) => Math.min(30, Math.floor(1000 * b * b));
/** ელექტრული ველი მიმღებთან, საწყისთან შედარებით: პოლარიზაცია, მანძილი, ეკრანი და მიმღების აწყობა რეზონანსში. */
export const waveAt = (angle: number, dist: number, sheet: number, size: number) => (sheet ? 0.02 : 1) * Math.abs(Math.cos((angle * Math.PI) / 180)) / dist / Math.sqrt(1 + ((size - 100) / 12) ** 2);

/** გამრღვევი ძაბვა ორ ბურთულას შორის, kV. d: ღრეჩო, r: ბურთულის რადიუსი, cm. ჰაერის გარღვევის ველი 30 kV/cm-ია, ღრეჩოს ზრდისას კი ველი ბურთულებთან გროვდება. */
export const sparkU = (d: number, r: number) => (30 * d) / (1 + (0.25 * d) / r);
/** ვან დე გრააფის გუმბათი: რადიუსი 5 cm, ტევადობა pF-ში, ღვედის უდიდესი დენი µA-ში. */
export const DOME = { r: 5, c: 5.56, i: 0.35, top: 150 };
/** გაჟონვის წინაღობა TΩ-ში: ტენიან ჰაერში სადგამის ზედაპირი დენს ატარებს. */
const domeLeak = (h: number) => 0.5 * 10 ** (-(h - 20) / 30);
export const JAR = { off: 6, on: 50 };
/** ხალიჩაზე სიარულისას მისაღწევი უდიდესი ძაბვა, kV, და სხეულის ტევადობა, pF. */
export const walkTop = (h: number) => 15 * 10 ** (-(h - 20) / 45);
export const BODY = 100;
/** ენერგია mJ-ში, როცა C pF-შია, U კი kV-ში. */
export const sparkW = (c: number, u: number) => (c * u * u) / 2000;

export const rigs: Record<RigDef, Rig> = {
  vdg: {
    size: 15, tall: 32, look: [15, 14, 74], init: { u: 0, n: 0, last: 0, at: 0, flash: 0, belt: 0, most: 0 },
    params: [{ key: 'speed', name: 'ღვედის სიჩქარე', unit: '%', min: 0, max: 100, step: 10, def: 0 }, { key: 'd', name: 'ღრეჩო გუმბათსა და ბურთულას შორის', unit: ' cm', min: 0.5, max: 8, step: 0.5, def: 4, digits: 1 }, { key: 'humid', name: 'ჰაერის ტენიანობა', unit: '%', min: 20, max: 80, step: 5, def: 20 }, pick('hair', 'თმის ბღუჯა გუმბათზე', [[0, 'არ დევს'], [1, 'დევს']])],
    step: (p, s, dt) => {
      const v = p('speed') / 100, d = p('d'), R = domeLeak(p('humid')); if (d !== s.at) { s.at = d; s.n = 0; } s.belt += dt * v * 9; s.flash = Math.max(0, s.flash - dt); let left = Math.min(dt, 0.1);
      while (left > 1e-9) { const h = Math.min(0.01, left); left -= h; s.u = Math.min(DOME.top, Math.max(0, s.u + ((DOME.i * v - s.u / R / 1000) / DOME.c) * 1000 * h)); if (s.u >= sparkU(d, 2.5)) { s.last = sparkU(d, 2.5); s.u = 0; s.n++; s.flash = 0.22; } } s.most = Math.max(s.most, s.u); return v > 0 || s.u > 0.05 || s.flash > 0;
    },
    caption: (_, s) => `U = ${n(s.u, 0)} kV`,
    reads: (p, s) => [['გუმბათის ძაბვა', `${n(s.u, 0)} kV`], ['მუხტი', `${n((DOME.c * s.u) / 1000, 2)} µC`], ['ველი გუმბათთან', `${n(s.u / DOME.r / 10, 2)} MV/m`], ['ბოლო ნაპერწკალი', s.n ? `${n(s.last, 0)} kV, ${n(sparkW(DOME.c, s.last), 1)} mJ` : 'ამ ღრეჩოზე ჯერ არ ყოფილა'], ...(s.u > 0 && p('speed') === 0 ? [['მდგომარეობა', 'მუხტი ნელა იკარგება'] as [string, string]] : [])],
    acts: [{ text: () => 'გუმბათის განმუხტვა', off: (_, s) => s.u < 0.5, run: (_, s) => { s.u = 0; } }],
    row: (p, s) => (s.n && s.at === p('d') ? { kind: 'gapu', values: [p('d'), Number(s.last.toFixed(1)), Number(sparkW(DOME.c, s.last).toFixed(1))] } : undefined),
  },
  wims: {
    size: 14, tall: 25, look: [12, 18, 60], init: { a: 0, q: 0.02, u: 0, n: 0, last: 0, c: 0, gap: 0, flash: 0, wait: 0, time: 0, big: 0 },
    params: [{ key: 'turn', name: 'სახელურის ბრუნვა', unit: ' ბრუნი/წმ', min: 0, max: 3, step: 0.5, def: 0, digits: 1 }, { key: 'gap', name: 'ღრეჩო ბურთულებს შორის', unit: ' cm', min: 1, max: 5, step: 0.5, def: 2, digits: 1 }, pick('jars', 'ლეიდენის ქილები', [[0, 'გამორთულია'], [1, 'ჩართულია']])],
    step: (p, s, dt) => {
      const f = p('turn'), C = p('jars') ? JAR.on : JAR.off, top = sparkU(p('gap'), 1); if (s.c !== C || s.gap !== p('gap')) { if (s.c !== C) s.u = 0; s.c = C; s.gap = p('gap'); s.n = 0; s.wait = 0; s.time = 0; } s.a += dt * f * 2 * Math.PI; s.flash = Math.max(0, s.flash - dt); let left = Math.min(dt, 0.1);
      while (left > 1e-9) { const h = Math.min(0.004, left); left -= h; s.time += h; s.q = Math.max(0.02, Math.min(1, s.q + (1.3 * f * s.q * (1 - s.q) - 0.04 * s.q) * h)); s.u = Math.max(0, s.u + ((2.5 * f * s.q - s.u / 60) / C) * 1000 * h); if (s.u >= top) { s.last = top; s.u = 0; s.n++; s.flash = 0.16; s.wait = s.time; s.time = 0; s.big = Math.max(s.big, sparkW(C, top)); } } return f > 0 || s.u > 0.05 || s.flash > 0 || s.q > 0.021;
    },
    caption: (_, s) => `U = ${n(s.u, 0)} kV`,
    reads: (p, s) => [['ძაბვა ბურთულებს შორის', `${n(s.u, 0)} kV`], ['დისკოების დამუხტვა', `${n(s.q * 100, 0)}%`], ['სისტემის ტევადობა', `${p('jars') ? JAR.on : JAR.off} pF`], ['ბოლო ნაპერწკალი', s.n ? `${n(s.last, 0)} kV, ${n(sparkW(s.c, s.last), 1)} mJ` : 'ჯერ არ ყოფილა'], ['დრო ორ ნაპერწკალს შორის', s.n > 1 ? `${n(s.wait, 2)} s` : '–']],
    acts: [{ text: () => 'ბურთულების შეხება და განმუხტვა', off: (_, s) => s.u < 0.5, run: (_, s) => { s.u = 0; } }],
    row: (p, s) => (s.n && s.gap === p('gap') ? { kind: 'jar', values: [Number(s.last.toFixed(1)), Number(sparkW(s.c, s.last).toPrecision(3)), s.c] } : undefined),
  },
  carpet: {
    size: 18, tall: 17, look: [7, 16, 50], init: { x: -10, k: 0, u: 0, phase: 0, t: 0, flash: 0, n: 0, last: 0, touched: 0, dir: 1, strap: 0 },
    params: [{ key: 'steps', name: 'ნაბიჯების რაოდენობა', min: 2, max: 30, step: 1, def: 10 }, { key: 'humid', name: 'ჰაერის ტენიანობა', unit: '%', min: 20, max: 80, step: 5, def: 20 }, pick('strap', 'დამამიწებელი სამაჯური, 1 MΩ', [[0, 'არ უკეთია'], [1, 'უკეთია']])],
    step: (p, s, dt) => {
      const h = p('humid'), strap = p('strap') === 1, busy = s.phase > 0 || s.flash > 0; if (s.strap !== p('strap')) { s.strap = p('strap'); s.touched = 0; } s.flash = Math.max(0, s.flash - dt); if (strap) s.u = 0; else s.u *= Math.exp(-dt / (200 * 10 ** (-(h - 20) / 30)));
      if (s.phase === 1) { s.t += dt; const was = s.k; while (s.t >= 0.3 && s.k < p('steps')) { s.t -= 0.3; s.k++; if (!strap) s.u += (walkTop(h) - s.u) * (1 - Math.exp(-1 / 7)); } if (s.k !== was || s.k < p('steps')) { s.x += s.dir * dt * 7; if (s.x > -3) { s.x = -3; s.dir = -1; } if (s.x < -11) { s.x = -11; s.dir = 1; } } if (s.k >= p('steps')) { s.phase = 0; s.t = 0; s.dir = 1; } }
      else if (s.phase === 2) { s.x = Math.min(TOUCH, s.x + dt * 9); if (s.x >= TOUCH) { s.touched++; if (s.u >= 1) { s.last = s.u; s.flash = 0.35; s.n++; } else s.last = 0; s.u = 0; s.phase = 3; s.t = 0; } }
      else if (s.phase === 3) { s.t += dt; if (s.t > 0.7) { s.x = Math.max(-7, s.x - dt * 9); if (s.x <= -7) { s.phase = 0; s.t = 0; s.k = 0; } } }
      return /* ბოლო კადრიც უნდა დაიხატოს, თორემ ღილაკი გამორთული დარჩება */ busy || s.phase > 0 || s.u > 0.02;
    },
    caption: (_, s) => `U = ${n(s.u, 1)} kV`,
    reads: (_, s) => [['ხუთკუნჭულას ძაბვა', `${n(s.u, 1)} kV`], ['მუხტი', `${n((BODY * s.u) / 1000, 2)} µC`], ['დაგროვილი ენერგია', `${n(sparkW(BODY, s.u), 2)} mJ`], ['ბოლო შეხება', !s.touched ? 'ჯერ არ ყოფილა' : s.last ? `ნაპერწკალი, ${n(sparkW(BODY, s.last), 1)} mJ` : 'ნაპერწკალი არ გაჩენილა']],
    acts: [{ text: (p, s) => (s.phase === 1 ? `ნაბიჯი ${s.k}/${p('steps')}` : 'ხალიჩაზე სიარული'), off: (_, s) => !!s.phase, run: (_, s) => { s.phase = 1; s.k = 0; s.t = 0; s.u = 0; } }, { text: () => 'სახელურზე შეხება', off: (_, s) => !!s.phase, run: (_, s) => { s.phase = 2; } }],
    row: (p, s) => (!s.phase && s.k === p('steps') ? { kind: 'walk', values: [s.k, Number(s.u.toFixed(1)), p('humid') + (p('strap') ? 100 : 0)] } : undefined),
  },
  frame: {
    size: 12, tall: 17, look: [8, 34, 52], init: { phi: 1.05, w: 0, turns: 0, still: 0 },
    params: [pick('mode', 'როგორ მუშაობს', [[0, 'ძრავა'], [1, 'გენერატორი']]), pick('ring', 'კოლექტორი', [[1, 'აქვს'], [2, 'არ აქვს']], 1), { key: 'current', name: 'ჩარჩოს დენი', unit: ' A', min: -3, max: 3, step: 0.1, def: 0, digits: 1, sign: true, when: (p) => p('mode') === 0 }, { key: 'speed', name: 'ბრუნვის სიხშირე', unit: ' Hz', min: 0, max: 5, step: 0.5, def: 0, digits: 1, when: (p) => p('mode') === 1 }, { key: 'b', name: 'მაგნიტების ველი', unit: ' mT', min: 50, max: 300, step: 10, def: 200 }],
    step: (p, s, dt) => {
      const B = p('b') / 1000, gen = p('mode') === 1; let left = Math.min(dt, 0.1);
      while (left > 1e-9) { const h = Math.min(0.002, left); left -= h; if (gen) s.w += (2 * Math.PI * p('speed') - s.w) * Math.min(1, 4 * h); else { const m = NS * B * p('current') * Math.sin(s.phi); s.w += (((p('ring') === 1 ? Math.sign(p('current')) * Math.abs(m) : -m) - RUB * s.w) / J) * h; } s.phi += s.w * h; s.turns += Math.abs(s.w * h) / (2 * Math.PI); }
      const calm = Math.abs(s.w) < 0.02 && (gen ? !p('speed') : Math.abs(NS * B * p('current') * Math.sin(s.phi)) < 2e-4); s.still = calm ? s.still + dt : 0; return s.still < 0.6;
    },
    caption: (p, s) => (p('mode') === 1 ? `U = ${volts(rigs.frame.plot!.now(p, s)[0])}` : `${n(Math.abs(s.w) / (2 * Math.PI), 1)} ბრუნი/წმ`),
    reads: (p, s) => (p('mode') === 1 ? [['ძაბვა ახლა', volts(rigs.frame.plot!.now(p, s)[0])], ['უდიდესი ძაბვა', volts((NS * p('b') * Math.abs(s.w)) / 1000)]] : [['მაბრუნი მომენტი', `${n(Math.abs(NS * p('b') * p('current') * Math.sin(s.phi)), 1)} mN·m`], ['ბრუნვა', `${n(Math.abs(s.w) / (2 * Math.PI), 1)} ბრუნი/წმ`]]),
    plot: { names: ['U'], when: (p) => p('mode') === 1, now: (p, s) => { const u = ((NS * p('b')) / 1000) * s.w * Math.sin(s.phi); return [p('ring') === 1 ? Math.abs(u) : u]; } },
    row: (p, s) => (p('mode') === 1 && p('speed') > 0 && Math.abs(s.w / (2 * Math.PI) - p('speed')) < 0.05 ? { kind: 'dynamo', values: [p('speed'), Math.round(NS * p('b') * s.w), p('b')] } : undefined),
  },
  trafo: {
    size: 11, tall: 19, look: [8, 26, 56], init: { t: 0, kick: 0, was: 0, jumps: 0 },
    params: [pick('dc', 'პირველადი კოჭის ძაბვა', [[0, 'ცვლადი'], [1, 'მუდმივი']]), { key: 'u', name: 'ძაბვის სიდიდე', unit: ' V', min: 0, max: 12, step: 1, def: 6 }, { key: 'n2', name: 'მეორეული კოჭის ხვიები', min: 50, max: 600, step: 50, def: 100 }, pick('core', 'გულარი', [[0, 'რკინა'], [1, 'ჰაერი']])],
    step: (p, s, dt) => { s.t += dt; const u = p('dc') ? p('u') : 0; if (u !== s.was) { s.kick += (u - s.was) * tie(p); s.jumps++; s.was = u; } s.kick *= Math.exp(-dt / 0.3); return !p('dc') || Math.abs(s.kick) > 0.01; },
    caption: (p, s) => `U₂ = ${p('dc') ? volts(s.kick) : volts(p('u') * tie(p))}`,
    reads: (p, s) => [['პირველადი კოჭა', `200 ხვია, ${n(p('u'), 0)} V`], ['მეორეული კოჭის ძაბვა', p('dc') ? volts(s.kick) : volts(p('u') * tie(p))]],
    plot: { names: ['U₁', 'U₂'], now: (p, s) => { const w = Math.sin(2 * Math.PI * 0.8 * s.t) * Math.SQRT2; return p('dc') ? [p('u'), s.kick] : [p('u') * w, p('u') * tie(p) * w]; } },
    row: (p) => (p('dc') || !p('u') ? undefined : { kind: 'trafo', values: [p('n2'), Number((p('u') * tie(p)).toFixed(2)), p('u') + (p('core') ? 100 : 0)] }),
  },
  emagnet: {
    size: 9, tall: 27, look: [14, 22, 72], init: { rest: 0, core: 1, n: 0, most: 0, kept: 0 },
    params: [pick('core', 'გულარი', [[0, 'ჰაერი'], [1, 'რბილი რკინა'], [2, 'ფოლადი']]), { key: 'current', name: 'კოჭის დენი', unit: ' A', min: 0, max: 3, step: 0.1, def: 0, digits: 1 }],
    step: (p, s, dt) => { const c = p('core'), i = p('current'); if (c !== s.core) { s.core = c; s.rest = 0; s.most = 0; s.kept = 0; } if (c === 2) s.rest = Math.max(s.rest, 0.1 * Math.tanh(0.2 * i)); s.most = Math.max(s.most, i); const goal = clipsOf(magnetB(c, i, s.rest)); if (goal < s.n) s.n = Math.max(goal, s.n - dt * 60); else s.n = Math.min(goal, s.n + dt * 14); if (!i && s.n === goal) s.kept = goal; return s.n !== goal; },
    caption: (_, s) => `${Math.round(s.n)} სამაგრი`,
    reads: (p, s) => [['ინდუქცია პოლუსთან', `${n(magnetB(p('core'), p('current'), s.rest) * 1000, 0)} mT`], ['მიზიდული სამაგრი', `${Math.round(s.n)}`]],
    acts: [{ text: () => 'დენის გამორთვა', off: (p) => !p('current'), run: () => ({ current: 0 }) }],
    row: (p, s) => ({ kind: 'lift', values: [p('current'), clipsOf(magnetB(p('core'), p('current'), s.rest)), p('core')] }),
  },
  supercon: {
    size: 9, tall: 17, look: [6, 20, 40], init: { T: 295, pour: 0, place: 0, y: 0, vy: 0, trap: 0, flip: 0, spin: 0, w: 0, lev: 0, hang: 0, fell: 0, cold: 0 },
    params: [],
    step: (_, s, dt) => {
      const was = s.T < TC; s.T += ((s.pour ? 77 : 295) - s.T) * (1 - Math.exp(-dt / (s.pour ? 1.3 : 7))); const now = s.T < TC;
      // გაცივებისას ახლოს მდებარე მაგნიტის ველი ზეგამტარში გრიგალებად რჩება ჩაჭერილი
      if (now && !was) { s.trap = s.place ? 1 : 0; s.cold = 1; } if (!now && was) { s.trap = 0; if (s.flip) { s.flip = 0; s.place = 0; s.fell = 1; } }
      const goal = s.place === 1 ? 0.8 : s.place === 2 && now ? (s.trap ? 0.8 : 1.4) : 0; let left = Math.min(dt, 0.1);
      while (left > 1e-9) { const h = Math.min(0.004, left); left -= h; if (!s.place) { s.y = 0; s.vy = 0; } else if (s.place === 1) { s.y = 0.8; s.vy = 0; } else if (now) { s.vy += ((goal - s.y) * 420 - 5 * s.vy) * h; s.y += s.vy * h; } else { s.vy -= 981 * h; s.y += s.vy * h; } if (s.y < 0) { s.y = 0; s.vy = Math.abs(s.vy) > 40 ? -0.3 * s.vy : 0; } }
      const free = s.place === 2 && now; s.w *= Math.exp(-dt / (free ? 14 : 0.15)); s.spin += s.w * dt; if (free && !s.trap && Math.abs(s.vy) < 1) s.lev += dt; if (free && s.trap && s.flip) s.hang += dt;
      return (free && (s.trap ? !!s.flip && s.hang < 1 : s.lev < 1)) || Math.abs((s.pour ? 77 : 295) - s.T) > 0.3 || Math.abs(s.vy) > 0.02 || Math.abs(s.w) > 0.02 || (s.place === 2 && Math.abs(s.y - goal) > 0.01);
    },
    caption: (_, s) => `T = ${n(s.T, 0)} K`,
    reads: (_, s) => [['ტემპერატურა', `${n(s.T, 0)} K`], ['მდგომარეობა', s.T < TC ? 'ზეგამტარი' : 'ჩვეულებრივი'], ['მაგნიტის სიმაღლე', s.place ? `${n(s.y * 10, 0)} mm` : '–']],
    acts: [
      { text: (_, s) => (s.pour ? 'აზოტის გადაღვრა' : 'თხევადი აზოტის ჩასხმა'), run: (_, s) => { s.pour = s.pour ? 0 : 1; } },
      { text: (_, s) => (s.place === 2 ? 'მაგნიტის აღება' : 'მაგნიტის დადება ფირფიტაზე'), off: (_, s) => s.place === 1 || !!s.flip, run: (_, s) => { if (s.place === 2) s.place = 0; else { s.place = 2; s.y = 3; s.vy = 0; } } },
      { text: (_, s) => (s.place === 1 ? 'სადების გამოცლა' : 'მაგნიტი სადებზე დადეთ'), off: (_, s) => s.place === 2, run: (_, s) => { s.place = s.place === 1 ? 2 : 1; s.vy = 0; } },
      { text: () => 'გადმობრუნება', off: (_, s) => s.place !== 2, run: (_, s) => { if (s.trap) s.flip = s.flip ? 0 : 1; else { s.place = 0; s.fell = 1; } } },
      { text: () => 'მაგნიტის დატრიალება', off: (_, s) => s.place !== 2 || s.T > TC, run: (_, s) => { s.w = 11; } }],
  },
  loop: {
    size: 15, tall: 27, look: [11, 46, 70], init: { a: 0, run: 0, sum: 0, r: 0, in: 0, out: 0, done: 0, shapes: 0 },
    params: [pick('r', 'წრის რადიუსი', [[0, '3 cm'], [1, '5 cm'], [2, '12 cm']], 1), { key: 'i1', name: 'დენი შუა სადენში', unit: ' A', min: -20, max: 20, step: 1, def: 10, sign: true }, { key: 'i2', name: 'დენი გვერდით სადენში', unit: ' A', min: -20, max: 20, step: 1, def: 0, sign: true }],
    step: (p, s, dt) => {
      const key = p('r') * 1e4 + p('i1') * 100 + p('i2'); if (s.key !== key) { s.key = key; s.run = 0; s.a = 0; s.sum = 0; } if (!s.run) return false;
      const R = radii[p('r')], k = 400, before = Math.round(s.a * k); s.a = Math.min(1, s.a + dt * 0.22); for (let i = before; i < Math.round(s.a * k); i++) { const f = ((i + 0.5) / k) * 2 * Math.PI, [bx, by] = pairB(p('i1'), p('i2'), R * Math.cos(f), R * Math.sin(f)); s.sum += (-bx * Math.sin(f) + by * Math.cos(f)) * ((2 * Math.PI * R) / 100 / k); }
      if (s.a >= 1) { s.run = 0; s.done++; s.r = p('r'); s.in = p('i1'); s.out = p('i2'); s.shapes |= 1 << (p('r') + (p('i2') ? 3 : 0)); } return true;
    },
    caption: (_, s) => (s.a ? `ΣB⃗·Δl⃗/μ₀ = ${n(s.sum / 1.2566, 1)} A` : undefined),
    reads: (p, s) => { const R = radii[p('r')], f = s.a * 2 * Math.PI, [bx, by] = pairB(p('i1'), p('i2'), R * Math.cos(f), R * Math.sin(f)); return [['ველი სენსორთან', `${n(Math.hypot(bx, by), 0)} µT`], ['გავლილი გზა', `${n(s.a * 100, 0)}%`], ['ჯამი ΣB·Δl', `${n(s.sum, 1)} µT·m`], ['ჯამი, გაყოფილი μ₀-ზე', `${n(s.sum / 1.2566, 1)} A`]]; },
    acts: [{ text: (_, s) => (s.run ? 'სენსორი გზაზე მოძრაობს' : 'წრის შემოვლა'), off: (_, s) => !!s.run, run: (_, s) => { s.a = 0; s.sum = 0; s.run = 1; } }],
  },
  hallplate: {
    size: 10, tall: 17, look: [7, 26, 46], init: { t: 0 },
    params: [pick('stuff', 'მასალა', carriers.map((c, i) => [i, c.name])), { key: 'i', name: 'დენი', unit: ' mA', min: 0, max: 50, step: 5, def: 20 }, { key: 'b', name: 'მაგნიტური ველი', unit: ' mT', min: -400, max: 400, step: 20, def: 0, sign: true }],
    step: (p, s, dt) => { s.t += dt * p('i'); return false; },
    caption: (p) => `U = ${micro(hallU(p('stuff'), p('i'), p('b')))}`, reads: (p) => [['ჰოლის ძაბვა', micro(hallU(p('stuff'), p('i'), p('b')))]],
    row: (p) => (p('i') && p('b') ? { kind: 'hallu', values: [p('b'), Number((hallU(p('stuff'), p('i'), p('b')) * 1000).toPrecision(3)), p('i') + 1000 * p('stuff')] } : undefined),
  },
  gas: {
    size: 10, tall: 23, look: [11, 12, 60], init: { seen: 0 },
    params: [pick('gas', 'მილში', gases.map((g, i) => [i, g.name])), { key: 'nm', name: 'მაჩვენებელი', unit: ' nm', min: 390, max: 700, step: 1, def: 550 }, pick('guess', 'თქვენი ვარაუდი', gases.slice(0, 5).map((g, i) => [i + 1, g.name]), 0, (p) => p('gas') === 5)],
    step: (p, s) => { s.seen |= 1 << p('gas'); return false; }, caption: (p) => gases[p('gas')].name,
    reads: (p) => { const l = gases[p('gas')].lines.find(([w]) => Math.abs(w - p('nm')) < 1.6); return [['მაჩვენებელზე', l ? `ხაზი ${n(l[0], 1)} nm` : 'ხაზი არ არის'], ['ფოტონის ენერგია', `${n(1239.8 / p('nm'), 2)} eV`]]; },
  },
  hertz: {
    size: 20, tall: 19, look: [9, 26, 66], init: { t: 0, on: 0, best: 0 },
    params: [{ key: 'dist', name: 'მანძილი მიმღებამდე', unit: ' m', min: 1, max: 5, step: 0.5, def: 1.5, digits: 1 }, { key: 'angle', name: 'მიმღების მობრუნება', unit: '°', min: 0, max: 90, step: 5, def: 0 }, pick('sheet', 'ლითონის ფურცელი შუაში', [[0, 'არ დგას'], [1, 'დგას']]), { key: 'size', name: 'მიმღების რგოლის სიგრძე', unit: ' cm', min: 60, max: 140, step: 5, def: 100 }],
    step: (p, s, dt) => { if (s.on) { s.t += dt; s.best = Math.max(s.best, spark(p)); } return !!s.on; },
    caption: (p, s) => (s.on ? (spark(p) ? 'მიმღებში ნაპერწკალია' : 'მიმღებში ნაპერწკალი არ არის') : 'გამორთულია'),
    reads: (p, s) => [['ველი მიმღებთან', s.on ? `${n((100 * waveAt(p('angle'), p('dist'), p('sheet'), p('size'))), 0)}%` : '0%'], ['ნაპერწკალი მიმღებში', !s.on || !spark(p) ? 'არ ჩანს' : spark(p) > 0.5 ? 'კაშკაშა' : 'სუსტი']],
    acts: [{ text: (_, s) => (s.on ? 'გადამცემის გამორთვა' : 'გადამცემის ჩართვა'), run: (_, s) => { s.on = s.on ? 0 : 1; } }],
  },
  reel: {
    size: 17, tall: 13, look: [5, 34, 56], init: { T: 20 },
    params: [pick('stuff', 'სადენის მასალა', metals.map((m, i) => [i, m.name]), 3), { key: 'len', name: 'სიგრძე', unit: ' m', min: 0.5, max: 5, step: 0.5, def: 1, digits: 1 }, pick('wide', 'დიამეტრი', wide.map((d, i) => [i, `${d} mm`]), 1), { key: 'heat', name: 'ტემპერატურა', unit: ' °C', min: 20, max: 200, step: 20, def: 20 }],
    step: (p, s, dt) => { s.T += (p('heat') - s.T) * (1 - Math.exp(-dt / 0.8)); return Math.abs(p('heat') - s.T) > 0.2; },
    caption: (p, s) => `R = ${ohms(wireR(p('stuff'), p('len'), wide[p('wide')], s.T))}`,
    reads: (p, s) => [['წინაღობა R', ohms(wireR(p('stuff'), p('len'), wide[p('wide')], s.T))], ['განივი კვეთი S', `${n(Math.PI * (wide[p('wide')] / 2) ** 2, 3)} mm²`]],
    row: (p, s) => (Math.abs(p('heat') - s.T) > 0.5 ? undefined : { kind: 'wirer', values: [p('len'), Number(wireR(p('stuff'), p('len'), wide[p('wide')], p('heat')).toPrecision(3)), p('stuff') + 10 * p('wide') + 100 * p('heat')] }),
  },
  lemon: {
    size: 13, tall: 14, look: [5, 24, 50], init: { lit: 0 },
    params: [pick('a', 'პირველი ელექტროდი', plates.map((m, i) => [i, m.name]), 3), pick('b', 'მეორე ელექტროდი', plates.map((m, i) => [i, m.name]), 3), { key: 'count', name: 'ლიმონების რაოდენობა', min: 1, max: 4, step: 1, def: 1 }, pick('load', 'მიერთებულია', [[0, 'ვოლტმეტრი'], [1, 'წითელი შუქდიოდი']])],
    step: () => false, caption: (p) => { const c = cell(p); return p('load') ? (c.i > 2e-5 ? 'შუქდიოდი ანათებს' : 'შუქდიოდი არ ანათებს') : `U = ${n(c.u, 2)} V`; },
    reads: (p) => { const c = cell(p); return [['ძაბვა', `${n(c.u, 2)} V`], ['დენი', p('load') ? `${n(c.i * 1000, 2)} mA` : '≈ 0']]; },
  },
};
/** ტრანსფორმაციის კოეფიციენტი ნაკადის დანაკარგით: ჰაერში ნაკადის მცირე ნაწილი აღწევს მეორე კოჭამდე. */
const tie = (p: P) => (p('n2') / 200) * (p('core') ? 0.12 : 0.98);
export const radii = [3, 5, 12];
/** სად ჩერდება ხუთკუნჭულა სახელურთან შეხებისას, cm. */
export const TOUCH = 3.2;
/** ორი სადენის ველი, µT; ადგილი სანტიმეტრებში, დენი ჩვენკენ დადებითია. */
export const pairB = (i1: number, i2: number, x: number, y: number): [number, number] => { const f = (i: number, x0: number): [number, number] => { const d = Math.max(0.09, (x - x0) ** 2 + y * y); return [(-20 * i * y) / d, (20 * i * (x - x0)) / d]; }, a = f(i1, 0), b = f(i2, PAIR); return [a[0] + b[0], a[1] + b[1]]; };
const micro = (u: number) => (Math.abs(u) < 1e-6 ? (u ? `${n(u * 1e9, 2)} nV` : '0 mV') : `${n(u * 1000, 1)} mV`);
const ohms = (r: number) => (r < 1 ? `${n(r * 1000, 0)} mΩ` : `${n(r, 2)} Ω`);
/** ნაპერწკალი მიმღებში ჩნდება, თუ ველი ზღვარს აჭარბებს; 0-დან 1-მდე. */
export const spark = (p: P) => { const e = waveAt(p('angle'), p('dist'), p('sheet'), p('size')); return e < 0.18 ? 0 : Math.min(1, (e - 0.1) / 0.5); };
/** ლიმონების ბატარეა: თითო ლიმონის შიდა წინაღობა 1.5 kΩ-ია, შუქდიოდს დაახლოებით 1.7 V სჭირდება. */
export const cell = (p: P) => { const e = (plates[p('b')].u - plates[p('a')].u) * p('count'), i = p('load') ? Math.max(0, (Math.abs(e) - 1.7) / (1500 * p('count') + 50)) : 0; return { e, i, u: p('load') && i ? 1.7 + 50 * i : e }; };
export const isRig = (d: string): d is RigDef => Object.hasOwn(rigs, d);
