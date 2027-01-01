import type { ReactElement } from 'react';
import { nodeName } from '../engine/build';
import { Circuit, waveAt } from '../engine/circuit';
import { rcCharge, rcTimeTo, rlCurrent } from '../engine/reference';
import { Simulation, solveDC } from '../engine/simulation';
import { connections } from '../model/connect';
import { eng, ledColors } from '../model/library';
import { solveLoops } from './FigPhysics';
import type { Params, Project } from '../model/types';
import { Analysis, FORMULA, P, percent, SIM, steps, type Result } from './AnalysisKit';
import * as more from './AnalysisMore';
import { cutoffs, dutySpectrum, lcRead, spreadLine, timerRun } from './AnalysisPro';
import { circuits } from './circuits';
import { bounce } from './FigDevice';
import { bodyR } from './FigStatic';

type Elements = Parameters<Circuit['setElements']>[0];
const vary = (p: Project, change: Record<string, Params>, control: Record<string, number> = {}): Project => ({ ...p, instruments: [], parts: p.parts.map((q) => ({ ...q, params: { ...q.params, ...change[q.ref] }, control: control[q.ref] ?? q.control })) });
const worst = (a: number[], b: number[]) => (Math.max(...a.map((v, i) => Math.abs(v - b[i]))) / Math.max(...b.map(Math.abs), 1e-12)) * 100;
const power = (v: number) => v.toExponential(2).replace(/e\+?(-?\d+)$/, (_, e: string) => ` · 10${[...e].map((d) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+d] ?? '⁻').join('')}`);
const mA = (v: number) => v * 1e3;
const fieldShape = (p: Params): Result => {
  const f = [(r: number) => (K * p.q) / (r * r), (r: number) => (2 * K * p.q) / (p.l * r), () => (2 * Math.PI * K * p.q) / (p.l * p.l)][p.k], x = steps(p.r / 5, p.r * 3, 160);
  return { chart: { series: [{ name: 'დაძაბულობა', x: x.map((r) => r * 100), y: x.map((r) => f(r) / 1e3), color: SIM }], xLabel: 'მანძილი, cm', yLabel: 'E, kV/m', yMin: 0, format: (v) => eng(v * 1e3, 'V/m'), xFormat: (v) => `${v.toFixed(1)} cm` },
    rows: [[`დაძაბულობა ${eng(p.r, 'm')} მანძილზე`, eng(f(p.r), 'V/m')], ['დაძაბულობა ორჯერ მეტ მანძილზე', eng(f(2 * p.r), 'V/m')], ['რამდენჯერ შემცირდა', (f(p.r) / f(2 * p.r)).toFixed(0)], ['ჰაერი ირღვევა', f(p.r) > 3e6 ? 'დიახ, E > 3 MV/m' : 'არა']] };
};
const GaussAnalysis = () => <Analysis title="ანალიზი: როგორ სუსტდება სხვადასხვა ფორმის სხეულის ველი?" intro="ერთი და იგივე მუხტი ჯერ წერტილში მოათავსე, შემდეგ სადენზე გაანაწილე, ხოლო ბოლოს კვადრატულ სიბრტყეზე. მანძილის გაორმაგებისას დაძაბულობა პირველ შემთხვევაში ოთხჯერ მცირდება, მეორეში ორჯერ, ხოლო მესამეში არ იცვლება. სადენისა და სიბრტყის ფორმულები მაშინ არის ზუსტი, როდესაც მათი ზომა მანძილზე გაცილებით დიდია." params={[{ ...P('k', 'სხეული', '', 0, 0, 2), options: [{ value: 0, label: 'წერტილი' }, { value: 1, label: 'სადენი' }, { value: 2, label: 'სიბრტყე' }] }, P('q', 'მუხტი', 'C', 1e-8, 1e-12, 1e-3), P('l', 'სადენის სიგრძე ან სიბრტყის გვერდი', 'm', 1, 0.01, 100), P('r', 'მანძილი', 'm', 0.05, 1e-3, 10)]} compute={fieldShape} />;
const workSum = (p: Params): Result => {
  // მუშაობა r₁-დან r₂-მდე: ყოველ მონაკვეთზე ძალას მუდმივად ვთვლით და პატარა მუშაობებს ვკრებთ
  const c = K * p.q1 * p.q2, d = (p.b - p.a) / p.n, x = [p.a], y = [0]; for (let i = 0, A = 0; i < p.n; i++) { const r = p.a + (i + 0.5) * d; A += (c / (r * r)) * d; x.push(p.a + (i + 1) * d); y.push(A); }
  const exact = (r: number) => c * (1 / p.a - 1 / r), fine = steps(p.a, p.b, 120), A = y[y.length - 1], T = exact(p.b);
  return { chart: { series: [{ name: `შეკრება, ${p.n} მონაკვეთი`, x: x.map((r) => r * 100), y: y.map((v) => v * 1e3), color: SIM }, { name: 'ფორმულა', x: fine.map((r) => r * 100), y: fine.map((r) => exact(r) * 1e3), color: FORMULA, dashed: true }], xLabel: 'მანძილი, cm', yLabel: 'მუშაობა, mJ', format: (v) => eng(v / 1e3, 'J'), xFormat: (v) => `${v.toFixed(1)} cm` },
    rows: [['შეკრებით მიღებული მუშაობა', eng(A, 'J')], ['ფორმულით მიღებული მუშაობა', eng(T, 'J')], ['სხვაობა', percent(Math.abs((A - T) / T) * 100)]] };
};
const WorkAnalysis = () => <Analysis title="ანალიზი: გამოვთვალოთ მუშაობა მცირე ნაბიჯებით" intro="გზა მცირე მონაკვეთებად არის დაყოფილი. თითოეულზე ძალა უცვლელად ითვლება და შესრულებული მუშაობები იკრიბება. მონაკვეთების რაოდენობა გაზარდე და დარწმუნდი, რომ ჯამი ფორმულით მიღებულ შედეგს უახლოვდება." params={[P('q1', 'მუხტი q₁', 'C', 1e-6, 1e-9, 1e-3), P('q2', 'მუხტი q₂', 'C', 1e-6, 1e-9, 1e-3), P('a', 'საწყისი მანძილი', 'm', 0.05, 1e-3, 10), P('b', 'საბოლოო მანძილი', 'm', 0.3, 2e-3, 100), { ...P('n', 'მონაკვეთები', '', 4, 1, 100), options: [1, 2, 4, 10, 30, 100].map((v) => ({ value: v, label: String(v) })) }]} compute={workSum} />;
const phiCurve = (p: Params): Result => {
  const x = steps(p.r / 4, p.r * 4, 160), u = (r: number) => (K * p.q) / r, e = (r: number) => (K * p.q) / (r * r), u0 = u(p.r / 4), e0 = e(p.r / 4);
  return { chart: { series: [{ name: 'პოტენციალი', x: x.map((r) => r * 100), y: x.map((r) => (u(r) / u0) * 100), color: SIM }, { name: 'დაძაბულობა', x: x.map((r) => r * 100), y: x.map((r) => (e(r) / e0) * 100), color: FORMULA }], xLabel: 'მანძილი, cm', yLabel: 'საწყისი მნიშვნელობის %', yMin: 0, yMax: 105, format: (v) => `${v.toFixed(1)}%`, xFormat: (v) => `${v.toFixed(1)} cm` },
    rows: [[`პოტენციალი ${eng(p.r, 'm')} მანძილზე`, eng(u(p.r), 'V')], ['დაძაბულობა იმავე წერტილში', eng(e(p.r), 'V/m')], ['პოტენციალთა სხვაობა r-სა და 2r-ს შორის', eng(u(p.r) - u(2 * p.r), 'V')], ['ელექტრონის მიერ შეძენილი ენერგია', eng(u(p.r) - u(2 * p.r), 'eV')]] };
};
const PotentialAnalysis = () => <Analysis title="ანალიზი: რომელი მცირდება უფრო სწრაფად, პოტენციალი თუ დაძაბულობა?" intro="წერტილოვანი მუხტის პოტენციალი მანძილის უკუპროპორციულია, ხოლო დაძაბულობა მანძილის კვადრატის. ამიტომ მუხტისგან დაშორებისას დაძაბულობა უფრო სწრაფად მცირდება." params={[P('q', 'მუხტი', 'C', 1e-9, 1e-12, 1e-3), P('r', 'მანძილი', 'm', 0.1, 1e-3, 10)]} compute={phiCurve} />;
const twoSources = (p: Params): Result => {
  const x = steps(0, Math.max(p.e1, p.e2) * 1.6, 60), at = (e: number) => solveLoops(p.e1, e, p.r1, p.r2, p.r3), here = at(p.e2), zero = (p.e1 * p.r3) / (p.r1 + p.r3);
  return { chart: { series: [{ name: 'I₁', x, y: x.map((e) => mA(at(e).i1)), color: FORMULA }, { name: 'I₂', x, y: x.map((e) => mA(at(e).i2)), color: '#7a3f98' }, { name: 'I₃', x, y: x.map((e) => mA(at(e).i3)), color: SIM }], xLabel: 'მეორე წყაროს ძაბვა, V', yLabel: 'დენი, mA', format: (v) => eng(v / 1e3, 'A'), xFormat: (v) => eng(v, 'V') },
    rows: [['I₁', eng(here.i1, 'A')], ['I₂', eng(here.i2, 'A')], ['I₃ = I₁ + I₂', eng(here.i3, 'A')], ['კვანძის ძაბვა', eng(here.u, 'V')], ['მეორე წყაროს დენი ნულია, თუ მისი ძაბვაა', eng(zero, 'V')]] };
};
const KirchhoffAnalysis = () => <Analysis title="ანალიზი: რომელი წყარო კვებავს დატვირთვას?" intro="მეორე წყაროს ძაბვა გაზარდე. სანამ ის კვანძის ძაბვაზე ნაკლებია, I₂ უარყოფითია და მეორე წყარო ენერგიას იღებს. შემდეგ დატვირთვის კვებას ის თავად იწყებს, ხოლო პირველი წყაროს დენი მცირდება." params={[P('e1', 'პირველი წყარო', 'V', 5, 0, 100), P('e2', 'მეორე წყარო', 'V', 3, 0, 100), P('r1', 'R₁', 'Ω', 1000, 0.01, 1e7), P('r2', 'R₂', 'Ω', 1000, 0.01, 1e7), P('r3', 'R₃', 'Ω', 2000, 0.01, 1e7)]} compute={twoSources} />;

const E = 1.602176634e-19, K = 8.9875517923e9;
const coulomb = (p: Params): Result => {
  const x = steps(p.r / 4, p.r * 3, 150), f = (r: number) => (K * p.q1 * p.q2) / (r * r);
  return { chart: { series: [{ name: 'ძალა', x: x.map((v) => v * 100), y: x.map(f), color: SIM }], xLabel: 'მანძილი, cm', yLabel: 'ძალა, N', format: (v) => eng(v, 'N'), xFormat: (v) => `${v.toFixed(1)} cm` },
    rows: [[`ძალა ${eng(p.r, 'm')} მანძილზე`, eng(f(p.r), 'N')], ['ძალა ორჯერ მეტ მანძილზე', `${eng(f(2 * p.r), 'N')} (ოთხჯერ ნაკლები)`], ['ელექტრონების რიცხვი q₁ მუხტში', power(p.q1 / E)]] };
};
export const CoulombAnalysis = () => <Analysis title="ანალიზი: როგორ იცვლება ძალა მანძილის მიხედვით?" intro="მუხტები ან მანძილი შეცვალე და მრუდს დააკვირდი. რადგან ფორმულის მნიშვნელში მანძილის კვადრატია, მანძილის შემცირებისას ძალა ძალიან სწრაფად იზრდება." params={[P('q1', 'მუხტი q₁', 'C', 1e-6, 1e-9, 1e-3), P('q2', 'მუხტი q₂', 'C', 1e-6, 1e-9, 1e-3), P('r', 'მანძილი r', 'm', 0.1, 1e-3, 10)]} compute={coulomb} />;

const battery = (p: Params): Result => {
  const x = steps(p.i / 5, p.i * 3, 150), hours = (i: number) => p.q / i;
  const h = hours(p.i), text = h >= 48 ? `${(h / 24).toFixed(1)} დღე-ღამე` : h >= 1 ? `${h.toFixed(1)} საათი` : `${(h * 60).toFixed(0)} წუთი`;
  return { chart: { series: [{ name: 'მუშაობის დრო', x: x.map(mA), y: x.map(hours), color: SIM }], xLabel: 'დენი, mA', yLabel: 'დრო, საათი', format: (v) => `${v.toFixed(1)} სთ`, xFormat: (v) => `${v.toFixed(0)} mA` },
    rows: [['ბატარეა იმუშავებს', text], ['სულ გაივლის მუხტი', eng(p.q * 3600, 'C')], ['შენახული ენერგია', eng(p.q * 3600 * p.u, 'J')]] };
};
export const BatteryAnalysis = () => <Analysis title="ანალიზი: რამდენ ხანს იმუშავებს ბატარეა?" intro="ტევადობა გვიჩვენებს, ბატარეას სულ რა მუხტის გაცემა შეუძლია. რაც მეტია დატვირთვის დენი, მით უფრო სწრაფად იცლება. გამოთვლა იდეალურ შემთხვევას შეესაბამება, რადგან დიდი დენის დროს რეალური ბატარეის ტევადობა მცირდება." params={[P('q', 'ტევადობა', 'Ah', 2, 0.01, 200), P('i', 'დენი', 'A', 0.1, 1e-4, 50), P('u', 'ძაბვა', 'V', 3.7, 1, 48)]} compute={battery} />;

const N = 8.5e28;
const drift = (p: Params): Result => {
  const x = steps(0, p.i * 2, 60), v = (i: number) => (i / (N * E * p.s * 1e-6)) * 1000, t = 1000 / v(p.i);
  return { chart: { series: [{ name: 'სიჩქარე', x, y: x.map(v), color: SIM }], xLabel: 'დენი, A', yLabel: 'ელექტრონების მიმართული სიჩქარე, mm/s', format: (q) => `${q.toPrecision(3)} mm/s`, xFormat: (q) => `${q.toFixed(2)} A` },
    rows: [['მიმართული სიჩქარე', `${v(p.i).toPrecision(3)} mm/s`], ['1 მეტრს ელექტრონი გაივლის', t > 5400 ? `${(t / 3600).toFixed(1)} საათში` : `${(t / 60).toFixed(0)} წუთში`], ['წამში განივ კვეთში გადის', `${power(p.i / E)} ელექტრონი`]] };
};
export const DriftAnalysis = () => <Analysis title="ანალიზი: რა სიჩქარით მოძრაობს ელექტრონი?" intro="სპილენძში თავისუფალი ელექტრონების რაოდენობა იმდენად დიდია, რომ დიდი დენის შესაქმნელადაც მათი ძალიან მცირე მიმართული სიჩქარეა საკმარისი. დენი და განივი კვეთი შეცვალე და შედეგები შეადარე." params={[P('i', 'დენი', 'A', 1, 1e-3, 100), P('s', 'განივი კვეთი', 'mm²', 1, 0.01, 100)]} compute={drift} />;

