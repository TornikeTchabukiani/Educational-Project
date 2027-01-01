import { gasTube, lampT, pairs, paschen, seebeck, valveI } from '../lab/rigs';
import { eng } from '../model/library';
import type { Params } from '../model/types';
import { Analysis, FORMULA, P, percent, SIM, steps, type Result } from './AnalysisKit';

const RED = '#c62f2f', BLUE = '#2463b5', E = 1.602e-19, ME = 9.109e-31, NA = 6.022e23, EPS = 8.854e-12, C0 = 2.998e8, rad = Math.PI / 180;
const pick = (key: string, label: string, names: string[], def = 0) => ({ ...P(key, label, '', def, 0, names.length - 1), options: names.map((label, value) => ({ value, label })) });
const logSteps = (a: number, b: number, n: number) => steps(Math.log(a), Math.log(b), n).map(Math.exp);

/* ---------- მაგნიტური მოვლენები ---------- */
const force = (p: Params): Result => {
  const f = (a: number) => p.b * p.i * p.l * Math.sin(a * rad), x = steps(0, 180, 90);
  return { chart: { series: [{ name: 'ძალა', x, y: x.map((a) => f(a) * 1e3), color: SIM }], xLabel: 'კუთხე სადენსა და ველს შორის, გრადუსი', yLabel: 'F, mN', format: (v) => eng(v / 1e3, 'N'), xFormat: (v) => `${v.toFixed(0)}°` },
    rows: [[`ძალა ${p.a}°-იანი კუთხის დროს`, eng(f(p.a), 'N')], ['უდიდესი ძალა', eng(f(90), 'N')], ['უდიდესი ძალის ნაწილი', percent((f(p.a) / f(90)) * 100)], ['მასა, რომელსაც უდიდესი ძალა აწევს', eng((f(90) / 9.81) * 1000, 'g')]] };
};
export const ForceAnalysis = () => <Analysis title="ანალიზი: როგორ არის ამპერის ძალა კუთხეზე დამოკიდებული?" intro="სადენი ველში მოაბრუნე და ნახე, როგორ იცვლება მასზე მოქმედი ძალა. ველის გასწვრივ მდებარე სადენზე ძალა ნულია, ხოლო მართობულზე უდიდესი." params={[P('b', 'ინდუქცია B', 'T', 0.2, 1e-5, 10), P('i', 'დენი I', 'A', 5, 0.001, 1e4), P('l', 'სადენის სიგრძე l', 'm', 0.3, 0.001, 100), P('a', 'კუთხე, °', '', 30, 0, 90)]} compute={force} />;

/** გულარის მასალა: კოერციტიული ველი A/m-ში, გაჯერების ინდუქცია, ნარჩენი ინდუქცია T-ში, სიმკვრივე. */
const cores = [{ name: 'ელექტროტექნიკური ფოლადი', hc: 50, bs: 2, br: 1.2, d: 7650 }, { name: 'რბილი ფერიტი', hc: 15, bs: 0.45, br: 0.15, d: 4800 }, { name: 'ნახშირბადიანი ფოლადი', hc: 4000, bs: 1.9, br: 0.9, d: 7850 }];
const loop = (p: Params): Result => {
  const m = cores[p.k], a = m.hc / Math.atanh(m.br / m.bs), top = Math.max(4 * m.hc, 2.6 * a), H = steps(-top, top, 160), B = (h: number, s: number) => m.bs * Math.tanh((h - s * m.hc) / a), area = H.slice(1).reduce((q, h, i) => q + ((B(h, -1) + B(H[i], -1) - B(h, 1) - B(H[i], 1)) / 2) * (h - H[i]), 0), big = m.hc >= 1000, k = big ? 1e3 : 1;
  return { chart: { series: [{ name: 'ველის ზრდისას', x: H.map((h) => h / k), y: H.map((h) => B(h, 1)), color: SIM }, { name: 'ველის შემცირებისას', x: H.map((h) => h / k), y: H.map((h) => B(h, -1)), color: FORMULA }], xLabel: `კოჭის ველი H, ${big ? 'kA/m' : 'A/m'}`, yLabel: 'ინდუქცია B, T', yMin: -m.bs * 1.05, yMax: m.bs * 1.05, format: (v) => `${v.toFixed(2)} T`, xFormat: (v) => eng(v * k, 'A/m') },
    rows: [['ნარჩენი ინდუქცია', `${m.br} T`], ['კოერციტიული ველი', eng(m.hc, 'A/m')], ['ერთ ციკლზე დაკარგული ენერგია', eng(area, 'J/m³')], [`დანაკარგი ${eng(p.f, 'Hz')} სიხშირეზე`, eng((area * p.f) / m.d, 'W/kg')]] };
};
export const LoopAnalysis = () => <Analysis title="ანალიზი: რამდენ ენერგიას კარგავს გულარი ერთ გადამაგნიტებაზე?" intro="ორ მრუდს შორის მოქცეული ფართობი ერთ ციკლზე სითბოდ ქცეული ენერგიის ტოლია. მასალა და სიხშირე შეცვალე. მრუდის ფორმა გამარტივებულია, ხოლო მასალის მონაცემები ტიპურია." params={[pick('k', 'მასალა', cores.map((q) => q.name)), P('f', 'სიხშირე', 'Hz', 50, 1, 1e6)]} compute={loop} />;

