import { eng } from '../model/library';

const nice = (v: number, unit: string) => (unit.startsWith('dB') || unit === '°' || unit === '' ? `${Number(v.toPrecision(4))} ${unit}`.trim() : eng(v, unit));
/** Monte Carlo-ს შედეგი: განაწილება, საშუალო, გადახრა და ვარგისი ეგზემპლარების წილი. */
export function Hist({ values, unit, name, lo, hi }: { values: number[]; unit: string; name: string; lo?: number; hi?: number }) {
  const v = values.filter(Number.isFinite), n = v.length; if (n < 2) return <p className="hintbox">ამ სიგნალისთვის სტატისტიკა ვერ ითვლება. სხვა სიდიდე აირჩიეთ.</p>;
  const mean = v.reduce((a, b) => a + b) / n, sigma = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / (n - 1)), min = Math.min(...v), max = Math.max(...v), pad = (max - min || Math.abs(max) * 0.01 || 1) * 0.02, a = min - pad, b = max + pad;
  const bins = Math.max(6, Math.min(24, Math.round(Math.sqrt(n) * 1.4))), count = new Array<number>(bins).fill(0); for (const x of v) count[Math.min(bins - 1, Math.floor(((x - a) / (b - a)) * bins))]++;
  const W = 520, H = 190, L = 34, B = 24, w = W - L - 10, h = H - B - 10, top = Math.max(...count), X = (x: number) => L + ((x - a) / (b - a)) * w, good = v.filter((x) => (lo === undefined || x >= lo) && (hi === undefined || x <= hi)).length;
  return <div className="hist"><svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${name}: განაწილება`}>
    {count.map((c, i) => { const mid = a + ((i + 0.5) / bins) * (b - a), bad = (lo !== undefined && mid < lo) || (hi !== undefined && mid > hi); return <rect key={i} x={L + (i / bins) * w + 1} width={w / bins - 2} y={10 + h - (c / top) * h} height={(c / top) * h} className={bad ? 'bad' : ''} />; })}
    <line x1={L} x2={L + w} y1={10 + h} y2={10 + h} />{[lo, hi].map((q, i) => q !== undefined && q > a && q < b && <line key={i} x1={X(q)} x2={X(q)} y1={6} y2={10 + h} className="limit" />)}<line x1={X(mean)} x2={X(mean)} y1={10} y2={10 + h} className="mean" />
    {[0, 0.5, 1].map((k) => <text key={k} x={L + k * w} y={H - 6} textAnchor={k === 0 ? 'start' : k === 1 ? 'end' : 'middle'}>{nice(a + k * (b - a), unit)}</text>)}<text x={L - 5} y={18} textAnchor="end">{top}</text>
  </svg><dl className="stats"><div><dt>საშუალო</dt><dd>{nice(mean, unit)}</dd></div><div><dt>გადახრა σ</dt><dd>{nice(sigma, unit)}</dd></div><div><dt>უმცირესი</dt><dd>{nice(min, unit)}</dd></div><div><dt>უდიდესი</dt><dd>{nice(max, unit)}</dd></div>{(lo !== undefined || hi !== undefined) && <div><dt>ვარგისია</dt><dd>{((good / n) * 100).toFixed(1)}%</dd></div>}</dl></div>;
}