export const materials = [
  { value: 0, label: 'ვერცხლი', rho: 1.59e-8 }, { value: 1, label: 'სპილენძი', rho: 1.68e-8 }, { value: 2, label: 'ოქრო', rho: 2.44e-8 }, { value: 3, label: 'ალუმინი', rho: 2.65e-8 },
  { value: 4, label: 'ვოლფრამი', rho: 5.6e-8 }, { value: 5, label: 'რკინა', rho: 9.71e-8 }, { value: 6, label: 'კონსტანტანი (შენადნობი)', rho: 49e-8 },
];
const resistance = (p: Params): Result => {
  const m = materials[p.m], x = steps(0, p.l * 2, 40), r = (l: number, rho: number) => (rho * l) / (p.s * 1e-6);
  return { chart: { series: [{ name: m.label, x, y: x.map((l) => r(l, m.rho)), color: SIM }, ...(p.m === 1 ? [] : [{ name: 'სპილენძი', x, y: x.map((l) => r(l, materials[1].rho)), color: FORMULA, dashed: true }])], xLabel: 'სიგრძე, m', yLabel: 'წინაღობა, Ω', format: (v) => eng(v, 'Ω'), xFormat: (v) => `${v.toFixed(1)} m` },
    rows: [['სადენის წინაღობა', eng(r(p.l, m.rho), 'Ω')], ['ძაბვის ვარდნა 1 A დენზე', eng(r(p.l, m.rho), 'V')], ['კუთრი წინაღობა 20 °C-ზე', `${(m.rho * 1e8).toFixed(2)} · 10⁻⁸ Ω·m`]] };
};
export const WireAnalysis = () => <Analysis title="ანალიზი: რისი ტოლია სადენის წინაღობა?" intro="მასალა აირჩიე და სადენის სიგრძე და განივი კვეთი შეცვალე. სიგრძის გაზრდისას წინაღობა იზრდება, ხოლო განივი კვეთის გაზრდისას მცირდება." params={[{ ...P('m', 'მასალა', '', 1, 0, 6), options: materials }, P('l', 'სიგრძე', 'm', 10, 0.01, 10000), P('s', 'განივი კვეთი', 'mm²', 0.5, 0.001, 500)]} compute={resistance} />;

const ohm = (p: Params): Result => {
  const x = steps(0, 12, 24), sim = x.map((u) => solveDC(vary({ ...circuits.ohm, jumpers: [...circuits.ohm.jumpers, { uuid: 'close', from: 'b10', to: 'FN10', color: '#000000' }] }, { V1: { voltage: u, current: 3 }, R1: { resistance: p.r } })).part('R1').i['1']), f = x.map((u) => u / p.r);
  const lim = Math.sqrt(0.25 * p.r);
  return { chart: { series: [{ name: 'სიმულაცია', x, y: sim.map(mA), color: SIM }, { name: 'ფორმულა U/R', x, y: f.map(mA), color: FORMULA, dashed: true }], xLabel: 'ძაბვა, V', yLabel: 'დენი, mA', format: (v) => eng(v / 1e3, 'A'), xFormat: (v) => `${v.toFixed(1)} V` },
    rows: [['უდიდესი სხვაობა', percent(worst(sim, f))], ['დენი 5 V-ზე', eng(5 / p.r, 'A')], ['0,25 W რეზისტორი უძლებს', `${eng(lim, 'V')}-მდე`]] };
};
export const OhmAnalysis = () => <Analysis title="ანალიზი: როგორ არის დამოკიდებული დენი ძაბვაზე?" intro="ერთი და იგივე წრედი ორჯერ, სიმულაციით და ომის კანონით არის გამოთვლილი. თუ ორი შედეგი ერთმანეთს ემთხვევა, წერტილები წრფეზე განლაგდება. რაც მეტია წინაღობა, მით უფრო დამრეცია ეს წრფე." params={[P('r', 'წინაღობა', 'Ω', 1000, 10, 1e6)]} compute={ohm} />;

const led = (p: Params): Result => {
  const c = ledColors[p.color], x = steps(100, 1000, 45), at = (r: number) => solveDC(vary(circuits.led, { V1: { voltage: p.u, current: 3 }, R1: { resistance: r }, D1: { color: p.color } })).part('D1');
  const sim = x.map((r) => at(r).i.A), f = x.map((r) => Math.max(0, p.u - c.vf) / r), here = at(p.r);
  return { chart: { series: [{ name: 'სიმულაცია', x, y: sim.map(mA), color: SIM }, { name: `ფორმულა, ULED = ${c.vf} V`, x, y: f.map(mA), color: FORMULA, dashed: true }], xLabel: 'რეზისტორი, Ω', yLabel: 'შუქდიოდის დენი, mA', format: (v) => eng(v / 1e3, 'A'), xFormat: (v) => `${v.toFixed(0)} Ω`, mark: { y: 20, text: 'დასაშვები 20 mA' } },
    rows: [[`დენი ${eng(p.r, 'Ω')} რეზისტორით`, eng(here.i.A, 'A')], ['იგივე ფორმულით', eng(Math.max(0, p.u - c.vf) / p.r, 'A')], ['ძაბვა შუქდიოდზე', eng(here.v.A - here.v.K, 'V')], ['უსაფრთხო რეზისტორი', p.u > c.vf ? `${eng((p.u - c.vf) / 0.02, 'Ω')} ან მეტი` : 'შუქდიოდი ვერ აინთება']] };
};
const LedAnalysis = () => <Analysis title="ანალიზი: როგორ შევარჩიოთ რეზისტორი?" intro="ფორმულაში შუქდიოდზე დაცემულ ძაბვას უცვლელად ვთვლით. სინამდვილეში ის დენთან ერთად ოდნავ იცვლება, ამიტომ მრუდები ერთმანეთს ზუსტად არ ემთხვევა. რეზისტორის შესარჩევად ასეთი სიზუსტე საკმარისია." params={[P('u', 'კვების ძაბვა', 'V', 5, 2, 24), P('r', 'რეზისტორი', 'Ω', 330, 100, 1000), { ...P('color', 'ფერი', '', 0, 0, 4), options: ledColors.map((c, value) => ({ value, label: c.label })) }]} compute={led} />;

const divider = (p: Params): Result => {
  const x = steps(p.r2 / 20, p.r2 * 3, 40), at = (r: number) => { const q = solveDC(vary(circuits.divider, { V1: { voltage: p.u, current: 3 }, R1: { resistance: p.r1 }, R2: { resistance: r } })).part('R2'); return q.v['1'] - q.v['2']; };
  const sim = x.map(at), f = x.map((r) => (p.u * r) / (p.r1 + r)), i = p.u / (p.r1 + p.r2);
  return { chart: { series: [{ name: 'სიმულაცია', x, y: sim, color: SIM }, { name: 'ფორმულა', x, y: f, color: FORMULA, dashed: true }], xLabel: 'R2, Ω', yLabel: 'გამოსავალი ძაბვა, V', yMax: p.u, format: (v) => eng(v, 'V'), xFormat: (v) => eng(v, 'Ω') },
    rows: [['გამოსავალი ძაბვა', eng(at(p.r2), 'V')], ['უდიდესი სხვაობა ფორმულასთან', percent(worst(sim, f))], ['გამყოფი მუდმივად მოიხმარს', eng(p.u * i, 'W')]] };
};
const DividerAnalysis = () => <Analysis title="ანალიზი: როგორ არის დამოკიდებული გამოსავალი ძაბვა R2-ზე?" intro="R2-ის გაზრდისას გამოსავალი ძაბვა კვების ძაბვას უახლოვდება, თუმცა მას ვერასოდეს გადააჭარბებს." params={[P('u', 'კვების ძაბვა', 'V', 5, 0.5, 30), P('r1', 'R1', 'Ω', 1000, 100, 1e6), P('r2', 'R2', 'Ω', 2000, 100, 1e6)]} compute={divider} />;

const charge = (p: Params, opens = false): Result => {
  const tau = p.r * p.c, h = tau / 200, c = new Circuit(), t = [0], y = [0];
  c.setElements([{ k: 'V', a: 'a', b: 'b', v: p.u, r: 1e-3, key: 'v', node: { a: 'in', b: '0' } }, { k: 'R', a: 'a', b: 'b', r: p.r, key: 'r', node: { a: 'in', b: 'out' } }, { k: 'C', a: 'a', b: 'b', c: p.c, esr: 1e-3, key: 'c', node: { a: 'out', b: '0' } }]);
  for (let i = 0; i < 1000; i++) { c.step(h); t.push(c.time); y.push(c.voltage('out')); }
  const f = t.map((q) => rcCharge(p.u, p.r, p.c, q)), k = y.findIndex((v) => v >= 0.65);
  return { chart: { series: [{ name: 'სიმულაცია', x: t, y, color: SIM }, { name: 'ფორმულა', x: t, y: f, color: FORMULA, dashed: true }], xLabel: 'დრო, s', yLabel: 'ძაბვა კონდენსატორზე, V', yMax: p.u * 1.05, format: (v) => `${v.toFixed(3)} V`, xFormat: (v) => eng(v, 's'), mark: opens ? { y: 0.65, text: 'ტრანზისტორი იხსნება, 0,65 V' } : { y: p.u * (1 - Math.exp(-1)), text: '63%' } },
    rows: [['დროის მუდმივა τ = RC', eng(tau, 's')], ['უდიდესი სხვაობა ფორმულასთან', percent(worst(y, f))], ...(opens ? [['0,65 V-ს მიაღწევს', k > 0 ? eng(t[k], 's') : 'ვერ აღწევს'], ['იგივე ფორმულით', p.u > 0.65 ? eng(rcTimeTo(p.u, p.r, p.c, 0.65), 's') : '–']] as [string, string][] : [['99%-მდე დამუხტვა, 5τ', eng(5 * tau, 's')], ['დენი ჩართვის მომენტში', eng(p.u / p.r, 'A')], ['მუხტი ბოლოს, q = CU', eng(p.c * p.u, 'C')]] as [string, string][])] };
};
const delay = (p: Params) => charge(p, true);
const DelayAnalysis = () => <Analysis title="ანალიზი: როგორ იმუხტება კონდენსატორი?" intro="გრაფიკი მხოლოდ რეზისტორისა და კონდენსატორის წრედს აჩვენებს, ტრანზისტორის გარეშე. წინაღობა ან ტევადობა შეცვალე და დააკვირდი, რა დროში მიაღწევს ძაბვა ტრანზისტორის გახსნის ზღვარს." params={[P('u', 'ძაბვა', 'V', 5, 1, 30), P('r', 'წინაღობა', 'Ω', 47000, 10, 1e7), P('c', 'ტევადობა', 'F', 1e-4, 1e-9, 0.1)]} compute={delay} />;

const night = (p: Params): Result => {
  const x = steps(1, 400, 80), at = (lux: number) => solveDC(vary(circuits.night, { R2: { resistance: p.r2 } }, { R3: Math.log10(lux) })), sim = x.map((l) => at(l).part('D1').i.A), base = x.map((l) => { const q = at(l).part('Q1'); return q.v.B - q.v.E; });
  const off = x.find((_, i) => sim[i] < 1e-3);
  return { chart: { series: [{ name: 'შუქდიოდის დენი', x, y: sim.map(mA), color: SIM }], xLabel: 'განათება, lx', yLabel: 'შუქდიოდის დენი, mA', format: (v) => eng(v / 1e3, 'A'), xFormat: (v) => `${v.toFixed(0)} lx` },
    rows: [['ნათურა ქრება', off ? `${off.toFixed(0)} lx-ზე` : 'ამ დიაპაზონში არ ქრება'], ['ბაზის ძაბვა სიბნელეში (1 lx)', eng(base[0], 'V')], ['ბაზის ძაბვა 400 lx-ზე', eng(base[base.length - 1], 'V')]] };
};
const NightAnalysis = () => <Analysis title="ანალიზი: რა განათებაზე ინთება ნათურა?" intro="გრაფიკი გვიჩვენებს, რა დენი გადის შუქდიოდში სხვადასხვა განათების დროს. გადასვლა მკვეთრია, რადგან ტრანზისტორი ჩამრთველის რეჟიმში მუშაობს." params={[P('r2', 'R2', 'Ω', 10000, 1000, 1e6)]} compute={night} />;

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
const BlinkAnalysis = () => <Analysis title="ანალიზი: რა განსაზღვრავს ციმციმის პერიოდს?" intro="კოლექტორზე მაღალი ძაბვის დროს ტრანზისტორი ჩაკეტილია. მხოლოდ ერთი კონდენსატორის ტევადობა შეცვალე და დააკვირდი, როგორ ირღვევა სიმეტრია." params={[P('c1', 'C1', 'F', 1e-4, 1e-6, 1e-3), P('c2', 'C2', 'F', 1e-4, 1e-6, 1e-3), P('r', 'R2 და R3', 'Ω', 10000, 2000, 50000)]} compute={blink} />;

const rc = (p: Params) => charge(p);

const rheostat = (p: Params): Result => {
  const x = steps(0, 1, 50), at = (k: number) => solveDC(short(vary(circuits.rheostat, { V1: { voltage: p.u, current: 3 }, R1: { resistance: p.r1 }, RV1: { resistance: p.rv } }, { RV1: k }), 'b11', 'FN11')).part('R1').i['1'], sim = x.map(at), f = x.map((k) => p.u / (p.r1 + k * p.rv));
  return { chart: { series: [{ name: 'სიმულაცია', x: x.map((v) => v * 100), y: sim.map(mA), color: SIM }, { name: 'ფორმულა U/(R1 + RV)', x: x.map((v) => v * 100), y: f.map(mA), color: FORMULA, dashed: true }], xLabel: 'სახელური, %', yLabel: 'დენი, mA', format: (v) => eng(v / 1e3, 'A'), xFormat: (v) => `${v.toFixed(0)}%` },
    rows: [['უდიდესი დენი (სახელური 0%-ზე)', eng(sim[0], 'A')], ['უმცირესი დენი (100%-ზე)', eng(sim[50], 'A')], ['უდიდესი სხვაობა ფორმულასთან', percent(worst(sim, f))]] };
};
/** ამპერმეტრის ნაცვლად სადენი: ანალიზი ხელსაწყოს წინაღობის გარეშე ითვლება. */
const short = (p: Project, a: string, b: string): Project => ({ ...p, jumpers: [...p.jumpers, { uuid: 'short', from: a, to: b, color: '#000000' }] });
const RheostatAnalysis = () => <Analysis title="ანალიზი: როგორ იცვლება დენი სახელურის ტრიალისას?" intro="სახელურის ტრიალისას წინაღობა თანაბრად იცვლება, ხოლო დენი არათანაბრად, რადგან ის წინაღობის უკუპროპორციულია." params={[P('u', 'ძაბვა', 'V', 5, 0.5, 30), P('r1', 'R1', 'Ω', 100, 10, 1e6), P('rv', 'ცვლადი წინაღობა', 'Ω', 1000, 10, 1e6)]} compute={rheostat} />;

