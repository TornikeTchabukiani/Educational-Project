import { useMemo, useState, type ReactElement } from 'react';
import { nodeName } from '../engine/build';
import { Circuit, waveAt } from '../engine/circuit';
import { rcCharge, rcTimeTo, rlCurrent } from '../engine/reference';
import { Simulation, solveDC } from '../engine/simulation';
import { connections } from '../model/connect';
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
    rows: [['მიმართული სიჩქარე', `${v(p.i).toPrecision(3)} mm/s`], ['1 მეტრს ელექტრონი გაივლის', t > 5400 ? `${(t / 3600).toFixed(1)} საათში` : `${(t / 60).toFixed(0)} წუთში`], ['წამში განივ კვეთში გადის', `${power(p.i / E)} ელექტრონი`]] };
};
export const DriftAnalysis = () => <Analysis title="ანალიზი: რა სისწრაფით მოძრაობს ელექტრონი" intro="სპილენძის სადენში თავისუფალი ელექტრონი იმდენად ბევრია, რომ დიდი დენისთვისაც მათი ნელი მოძრაობა საკმარისია. ნათურა მაინც მაშინვე ინთება, რადგან ელექტრული ველი სადენში თითქმის სინათლის სისწრაფით ვრცელდება." params={[P('i', 'დენი', 'A', 1, 1e-3, 100), P('s', 'განივი კვეთი', 'mm²', 1, 0.01, 100)]} compute={drift} />;

export const materials = [
  { value: 0, label: 'ვერცხლი', rho: 1.59e-8 }, { value: 1, label: 'სპილენძი', rho: 1.68e-8 }, { value: 2, label: 'ოქრო', rho: 2.44e-8 }, { value: 3, label: 'ალუმინი', rho: 2.65e-8 },
  { value: 4, label: 'ვოლფრამი', rho: 5.6e-8 }, { value: 5, label: 'რკინა', rho: 9.71e-8 }, { value: 6, label: 'კონსტანტანი (შენადნობი)', rho: 49e-8 },
];
const resistance = (p: Params): Result => {
  const m = materials[p.m], x = steps(0, p.l * 2, 40), r = (l: number, rho: number) => (rho * l) / (p.s * 1e-6);
  return { chart: { series: [{ name: m.label, x, y: x.map((l) => r(l, m.rho)), color: SIM }, ...(p.m === 1 ? [] : [{ name: 'სპილენძი', x, y: x.map((l) => r(l, materials[1].rho)), color: FORMULA, dashed: true }])], xLabel: 'სიგრძე, m', yLabel: 'წინაღობა, Ω', format: (v) => eng(v, 'Ω'), xFormat: (v) => `${v.toFixed(1)} m` },
    rows: [['სადენის წინაღობა', eng(r(p.l, m.rho), 'Ω')], ['ძაბვის ვარდნა 1 A დენზე', eng(r(p.l, m.rho), 'V')], ['კუთრი წინაღობა 20 °C-ზე', `${(m.rho * 1e8).toFixed(2)} · 10⁻⁸ Ω·m`]] };
};
export const WireAnalysis = () => <Analysis title="ანალიზი: რამდენი ომია სადენი" intro="შევცვალოთ მასალა, სიგრძე და განივი კვეთი. გრძელ და წვრილ სადენს მეტი წინაღობა აქვს, ზუსტად ისე, როგორც გრძელ და ვიწრო მილს." params={[{ ...P('m', 'მასალა', '', 1, 0, 6), options: materials }, P('l', 'სიგრძე', 'm', 10, 0.01, 10000), P('s', 'განივი კვეთი', 'mm²', 0.5, 0.001, 500)]} compute={resistance} />;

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

const charge = (p: Params, opens = false): Result => {
  const tau = p.r * p.c, h = tau / 200, c = new Circuit(), t = [0], y = [0];
  c.setElements([{ k: 'V', a: 'a', b: 'b', v: p.u, r: 1e-3, key: 'v', node: { a: 'in', b: '0' } }, { k: 'R', a: 'a', b: 'b', r: p.r, key: 'r', node: { a: 'in', b: 'out' } }, { k: 'C', a: 'a', b: 'b', c: p.c, esr: 1e-3, key: 'c', node: { a: 'out', b: '0' } }]);
  for (let i = 0; i < 1000; i++) { c.step(h); t.push(c.time); y.push(c.voltage('out')); }
  const f = t.map((q) => rcCharge(p.u, p.r, p.c, q)), k = y.findIndex((v) => v >= 0.65);
  return { chart: { series: [{ name: 'სიმულაცია', x: t, y, color: SIM }, { name: 'ფორმულა', x: t, y: f, color: FORMULA, dashed: true }], xLabel: 'დრო, s', yLabel: 'ძაბვა კონდენსატორზე, V', yMax: p.u * 1.05, format: (v) => `${v.toFixed(3)} V`, xFormat: (v) => eng(v, 's'), mark: opens ? { y: 0.65, text: 'ტრანზისტორი იხსნება, 0.65 V' } : { y: p.u * (1 - Math.exp(-1)), text: '63%' } },
    rows: [['დროის მუდმივა τ = RC', eng(tau, 's')], ['უდიდესი სხვაობა ფორმულასთან', percent(worst(y, f))], ...(opens ? [['0.65 V-ს მიაღწევს', k > 0 ? eng(t[k], 's') : 'ვერ აღწევს'], ['იგივე ფორმულით', p.u > 0.65 ? eng(rcTimeTo(p.u, p.r, p.c, 0.65), 's') : '–']] as [string, string][] : [['99%-მდე დამუხტვა, 5τ', eng(5 * tau, 's')], ['დენი ჩართვის მომენტში', eng(p.u / p.r, 'A')], ['მუხტი ბოლოს, q = CU', eng(p.c * p.u, 'C')]] as [string, string][])] };
};
const delay = (p: Params) => charge(p, true);
const DelayAnalysis = () => <Analysis title="ანალიზი: კონდენსატორის დამუხტვა" intro="ამ გრაფიკზე მხოლოდ რეზისტორი და კონდენსატორია, ტრანზისტორის გარეშე. შეცვალეთ წინაღობა ან ტევადობა და ნახავთ, როდის მიაღწევს ძაბვა ტრანზისტორის გახსნის ზღვარს." params={[P('u', 'ძაბვა', 'V', 5, 1, 30), P('r', 'წინაღობა', 'Ω', 47000, 10, 1e7), P('c', 'ტევადობა', 'F', 1e-4, 1e-9, 0.1)]} compute={delay} />;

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

