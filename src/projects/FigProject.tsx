import { Figure, ink } from '../ui/Figure';
import { programs } from '../content/programs';
import { Snip } from '../content/McuKit';
import { fresh, LOSS, RATE, SPOTS, step, wetAt, type Sky } from './garden';
import { AREA, draw, flow, full, height, lift } from './tower';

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
export function Part({ from, to, of = 'irrigation' }: { from: string; to?: string; of?: string }) {
  const all = programs[of].code.split('\n'), a = all.findIndex((l) => l.startsWith(from)), b = to === undefined ? a : all.findIndex((l, i) => i >= a && l.startsWith(to)); if (a < 0 || b < 0) throw new Error(`პროგრამის ნაწილი ვერ მოიძებნა: ${from}`);
  return <div className="lines"><span aria-hidden="true">{all.slice(a, b + 1).map((_, i) => <i key={i}>{a + i + 1}</i>)}</span><Snip lines={all.slice(a, b + 1)} /></div>;
}

/* ---------- წყალსადენი კოშკი ---------- */
const dec = (x: number, d = 1) => x.toFixed(d).replace('.', ',');
/** ტუმბოს ხარჯი ასატანი სიმაღლის მიხედვით, 3,7 V კვებით. */
export const LiftFig = () => <Figure h={300} label="რაც უფრო მაღლაა ავზი, მით ნაკლებ წყალს ატანს ტუმბო" still knobs={[{ key: 'h', label: 'სიმაღლე წყლის ზედაპირიდან მილის ბოლომდე', min: 0, max: 55, def: 20, step: 1, show: (x) => `${x} სმ` }]}
  note={(v) => { const q = lift(0.68, v.h); return q < 0.3 ? 'ტუმბო მუშაობს, მაგრამ წყალი ზედა ავზამდე ვეღარ ადის.' : `ხარჯია ${dec(q)} მლ/წმ. 416 მლ წყლის ატანას ${Math.round((4 * AREA) / q)} წამი სჭირდება.`; }}
  draw={(p, _, v) => {
    const q = lift(0.68, v.h), Y = (cm: number) => 268 - cm * 3.9, top = Y(v.h); p.rect(30, 232, 150, 50, 'rgba(79,168,220,.4)', ink.grey, 4, 2); p.line(30, 268, 180, 268, { color: '#2f86bf', w: 2.5 }); p.rect(84, 262, 40, 17, '#f4f5f2', ink.grey, 5, 2); p.curve([[104, 262], [104, Math.min(top, 254)], [104, top - 8], [112, top - 16], [134, top - 16], [140, top - 8], [140, top]], { color: '#8fcdec', w: 7 }); p.rect(128, top + 6, 96, 34, 'rgba(79,168,220,.25)', ink.grey, 3, 2); if (q > 0.3) p.line(140, top, 140, top + 30, { color: '#4fb0e6', w: 1.5 + q / 5 }); p.line(64, 268, 64, top, { color: ink.soft, w: 1.5 }); if (v.h > 3) { p.head(64, top, -Math.PI / 2, { color: ink.soft }); p.head(64, 268, Math.PI / 2, { color: ink.soft }); } p.text(`${v.h} სმ`, 56, (268 + top) / 2, { size: 14.5, align: 'right', bold: true, color: ink.text });
    const X = (h: number) => 300 + h * 5.9, Q = (x: number) => 250 - x * 12; for (const x of [0, 5, 10, 15]) { p.line(300, Q(x), 626, Q(x), { color: ink.line, w: 1.2 }); p.text(String(x), 290, Q(x), { size: 13.5, align: 'right' }); } for (const h of [0, 10, 20, 30, 40, 50]) p.text(String(h), X(h), 268, { size: 13.5 }); p.text('მლ/წმ', 300, 26, { size: 14, align: 'left' }); p.text('სიმაღლე, სმ', 580, 288, { size: 14 }); p.curve(Array.from({ length: 56 }, (_, h): [number, number] => [X(h), Q(lift(0.68, h))]), { color: ink.minus, w: 3.5 }); p.ball(X(v.h), Q(q), 7, ink.orange);
  }} />;