const series = (p: Params): Result => {
  const x = steps(p.r3 / 50, p.r3 * 3, 60), at = (r3: number) => solveDC(vary(circuits.series, { V1: { voltage: p.u, current: 3 }, R1: { resistance: p.r1 }, R2: { resistance: p.r2 }, R3: { resistance: r3 } })), drop = (s: ReturnType<typeof at>, r: string) => { const q = s.part(r); return q.v['1'] - q.v['2']; };
  const all = x.map(at), here = at(p.r3), us = ['R1', 'R2', 'R3'].map((r) => drop(here, r));
  return { chart: { series: (['R1', 'R2', 'R3'] as const).map((r, i) => ({ name: `ძაბვა ${r}-ზე`, x, y: all.map((s) => drop(s, r)), color: [SIM, FORMULA, '#2463b5'][i] })), xLabel: 'R3, Ω', yLabel: 'ძაბვა, V', format: (v) => eng(v, 'V'), xFormat: (v) => eng(v, 'Ω') },
    rows: [['საერთო წინაღობა', eng(p.r1 + p.r2 + p.r3, 'Ω')], ['დენი, ყველგან ერთი', eng(here.part('R1').i['1'], 'A')], ['ძაბვები', us.map((v) => eng(v, 'V')).join(' + ')], ['მათი ჯამი', eng(us[0] + us[1] + us[2], 'V')]] };
};
const SeriesAnalysis = () => <Analysis title="ანალიზი: როგორ ნაწილდება ძაბვა რეზისტორებს შორის?" intro="მესამე რეზისტორის წინაღობა გაზარდე. მასზე ძაბვის ვარდნა იზრდება, ხოლო დანარჩენ რეზისტორებზე მცირდება, თუმცა მათი ჯამი ყოველთვის კვების ძაბვის ტოლია." params={[P('u', 'კვების ძაბვა', 'V', 6, 0.5, 30), P('r1', 'R1', 'Ω', 1000, 10, 1e6), P('r2', 'R2', 'Ω', 2000, 10, 1e6), P('r3', 'R3', 'Ω', 3000, 10, 1e6)]} compute={series} />;

const parallel = (p: Params): Result => {
  const x = steps(p.r2 / 20, p.r2 * 4, 80), f = (r2: number) => 1 / (1 / p.r1 + 1 / r2), i1 = p.u / p.r1, i2 = p.u / p.r2;
  return { chart: { series: [{ name: 'საერთო წინაღობა', x, y: x.map(f), color: SIM }], xLabel: 'R2, Ω', yLabel: 'საერთო წინაღობა, Ω', yMax: p.r1 * 1.15, format: (v) => eng(v, 'Ω'), xFormat: (v) => eng(v, 'Ω'), mark: { y: p.r1, text: `R1 = ${eng(p.r1, 'Ω')}` } },
    rows: [['საერთო წინაღობა', eng(f(p.r2), 'Ω')], ['დენი R1-ში', eng(i1, 'A')], ['დენი R2-ში', eng(i2, 'A')], ['სრული დენი', eng(i1 + i2, 'A')]] };
};
const ParallelAnalysis = () => <Analysis title="ანალიზი: რატომ არის საერთო წინაღობა უმცირეს წინაღობაზე ნაკლები?" intro="R2 დენისთვის ყოველთვის დამატებითი გზაა, რამდენად დიდიც არ უნდა იყოს მისი წინაღობა. ამიტომ საერთო წინაღობა R1-ს ვერასოდეს გადააჭარბებს." params={[P('u', 'ძაბვა', 'V', 5, 0.5, 30), P('r1', 'R1', 'Ω', 1000, 1, 1e6), P('r2', 'R2', 'Ω', 2000, 1, 1e6)]} compute={parallel} />;

const sources = (p: Params): Result => {
  const n = p.n, m = p.m, e = n * p.e, r = (n * p.ri) / m, x = steps(0, e / r, 40), i = e / (r + p.load);
  return { chart: { series: [{ name: `${n} მიმდევრობით, ${m} პარალელურად`, x, y: x.map((q) => e - q * r), color: SIM }, { name: 'ერთი ელემენტი', x: steps(0, p.e / p.ri, 40).filter((q) => q <= e / r), y: steps(0, p.e / p.ri, 40).filter((q) => q <= e / r).map((q) => p.e - q * p.ri), color: FORMULA, dashed: true }], xLabel: 'დატვირთვის დენი, A', yLabel: 'ძაბვა მომჭერებზე, V', format: (v) => eng(v, 'V'), xFormat: (v) => eng(v, 'A') },
    rows: [['ძაბვა დატვირთვის გარეშე', eng(e, 'V')], ['საერთო შიდა წინაღობა', eng(r, 'Ω')], [`დენი ${eng(p.load, 'Ω')} დატვირთვაში`, eng(i, 'A')], ['ძაბვა დატვირთვაზე', eng(i * p.load, 'V')], ['მოკლე ჩართვის დენი', eng(e / r, 'A')]] };
};
const pick = (n: number) => Array.from({ length: n }, (_, i) => ({ value: i + 1, label: String(i + 1) }));
const SourcesAnalysis = () => <Analysis title="ანალიზი: რას ცვლის ელემენტების შეერთება?" intro="მიმდევრობითი შეერთება ძაბვას ზრდის, ხოლო პარალელური შეერთება შიდა წინაღობას ამცირებს. წრფის დახრა გვიჩვენებს, როგორ მცირდება ძაბვა დატვირთვის დენის ზრდისას." params={[{ ...P('n', 'მიმდევრობით', '', 2, 1, 6), options: pick(6) }, { ...P('m', 'პარალელურად', '', 1, 1, 4), options: pick(4) }, P('e', 'ერთი ელემენტის ძაბვა', 'V', 1.5, 0.5, 12), P('ri', 'ერთი ელემენტის შიდა წინაღობა', 'Ω', 0.2, 0.001, 100), P('load', 'დატვირთვა', 'Ω', 10, 0.1, 1e6)]} compute={sources} />;

const idealSource = (p: Params): Result => {
  const x = Array.from({ length: 121 }, (_, i) => p.ri * 10 ** (i / 30 - 2)), u = (R: number) => (p.e * R) / (R + p.ri), k = p.load / (p.load + p.ri);
  return { chart: { series: [{ name: 'ძაბვა, ემძ-ის %', x, y: x.map((R) => (u(R) / p.e) * 100), color: SIM }, { name: 'დენი, მოკლე ჩართვის დენის %', x, y: x.map((R) => (p.ri / (R + p.ri)) * 100), color: FORMULA }], xLog: true, xLabel: 'დატვირთვის წინაღობა, Ω', yLabel: 'მაქსიმუმის %', yMin: 0, yMax: 108, format: (v) => `${v.toFixed(1)}%`, xFormat: (v) => eng(v, 'Ω') },
    rows: [['ძაბვა დატვირთვაზე', eng(u(p.load), 'V')], ['დენი', eng(p.e / (p.load + p.ri), 'A')], ['დატვირთვაზე გამოყოფილი სიმძლავრე', eng(u(p.load) ** 2 / p.load, 'W')], ['წყარო იქცევა როგორც', k > 0.9 ? 'ძაბვის წყარო' : k < 0.1 ? 'დენის წყარო' : 'არც ერთი იდეალური წყარო']] };
};
const IdealSourceAnalysis = () => <Analysis title="ანალიზი: როდის იქცევა წყარო იდეალურად?" intro="ერთი და იგივე წყარო დატვირთვის წინაღობის მიხედვით სხვადასხვანაირად იქცევა. თუ დატვირთვის წინაღობა შიდა წინაღობაზე გაცილებით მეტია, უცვლელია ძაბვა, თუ გაცილებით ნაკლებია, უცვლელია დენი. შუალედში ორივე სიდიდე იცვლება." params={[P('e', 'ემძ', 'V', 12, 0.1, 1000), P('ri', 'შიდა წინაღობა', 'Ω', 10000, 0.001, 1e7), P('load', 'დატვირთვა', 'Ω', 500, 0.001, 1e8)]} compute={idealSource} />;

const EPS0 = 8.8541878e-12, MU0 = 4e-7 * Math.PI;
export const dielectrics = [{ value: 0, label: 'ჰაერი', k: 1 }, { value: 1, label: 'ქაღალდი', k: 3.5 }, { value: 2, label: 'მინა', k: 5 }, { value: 3, label: 'ალუმინის ოქსიდი', k: 9 }, { value: 4, label: 'კერამიკა (ბარიუმის ტიტანატი)', k: 2000 }];
const plates = (p: Params): Result => {
  const k = dielectrics[p.k].k, c = (d: number) => (EPS0 * k * p.s * 1e-4) / (d * 1e-3), x = steps(p.d / 4, p.d * 4, 100), scale = c(p.d / 4) > 1e-9 ? 1e9 : 1e12;
  return { chart: { series: [{ name: dielectrics[p.k].label, x, y: x.map((d) => c(d) * scale), color: SIM }], xLabel: 'მანძილი, mm', yLabel: `ტევადობა, ${scale === 1e9 ? 'nF' : 'pF'}`, format: (v) => eng(v / scale, 'F'), xFormat: (v) => `${v.toPrecision(3)} mm` },
    rows: [['ტევადობა', eng(c(p.d), 'F')], [`მუხტი ${eng(p.u, 'V')} ძაბვაზე`, eng(c(p.d) * p.u, 'C')], ['ტევადობა ორჯერ მეტ მანძილზე', eng(c(2 * p.d), 'F')]] };
};
const PlatesAnalysis = () => <Analysis title="ანალიზი: რაზეა დამოკიდებული ტევადობა?" intro="ფირფიტების ფართობის გაზრდისას ტევადობა იზრდება, ხოლო მათ შორის მანძილის გაზრდისას მცირდება. სწორედ ამიტომ კონდენსატორში ფირფიტებს თხელ ზოლებად ახვევენ. დიელექტრიკის მონაცემები მიახლოებითია." params={[{ ...P('k', 'დიელექტრიკი', '', 0, 0, 4), options: dielectrics }, { ...P('s', 'ფართობი, cm²', '', 100, 0.1, 1e4) }, { ...P('d', 'მანძილი, mm', '', 1, 0.001, 100) }, P('u', 'ძაბვა', 'V', 10, 0.1, 1000)]} compute={plates} />;
const ChargeAnalysis = () => <Analysis title="ანალიზი: რა სიჩქარით იმუხტება კონდენსატორი?" intro="ერთი და იგივე წრედი ორჯერ, სიმულაციით და ფორმულით არის გამოთვლილი. τ დროში კონდენსატორი დაახლოებით 63%-მდე იმუხტება, ხოლო 5τ დროში თითქმის სრულად." params={[P('u', 'ძაბვა', 'V', 5, 1, 30), P('r', 'წინაღობა', 'Ω', 47000, 10, 1e7), P('c', 'ტევადობა', 'F', 1e-4, 1e-9, 0.1)]} compute={rc} />;
const capjoin = (p: Params): Result => {
  const x = steps(p.c2 / 40, p.c2 * 3, 80), ser = (c: number) => (p.c1 * c) / (p.c1 + c), q = ser(p.c2) * p.u;
  return { chart: { series: [{ name: 'პარალელურად', x: x.map((v) => v * 1e6), y: x.map((v) => (p.c1 + v) * 1e6), color: SIM }, { name: 'მიმდევრობით', x: x.map((v) => v * 1e6), y: x.map((v) => ser(v) * 1e6), color: FORMULA }], xLabel: 'C2, µF', yLabel: 'საერთო ტევადობა, µF', format: (v) => eng(v / 1e6, 'F'), xFormat: (v) => eng(v / 1e6, 'F') },
    rows: [['პარალელურად', eng(p.c1 + p.c2, 'F')], ['მიმდევრობით', eng(ser(p.c2), 'F')], ['მიმდევრობით: ძაბვა C1-ზე', eng(q / p.c1, 'V')], ['მიმდევრობით: ძაბვა C2-ზე', eng(q / p.c2, 'V')]] };
};
const CapjoinAnalysis = () => <Analysis title="ანალიზი: რისი ტოლია ორი კონდენსატორის საერთო ტევადობა?" intro="კონდენსატორების შეერთების წესი რეზისტორების წესის საპირისპიროა: პარალელური შეერთებისას ტევადობა იკრიბება, ხოლო მიმდევრობითი შეერთებისას მცირდება." params={[P('u', 'ძაბვა', 'V', 6, 0.1, 500), P('c1', 'C1', 'F', 1e-4, 1e-9, 0.1), P('c2', 'C2', 'F', 2e-4, 1e-9, 0.1)]} compute={capjoin} />;

const wireField = (p: Params): Result => {
  const b = (cm: number) => (MU0 * p.i) / (2 * Math.PI * cm * 0.01), x = steps(p.r / 5, p.r * 4, 120);
  return { chart: { series: [{ name: 'მაგნიტური ინდუქცია', x, y: x.map((q) => b(q) * 1e6), color: SIM }], xLabel: 'მანძილი სადენიდან, cm', yLabel: 'B, µT', format: (v) => eng(v / 1e6, 'T'), xFormat: (v) => `${v.toPrecision(3)} cm`, mark: { y: 50, text: 'დედამიწის ველი, დაახლოებით 50 µT' } },
    rows: [['ინდუქცია ამ მანძილზე', eng(b(p.r), 'T')], ['დედამიწის ველთან შედარებით', `${Number(((b(p.r) / 5e-5) * 100).toPrecision(2))}%`]] };
};
const FieldAnalysis = () => <Analysis title="ანალიზი: რამდენად ძლიერია სწორი სადენის ველი?" intro="სადენის მაგნიტური ველი დენის პროპორციულია და მანძილის ზრდასთან ერთად სუსტდება. ის დედამიწის ველს შეადარე, რომელიც კომპასის ისარს აბრუნებს." params={[P('i', 'დენი', 'A', 5, 0.001, 1000), { ...P('r', 'მანძილი, cm', '', 2, 0.1, 100) }]} compute={wireField} />;

