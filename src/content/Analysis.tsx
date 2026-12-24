import { useMemo, useState } from 'react';
import { Circuit } from '../engine/circuit';
import { rcCharge, rcTimeTo } from '../engine/reference';
import { Simulation, solveDC } from '../engine/simulation';
import { connections } from '../model/board';
import { eng, ledColors } from '../model/library';
import type { ParamDef, Params, Project } from '../model/types';
import { Chart, type ChartProps } from '../ui/Chart';
import { ParamField } from '../ui/Num';
import { circuits } from './circuits';

const SIM = '#0b6b4f', FORMULA = '#d9822b';
const P = (key: string, label: string, unit: string, def: number, min: number, max: number): ParamDef => ({ key, label, unit, default: def, min, max, level: 'child' });
interface Result { chart: ChartProps; rows: [string, string][] }

/** ანალიზი: მკითხველი პარამეტრებს ცვლის, გრაფიკი და ცხრილი კი მაშინვე თავიდან ითვლება. */
function Analysis({ title, intro, params, compute }: { title: string; intro: string; params: ParamDef[]; compute: (p: Params) => Result }) {
  const [values, set] = useState<Params>(() => Object.fromEntries(params.map((q) => [q.key, q.default])));
  const { chart, rows } = useMemo(() => compute(values), [values, compute]);
  return (
    <section className="analysis">
      <h2>{title}</h2><p>{intro}</p>
      <div className="split">
        <div>{params.map((q) => <ParamField key={q.key} def={q} value={values[q.key]} set={(v) => set((o) => ({ ...o, [q.key]: v }))} />)}</div>
        <div><Chart {...chart} /><table><tbody>{rows.map(([a, b]) => <tr key={a}><th>{a}</th><td>{b}</td></tr>)}</tbody></table></div>
      </div>
    </section>
  );
}

