import { useState } from 'react';
import { eng } from '../model/library';

/** ორი მუხტი: ნიშნების შეცვლისას მიზიდვა განზიდვით იცვლება. */
export function Charges() {
  const [a, setA] = useState(1), [b, setB] = useState(-1), [r, setR] = useState(10);
  const f = (8.9875517923e9 * 1e-12) / (r / 100) ** 2, repel = a === b, x1 = 320 - 45 - r * 5, x2 = 320 + 45 + r * 5, len = Math.min(repel ? 85 : (x2 - x1) / 2 - 36, 16 + 16 * Math.log2(1 + f * 6));
  const ball = (x: number, s: number) => <g><circle cx={x} cy="80" r="26" fill={s > 0 ? '#c62f2f' : '#2463b5'} /><text x={x} y="90" textAnchor="middle" className="sign">{s > 0 ? '+' : '−'}</text></g>;
  const arrow = (x: number, dir: number) => <path d={`M${x} 80h${dir * len}m${-dir * 11} -8l${dir * 11} 8l${-dir * 11} 8`} className="arrow" />;
  return (
    <div className="widget">
      <svg viewBox="0 0 640 160" role="img" aria-label={repel ? 'ერთნაირი ნიშნის მუხტები განიზიდება' : 'საპირისპირო ნიშნის მუხტები მიიზიდება'}>
        <line x1={x1} x2={x2} y1="130" y2="130" className="dim" /><text x="320" y="152" textAnchor="middle">{r} cm</text>
        {arrow(x1 + (repel ? -28 : 28), repel ? -1 : 1)}{arrow(x2 + (repel ? 28 : -28), repel ? 1 : -1)}{ball(x1, a)}{ball(x2, b)}
      </svg>
      <div className="row"><button onClick={() => setA(-a)}>მარცხენა: {a > 0 ? '+1 µC' : '−1 µC'}</button><button onClick={() => setB(-b)}>მარჯვენა: {b > 0 ? '+1 µC' : '−1 µC'}</button></div>
      <label className="field range"><span>მანძილი <b>{r} cm</b></span><input type="range" min="4" max="36" value={r} onChange={(e) => setR(+e.target.value)} /></label>
      <p><b>{repel ? 'განიზიდება' : 'მიიზიდება'}</b>, ძალა {eng(f, 'N')}</p>
    </div>
  );
}