const coil = (p: Params): Result => {
  const l = (MU0 * p.mu * p.n ** 2 * Math.PI * (p.d * 0.01) ** 2) / 4 / (p.l * 0.01), tau = l / p.r, h = tau / 200, c = new Circuit(), t = [0], y = [0];
  c.setElements([{ k: 'V', a: 'a', b: 'b', v: p.u, r: 1e-6, key: 'v', node: { a: 'in', b: '0' } }, { k: 'L', a: 'a', b: 'b', l, dcr: p.r, key: 'l', node: { a: 'in', b: '0' } }]);
  for (let i = 0; i < 1000; i++) { c.step(h); t.push(c.time); y.push(c.current('l')[0]); }
  const f = t.map((q) => rlCurrent(p.u, p.r, l, q)), unit = tau < 1e-3 ? 1e6 : tau < 1 ? 1e3 : 1;
  return { chart: { series: [{ name: 'სიმულაცია', x: t.map((q) => q * unit), y: y.map(mA), color: SIM }, { name: 'ფორმულა', x: t.map((q) => q * unit), y: f.map(mA), color: FORMULA, dashed: true }], xLabel: `დრო, ${unit === 1e6 ? 'µs' : unit === 1e3 ? 'ms' : 's'}`, yLabel: 'დენი კოჭაში, mA', yMax: (p.u / p.r) * 1050, format: (v) => eng(v / 1e3, 'A'), xFormat: (v) => eng(v / unit, 's'), mark: { y: (p.u / p.r) * 1000 * (1 - Math.exp(-1)), text: '63%' } },
    rows: [['ინდუქტივობა', eng(l, 'H')], ['დროის მუდმივა τ = L/R', eng(tau, 's')], ['დენი ბოლოს, U/R', eng(p.u / p.r, 'A')], ['შენახული ენერგია', eng((l * (p.u / p.r) ** 2) / 2, 'J')], ['უდიდესი სხვაობა ფორმულასთან', percent(worst(y, f))]] };
};
export const cores = [{ value: 1, label: 'ჰაერი' }, { value: 200, label: 'რკინა, დაახლოებით 200' }, { value: 2000, label: 'ფერიტი, დაახლოებით 2000' }];
const CoilAnalysis = () => <Analysis title="ანალიზი: როგორ იზრდება დენი კოჭაში?" intro="ჯერ კოჭის ზომების მიხედვით ინდუქტივობა გამოითვლება, ხოლო შემდეგ დენის ზრდა ძაბვის მიწოდების მომენტიდან. ფორმულა გრძელი, თანაბრად დახვეული კოჭისთვის არის სამართლიანი." params={[{ ...P('mu', 'გულარი', '', 1, 1, 2000), options: cores }, P('n', 'ხვიათა რიცხვი', '', 500, 1, 1e5), { ...P('l', 'სიგრძე, cm', '', 5, 0.1, 100) }, { ...P('d', 'დიამეტრი, cm', '', 1, 0.05, 50) }, P('u', 'ძაბვა', 'V', 5, 0.1, 100), P('r', 'წინაღობა', 'Ω', 10, 0.01, 1e5)]} compute={coil} />;

const relayCurve = (p: Params): Result => {
  const top = p.v * 1.2, up = steps(0, top, 60), base = vary(circuits.relay, { K1: { voltage: p.v, resistance: p.r } }, { SW1: 1 }), at = (u: number) => vary(base, { V1: { voltage: u, current: 3 } });
  const sim = new Simulation(at(0)), id = base.parts.find((q) => q.def === 'relay')!.uuid, run = (u: number) => { sim.update(at(u)); for (let i = 0; i < 25; i++) sim.tick(1e-3); return sim.relay(id); };
  const on = up.map(run), off = [...up].reverse().map(run).reverse(), first = up.find((_, i) => on[i]), last = up.find((_, i) => off[i]);
  return { chart: { series: [{ name: 'ძაბვის ზრდისას', x: up, y: on, color: SIM }, { name: 'ძაბვის შემცირებისას', x: up, y: off.map((v) => v * 0.97), color: FORMULA, dashed: true }], xLabel: 'ძაბვა კოჭაზე, V', yLabel: 'კონტაქტი: 1 შეკრულია, 0 გახსნილი', yMax: 1.15, format: (v) => (v > 0.5 ? 'შეკრული' : 'გახსნილი'), xFormat: (v) => eng(v, 'V') },
    rows: [['ირთვება', first === undefined ? '–' : `დაახლოებით ${eng(first, 'V')}-ზე`], ['ითიშება', last === undefined ? '–' : `${eng(last, 'V')}-ზე დაბლა`], ['კოჭის დენი ნომინალურ ძაბვაზე', eng(p.v / p.r, 'A')], ['კოჭის სიმძლავრე', eng(p.v ** 2 / p.r, 'W')]] };
};
const RelayAnalysis = () => <Analysis title="ანალიზი: რა ძაბვაზე ირთვება და ითიშება რელე?" intro="ჯერ ძაბვა თანდათან იზრდება, ხოლო შემდეგ მცირდება. რელე ერთ ძაბვაზე ირთვება, ხოლო გაცილებით დაბალზე ითიშება. ამის მიზეზი ის არის, რომ მიზიდული ღუზა გულართან ახლოს მდებარეობს და მის შესაკავებლად სუსტი ველიც საკმარისია." params={[P('v', 'ნომინალური ძაბვა', 'V', 5, 3, 48), P('r', 'კოჭის წინაღობა', 'Ω', 167, 10, 20000)]} compute={relayCurve} />;

export const shapes = [{ value: 0, label: 'სინუსოიდური' }, { value: 1, label: 'მართკუთხა' }, { value: 2, label: 'სამკუთხა' }];
const acWave = (p: Params): Result => {
  const T = 1 / p.f, w = { shape: p.shape, f: p.f, amp: p.a, duty: 0.5 }, x = steps(0, 2.5 * T, 1000), y = x.map((t) => waveAt(w, t)), unit = T < 1e-3 ? 1e6 : T < 1 ? 1e3 : 1;
  const one = steps(0, T, 4000).slice(0, -1).map((t) => waveAt(w, t)), rms = Math.sqrt(one.reduce((s, v) => s + v * v, 0) / one.length);
  return { chart: { series: [{ name: 'ძაბვა', x: x.map((t) => t * unit), y, color: SIM }], xLabel: `დრო, ${unit === 1e6 ? 'µs' : unit === 1e3 ? 'ms' : 's'}`, yLabel: 'ძაბვა, V', yMin: -p.a * 1.15, yMax: p.a * 1.15, format: (v) => eng(v, 'V'), xFormat: (v) => eng(v / unit, 's'), mark: { y: rms, text: 'მოქმედი მნიშვნელობა' } },
    rows: [['პერიოდი T = 1/f', eng(T, 's')], ['ამპლიტუდა', eng(p.a, 'V')], ['მოქმედი მნიშვნელობა (RMS)', eng(rms, 'V')], ['საშუალო მნიშვნელობა', '0 V']] };
};
const AcAnalysis = () => <Analysis title="ანალიზი: როგორ უკავშირდება ერთმანეთს სიხშირე, პერიოდი და მოქმედი მნიშვნელობა?" intro="სიხშირე შეცვალე და პერიოდს დააკვირდი. ერთნაირი ამპლიტუდის დროს სხვადასხვა ფორმის ძაბვას განსხვავებული მოქმედი მნიშვნელობა აქვს." params={[{ ...P('shape', 'ფორმა', '', 0, 0, 2), options: shapes }, P('f', 'სიხშირე', 'Hz', 50, 0.01, 1e6), P('a', 'ამპლიტუდა', 'V', 5, 0.01, 400)]} compute={acWave} />;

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
  return { chart: { series: [{ name: 'სიმულაცია', x, y: sim.map((v) => v * 100), color: SIM }, { name: 'ფორმულა', x, y: form.map((v) => v * 100), color: FORMULA, dashed: true }], xLog: true, xLabel: 'სიხშირე, Hz', yLabel: 'გამოსავალი, შესავლის %', yMax: 108, format: (v) => `${v.toFixed(1)}%`, xFormat: (v) => eng(v, 'Hz'), mark: { y: 70.7, text: '70.7%' } },
    rows: [['ზღვრული სიხშირე', eng(fc, 'Hz')], ['ათჯერ დაბალ სიხშირეზე', `${(f(fc / 10) * 100).toFixed(1)}%`], ['ათჯერ მაღალ სიხშირეზე', `${(f(fc * 10) * 100).toFixed(1)}%`], ['უდიდესი სხვაობა ფორმულასთან', percent(worst(sim, form))]] };
};
/** გამოსავალი ძაბვის ფარდობა შესავალთან სინუსოიდური სიგნალის დროს: ვიცდით, სანამ რხევა დამყარდება, და ბოლო ორ პერიოდს ვზომავთ. */
const gainAt = (els: Elements, f: number, settle: number, out: [string, string] = ['out', '0']) => {
  const c = new Circuit(), N = 96, h = 1 / (N * f), wait = Math.ceil(settle / h / N) * N; c.setElements([{ k: 'V', a: 'a', b: 'b', v: 0, r: 1e-3, wave: { shape: 0, f, amp: 1, duty: 0.5 }, key: 'v', node: { a: 'in', b: '0' } }, ...els]);
  let s = 0, q = 0; for (let i = 0; i < wait + 2 * N; i++) { c.step(h); if (i >= wait) { const a = 2 * Math.PI * f * c.time, v = c.voltage(out[0]) - c.voltage(out[1]); s += v * Math.sin(a); q += v * Math.cos(a); } } return Math.hypot(s, q) / N;
};
const el = { r: (r: number, a: string, b: string) => ({ k: 'R', a: 'a', b: 'b', r, key: `r${a}${b}`, node: { a, b } }) as Elements[number], c: (c: number, a: string, b: string) => ({ k: 'C', a: 'a', b: 'b', c, esr: 1e-6, key: 'c', node: { a, b } }) as Elements[number], l: (l: number, a: string, b: string) => ({ k: 'L', a: 'a', b: 'b', l, dcr: 1e-6, key: 'l', node: { a, b } }) as Elements[number] };
const logs = (mid: number, half: number, n: number) => Array.from({ length: n }, (_, i) => mid * 10 ** ((i / (n - 1)) * 2 * half - half)), dB = (v: number) => 20 * Math.log10(Math.max(v, 1e-9)), dbText = (v: number) => `${v.toFixed(1).replace('-', '−')} dB`;
const decibel = (p: Params): Result => {
  const x = logs(1, 3, 121), k = p.u2 / p.u1; return { chart: { series: [{ name: 'ძაბვის ფარდობა', x, y: x.map(dB), color: SIM }, { name: 'სიმძლავრის ფარდობა', x, y: x.map((v) => dB(v) / 2), color: FORMULA, dashed: true }], xLog: true, xLabel: 'ფარდობა', yLabel: 'დონე, dB', yMin: -60, yMax: 60, format: dbText, xFormat: (v) => `×${Number(v.toPrecision(3))}` },
    rows: [['ძაბვების ფარდობა U₂/U₁', `×${Number(k.toPrecision(3))}`], ['დონე', dbText(dB(k))], ['სიმძლავრის ფარდობა იმავე წინაღობაზე', `×${Number((k * k).toPrecision(3))}`]] };
};
const DecibelAnalysis = () => <Analysis title="ანალიზი: რამდენ დეციბელს შეესაბამება მოცემული ფარდობა?" intro="ჰორიზონტალურ ღერძზე ყოველი დანაყოფი წინაზე ათჯერ მეტია. ძაბვის ათჯერ გაზრდა დონეს 20 dB-ით ზრდის, ხოლო სიმძლავრის ათჯერ გაზრდა 10 dB-ით." params={[P('u1', 'საწყისი ძაბვა', 'V', 1, 1e-6, 1e4), P('u2', 'საბოლოო ძაბვა', 'V', 10, 1e-6, 1e4)]} compute={decibel} />;
const rlGain = (p: Params): Result => {
  const fc = p.r / (2 * Math.PI * p.l), x = logs(fc, 2, 25), low = p.type === 0, f = (v: number) => (low ? 1 : v / fc) / Math.hypot(1, v / fc), els = low ? [el.l(p.l, 'in', 'out'), el.r(p.r, 'out', '0')] : [el.r(p.r, 'in', 'out'), el.l(p.l, 'out', '0')], sim = x.map((v) => gainAt(els, v, (6 * p.l) / p.r)), form = x.map(f);
  return { chart: { series: [{ name: 'სიმულაცია', x, y: sim.map((v) => v * 100), color: SIM }, { name: 'ფორმულა', x, y: form.map((v) => v * 100), color: FORMULA, dashed: true }], xLog: true, xLabel: 'სიხშირე, Hz', yLabel: 'გამოსავალი, შესავლის %', yMax: 108, format: (v) => `${v.toFixed(1)}%`, xFormat: (v) => eng(v, 'Hz'), mark: { y: 70.7, text: '70.7%' } },
    rows: [['ზღვრული სიხშირე', eng(fc, 'Hz')], ['ინდუქციური წინაღობა ზღვრულ სიხშირეზე', eng(p.r, 'Ω')], ['ათჯერ მაღალ სიხშირეზე', dbText(dB(f(fc * 10)))], ['უდიდესი სხვაობა ფორმულასთან', percent(worst(sim, form))]] };
};
const RlAnalysis = () => <Analysis title="ანალიზი: რომელ სიხშირეებს ატარებს RL ფილტრი?" intro="პროგრამა წრედს თითოეული სიხშირისთვის ცალკე ითვლის. ინდუქტივობა ან წინაღობა შეცვალე და დააკვირდი, საით გადაადგილდება ზღვრული სიხშირე." params={[{ ...P('type', 'ფილტრი', '', 0, 0, 1), options: [{ value: 0, label: 'დაბალი სიხშირის გამტარი' }, { value: 1, label: 'მაღალი სიხშირის გამტარი' }] }, P('r', 'წინაღობა', 'Ω', 1000, 1, 1e6), P('l', 'ინდუქტივობა', 'H', 1, 1e-6, 100)]} compute={rlGain} />;
const rlcGain = (p: Params): Result => {
  const f0 = 1 / (2 * Math.PI * Math.sqrt(p.l * p.c)), w = Math.sqrt(p.l / p.c), Q = w / p.r, x = logs(f0, 0.5, 61), f = (v: number) => 1 / Math.hypot(1, Q * (v / f0 - f0 / v)), els = [el.l(p.l, 'in', 'm'), el.c(p.c, 'm', 'out'), el.r(p.r, 'out', '0')], sim = x.map((v) => gainAt(els, v, Math.min((14 * p.l) / p.r, 60 / f0) + (6 * p.r * p.c))), form = x.map(f);
  return { chart: { series: [{ name: 'სიმულაცია', x, y: sim.map((v) => v * 100), color: SIM }, { name: 'ფორმულა', x, y: form.map((v) => v * 100), color: FORMULA, dashed: true }], xLog: true, xLabel: 'სიხშირე, Hz', yLabel: 'ძაბვა რეზისტორზე, შესავლის %', yMax: 108, format: (v) => `${v.toFixed(1)}%`, xFormat: (v) => eng(v, 'Hz'), mark: { y: 70.7, text: '70.7%' } },
    rows: [['რეზონანსული სიხშირე', eng(f0, 'Hz')], ['ვარგისიანობა Q', Q.toPrecision(3)], ['გამტარობის ზოლი f₀/Q', eng(f0 / Q, 'Hz')], ['რამდენჯერ აღემატება კონდენსატორის ძაბვა წყაროსას', `×${Q.toPrecision(3)}`]] };
};
const RlcAnalysis = () => <Analysis title="ანალიზი: როგორ არის დამოკიდებული რეზონანსი წინაღობაზე?" intro="შეამცირე წინაღობა და დააკვირდი, როგორ ვიწროვდება მრუდი. რეზონანსული სიხშირე ამ დროს არ იცვლება, რადგან მას მხოლოდ ინდუქტივობა და ტევადობა განსაზღვრავს." params={[P('r', 'წინაღობა', 'Ω', 200, 30, 1e4), P('l', 'ინდუქტივობა', 'H', 1, 1e-3, 10), P('c', 'ტევადობა', 'F', 1e-6, 1e-9, 1e-3)]} compute={rlcGain} />;
const lcGain = (p: Params): Result => {
  const f0 = 1 / (2 * Math.PI * Math.sqrt(p.l * p.c)), Q = p.r / Math.sqrt(p.l / p.c), x = logs(f0, 1.5, 41), els = [el.l(p.l, 'in', 'out'), el.c(p.c, 'out', '0'), el.r(p.r, 'out', '0')], f = (v: number) => { const u = v / f0; return 1 / Math.hypot(1 - u * u, u / Q); }, sim = x.map((v) => gainAt(els, v, Math.min(14 * p.r * p.c, 60 / f0) + 4 / f0));
  return { chart: { series: [{ name: 'LC ფილტრი, სიმულაცია', x, y: sim.map(dB), color: SIM }, { name: 'RC ფილტრი იმავე ზღვრული სიხშირით', x, y: x.map((v) => -dB(Math.hypot(1, v / f0))), color: FORMULA, dashed: true }], xLog: true, xLabel: 'სიხშირე, Hz', yLabel: 'გამოსავალი, dB', yMin: -65, yMax: Math.max(10, Math.ceil(dB(Q) / 5) * 5 + 5), format: dbText, xFormat: (v) => eng(v, 'Hz'), mark: { y: -3, text: '−3 dB' } },
    rows: [['ზღვრული სიხშირე f₀', eng(f0, 'Hz')], ['ვარგისიანობა Q', Q.toPrecision(3)], ['ათჯერ მაღალ სიხშირეზე, LC', dbText(dB(f(10 * f0)))], ['ათჯერ მაღალ სიხშირეზე, RC', dbText(-dB(Math.hypot(1, 10)))]] };
};
const LcAnalysis = () => <Analysis title="ანალიზი: რამდენად უკეთესია LC ფილტრი RC ფილტრზე?" intro="ორივე ფილტრს ერთნაირი ზღვრული სიხშირე აქვს. დატვირთვის წინაღობა გაზარდე და ზღვრულ სიხშირესთან ახლოს რეზონანსის გამო გაჩენილ პიკს დააკვირდი." params={[P('l', 'ინდუქტივობა', 'H', 1, 1e-6, 10), P('c', 'ტევადობა', 'F', 1e-6, 1e-9, 1e-2), P('r', 'დატვირთვის წინაღობა', 'Ω', 700, 1, 1e5)]} compute={lcGain} />;
const FilterAnalysis = () => <Analysis title="ანალიზი: რომელ სიხშირეს ატარებს ფილტრი?" intro="პროგრამა წრედს თითოეული სიხშირისთვის ცალკე ითვლის და გამოსავალ ძაბვას შესავალს ადარებს. ზღვრულ სიხშირეზე გამოსავალი ძაბვა შესავალის დაახლოებით 71%-ია." params={[{ ...P('type', 'ფილტრი', '', 0, 0, 1), options: [{ value: 0, label: 'დაბალი სიხშირის გამტარი' }, { value: 1, label: 'მაღალი სიხშირის გამტარი' }] }, P('r', 'წინაღობა', 'Ω', 1000, 1, 1e7), P('c', 'ტევადობა', 'F', 1e-6, 1e-12, 1e-2)]} compute={filter} />;