const rc = (p: Params) => charge(p);

const rheostat = (p: Params): Result => {
  const x = steps(0, 1, 50), at = (k: number) => solveDC(short(vary(circuits.rheostat, { V1: { voltage: p.u, current: 3 }, R1: { resistance: p.r1 }, RV1: { resistance: p.rv } }, { RV1: k }), 'b11', 'FN11')).part('R1').i['1'], sim = x.map(at), f = x.map((k) => p.u / (p.r1 + k * p.rv));
  return { chart: { series: [{ name: 'სიმულაცია', x: x.map((v) => v * 100), y: sim.map(mA), color: SIM }, { name: 'ფორმულა U/(R1 + RV)', x: x.map((v) => v * 100), y: f.map(mA), color: FORMULA, dashed: true }], xLabel: 'სახელური, %', yLabel: 'დენი, mA', format: (v) => eng(v / 1e3, 'A'), xFormat: (v) => `${v.toFixed(0)}%` },
    rows: [['უდიდესი დენი (სახელური 0%-ზე)', eng(sim[0], 'A')], ['უმცირესი დენი (100%-ზე)', eng(sim[50], 'A')], ['უდიდესი სხვაობა ფორმულასთან', percent(worst(sim, f))]] };
};
/** ამპერმეტრის ნაცვლად სადენი: ანალიზი ხელსაწყოს წინაღობის გარეშე ითვლება. */
const short = (p: Project, a: string, b: string): Project => ({ ...p, jumpers: [...p.jumpers, { uuid: 'short', from: a, to: b, color: '#000000' }] });
const RheostatAnalysis = () => <Analysis title="ანალიზი: დენი სახელურის მიხედვით" intro="სახელურის ტრიალი წინაღობას თანაბრად ცვლის, დენი კი არათანაბრად იცვლება: ის წინაღობის უკუპროპორციულია." params={[P('u', 'ძაბვა', 'V', 5, 0.5, 30), P('r1', 'R1', 'Ω', 100, 10, 1e6), P('rv', 'ცვლადი წინაღობა', 'Ω', 1000, 10, 1e6)]} compute={rheostat} />;

const series = (p: Params): Result => {
  const x = steps(p.r3 / 50, p.r3 * 3, 60), at = (r3: number) => solveDC(vary(circuits.series, { V1: { voltage: p.u, current: 3 }, R1: { resistance: p.r1 }, R2: { resistance: p.r2 }, R3: { resistance: r3 } })), drop = (s: ReturnType<typeof at>, r: string) => { const q = s.part(r); return q.v['1'] - q.v['2']; };
  const all = x.map(at), here = at(p.r3), us = ['R1', 'R2', 'R3'].map((r) => drop(here, r));
  return { chart: { series: (['R1', 'R2', 'R3'] as const).map((r, i) => ({ name: `ძაბვა ${r}-ზე`, x, y: all.map((s) => drop(s, r)), color: [SIM, FORMULA, '#2463b5'][i] })), xLabel: 'R3, Ω', yLabel: 'ძაბვა, V', format: (v) => eng(v, 'V'), xFormat: (v) => eng(v, 'Ω') },
    rows: [['საერთო წინაღობა', eng(p.r1 + p.r2 + p.r3, 'Ω')], ['დენი, ყველგან ერთი', eng(here.part('R1').i['1'], 'A')], ['ძაბვები', us.map((v) => eng(v, 'V')).join(' + ')], ['მათი ჯამი', eng(us[0] + us[1] + us[2], 'V')]] };
};
const SeriesAnalysis = () => <Analysis title="ანალიზი: როგორ ნაწილდება ძაბვა" intro="გავზარდოთ მესამე რეზისტორი. მასზე ძაბვა იზრდება, დანარჩენებზე კი მცირდება, ჯამი ყოველთვის კვების ძაბვის ტოლია." params={[P('u', 'კვების ძაბვა', 'V', 6, 0.5, 30), P('r1', 'R1', 'Ω', 1000, 10, 1e6), P('r2', 'R2', 'Ω', 2000, 10, 1e6), P('r3', 'R3', 'Ω', 3000, 10, 1e6)]} compute={series} />;