const B0 = 31;
const earth = (p: Params): Result => {
  const x = steps(0, 90, 90), h = (l: number) => B0 * Math.cos(l * rad), z = (l: number) => 2 * B0 * Math.sin(l * rad), all = (l: number) => Math.hypot(h(l), z(l));
  return { chart: { series: [{ name: 'სრული ველი', x, y: x.map(all), color: SIM }, { name: 'ჰორიზონტალური', x, y: x.map(h), color: FORMULA }, { name: 'ვერტიკალური', x, y: x.map(z), color: BLUE }], xLabel: 'მაგნიტური განედი, გრადუსი', yLabel: 'B, µT', format: (v) => `${v.toFixed(1)} µT`, xFormat: (v) => `${v.toFixed(0)}°` },
    rows: [['სრული ველი', `${all(p.l).toFixed(1)} µT`], ['კომპასის მაბრუნებელი ჰორიზონტალური ნაწილი', `${h(p.l).toFixed(1)} µT`], ['ველის დახრა ჰორიზონტის მიმართ', `${(Math.atan2(z(p.l), h(p.l)) / rad).toFixed(0)}°`]] };
};
export const EarthAnalysis = () => <Analysis title="ანალიზი: სად აჩვენებს კომპასი ყველაზე საიმედოდ?" intro="დედამიწის ველი აქ ერთი დიდი მაგნიტის ველით არის შეცვლილი. განედი შეცვალე: პოლუსთან ველი ორჯერ ძლიერია, თუმცა ჰორიზონტალური ნაწილი ქრება და კომპასი უსარგებლო ხდება. ნამდვილი ველი ამ გამოთვლისგან ადგილობრივად 10–30%-ით შეიძლება განსხვავდებოდეს." params={[P('l', 'მაგნიტური განედი, °', '', 42, 0, 90)]} compute={earth} />;

const rail = (p: Params): Result => {
  const k = (p.b * p.l) ** 2 / p.r, tau = p.m / k, x = steps(0, 5 * tau, 160), v = (t: number) => p.v * Math.exp(-t / tau), U = p.b * p.l * p.v;
  return { chart: { series: [{ name: 'სიჩქარე', x: x.map((t) => t * 1e3), y: x.map(v), color: SIM }], xLabel: 'დრო, ms', yLabel: 'v, m/s', format: (q) => eng(q, 'm/s'), xFormat: (q) => eng(q / 1e3, 's') },
    rows: [['ძაბვა საწყის მომენტში', eng(U, 'V')], ['დენი საწყის მომენტში', eng(U / p.r, 'A')], ['მამუხრუჭებელი ძალა საწყის მომენტში', eng((U / p.r) * p.b * p.l, 'N')], ['დრო, რომელშიც სიჩქარე 63%-ით მცირდება', eng(tau, 's')], ['გაჩერებამდე გავლილი მანძილი', eng(p.v * tau, 'm')], ['სითბოდ ქცეული ენერგია', eng((p.m * p.v ** 2) / 2, 'J')]] };
};
export const RailAnalysis = () => <Analysis title="ანალიზი: რამდენ ხანში გაჩერდება ღერო მაგნიტურ ველში?" intro="ღეროს ვუბიძგებთ და თავისუფლად ვუშვებთ. შეკრულ წრედში ის საკუთარი დენის გამო მუხრუჭდება. ინდუქციის გაორმაგებისას გაჩერების დრო ოთხჯერ მცირდება. ხახუნი გათვალისწინებული არ არის." params={[P('b', 'ინდუქცია B', 'T', 0.5, 1e-3, 10), P('l', 'ღეროს სიგრძე ℓ', 'm', 0.08, 1e-3, 10), P('m', 'მასა, kg', '', 0.02, 1e-4, 1e4), P('r', 'წრედის წინაღობა R', 'Ω', 0.01, 1e-5, 1e3), P('v', 'საწყისი სიჩქარე, m/s', '', 1, 0.01, 1e3)]} compute={rail} />;