const photo = (p: Params): Result => {
  const x = Array.from({ length: 61 }, (_, i) => 10 ** (i / 15)), at = (lux: number) => { const q = solveDC(vary(circuits.photo, { V1: { voltage: 5, current: 3 }, R1: { resistance: p.r } }, { R2: Math.log10(lux) })).part('R2'); return { u: q.v['1'] - q.v['2'], r: (q.v['1'] - q.v['2']) / q.i['1'] }; };
  return { chart: { series: [{ name: 'ძაბვა ფოტორეზისტორზე', x, y: x.map((l) => at(l).u), color: SIM }], xLog: true, xLabel: 'განათება, lx', yLabel: 'ძაბვა, V', yMax: 5.4, format: (v) => eng(v, 'V'), xFormat: (v) => eng(v, 'lx') },
    rows: [['წინაღობა 1 lx-ზე (სანთელი 1 მეტრზე)', eng(at(1).r, 'Ω')], ['წინაღობა 300 lx-ზე (განათებული ოთახი)', eng(at(300).r, 'Ω')], ['წინაღობა 10 000 lx-ზე (დღის სინათლე)', eng(at(10000).r, 'Ω')]] };
};
const PhotoAnalysis = () => <Analysis title="ანალიზი: როგორ გარდაიქმნება განათება ძაბვად?" intro="ფოტორეზისტორი ძაბვის გამყოფის ნაწილია, ამიტომ განათებასთან ერთად გამოსავალი ძაბვაც იცვლება. R1-ის წინაღობაზეა დამოკიდებული, რომელი განათების დროს შეიცვლება ძაბვა ყველაზე მეტად." params={[P('r', 'R1', 'Ω', 10000, 100, 1e7)]} compute={photo} />;

const diodeCurve = (p: Params): Result => {
  const run = (u: number) => { const q = solveDC(vary(short(circuits.diode, 'c13', 'FN12'), { V1: { voltage: u, current: 3 }, R1: { resistance: p.r } })).part('D1'); return [q.v.A - q.v.K, q.i.A]; };
  const top = Math.max(1, p.u), pts = steps(0, 4 * top, 120).map(run), here = run(p.u), lim = (p.u / p.r) * 1.15, x = pts.map((q) => q[0]), line = steps(0, 1, 40);
  return { chart: { series: [{ name: 'დიოდი', x: [...x.filter((_, i) => !i || x[i] > x[i - 1] + 1e-9), 1], y: [...pts.filter((_, i) => !i || x[i] > x[i - 1] + 1e-9).map((q) => mA(q[1])), mA(pts[120][1])], color: SIM }, { name: 'რეზისტორი: (U − UD)/R1', x: line, y: line.map((v) => mA(Math.max(0, p.u - v) / p.r)), color: FORMULA, dashed: true }], xLabel: 'ძაბვა დიოდზე, V', yLabel: 'დენი, mA', yMax: mA(lim), format: (v) => eng(v / 1e3, 'A'), xFormat: (v) => eng(v, 'V') },
    rows: [['ძაბვა დიოდზე', eng(here[0], 'V')], ['დენი', eng(here[1], 'A')], ['დიოდი ითბობს', eng(here[0] * here[1], 'W')], ['დენი უკუ ჩართვისას', 'თითქმის ნული']] };
};
const DiodeAnalysis = () => <Analysis title="ანალიზი: როგორ ვიპოვოთ დიოდის სამუშაო წერტილი?" intro="მრუდი დიოდში გამავალ დენს სხვადასხვა ძაბვის დროს გვიჩვენებს, ხოლო წყვეტილი წრფე რეზისტორის დენს. წრედის სამუშაო წერტილი მათ გადაკვეთაზე მდებარეობს." params={[P('u', 'კვების ძაბვა', 'V', 5, 0.8, 30), P('r', 'R1', 'Ω', 330, 50, 1e5)]} compute={diodeCurve} />;

const rectifier = (p: Params): Result => {
  const q = vary(circuits.rectifier, { G1: { frequency: p.f, amplitude: p.a }, C1: { capacitance: p.c, vMax: 500 }, R1: { resistance: p.r, power: 50 } }), sim = new Simulation(q), con = connections(q), id = (r: string) => q.parts.find((x) => x.ref === r)!.uuid, inN = con.netOfPin(id('G1'), '+'), outN = con.netOfPin(id('C1'), '+'), gnd = nodeName(con.netOfPin(id('G1'), '-'));
  const h = 1 / (200 * p.f), t: number[] = [], a: number[] = [], b: number[] = []; for (let i = 0; i < 800; i++) { sim.tick(h); t.push(sim.circuit.time * 1e3); a.push(sim.circuit.voltage(nodeName(inN)) - sim.circuit.voltage(gnd)); b.push(sim.circuit.voltage(nodeName(outN)) - sim.circuit.voltage(gnd)); }
  const last = b.slice(-200), hi = Math.max(...last), lo = Math.min(...last);
  return { chart: { series: [{ name: 'შესავალი', x: t, y: a, color: '#9aa8a2' }, { name: 'გამოსავალი', x: t, y: b, color: SIM }], xLabel: 'დრო, ms', yLabel: 'ძაბვა, V', yMin: -p.a * 1.1, yMax: p.a * 1.1, format: (v) => eng(v, 'V'), xFormat: (v) => `${v.toFixed(1)} ms` },
    rows: [['გამოსავალი ძაბვა, საშუალოდ', eng(last.reduce((s, v) => s + v, 0) / 200, 'V')], ['პულსაცია', eng(hi - lo, 'V')], ['დაკლება ამპლიტუდასთან', eng(p.a - hi, 'V')]] };
};
const RectifierAnalysis = () => <Analysis title="ანალიზი: როგორ ასწორებს ძაბვას კონდენსატორი?" intro="ტევადობა 100 nF-მდე შეამცირე და გამოსავალზე მხოლოდ ძაბვის დადებითი ნახევარპერიოდები დარჩება. თუ ტევადობა დიდია, კონდენსატორი პიკებს შორისაც ინარჩუნებს ძაბვას." params={[P('f', 'სიხშირე', 'Hz', 50, 10, 10000), P('a', 'ამპლიტუდა', 'V', 10, 1, 10), P('c', 'ტევადობა', 'F', 1e-4, 1e-9, 1e-2), P('r', 'დატვირთვა', 'Ω', 1000, 50, 1e6)]} compute={rectifier} />;

const thermistor = (p: Params): Result => {
  const x = steps(-20, 120, 70), at = (t: number) => { const q = solveDC(vary(circuits.thermistor, { V1: { voltage: 5, current: 3 }, R1: { resistance: p.r }, TH1: { r25: p.r25, beta: p.b } }, { TH1: t })).part('TH1'); return q.v['1'] - q.v['2']; };
  const y = x.map(at), slope = (t: number) => (at(t) - at(t + 1)) * 1e3, best = x.reduce((a, t) => (slope(t) > slope(a) ? t : a), 0);
  return { chart: { series: [{ name: 'ძაბვა თერმისტორზე', x, y, color: SIM }], xLabel: 'ტემპერატურა, °C', yLabel: 'ძაბვა, V', yMax: 5.4, format: (v) => eng(v, 'V'), xFormat: (v) => `${v.toFixed(0)} °C` },
    rows: [['ცვლილება ერთ გრადუსზე, 25 °C-თან', `${slope(25).toFixed(0)} mV`], ['ყველაზე მგრძნობიარეა', `${Math.round(best)} °C-თან`], ['ცვლილება ერთ გრადუსზე იქ', `${slope(best).toFixed(0)} mV`]] };
};
const ThermistorAnalysis = () => <Analysis title="ანალიზი: როგორ გარდაიქმნება ტემპერატურა ძაბვად?" intro="მრუდის დახრა ყველგან ერთნაირი არ არის. R1-ის წინაღობაზეა დამოკიდებული, რომელ ტემპერატურაზე შეცვლის ერთი გრადუსი ძაბვას ყველაზე მეტად." params={[P('r', 'R1', 'Ω', 10000, 100, 1e6), P('r25', 'წინაღობა 25 °C-ზე', 'Ω', 10000, 100, 1e6), P('b', 'მუდმივა B', 'K', 3950, 1500, 6000)]} compute={thermistor} />;
const gainCurve = (p: Params): Result => {
  const base = short(short({ ...circuits.transistor, parts: circuits.transistor.parts.filter((q) => q.ref !== 'RV1'), jumpers: circuits.transistor.jumpers.filter((j) => j.to === 'FN10') }, 'FP6', 'a7'), 'c15', 'c13'), at = (r1: number) => { const s = solveDC(vary(base, { V1: { voltage: p.u, current: 3 }, R1: { resistance: r1 }, Q1: { beta: p.b }, R2: { resistance: p.r2 } })).part('Q1'); return [s.i.B, s.i.C, s.v.C - s.v.E]; };
  const max = (p.u - 2) / p.r2, ib = steps(0.02, 2.2, 70).map((k) => (k * max) / p.b), pts = ib.map((i) => at((p.u - 0.7) / i)), here = at(p.r1);
  return { chart: { series: [{ name: 'კოლექტორის დენი', x: pts.map((q) => q[0] * 1e6), y: pts.map((q) => mA(q[1])), color: SIM }, { name: 'ფორმულა β · IB', x: pts.map((q) => q[0] * 1e6), y: pts.map((q) => mA(q[0] * p.b)), color: FORMULA, dashed: true }], xLabel: 'ბაზის დენი, µA', yLabel: 'კოლექტორის დენი, mA', yMax: mA(max) * 1.5, format: (v) => eng(v / 1e3, 'A'), xFormat: (v) => eng(v / 1e6, 'A') },
    rows: [[`ბაზის დენი, R1 = ${eng(p.r1, 'Ω')}`, eng(here[0], 'A')], ['კოლექტორის დენი', eng(here[1], 'A')], ['ძაბვა კოლექტორსა და ემიტერს შორის', eng(here[2], 'V')], ['რეჟიმი', here[2] < 0.3 ? 'ბოლომდე ღიაა (ჩამრთველი)' : here[1] < 1e-6 ? 'ჩაკეტილია' : 'აძლიერებს']] };
};
const TransistorAnalysis = () => <Analysis title="ანალიზი: რამდენად აძლიერებს ტრანზისტორი დენს?" intro="მცირე დენის დროს კოლექტორის დენი ბაზის დენს β-ჯერ აღემატება. შემდეგ დენს R2 რეზისტორი და შუქდიოდი ზღუდავს და მრუდი ჰორიზონტალური ხდება, რადგან ტრანზისტორი სრულად იხსნება." params={[P('u', 'კვების ძაბვა', 'V', 5, 3, 24), P('b', 'გაძლიერება β', '', 200, 10, 800), P('r1', 'R1 ბაზასთან', 'Ω', 100000, 1000, 1e7), P('r2', 'R2 კოლექტორთან', 'Ω', 220, 50, 1e5)]} compute={gainCurve} />;