const parallel = (p: Params): Result => {
  const x = steps(p.r2 / 20, p.r2 * 4, 80), f = (r2: number) => 1 / (1 / p.r1 + 1 / r2), i1 = p.u / p.r1, i2 = p.u / p.r2;
  return { chart: { series: [{ name: 'საერთო წინაღობა', x, y: x.map(f), color: SIM }], xLabel: 'R2, Ω', yLabel: 'საერთო წინაღობა, Ω', yMax: p.r1 * 1.15, format: (v) => eng(v, 'Ω'), xFormat: (v) => eng(v, 'Ω'), mark: { y: p.r1, text: `R1 = ${eng(p.r1, 'Ω')}` } },
    rows: [['საერთო წინაღობა', eng(f(p.r2), 'Ω')], ['დენი R1-ში', eng(i1, 'A')], ['დენი R2-ში', eng(i2, 'A')], ['სრული დენი', eng(i1 + i2, 'A')]] };
};
const ParallelAnalysis = () => <Analysis title="ანალიზი: საერთო წინაღობა ყოველთვის უმცირესზე ნაკლებია" intro="როგორი დიდიც არ უნდა იყოს R2, ის მაინც დამატებითი გზაა დენისთვის, ამიტომ საერთო წინაღობა R1-ს ვერასოდეს გადააჭარბებს." params={[P('u', 'ძაბვა', 'V', 5, 0.5, 30), P('r1', 'R1', 'Ω', 1000, 1, 1e6), P('r2', 'R2', 'Ω', 2000, 1, 1e6)]} compute={parallel} />;

const sources = (p: Params): Result => {
  const n = p.n, m = p.m, e = n * p.e, r = (n * p.ri) / m, x = steps(0, e / r, 40), i = e / (r + p.load);
  return { chart: { series: [{ name: `${n} მიმდევრობით, ${m} პარალელურად`, x, y: x.map((q) => e - q * r), color: SIM }, { name: 'ერთი ელემენტი', x: steps(0, p.e / p.ri, 40).filter((q) => q <= e / r), y: steps(0, p.e / p.ri, 40).filter((q) => q <= e / r).map((q) => p.e - q * p.ri), color: FORMULA, dashed: true }], xLabel: 'დატვირთვის დენი, A', yLabel: 'ძაბვა მომჭერებზე, V', format: (v) => eng(v, 'V'), xFormat: (v) => eng(v, 'A') },
    rows: [['ძაბვა დატვირთვის გარეშე', eng(e, 'V')], ['საერთო შიდა წინაღობა', eng(r, 'Ω')], [`დენი ${eng(p.load, 'Ω')} დატვირთვაში`, eng(i, 'A')], ['ძაბვა დატვირთვაზე', eng(i * p.load, 'V')], ['მოკლე ჩართვის დენი', eng(e / r, 'A')]] };
};
const pick = (n: number) => Array.from({ length: n }, (_, i) => ({ value: i + 1, label: String(i + 1) }));
const SourcesAnalysis = () => <Analysis title="ანალიზი: რას გვაძლევს რამდენიმე ელემენტი" intro="მიმდევრობით შეერთება ძაბვას ზრდის, პარალელური კი შიდა წინაღობას ამცირებს და დენს ზრდის. დაფერდებული წრფე აჩვენებს, როგორ ეცემა ძაბვა დატვირთვისას." params={[{ ...P('n', 'მიმდევრობით', '', 2, 1, 6), options: pick(6) }, { ...P('m', 'პარალელურად', '', 1, 1, 4), options: pick(4) }, P('e', 'ერთი ელემენტის ძაბვა', 'V', 1.5, 0.5, 12), P('ri', 'ერთი ელემენტის შიდა წინაღობა', 'Ω', 0.2, 0.001, 100), P('load', 'დატვირთვა', 'Ω', 10, 0.1, 1e6)]} compute={sources} />;

const EPS0 = 8.8541878e-12, MU0 = 4e-7 * Math.PI;
export const dielectrics = [{ value: 0, label: 'ჰაერი', k: 1 }, { value: 1, label: 'ქაღალდი', k: 3.5 }, { value: 2, label: 'მინა', k: 5 }, { value: 3, label: 'ალუმინის ოქსიდი', k: 9 }, { value: 4, label: 'კერამიკა (ბარიუმის ტიტანატი)', k: 2000 }];
const plates = (p: Params): Result => {
  const k = dielectrics[p.k].k, c = (d: number) => (EPS0 * k * p.s * 1e-4) / (d * 1e-3), x = steps(p.d / 4, p.d * 4, 100), scale = c(p.d / 4) > 1e-9 ? 1e9 : 1e12;
  return { chart: { series: [{ name: dielectrics[p.k].label, x, y: x.map((d) => c(d) * scale), color: SIM }], xLabel: 'მანძილი, mm', yLabel: `ტევადობა, ${scale === 1e9 ? 'nF' : 'pF'}`, format: (v) => eng(v / scale, 'F'), xFormat: (v) => `${v.toPrecision(3)} mm` },
    rows: [['ტევადობა', eng(c(p.d), 'F')], [`მუხტი ${eng(p.u, 'V')} ძაბვაზე`, eng(c(p.d) * p.u, 'C')], ['ტევადობა ორჯერ მეტ მანძილზე', eng(c(2 * p.d), 'F')]] };
};
const PlatesAnalysis = () => <Analysis title="ანალიზი: რაზეა დამოკიდებული ტევადობა" intro="დიდი ფირფიტები და მათ შორის თხელი შრე ტევადობას ზრდის. ამიტომ კონდენსატორში ფირფიტებს თხელ ზოლებად ხვევენ. დიელექტრიკის მონაცემები მიახლოებითია." params={[{ ...P('k', 'დიელექტრიკი', '', 0, 0, 4), options: dielectrics }, { ...P('s', 'ფართობი, cm²', '', 100, 0.1, 1e4) }, { ...P('d', 'მანძილი, mm', '', 1, 0.001, 100) }, P('u', 'ძაბვა', 'V', 10, 0.1, 1000)]} compute={plates} />;
const ChargeAnalysis = () => <Analysis title="ანალიზი: დამუხტვა დროში" intro="ერთსა და იმავე წრედს ორჯერ ვითვლით, სიმულაციით და ფორმულით. ერთ τ-ში კონდენსატორი დაახლოებით 63%-მდე იმუხტება, ხუთში კი თითქმის სრულად." params={[P('u', 'ძაბვა', 'V', 5, 1, 30), P('r', 'წინაღობა', 'Ω', 47000, 10, 1e7), P('c', 'ტევადობა', 'F', 1e-4, 1e-9, 0.1)]} compute={rc} />;
const capjoin = (p: Params): Result => {
  const x = steps(p.c2 / 40, p.c2 * 3, 80), ser = (c: number) => (p.c1 * c) / (p.c1 + c), q = ser(p.c2) * p.u;
  return { chart: { series: [{ name: 'პარალელურად', x: x.map((v) => v * 1e6), y: x.map((v) => (p.c1 + v) * 1e6), color: SIM }, { name: 'მიმდევრობით', x: x.map((v) => v * 1e6), y: x.map((v) => ser(v) * 1e6), color: FORMULA }], xLabel: 'C2, µF', yLabel: 'საერთო ტევადობა, µF', format: (v) => eng(v / 1e6, 'F'), xFormat: (v) => eng(v / 1e6, 'F') },
    rows: [['პარალელურად', eng(p.c1 + p.c2, 'F')], ['მიმდევრობით', eng(ser(p.c2), 'F')], ['მიმდევრობით: ძაბვა C1-ზე', eng(q / p.c1, 'V')], ['მიმდევრობით: ძაბვა C2-ზე', eng(q / p.c2, 'V')]] };
};
const CapjoinAnalysis = () => <Analysis title="ანალიზი: ორი კონდენსატორი" intro="კონდენსატორების წესი რეზისტორების წესის შებრუნებულია: პარალელურად ტევადობა იკრიბება, მიმდევრობით კი მცირდება." params={[P('u', 'ძაბვა', 'V', 6, 0.1, 500), P('c1', 'C1', 'F', 1e-4, 1e-9, 0.1), P('c2', 'C2', 'F', 2e-4, 1e-9, 0.1)]} compute={capjoin} />;