const sheets = [{ name: 'ელექტროტექნიკური ფოლადი', rho: 4.7e-7, mu: 5000, d: 7650 }, { name: 'ჩვეულებრივი რკინა', rho: 1e-7, mu: 1000, d: 7870 }];
const sheet = (p: Params): Result => {
  const m = sheets[p.k], w = (d: number) => (Math.PI ** 2 * p.b ** 2 * (d / 1e3) ** 2 * p.f ** 2) / (6 * m.rho) / m.d, x = steps(0, Math.max(1, p.d * 2), 80), skin = Math.sqrt(m.rho / (Math.PI * p.f * 4e-7 * Math.PI * m.mu)) * 1e3;
  return { chart: { series: [{ name: 'გრიგალური დენის დანაკარგი', x, y: x.map(w), color: SIM }], xLabel: 'ფირფიტის სისქე, mm', yLabel: 'დანაკარგი, W/kg', format: (v) => eng(v, 'W/kg'), xFormat: (v) => `${v.toFixed(2)} mm` },
    rows: [[`დანაკარგი ${p.d} mm სისქის ფირფიტაში`, eng(w(p.d), 'W/kg')], ['დანაკარგი ორჯერ თხელ ფირფიტაში', eng(w(p.d / 2), 'W/kg')], ['ველის შეღწევის სიღრმე', eng(skin / 1e3, 'm')], ['გამოთვლა სანდოა', p.d < skin ? 'დიახ, ფირფიტა შეღწევის სიღრმეზე თხელია' : 'არა, ფირფიტა ზედმეტად სქელია']] };
};
export const SheetAnalysis = () => <Analysis title="ანალიზი: რატომ აწყობენ გულარს თხელი ფირფიტებისგან?" intro="ფირფიტის სისქე შეცვალე. დანაკარგი სისქის კვადრატის პროპორციულია: ორჯერ თხელ ფირფიტაში სითბო ოთხჯერ ნაკლებია. სიხშირის გაზრდისას დანაკარგი ასევე კვადრატულად მატულობს." params={[pick('k', 'მასალა', sheets.map((q) => q.name)), P('d', 'სისქე, mm', '', 0.35, 0.01, 50), P('f', 'სიხშირე', 'Hz', 50, 1, 1e5), P('b', 'ინდუქციის ამპლიტუდა', 'T', 1, 0.01, 2)]} compute={sheet} />;

const wires = [{ name: 'ალუმინი', rho: 2.65e-8 }, { name: 'სპილენძი', rho: 1.68e-8 }];
const line = (p: Params): Result => {
  const R = (wires[p.k].rho * 2 * p.l * 1e3) / (p.s * 1e-6), part = (u: number) => Math.min(100, ((p.p * R) / u ** 2) * 100), x = steps(5, Math.max(200, (p.u / 1e3) * 1.6), 160), I = p.p / p.u, lost = part(p.u);
  return { chart: { series: [{ name: 'ხაზში დაკარგული ნაწილი', x, y: x.map((u) => part(u * 1e3)), color: RED }], xLabel: 'ხაზის ძაბვა, kV', yLabel: 'დანაკარგი, %', yMax: 105, format: (v) => `${v.toPrecision(3)}%`, xFormat: (v) => `${v.toFixed(0)} kV` },
    rows: [['დენი ხაზში', eng(I, 'A')], ['ორი სადენის წინაღობა', eng(R, 'Ω')], ['დაკარგული სიმძლავრე', lost >= 100 ? 'ენერგია ადგილზე ვერ აღწევს' : eng(I * I * R, 'W')], ['დაკარგული ნაწილი', percent(lost)], ['დანაკარგი ათჯერ ნაკლებ ძაბვაზე', part(p.u / 10) >= 100 ? '100%, ანუ ენერგია ვერ გადავა' : percent(part(p.u / 10))]] };
};
export const LineAnalysis = () => <Analysis title="ანალიზი: რა ძაბვით გადავცეთ ენერგია ქალაქს?" intro="გადასაცემი სიმძლავრე და ხაზის სიგრძე აირჩიე, ხოლო შემდეგ ძაბვა შეცვალე. ძაბვის გაორმაგებისას დანაკარგი ოთხჯერ მცირდება. გამოთვლა ორსადენიან ხაზს აღწერს, რომელშიც ძაბვა და დენი ფაზით ერთმანეთს ემთხვევა." params={[P('p', 'გადასაცემი სიმძლავრე', 'W', 1e7, 1e3, 1e10), P('l', 'ხაზის სიგრძე, km', '', 100, 0.1, 2000), P('s', 'სადენის განივი კვეთი, mm²', '', 240, 1, 2000), pick('k', 'მასალა', wires.map((q) => q.name)), P('u', 'ხაზის ძაბვა', 'V', 1.1e5, 220, 1e6)]} compute={line} />;