/* ---------- კომპონენტები, ხელსაწყოები და გამოთვლა ---------- */
const capStep = (p: Params): Result => {
  const x = steps(0, p.t, 150), drop = (t: number, r: number) => p.i * r + (p.i * t) / p.c;
  return { chart: { series: [{ name: 'ნამდვილი კონდენსატორი', x: x.map((v) => v * 1e6), y: x.map((t) => drop(t, p.r) * 1e3), color: SIM }, { name: 'იდეალური, ESR = 0', x: x.map((v) => v * 1e6), y: x.map((t) => drop(t, 0) * 1e3), color: FORMULA, dashed: true }], xLabel: 'დრო იმპულსის დაწყებიდან, µs', yLabel: 'რამდენით დაეცა ძაბვა, mV', format: (v) => eng(v / 1e3, 'V'), xFormat: (v) => eng(v / 1e6, 's') },
    rows: [['მყისიერი ვარდნა ESR-ზე', eng(p.i * p.r, 'V')], ['მუხტის დაკლებით გამოწვეული ვარდნა', eng((p.i * p.t) / p.c, 'V')], ['კონდენსატორის სითბო იმპულსის დროს', eng(p.i * p.i * p.r, 'W')]] };
};
const CapStepAnalysis = () => <Analysis title="ანალიზი: რამდენით ეცემა ძაბვა იმპულსის დროს?" intro="ვთქვათ, მიკროსქემა კონდენსატორიდან უეცრად დიდ დენს იღებს. ESR-ის გამო ძაბვა ჯერ მყისიერად ეცემა, ხოლო შემდეგ თანდათან მცირდება, რადგან მუხტი იხარჯება. ჯერ კერამიკული კონდენსატორის მონაცემები (10 µF და 5 mΩ) შეიყვანე, შემდეგ ელექტროლიტურის (100 µF და 0,5 Ω) და შედეგები ერთმანეთს შეადარე." params={[P('i', 'იმპულსის დენი', 'A', 0.5, 1e-3, 100), P('t', 'ხანგრძლივობა', 's', 1e-5, 1e-8, 1), P('c', 'ტევადობა', 'F', 1e-4, 1e-9, 1), P('r', 'ESR', 'Ω', 0.5, 1e-4, 100)]} compute={capStep} />;

const debounce = (p: Params): Result => {
  const rc = p.r * p.c, d = bounce(Math.max(1e-4, rc * 1e3)), wait = rc * Math.LN2;
  return { chart: { series: [{ name: 'კონდენსატორის გარეშე', x: d.x, y: d.raw, color: '#b8c4bf' }, { name: 'კონდენსატორით', x: d.x, y: d.soft, color: SIM }], xLabel: 'დრო, ms', yLabel: 'ძაბვა, V', yMax: 5.6, format: (v) => eng(v, 'V'), xFormat: (v) => `${v.toFixed(1)} ms`, mark: { y: 2.5, text: 'ზღვარი, 2,5 V' } },
    rows: [['დროის მუდმივა RC', eng(rc, 's')], ['დათვლილი დაჭერები', `${d.m}${d.m === 1 ? '' : ' (უნდა იყოს 1)'}`], ['აშვებას შეამჩნევს დაგვიანებით', eng(wait, 's')]] };
};
const DebounceAnalysis = () => <Analysis title="ანალიზი: რა დროის მუდმივაა საჭირო?" intro="რხევისას კონტაქტი აქ ყველაზე დიდხანს 1,4 ms-ით წყდება. თუ დროის მუდმივა მცირეა, კონდენსატორი ამ დროშიც ასწრებს დამუხტვას და ერთი დაჭერა რამდენჯერმე ითვლება. თუ დროის მუდმივა ძალიან დიდია, ძაბვა ღილაკის აშვების შემდეგ დიდი დაგვიანებით იცვლება." params={[P('r', 'ამწევი რეზისტორი', 'Ω', 10000, 100, 1e6), P('c', 'ტევადობა', 'F', 1e-6, 1e-10, 1e-4)]} compute={debounce} />;

const mosTransfer = (p: Params): Result => {
  const base = short(circuits.mosfet, 'b15', 'b13'), at = (c: number) => { const s = solveDC(vary(base, { V1: { voltage: p.u, current: 3 }, R1: { resistance: p.r }, Q1: { vth: p.vt, kp: p.k } }, { RV1: c })).part('Q1'); return [s.v.G - s.v.S, s.i.D, s.v.D - s.v.S]; };
  const pts = steps(0, 1, 150).map(at), here = at(Math.min(1, p.g / p.u)), top = Math.max(...pts.map((q) => q[1]));
  return { chart: { series: [{ name: 'დენი წრედში', x: pts.map((q) => q[0]), y: pts.map((q) => mA(q[1])), color: SIM }, { name: 'ფორმულა k/2 · (U − Uზღვ)²', x: pts.map((q) => q[0]), y: pts.map((q) => mA((p.k / 2) * Math.max(0, q[0] - p.vt) ** 2)), color: FORMULA, dashed: true }], xLabel: 'ძაბვა ჩამკეტზე, V', yLabel: 'ჩამდენის დენი, mA', yMax: mA(Math.max(top, 1e-6)) * 1.4, format: (v) => eng(v / 1e3, 'A'), xFormat: (v) => eng(v, 'V') },
    rows: [[`დენი, როცა ჩამკეტზე ${eng(Math.min(p.g, p.u), 'V')}-ია`, eng(here[1] < 1e-9 ? 0 : here[1], 'A')], ['ძაბვა ტრანზისტორზე', eng(here[2], 'V')], ['ტრანზისტორის სითბო', eng(here[1] < 1e-9 ? 0 : here[1] * here[2], 'W')], ['არხის წინაღობა', here[1] < 1e-7 ? 'ჩაკეტილია' : eng(here[2] / here[1], 'Ω')]] };
};
const MosAnalysis = () => <Analysis title="ანალიზი: როგორ არის დამოკიდებული დენი ჩამკეტის ძაბვაზე?" intro="ზღვრულ ძაბვამდე დენი ნულის ტოლია, ხოლო შემდეგ კვადრატული კანონით იზრდება. ბოლოს დენს რეზისტორი და შუქდიოდი ზღუდავს და მრუდი ჰორიზონტალური ხდება, რადგან ტრანზისტორი სრულად იხსნება." params={[P('g', 'ჩამკეტის ძაბვა', 'V', 2.4, 0, 20), P('u', 'კვების ძაბვა', 'V', 5, 3, 20), P('r', 'R1', 'Ω', 220, 22, 1e5), P('vt', 'ზღვრული ძაბვა', 'V', 2.1, 0.5, 5), P('k', 'კოეფიციენტი k', 'A/V²', 0.15, 0.01, 10)]} compute={mosTransfer} />;

const pwmWave = (p: Params): Result => {
  // დამყარებული რეჟიმი: ერთი პერიოდის ბოლოს ძაბვა საწყის მნიშვნელობას უბრუნდება
  const T = 1 / p.f, tau = p.r * p.c, on = (p.d / 100) * T, off = T - on, a = Math.exp(-on / tau), b = Math.exp(-off / tau), hi = (p.u * (1 - a)) / (1 - a * b), lo = hi * b;
  const at = (t: number) => { const q = ((t % T) + T) % T; return q < on ? p.u + (lo - p.u) * Math.exp(-q / tau) : hi * Math.exp(-(q - on) / tau); }, unit = T < 1e-3 ? 1e6 : T < 1 ? 1e3 : 1, x = steps(0, 3 * T, 900).slice(0, -1);
  return { chart: { series: [{ name: 'PWM სიგნალი', x: x.map((t) => t * unit), y: x.map((t) => (((t % T) + T) % T < on ? p.u : 0)), color: FORMULA }, { name: 'ფილტრის გამოსავალი', x: x.map((t) => t * unit), y: x.map(at), color: SIM }], xLabel: `დრო, ${unit === 1e6 ? 'µs' : unit === 1e3 ? 'ms' : 's'}`, yLabel: 'ძაბვა, V', yMin: 0, yMax: p.u * 1.1, format: (v) => eng(v, 'V'), xFormat: (v) => eng(v / unit, 's') },
    rows: [['იმპულსის ხანგრძლივობა', eng(on, 's')], ['საშუალო ძაბვა D · U', eng((p.d / 100) * p.u, 'V')], ['პულსაცია', eng(hi - lo, 'V')], ['დროის მუდმივა RC', eng(tau, 's')]] };
};
const PwmAnalysis = () => <Analysis title="ანალიზი: როგორ იქცევა იმპულსები მუდმივ ძაბვად?" intro="საშუალო ძაბვას მხოლოდ შევსების კოეფიციენტი განსაზღვრავს. პულსაცია კი მით ნაკლებია, რაც მეტია სიხშირე და ფილტრის დროის მუდმივა. სიხშირის ათჯერ გაზრდა სცადე." params={[P('u', 'იმპულსის ძაბვა', 'V', 5, 0.1, 400), P('d', 'შევსება, %', '', 30, 1, 99), P('f', 'სიხშირე', 'Hz', 1000, 0.01, 1e7), P('r', 'რეზისტორი', 'Ω', 1000, 0.1, 1e7), P('c', 'კონდენსატორი', 'F', 1e-6, 1e-12, 1)]} compute={pwmWave} />;

const boardLoss = (p: Params): Result => {
  const wire = (0.0175 * p.l) / (Math.PI * 0.3 ** 2), R = p.n * p.rc + wire, x = steps(0, Math.max(1, p.i * 2), 60);
  return { chart: { series: [{ name: 'დაკარგული ძაბვა', x, y: x.map((i) => i * R * 1e3), color: SIM }], xLabel: 'დენი, A', yLabel: 'დაკარგული ძაბვა, mV', format: (v) => eng(v / 1e3, 'V'), xFormat: (v) => eng(v, 'A') },
    rows: [['კონტაქტების წინაღობა ერთად', eng(p.n * p.rc, 'Ω')], ['სადენის წინაღობა (0,6 mm)', eng(wire, 'Ω')], [`დაკარგული ძაბვა ${eng(p.i, 'A')}-ზე`, eng(p.i * R, 'V')], ['ერთი კონტაქტის სითბო', eng(p.i * p.i * p.rc, 'W')]] };
};
const BoardAnalysis = () => <Analysis title="ანალიზი: რა ძაბვა ეცემა კონტაქტებზე?" intro="თითოეულ სადენს ორი კონტაქტი აქვს. 10 mA დენის დროს მათი წინაღობა შეუმჩნეველია, ხოლო რამდენიმე ამპერის შემთხვევაში გათვალისწინება სჭირდება." params={[P('i', 'დენი', 'A', 0.5, 1e-3, 5), P('n', 'კონტაქტების რაოდენობა', '', 6, 1, 100), P('rc', 'ერთი კონტაქტის წინაღობა', 'Ω', 0.02, 1e-3, 10), P('l', 'სადენის სიგრძე', 'm', 0.3, 0.01, 100)]} compute={boardLoss} />;

const packs = [{ name: '2 × AA', u: 3, r: 0.4, q: 2.5, max: 2, color: SIM }, { name: '9 V ბატარეა', u: 9, r: 1.7, q: 0.5, max: 0.5, color: FORMULA }, { name: 'CR2032', u: 3, r: 15, q: 0.22, max: 0.015, color: '#2463b5' }, { name: 'ლითიუმ-იონი', u: 3.7, r: 0.05, q: 2.5, max: 10, color: '#7a3f98' }];
const packLoad = (p: Params): Result => {
  const x = steps(-3, 0.5, 120).map((e) => 10 ** e), share = (b: (typeof packs)[number], i: number) => Math.max(0, 100 * (1 - (i * b.r) / b.u)), last = (h: number) => (h >= 48 ? `${(h / 24).toFixed(0)} დღე` : h >= 1 ? `${h.toFixed(1)} საათი` : `${(h * 60).toFixed(0)} წუთი`);
  return { chart: { series: packs.map((b) => ({ name: b.name, x, y: x.map((i) => share(b, i)), color: b.color })), xLabel: 'დენი, A', yLabel: 'რა ნაწილი აღწევს დატვირთვამდე, %', yMax: 108, xLog: true, format: (v) => `${v.toFixed(0)}%`, xFormat: (v) => eng(v, 'A') },
    rows: packs.map((b) => { const u = b.u - p.i * b.r; return [`${b.name}, ${eng(p.i, 'A')}`, u <= b.u * 0.5 || p.i > b.max ? 'ამდენს ვერ გასცემს' : `${u.toFixed(2)} V, ${last(b.q / p.i)}`] as [string, string]; }) };
};
const PackAnalysis = () => <Analysis title="ანალიზი: რომელი ელემენტი ავირჩიოთ?" intro="შიდა წინაღობის გამო ძაბვის ნაწილი ელემენტის შიგნით ეცემა. ღილაკიანი ელემენტი უკვე ათობით მილიამპერის გაცემას ვერ ახერხებს, ხოლო ლითიუმ-იონის აკუმულატორი რამდენიმე ამპერსაც თავისუფლად გასცემს. მუშაობის დრო ტევადობის მიხედვით არის შეფასებული, ხოლო დიდი დენის დროს ის რეალურად ნაკლები იქნება." params={[P('i', 'დატვირთვის დენი', 'A', 0.02, 1e-6, 5)]} compute={packLoad} />;

const OCV = [3, 3.45, 3.58, 3.64, 3.68, 3.72, 3.78, 3.86, 3.95, 4.06, 4.2];
const liCharge = (p: Params): Result => {
  const ocv = (s: number) => { const k = Math.min(9, Math.floor(s * 10)); return OCV[k] + (OCV[k + 1] - OCV[k]) * (s * 10 - k); }, h = 0.0025, x: number[] = [], u: number[] = [], i: number[] = []; let s = 0, cc = 0, t = 0, wh = 0;
  while (t < 60) { const e = ocv(s), c = Math.min(p.i, (4.2 - e) / p.r); if (c >= p.i) cc = t; if (c < p.q / 20) break; x.push(t); u.push(e + c * p.r); i.push(c); wh += (e + c * p.r) * c * h; s = Math.min(1, s + (c * h) / p.q); t += h; }
  const time = (v: number) => (v >= 1 ? `${Math.floor(v)} სთ ${Math.round((v % 1) * 60)} წთ` : `${Math.round(v * 60)} წთ`);
  return { chart: { series: [{ name: 'ძაბვა, V', x, y: u, color: SIM }, { name: 'დენი, A', x, y: i, color: FORMULA }], xLabel: 'დრო, საათი', yLabel: 'ძაბვა (V) და დენი (A)', yMax: Math.max(4.8, p.i * 1.15), format: (v) => v.toFixed(2), xFormat: (v) => time(v) },
    rows: [['მუდმივი დენის ეტაპი', time(cc)], ['სრული დრო', time(t)], ['მიღებული მუხტი', `${Math.round(s * 100)}%`], ['დახარჯული ენერგია', `${wh.toFixed(1)} Wh`]] };
};
const ChargeCurveAnalysis = () => <Analysis title="ანალიზი: რა ორ ეტაპად იმუხტება აკუმულატორი?" intro="პირველ ეტაპზე დენი მუდმივია, ხოლო ძაბვა იზრდება. როდესაც ძაბვა 4,2 V-ს მიაღწევს, ის აღარ იცვლება და დენი თანდათან მცირდება. დამუხტვა მაშინ სრულდება, როდესაც დენი ტევადობის მეოცედამდე შემცირდება. ძაბვის მრუდი ტიპურ აკუმულატორს შეესაბამება." params={[P('q', 'ტევადობა', 'Ah', 2.5, 0.05, 100), P('i', 'დამტენის დენი', 'A', 1.25, 0.01, 100), P('r', 'შიდა წინაღობა', 'Ω', 0.1, 0.005, 2)]} compute={liCharge} />;