const wireField = (p: Params): Result => {
  const b = (cm: number) => (MU0 * p.i) / (2 * Math.PI * cm * 0.01), x = steps(p.r / 5, p.r * 4, 120);
  return { chart: { series: [{ name: 'მაგნიტური ინდუქცია', x, y: x.map((q) => b(q) * 1e6), color: SIM }], xLabel: 'მანძილი სადენიდან, cm', yLabel: 'B, µT', format: (v) => eng(v / 1e6, 'T'), xFormat: (v) => `${v.toPrecision(3)} cm`, mark: { y: 50, text: 'დედამიწის ველი, დაახლოებით 50 µT' } },
    rows: [['ინდუქცია ამ მანძილზე', eng(b(p.r), 'T')], ['დედამიწის ველთან შედარებით', `${Number(((b(p.r) / 5e-5) * 100).toPrecision(2))}%`]] };
};
const FieldAnalysis = () => <Analysis title="ანალიზი: სწორი სადენის ველი" intro="ველი დენის პროპორციულია და სადენიდან დაშორებისას სუსტდება. შევადაროთ ის დედამიწის ველს, რომელიც კომპასს აბრუნებს." params={[P('i', 'დენი', 'A', 5, 0.001, 1000), { ...P('r', 'მანძილი, cm', '', 2, 0.1, 100) }]} compute={wireField} />;

const coil = (p: Params): Result => {
  const l = (MU0 * p.mu * p.n ** 2 * Math.PI * (p.d * 0.01) ** 2) / 4 / (p.l * 0.01), tau = l / p.r, h = tau / 200, c = new Circuit(), t = [0], y = [0];
  c.setElements([{ k: 'V', a: 'a', b: 'b', v: p.u, r: 1e-6, key: 'v', node: { a: 'in', b: '0' } }, { k: 'L', a: 'a', b: 'b', l, dcr: p.r, key: 'l', node: { a: 'in', b: '0' } }]);
  for (let i = 0; i < 1000; i++) { c.step(h); t.push(c.time); y.push(c.current('l')[0]); }
  const f = t.map((q) => rlCurrent(p.u, p.r, l, q)), unit = tau < 1e-3 ? 1e6 : tau < 1 ? 1e3 : 1;
  return { chart: { series: [{ name: 'სიმულაცია', x: t.map((q) => q * unit), y: y.map(mA), color: SIM }, { name: 'ფორმულა', x: t.map((q) => q * unit), y: f.map(mA), color: FORMULA, dashed: true }], xLabel: `დრო, ${unit === 1e6 ? 'µs' : unit === 1e3 ? 'ms' : 's'}`, yLabel: 'დენი კოჭაში, mA', yMax: (p.u / p.r) * 1050, format: (v) => eng(v / 1e3, 'A'), xFormat: (v) => eng(v / unit, 's'), mark: { y: (p.u / p.r) * 1000 * (1 - Math.exp(-1)), text: '63%' } },
    rows: [['ინდუქტივობა', eng(l, 'H')], ['დროის მუდმივა τ = L/R', eng(tau, 's')], ['დენი ბოლოს, U/R', eng(p.u / p.r, 'A')], ['შენახული ენერგია', eng((l * (p.u / p.r) ** 2) / 2, 'J')], ['უდიდესი სხვაობა ფორმულასთან', percent(worst(y, f))]] };
};
export const cores = [{ value: 1, label: 'ჰაერი' }, { value: 200, label: 'რკინა, დაახლოებით 200' }, { value: 2000, label: 'ფერიტი, დაახლოებით 2000' }];
const CoilAnalysis = () => <Analysis title="ანალიზი: კოჭა და მისი დენი" intro="ჯერ კოჭის ზომებიდან ინდუქტივობას ვითვლით, შემდეგ კი ვუყურებთ, როგორ იზრდება დენი ძაბვის მიწოდების შემდეგ. ფორმულა გრძელი, თანაბრად დახვეული კოჭისთვისაა." params={[{ ...P('mu', 'გულარი', '', 1, 1, 2000), options: cores }, P('n', 'ხვიათა რიცხვი', '', 500, 1, 1e5), { ...P('l', 'სიგრძე, cm', '', 5, 0.1, 100) }, { ...P('d', 'დიამეტრი, cm', '', 1, 0.05, 50) }, P('u', 'ძაბვა', 'V', 5, 0.1, 100), P('r', 'წინაღობა', 'Ω', 10, 0.01, 1e5)]} compute={coil} />;