const motor = (p: Params): Result => {
  const top = p.u / p.r, i0 = Math.min(p.i0, top * 0.9), x = steps(i0, top, 160), w = (i: number) => (p.u - i * p.r) / p.k, M = (i: number) => p.k * (i - i0), eff = (i: number) => ((M(i) * w(i)) / (p.u * i)) * 100, best = Math.sqrt(i0 * top), rpm = (v: number) => `${Math.round((v * 30) / Math.PI).toLocaleString('en').replace(/,/g, ' ')} ბრ/წთ`;
  return { chart: { series: [{ name: 'სიჩქარე, უდიდესის %', x: x.map((i) => M(i) * 1e3), y: x.map((i) => (w(i) / w(i0)) * 100), color: SIM }, { name: 'მარგი ქმედების კოეფიციენტი, %', x: x.map((i) => M(i) * 1e3), y: x.map(eff), color: FORMULA }], xLabel: 'დატვირთვის მომენტი, mN·m', yLabel: '%', yMax: 105, format: (v) => `${v.toFixed(0)}%`, xFormat: (v) => eng(v / 1e3, 'N·m') },
    rows: [['სიჩქარე დატვირთვის გარეშე', rpm(w(i0))], ['დაძვრის დენი', eng(top, 'A')], ['დაძვრის მომენტი', eng(M(top), 'N·m')], ['უდიდესი მარგი ქმედების კოეფიციენტი', `${eff(best).toFixed(0)}%`], ['მისი შესაბამისი დენი', eng(best, 'A')], ['სიჩქარე ამ დროს', rpm(w(best))]] };
};
export const MotorAnalysis = () => <Analysis title="ანალიზი: რა დატვირთვაზე მუშაობს ძრავა ყველაზე ეკონომიურად?" intro="მუდმივი დენის ძრავას დატვირთვა თანდათან ემატება. სიჩქარე წრფივად მცირდება, ხოლო მარგი ქმედების კოეფიციენტი მცირე დატვირთვაზე პიკს აღწევს. ძრავა სწორედ ამ პიკთან ახლოს უნდა მუშაობდეს." params={[P('u', 'ძაბვა U', 'V', 12, 0.5, 1000), P('r', 'გრაგნილის წინაღობა R', 'Ω', 1, 0.01, 1000), P('k', 'მუდმივა k, V·s/rad', '', 0.02, 1e-4, 10), P('i0', 'დენი დატვირთვის გარეშე', 'A', 0.2, 1e-3, 100)]} compute={motor} />;