const regulator = (p: Params): Result => {
  const x = steps(0, p.u, 80), lin = (o: number) => (p.u - o) * p.i, sw = (o: number) => o * p.i * (1 / 0.9 - 1), o = Math.min(p.o, p.u);
  return { chart: { series: [{ name: 'წრფივი რეგულატორი', x, y: x.map(lin), color: FORMULA }, { name: 'იმპულსური, 90%', x, y: x.map(sw), color: SIM }], xLabel: 'გამოსავალი ძაბვა, V', yLabel: 'გამოყოფილი სიმძლავრე, W', format: (v) => eng(v, 'W'), xFormat: (v) => eng(v, 'V') },
    rows: [['დატვირთვის სიმძლავრე', eng(o * p.i, 'W')], ['წრფივ რეგულატორზე გამოიყოფა', eng(lin(o), 'W')], ['წრფივი რეგულატორის მარგი ქმედების კოეფიციენტი', `${Math.round((o / p.u) * 100)}%`], ['იმპულსურ ბლოკში გამოიყოფა', eng(sw(o), 'W')]] };
};
const RegulatorAnalysis = () => <Analysis title="ანალიზი: რა სიმძლავრე გამოიყოფა რეგულატორზე?" intro="გრაფიკზე ორი სახის კვების ბლოკი ერთმანეთს არის შედარებული. წრფივ რეგულატორზე შესავალი და გამოსავალი ძაბვების სხვაობა ეცემა, ამიტომ რაც ნაკლებია გამოსავალი ძაბვა, მით მეტი სითბო გამოიყოფა. იმპულსურ კვების ბლოკში კი დანაკარგი დატვირთვის სიმძლავრის პროპორციულია." params={[P('u', 'შესავალი ძაბვა', 'V', 12, 3, 60), P('o', 'გამოსავალი ძაბვა', 'V', 5, 0, 60), P('i', 'დენი', 'A', 1, 0.01, 10)]} compute={regulator} />;

const ddsWave = (p: Params): Result => {
  const n = Math.round(p.n), L = 2 ** (Math.round(p.b) - 1) - 0.5, q = (k: number) => (5 * (Math.floor(Math.sin((2 * Math.PI * k) / n) * L + 1e-9) + 0.5)) / L, t = steps(0, 1, 600), y = t.map((v) => q(Math.floor(v * n + 1e-9))), s = t.map((v) => 5 * Math.sin(2 * Math.PI * v)), err = Math.max(...Array.from({ length: n }, (_, k) => Math.abs(q(k) - 5 * Math.sin((2 * Math.PI * k) / n))));
  return { chart: { series: [{ name: 'გარდამქმნელის გამოსავალი', x: t, y, color: SIM }, { name: 'იდეალური სინუსოიდა', x: t, y: s, color: FORMULA, dashed: true }], xLabel: 'დრო, პერიოდის ნაწილი', yLabel: 'ძაბვა, V', yMin: -5.8, yMax: 5.8, format: (v) => eng(v, 'V'), xFormat: (v) => v.toFixed(2) },
    rows: [['დონეების რაოდენობა', `${2 ** Math.round(p.b)}`], ['უმცირესი საფეხური', eng(5 / L, 'V')], ['დონის უდიდესი ცდომილება', eng(err, 'V')], ['პირველი ზედმეტი სიხშირე', `${n - 1} · f`]] };
};
const DdsAnalysis = () => <Analysis title="ანალიზი: როგორ მიიღება საფეხურებისგან სინუსოიდა?" intro="ჯერ ბიტების რაოდენობა გაზარდე, ხოლო შემდეგ სინჯების. ბიტები დონის სიზუსტეს განსაზღვრავს, ხოლო სინჯების რაოდენობა იმას, რამდენად ადვილად მოაშორებს ფილტრი საფეხურებს." params={[P('b', 'ბიტები', '', 4, 2, 14), P('n', 'სინჯი ერთ პერიოდში', '', 16, 4, 256)]} compute={ddsWave} />;

const scanTime = (p: Params): Result => {
  const x = steps(p.f / 5, p.f * 2, 150), T = (f: number, n: number) => (p.m * 1e6) / (n * f), line = (n: number, name: string, color: string, dashed?: boolean) => ({ name, x, y: x.map((f) => T(f, n)), color, dashed });
  return { chart: { series: [line(p.n, `${p.n} არხი`, SIM), line(p.n * 2, `${p.n * 2} არხი`, FORMULA, true)], xLabel: 'სინჯების სიხშირე, Hz', yLabel: 'ჩანაწერის სიგრძე, s', format: (v) => eng(v, 's'), xFormat: (v) => eng(v, 'Hz') },
    rows: [['ჩანაწერის სიგრძე', eng(T(p.f, p.n), 's')], ['ორ სინჯს შორის', eng(1 / p.f, 's')], ['სიგნალი, რომელსაც სანდოდ აჩვენებს', `${eng(p.f / 4, 'Hz')}-მდე`]] };
};
const ScanAnalysis = () => <Analysis title="ანალიზი: რამდენ ხანს ეყოფა ხელსაწყოს მეხსიერება?" intro="სინჯების სიხშირე გაზარდე და დააკვირდი, როგორ მოკლდება ჩანაწერი. ერთი და იგივე მეხსიერება ან ზუსტ დროს იძლევა, ან გრძელ ჩანაწერს." params={[P('m', 'მეხსიერება, Mbit', '', 16, 1, 512), P('n', 'არხების რაოდენობა', '', 8, 1, 16), P('f', 'სინჯების სიხშირე', 'Hz', 2.4e7, 1e5, 5e8)]} compute={scanTime} />;

const loading = (p: Params): Result => {
  const x = steps(2, 8, 140).map((e) => 10 ** e), err = (r: number, m: number) => (100 * r) / (r + m);
  return { chart: { series: [{ name: `ხელსაწყო ${eng(p.m, 'Ω')}`, x, y: x.map((r) => err(r, p.m)), color: SIM }, { name: 'ძველი ისრიანი, 200 kΩ', x, y: x.map((r) => err(r, 2e5)), color: FORMULA, dashed: true }], xLabel: 'წრედის წინაღობა გაზომვის წერტილში, Ω', yLabel: 'ცდომილება, %', yMax: 105, xLog: true, format: (v) => `${v.toPrecision(2)}%`, xFormat: (v) => eng(v, 'Ω') },
    rows: [['ნამდვილი ძაბვა', eng(p.u, 'V')], ['ხელსაწყო აჩვენებს', eng((p.u * p.m) / (p.r + p.m), 'V')], ['ცდომილება', `${err(p.r, p.m).toPrecision(2)}%`]] };
};
const LoadingAnalysis = () => <Analysis title="ანალიზი: როგორ ცვლის ვოლტმეტრი გასაზომ ძაბვას?" intro="ვოლტმეტრი წრედს დამატებით რეზისტორად უერთდება. თუ წრედის წინაღობა რამდენიმე კილოომია, ეს შეუმჩნეველია, ხოლო მეგაომების შემთხვევაში გაზომვის შედეგი შესამჩნევად იცვლება." params={[P('u', 'ნამდვილი ძაბვა', 'V', 2.5, 0.01, 100), P('r', 'წრედის წინაღობა', 'Ω', 5e5, 100, 1e8), P('m', 'ხელსაწყოს წინაღობა', 'Ω', 1e7, 1e4, 1e9)]} compute={loading} />;

const bandwidth = (p: Params): Result => {
  const T = 1 / p.f, tau = 1 / (2 * Math.PI * p.bw), q = Math.exp(-T / 2 / tau), hi = 1 / (1 + q), t = steps(0, 2 * T, 800), ideal = t.map((v) => ((v / T) % 1 < 0.5 ? 1 : 0)), seen = t.map((v) => { const k = (v / T) % 1; return k < 0.5 ? 1 - hi * Math.exp((-k * T) / tau) : hi * Math.exp((-(k - 0.5) * T) / tau); }), k = T < 1e-6 ? 1e9 : T < 1e-3 ? 1e6 : 1e3, un = k === 1e9 ? 'ns' : k === 1e6 ? 'µs' : 'ms';
  return { chart: { series: [{ name: 'სიგნალი', x: t.map((v) => v * k), y: ideal, color: '#b8c4bf' }, { name: 'რას ვხედავთ', x: t.map((v) => v * k), y: seen, color: SIM }], xLabel: `დრო, ${un}`, yLabel: 'ძაბვა, V', yMax: 1.15, format: (v) => eng(v, 'V'), xFormat: (v) => `${v.toPrecision(3)} ${un}` },
    rows: [['ხელსაწყოს ფრონტი, 10%-დან 90%-მდე', eng(0.35 / p.bw, 's')], ['სასურველი გამტარობის ზოლი', `${eng(5 * p.f, 'Hz')} ან მეტი`], ['ზოლი ჩვენი არჩევანით', p.bw >= 5 * p.f ? 'საკმარისია' : 'ფორმა დამახინჯდება']] };
};
const BandwidthAnalysis = () => <Analysis title="ანალიზი: რამდენად სწრაფი ხელსაწყო გვჭირდება?" intro="ოსცილოსკოპის შესავალი წრედი სწრაფ ცვლილებას ამრგვალებს. მართკუთხა სიგნალის ფორმის სწორად საჩვენებლად ხელსაწყოს გამტარობის ზოლი სიგნალის სიხშირეზე სულ მცირე ხუთჯერ მეტი უნდა იყოს." params={[P('f', 'სიგნალის სიხშირე', 'Hz', 1e7, 1, 1e9), P('bw', 'გამტარობის ზოლი', 'Hz', 5e7, 1e3, 1e10)]} compute={bandwidth} />;

const stepping = (p: Params): Result => {
  const rc = p.r * p.c, end = 3 * rc, h = end / Math.round(p.n), t = Array.from({ length: Math.round(p.n) + 1 }, (_, k) => k * h), eu = [0], tr = [0]; for (let k = 1; k < t.length; k++) { const a = h / rc; eu.push((eu[k - 1] + a * p.u) / (1 + a)); tr.push((tr[k - 1] * (1 - a / 2) + a * p.u) / (1 + a / 2)); }
  const x = steps(0, end, 200), exact = (v: number) => p.u * (1 - Math.exp(-v / rc)), worse = (y: number[]) => Math.max(...y.map((v, k) => Math.abs(v - exact(t[k])))), k = end < 1e-3 ? 1e6 : end < 1 ? 1e3 : 1, un = k === 1e6 ? 'µs' : k === 1e3 ? 'ms' : 's';
  return { chart: { series: [{ name: 'ზუსტი ამოხსნა', x: x.map((v) => v * k), y: x.map(exact), color: '#9aa8a2' }, { name: 'ეილერი', x: t.map((v) => v * k), y: eu, color: FORMULA }, { name: 'ტრაპეციების წესი', x: t.map((v) => v * k), y: tr, color: SIM }], xLabel: `დრო, ${un}`, yLabel: 'ძაბვა კონდენსატორზე, V', format: (v) => eng(v, 'V'), xFormat: (v) => `${v.toPrecision(3)} ${un}` },
    rows: [['ბიჯი', eng(h, 's')], ['ეილერის უდიდესი ცდომილება', eng(worse(eu), 'V')], ['ტრაპეციების უდიდესი ცდომილება', eng(worse(tr), 'V')]] };
};
const SteppingAnalysis = () => <Analysis title="ანალიზი: როგორ მოქმედებს სიზუსტეზე გამოთვლის ბიჯი?" intro="პროგრამა დამუხტვის უწყვეტ პროცესს ცალკეულ ნაბიჯებად ითვლის. გააორმაგე ნაბიჯების რაოდენობა და შეადარე ცდომილებები: ეილერის მეთოდის შემთხვევაში ის დაახლოებით ორჯერ მცირდება, ხოლო ტრაპეციების მეთოდისა ოთხჯერ." params={[P('n', 'ნაბიჯების რაოდენობა', '', 6, 2, 1000), P('u', 'ძაბვა', 'V', 5, 0.1, 100), P('r', 'წინაღობა', 'Ω', 1000, 1, 1e7), P('c', 'ტევადობა', 'F', 1e-6, 1e-12, 1)]} compute={stepping} />;

const sweepAc = (p: Params): Result => {
  const x = steps(0, 5, 150).map((e) => 10 ** e), fc = (r: number) => 1 / (2 * Math.PI * r * p.c), list = [p.r / 2, p.r, p.r * 2], colors = ['#2463b5', SIM, FORMULA], g = (f: number, r: number) => Math.max(-60, -10 * Math.log10(1 + (f / fc(r)) ** 2));
  return { chart: { series: list.map((r, i) => ({ name: `R1 = ${eng(r, 'Ω')}`, x, y: x.map((f) => g(f, r)), color: colors[i] })), xLabel: 'სიხშირე, Hz', yLabel: 'გადაცემა, dB', yMin: -60, yMax: 6, xLog: true, format: (v) => `${v.toFixed(1)} dB`, xFormat: (v) => eng(v, 'Hz') },
    rows: list.map((r) => [`ზღვრული სიხშირე, R1 = ${eng(r, 'Ω')}`, eng(fc(r), 'Hz')] as [string, string]) };
};
const SweepAnalysis = () => <Analysis title="ანალიზი: რა შედეგი უნდა მივიღოთ SPICE-ის საშუალებით?" intro="ეს გრაფიკი ფორმულით არის აგებული. იგივე წრედი SPICE-ში გამოთვალე, R1-ის მნიშვნელობებად 500, 1k და 2k მიუთითე, გამოსავალი ძაბვა შესავალზე გაყავი და მიღებული მრუდები ამ გრაფიკს შეადარე." params={[P('r', 'R1', 'Ω', 1000, 10, 1e6), P('c', 'C1', 'F', 1e-6, 1e-11, 1e-3)]} compute={sweepAc} />;