const relayCurve = (p: Params): Result => {
  const top = p.v * 1.2, up = steps(0, top, 60), base = vary(circuits.relay, { K1: { voltage: p.v, resistance: p.r } }, { SW1: 1 }), at = (u: number) => vary(base, { V1: { voltage: u, current: 3 } });
  const sim = new Simulation(at(0)), id = base.parts.find((q) => q.def === 'relay')!.uuid, run = (u: number) => { sim.update(at(u)); for (let i = 0; i < 25; i++) sim.tick(1e-3); return sim.relay(id); };
  const on = up.map(run), off = [...up].reverse().map(run).reverse(), first = up.find((_, i) => on[i]), last = up.find((_, i) => off[i]);
  return { chart: { series: [{ name: 'ძაბვის ზრდისას', x: up, y: on, color: SIM }, { name: 'ძაბვის შემცირებისას', x: up, y: off.map((v) => v * 0.97), color: FORMULA, dashed: true }], xLabel: 'ძაბვა კოჭაზე, V', yLabel: 'კონტაქტი: 1 შეკრულია, 0 გახსნილი', yMax: 1.15, format: (v) => (v > 0.5 ? 'შეკრული' : 'გახსნილი'), xFormat: (v) => eng(v, 'V') },
    rows: [['ირთვება', first === undefined ? '–' : `დაახლოებით ${eng(first, 'V')}-ზე`], ['ითიშება', last === undefined ? '–' : `${eng(last, 'V')}-ზე დაბლა`], ['კოჭის დენი ნომინალურ ძაბვაზე', eng(p.v / p.r, 'A')], ['კოჭის სიმძლავრე', eng(p.v ** 2 / p.r, 'W')]] };
};
const RelayAnalysis = () => <Analysis title="ანალიზი: როდის ირთვება და როდის ითიშება" intro="ჯერ ძაბვას ნელ-ნელა ვზრდით, შემდეგ ვამცირებთ. რელე ერთ ძაბვაზე ირთვება და გაცილებით დაბალზე ითიშება: მიზიდულ კონტაქტს გულართან მცირე დაშორება აქვს და მის შესაკავებლად სუსტი ველიც კმარა." params={[P('v', 'ნომინალური ძაბვა', 'V', 5, 3, 48), P('r', 'კოჭის წინაღობა', 'Ω', 167, 10, 20000)]} compute={relayCurve} />;

export const shapes = [{ value: 0, label: 'სინუსოიდური' }, { value: 1, label: 'მართკუთხა' }, { value: 2, label: 'სამკუთხა' }];
const acWave = (p: Params): Result => {
  const T = 1 / p.f, w = { shape: p.shape, f: p.f, amp: p.a, duty: 0.5 }, x = steps(0, 2.5 * T, 1000), y = x.map((t) => waveAt(w, t)), unit = T < 1e-3 ? 1e6 : T < 1 ? 1e3 : 1;
  const one = steps(0, T, 4000).slice(0, -1).map((t) => waveAt(w, t)), rms = Math.sqrt(one.reduce((s, v) => s + v * v, 0) / one.length);
  return { chart: { series: [{ name: 'ძაბვა', x: x.map((t) => t * unit), y, color: SIM }], xLabel: `დრო, ${unit === 1e6 ? 'µs' : unit === 1e3 ? 'ms' : 's'}`, yLabel: 'ძაბვა, V', yMin: -p.a * 1.15, yMax: p.a * 1.15, format: (v) => eng(v, 'V'), xFormat: (v) => eng(v / unit, 's'), mark: { y: rms, text: 'მოქმედი მნიშვნელობა' } },
    rows: [['პერიოდი T = 1/f', eng(T, 's')], ['ამპლიტუდა', eng(p.a, 'V')], ['მოქმედი მნიშვნელობა (RMS)', eng(rms, 'V')], ['საშუალო მნიშვნელობა', '0 V']] };
};
const AcAnalysis = () => <Analysis title="ანალიზი: სიხშირე, პერიოდი და ამპლიტუდა" intro="შევცვალოთ სიხშირე და დავაკვირდეთ პერიოდს. ერთი და იგივე ამპლიტუდისას სხვადასხვა ფორმის ძაბვას სხვადასხვა მოქმედი მნიშვნელობა აქვს." params={[{ ...P('shape', 'ფორმა', '', 0, 0, 2), options: shapes }, P('f', 'სიხშირე', 'Hz', 50, 0.01, 1e6), P('a', 'ამპლიტუდა', 'V', 5, 0.01, 400)]} compute={acWave} />;