const wave = (p: Params): Result => {
  const S = (r: number) => p.p / (4 * Math.PI * r * r), x = steps(p.r / 3, p.r * 4, 160), e = (6.626e-34 * p.f) / E, s = S(p.r);
  return { chart: { series: [{ name: 'ინტენსივობა', x, y: x.map((r) => S(r) * 1e3), color: SIM }], xLabel: 'მანძილი წყარომდე, m', yLabel: 'ინტენსივობა, mW/m²', yMin: 0, format: (v) => eng(v / 1e3, 'W/m²'), xFormat: (v) => eng(v, 'm') },
    rows: [['ინტენსივობა', eng(s, 'W/m²')], ['ელექტრული ველის მოქმედი მნიშვნელობა', eng(Math.sqrt(s * 376.7), 'V/m')], ['ტალღის სიგრძე', eng(C0 / p.f, 'm')], ['ერთი ფოტონის ენერგია', eng(e, 'eV')], ['წამში მოსული ფოტონები, 1 cm²', (s * 1e-4 / (e * E)).toExponential(1).replace('e+', ' · 10^').replace(/\^(\d+)/, (_, d: string) => [...d].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join(''))], ['მაიონებელია', e > 10 ? 'დიახ' : e > 3.1 ? 'არა, თუმცა ქიმიურ ბმებს აზიანებს' : 'არა']] };
};
export const WaveAnalysis = () => <Analysis title="ანალიზი: როგორ სუსტდება ტალღა მანძილთან ერთად?" intro="წყარო ყველა მიმართულებით თანაბრად ასხივებს. საწყისი მნიშვნელობები Wi-Fi როუტერს შეესაბამება. მანძილი და სიხშირე შეცვალე. ყურადღება მიაქციე, რომ ფოტონის ენერგია მხოლოდ სიხშირეზეა დამოკიდებული." params={[P('p', 'გამოსხივებული სიმძლავრე', 'W', 0.1, 1e-6, 1e7), P('f', 'სიხშირე', 'Hz', 2.4e9, 1e4, 1e20), P('r', 'მანძილი', 'm', 3, 0.05, 1e6)]} compute={wave} />;

/* ---------- დენი სხვადასხვა გარემოში ---------- */
const lamp = (p: Params): Result => {
  const Rn = p.un / p.in, T = (u: number) => lampT((6 * u) / p.un), R = (t: number) => Rn * (t / 2400) ** 1.2, x = steps(0.001, p.un * 1.15, 120), I = (u: number) => u / R(T(u)), t = T(p.u);
  return { chart: { series: [{ name: 'ნათურა', x, y: x.map((u) => I(u) * 1e3), color: SIM }, { name: 'რეზისტორი, რომელსაც ნომინალურ ძაბვაზე იგივე დენი აქვს', x, y: x.map((u) => (u / Rn) * 1e3), color: FORMULA, dashed: true }], xLabel: 'ძაბვა, V', yLabel: 'დენი, mA', format: (v) => eng(v / 1e3, 'A'), xFormat: (v) => eng(v, 'V') },
    rows: [['ძაფის ტემპერატურა', t > 2950 ? `${t.toFixed(0)} K, ძაფი გადაიწვება` : `${t.toFixed(0)} K`], ['ძაფის წინაღობა', eng(R(t), 'Ω')], ['ცივი ძაფის წინაღობა', eng(R(295), 'Ω')], ['დენი', eng(p.u / R(t), 'A')], ['დენი ჩართვის პირველ მომენტში', eng(p.u / R(295), 'A')], ['სიმძლავრე', eng(p.u ** 2 / R(t), 'W')]] };
};
export const LampAnalysis = () => <Analysis title="ანალიზი: რით განსხვავდება ნათურა რეზისტორისგან?" intro="წყვეტილი წრფე ჩვეულებრივი რეზისტორის გრაფიკია. ნათურის მრუდი მცირე ძაბვაზე უფრო ციცაბოა, რადგან ცივი ძაფის წინაღობა მცირეა. ძაბვა შეცვალე და ნახე, რა ტემპერატურამდე ცხელდება ძაფი." params={[P('un', 'ნომინალური ძაბვა', 'V', 6, 1, 400), P('in', 'ნომინალური დენი', 'A', 0.3, 0.01, 20), P('u', 'მიწოდებული ძაბვა', 'V', 3, 0.01, 400)]} compute={lamp} />;