const steps = (from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
const vary = (p: Project, change: Record<string, Params>, control: Record<string, number> = {}): Project => ({ ...p, instruments: [], parts: p.parts.map((q) => ({ ...q, params: { ...q.params, ...change[q.ref] }, control: control[q.ref] ?? q.control })) });
const worst = (a: number[], b: number[]) => (Math.max(...a.map((v, i) => Math.abs(v - b[i]))) / Math.max(...b.map(Math.abs), 1e-12)) * 100;
const percent = (v: number) => `${v < 0.01 ? '0.01%-ზე ნაკლები' : `${v.toPrecision(2)}%`}`;
const power = (v: number) => v.toExponential(2).replace(/e\+?(-?\d+)$/, (_, e: string) => ` · 10${[...e].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d] ?? '⁻').join('')}`);
const mA = (v: number) => v * 1e3;

const E = 1.602176634e-19, K = 8.9875517923e9;
const coulomb = (p: Params): Result => {
  const x = steps(p.r / 4, p.r * 3, 150), f = (r: number) => (K * p.q1 * p.q2) / (r * r);
  return { chart: { series: [{ name: 'ძალა', x: x.map((v) => v * 100), y: x.map(f), color: SIM }], xLabel: 'მანძილი, cm', yLabel: 'ძალა, N', format: (v) => eng(v, 'N'), xFormat: (v) => `${v.toFixed(1)} cm` },
    rows: [[`ძალა ${eng(p.r, 'm')} მანძილზე`, eng(f(p.r), 'N')], ['ძალა ორჯერ მეტ მანძილზე', `${eng(f(2 * p.r), 'N')} (ოთხჯერ ნაკლები)`], ['ელექტრონების რიცხვი q₁ მუხტში', power(p.q1 / E)]] };
};
export const CoulombAnalysis = () => <Analysis title="ანალიზი: როგორ სუსტდება ძალა მანძილთან ერთად" intro="შევცვალოთ მუხტები ან მანძილი და დავაკვირდეთ მრუდს. მანძილის კვადრატი მნიშვნელშია, ამიტომ ახლოს ძალა ძალიან სწრაფად იზრდება." params={[P('q1', 'მუხტი q₁', 'C', 1e-6, 1e-9, 1e-3), P('q2', 'მუხტი q₂', 'C', 1e-6, 1e-9, 1e-3), P('r', 'მანძილი r', 'm', 0.1, 1e-3, 10)]} compute={coulomb} />;

const battery = (p: Params): Result => {
  const x = steps(p.i / 5, p.i * 3, 150), hours = (i: number) => p.q / i;
  const h = hours(p.i), text = h >= 48 ? `${(h / 24).toFixed(1)} დღე-ღამე` : h >= 1 ? `${h.toFixed(1)} საათი` : `${(h * 60).toFixed(0)} წუთი`;
  return { chart: { series: [{ name: 'მუშაობის დრო', x: x.map(mA), y: x.map(hours), color: SIM }], xLabel: 'დენი, mA', yLabel: 'დრო, საათი', format: (v) => `${v.toFixed(1)} სთ`, xFormat: (v) => `${v.toFixed(0)} mA` },
    rows: [['ბატარეა იმუშავებს', text], ['სულ გაივლის მუხტი', eng(p.q * 3600, 'C')], ['შენახული ენერგია', eng(p.q * 3600 * p.u, 'J')]] };
};
export const BatteryAnalysis = () => <Analysis title="ანალიზი: რამდენ ხანს გაძლებს ბატარეა" intro="ტევადობა გვეუბნება, სულ რამდენი მუხტის გაცემა შეუძლია ბატარეას. რაც უფრო დიდ დენს ვიღებთ, მით უფრო მალე დაიცლება. ეს იდეალური შეფასებაა: დიდ დენზე ნამდვილი ბატარეა ცოტა ნაკლებს გასცემს." params={[P('q', 'ტევადობა', 'Ah', 2, 0.01, 200), P('i', 'დენი', 'A', 0.1, 1e-4, 50), P('u', 'ძაბვა', 'V', 3.7, 1, 48)]} compute={battery} />;

const N = 8.5e28;
const drift = (p: Params): Result => {
  const x = steps(0, p.i * 2, 60), v = (i: number) => (i / (N * E * p.s * 1e-6)) * 1000, t = 1000 / v(p.i);
  return { chart: { series: [{ name: 'სიჩქარე', x, y: x.map(v), color: SIM }], xLabel: 'დენი, A', yLabel: 'ელექტრონების მიმართული სიჩქარე, mm/s', format: (q) => `${q.toPrecision(3)} mm/s`, xFormat: (q) => `${q.toFixed(2)} A` },
    rows: [['მიმართული სიჩქარე', `${v(p.i).toPrecision(3)} mm/s`], ['1 მეტრს ელექტრონი გაივლის', t > 5400 ? `${(t / 3600).toFixed(1)} საათში` : `${(t / 60).toFixed(0)} წუთში`], ['წამში განიკვეთში გადის', `${power(p.i / E)} ელექტრონი`]] };
};
export const DriftAnalysis = () => <Analysis title="ანალიზი: რა სისწრაფით მოძრაობენ ელექტრონები" intro="სპილენძის სადენში თავისუფალი ელექტრონი იმდენად ბევრია, რომ დიდი დენისთვისაც მათი ნელი მოძრაობა საკმარისია. ნათურა მაინც მაშინვე ინთება, რადგან ელექტრული ველი სადენში თითქმის სინათლის სისწრაფით ვრცელდება." params={[P('i', 'დენი', 'A', 1, 1e-3, 100), P('s', 'განიკვეთი', 'mm²', 1, 0.01, 100)]} compute={drift} />;

export const materials = [
  { value: 0, label: 'ვერცხლი', rho: 1.59e-8 }, { value: 1, label: 'სპილენძი', rho: 1.68e-8 }, { value: 2, label: 'ოქრო', rho: 2.44e-8 }, { value: 3, label: 'ალუმინი', rho: 2.65e-8 },
  { value: 4, label: 'ვოლფრამი', rho: 5.6e-8 }, { value: 5, label: 'რკინა', rho: 9.71e-8 }, { value: 6, label: 'კონსტანტანი (შენადნობი)', rho: 49e-8 },
];
const resistance = (p: Params): Result => {
  const m = materials[p.m], x = steps(0, p.l * 2, 40), r = (l: number, rho: number) => (rho * l) / (p.s * 1e-6);
  return { chart: { series: [{ name: m.label, x, y: x.map((l) => r(l, m.rho)), color: SIM }, ...(p.m === 1 ? [] : [{ name: 'სპილენძი', x, y: x.map((l) => r(l, materials[1].rho)), color: FORMULA, dashed: true }])], xLabel: 'სიგრძე, m', yLabel: 'წინაღობა, Ω', format: (v) => eng(v, 'Ω'), xFormat: (v) => `${v.toFixed(1)} m` },
    rows: [['სადენის წინაღობა', eng(r(p.l, m.rho), 'Ω')], ['ძაბვის ვარდნა 1 A დენზე', eng(r(p.l, m.rho), 'V')], ['კუთრი წინაღობა 20 °C-ზე', `${(m.rho * 1e8).toFixed(2)} · 10⁻⁸ Ω·m`]] };
};
export const WireAnalysis = () => <Analysis title="ანალიზი: რამდენი ომია სადენი" intro="შევცვალოთ მასალა, სიგრძე და განიკვეთი. გრძელ და წვრილ სადენს მეტი წინაღობა აქვს, ზუსტად ისე, როგორც გრძელ და ვიწრო მილს." params={[{ ...P('m', 'მასალა', '', 1, 0, 6), options: materials }, P('l', 'სიგრძე', 'm', 10, 0.01, 10000), P('s', 'განიკვეთი', 'mm²', 0.5, 0.001, 500)]} compute={resistance} />;

const ohm = (p: Params): Result => {
  const x = steps(0, 12, 24), sim = x.map((u) => solveDC(vary({ ...circuits.ohm, jumpers: [...circuits.ohm.jumpers, { uuid: 'close', from: 'b10', to: 'FN10', color: '#000000' }] }, { V1: { voltage: u, current: 3 }, R1: { resistance: p.r } })).part('R1').i['1']), f = x.map((u) => u / p.r);
  const lim = Math.sqrt(0.25 * p.r);
  return { chart: { series: [{ name: 'სიმულაცია', x, y: sim.map(mA), color: SIM }, { name: 'ფორმულა U/R', x, y: f.map(mA), color: FORMULA, dashed: true }], xLabel: 'ძაბვა, V', yLabel: 'დენი, mA', format: (v) => eng(v / 1e3, 'A'), xFormat: (v) => `${v.toFixed(1)} V` },
    rows: [['უდიდესი სხვაობა', percent(worst(sim, f))], ['დენი 5 V-ზე', eng(5 / p.r, 'A')], ['0.25 W რეზისტორი უძლებს', `${eng(lim, 'V')}-მდე`]] };
};
export const OhmAnalysis = () => <Analysis title="ანალიზი: დენი ძაბვის მიხედვით" intro="ერთსა და იმავე წრედს ორჯერ ვითვლით: სიმულაციით და ომის კანონით. თუ კანონი სრულდება, წერტილები ერთ წრფეზე დალაგდება. რაც მეტია წინაღობა, მით უფრო დამრეცია წრფე." params={[P('r', 'წინაღობა', 'Ω', 1000, 10, 1e6)]} compute={ohm} />;

const led = (p: Params): Result => {
  const c = ledColors[p.color], x = steps(100, 1000, 45), at = (r: number) => solveDC(vary(circuits.led, { V1: { voltage: p.u, current: 3 }, R1: { resistance: r }, D1: { color: p.color } })).part('D1');
  const sim = x.map((r) => at(r).i.A), f = x.map((r) => Math.max(0, p.u - c.vf) / r), here = at(p.r);
  return { chart: { series: [{ name: 'სიმულაცია', x, y: sim.map(mA), color: SIM }, { name: `ფორმულა, ULED = ${c.vf} V`, x, y: f.map(mA), color: FORMULA, dashed: true }], xLabel: 'რეზისტორი, Ω', yLabel: 'შუქდიოდის დენი, mA', format: (v) => eng(v / 1e3, 'A'), xFormat: (v) => `${v.toFixed(0)} Ω`, mark: { y: 20, text: 'დასაშვები 20 mA' } },
    rows: [[`დენი ${eng(p.r, 'Ω')} რეზისტორით`, eng(here.i.A, 'A')], ['იგივე ფორმულით', eng(Math.max(0, p.u - c.vf) / p.r, 'A')], ['ძაბვა შუქდიოდზე', eng(here.v.A - here.v.K, 'V')], ['უსაფრთხო რეზისტორი', p.u > c.vf ? `${eng((p.u - c.vf) / 0.02, 'Ω')} ან მეტი` : 'შუქდიოდი ვერ აინთება']] };
};
const LedAnalysis = () => <Analysis title="ანალიზი: როგორ შევარჩიოთ რეზისტორი" intro="ფორმულა თვლის, რომ შუქდიოდზე ძაბვა მუდმივია. სინამდვილეში ის დენთან ერთად ოდნავ იცვლება, ამიტომ მრუდები ზუსტად არ ემთხვევა, მაგრამ რეზისტორის შესარჩევად ფორმულა სავსებით საკმარისია." params={[P('u', 'კვების ძაბვა', 'V', 5, 2, 24), P('r', 'რეზისტორი', 'Ω', 330, 100, 1000), { ...P('color', 'ფერი', '', 0, 0, 4), options: ledColors.map((c, value) => ({ value, label: c.label })) }]} compute={led} />;

const divider = (p: Params): Result => {
  const x = steps(p.r2 / 20, p.r2 * 3, 40), at = (r: number) => { const q = solveDC(vary(circuits.divider, { V1: { voltage: p.u, current: 3 }, R1: { resistance: p.r1 }, R2: { resistance: r } })).part('R2'); return q.v['1'] - q.v['2']; };
  const sim = x.map(at), f = x.map((r) => (p.u * r) / (p.r1 + r)), i = p.u / (p.r1 + p.r2);
  return { chart: { series: [{ name: 'სიმულაცია', x, y: sim, color: SIM }, { name: 'ფორმულა', x, y: f, color: FORMULA, dashed: true }], xLabel: 'R2, Ω', yLabel: 'გამოსავალი ძაბვა, V', yMax: p.u, format: (v) => eng(v, 'V'), xFormat: (v) => eng(v, 'Ω') },
    rows: [['გამოსავალი ძაბვა', eng(at(p.r2), 'V')], ['უდიდესი სხვაობა ფორმულასთან', percent(worst(sim, f))], ['გამყოფი მუდმივად მოიხმარს', eng(p.u * i, 'W')]] };
};
const DividerAnalysis = () => <Analysis title="ანალიზი: გამოსავალი ძაბვა R2-ის მიხედვით" intro="რაც უფრო იზრდება R2, მით უფრო უახლოვდება გამოსავალი ძაბვა კვებისას, მაგრამ მას ვერასოდეს გადააჭარბებს." params={[P('u', 'კვების ძაბვა', 'V', 5, 0.5, 30), P('r1', 'R1', 'Ω', 1000, 100, 1e6), P('r2', 'R2', 'Ω', 2000, 100, 1e6)]} compute={divider} />;

const charge = (p: Params): Result => {
  const tau = p.r * p.c, h = tau / 200, c = new Circuit(), t = [0], y = [0];
  c.setElements([{ k: 'V', a: 'a', b: 'b', v: p.u, r: 1e-3, key: 'v', node: { a: 'in', b: '0' } }, { k: 'R', a: 'a', b: 'b', r: p.r, key: 'r', node: { a: 'in', b: 'out' } }, { k: 'C', a: 'a', b: 'b', c: p.c, esr: 1e-3, key: 'c', node: { a: 'out', b: '0' } }]);
  for (let i = 0; i < 1000; i++) { c.step(h); t.push(c.time); y.push(c.voltage('out')); }
  const f = t.map((q) => rcCharge(p.u, p.r, p.c, q)), k = y.findIndex((v) => v >= 0.65);
  return { chart: { series: [{ name: 'სიმულაცია', x: t, y, color: SIM }, { name: 'ფორმულა', x: t, y: f, color: FORMULA, dashed: true }], xLabel: 'დრო, s', yLabel: 'ძაბვა კონდენსატორზე, V', yMax: p.u * 1.05, format: (v) => `${v.toFixed(3)} V`, xFormat: (v) => eng(v, 's'), mark: { y: 0.65, text: 'ტრანზისტორი იხსნება, 0.65 V' } },
    rows: [['დროის მუდმივა τ = RC', eng(tau, 's')], ['უდიდესი სხვაობა ფორმულასთან', percent(worst(y, f))], ['0.65 V-ს მიაღწევს', k > 0 ? eng(t[k], 's') : 'ვერ აღწევს'], ['იგივე ფორმულით', p.u > 0.65 ? eng(rcTimeTo(p.u, p.r, p.c, 0.65), 's') : '–']] };
};
const DelayAnalysis = () => <Analysis title="ანალიზი: კონდენსატორის დამუხტვა" intro="ამ გრაფიკზე მხოლოდ რეზისტორი და კონდენსატორია, ტრანზისტორის გარეშე. ერთსა და იმავე წრედს ორჯერ ვითვლით, სიმულაციით და ფორმულით. ერთ τ-ში კონდენსატორი დაახლოებით 63%-მდე იმუხტება, ხუთში კი თითქმის სრულად." params={[P('u', 'ძაბვა', 'V', 5, 1, 30), P('r', 'წინაღობა', 'Ω', 47000, 10, 1e7), P('c', 'ტევადობა', 'F', 1e-4, 1e-9, 0.1)]} compute={charge} />;

const night = (p: Params): Result => {
  const x = steps(1, 400, 80), at = (lux: number) => solveDC(vary(circuits.night, { R2: { resistance: p.r2 } }, { R3: Math.log10(lux) })), sim = x.map((l) => at(l).part('D1').i.A), base = x.map((l) => { const q = at(l).part('Q1'); return q.v.B - q.v.E; });
  const off = x.find((_, i) => sim[i] < 1e-3);
  return { chart: { series: [{ name: 'შუქდიოდის დენი', x, y: sim.map(mA), color: SIM }], xLabel: 'განათება, lx', yLabel: 'შუქდიოდის დენი, mA', format: (v) => eng(v / 1e3, 'A'), xFormat: (v) => `${v.toFixed(0)} lx` },
    rows: [['ნათურა ქრება', off ? `${off.toFixed(0)} lx-ზე` : 'ამ დიაპაზონში არ ქრება'], ['ბაზის ძაბვა სიბნელეში (1 lx)', eng(base[0], 'V')], ['ბაზის ძაბვა 400 lx-ზე', eng(base[base.length - 1], 'V')]] };
};
const NightAnalysis = () => <Analysis title="ანალიზი: როდის ინთება ნათურა" intro="გრაფიკი აჩვენებს, რა დენი გადის შუქდიოდში სხვადასხვა განათებაზე. გადასვლა მკვეთრია, რადგან ტრანზისტორი ჩამრთველივით მუშაობს." params={[P('r2', 'R2', 'Ω', 10000, 1000, 1e6)]} compute={night} />;

const blink = (p: Params): Result => {
  const q = vary(circuits.blinker, { C1: { capacitance: p.c1 }, C2: { capacitance: p.c2 }, R2: { resistance: p.r }, R3: { resistance: p.r } });
  const slow = p.r * Math.max(p.c1, p.c2), h = Math.min(2e-3, slow / 400), total = Math.min(4000, Math.ceil((slow * 3.2) / h)), sim = new Simulation(q), con = connections(q);
  const [a, b] = ['Q1', 'Q2'].map((r) => con.netOfPin(q.parts.find((x) => x.ref === r)!.uuid, 'C')), t: number[] = [], y1: number[] = [], y2: number[] = [];
  for (let i = 0; i < total; i++) { sim.tick(h); t.push(sim.circuit.time); y1.push(sim.circuit.voltage(a)); y2.push(sim.circuit.voltage(b)); }
  const ups: number[] = []; for (let i = 1; i < t.length; i++) if (t[i] > slow * 0.6 && y1[i - 1] < 1 && y1[i] >= 1) ups.push(t[i]);
  const T = ups.length > 1 ? (ups[ups.length - 1] - ups[0]) / (ups.length - 1) : undefined; let on = 0, n = 0;
  if (T) for (let i = 0; i < t.length; i++) if (t[i] >= ups[0] && t[i] < ups[ups.length - 1]) { n++; if (y1[i] > 1) on++; }
  return { chart: { series: [{ name: 'Q1-ის კოლექტორი (D1)', x: t, y: y1, color: '#b3231f' }, { name: 'Q2-ის კოლექტორი (D2)', x: t, y: y2, color: '#2463b5' }], xLabel: 'დრო, s', yLabel: 'ძაბვა, V', format: (v) => eng(v, 'V'), xFormat: (v) => eng(v, 's') },
    rows: [['პერიოდი', T ? eng(T, 's') : 'ამ მნიშვნელობებზე არ ციმციმებს'], ['სიხშირე', T ? eng(1 / T, 'Hz') : '–'], ['D1 ანთებულია', n ? `პერიოდის ${Math.round((on / n) * 100)}%` : '–']] };
};
const BlinkAnalysis = () => <Analysis title="ანალიზი: პერიოდი და სიმეტრია" intro="მაღალი ძაბვა კოლექტორზე ნიშნავს, რომ ტრანზისტორი ჩაკეტილია და მისი შუქდიოდი ანათებს. შევცვალოთ მხოლოდ ერთი კონდენსატორი და ვნახოთ, როგორ ირღვევა სიმეტრია." params={[P('c1', 'C1', 'F', 1e-4, 1e-6, 1e-3), P('c2', 'C2', 'F', 1e-4, 1e-6, 1e-3), P('r', 'R2 და R3', 'Ω', 10000, 2000, 50000)]} compute={blink} />;

export const analyses = { led: LedAnalysis, divider: DividerAnalysis, delay: DelayAnalysis, night: NightAnalysis, blinker: BlinkAnalysis };
/** ტესტისთვის: ყველა გამოთვლა საწყისი მნიშვნელობებით. */
export const computeAll = () => ({ coulomb: coulomb({ q1: 1e-6, q2: 1e-6, r: 0.1 }), battery: battery({ q: 2, i: 0.1, u: 3.7 }), drift: drift({ i: 1, s: 1 }), wire: resistance({ m: 1, l: 10, s: 0.5 }), ohm: ohm({ r: 1000 }), led: led({ u: 5, r: 330, color: 0 }), divider: divider({ u: 5, r1: 1000, r2: 2000 }), charge: charge({ u: 5, r: 47000, c: 1e-4 }), night: night({ r2: 10000 }), blink: blink({ c1: 1e-4, c2: 1e-4, r: 10000 }) });