const filter = (p: Params): Result => {
  const fc = 1 / (2 * Math.PI * p.r * p.c), n = 25, x = Array.from({ length: n }, (_, i) => fc * 10 ** ((i / (n - 1)) * 4 - 2)), low = p.type === 0;
  // ყოველ სიხშირეზე გარდამავალი პროცესის დასრულებას ველოდებით და ბოლო ორ პერიოდს ვზომავთ
  const gain = (f: number) => {
    const c = new Circuit(), N = 64, h = 1 / (N * f), wait = Math.ceil((6 * p.r * p.c) / h / N) * N, two = low ? ['out', '0'] : ['in', 'out'];
    c.setElements([{ k: 'V', a: 'a', b: 'b', v: 0, r: 1e-3, wave: { shape: 0, f, amp: 1, duty: 0.5 }, key: 'v', node: { a: 'in', b: '0' } }, { k: 'R', a: 'a', b: 'b', r: p.r, key: 'r', node: low ? { a: 'in', b: 'out' } : { a: 'out', b: '0' } }, { k: 'C', a: 'a', b: 'b', c: p.c, esr: 1e-6, key: 'c', node: { a: two[0], b: two[1] } }]);
    let s = 0, q = 0; for (let i = 0; i < wait + 2 * N; i++) { c.step(h); if (i >= wait) { const a = 2 * Math.PI * f * c.time, v = c.voltage('out'); s += v * Math.sin(a); q += v * Math.cos(a); } }
    return Math.hypot(s, q) / N;
  };
  const f = (v: number) => (low ? 1 : v / fc) / Math.hypot(1, v / fc), sim = x.map(gain), form = x.map(f);
  return { chart: { series: [{ name: 'სიმულაცია', x, y: sim.map((v) => v * 100), color: SIM }, { name: 'ფორმულა', x, y: form.map((v) => v * 100), color: FORMULA, dashed: true }], xLog: true, xLabel: 'სიხშირე, Hz', yLabel: 'გამოსავალი, შესასვლელის %', yMax: 108, format: (v) => `${v.toFixed(1)}%`, xFormat: (v) => eng(v, 'Hz'), mark: { y: 70.7, text: '70.7%' } },
    rows: [['ზღვრული სიხშირე', eng(fc, 'Hz')], ['ათჯერ დაბალ სიხშირეზე', `${(f(fc / 10) * 100).toFixed(1)}%`], ['ათჯერ მაღალ სიხშირეზე', `${(f(fc * 10) * 100).toFixed(1)}%`], ['უდიდესი სხვაობა ფორმულასთან', percent(worst(sim, form))]] };
};
const FilterAnalysis = () => <Analysis title="ანალიზი: რომელ სიხშირეს ატარებს ფილტრი" intro="ყოველ სიხშირეზე წრედს ცალკე ვითვლით და გამოსავალ ძაბვას შესასვლელს ვადარებთ. ზღვრულ სიხშირეზე გამოსავალი შესასვლელის დაახლოებით 71%-ია." params={[{ ...P('type', 'ფილტრი', '', 0, 0, 1), options: [{ value: 0, label: 'დაბალი სიხშირის გამტარი' }, { value: 1, label: 'მაღალი სიხშირის გამტარი' }] }, P('r', 'წინაღობა', 'Ω', 1000, 1, 1e7), P('c', 'ტევადობა', 'F', 1e-6, 1e-12, 1e-2)]} compute={filter} />;

const photo = (p: Params): Result => {
  const x = Array.from({ length: 61 }, (_, i) => 10 ** (i / 15)), at = (lux: number) => { const q = solveDC(vary(circuits.photo, { V1: { voltage: 5, current: 3 }, R1: { resistance: p.r } }, { R2: Math.log10(lux) })).part('R2'); return { u: q.v['1'] - q.v['2'], r: (q.v['1'] - q.v['2']) / q.i['1'] }; };
  return { chart: { series: [{ name: 'ძაბვა ფოტორეზისტორზე', x, y: x.map((l) => at(l).u), color: SIM }], xLog: true, xLabel: 'განათება, lx', yLabel: 'ძაბვა, V', yMax: 5.4, format: (v) => eng(v, 'V'), xFormat: (v) => eng(v, 'lx') },
    rows: [['წინაღობა 1 lx-ზე (სანთელი 1 მეტრზე)', eng(at(1).r, 'Ω')], ['წინაღობა 300 lx-ზე (განათებული ოთახი)', eng(at(300).r, 'Ω')], ['წინაღობა 10 000 lx-ზე (დღის სინათლე)', eng(at(10000).r, 'Ω')]] };
};
const PhotoAnalysis = () => <Analysis title="ანალიზი: განათებიდან ძაბვამდე" intro="ფოტორეზისტორი ძაბვის გამყოფის ნაწილია, ამიტომ განათების ცვლილება ძაბვის ცვლილებად იქცევა. R1 ირჩევს, რომელ განათებაზე იქნება წრედი ყველაზე მგრძნობიარე." params={[P('r', 'R1', 'Ω', 10000, 100, 1e7)]} compute={photo} />;