const metals = [{ name: 'სპილენძი', M: 63.55, z: 2, d: 8960 }, { name: 'ვერცხლი', M: 107.87, z: 1, d: 10490 }, { name: 'ნიკელი', M: 58.69, z: 2, d: 8900 }, { name: 'თუთია', M: 65.38, z: 2, d: 7140 }];
const bath = (p: Params): Result => {
  const m = metals[p.k], mass = (h: number) => (m.M * p.i * h * 3600) / (m.z * E * NA), x = steps(0, p.t * 1.5, 60), g = mass(p.t);
  return { chart: { series: [{ name: 'გამოყოფილი მასა', x, y: x.map(mass), color: SIM }], xLabel: 'დრო, h', yLabel: 'მასა, g', format: (v) => eng(v, 'g'), xFormat: (v) => `${v.toFixed(2)} h` },
    rows: [['გავლილი მუხტი', eng(p.i * p.t * 3600, 'C')], ['გამოყოფილი მასა', eng(g, 'g')], ['დალექილი ატომები', `${((g / m.M) * NA / 1e21).toPrecision(3)} · 10²¹`], ['ფენის სისქე', eng(g / 1000 / m.d / (p.s * 1e-4), 'm')]] };
};
export const BathAnalysis = () => <Analysis title="ანალიზი: რა სისქის ლითონის ფენას მივიღებთ?" intro="ლითონი, დენი და დრო აირჩიე და გამოთვალე, რამდენად სქელი ფენა დაფარავს ნივთს. ვარაუდი ისაა, რომ მთელი დენი ლითონის გამოყოფას ხმარდება და ფენა ზედაპირზე თანაბრად ნაწილდება." params={[pick('k', 'ლითონი', metals.map((q) => q.name)), P('i', 'დენი I', 'A', 1, 1e-3, 1e5), P('t', 'დრო, h', '', 1, 0.01, 1000), P('s', 'დასაფარი ფართობი, cm²', '', 100, 0.1, 1e6)]} compute={bath} />;

const gasCurve = (p: Params): Result => {
  const g = gasTube[p.k], d = p.d / 100, u = (q: number) => paschen(p.k, q * d), pd = (Math.E * Math.log(101)) / g.A, best = pd / d, least = paschen(p.k, pd), x = logSteps(best * 0.42, best * 60, 160), at = u(p.p);
  return { chart: { series: [{ name: g.name, x, y: x.map(u), color: SIM }], xLog: true, xLabel: 'წნევა, Pa', yLabel: 'გარღვევის ძაბვა, V', yMax: least * 12, format: (v) => eng(v, 'V'), xFormat: (v) => eng(v, 'Pa'), mark: { y: least, text: eng(least, 'V') } },
    rows: [[`გარღვევის ძაბვა ${eng(p.p, 'Pa')} წნევაზე`, Number.isFinite(at) ? eng(at, 'V') : 'აირი ვერ ინთება'], ['უმცირესი გარღვევის ძაბვა', eng(least, 'V')], ['ყველაზე ხელსაყრელი წნევა', eng(best, 'Pa')], ['ატმოსფერულ წნევაზე', eng(u(101325), 'V')]] };
};
export const PaschenAnalysis = () => <Analysis title="ანალიზი: რა წნევაზე აინთება მილი ყველაზე ადვილად?" intro="აირი და ელექტროდებს შორის მანძილი აირჩიე. მრუდს უმცირესი წერტილი აქვს: მარცხნივ ელექტრონი ატომს იშვიათად ხვდება, ხოლო მარჯვნივ ხშირი დაჯახებები მას აჩქარებას არ აცლის." params={[pick('k', 'აირი', gasTube.map((q) => q.name)), P('d', 'ელექტროდებს შორის მანძილი, cm', '', 10, 0.01, 200), P('p', 'წნევა', 'Pa', 100, 0.01, 1e6)]} compute={gasCurve} />;

const valve = (p: Params): Result => {
  const x = steps(0, Math.max(100, p.u * 1.5), 160), cool = p.t - 100, v = Math.sqrt((2 * E * p.u) / ME);
  return { chart: { series: [{ name: `${p.t} K`, x, y: x.map((u) => valveI(u, p.t)), color: SIM }, { name: `${cool} K`, x, y: x.map((u) => valveI(u, cool)), color: FORMULA }], xLabel: 'ანოდის ძაბვა, V', yLabel: 'დენი, mA', format: (q) => eng(q / 1e3, 'A'), xFormat: (q) => eng(q, 'V') },
    rows: [['ანოდის დენი', eng(valveI(p.u, p.t) / 1e3, 'A')], ['დენი 100 K-ით ცივი კათოდის დროს', eng(valveI(p.u, cool) / 1e3, 'A')], ['ელექტრონის ენერგია ანოდთან', eng(p.u, 'eV')], ['ელექტრონის სიჩქარე ანოდთან', eng(v, 'm/s')], ['სინათლის სიჩქარის ნაწილი', percent((v / C0) * 100)]] };
};
export const ValveAnalysis = () => <Analysis title="ანალიზი: რა ზღუდავს დენს ვაკუუმში?" intro="მცირე ძაბვაზე დენს კათოდთან დაგროვილი ელექტრონების ღრუბელი ზღუდავს, ხოლო დიდზე ის, რამდენ ელექტრონს გამოყოფს კათოდი. ტემპერატურა 100 K-ით შეცვალე და ნახე, რამდენად იცვლება ზღვარი." params={[P('t', 'კათოდის ტემპერატურა, K', '', 2100, 1700, 2600), P('u', 'ანოდის ძაბვა', 'V', 100, 1, 2000)]} compute={valve} />;

