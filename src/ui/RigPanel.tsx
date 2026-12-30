import { kits, working } from '../lab/kit';
import type { LabPart } from '../lab/parts';
import { useRef, type RefObject } from 'react';
import type { Motion } from '../lab/motion';
import { gases, isRig, paramOf, rigs } from '../lab/rigs';
import type { LabItem, Row } from '../lab/types';

/** ტალღის სიგრძის მიახლოებითი ფერი. */
function hue(nm: number): string {
  const [r, g, b] = nm < 440 ? [(440 - nm) / 60, 0, 1] : nm < 490 ? [0, (nm - 440) / 50, 1] : nm < 510 ? [0, 1, (510 - nm) / 20] : nm < 580 ? [(nm - 510) / 70, 1, 0] : nm < 645 ? [1, (645 - nm) / 65, 0] : [1, 0, 0], k = nm < 420 ? 0.45 + (0.55 * (nm - 380)) / 40 : nm > 670 ? 0.5 + (0.5 * (720 - nm)) / 50 : 1; return `rgb(${[r, g, b].map((v) => Math.round(255 * (Math.max(0, v) * k) ** 0.8)).join()})`;
}
function Spectrum({ gas, nm }: { gas: number; nm: number }) {
  const W = 300, x = (w: number) => ((w - 390) / 310) * W;
  return <svg className="rigscreen" viewBox={`0 0 ${W} 86`} role="img" aria-label={`სპექტრი: ${gases[gas].lines.map(([w]) => `${w} nm`).join(', ')}`}><rect width={W} height="62" fill="#05080a" />{gases[gas].lines.map(([w, k]) => <g key={w}><rect x={x(w) - 2.6} width="5.2" height="62" fill={hue(w)} opacity={0.22 * k} /><rect x={x(w) - 0.9} width="1.8" height="62" fill={hue(w)} opacity={0.35 + 0.65 * k} /></g>)}<path d={`M${x(nm)} 0V62`} stroke="#fff" strokeDasharray="3 3" />{[400, 450, 500, 550, 600, 650, 700].map((w) => <text key={w} x={Math.max(10, Math.min(W - 12, x(w)))} y="78" textAnchor="middle">{w}</text>)}</svg>;
}
/** ბოლო რამდენიმე წამის ძაბვა. */
function Trace({ names, list, top }: { names: string[]; list: number[][]; top: number }) {
  const W = 300, H = 92, color = names.length > 2 ? ['#ff6a5e', '#ffd23f', '#6fa8ff'] : ['#5ff0a8', '#ffd23f']; return <div><svg className="rigscreen" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${names.length > 2 ? 'სამი ფაზის დენის' : 'ძაბვის'} ცვლილება დროში: ${names.join(', ')}`}><rect width={W} height={H} fill="#0f1d18" /><path d={`M0 ${H / 2}H${W}`} stroke="#5d8073" />{names.map((n, k) => <path key={n} d={`M${list.map((v, i) => `${((i + 160 - list.length) / 160) * W} ${(H / 2 - ((v[k] ?? 0) / top) * H * 0.44).toFixed(1)}`).join('L')}`} fill="none" stroke={color[k]} strokeWidth="2" />)}</svg><p className="fine rignames">{names.map((n, k) => <span key={n}><i style={{ background: color[k] }} />{n}</span>)}{names.length < 3 && <span>ეკრანის კიდე ±{top < 1 ? `${Math.round(top * 1000)} mV` : `${top.toFixed(0)} V`}</span>}</p></div>;
}
/** ხელსაწყოს ჩვენება, ეკრანი და ღილაკები; ლაბორატორიის ბარათშიც ჩანს და სტატიაში ჩასმულ ცდაშიც. */
export function RigPanel({ q, part, motion, patch, wake, record }: { q: LabItem; /** მხოლოდ ამ ნაწილის მონაცემები. */ part?: LabPart; motion: RefObject<Motion>; patch: (p: Record<string, number>) => void; wake: () => void; record?: (r: Row) => void }) {
  const past = useRef<{ at: number; list: number[][] }>({ at: 0, list: [] }); if (!isRig(q.def)) return null;
  const rig = rigs[q.def], s = (motion.current.rigs[q.uuid] ??= { ...rig.init }), p = paramOf(rig, q), plot = rig.plot && (!part || part.plot) && (!rig.plot.when || rig.plot.when(p)) ? rig.plot : undefined;
  if (plot && performance.now() - past.current.at > 45) { past.current.at = performance.now(); past.current.list.push(plot.now(p, s)); if (past.current.list.length > 160) past.current.list.shift(); }
  const peak = Math.max(0.02, ...past.current.list.flat().map(Math.abs)), top = [0.05, 0.1, 0.2, 0.5, 1, 2, 5, 10, 20, 50, 100].find((v) => v >= peak * 0.98) ?? 100, row = rig.row?.(p, s);
  if (q.kit && !working(q) && !kits[q.def]?.raw) return <p className="fine" role="status">დანადგარი ჯერ აწყობილი არ არის, ამიტომ გაზომვა ვერ დაიწყება.</p>;
  return (
    <>
      {q.def === 'gas' && <Spectrum gas={p('gas')} nm={p('nm')} />}
      {plot && <Trace names={plot.names} list={past.current.list} top={top} />}
      <dl className="labreads">{(part ? part.reads?.(p, s) ?? [] : rig.reads(p, s)).map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
      {rig.acts?.map((a, i) => (!part || part.acts?.includes(i)) && <button key={i} className="wide" disabled={a.off?.(p, s)} onClick={() => { const c = a.run(p, s); if (c) patch(c); wake(); }}>{a.text(p, s)}</button>)}
      {record && rig.row && (!part || part.record) && (q.def !== 'frame' || p('mode') === 1) && <button className="primary wide" disabled={!row} onClick={() => row && record(row)}>გაზომვის ჩაწერა</button>}
    </>
  );
}