const diodeCurve = (p: Params): Result => {
  const run = (u: number) => { const q = solveDC(vary(short(circuits.diode, 'c13', 'FN12'), { V1: { voltage: u, current: 3 }, R1: { resistance: p.r } })).part('D1'); return [q.v.A - q.v.K, q.i.A]; };
  const top = Math.max(1, p.u), pts = steps(0, 4 * top, 120).map(run), here = run(p.u), lim = (p.u / p.r) * 1.15, x = pts.map((q) => q[0]), line = steps(0, 1, 40);
  return { chart: { series: [{ name: 'დიოდი', x: [...x.filter((_, i) => !i || x[i] > x[i - 1] + 1e-9), 1], y: [...pts.filter((_, i) => !i || x[i] > x[i - 1] + 1e-9).map((q) => mA(q[1])), mA(pts[120][1])], color: SIM }, { name: 'რეზისტორი: (U − UD)/R1', x: line, y: line.map((v) => mA(Math.max(0, p.u - v) / p.r)), color: FORMULA, dashed: true }], xLabel: 'ძაბვა დიოდზე, V', yLabel: 'დენი, mA', yMax: mA(lim), format: (v) => eng(v / 1e3, 'A'), xFormat: (v) => eng(v, 'V') },
    rows: [['ძაბვა დიოდზე', eng(here[0], 'V')], ['დენი', eng(here[1], 'A')], ['დიოდი ითბობს', eng(here[0] * here[1], 'W')], ['დენი უკუ ჩართვისას', 'თითქმის ნული']] };
};
const DiodeAnalysis = () => <Analysis title="ანალიზი: დიოდის მახასიათებელი" intro="მრუდი აჩვენებს, რა დენს ატარებს დიოდი სხვადასხვა ძაბვაზე, წყვეტილი წრფე კი იმას, რას უშვებს რეზისტორი. წრედი იმ წერტილში მუშაობს, სადაც ისინი იკვეთება." params={[P('u', 'კვების ძაბვა', 'V', 5, 0.8, 30), P('r', 'R1', 'Ω', 330, 50, 1e5)]} compute={diodeCurve} />;

const rectifier = (p: Params): Result => {
  const q = vary(circuits.rectifier, { G1: { frequency: p.f, amplitude: p.a }, C1: { capacitance: p.c, vMax: 500 }, R1: { resistance: p.r, power: 50 } }), sim = new Simulation(q), con = connections(q), id = (r: string) => q.parts.find((x) => x.ref === r)!.uuid, inN = con.netOfPin(id('G1'), '+'), outN = con.netOfPin(id('C1'), '+'), gnd = nodeName(con.netOfPin(id('G1'), '-'));
  const h = 1 / (200 * p.f), t: number[] = [], a: number[] = [], b: number[] = []; for (let i = 0; i < 800; i++) { sim.tick(h); t.push(sim.circuit.time * 1e3); a.push(sim.circuit.voltage(nodeName(inN)) - sim.circuit.voltage(gnd)); b.push(sim.circuit.voltage(nodeName(outN)) - sim.circuit.voltage(gnd)); }
  const last = b.slice(-200), hi = Math.max(...last), lo = Math.min(...last);
  return { chart: { series: [{ name: 'შესასვლელი', x: t, y: a, color: '#9aa8a2' }, { name: 'გამოსავალი', x: t, y: b, color: SIM }], xLabel: 'დრო, ms', yLabel: 'ძაბვა, V', yMin: -p.a * 1.1, yMax: p.a * 1.1, format: (v) => eng(v, 'V'), xFormat: (v) => `${v.toFixed(1)} ms` },
    rows: [['გამოსავალი ძაბვა, საშუალოდ', eng(last.reduce((s, v) => s + v, 0) / 200, 'V')], ['პულსაცია', eng(hi - lo, 'V')], ['დაკლება ამპლიტუდასთან', eng(p.a - hi, 'V')]] };
};
const RectifierAnalysis = () => <Analysis title="ანალიზი: რას ასწორებს კონდენსატორი" intro="შეამცირეთ ტევადობა 100 nF-მდე და დარჩება მხოლოდ ტალღის დადებითი ნახევრები. დიდი ტევადობა მათ შორის ძაბვას ინარჩუნებს." params={[P('f', 'სიხშირე', 'Hz', 50, 10, 10000), P('a', 'ამპლიტუდა', 'V', 10, 1, 10), P('c', 'ტევადობა', 'F', 1e-4, 1e-9, 1e-2), P('r', 'დატვირთვა', 'Ω', 1000, 50, 1e6)]} compute={rectifier} />;