const couple = (p: Params): Result => {
  const x = steps(0, 400, 80), kinds = [0, 1], now = seebeck(p.k, p.h, p.c), more = seebeck(p.k, p.h + 1, p.c) - now, colors = [SIM, FORMULA];
  return { chart: { series: kinds.map((k) => ({ name: pairs[k].name, x, y: x.map((t) => seebeck(k, t, p.c)), color: colors[k], dashed: k !== p.k })), xLabel: 'ცხელი ბოლოს ტემპერატურა, °C', yLabel: 'ძაბვა, mV', yMin: Math.min(0, seebeck(1, 0, p.c)) * 1.1, format: (v) => eng(v / 1e3, 'V'), xFormat: (v) => `${v.toFixed(0)} °C` },
    rows: [['თერმოწყვილის ძაბვა', eng(now / 1e3, 'V')], ['ცხელი ბოლოს 1 °C-ით გათბობა ძაბვას ცვლის', eng(more / 1e3, 'V')], ['შეცდომა, თუ ცივ ბოლოს 0 °C-ად ჩავთვლით', `${(seebeck(p.k, p.c, 0) / more).toFixed(1)} °C`], ['100 V-ისთვის საჭირო წყვილები', now > 1e-6 ? Math.ceil(1e5 / now).toLocaleString('en').replace(/,/g, ' ') : 'ძაბვა არ ჩნდება']] };
};
export const CoupleAnalysis = () => <Analysis title="ანალიზი: რამდენად ზუსტი თერმომეტრია თერმოწყვილი?" intro="ლითონების წყვილი და ორი ბოლოს ტემპერატურა შეცვალე. ყურადღება მიაქციე ცივ ბოლოს: ხელსაწყო მხოლოდ ტემპერატურათა სხვაობას გრძნობს, ამიტომ ცივი ბოლოს ტემპერატურა ცალკე უნდა ვიცოდეთ." params={[pick('k', 'ლითონების წყვილი', pairs.slice(0, 2).map((q) => q.name)), P('h', 'ცხელი ბოლო, °C', '', 200, 0, 400), P('c', 'ცივი ბოლო, °C', '', 25, 0, 100)]} compute={couple} />;

const crystals = [{ name: 'პიეზოკერამიკა', d: 300, e: 1700 }, { name: 'კვარცი', d: 2.3, e: 4.5 }];
const crystal = (p: Params): Result => {
  const m = crystals[p.k], S = p.s * 1e-4, h = p.h * 1e-3, C = (EPS * m.e * S) / h, q = (f: number) => m.d * 1e-12 * f, U = (f: number) => q(f) / C, x = steps(0, p.f * 1.5, 60), top = U(p.f * 1.5), big = top >= 1000;
  return { chart: { series: [{ name: m.name, x, y: x.map((f) => U(f) / (big ? 1e3 : 1)), color: SIM }], xLabel: 'ძალა, N', yLabel: big ? 'ძაბვა, kV' : 'ძაბვა, V', format: (v) => eng(big ? v * 1e3 : v, 'V'), xFormat: (v) => eng(v, 'N') },
    rows: [['მუხტი ზედაპირზე', eng(q(p.f), 'C')], ['კრისტალის ტევადობა', eng(C, 'F')], ['ძაბვა', eng(U(p.f), 'V')], ['დაგროვილი ენერგია', eng((q(p.f) * U(p.f)) / 2, 'J')], ['ჰაერში ნაპერწკლის სიგრძე', U(p.f) < 330 ? 'ნაპერწკალი არ გაჩნდება' : eng(U(p.f) / 3e6, 'm')], ['განმუხტვის დრო 10 MΩ ვოლტმეტრით', eng(C * 1e7, 's')]] };
};
export const PiezoAnalysis = () => <Analysis title="ანალიზი: რამდენ ვოლტს მოგვცემს კრისტალი?" intro="კრისტალის ზომები და მასზე მოქმედი ძალა შეცვალე. ვიწრო და გრძელი კრისტალი უფრო მაღალ ძაბვას იძლევა, რადგან მისი ტევადობა მცირეა. სწორედ ასეთი ფორმა აქვს სანთებელას კრისტალს." params={[pick('k', 'მასალა', crystals.map((q) => q.name)), P('f', 'ძალა', 'N', 500, 0.01, 1e5), P('s', 'ფართობი, cm²', '', 0.3, 0.01, 100), P('h', 'სისქე, mm', '', 15, 0.01, 200)]} compute={crystal} />;