/** ზედა ავზის დონე სამ წუთში: tap ონკანის გახსნაა, low და high პროგრამის ზღვრები. */
export function cycle(tap: number, low: number, high: number, sec = 240): { curve: [t: number, cm: number][]; on: number; starts: number } {
  const w = full(), g = fresh(), curve: [number, number][] = []; let pump = false, on = 0, starts = 0; g.hose = 1; w.up = high * AREA; for (let t = 0; t <= sec; t += 0.5) { const h = height(w); if (!pump && h < low) { pump = true; starts++; } else if (pump && h >= high) pump = false; if (pump) on += 0.5; g.tank = 900; flow(w, g, 0.5, pump ? 0.68 : 0, { wet: true, kink: false, end: 'upper', dip: false, floor: 16.6, tap, spout: 'tank', port: 'tank' }); curve.push([t, height(w)]); } return { curve, on, starts };
}
export const CycleFig = () => <Figure h={290} label="წყლის დონე ოთხი წუთის განმავლობაში" still knobs={[{ key: 'a', label: 'ქვედა ზღვარი', min: 2, max: 6, def: 4, step: 0.5, show: (x) => `${dec(x)} სმ` }, { key: 'b', label: 'ზედა ზღვარი', min: 6.5, max: 8.5, def: 8, step: 0.5, show: (x) => `${dec(x)} სმ` }, { key: 't', label: 'ონკანი', min: 0, max: 100, def: 100, step: 10, show: (x) => `${x} %` }]}
  note={(v) => { const q = cycle(v.t / 100, v.a, v.b); return q.starts ? `ოთხ წუთში ტუმბო ${q.starts}-ჯერ ჩაირთო და სულ ${Math.round(q.on)} წამი იმუშავა.` : 'ოთხ წუთში დონე ქვედა ზღვრამდე ვერ ჩამოვიდა, ამიტომ ტუმბო არ ჩართულა.'; }}
  draw={(p, _, v) => {
    const q = cycle(v.t / 100, v.a, v.b), X = (t: number) => 58 + (t / 240) * 566, Y = (h: number) => 244 - h * 23; p.rect(58, Y(v.b), 566, Y(v.a) - Y(v.b), 'rgba(36,99,181,.09)'); for (const h of [0, 2, 4, 6, 8]) { p.line(58, Y(h), 624, Y(h), { color: ink.line, w: 1.2 }); p.text(`${h} სმ`, 50, Y(h), { size: 13.5, align: 'right' }); } for (const m of [0, 1, 2, 3, 4]) p.text(`${m}`, X(m * 60), 262, { size: 13.5 }); p.text('წუთი', 604, 280, { size: 13.5 }); p.line(58, Y(8.8), 624, Y(8.8), { color: ink.orange, w: 2, dash: [3, 5] }); p.text('გადამღვრელი მილი', 620, Y(8.8) - 11, { size: 13, align: 'right' });
    p.line(58, Y(v.a), 624, Y(v.a), { color: ink.plus, w: 2, dash: [8, 5] }); p.line(58, Y(v.b), 624, Y(v.b), { color: ink.green, w: 2, dash: [8, 5] }); p.curve(q.curve.map(([t, h]): [number, number] => [X(t), Y(h)]), { color: ink.minus, w: 3.5 });
  }} />;
/** ონკანის ხარჯი სტატიის ცხრილისთვის. */
export const tapRate = (cm: number) => dec(draw(1, cm));
/** კოშკის ოთხი მდგომარეობა. */
export const TowerStates = () => <figure className="stfig"><svg viewBox="0 0 720 320" role="img" aria-label="წყალსადენი კოშკის ოთხი მდგომარეობა">
  <defs><marker id="arw2" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#3d4a45" /></marker></defs>
  <g fill="none" stroke="#3d4a45" strokeWidth="2.2" markerEnd="url(#arw2)"><path d="M212 62H494" /><path d="M494 92H212" /><path d="M560 112V224" /><path d="M496 106L214 232" /><path d="M118 224V112" /></g>
  {([[30, 44, 'SAVSEA', 'წყალი საკმარისია', '#e2efe9', '#0b6b4f'], [500, 44, 'IVSEBA', 'ტუმბო მუშაობს', '#dcecf8', '#2463b5'], [30, 228, 'CARIELIA', 'ჭა ცარიელია', '#f5ecd9', '#a8742c'], [500, 228, 'XARVEZI', 'სიგნალი ისმის', '#f7e0dc', '#b3231f']] as const).map(([x, y, a, b, fill, line]) => <g key={a}><rect x={x} y={y} width="178" height="66" rx="12" fill={fill} stroke={line} strokeWidth="2.4" /><text x={x + 89} y={y + 28} textAnchor="middle" fontSize="16" fontWeight="700" fontFamily="ui-monospace,monospace">{a}</text><text x={x + 89} y={y + 50} textAnchor="middle" fontSize="14">{b}</text></g>)}
  <g fontSize="14" textAnchor="middle" fill="#3d4a45"><text x="353" y="52">დონე &lt; 4 სმ</text><text x="353" y="110">დონე ≥ 8 სმ</text><text x="572" y="172" textAnchor="start">10 წამში დონე</text><text x="572" y="190" textAnchor="start">არ გაიზარდა</text><text x="372" y="196" textAnchor="start">წყალი გათავდა</text><text x="130" y="172" textAnchor="start">წყალი სამი</text><text x="130" y="190" textAnchor="start">წამია, რაც არის</text></g>
</svg><figcaption>XARVEZI მდგომარეობაში სისტემა ნებისმიერი ადგილიდან გადადის, თუ სენსორის ჩვენება შეუძლებელია. იქიდან მხოლოდ დაფის გადატვირთვა აბრუნებს.</figcaption></figure>;
