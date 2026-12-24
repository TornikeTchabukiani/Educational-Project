import { eng } from '../model/library';

/** ოსცილოსკოპის ეკრანი: ბოლო window წამი, ავტომატური ვერტიკალური მასშტაბით. */
export function Scope({ trace, window: span, unit }: { trace: { t: number[]; y: number[] }; window: number; unit: string }) {
  const W = 300, H = 150, end = trace.t.at(-1) ?? 0, start = Math.max(0, end - span);
  let from = 0; while (from < trace.t.length && trace.t[from] < start) from++;
  const y = trace.y.slice(from), t = trace.t.slice(from);
  let lo = Math.min(0, ...y), hi = Math.max(0, ...y);
  if (hi - lo < 1e-9) { hi += unit === 'V' ? 1 : 1e-3; }
  const step = nice((hi - lo) / 4); lo = Math.floor(lo / step + 1e-6) * step; hi = Math.ceil(hi / step - 1e-6) * step;
  const px = (v: number) => ((v - start) / span) * W, py = (v: number) => H - 6 - ((v - lo) / (hi - lo)) * (H - 22);
  // ერთ პიქსელზე უდიდესსა და უმცირესს ვტოვებთ, რომ მოკლე იმპულსი არ დაიკარგოს
  const n = Math.max(1, Math.floor(t.length / 300)); let d = '';
  for (let i = 0; i < t.length; i += n) { const a = y.slice(i, i + n), p = [Math.min(...a), Math.max(...a)]; for (const v of n > 1 ? p : [a[0]]) d += `${d ? 'L' : 'M'}${px(t[i]).toFixed(1)} ${py(v).toFixed(1)}`; }
  const lines = Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => lo + i * step);
  return (
    <figure className="scope">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="ოსცილოსკოპის ეკრანი">
        {lines.map((v, i) => <g key={i}><line x1="0" x2={W} y1={py(v)} y2={py(v)} className={Math.abs(v) < step / 100 ? 'zero' : ''} /><text x="4" y={py(v) - 3}>{eng(Math.abs(v) < step / 100 ? 0 : v, unit)}</text></g>)}
        <path d={d} />
      </svg>
      <figcaption>ეკრანის სიგანე {eng(span, 's')}</figcaption>
    </figure>
  );
}
function nice(x: number) { const p = 10 ** Math.floor(Math.log10(x)); return ([1, 2, 5, 10].find((k) => k * p >= x * 0.999) ?? 10) * p; }