/** ტესტისთვის: ყველა გამოთვლა საწყისი მნიშვნელობებით. */
/* ---------- ციფრული ელექტრონიკა ---------- */
/** 74LS ელემენტის მუდმივი სიმძლავრე, W. */
const PLS = 2e-3;
const gatePower = (p: Params): Result => {
  const P1 = (f: number) => p.c * p.u ** 2 * f, x = logSteps(1e4, 1e8, 160), same = PLS / (p.c * p.u ** 2);
  return { chart: { series: [{ name: 'CMOS', x, y: x.map((f) => P1(f) * 1e3), color: SIM }, { name: '74LS (TTL)', x, y: x.map(() => PLS * 1e3), color: FORMULA }], xLog: true, xLabel: 'გადართვის სიხშირე, Hz', yLabel: 'P, mW', yMax: 8, format: (v) => eng(v / 1e3, 'W'), xFormat: (v) => eng(v, 'Hz') },
    rows: [[`CMOS ელემენტის სიმძლავრე ${eng(p.f, 'Hz')} სიხშირეზე`, eng(P1(p.f), 'W')], ['წყაროს საშუალო დენი', eng(P1(p.f) / p.u, 'A')], ['ენერგია ერთ ციკლზე', eng(p.c * p.u ** 2, 'J')], ['სიხშირე, რომელზეც TTL-ს უტოლდება', eng(same, 'Hz')]] };
};
export const GatePowerAnalysis = () => <Analysis title="ანალიზი: რომელი უფრო თბება, TTL თუ CMOS?" intro="TTL ელემენტი დაახლოებით 2 mW-ს გადართვის გარეშეც ხარჯავს, ხოლო CMOS-ის სიმძლავრე სიხშირესთან ერთად იზრდება. ძაბვა და ტევადობა შეცვალე და ნახე, სად გადაიკვეთება ორი მრუდი." params={[P('c', 'ტევადობა C', 'F', 5e-11, 1e-12, 1e-8), P('u', 'კვება U', 'V', 5, 0.5, 15), P('f', 'სიხშირე f', 'Hz', 1e6, 1, 1e9)]} compute={gatePower} />;

export const computeMore = () => ({ gatePower: gatePower({ c: 5e-11, u: 5, f: 1e6 }), force: force({ b: 0.2, i: 5, l: 0.3, a: 30 }), loop: loop({ k: 0, f: 50 }), steel: loop({ k: 2, f: 50 }), earth: earth({ l: 42 }), rail: rail({ b: 0.5, l: 0.08, m: 0.02, r: 0.01, v: 1 }), sheet: sheet({ k: 0, d: 0.35, f: 50, b: 1 }), line: line({ p: 1e7, l: 100, s: 240, k: 0, u: 1.1e5 }), motor: motor({ u: 12, r: 1, k: 0.02, i0: 0.2 }), wave: wave({ p: 0.1, f: 2.4e9, r: 3 }), lamp: lamp({ un: 6, in: 0.3, u: 3 }), bath: bath({ k: 0, i: 1, t: 1, s: 100 }), gas: gasCurve({ k: 0, d: 10, p: 100 }), valve: valve({ t: 2100, u: 100 }), couple: couple({ k: 0, h: 200, c: 25 }), crystal: crystal({ k: 0, f: 500, s: 0.3, h: 15 }) });
