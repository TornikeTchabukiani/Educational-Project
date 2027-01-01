import { Figure, ink } from '../ui/Figure';
import { programs } from '../content/programs';
import { Snip } from '../content/McuKit';
import { fresh, LOSS, RATE, SPOTS, step, wetAt, type Sky } from './garden';

/** მორწყვის გეგმა რამდენიმე დღეზე: იგივე ბაღი და იგივე წესი, რომლითაც პროგრამა მუშაობს. */
export function plan(low: number, high: number, sky: Sky, days = 8): { curve: [day: number, m: number][]; doses: number; rounds: number; water: number } {
  const g = fresh(), curve: [number, number][] = [], m = () => wetAt(g, 0) * 100; let doses = 0, rounds = 0; for (const s of g.spots) s.m = 0.55;
  while (g.days < days) { step(g, 0, 0.02, sky, 0); g.rest = 99; curve.push([g.days, m()]); if (m() < low) { rounds++; for (let k = 0; k < 12 && (k === 0 || m() < high); k++) { doses++; for (const s of g.spots) s.m = Math.min(1, s.m + (RATE * 3) / SPOTS.length / 170); } curve.push([g.days, m()]); } }
  return { curve, doses, rounds, water: doses * RATE * 3 };
}
const skies: Sky[] = ['cloud', 'sun', 'heat'], skyName = ['ღრუბელი', 'მზე', 'სიცხე'];
/** ტენიანობის გრაფიკი ორი ზღვრით. */
export const PlanFig = () => <Figure h={290} label="ნიადაგის ტენიანობა რვა დღის განმავლობაში" still knobs={[{ key: 'a', label: 'ქვედა ზღვარი', min: 15, max: 50, def: 35, step: 1, show: (x) => `${x} %` }, { key: 'b', label: 'ზედა ზღვარი', min: 52, max: 90, def: 60, step: 1, show: (x) => `${x} %` }, { key: 's', label: 'ამინდი', min: 0, max: 2, def: 1, step: 1, show: (x) => skyName[x] }]}
  note={(v) => { const q = plan(v.a, v.b, skies[v.s]); return `რვა დღეში სისტემა ${q.rounds}-ჯერ რწყავს და დაახლოებით ${Math.round(q.water / 10) * 10} მილილიტრ წყალს ხარჯავს.`; }}
  draw={(p, _, v) => {
    const q = plan(v.a, v.b, skies[v.s]), X = (d: number) => 58 + (d / 8) * 566, Y = (m: number) => 244 - (m / 100) * 218; p.rect(58, Y(v.b), 566, Y(v.a) - Y(v.b), 'rgba(11,107,79,.1)'); for (const m of [0, 25, 50, 75, 100]) { p.line(58, Y(m), 624, Y(m), { color: ink.line, w: 1.2 }); p.text(`${m} %`, 50, Y(m), { size: 13.5, align: 'right' }); } for (let d = 0; d <= 8; d++) p.text(`${d}`, X(d), 262, { size: 13.5 }); p.text('დღე', 604, 280, { size: 13.5 });
    p.line(58, Y(v.a), 624, Y(v.a), { color: ink.plus, w: 2, dash: [8, 5] }); p.line(58, Y(v.b), 624, Y(v.b), { color: ink.green, w: 2, dash: [8, 5] }); p.curve(q.curve.map(([d, m]): [number, number] => [X(Math.min(8, d)), Y(m)]), { color: ink.minus, w: 3.5 });
  }} />;
/** დღიური ხარჯი მლ-ში: სამივე ადგილი ერთად, როცა მიწა საკმარისად სველია. */
export const daily = (sky: Sky) => 3 * (LOSS[sky][0] + LOSS[sky][1]);

/** მდგომარეობების დიაგრამა. */
export const StatesFig = () => <figure className="stfig"><svg viewBox="0 -16 720 332" role="img" aria-label="სარწყავი სისტემის ხუთი მდგომარეობა">
  <defs><marker id="arw" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#3d4a45" /></marker></defs>
  <g fill="none" stroke="#3d4a45" strokeWidth="2.2" markerEnd="url(#arw)"><path d="M190 78H296" /><path d="M446 78H552" /><path d="M590 48C540 6 440 8 396 44" /><path d="M628 110C600 170 180 176 130 112" /><path d="M640 110V232" /><path d="M334 112L200 236" /><path d="M96 236V112" /></g>
  {([[40, 44, 'LODINI', 'ველოდები', '#e2efe9', '#0b6b4f'], [298, 44, 'RWYAVS', 'ტუმბო მუშაობს', '#dcecf8', '#2463b5'], [554, 44, 'SHEIWOVS', 'წყალი იწოვება', '#f5ecd9', '#a8742c'], [40, 238, 'CARIELI', 'ავზი ცარიელია', '#f7e0dc', '#b3231f'], [554, 238, 'SHECDOMA', 'სენსორი შეამოწმე', '#f7e0dc', '#b3231f']] as const).map(([x, y, a, b, fill, line]) => <g key={a}><rect x={x} y={y} width="148" height="66" rx="12" fill={fill} stroke={line} strokeWidth="2.4" /><text x={x + 74} y={y + 28} textAnchor="middle" fontSize="16" fontWeight="700" fontFamily="ui-monospace,monospace">{a}</text><text x={x + 74} y={y + 50} textAnchor="middle" fontSize="14">{b}</text></g>)}
  <g fontSize="14" textAnchor="middle" fill="#3d4a45"><text x="243" y="68">t &lt; 35 %</text><text x="499" y="68">3 წამი</text><text x="494" y="4">t &lt; 60 %</text><text x="380" y="176">t ≥ 60 %</text><text x="648" y="180" textAnchor="start">8 დოზა</text><text x="252" y="222" textAnchor="start">წყალი გათავდა</text><text x="88" y="186" textAnchor="end">შეივსო</text></g>
</svg><figcaption>ავზის დაცარიელება სისტემას ნებისმიერი მდგომარეობიდან CARIELI მდგომარეობაში გადაიყვანს. SHECDOMA მდგომარეობიდან მხოლოდ დაფის გადატვირთვა აბრუნებს.</figcaption></figure>;

/** პროგრამის ნაწილი ნამდვილი ნომრებით: from-ით დაწყებული ხაზიდან to-თი დაწყებულ ხაზამდე. */
export function Part({ from, to }: { from: string; to?: string }) {
  const all = programs.irrigation.code.split('\n'), a = all.findIndex((l) => l.startsWith(from)), b = to === undefined ? a : all.findIndex((l, i) => i >= a && l.startsWith(to)); if (a < 0 || b < 0) throw new Error(`პროგრამის ნაწილი ვერ მოიძებნა: ${from}`);
  return <div className="lines"><span aria-hidden="true">{all.slice(a, b + 1).map((_, i) => <i key={i}>{a + i + 1}</i>)}</span><Snip lines={all.slice(a, b + 1)} /></div>;
}
