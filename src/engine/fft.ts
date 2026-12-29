import type { Window } from '../model/types';

/** კომპლექსური FFT ადგილზე; სიგრძე ორის ხარისხია. */
export function fft(re: Float64Array, im: Float64Array): void {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (-2 * Math.PI) / len, half = len >> 1;
    for (let k = 0; k < half; k++) { const c = Math.cos(a * k), s = Math.sin(a * k); for (let i = k; i < n; i += len) { const j = i + half, x = re[j] * c - im[j] * s, y = re[j] * s + im[j] * c; re[j] = re[i] - x; im[j] = im[i] - y; re[i] += x; im[i] += y; } }
  }
}
/** ფანჯარა და მისი საშუალო მნიშვნელობა, რომელზე გაყოფაც ამპლიტუდას აღადგენს. */
const shapes: Record<Window, (x: number) => number> = {
  rect: () => 1, hann: (x) => 0.5 - 0.5 * Math.cos(2 * Math.PI * x),
  flat: (x) => 0.21557895 - 0.41663158 * Math.cos(2 * Math.PI * x) + 0.277263158 * Math.cos(4 * Math.PI * x) - 0.083578947 * Math.cos(6 * Math.PI * x) + 0.006947368 * Math.cos(8 * Math.PI * x),
};
/** f: სიხშირეები, a: ჰარმონიკის ამპლიტუდა (პიკი); a[0] მუდმივი მდგენელია. */
export interface Spectrum { f: number[]; a: number[]; /** მეზობელ წერტილებს შორის მანძილი, Hz. */ step: number }
/** სპექტრი ჩანაწერიდან, რომლის ნიმუშებს შორის დრო შეიძლება განსხვავებული იყოს: ჯერ თანაბარ ბადეზე გადაგვყავს. */
export function spectrum(t: number[], y: number[], window: Window = 'hann', limit = 16384): Spectrum | undefined {
  let m = t.length; if (m < 16 || y.length !== m) return undefined; const whole = t[m - 1] - t[0]; if (!(whole > 0)) return undefined;
  let n = 16; while (n * 2 <= Math.min(limit, m)) n *= 2; // მეტი წერტილი ახალ ინფორმაციას არ იძლევა
  // თანაბარი ნიმუშები უცვლელად გამოიყენება: შუალედური მნიშვნელობების გამოთვლა სპექტრში ყალბ პიკებს დაამატებდა
  const even = whole / (m - 1); let same = true; for (let i = m - n + 1; i < m && same; i++) same = Math.abs(t[i] - t[i - 1] - even) < even * 1e-3; if (same && m > n) { t = t.slice(m - n); y = y.slice(m - n); m = n; }
  const span = same ? n * even : whole;
  const re = new Float64Array(n), im = new Float64Array(n), dt = span / n; let j = 0, sum = 0;
  for (let i = 0; i < n; i++) { const x = t[0] + i * dt; while (j < m - 2 && t[j + 1] < x) j++; const d = t[j + 1] - t[j], q = d > 0 ? (x - t[j]) / d : 0, w = shapes[window](i / n), v = y[j] + (y[j + 1] - y[j]) * q; if (!Number.isFinite(v)) return undefined; re[i] = v * w; sum += w; }
  fft(re, im); const half = n / 2, f = new Array<number>(half), a = new Array<number>(half);
  for (let k = 0; k < half; k++) { f[k] = k / span; a[k] = (Math.hypot(re[k], im[k]) / sum) * (k ? 2 : 1); }
  return { f, a, step: 1 / span };
}
export interface Peak { f: number; a: number }
/** უდიდესი პიკები ამპლიტუდის კლებით; სიხშირე მეზობელი წერტილებით ზუსტდება. */
export function peaks(s: Spectrum, count = 6, floor = 1e-3): Peak[] {
  const top = Math.max(...s.a.slice(1)), out: Peak[] = [];
  for (let k = 2; k < s.a.length - 1; k++) { const [l, c, r] = [s.a[k - 1], s.a[k], s.a[k + 1]]; if (c <= l || c < r || c < top * floor || c < 1e-9) continue; const [x, y, z] = [l, c, r].map((v) => Math.log(v + 1e-30)), d = (0.5 * (x - z)) / (x - 2 * y + z || 1); out.push({ f: (k + Math.max(-0.5, Math.min(0.5, d))) * s.step, a: c }); }
  return out.sort((p, q) => q.a - p.a).slice(0, count);
}
/** ჰარმონიული დამახინჯება (THD): ზედა ჰარმონიკების წილი ძირითადთან. */
export function distortion(s: Spectrum, f0: number): number | undefined {
  const at = (f: number) => { const k = Math.round(f / s.step); let m = 0; for (let i = Math.max(1, k - 2); i <= Math.min(s.a.length - 1, k + 2); i++) m = Math.max(m, s.a[i]); return m; }, one = at(f0); if (!one || f0 * 2 > s.f[s.f.length - 1]) return undefined;
  let sum = 0; for (let n = 2; n <= 10 && n * f0 < s.f[s.f.length - 1]; n++) sum += at(n * f0) ** 2; return Math.sqrt(sum) / one;
}