const SpreadAnalysis = () => <Analysis title="ანალიზი: რამდენად ზუსტი იქნება ძაბვის გამყოფი?" intro="ორივე რეზისტორი ერთდროულად ზღვრულ მნიშვნელობას იღებს, ოღონდ საპირისპირო მიმართულებით. ეს ყველაზე ცუდი შემთხვევაა, რომელსაც მოცემული ტოლერანსი უშვებს." params={[P('u', 'კვების ძაბვა', 'V', 5, 0.1, 100), P('r1', 'R₁', 'Ω', 1000, 1, 1e7), P('r2', 'R₂', 'Ω', 1000, 1, 1e7)]} compute={spreadLine} />;
const MeterLcAnalysis = () => <Analysis title="ანალიზი: რომელ სიხშირეზე გავზომოთ კონდენსატორი?" intro="დაბალ სიხშირეზე წინაღობას ტევადობა განსაზღვრავს, მაღალზე კი მხოლოდ ESR რჩება. საზომი სიხშირე ისე უნდა ავირჩიოთ, რომ მრუდი ჯერ კიდევ იდეალურს ემთხვეოდეს." params={[P('c', 'ტევადობა', 'F', 1e-6, 1e-12, 1e-2), P('r', 'ESR', 'Ω', 0.5, 1e-3, 100)]} compute={lcRead} />;
const DutyAnalysis = () => <Analysis title="ანალიზი: როგორ ცვლის სპექტრს იმპულსის სიგანე?" intro="50%-იანი შევსების დროს ლუწი ჰარმონიკები ქრება. შევსება შეამცირე და დააკვირდი, როგორ ჩნდება ისინი და როგორ ნაწილდება სიმძლავრე უფრო მაღალ სიხშირეებზე." params={[P('u', 'მაღალი დონე', 'V', 5, 0.1, 100), P('d', 'შევსება, %', '', 50, 1, 99)]} compute={dutySpectrum} />;
const ChanceAnalysis = () => <Analysis title="ანალიზი: რამდენად იფანტება ფილტრის სიხშირე?" intro="1 kΩ რეზისტორისა და 1 µF კონდენსატორისგან შედგენილი ფილტრი მრავალჯერ შემთხვევითი მნიშვნელობებით ითვლება. ტოლერანსი შეცვალე და ნახე, რომელი დეტალი ფანტავს შედეგს უფრო მეტად." params={[P('r', 'რეზისტორის ტოლერანსი, %', '', 5, 0.1, 20), P('c', 'კონდენსატორის ტოლერანსი, %', '', 10, 0.1, 50), P('n', 'ეგზემპლარების რაოდენობა', '', 500, 20, 5000)]} compute={cutoffs} />;
const TimerAnalysis = () => <Analysis title="ანალიზი: ემთხვევა თუ არა ტაიმერის სიხშირე ფორმულას?" intro="გრაფიკი სახელოსნოს ძრავით ითვლება. პირველი იმპულსი უფრო გრძელია, რადგან კონდენსატორი თავიდან ნულიდან იმუხტება და არა კვების მესამედიდან." params={[P('r1', 'R₁', 'Ω', 10000, 500, 1e6), P('r2', 'R₂', 'Ω', 68000, 500, 1e6), P('c', 'ტევადობა', 'F', 1e-5, 1e-10, 1e-3)]} compute={timerRun} />;

/** ზედაპირთან ველი სფეროს რადიუსის მიხედვით. */
const tipField = (p: Params): Result => {
  const x = steps(p.r / 5, p.r * 5, 160), E = (r: number) => p.f / r; return { chart: { series: [{ name: 'ველი ზედაპირთან', x: x.map((r) => r * 1000), y: x.map((r) => E(r) / 1e6), color: SIM }, { name: 'ჰაერის გარღვევა', x: [x[0] * 1000, x[160] * 1000], y: [3, 3], color: FORMULA }], xLabel: 'რადიუსი, mm', yLabel: 'E, MV/m', yMin: 0, format: (v) => `${v.toFixed(2)} MV/m`, xFormat: (v) => `${v.toFixed(2)} mm` },
    rows: [[`ველი ${eng(p.r, 'm')} რადიუსის ზედაპირთან`, eng(E(p.r), 'V/m')], ['გარღვევის პოტენციალი ამ რადიუსზე', eng(3e6 * p.r, 'V')], ['რადიუსი, რომელზეც გვირგვინი იწყება', eng(p.f / 3e6, 'm')], ['ჰაერი ირღვევა', E(p.r) > 3e6 ? 'დიახ' : 'არა']] };
};
export const PointsAnalysis = () => <Analysis title="ანალიზი: რა რადიუსზე ჩნდება გვირგვინი?" intro="გამტარის პოტენციალი შეცვალე და ნახე, რადიუსის რა მნიშვნელობაზე აჭარბებს ველი 3 MV/m-ს. მოდელი მარტო მდგომ სფეროს აღწერს: E = φ/R." params={[P('f', 'პოტენციალი φ', 'V', 10000, 100, 1e6), P('r', 'რადიუსი R', 'm', 0.005, 1e-5, 1)]} compute={tipField} />;
const domeRise = (p: Params): Result => {
  const C = p.r / K, tau = p.l * C, end = p.i * p.l, top = 3e6 * p.r, t = steps(0, Math.min(5 * tau, (3 * top * C) / p.i), 200), u = (s: number) => end * (1 - Math.exp(-s / tau)), hit = end > top ? -tau * Math.log(1 - top / end) : NaN;
  return { chart: { series: [{ name: 'გუმბათის ძაბვა', x: t, y: t.map((s) => Math.min(top, u(s)) / 1e3), color: SIM }, { name: 'გაჟონვის გარეშე', x: t, y: t.map((s) => Math.min(top * 1.15, (p.i * s) / C) / 1e3), color: FORMULA }], xLabel: 'დრო, s', yLabel: 'U, kV', yMin: 0, format: (v) => `${v.toFixed(1)} kV`, xFormat: (v) => eng(v, 's') },
    rows: [['ტევადობა C = R/k', eng(C, 'F')], ['გარღვევის ძაბვა', eng(top, 'V')], ['ძაბვა, რომელზეც გაჟონვა დენს უტოლდება', eng(end, 'V')], ['დრო გარღვევამდე', Number.isNaN(hit) ? 'გარღვევამდე ვერ აღწევს' : eng(hit, 's')], ['ენერგია გარღვევისას', eng((C * Math.min(top, end) ** 2) / 2, 'J')]] };
};
export const MachineAnalysis = () => <Analysis title="ანალიზი: როგორ იზრდება გუმბათის ძაბვა?" intro="ღვედის დენი, გუმბათის რადიუსი და გაჟონვის წინაღობა შეცვალე. ერთი მრუდი გაჟონვას ითვალისწინებს, ხოლო მეორე იდეალურ, სრულიად მშრალ ჰაერს აღწერს." params={[P('i', 'ღვედის დენი I', 'A', 3.5e-7, 1e-8, 1e-4), P('r', 'გუმბათის რადიუსი R', 'm', 0.05, 0.02, 3), P('l', 'გაჟონვის წინაღობა', 'Ω', 5e11, 1e9, 1e14)]} compute={domeRise} />;
/** დალზიელის ემპირიული წესი: I = 116/√t, mA, 8 ms-დან 5 s-მდე. */
const shock = (p: Params): Result => {
  const R = bodyR(p.u, 0) + p.x, I = (p.u / R) * 1000, t = Array.from({ length: 121 }, (_, i) => 0.01 * 500 ** (i / 120)), lim = (s: number) => 116 / Math.sqrt(s), safe = (116 / I) ** 2;
  return { chart: { series: [{ name: 'ფიბრილაციის ზღვარი', x: t, y: t.map(lim), color: '#c62f2f' }, { name: 'დენი სხეულში', x: [0.01, 5], y: [I, I], color: SIM }], xLabel: 'დრო, s', yLabel: 'I, mA', yMin: 0, format: (v) => `${v.toFixed(1)} mA`, xFormat: (v) => eng(v, 's') },
    rows: [['სხეულის წინაღობა ამ ძაბვაზე', eng(bodyR(p.u, 0), 'Ω')], ['დენი სხეულში', eng(I / 1000, 'A')], ['ზღვარს აღწევს', safe > 5 ? '5 წამში ვერ აღწევს' : eng(safe, 's')], ['დიფერენციალური ამომრთველის დრო', I >= 150 ? '40 ms ან ნაკლები' : I >= 30 ? '300 ms ან ნაკლები' : 'დენი 30 mA-ზე ნაკლებია'], ['ხელის გაშვება', I > 10 ? 'შეიძლება ვერ შევძლოთ' : 'შეგვიძლია']] };
};
export const SafetyAnalysis = () => <Analysis title="ანალიზი: რამდენი დრო აქვს დამცავ მოწყობილობას?" intro="ძაბვა ან დამატებითი წინაღობა შეცვალე. წითელი მრუდი იმ დენს აჩვენებს, რომელიც მოცემულ დროში გულის რიტმს შეიძლება ურევდეს. ეს სტატისტიკური შეფასებაა და უსაფრთხოების გარანტია არ არის." params={[P('u', 'ძაბვა U', 'V', 220, 1, 1000), P('x', 'დამატებითი წინაღობა', 'Ω', 0, 0, 1e7)]} compute={shock} />;

export const analyses: Record<string, (() => ReactElement) | undefined> = {
  families: more.GatePowerAnalysis, force: more.ForceAnalysis, ferro: more.LoopAnalysis, earthfield: more.EarthAnalysis, motional: more.RailAnalysis, eddy: more.SheetAnalysis, transformer: more.LineAnalysis, motors: more.MotorAnalysis, emwave: more.WaveAnalysis,
  lamp: more.LampAnalysis, liquids: more.BathAnalysis, plasma: more.PaschenAnalysis, vacuum: more.ValveAnalysis, thermo: more.CoupleAnalysis, piezo: more.PiezoAnalysis,
  points: PointsAnalysis, machines: MachineAnalysis, safety: SafetyAnalysis,
  coulomb: CoulombAnalysis, gauss: GaussAnalysis, work: WorkAnalysis, potential: PotentialAnalysis, kirchhoff: KirchhoffAnalysis, voltage: BatteryAnalysis, current: DriftAnalysis, resistance: WireAnalysis, ohm: OhmAnalysis,
  rheostat: RheostatAnalysis, series: SeriesAnalysis, divider: DividerAnalysis, parallel: ParallelAnalysis, sources: SourcesAnalysis, idealsource: IdealSourceAnalysis, capacitor: PlatesAnalysis, rc: ChargeAnalysis, capjoin: CapjoinAnalysis,
  fieldcurrent: FieldAnalysis, coil: CoilAnalysis, relay: RelayAnalysis, ac: AcAnalysis, filter: FilterAnalysis, decibel: DecibelAnalysis, rl: RlAnalysis, rlc: RlcAnalysis, lc: LcAnalysis, photo: PhotoAnalysis, thermistor: ThermistorAnalysis, diode: DiodeAnalysis, rectifier: RectifierAnalysis, led: LedAnalysis, transistor: TransistorAnalysis, delay: DelayAnalysis, night: NightAnalysis, blinker: BlinkAnalysis,
  captypes: CapStepAnalysis, contacts: DebounceAnalysis, mosfet: MosAnalysis, pwm: PwmAnalysis, breadboard: BoardAnalysis, battery: PackAnalysis, liion: ChargeCurveAnalysis, psu: RegulatorAnalysis, siggen: DdsAnalysis, multimeter: LoadingAnalysis, oscilloscope: BandwidthAnalysis, logicanalyzer: ScanAnalysis, reality: SpreadAnalysis, lcmeter: MeterLcAnalysis, spectrum: DutyAnalysis, montecarlo: ChanceAnalysis, timer555: TimerAnalysis, simulator: SteppingAnalysis, spice: SweepAnalysis,
};
/** ტესტისთვის: ყველა გამოთვლა საწყისი მნიშვნელობებით. */
export const computeAll = () => ({ ...more.computeMore(), tip: tipField({ f: 1e4, r: 0.005 }), dome: domeRise({ i: 3.5e-7, r: 0.05, l: 5e11 }), shock: shock({ u: 220, x: 0 }), spread: spreadLine({ u: 5, r1: 1000, r2: 1000 }), lcRead: lcRead({ c: 1e-6, r: 0.5 }), duty: dutySpectrum({ u: 5, d: 50 }), cutoffs: cutoffs({ r: 5, c: 10, n: 500 }), timer: timerRun({ r1: 10000, r2: 68000, c: 1e-5 }), gauss: fieldShape({ k: 0, q: 1e-8, l: 1, r: 0.05 }), work: workSum({ q1: 1e-6, q2: 1e-6, a: 0.05, b: 0.3, n: 100 }), phi: phiCurve({ q: 1e-9, r: 0.1 }), kirchhoff: twoSources({ e1: 5, e2: 3, r1: 1000, r2: 1000, r3: 2000 }), coulomb: coulomb({ q1: 1e-6, q2: 1e-6, r: 0.1 }), battery: battery({ q: 2, i: 0.1, u: 3.7 }), drift: drift({ i: 1, s: 1 }), wire: resistance({ m: 1, l: 10, s: 0.5 }), ohm: ohm({ r: 1000 }), led: led({ u: 5, r: 330, color: 0 }), divider: divider({ u: 5, r1: 1000, r2: 2000 }), charge: delay({ u: 5, r: 47000, c: 1e-4 }), night: night({ r2: 10000 }), blink: blink({ c1: 1e-4, c2: 1e-4, r: 10000 }),
  rheostat: rheostat({ u: 5, r1: 100, rv: 1000 }), series: series({ u: 6, r1: 1000, r2: 2000, r3: 3000 }), parallel: parallel({ u: 5, r1: 1000, r2: 2000 }), sources: sources({ n: 2, m: 1, e: 1.5, ri: 0.2, load: 10 }), ideal: idealSource({ e: 12, ri: 1e4, load: 500 }), pwm: pwmWave({ u: 5, d: 30, f: 1000, r: 1000, c: 1e-6 }), plates: plates({ k: 0, s: 100, d: 1, u: 10 }), rc: rc({ u: 5, r: 47000, c: 1e-4 }), capjoin: capjoin({ u: 6, c1: 1e-4, c2: 2e-4 }),
  field: wireField({ i: 5, r: 2 }), coil: coil({ mu: 1, n: 500, l: 5, d: 1, u: 5, r: 10 }), relay: relayCurve({ v: 5, r: 167 }), ac: acWave({ shape: 0, f: 50, a: 5 }), low: filter({ type: 0, r: 1000, c: 1e-6 }), high: filter({ type: 1, r: 1000, c: 1e-6 }), decibel: decibel({ u1: 1, u2: 10 }), rl: rlGain({ type: 0, r: 1000, l: 1 }), rlHigh: rlGain({ type: 1, r: 1000, l: 1 }), rlc: rlcGain({ r: 200, l: 1, c: 1e-6 }), lc: lcGain({ l: 1, c: 1e-6, r: 700 }), thermistor: thermistor({ r: 10000, r25: 10000, b: 3950 }), photo: photo({ r: 10000 }), diode: diodeCurve({ u: 5, r: 330 }), rectifier: rectifier({ f: 50, a: 10, c: 1e-4, r: 1000 }), transistor: gainCurve({ u: 5, b: 200, r1: 100000, r2: 220 }),
  capStep: capStep({ i: 0.5, t: 1e-5, c: 1e-4, r: 0.5 }), debounce: debounce({ r: 10000, c: 1e-6 }), raw: debounce({ r: 100, c: 1e-9 }), mos: mosTransfer({ g: 2.4, u: 5, r: 220, vt: 2.1, k: 0.15 }), board: boardLoss({ i: 0.5, n: 6, rc: 0.02, l: 0.3 }), packs: packLoad({ i: 0.02 }), liion: liCharge({ q: 2.5, i: 1.25, r: 0.1 }), regulator: regulator({ u: 12, o: 5, i: 1 }), dds: ddsWave({ b: 4, n: 16 }), scan: scanTime({ m: 16, n: 8, f: 2.4e7 }), loading: loading({ u: 2.5, r: 5e5, m: 1e7 }), bandwidth: bandwidth({ f: 1e7, bw: 5e7 }), stepping: stepping({ n: 6, u: 5, r: 1000, c: 1e-6 }), sweep: sweepAc({ r: 1000, c: 1e-6 }) });