const thermistor = (p: Params): Result => {
  const x = steps(-20, 120, 70), at = (t: number) => { const q = solveDC(vary(circuits.thermistor, { V1: { voltage: 5, current: 3 }, R1: { resistance: p.r }, TH1: { r25: p.r25, beta: p.b } }, { TH1: t })).part('TH1'); return q.v['1'] - q.v['2']; };
  const y = x.map(at), slope = (t: number) => (at(t) - at(t + 1)) * 1e3, best = x.reduce((a, t) => (slope(t) > slope(a) ? t : a), 0);
  return { chart: { series: [{ name: 'ძაბვა თერმისტორზე', x, y, color: SIM }], xLabel: 'ტემპერატურა, °C', yLabel: 'ძაბვა, V', yMax: 5.4, format: (v) => eng(v, 'V'), xFormat: (v) => `${v.toFixed(0)} °C` },
    rows: [['ცვლილება ერთ გრადუსზე, 25 °C-თან', `${slope(25).toFixed(0)} mV`], ['ყველაზე მგრძნობიარეა', `${Math.round(best)} °C-თან`], ['ცვლილება ერთ გრადუსზე იქ', `${slope(best).toFixed(0)} mV`]] };
};
const ThermistorAnalysis = () => <Analysis title="ანალიზი: ტემპერატურიდან ძაბვამდე" intro="მრუდი ყველგან ერთნაირად ციცაბო არ არის. R1 ირჩევს, რომელ ტემპერატურაზე იქნება ერთი გრადუსის ცვლილება ყველაზე შესამჩნევი." params={[P('r', 'R1', 'Ω', 10000, 100, 1e6), P('r25', 'წინაღობა 25 °C-ზე', 'Ω', 10000, 100, 1e6), P('b', 'მუდმივა B', 'K', 3950, 1500, 6000)]} compute={thermistor} />;
const gainCurve = (p: Params): Result => {
  const base = short(short({ ...circuits.transistor, parts: circuits.transistor.parts.filter((q) => q.ref !== 'RV1'), jumpers: circuits.transistor.jumpers.filter((j) => j.to === 'FN10') }, 'FP6', 'a7'), 'c15', 'c13'), at = (r1: number) => { const s = solveDC(vary(base, { V1: { voltage: p.u, current: 3 }, R1: { resistance: r1 }, Q1: { beta: p.b }, R2: { resistance: p.r2 } })).part('Q1'); return [s.i.B, s.i.C, s.v.C - s.v.E]; };
  const max = (p.u - 2) / p.r2, ib = steps(0.02, 2.2, 70).map((k) => (k * max) / p.b), pts = ib.map((i) => at((p.u - 0.7) / i)), here = at(p.r1);
  return { chart: { series: [{ name: 'კოლექტორის დენი', x: pts.map((q) => q[0] * 1e6), y: pts.map((q) => mA(q[1])), color: SIM }, { name: 'ფორმულა β · IB', x: pts.map((q) => q[0] * 1e6), y: pts.map((q) => mA(q[0] * p.b)), color: FORMULA, dashed: true }], xLabel: 'ბაზის დენი, µA', yLabel: 'კოლექტორის დენი, mA', yMax: mA(max) * 1.5, format: (v) => eng(v / 1e3, 'A'), xFormat: (v) => eng(v / 1e6, 'A') },
    rows: [[`ბაზის დენი, R1 = ${eng(p.r1, 'Ω')}`, eng(here[0], 'A')], ['კოლექტორის დენი', eng(here[1], 'A')], ['ძაბვა კოლექტორსა და ემიტერს შორის', eng(here[2], 'V')], ['რეჟიმი', here[2] < 0.3 ? 'ბოლომდე ღიაა (ჩამრთველი)' : here[1] < 1e-6 ? 'ჩაკეტილია' : 'აძლიერებს']] };
};
const TransistorAnalysis = () => <Analysis title="ანალიზი: რამდენად აძლიერებს ტრანზისტორი" intro="სანამ ბაზის დენი მცირეა, კოლექტორის დენი მას β-ჯერ აჭარბებს. შემდეგ დენს უკვე R2 და შუქდიოდი ზღუდავს და მრუდი ჰორიზონტალური ხდება: ტრანზისტორი ბოლომდე გაიხსნა." params={[P('u', 'კვების ძაბვა', 'V', 5, 3, 24), P('b', 'გაძლიერება β', '', 200, 10, 800), P('r1', 'R1 ბაზასთან', 'Ω', 100000, 1000, 1e7), P('r2', 'R2 კოლექტორთან', 'Ω', 220, 50, 1e5)]} compute={gainCurve} />;

export const analyses: Record<string, (() => ReactElement) | undefined> = {
  charge: CoulombAnalysis, voltage: BatteryAnalysis, current: DriftAnalysis, resistance: WireAnalysis, ohm: OhmAnalysis,
  rheostat: RheostatAnalysis, series: SeriesAnalysis, divider: DividerAnalysis, parallel: ParallelAnalysis, sources: SourcesAnalysis, capacitor: PlatesAnalysis, rc: ChargeAnalysis, capjoin: CapjoinAnalysis,
  fieldcurrent: FieldAnalysis, coil: CoilAnalysis, relay: RelayAnalysis, ac: AcAnalysis, filter: FilterAnalysis, photo: PhotoAnalysis, thermistor: ThermistorAnalysis, diode: DiodeAnalysis, rectifier: RectifierAnalysis, led: LedAnalysis, transistor: TransistorAnalysis, delay: DelayAnalysis, night: NightAnalysis, blinker: BlinkAnalysis,
};
/** ტესტისთვის: ყველა გამოთვლა საწყისი მნიშვნელობებით. */
export const computeAll = () => ({ coulomb: coulomb({ q1: 1e-6, q2: 1e-6, r: 0.1 }), battery: battery({ q: 2, i: 0.1, u: 3.7 }), drift: drift({ i: 1, s: 1 }), wire: resistance({ m: 1, l: 10, s: 0.5 }), ohm: ohm({ r: 1000 }), led: led({ u: 5, r: 330, color: 0 }), divider: divider({ u: 5, r1: 1000, r2: 2000 }), charge: delay({ u: 5, r: 47000, c: 1e-4 }), night: night({ r2: 10000 }), blink: blink({ c1: 1e-4, c2: 1e-4, r: 10000 }),
  rheostat: rheostat({ u: 5, r1: 100, rv: 1000 }), series: series({ u: 6, r1: 1000, r2: 2000, r3: 3000 }), parallel: parallel({ u: 5, r1: 1000, r2: 2000 }), sources: sources({ n: 2, m: 1, e: 1.5, ri: 0.2, load: 10 }), plates: plates({ k: 0, s: 100, d: 1, u: 10 }), rc: rc({ u: 5, r: 47000, c: 1e-4 }), capjoin: capjoin({ u: 6, c1: 1e-4, c2: 2e-4 }),
  field: wireField({ i: 5, r: 2 }), coil: coil({ mu: 1, n: 500, l: 5, d: 1, u: 5, r: 10 }), relay: relayCurve({ v: 5, r: 167 }), ac: acWave({ shape: 0, f: 50, a: 5 }), low: filter({ type: 0, r: 1000, c: 1e-6 }), high: filter({ type: 1, r: 1000, c: 1e-6 }), thermistor: thermistor({ r: 10000, r25: 10000, b: 3950 }), photo: photo({ r: 10000 }), diode: diodeCurve({ u: 5, r: 330 }), rectifier: rectifier({ f: 50, a: 10, c: 1e-4, r: 1000 }), transistor: gainCurve({ u: 5, b: 200, r1: 100000, r2: 220 }) });
