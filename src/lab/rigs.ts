import type { LabParam } from './items';
import { joined, seated, setupOf, shift } from './kit';
import type { LabItem, Row } from './types';

/* დამოუკიდებელი ხელსაწყოები: თითოეულს თავისი პარამეტრები, მდგომარეობა და ჩვენება აქვს და მაგიდის სხვა საგნებთან არ ურთიერთქმედებს. */
export type RigDef = 'frame' | 'trafo' | 'emagnet' | 'supercon' | 'loop' | 'hallplate' | 'gas' | 'hertz' | 'reel' | 'lemon' | 'vdg' | 'wims' | 'carpet' | 'domains' | 'rails' | 'brake' | 'stator' | 'earth' | 'lenz' | 'bath' | 'accu' | 'tube' | 'valve' | 'cryo' | 'couple' | 'piezo' | 'filament' | 'scales' | 'pulse' | 'grid' | 'flame';
export interface RigState { [k: string]: number }
type P = (key: string) => number;
export interface Act { text: (p: P, s: RigState) => string; off?: (p: P, s: RigState) => boolean; /** აბრუნებს პარამეტრებს, რომლებიც უნდა შეიცვალოს. */ run: (p: P, s: RigState) => Record<string, number> | void }
export interface Rig {
  params: LabParam[]; init: RigState; /** მაგიდაზე დაკავებული წრის რადიუსი, სმ. */ size: number; /** წარწერის სიმაღლე, სმ. */ tall: number; /** კამერა, როცა ხელსაწყო მარტოა: მზერის სიმაღლე, აწევა, დაშორება. */ look: [number, number, number];
  step: (p: P, s: RigState, dt: number) => boolean; caption?: (p: P, s: RigState) => string | undefined; reads: (p: P, s: RigState) => [string, string][];
  /** მდგომარეობა თვითონ ცვლის პარამეტრს: მაგალითად, მაგნიტი ჩამოვარდა. */ settle?: (p: P, s: RigState) => Record<string, number> | undefined;
  acts?: Act[]; row?: (p: P, s: RigState) => Row | undefined; /** რას ხატავს პატარა ეკრანი: სიდიდეები ახლა, V. */ plot?: { names: string[]; now: (p: P, s: RigState) => number[]; when?: (p: P) => boolean };
}
/** „@“ გვიჩვენებს, აწყობილია თუ არა დანადგარი: 1, −1 (პოლარობა შებრუნებულია) ან 0. „#ნაწილი“ გვიჩვენებს, დგას თუ არა ნაწილი თავის ადგილას, „?ნაწილი“ – არის თუ არა ის მაგიდაზე, „ა=ბ“ კი – აკავშირებს თუ არა სადენი ორ კლემას. */
export const paramOf = (rig: Rig, q: Pick<LabItem, 'p'> & Partial<Pick<LabItem, 'kit' | 'def'>>): P => (key) => (key === '@' ? (q.def ? setupOf(q as LabItem).sign : 1) : key[0] === '#' ? (q.def && q.kit ? Number(seated(q.def, q.kit, key.slice(1))) : 1) : key[0] === '?' ? (q.def && q.kit ? Number(!!shift(q.def, q.kit, key.slice(1))) : 1) : key.includes('=') ? (q.def ? Number(joined(q as LabItem, key.split('=')[0], key.split('=')[1])) : 1) : (q.p?.[key] ?? rig.params.find((x) => x.key === key)?.def ?? 0));
const n = (v: number, d: number) => { const s = v.toFixed(d); return +s === 0 ? s.replace('-', '') : s.replace('-', '−'); };
const volts = (u: number) => (Math.abs(u) < 1 ? `${n(u * 1000, 0)} mV` : `${n(u, 2)} V`);
const pick = (key: string, name: string, options: [number, string][], def = 0, when?: LabParam['when']): LabParam => ({ key, name, min: options[0][0], max: options[options.length - 1][0], step: 1, def, options, when });

/** ჩარჩო: 50 ხვია, 20 cm². ჩარჩოს მართობსა და ველს შორის კუთხე φ-ია, ამიტომ ნაკადი ერთ ხვიაში BS·cosφ-ის ტოლია. */
const NS = 50 * 2e-3, J = 4e-4, RUB = 2e-3;
export const metals = [{ name: 'სპილენძი', rho: 1.68e-8, a: 0.0039, color: '#c77b43' }, { name: 'ალუმინი', rho: 2.65e-8, a: 0.004, color: '#c5ccd1' }, { name: 'კონსტანტანი', rho: 4.9e-7, a: 0.00002, color: '#b59a6a' }, { name: 'ნიქრომი', rho: 1.1e-6, a: 0.00017, color: '#7d8287' }];
export const wide = [0.2, 0.3, 0.5, 1];
/** სადენის წინააღმდეგობა, Ω. l მეტრებში, d მილიმეტრებში, T გრადუსებში. */
export const wireR = (m: number, l: number, d: number, T: number) => (metals[m].rho * (1 + metals[m].a * (T - 20)) * l) / (Math.PI * (d / 2000) ** 2);
/** ელექტროდის პოტენციალი ლიმონის წვენში სპილენძის მიმართ, V: ცდიდან ცნობილი ტიპური მნიშვნელობები. */
export const plates = [{ name: 'მაგნიუმი', u: -1.6, color: '#c9ced2' }, { name: 'თუთია', u: -0.95, color: '#9aa7ae' }, { name: 'რკინა', u: -0.5, color: '#6b6f73' }, { name: 'სპილენძი', u: 0, color: '#c77b43' }];
/** აირების უძლიერესი ხილული ხაზები: ტალღის სიგრძე ნანომეტრებში და პირობითი სიკაშკაშე. */
const helium: [number, number][] = [[667.8, 0.7], [587.6, 1], [501.6, 0.7], [492.2, 0.4], [471.3, 0.3], [447.1, 0.7]];
export const gases: { name: string; lines: [number, number][]; glow: string }[] = [
  { name: 'წყალბადი', lines: [[656.3, 1], [486.1, 0.7], [434, 0.45], [410.2, 0.25]], glow: '#ff5fa0' }, { name: 'ჰელიუმი', lines: helium, glow: '#ffc98a' },
  { name: 'ნეონი', lines: [[640.2, 1], [633.4, 0.7], [626.6, 0.6], [614.3, 0.9], [609.6, 0.6], [594.5, 0.7], [585.2, 1], [540.1, 0.4]], glow: '#ff5a26' }, { name: 'ვერცხლისწყლის ორთქლი', lines: [[579.1, 0.6], [577, 0.6], [546.1, 1], [435.8, 0.8], [404.7, 0.4]], glow: '#9fc4ff' }, { name: 'ნატრიუმის ორთქლი', lines: [[589.6, 0.9], [589, 1]], glow: '#ffb01f' }, { name: 'უცნობი აირი', lines: helium, glow: '#ffc98a' }];
/** ჰოლის ფირფიტის მასალები: ნიშანი, კონცენტრაცია m⁻³. სისქე 1 mm. */
export const carriers = [{ name: 'n ტიპის გერმანიუმი', sign: -1, n: 1e21 }, { name: 'p ტიპის გერმანიუმი', sign: 1, n: 1.2e21 }, { name: 'სპილენძი', sign: -1, n: 8.5e28 }];
/** ჰოლის ძაბვა, V. */
export const hallU = (m: number, mA: number, mT: number) => (carriers[m].sign * mA * 1e-3 * mT * 1e-3) / (carriers[m].n * 1.602e-19 * 1e-3);
/** მეორე სადენის დაშორება პირველისგან, სმ. */
export const PAIR = 8;
/** ზეგამტარის (YBCO) კრიტიკული ტემპერატურა, K. */
export const TC = 92;
/** რკინის გულარიანი კოჭის ველი პოლუსთან, T, და რამდენ სამაგრს დაიჭერს ის. */
export const magnetB = (core: number, i: number, rest: number) => (core === 1 ? 0.25 * Math.tanh(0.24 * i) : core === 2 ? 0.1 * Math.tanh(0.2 * i) + rest : 0.003 * i);
export const clipsOf = (b: number) => Math.min(30, Math.floor(1000 * b * b));
/** ელექტრული ველი მიმღებთან, საწყისთან შედარებით: პოლარიზაცია, მანძილი, ეკრანი და მიმღების აწყობა რეზონანსში. */
export const waveAt = (angle: number, dist: number, sheet: number, size: number) => (sheet ? 0.02 : 1) * Math.abs(Math.cos((angle * Math.PI) / 180)) / dist / Math.sqrt(1 + ((size - 100) / 12) ** 2);

/** გამრღვევი ძაბვა ორ ბურთულას შორის, kV. d: ღრეჩო, r: ბურთულის რადიუსი, cm. ჰაერის გარღვევის ველი 30 kV/cm-ია, ღრეჩოს ზრდისას კი ველი ბურთულებთან გროვდება. */
export const sparkU = (d: number, r: number) => (30 * d) / (1 + (0.25 * d) / r);
/** ვან დე გრააფის გუმბათი: რადიუსი 5 cm, ტევადობა pF-ში, ღვედის უდიდესი დენი µA-ში. */
export const DOME = { r: 5, c: 5.56, i: 0.35, top: 150 };
/** გაჟონვის წინაღობა TΩ-ში: ტენიან ჰაერში სადგამის ზედაპირი დენს ატარებს. */
const domeLeak = (h: number) => 0.5 * 10 ** (-(h - 20) / 30);
export const JAR = { off: 6, on: 50 };
/** ხალიჩაზე სიარულისას მისაღწევი უდიდესი ძაბვა, kV, და სხეულის ტევადობა, pF. */
export const walkTop = (h: number) => 15 * 10 ** (-(h - 20) / 45);
export const BODY = 100;
/** ენერგია mJ-ში, როცა C pF-შია, U კი kV-ში. */
export const sparkW = (c: number, u: number) => (c * u * u) / 2000;

/** დენის მიმართულება წრედში: 1, −1 ან 0, თუ სადენი აკლია. a, b წყაროს კლემებია, x, y კი მომხმარებლისა. */
export const flowOf = (p: P, a: string, b: string, x: string, y: string) => (p(`${a}=${x}`) && p(`${b}=${y}`) ? 1 : p(`${a}=${y}`) && p(`${b}=${x}`) ? -1 : 0);
/** დენი შუა და გვერდით სადენში, A. */
export const loopI = (p: P, k: 1 | 2) => (k === 1 ? p('#wire1') && p('i1') * flowOf(p, 'a+', 'a-', 'a1', 'a2') : p('#wire2') && p('i2') * flowOf(p, 'b+', 'b-', 'b1', 'b2'));
/** ჰოლის ცდა ისე, როგორც შეერთებულია: ველი mT-ში, დენი mA-ში, ძაბვა V-ში. */
export const hallNow = (p: P) => { const b = p('b') * flowOf(p, 'b+', 'b-', 'c1', 'c2'), i = p('#holder') * p('i') * flowOf(p, 'i+', 'i-', 's2', 's1'); return { b, i, u: p('@') ? hallU(p('stuff'), i, b) * flowOf(p, 'm+', 'm-', 'u1', 'u2') : 0 }; };
/** კოჭის დენი გულარში, A. */
export const ironI = (p: P) => p('@') * p('current');

/** გულარის მასალა: კოერციტიული დენი და დამაგნიტების მრუდის სიგანე, A. */
export const irons = [{ name: 'რბილი რკინა', hc: 0.04, a: 0.7, sat: 2.1 }, { name: 'ფოლადი', hc: 1, a: 0.7, sat: 1.9 }];
/** H კოჭის 1 A დენზე, kA/m: 400 ხვია, გულარის სიგრძე 20 cm. */
const HA = 2;
export const fluxB = (m: number, i: number, core: number) => irons[core].sat * m + 4 * Math.PI * 1e-4 * HA * i;
/** ლიანდაგი: ღეროს სიგრძე და გზა m-ში, მასა kg-ში, წრედის წინაღობა Ω-ში. */
export const RAIL = { l: 0.08, way: 0.22, m: 0.02, r: 0.01 };
/** მუხრუჭის დისკო: საწყისი სიხშირე, ბრუნი/წმ, და ხახუნის დრო, s. */
export const DISK = { f: 3, drag: 30 };
export const eddy = (i: number, slit: boolean) => (0.11 * i * i) / (slit ? 40 : 1);
/** ანიმაცია ამდენჯერ არის შენელებული. */
export const SLOW = 50;
const SM = 0.2, pull = (s: number) => (2 * s * SM) / (s * s + SM * SM);
/** ასინქრონული ძრავის მომენტი უდიდესის ნაწილებში; w: როტორის სიჩქარე ველის სიჩქარის ნაწილებში. ერთი ფაზის ველი ორი საპირისპიროდ მბრუნავი ველის ჯამია. */
export const torque = (w: number, phases: number) => (phases === 3 ? pull(1 - w) : 0.45 * (pull(1 - w) - pull(1 + w)));
/** დედამიწის ველის ჰორიზონტალური მდგენელი, µT. */
export const places = [{ name: 'თბილისი', b: 24 }, { name: 'ეკვატორი', b: 35 }, { name: 'ოსლო', b: 15 }];
/** კოჭის ველი ცენტრში, µT: 50 ხვია, რადიუსი 10 cm, დენი mA-ში. */
export const coilB = (mA: number) => (4 * Math.PI * 1e-7 * 50 * mA * 1e-3) / 0.2 * 1e6;
/** ისრის წონასწორული კუთხე ჩრდილოეთიდან, რადიანი. turn: კოჭის სიბრტყის გადახრა ჩრდილოეთიდან, გრადუსი. */
export const needleAt = (mA: number, turn: number, place: number) => { const a = (turn * Math.PI) / 180, c = coilB(mA), h = places[place].b; return Math.atan2(c * Math.cos(a), h - c * Math.sin(a)); };
/** ლენცის რგოლები: ღერძიდან რგოლამდე და მაგნიტის საწყისი მანძილი, cm. */
export const LENZ = { arm: 8, far: 13, near: 1 };

/* ---- დენი სხვადასხვა გარემოში ---- */
const FARADAY = 96485;
/** ელექტროლიტები: ლითონის მოლური მასა g/mol-ში და იონის მუხტი. ბოლო, გამოხდილი წყალი, დენს თითქმის არ ატარებს. */
export const salts = [{ name: 'სპილენძის სულფატი', short: 'სპილენძი', M: 63.55, z: 2, water: '#1f7fd0', film: '#e08a56' }, { name: 'ვერცხლის ნიტრატი', short: 'ვერცხლი', M: 107.87, z: 1, water: '#dfe9ec', film: '#dfe3e6' }, { name: 'გამოხდილი წყალი', short: 'წყალი', M: 0, z: 1, water: '#d3e6ec', film: '#e08a56' }];
/** გამოყოფილი ლითონის მასა, g; q კულონებში. */
export const deposit = (salt: number, q: number) => (salts[salt].M * q) / (salts[salt].z * FARADAY);
export const BATH = { fast: 60, top: 3600 };
/** ტყვიის ელემენტი: ტევადობა mAh-ში, შიდა წინაღობა Ω-ში, დამუხტვის ეფექტიანობა, ნათურის წინაღობა. */
export const ACCU = { cap: 500, r: 0.08, keep: 0.9, lamp: 3.7, fast: 400 };
export const accuE = (soc: number) => 1.96 + 0.16 * soc - 0.22 * Math.exp(-soc / 0.03);
/** პაშენის კანონის მუდმივები: A 1/(Pa·m)-ში, B V/(Pa·m)-ში. */
export const gasTube = [{ name: 'ჰაერი', A: 11.25, B: 273.8, glow: '#ff3f8a', dark: '#5a6cff' }, { name: 'ნეონი', A: 3, B: 75, glow: '#ff4a1c', dark: '#ff9a3a' }, { name: 'არგონი', A: 9, B: 135, glow: '#8f5bff', dark: '#58a6ff' }];
export const pressures = [1, 2, 5, 10, 20, 50, 100, 200], gaps = [5, 10, 20];
/** გარღვევის ძაბვა, V; pd Pa·m-ში. კათოდის მეორეული ემისიის კოეფიციენტი 0.01-ია. ძალიან მცირე pd-ზე განმუხტვა ვერ ინთება. */
export const paschen = (g: number, pd: number) => { const k = Math.log(gasTube[g].A * pd) - Math.log(Math.log(1 + 1 / 0.01)); return k > 0.02 ? (gasTube[g].B * pd) / k : Infinity; };
export const TUBE_TOP = 3000;
/** კათოდის ტემპერატურები, K. პირველი ცივი კათოდია. */
export const heats = [293, 1900, 2000, 2100, 2200];
/** რიჩარდსონის დენი, mA: ვოლფრამი, W = 4.5 eV, ზედაპირი 0.5 cm². */
export const emission = (T: number) => 0.5 * 60 * T * T * Math.exp(-4.5 / (8.617e-5 * T)) * 1000;
/** ლენგმიურის კანონის კოეფიციენტი, mA/V^1.5. */
export const PERV = 0.01;
export const valveI = (u: number, T: number) => { const top = emission(T); if (top < 1e-9) return 0; if (u <= 0) return Math.min(top, 0.02) * Math.exp(u / 0.35); const c = 0.02 + PERV * u ** 1.5; return 1 / (c ** -6 + top ** -6) ** (1 / 6); };
/** ნიმუშის წინაღობა, mΩ. YBCO: წრფივი ნაწილი და გადასვლა TC-სთან. სპილენძი: ცხრილის მნიშვნელობები. */
export const samples = ['YBCO კერამიკა', 'სპილენძის მავთული'];
const cuT = [[77, 0.2], [100, 0.35], [150, 0.7], [200, 1.05], [250, 1.39], [300, 1.72]];
export const sampleR = (k: number, T: number) => { if (k === 0) return (8 + 0.173 * T) / (1 + Math.exp(-(T - TC) / 0.45)); const i = Math.max(0, Math.min(cuT.length - 2, cuT.findIndex((c) => c[0] > T) - 1)), [a, b] = [cuT[i], cuT[i + 1]]; return (60 * (a[1] + ((T - a[0]) / (b[0] - a[0])) * (b[1] - a[1]))) / 1.72; };
/** ორი მიმყვანი სადენისა და კონტაქტის წინაღობა, mΩ. */
export const LEADS = 850;
/** ლითონების წყვილები: E = aT + bT², µV, T ცელსიუსებში. */
export const pairs = [{ name: 'სპილენძი და კონსტანტანი', a: 38.7, b: 0.041, color: '#c8794a' }, { name: 'რკინა და კონსტანტანი', a: 50.4, b: 0.023, color: '#6b6f73' }, { name: 'კონსტანტანი და კონსტანტანი', a: 0, b: 0, color: '#c9ccc8' }];
export const seebeck = (k: number, hot: number, cold: number) => (pairs[k].a * (hot - cold) + pairs[k].b * (hot ** 2 - cold ** 2)) / 1000;
/** პიეზოკერამიკა: d₃₃ pC/N-ში (რიცხობრივად pm/V-იც არის), ტევადობა nF-ში, ვოლტმეტრის წინაღობა GΩ-ში. */
export const PZT = { d: 300, c: 0.7, r: 10 };
/** ვარვარა ნათურა: ნომინალური ძაბვა და დენი, ძაფის სამუშაო და გადაწვის ტემპერატურა. */
export const LAMP = { u: 6, i: 0.3, T: 2400, burn: 2950, cold: 295 };
export const lampR = (T: number) => (LAMP.u / LAMP.i) * (T / LAMP.T) ** 1.2;
/** ძაფის დამყარებული ტემპერატურა: მიღებულ სიმძლავრეს ის გამოსხივებით გასცემს. */
export const lampT = (u: number) => { let a: number = LAMP.cold, b = 5000; for (let i = 0; i < 40; i++) { const T = (a + b) / 2; if ((u * u) / lampR(T) > (LAMP.u * LAMP.i * (T ** 4 - LAMP.cold ** 4)) / LAMP.T ** 4) a = T; else b = T; } return (a + b) / 2; };
/** რას აჩვენებს ხელსაწყო: ორი კონტაქტით გაზომვისას სადენების წინაღობაც შედის. */
export const cryoR = (p: P, s: RigState) => sampleR(p('k'), s.T) + (p('w') === 2 ? LEADS : 0);
/** ამპერის სასწორი: კუთხის შეცვლა მხოლოდ 2 cm სიგრძის ღეროსთვის შეიძლება, უფრო გრძელი პოლუსებს შორის ვერ ტრიალდება. */
export const tilt = (p: P) => (p('l') === 2 ? p('ang') : 90);
/** ამპერის ძალა, mN: ველი mT-ში, დენი A-ში, სიგრძე cm-ში, კუთხე გრადუსებში. */
export const ampereF = (b: number, i: number, l: number, a: number) => (b * i * l * Math.sin((a * Math.PI) / 180)) / 100;
export const G0 = 9.81;
/** ორი კოჭა: ურთიერთინდუქციის კოეფიციენტი mH-ში. რკინის გულარი ნაკადს 9-ჯერ ზრდის. */
export const mutual = (core: number, d: number) => 1.5 * (core ? 9 : 1) * Math.exp(-d / 4);
/** გალვანომეტრი ბიძგის რეჟიმში: საკუთარი სიხშირე, მილევა და დანაყოფების რაოდენობა 1 mWb-ზე. */
const GALV = { w: 5, z: 0.35, k: 2.222 }, SWING = Math.exp((-GALV.z * Math.acos(GALV.z)) / Math.sqrt(1 - GALV.z ** 2));
/** ელექტროგადამცემი ხაზი: 6 V წყარო, n-ჯერ ამწევი და დამწევი იდეალური ტრანსფორმატორები, R წინაღობის ხაზი და 6 V-ის ნათურა. */
export const gridAt = (n: number, R: number) => { let u = LAMP.u; for (let k = 0; k < 200; k++) { const r = lampR(lampT(u)); u += 0.5 * ((LAMP.u * r) / (r + R / n ** 2) - u); } const T = lampT(u), i = u / lampR(T), line = i / n; return { u, T, i, line, up: LAMP.u * n, load: u * i, lost: line * line * R, part: (100 * line * line * R) / (LAMP.u * i) }; };
const gridCache = new Map<string, ReturnType<typeof gridAt>>();
export const gridOf = (p: P) => { const key = `${p('n')}/${p('r')}`; let g = gridCache.get(key); if (!g) gridCache.set(key, (g = gridAt(p('n'), p('r')))); return g; };
/** დისკოების განმუხტვის დრო, s: ალის გარეშე და ალამდე d სანტიმეტრზე. */
export const FLAME = { u: 2, dry: 600 };
export const flameTau = (lit: boolean, d: number) => (lit ? Math.exp(d / 4.5) : FLAME.dry);
const clock = (t: number) => `${Math.floor(t / 60)} წთ ${n(Math.floor(t % 60), 0)} წმ`;

export const rigs: Record<RigDef, Rig> = {
  bath: {
    size: 19, tall: 17, look: [7, 20, 60], init: { t: 0, q: 0, on: 0, salt: 0, i: 1, m: 0, side: 1 },
    params: [pick('salt', 'ჭურჭელში ასხია', salts.map((x, i) => [i, x.name] as [number, string])), { key: 'i', name: 'დენი', unit: ' A', min: 0.5, max: 3, step: 0.5, def: 1, digits: 1 }],
    step: (p, s, dt) => { const side = p('@') || s.side; s.i = p('i'); if (s.salt !== p('salt') || s.side !== side) Object.assign(s, { salt: p('salt'), t: 0, q: 0, on: 0, m: 0, side }); if (!s.on || !p('@')) return false; const h = Math.min(dt * BATH.fast, BATH.top - s.t); s.t += h; s.q += (s.salt === 2 ? 0 : s.i) * h; s.m = deposit(s.salt, s.q); if (s.t >= BATH.top) s.on = 0; return true; },
    caption: (p, s) => (p('salt') === 2 || !p('@') ? 'I = 0 A' : `m = ${n(s.m, 2)} g`),
    reads: (p, s) => [['დენი', !p('@') ? 'წრედი გახსნილია' : p('salt') === 2 ? 'თითქმის არ გადის' : s.on ? `${n(p('i'), 1)} A` : 'გამორთულია'], ['გავლილი დრო', clock(s.t)], ['გავლილი მუხტი', `${n(s.q, 0)} C`], ['კათოდზე დაემატა', `${n(s.m, 3)} g`], ['ანოდს მოაკლდა', `${n(s.m, 3)} g`], ['ცდა', `${BATH.fast}-ჯერ აჩქარებულია`]],
    acts: [{ text: (_, s) => (s.on ? 'დენის გამორთვა' : 'დენის ჩართვა'), off: (_, s) => s.t >= BATH.top, run: (_, s) => { s.on = s.on ? 0 : 1; } }, { text: () => 'ახალი ფირფიტების ჩადება', off: (_, s) => !s.t, run: (_, s) => { Object.assign(s, { t: 0, q: 0, on: 0, m: 0 }); } }],
    row: (p, s) => (!s.on && s.q > 0 ? { kind: 'bath', values: [Math.round(s.q), Number(s.m.toFixed(3)), p('salt')] } : undefined),
  },
  accu: {
    size: 21, tall: 17, look: [7, 22, 66], init: { soc: 0, in: 0, out: 0, wi: 0, wo: 0, u: 1.74, cur: 0, mode: 0, full: 0, dead: 0, t: 0 },
    params: [pick('mode', 'გადამრთველი', [[0, 'გახსნილი'], [1, 'დამტენზე'], [2, 'ნათურაზე']]), { key: 'i', name: 'დამუხტვის დენი', unit: ' A', min: 0.2, max: 1, step: 0.2, def: 0.6, digits: 1 }],
    step: (p, s, dt) => {
      const mode = p('@') === 1 ? p('mode') : 0; if (s.mode !== mode) { if (mode === 1 && s.out > 0) Object.assign(s, { in: 0, out: 0, wi: 0, wo: 0 }); s.mode = mode; s.full = 0; s.dead = 0; } let left = Math.min(dt, 0.1) * ACCU.fast, busy = false;
      while (left > 1e-9) { const h = Math.min(4, left), e = accuE(s.soc); left -= h; s.cur = 0; if (mode === 1 && !s.full) { s.cur = p('i'); s.u = e + 0.12 + s.cur * ACCU.r + 0.35 / (1 + Math.exp((0.93 - s.soc) / 0.02)); const q = (s.cur * h) / 3.6; s.in += q; s.wi += q * s.u; s.soc = Math.min(1, s.soc + (q * ACCU.keep) / ACCU.cap); if (s.soc >= 1) s.full = 1; busy = true; } else if (mode === 2 && !s.dead) { s.cur = -e / (ACCU.r + ACCU.lamp); s.u = -s.cur * ACCU.lamp; const q = (-s.cur * h) / 3.6; s.out += q; s.wo += q * s.u; s.soc = Math.max(0, s.soc - q / ACCU.cap); if (s.soc <= 0) s.dead = 1; busy = true; } else { s.u = e; if (mode === 2) s.u = 0; } s.t += h; }
      if (!busy) s.cur = 0; return busy;
    },
    caption: (_, s) => `U = ${n(s.u, 2)} V`,
    reads: (_, s) => [['ძაბვა', `${n(s.u, 2)} V`], ['დენი', Math.abs(s.cur) < 1e-3 ? 'არ გადის' : `${n(Math.abs(s.cur), 2)} A, ${s.cur > 0 ? 'იმუხტება' : 'განიმუხტება'}`], ['დამუხტულობა', `${n(s.soc * 100, 0)}%`], ['მიღებული', `${n(s.in, 0)} mAh, ${n(s.wi, 0)} mWh`], ['დაბრუნებული', `${n(s.out, 0)} mAh, ${n(s.wo, 0)} mWh`], ...(s.out > 0 && s.in > 0 && s.dead ? [['ენერგიის მ.ქ.კ.', `${n((100 * s.wo) / s.wi, 0)}%`] as [string, string]] : []), ['ცდა', `${ACCU.fast}-ჯერ აჩქარებულია`]],
    row: (_, s) => (s.dead && s.in > 20 ? { kind: 'accu', values: [Math.round(s.in), Math.round(s.out), Math.round((100 * s.wo) / s.wi)] } : undefined),
  },
  tube: {
    size: 21, tall: 16, look: [8, 14, 62], init: { u: 0, run: 0, lit: 0, ub: 0, key: -1, tries: 0, t: 0, fail: 0 },
    params: [pick('gas', 'აირი მილში', gasTube.map((x, i) => [i, x.name] as [number, string])), pick('p', 'წნევა', pressures.map((x, i) => [i, `${x} Pa`] as [number, string]), 4), pick('d', 'მანძილი ელექტროდებს შორის', gaps.map((x, i) => [i, `${x} cm`] as [number, string]), 2)],
    step: (p, s, dt) => { const key = p('gas') * 100 + p('p') * 10 + p('d'); if (s.key !== key) Object.assign(s, { key, u: 0, run: 0, lit: 0, ub: 0, fail: 0 }); s.t += dt; if (s.run) { const top = paschen(p('gas'), (pressures[p('p')] * gaps[p('d')]) / 100); s.u += Math.min(dt, 0.1) * 700; if (s.u >= top) { s.ub = top; s.u = top; s.lit = 1; s.run = 0; s.tries++; } else if (s.u >= TUBE_TOP) { s.u = TUBE_TOP; s.run = 0; s.fail = 1; } return true; } return !!s.lit; },
    caption: (_, s) => (s.lit ? `U = ${n(s.ub, 0)} V` : `U = ${n(s.u, 0)} V`),
    reads: (p, s) => [['ძაბვა ელექტროდებზე', `${n(s.u, 0)} V`], ['მდგომარეობა', s.lit ? 'აირი ატარებს და ანათებს' : s.fail ? '3 kV-ზეც არ აინთო' : 'აირი იზოლატორია'], ['გარღვევის ძაბვა', s.ub ? `${n(s.ub, 0)} V` : '–'], ['p·d', `${n((pressures[p('p')] * gaps[p('d')]) / 100, 2)} Pa·m`]],
    acts: [{ text: (_, s) => (s.lit || s.fail ? 'თავიდან' : 'ძაბვის აწევა ნულიდან'), off: (_, s) => !!s.run, run: (_, s) => { const again = s.lit || s.fail; Object.assign(s, { u: 0, lit: 0, ub: 0, fail: 0, run: again ? 0 : 1 }); } }],
    row: (p, s) => (s.lit ? { kind: 'paschen', values: [Number(((pressures[p('p')] * gaps[p('d')]) / 100).toFixed(2)), Math.round(s.ub), p('gas')] } : undefined),
  },
  valve: {
    size: 16, tall: 20, look: [9, 13, 54], init: { t: 0, T: 293 },
    params: [pick('heat', 'კათოდის ტემპერატურა', heats.map((x, i) => [i, i ? `${x} K` : 'ცივი'] as [number, string])), { key: 'u', name: 'ანოდის ძაბვა', unit: ' V', min: -40, max: 120, step: 5, def: 0, sign: true }],
    step: (p, s, dt) => { const goal = heats[p('heat')]; s.t += dt; s.T += (goal - s.T) * (1 - Math.exp(-dt * 3)); if (Math.abs(goal - s.T) < 2) s.T = goal; return s.T !== goal || p('heat') > 0; },
    caption: (p, s) => `I = ${n(valveI(anodeU(p), s.T), 2)} mA`,
    reads: (p, s) => [['კათოდი', `${n(s.T, 0)} K`], ['ანოდის დენი', `${n(valveI(anodeU(p), s.T), 2)} mA`], ['კათოდი წამში გამოასხივებს', emission(s.T) < 1e-6 ? 'ელექტრონები არ გამოდის' : `${n(emission(s.T) / 1.602e-1, 1)}·10¹⁵ ელექტრონს`], ['რა ზღუდავს დენს', anodeU(p) <= 0 || emission(s.T) < 1e-6 ? '–' : PERV * anodeU(p) ** 1.5 < emission(s.T) ? 'ელექტრონების ღრუბელი' : 'კათოდის ტემპერატურა']],
    row: (p, s) => (p('@') === 1 && p('heat') > 0 && s.T === heats[p('heat')] && p('u') >= 0 ? { kind: 'valve', values: [p('u'), Number(valveI(anodeU(p), s.T).toFixed(2)), s.T] } : undefined),
  },
  cryo: {
    size: 19, tall: 26, look: [12, 17, 74], init: { T: 295, cool: 0, k: 0, low: 295, drops: 0, seen: 0 },
    params: [pick('k', 'ნიმუში', samples.map((x, i) => [i, x] as [number, string])), pick('w', 'როგორ ვზომავთ', [[2, 'ორი კონტაქტით'], [4, 'ოთხი კონტაქტით']], 4)],
    step: (p, s, dt) => { if (s.k !== p('k')) Object.assign(s, { k: p('k'), T: 295, cool: 0, low: 295 }); const was = s.T, goal = s.cool ? 77.4 : 295, near = s.k === 0 && Math.abs(s.T - TC) < 6 ? 0.35 : 1; let left = Math.min(dt, 0.1); while (left > 1e-9) { const h = Math.min(0.02, left); left -= h; const v = Math.max(1.2, Math.abs(goal - s.T) * 0.13) * near * h; s.T = Math.abs(goal - s.T) <= v ? goal : s.T + Math.sign(goal - s.T) * v; } s.low = Math.min(s.low, s.T); if (s.k === 0 && was >= TC && s.T < TC) s.drops++; return s.T !== was; },
    caption: (p, s) => `R = ${n(cryoR(p, s), 2)} mΩ`,
    reads: (p, s) => [['ტემპერატურა', `${n(s.T, 1)} K (${n(s.T - 273.15, 0)} °C)`], ['წინაღობა', `${n(cryoR(p, s), 2)} mΩ`], ['ნიმუში', s.k === 0 && s.T < TC - 2 ? 'ზეგამტარია' : 'ჩვეულებრივი გამტარია'], ['გაზომვა', p('w') === 4 ? 'დენს და ძაბვას ცალკე წყვილები ემსახურება' : 'სადენების წინაღობაც ემატება']],
    acts: [{ text: (_, s) => (s.cool ? 'ნიმუშის ამოწევა და გათბობა' : 'ნიმუშის ჩაშვება აზოტში'), run: (_, s) => { s.cool = s.cool ? 0 : 1; } }],
    row: (p, s) => (p('@') && p('w') === 4 ? { kind: 'cryo', values: [Number(s.T.toFixed(1)), Number(sampleR(p('k'), s.T).toFixed(2)), p('k')] } : undefined),
  },
  couple: {
    size: 19, tall: 18, look: [8, 17, 60], init: { T: 20 },
    params: [pick('k', 'მავთულები', pairs.map((x, i) => [i, x.name] as [number, string])), { key: 'hot', name: 'ცხელი წყლის ტემპერატურა', unit: ' °C', min: 20, max: 100, step: 10, def: 20 }, pick('cold', 'ცივი ჭურჭელი', [[0, 'ყინულიანი წყალი, 0 °C'], [1, 'ოთახის წყალი, 20 °C']])],
    step: (p, s, dt) => { const d = p('hot') - s.T, v = 12 * Math.min(dt, 0.1); if (Math.abs(d) <= v) { const was = s.T; s.T = p('hot'); return was !== s.T; } s.T += Math.sign(d) * v; return true; },
    caption: (p, s) => `U = ${n(coupleU(p, s.T), 2)} mV`,
    reads: (p, s) => [['ცხელი შენადუღი', `${n(s.T, 0)} °C`], ['ცივი შენადუღი', `${p('cold') * 20} °C`], ['ტემპერატურათა სხვაობა', `${n(s.T - p('cold') * 20, 0)} K`], ['ძაბვა', `${n(coupleU(p, s.T), 2)} mV`]],
    row: (p, s) => (p('@') && s.T === p('hot') ? { kind: 'couple', values: [s.T - p('cold') * 20, Number(coupleU(p, s.T).toFixed(2)), p('k') + 10 * p('cold')] } : undefined),
  },
  piezo: {
    size: 16, tall: 21, look: [9, 15, 54], init: { f: 0, q: 0, u: 0, peak: 0, at: 0, down: 0, back: 0, mode: 0, goal: 0, dry: 0 },
    params: [pick('mode', 'რას ვცდით', [[0, 'ძალა ქმნის ძაბვას'], [1, 'ძაბვა ცვლის ზომას']]), { key: 'f', name: 'ძალა', unit: ' N', min: 50, max: 500, step: 50, def: 200, when: (p) => p('mode') === 0 }, { key: 'u', name: 'ძაბვა კრისტალზე', unit: ' V', min: -1000, max: 1000, step: 100, def: 0, sign: true, when: (p) => p('mode') === 1 }],
    step: (p, s, dt) => {
      if (s.mode !== p('mode')) Object.assign(s, { mode: p('mode'), f: 0, q: 0, u: 0, peak: 0, down: 0, back: 0, dry: 0 }); if (!p('#crystal')) { Object.assign(s, { f: 0, q: 0, u: 0, down: 0 }); return false; } if (s.mode) { s.u = p('@') * p('u'); return false; } const goal = s.down ? s.goal : 0; let left = Math.min(dt, 0.1);
      while (left > 1e-9) { const h = Math.min(0.005, left); left -= h; const d = goal - s.f, v = 6000 * h, step = Math.abs(d) <= v ? d : Math.sign(d) * v; s.f += step; s.q += (step * PZT.d) / 1000; s.q *= Math.exp(-h / (PZT.r * PZT.c)); s.u = s.q / PZT.c; if (step > 0 && s.u > s.peak) { s.peak = s.u; s.at = s.goal; } if (step < 0) s.back = Math.min(s.back, s.u); } if (s.down && s.f === goal && Math.abs(s.u) < 0.12 * s.peak) s.dry = 1; return s.f !== goal || Math.abs(s.u) > 0.3;
    },
    caption: (p, s) => (s.mode ? `Δh = ${n(PZT.d * s.u / 1000, 0)} nm` : `U = ${n(p('@') * s.u, 0)} V`),
    reads: (p, s) => (s.mode ? [['ძაბვა', `${n(s.u, 0)} V`], ['სიმაღლის ცვლილება', `${n((PZT.d * s.u) / 1000, 0)} nm`], ['ნახატზე', 'ცვლილება მილიონჯერ არის გადიდებული']] : [['ძალა', `${n(s.f, 0)} N`], ['მუხტი ელექტროდზე', `${n(s.q, 0)} nC`], ['ძაბვა', p('@') ? `${n(p('@') * s.u, 0)} V` : 'წრედი გახსნილია'], ['უდიდესი ძაბვა დაჭერისას', s.peak ? `${n(s.peak, 0)} V` : '–']]),
    acts: [{ text: (_, s) => (s.down ? 'წნეხის მოშვება' : 'წნეხის დაჭერა'), off: (p) => p('mode') === 1 || !p('#crystal'), run: (p, s) => { if (!s.down) Object.assign(s, { peak: 0, back: 0, dry: 0, q: 0, goal: p('f') }); s.down = s.down ? 0 : 1; } }],
    row: (p, s) => (p('@') && !s.mode && s.down && s.peak && s.f === p('f') && s.at === p('f') ? { kind: 'piezo', values: [s.at, Math.round(s.peak), 0] } : undefined),
  },
  filament: {
    size: 15, tall: 16, look: [7, 15, 48], init: { T: 295, burnt: 0, inrush: 0, i: 0, part: 0, was: 0, on: 0 },
    params: [pick('part', 'ვაზნაში ჩართულია', [[0, 'ვარვარა ნათურა, 6 V'], [1, 'რეზისტორი, 20 Ω']]), { key: 'u', name: 'ძაბვა', unit: ' V', min: 0, max: 12, step: 0.5, def: 0, digits: 1 }],
    step: (p, s, dt) => { if (s.part !== p('part')) Object.assign(s, { part: p('part'), T: LAMP.cold, inrush: 0 }); const u = p('@') ? p('u') : 0; if (s.part) { s.T = LAMP.cold; s.i = u / 20; s.was = u; return false; } if (s.burnt) { s.i = 0; s.T += (LAMP.cold - s.T) * (1 - Math.exp(-dt * 6)); return s.T > LAMP.cold + 3; } if (u !== s.was) { s.inrush = Math.max(u / lampR(s.T), 0); s.was = u; } const goal = lampT(u), from = s.T; s.T += (goal - s.T) * (1 - Math.exp(-dt * 7)); if (Math.abs(goal - s.T) < 6) s.T = goal; s.i = u / lampR(s.T); if (s.T > LAMP.burn) { s.burnt = 1; s.i = 0; } return /* ბოლო კადრიც უნდა დაიხატოს */ s.T !== from; },
    caption: (_, s) => (s.burnt && !s.part ? 'ძაფი გადაიწვა' : `I = ${n(s.i * 1000, 0)} mA`),
    reads: (p, s) => [['დენი', `${n(s.i * 1000, 0)} mA`], ['წინაღობა', s.part ? '20.0 Ω' : s.burnt ? 'წრედი გაწყვეტილია' : `${n(lampR(s.T), 1)} Ω`], ['სიმძლავრე', `${n((p('@') ? p('u') : 0) * s.i, 2)} W`], ...(s.part ? [] : [['ძაფის ტემპერატურა', `${n(s.T, 0)} K`], ['დენი ჩართვის წამს', s.inrush ? `${n(s.inrush, 2)} A` : '–']] as [string, string][])],
    acts: [{ text: () => 'ცივ ნათურაზე 6 V-ის უცებ მიწოდება', off: (p, s) => !!s.burnt || p('part') === 1, run: (_, s) => { Object.assign(s, { T: LAMP.cold, was: 0, inrush: 0 }); return { u: 6 }; } }, { text: () => 'ახალი ნათურის ჩახრახნა', off: (_, s) => !s.burnt, run: (_, s) => { Object.assign(s, { burnt: 0, T: LAMP.cold, i: 0, was: 0, inrush: 0 }); return { u: 0 }; } }],
    row: (p, s) => (p('@') && p('u') > 0 && !(s.burnt && !s.part) && (s.part || Math.abs(s.T - lampT(p('u'))) < 0.01) ? { kind: 'lampiv', values: [p('u'), Math.round(s.i * 1000), p('part')] } : undefined),
  },
  scales: {
    size: 20, tall: 21, look: [9, 31, 56], init: { g: 0, i: 0 },
    params: [{ key: 'i', name: 'დენი ღეროში', unit: ' A', min: -5, max: 5, step: 0.5, def: 0, digits: 1, sign: true }, pick('l', 'ღეროს სიგრძე ველში', [2, 4, 6, 8].map((x) => [x, `${x} cm`] as [number, string]), 4), { key: 'ang', name: 'კუთხე ღეროსა და ველს შორის', unit: '°', min: 0, max: 90, step: 15, def: 90, when: (p) => p('l') === 2 }, pick('b', 'მაგნიტი', [[60, '60 mT'], [120, '120 mT']], 120)],
    step: (p, s, dt) => { const goal = ampereF(p('b'), p('@') * p('i'), p('l'), tilt(p)) / G0, was = s.g; s.i = p('i'); s.g += (goal - s.g) * (1 - Math.exp(-dt * 9)); if (Math.abs(goal - s.g) < 0.004) s.g = goal; return s.g !== was; },
    caption: (_, s) => `${s.g > 0.004 ? '+' : ''}${n(s.g, 2)} g`,
    reads: (p, s) => [['სასწორი', `${s.g > 0.004 ? '+' : ''}${n(s.g, 2)} g`], ['ძალა მაგნიტზე', Math.abs(s.g) < 0.004 ? '0 mN' : `${n(Math.abs(s.g) * G0, 1)} mN, ${s.g > 0 ? 'ქვემოთ' : 'ზემოთ'}`], ['ძალა ღეროზე', Math.abs(s.g) < 0.004 ? '0 mN' : `${n(Math.abs(s.g) * G0, 1)} mN, ${s.g > 0 ? 'ზემოთ' : 'ქვემოთ'}`], ...(p('l') === 2 ? [] : [['კუთხის შეცვლა', 'მხოლოდ 2 cm ღეროთი']] as [string, string][])],
    row: (p, s) => (p('@') && p('i') !== 0 && Math.abs(s.g - ampereF(p('b'), p('@') * p('i'), p('l'), tilt(p)) / G0) < 1e-9 ? { kind: 'ampere', values: [p('i'), Number((Math.round(s.g * 100) / 100 * G0).toFixed(1)), (p('b') * 100 + tilt(p)) * 10 + p('l')] } : undefined),
  },
  pulse: {
    size: 26, tall: 18, look: [7, 20, 78], init: { psi: 0, a: 0, w: 0, on: 0, peak: 0, ev: 0, dir: 0, i: 0, code: 0, still: 9, moved: 0, count: 0 },
    params: [{ key: 'i', name: 'პირველი კოჭის დენი', unit: ' A', min: 0.5, max: 1.5, step: 0.25, def: 1, digits: 2 }, pick('core', 'გულარი', [[0, 'ჰაერი'], [1, 'რკინა']], 1), { key: 'd', name: 'მანძილი კოჭებს შორის', unit: ' cm', min: 0, max: 8, step: 2, def: 0 }],
    step: (p, s, dt) => {
      const psi = s.on && p('@') ? p('@') * mutual(p('core'), p('d')) * p('i') : 0, kick = psi - s.psi; if (Math.abs(kick) > 1e-9) { const sw = s.ev === 2 || s.ev === -2; if (sw) { s.ev /= 2; s.i = p('i'); s.code = p('core') * 100 + p('d'); s.count++; } else { s.ev = 0; s.moved++; } if (sw || s.still > 0.3) { s.peak = 0; s.dir = Math.sign(kick); } s.psi = psi; s.w += (kick * GALV.k * GALV.w) / SWING; s.still = 0; }
      const was = s.a; let left = Math.min(dt, 0.1); while (left > 1e-9) { const h = Math.min(0.002, left); left -= h; s.w -= (GALV.w ** 2 * s.a + 2 * GALV.z * GALV.w * s.w) * h; s.a += s.w * h; if (s.a * s.dir > s.peak * s.dir) s.peak = s.a; } if (Math.abs(s.a) < 0.06 && Math.abs(s.w) < 0.3) { s.a = s.w = 0; s.still += dt; return s.still < 1.5 || was !== 0; } return true;
    },
    caption: (_, s) => `${n(s.a, 0)} დანაყოფი`,
    reads: (p, s) => [['პირველი კოჭის დენი', !p('@') ? 'წრედი გახსნილია' : s.on ? `${n(p('i'), 2)} A` : 'გამორთულია'], ['გალვანომეტრი ახლა', `${n(s.a, 0)} დანაყოფი`], ['უდიდესი გადახრა', s.peak ? `${n(s.peak, 1)} დანაყოფი` : '–'], ['მეორე კოჭის დენი', s.still > 0 ? 'არ გადის' : 'მოკლე ბიძგია']],
    acts: [{ text: (_, s) => (s.on ? 'დენის გამორთვა' : 'დენის ჩართვა'), run: (_, s) => { s.on = s.on ? 0 : 1; s.ev = s.on ? 2 : -2; } }],
    row: (p, s) => (p('@') && Math.abs(s.ev) === 1 && s.still > 0 && s.peak ? { kind: 'pulse', values: [s.i, Number(Math.abs(s.peak).toFixed(1)), s.code] } : undefined),
  },
  grid: {
    size: 27, tall: 19, look: [8, 20, 82], init: { T: 295 },
    params: [pick('n', 'როგორ გადავცემთ ენერგიას', [[1, 'პირდაპირ, 6 V'], [2, 'ტრანსფორმატორებით, 12 V'], [5, 'ტრანსფორმატორებით, 30 V']], 1), pick('r', 'ხაზის წინაღობა', [5, 10, 20].map((x) => [x, `${x} Ω`] as [number, string]), 20)],
    step: (p, s, dt) => { const goal = gridOf(p).T, was = s.T; s.T += (goal - s.T) * (1 - Math.exp(-dt * 7)); if (Math.abs(goal - s.T) < 6) s.T = goal; return s.T !== was; },
    caption: (p) => `ხაზში იკარგება ${n(gridOf(p).part, 0)}%`,
    reads: (p) => { const g = gridOf(p); return [['ძაბვა ხაზის დასაწყისში', `${g.up} V`], ['დენი ხაზში', `${n(g.line * 1000, 0)} mA`], ['ხაზში დაკარგული სიმძლავრე', `${n(g.lost, 2)} W`], ['ძაბვა ნათურაზე', `${n(g.u, 2)} V`], ['ნათურის სიმძლავრე', `${n(g.load, 2)} W`], ['დაკარგული ნაწილი', `${n(g.part, 1)}%`]]; },
    row: (p, s) => { const g = gridOf(p); return s.T === g.T ? { kind: 'grid', values: [g.up, Number(g.part.toFixed(1)), p('r')] } : undefined; },
  },
  flame: {
    size: 22, tall: 19, look: [9, 15, 62], init: { u: 0, lit: 0, t: 0, half: 0, at: 0, mix: 0, d: 0, was: 0, dry: 0, burnt: 0, time: 0 },
    params: [{ key: 'd', name: 'სანთლის დაშორება დისკოებიდან', unit: ' cm', min: 0, max: 12, step: 4, def: 0 }],
    step: (p, s, dt) => { if (s.d !== p('d') || s.was !== s.lit) { if (s.u > 0 && s.t > 0) s.mix = 1; s.d = p('d'); s.was = s.lit; } s.time += dt; const h = Math.min(dt, 0.1); if (s.u > 0) { const from = s.u, tau = flameTau(!!s.lit && !!p('#candle'), s.d); s.u *= Math.exp(-h / tau); if (!s.half && s.u <= FLAME.u / 2) { s.half = s.t + tau * Math.log(from / (FLAME.u / 2)); s.at = s.d; } s.t += h; if (!s.lit && !s.mix) s.dry = s.u > 0.9 * FLAME.u ? s.t : 0; if (s.u < 0.004) s.u = 0; return true; } return !!s.lit; },
    caption: (p, s) => `U = ${n(p('@') ? s.u : 0, 2)} kV`,
    reads: (p, s) => [['ძაბვა დისკოებს შორის', p('@') ? `${n(s.u, 2)} kV` : 'წრედი გახსნილია'], ['დრო დამუხტვის შემდეგ', s.t ? `${n(s.t, 1)} s` : '–'], ['ძაბვა განახევრდა', s.half && !s.mix ? `${n(s.half, 1)} s-ში` : '–'], ['ჰაერი დისკოებს შორის', s.lit ? 'იონებს შეიცავს და ატარებს' : 'იზოლატორია']],
    acts: [{ text: () => 'დისკოების დამუხტვა 2 kV-მდე', run: (p, s) => { Object.assign(s, { u: FLAME.u, t: 0, half: 0, mix: 0, dry: 0, d: p('d'), was: s.lit }); } }, { text: (_, s) => (s.lit ? 'სანთლის ჩაქრობა' : 'სანთლის ანთება'), run: (_, s) => { s.lit = s.lit ? 0 : 1; if (s.lit) s.burnt = 1; } }],
    row: (p, s) => (p('@') && s.half && !s.mix ? { kind: 'flame', values: [s.at, Number(s.half.toFixed(2)), 0] } : undefined),
  },
  domains: {
    size: 27, tall: 25, look: [8, 22, 84], init: { m: 0, seen: 0, core: 0, clicks: 0 },
    params: [pick('core', 'გულარი', [[0, 'რბილი რკინა'], [1, 'ფოლადი']]), { key: 'current', name: 'კოჭის დენი', unit: ' A', min: -3, max: 3, step: 0.1, def: 0, digits: 1, sign: true }],
    step: (p, s, dt) => { const c = irons[p('core')], i = ironI(p); if (s.core !== p('core')) { s.core = p('core'); s.m = 0; } const goal = Math.max(Math.tanh((i - c.hc) / c.a), Math.min(Math.tanh((i + c.hc) / c.a), s.m)), was = Math.round(s.m * 30); s.m = goal; if (Math.round(goal * 30) !== was) s.clicks++; const d = s.m - s.seen; s.seen += d * (1 - Math.exp(-dt * 7)); if (Math.abs(d) < 0.002) { s.seen = s.m; return Math.abs(d) > 0; } return true; },
    caption: (p, s) => (p('@') ? `B = ${n(fluxB(s.m, ironI(p), p('core')), 2)} T` : undefined),
    reads: (p, s) => [['გარე ველი H', `${n(HA * ironI(p), 1)} kA/m`], ['ინდუქცია B', `${n(fluxB(s.m, ironI(p), p('core')), 2)} T`], ['ველის გასწვრივ', `ფართობის ${n(50 + 50 * s.m, 0)}%`], ['დამაგნიტება', `გაჯერების ${n(100 * s.m, 0)}%`]],
    acts: [{ text: () => 'გულარის განმაგნიტება', off: (p, s) => p('current') !== 0 || Math.abs(s.m) < 0.02, run: (_, s) => { s.m = 0; } }],
    row: (p, s) => (p('@') ? { kind: 'bh', values: [Number((HA * ironI(p)).toFixed(1)), Number(fluxB(s.m, ironI(p), p('core')).toFixed(2)), p('core')] } : undefined),
  },
  rails: {
    size: 26, tall: 17, look: [8, 26, 78], init: { x: 0, v: 0, run: 0, u: 0, peak: 0, free: 0, reach: 0, runs: 0, at: 0, field: 0, shut: 0, hold: 0 },
    params: [{ key: 'v', name: 'ღეროს სიჩქარე', unit: ' cm/s', min: 10, max: 60, step: 10, def: 30 }, { key: 'b', name: 'მაგნიტური ველი', unit: ' mT', min: 100, max: 500, step: 100, def: 300 }, pick('shut', 'წრედი', [[0, 'მხოლოდ ვოლტმეტრი'], [1, 'შეკრულია, 10 mΩ']])],
    step: (p, s, dt) => {
      if (!s.run) { s.u = 0; if (s.hold > 0) { s.hold -= dt; return true; } return false; } let left = Math.min(dt, 0.1); const bl = (p('b') / 1000) * RAIL.l;
      while (left > 1e-9 && s.run) { const h = Math.min(0.002, left); left -= h; if (s.run === 2) s.v -= s.v * h * ((p('shut') ? (bl * bl) / RAIL.r / RAIL.m : 0) + 0.15); s.x += s.v * h; s.u = bl * s.v * 1000; s.peak = Math.max(s.peak, s.u); if (s.x >= RAIL.way || s.v < 0.004) { s.x = Math.min(s.x, RAIL.way); s.reach = s.x / RAIL.way; s.free = s.run === 2 ? 1 : 0; s.shut = p('shut'); s.at = p('v'); s.field = p('b'); s.runs++; s.run = 0; s.v = 0; s.hold = 0.2; } } return true;
    },
    caption: (p, s) => `U = ${n(s.run ? p('@') * s.u : 0, 1)} mV`,
    reads: (p, s) => [['ძაბვა ღეროზე', p('@') ? `${n(p('@') * s.u, 1)} mV` : 'წრედი გახსნილია'], ['დენი', p('shut') ? `${n(s.u / 1000 / RAIL.r, 1)} A` : 'არ გადის'], ['დამამუხრუჭებელი ძალა', p('shut') ? `${n((s.u / RAIL.r) * (p('b') / 1000) * RAIL.l, 0)} mN` : '0 mN'], ['ბოლო მოძრაობა', !s.runs ? 'ჯერ არ ყოფილა' : s.free ? `ღერომ გზის ${n(s.reach * 100, 0)}% გაიარა` : `უდიდესი ძაბვა ${n(s.peak, 1)} mV`]],
    acts: [{ text: () => 'მუდმივი სიჩქარით გაწევა', off: (p, s) => !!s.run || !p('#rod'), run: (p, s) => { Object.assign(s, { x: 0, run: 1, v: p('v') / 100, peak: 0 }); } }, { text: () => 'ბიძგი და გაშვება', off: (p, s) => !!s.run || !p('#rod'), run: (p, s) => { Object.assign(s, { x: 0, run: 2, v: p('v') / 100, peak: 0 }); } }],
    row: (p, s) => (p('@') && !s.run && s.runs && !s.free && s.at === p('v') && s.field === p('b') ? { kind: 'rail', values: [s.at, Number(s.peak.toFixed(1)), s.field] } : undefined),
  },
  brake: {
    size: 27, tall: 23, look: [12, 20, 80], init: { a: 0, w: 0, t: 0, half: 0, i: -1, disk: -1, on: 0 },
    params: [pick('disk', 'ალუმინის დისკო', [[0, 'მთლიანი'], [1, 'დაჭრილი']]), { key: 'i', name: 'ელექტრომაგნიტის დენი', unit: ' A', min: 0, max: 4, step: 0.5, def: 0, digits: 1 }],
    step: (p, s, dt) => { if (s.i !== p('i') || s.disk !== p('disk')) { if (s.disk !== p('disk')) s.w = 0; s.i = p('i'); s.disk = p('disk'); s.half = 0; s.on = 0; } if (s.w <= 0) return false; const was = s.w; s.w *= Math.exp(-dt * (eddy(p('@') ? s.i : 0, s.disk === 1) + 1 / DISK.drag)); s.a += ((was + s.w) / 2) * dt * 2 * Math.PI; if (s.on) { s.t += dt; if (s.w <= DISK.f / 2) { s.half = s.t; s.on = 0; } } if (s.w < 0.03) s.w = 0; return true; },
    caption: (_, s) => `${n(s.w, 1)} ბრუნი/წმ`,
    reads: (p, s) => [['ბრუნვის სიხშირე', `${n(s.w, 2)} ბრუნი/წმ`], ['ველი პოლუსებს შორის', `${n(p('@') ? p('i') * 60 : 0, 0)} mT`], ['სიჩქარის განახევრების დრო', s.half ? `${n(s.half, 1)} s` : s.on ? `იზომება: ${n(s.t, 1)} s` : 'ჯერ არ გაზომილა']],
    acts: [{ text: () => 'დისკოს დატრიალება', off: (p) => !(p('disk') ? p('#cut') : p('#full')), run: (_, s) => { Object.assign(s, { w: DISK.f, t: 0, half: 0, on: 1 }); } }],
    row: (p, s) => (p('@') && s.half ? { kind: 'brake', values: [p('i'), Number(s.half.toFixed(2)), p('disk')] } : undefined),
  },
  stator: {
    size: 24, tall: 24, look: [10, 18, 78], init: { on: 0, f: 0, a: 0, w: 0, r: 0, still: 0, turns: 0 },
    params: [pick('rotor', 'როტორი', [[0, 'მაგნიტის ისარი'], [1, 'მოკლედ ჩართული გრაგნილი']]), pick('phases', 'ჩართული ფაზები', [[3, 'სამივე'], [1, 'ერთი']], 3), pick('swap', 'ფაზების რიგი', [[0, 'A, B, C'], [1, 'A, C, B']], 0, (p) => p('phases') === 3), { key: 'f', name: 'დენის სიხშირე', unit: ' Hz', min: 10, max: 50, step: 10, def: 50 }, { key: 'load', name: 'დატვირთვა ლილვზე', unit: '%', min: 0, max: 80, step: 10, def: 0, when: (p) => p('rotor') === 1 }],
    step: (p, s, dt) => {
      const on = s.on && p('@'), dir = (p('phases') === 3 && p('swap') ? -1 : 1) * (p('@') < 0 && p('phases') === 3 ? -1 : 1), W = (2 * Math.PI * p('f')) / SLOW; if (on) s.f += W * dt; if (s.kind !== p('rotor')) { s.kind = p('rotor'); s.w = 0; }
      if (p('rotor') === 0) { const goal = p('phases') === 3 ? dir * s.f : Math.cos(s.f) >= 0 ? 0 : Math.PI, d = Math.atan2(Math.sin(goal - s.a), Math.cos(goal - s.a)); if (on) { const was = s.a; s.a += p('phases') === 3 ? d * (1 - Math.exp(-dt * 25)) : 0; s.w = p('phases') === 3 && dt ? (s.a - was) / dt / W : 0; } else s.w = 0; }
      else { let left = Math.min(dt, 0.1); while (left > 1e-9) { const h = Math.min(0.004, left); left -= h; const u = s.w * dir, m = on ? torque(u, p('phases')) : 0, drag = p('load') / 100 + (on ? 0.03 : 0.25), net = m - Math.sign(u) * drag, go = Math.abs(u) < 1e-3 && Math.abs(m) <= drag ? 0 : u + (Math.abs(u) < 1e-3 ? m - Math.sign(m) * drag : net) * h * 1.6; s.w = dir * (u * go < 0 && !on ? 0 : go); } s.a += s.w * W * dt; }
      s.a = s.a % (2 * Math.PI * 1000); s.turns += Math.abs(s.w * W * dt) / 2 / Math.PI; s.still = on && Math.abs(s.w) < 0.02 ? s.still + dt : 0; return !!on || Math.abs(s.w) > 1e-3;
    },
    caption: (p, s) => `${n(Math.abs(s.w) * p('f') * 60, 0)} ბრუნი/წთ`,
    reads: (p, s) => [['ველის ბრუნვა', !p('@') ? 'წრედი გახსნილია' : !s.on ? 'დენი გამორთულია' : p('phases') === 1 ? 'ველი მხოლოდ ირხევა' : `${n(p('f') * 60, 0)} ბრუნი/წთ`], ['როტორის ბრუნვა', `${n(Math.abs(s.w) * p('f') * 60, 0)} ბრუნი/წთ`], ['სრიალი', s.on && p('phases') === 3 ? `${n((1 - Math.min(1, Math.abs(s.w))) * 100, 1)}%` : '–'], ['ანიმაცია', `${SLOW}-ჯერ შენელებულია`]],
    acts: [{ text: (_, s) => (s.on ? 'დენის გამორთვა' : 'დენის ჩართვა'), run: (_, s) => { s.on = s.on ? 0 : 1; } }],
    plot: { names: ['A', 'B', 'C'], now: (p, s) => (s.on && p('@') ? [0, 1, 2].map((k) => (p('phases') === 1 && k ? 0 : Math.cos(s.f - ((p('swap') && p('phases') === 3 ? -k : k) * 2 * Math.PI) / 3))) : [0, 0, 0]) },
    row: (p, s) => (p('@') && s.on && p('rotor') === 1 && p('phases') === 3 && Math.abs(s.w) > 0.3 ? { kind: 'slip', values: [p('load'), Number(((1 - Math.abs(s.w)) * 100).toFixed(1)), p('f')] } : undefined),
  },
  earth: {
    size: 24, tall: 26, look: [12, 24, 82], init: { th: 0, w: 0 },
    params: [{ key: 'turn', name: 'კოჭის სიბრტყე ჩრდილოეთიდან', unit: '°', min: -60, max: 60, step: 10, def: 40, sign: true }, { key: 'i', name: 'კოჭის დენი', unit: ' mA', min: 0, max: 120, step: 5, def: 0 }, pick('place', 'სად ვზომავთ', places.map((q, i) => [i, q.name] as [number, string]))],
    step: (p, s, dt) => { const goal = needleAt(p('@') * p('i'), p('turn'), p('place')); let left = Math.min(dt, 0.1); while (left > 1e-9) { const h = Math.min(0.005, left); left -= h; s.w += (-60 * Math.sin(s.th - goal) - 5 * s.w) * h; s.th += s.w * h; } if (Math.abs(s.w) < 0.003 && Math.abs(s.th - goal) < 0.001) { s.th = goal; s.w = 0; return false; } return true; },
    caption: (p, s) => !p('#compass') ? undefined : `θ = ${n((s.th * 180) / Math.PI, 0)}°`,
    reads: (p, s) => [['ისრის გადახრა ჩრდილოეთიდან', p('#compass') ? `${n((s.th * 180) / Math.PI, 1)}°` : '–'], ['კოჭის ველი ცენტრში', `${n(coilB(p('@') * p('i')), 1)} µT`], ['tg θ', n(Math.tan(s.th), 2)], ['კოჭა', p('turn') ? 'ისრის პარალელური არ არის' : 'მერიდიანის გასწვრივ დგას']],
    row: (p, s) => (p('@') && !p('turn') && p('i') > 0 && Math.abs(s.w) < 0.02 && Math.abs(s.th - needleAt(p('@') * p('i'), 0, p('place'))) < 0.01 ? { kind: 'earth', values: [Number(coilB(p('i')).toFixed(1)), Number(Math.abs(Math.tan(s.th)).toFixed(3)), p('place')] } : undefined),
  },
  lenz: {
    size: 15, tall: 21, look: [9, 24, 68], init: { d: LENZ.far, go: 0, phi: 0, w: 0, i: 0, ring: 0, near: 0, back: 0, poled: 0 },
    params: [pick('ring', 'მაგნიტი უახლოვდება', [[0, 'შეკრულ რგოლს'], [1, 'გაჭრილ რგოლს']]), pick('pole', 'რგოლისკენ მიმართული პოლუსი', [[0, 'ჩრდილოეთი'], [1, 'სამხრეთი']]), { key: 'v', name: 'მაგნიტის სიჩქარე', unit: ' cm/s', min: 10, max: 50, step: 10, def: 30 }],
    step: (p, s, dt) => {
      if (s.ring !== p('ring')) Object.assign(s, { ring: p('ring'), d: LENZ.far, go: 0, phi: 0, w: 0, near: 0, back: 0 }); let left = Math.min(dt, 0.1), peak = 0;
      while (left > 1e-9) {
        const h = Math.min(0.002, left); left -= h; let v = 0; if (s.go) { v = -s.go * p('v'); s.d += v * h; if (s.d <= LENZ.near || s.d >= LENZ.far) { s.d = Math.max(LENZ.near, Math.min(LENZ.far, s.d)); if (s.go > 0) { s.near = s.phi; s.poled = p('pole'); } else s.back = 1; s.go = 0; } }
        // ნაკადი რგოლში მანძილის მიხედვით და მისი ცვლილება; გაჭრილ რგოლში დენი არ არის. phi: რგოლის გადახრა მაგნიტისგან, რადიანი
        const gap = s.d + LENZ.arm * Math.sin(s.phi), a = 2.4, slope = (-3 * gap * a * a * a) / (gap * gap + a * a) ** 2.5, rel = v + LENZ.arm * Math.cos(s.phi) * s.w, cur = p('ring') ? 0 : -slope * rel; s.i = cur * (p('pole') ? -1 : 1); if (Math.abs(s.i) > Math.abs(peak)) peak = s.i; s.w += (70 * cur * slope - 0.5 * s.w) * h; s.phi = Math.max(-1.2, Math.min(1.2, s.phi + s.w * h)); if (Math.abs(s.phi) >= 1.2) s.w = 0;
      }
      s.i = peak; if (!s.go && s.d <= LENZ.near) s.near = Math.max(s.near, s.phi); return !!s.go || Math.abs(s.w) > 0.002;
    },
    caption: (p, s) => (p('ring') ? 'რგოლი გაჭრილია' : Math.abs(s.i) < 0.05 ? 'დენი არ არის' : 'რგოლში დენი გადის'),
    reads: (p, s) => [['მაგნიტი', s.go > 0 ? 'უახლოვდება' : s.go < 0 ? 'შორდება' : s.d < 5 ? 'რგოლთანაა' : 'შორსაა'], ['რგოლის გადახრა', `${n((s.phi * 180) / Math.PI, 0)}°`], ['აღძრული დენი', p('ring') ? 'წრედი გაწყვეტილია' : Math.abs(s.i) < 0.05 ? 'არ გადის' : s.i > 0 ? 'საათის ისრის საპირისპიროდ' : 'საათის ისრის მიმართულებით']],
    acts: [{ text: (_, s) => (s.d > (LENZ.far + LENZ.near) / 2 ? 'მაგნიტის მიახლოება' : 'მაგნიტის დაშორება'), off: (_, s) => !!s.go, run: (_, s) => { s.go = s.d > (LENZ.far + LENZ.near) / 2 ? 1 : -1; s.back = 0; s.near = 0; } }, { text: () => 'საწყისი მდებარეობა', off: (_, s) => !!s.go, run: (_, s) => { Object.assign(s, { d: LENZ.far, phi: 0, w: 0, near: 0, back: 0 }); } }],
  },
  vdg: {
    size: 15, tall: 32, look: [15, 14, 74], init: { u: 0, n: 0, last: 0, at: 0, flash: 0, belt: 0, most: 0 },
    params: [{ key: 'speed', name: 'ღვედის სიჩქარე', unit: '%', min: 0, max: 100, step: 10, def: 0 }, { key: 'd', name: 'ღრეჩო გუმბათსა და ბურთულას შორის', unit: ' cm', min: 0.5, max: 8, step: 0.5, def: 4, digits: 1 }, { key: 'humid', name: 'ჰაერის ტენიანობა', unit: '%', min: 20, max: 80, step: 5, def: 20 }, pick('hair', 'თმის ბღუჯა გუმბათზე', [[0, 'არ დევს'], [1, 'დევს']])],
    step: (p, s, dt) => {
      const v = p('speed') / 100, d = p('d'), R = domeLeak(p('humid')); if (d !== s.at) { s.at = d; s.n = 0; } s.belt += dt * v * 9; s.flash = Math.max(0, s.flash - dt); let left = Math.min(dt, 0.1);
      while (left > 1e-9) { const h = Math.min(0.01, left); left -= h; s.u = Math.min(DOME.top, Math.max(0, s.u + ((DOME.i * v - s.u / R / 1000) / DOME.c) * 1000 * h)); if (!p('#dome')) s.u = 0; if (p('@') && s.u >= sparkU(d, 2.5)) { s.last = sparkU(d, 2.5); s.u = 0; s.n++; s.flash = 0.22; } } s.most = Math.max(s.most, s.u); return v > 0 || s.u > 0.05 || s.flash > 0;
    },
    caption: (_, s) => `U = ${n(s.u, 0)} kV`,
    reads: (p, s) => [['გუმბათის ძაბვა', `${n(s.u, 0)} kV`], ['მუხტი', `${n((DOME.c * s.u) / 1000, 2)} µC`], ['ველი გუმბათთან', `${n(s.u / DOME.r / 10, 2)} MV/m`], ['ბოლო ნაპერწკალი', s.n ? `${n(s.last, 0)} kV, ${n(sparkW(DOME.c, s.last), 1)} mJ` : 'ამ ღრეჩოზე ჯერ არ ყოფილა'], ...(s.u > 0 && p('speed') === 0 ? [['მდგომარეობა', 'მუხტი ნელა იკარგება'] as [string, string]] : [])],
    acts: [{ text: () => 'გუმბათის განმუხტვა', off: (_, s) => s.u < 0.5, run: (_, s) => { s.u = 0; } }],
    row: (p, s) => (p('@') && s.n && s.at === p('d') ? { kind: 'gapu', values: [p('d'), Number(s.last.toFixed(1)), Number(sparkW(DOME.c, s.last).toFixed(1))] } : undefined),
  },
  wims: {
    size: 14, tall: 25, look: [12, 18, 60], init: { a: 0, q: 0.02, u: 0, n: 0, last: 0, c: 0, gap: 0, flash: 0, wait: 0, time: 0, big: 0 },
    params: [{ key: 'turn', name: 'სახელურის ბრუნვა', unit: ' ბრუნი/წმ', min: 0, max: 3, step: 0.5, def: 0, digits: 1 }, { key: 'gap', name: 'ღრეჩო ბურთულებს შორის', unit: ' cm', min: 1, max: 5, step: 0.5, def: 2, digits: 1 }, pick('jars', 'ლეიდენის ქილები', [[0, 'გამორთულია'], [1, 'ჩართულია']])],
    step: (p, s, dt) => {
      const f = p('turn'), C = p('jars') ? JAR.on : JAR.off, top = sparkU(p('gap'), 1); if (s.c !== C || s.gap !== p('gap')) { if (s.c !== C) s.u = 0; s.c = C; s.gap = p('gap'); s.n = 0; s.wait = 0; s.time = 0; } s.a += dt * f * 2 * Math.PI; s.flash = Math.max(0, s.flash - dt); let left = Math.min(dt, 0.1);
      while (left > 1e-9) { const h = Math.min(0.004, left); left -= h; s.time += h; s.q = Math.max(0.02, Math.min(1, s.q + (1.3 * f * s.q * (1 - s.q) - 0.04 * s.q) * h)); s.u = Math.max(0, s.u + ((2.5 * f * s.q - s.u / 60) / C) * 1000 * h); if (s.u >= top) { s.last = top; s.u = 0; s.n++; s.flash = 0.16; s.wait = s.time; s.time = 0; s.big = Math.max(s.big, sparkW(C, top)); } } return f > 0 || s.u > 0.05 || s.flash > 0 || s.q > 0.021;
    },
    caption: (_, s) => `U = ${n(s.u, 0)} kV`,
    reads: (p, s) => [['ძაბვა ბურთულებს შორის', `${n(s.u, 0)} kV`], ['დისკოების დამუხტვა', `${n(s.q * 100, 0)}%`], ['სისტემის ტევადობა', `${p('jars') ? JAR.on : JAR.off} pF`], ['ბოლო ნაპერწკალი', s.n ? `${n(s.last, 0)} kV, ${n(sparkW(s.c, s.last), 1)} mJ` : 'ჯერ არ ყოფილა'], ['დრო ორ ნაპერწკალს შორის', s.n > 1 ? `${n(s.wait, 2)} s` : '–']],
    acts: [{ text: () => 'ბურთულების შეხება და განმუხტვა', off: (_, s) => s.u < 0.5, run: (_, s) => { s.u = 0; } }],
    row: (p, s) => (s.n && s.gap === p('gap') ? { kind: 'jar', values: [Number(s.last.toFixed(1)), Number(sparkW(s.c, s.last).toPrecision(3)), s.c] } : undefined),
  },
  carpet: {
    size: 18, tall: 17, look: [7, 16, 50], init: { x: -10, k: 0, u: 0, phase: 0, t: 0, flash: 0, n: 0, last: 0, touched: 0, dir: 1, strap: 0 },
    params: [{ key: 'steps', name: 'ნაბიჯების რაოდენობა', min: 2, max: 30, step: 1, def: 10 }, { key: 'humid', name: 'ჰაერის ტენიანობა', unit: '%', min: 20, max: 80, step: 5, def: 20 }, pick('strap', 'დამამიწებელი სამაჯური, 1 MΩ', [[0, 'არ უკეთია'], [1, 'უკეთია']])],
    step: (p, s, dt) => {
      const h = p('humid'), strap = p('strap') === 1, busy = s.phase > 0 || s.flash > 0; if (s.strap !== p('strap')) { s.strap = p('strap'); s.touched = 0; } s.flash = Math.max(0, s.flash - dt); if (strap) s.u = 0; else s.u *= Math.exp(-dt / (200 * 10 ** (-(h - 20) / 30)));
      if (s.phase === 1) { s.t += dt; const was = s.k; while (s.t >= 0.3 && s.k < p('steps')) { s.t -= 0.3; s.k++; if (!strap) s.u += (walkTop(h) - s.u) * (1 - Math.exp(-1 / 7)); } if (s.k !== was || s.k < p('steps')) { s.x += s.dir * dt * 7; if (s.x > -3) { s.x = -3; s.dir = -1; } if (s.x < -11) { s.x = -11; s.dir = 1; } } if (s.k >= p('steps')) { s.phase = 0; s.t = 0; s.dir = 1; } }
      else if (s.phase === 2) { s.x = Math.min(TOUCH, s.x + dt * 9); if (s.x >= TOUCH) { s.touched++; if (s.u >= 1) { s.last = s.u; s.flash = 0.35; s.n++; } else s.last = 0; s.u = 0; s.phase = 3; s.t = 0; } }
      else if (s.phase === 3) { s.t += dt; if (s.t > 0.7) { s.x = Math.max(-7, s.x - dt * 9); if (s.x <= -7) { s.phase = 0; s.t = 0; s.k = 0; } } }
      return /* ბოლო კადრიც უნდა დაიხატოს, თორემ ღილაკი გამორთული დარჩება */ busy || s.phase > 0 || s.u > 0.02;
    },
    caption: (_, s) => `U = ${n(s.u, 1)} kV`,
    reads: (_, s) => [['ხუთკუნჭულას ძაბვა', `${n(s.u, 1)} kV`], ['მუხტი', `${n((BODY * s.u) / 1000, 2)} µC`], ['დაგროვილი ენერგია', `${n(sparkW(BODY, s.u), 2)} mJ`], ['ბოლო შეხება', !s.touched ? 'ჯერ არ ყოფილა' : s.last ? `ნაპერწკალი, ${n(sparkW(BODY, s.last), 1)} mJ` : 'ნაპერწკალი არ გაჩენილა']],
    acts: [{ text: (p, s) => (s.phase === 1 ? `ნაბიჯი ${s.k}/${p('steps')}` : 'ხალიჩაზე სიარული'), off: (_, s) => !!s.phase, run: (_, s) => { s.phase = 1; s.k = 0; s.t = 0; s.u = 0; } }, { text: () => 'სახელურზე შეხება', off: (_, s) => !!s.phase, run: (_, s) => { s.phase = 2; } }],
    row: (p, s) => (!s.phase && s.k === p('steps') ? { kind: 'walk', values: [s.k, Number(s.u.toFixed(1)), p('humid') + (p('strap') ? 100 : 0)] } : undefined),
  },
  frame: {
    size: 25, tall: 18, look: [8, 28, 76], init: { phi: 1.05, w: 0, turns: 0, still: 0 },
    params: [pick('mode', 'როგორ მუშაობს', [[0, 'ძრავა'], [1, 'გენერატორი']]), pick('ring', 'კოლექტორი', [[1, 'აქვს'], [2, 'არ აქვს']], 1), { key: 'current', name: 'ჩარჩოს დენი', unit: ' A', min: -3, max: 3, step: 0.1, def: 0, digits: 1, sign: true, when: (p) => p('mode') === 0 }, { key: 'speed', name: 'ბრუნვის სიხშირე', unit: ' Hz', min: 0, max: 5, step: 0.5, def: 0, digits: 1, when: (p) => p('mode') === 1 }, { key: 'b', name: 'მაგნიტების ველი', unit: ' mT', min: 50, max: 300, step: 10, def: 200 }],
    step: (p, s, dt) => {
      const B = p('b') / 1000, gen = p('mode') === 1, I = p('@') * p('current'), f = p('#crank') && p('#coil') ? p('speed') : 0; let left = Math.min(dt, 0.1);
      while (left > 1e-9) { const h = Math.min(0.002, left); left -= h; if (gen) s.w += (2 * Math.PI * f - s.w) * Math.min(1, 4 * h); else { const m = NS * B * I * Math.sin(s.phi); s.w += (((p('ring') === 1 ? Math.sign(I) * Math.abs(m) : -m) - RUB * s.w) / J) * h; } s.phi += s.w * h; s.turns += Math.abs(s.w * h) / (2 * Math.PI); }
      const calm = Math.abs(s.w) < 0.02 && (gen ? !f : Math.abs(NS * B * I * Math.sin(s.phi)) < 2e-4); s.still = calm ? s.still + dt : 0; return s.still < 0.6;
    },
    caption: (p, s) => (p('mode') === 1 ? `U = ${volts(rigs.frame.plot!.now(p, s)[0])}` : `${n(Math.abs(s.w) / (2 * Math.PI), 1)} ბრუნი/წმ`),
    reads: (p, s) => (p('mode') === 1 ? [['ძაბვა ახლა', volts(rigs.frame.plot!.now(p, s)[0])], ['უდიდესი ძაბვა', volts(Math.abs(p('@')) * (NS * p('b') * Math.abs(s.w)) / 1000)]] : [['მაბრუნი მომენტი', `${n(Math.abs(NS * p('b') * p('@') * p('current') * Math.sin(s.phi)), 1)} mN·m`], ['ბრუნვა', `${n(Math.abs(s.w) / (2 * Math.PI), 1)} ბრუნი/წმ`]]),
    plot: { names: ['U'], when: (p) => p('mode') === 1, now: (p, s) => { const u = ((Math.abs(p('@')) * NS * p('b')) / 1000) * s.w * Math.sin(s.phi); return [p('ring') === 1 ? Math.abs(u) : u]; } },
    row: (p, s) => (p('@') && p('mode') === 1 && p('speed') > 0 && Math.abs(s.w / (2 * Math.PI) - p('speed')) < 0.05 ? { kind: 'dynamo', values: [p('speed'), Math.round(NS * p('b') * s.w), p('b')] } : undefined),
  },
  trafo: {
    size: 24, tall: 19, look: [7, 24, 70], init: { t: 0, kick: 0, was: 0, jumps: 0 },
    params: [pick('dc', 'პირველადი კოჭის ძაბვა', [[0, 'ცვლადი'], [1, 'მუდმივი']]), { key: 'u', name: 'ძაბვის სიდიდე', unit: ' V', min: 0, max: 12, step: 1, def: 6 }, { key: 'n2', name: 'მეორეული კოჭის ხვიები', min: 50, max: 600, step: 50, def: 100 }, pick('core', 'გულარი', [[0, 'რკინა'], [1, 'ჰაერი']])],
    step: (p, s, dt) => { s.t += dt; const u = p('dc') && p('@') ? p('u') : 0; if (u !== s.was) { s.kick += (u - s.was) * tie(p); s.jumps++; s.was = u; } s.kick *= Math.exp(-dt / 0.3); return !p('dc') || Math.abs(s.kick) > 0.01; },
    caption: (p, s) => `U₂ = ${p('dc') ? volts(s.kick) : volts(Math.abs(p('@')) * p('u') * tie(p))}`,
    reads: (p, s) => [['პირველადი კოჭა', `200 ხვია, ${n(p('u'), 0)} V`], ['მეორეული კოჭის ძაბვა', p('dc') ? volts(s.kick) : volts(Math.abs(p('@')) * p('u') * tie(p))]],
    plot: { names: ['U₁', 'U₂'], now: (p, s) => { const w = Math.sin(2 * Math.PI * 0.8 * s.t) * Math.SQRT2; return p('dc') ? [p('u'), s.kick] : [p('u') * w, Math.abs(p('@')) * p('u') * tie(p) * w]; } },
    row: (p) => (p('dc') || !p('u') || !p('@') ? undefined : { kind: 'trafo', values: [p('n2'), Number((p('u') * tie(p)).toFixed(2)), p('u') + (p('core') ? 100 : 0)] }),
  },
  emagnet: {
    size: 21, tall: 27, look: [13, 20, 84], init: { rest: 0, core: 1, n: 0, most: 0, kept: 0 },
    params: [pick('core', 'გულარი', [[0, 'ჰაერი'], [1, 'რბილი რკინა'], [2, 'ფოლადი']]), { key: 'current', name: 'კოჭის დენი', unit: ' A', min: 0, max: 3, step: 0.1, def: 0, digits: 1 }],
    step: (p, s, dt) => { const c = p('core'), i = p('@') ? p('current') : 0; if (c !== s.core) { s.core = c; s.rest = 0; s.most = 0; s.kept = 0; } if (c === 2) s.rest = Math.max(s.rest, 0.1 * Math.tanh(0.2 * i)); s.most = Math.max(s.most, i); const goal = clipsOf(magnetB(c, i, s.rest)); if (goal < s.n) s.n = Math.max(goal, s.n - dt * 60); else s.n = Math.min(goal, s.n + dt * 14); if (!i && s.n === goal) s.kept = goal; return s.n !== goal; },
    caption: (_, s) => `${Math.round(s.n)} სამაგრი`,
    reads: (p, s) => [['ინდუქცია პოლუსთან', `${n(magnetB(p('core'), p('@') ? p('current') : 0, s.rest) * 1000, 0)} mT`], ['მიზიდული სამაგრი', `${Math.round(s.n)}`]],
    acts: [{ text: () => 'დენის გამორთვა', off: (p) => !p('current'), run: () => ({ current: 0 }) }],
    row: (p, s) => (p('@') ? { kind: 'lift', values: [p('current'), clipsOf(magnetB(p('core'), p('current'), s.rest)), p('core')] } : undefined),
  },
  supercon: {
    size: 17, tall: 17, look: [7, 22, 50], init: { T: 295, pour: 0, place: 0, y: 0, vy: 0, trap: 0, flip: 0, spin: 0, w: 0, lev: 0, hang: 0, fell: 0, cold: 0, out: 0 },
    params: [pick('mag', 'მაგნიტი', [[0, 'მაგიდაზე'], [1, 'ფირფიტაზე']]), pick('pad', 'სადები', [[0, 'მაგიდაზე'], [1, 'მაგნიტის ქვეშ']])],
    step: (p, s, dt) => {
      // 0: მაგნიტი მაგიდაზეა, 1: სადებზე დევს, 2: ფირფიტის თავზე თავისუფალია
      const place = p('mag') && p('?puck') ? (p('pad') ? 1 : 2) : 0; if (place !== s.place) { if (place === 2) { s.y = s.place ? 0.8 : 3; s.vy = 0; } if (!place) s.flip = 0; s.place = place; } if (!p('?cup')) s.pour = 0; if (!p('#puck') || !p('#clamp')) s.flip = 0;
      const low = s.pour && p('#puck') ? 77 : 295, was = s.T < TC; s.T += (low - s.T) * (1 - Math.exp(-dt / (low < 100 ? 1.3 : 7))); const now = s.T < TC;
      // გაცივებისას ახლოს მდებარე მაგნიტის ველი ზეგამტარში გრიგალებად რჩება ჩაჭერილი
      if (now && !was) { s.trap = s.place ? 1 : 0; s.cold = 1; } if (!now && was) { s.trap = 0; if (s.flip) { s.flip = 0; s.fell = 1; s.out = 1; } }
      const goal = s.place === 1 ? 0.8 : s.place === 2 && now ? (s.trap ? 0.8 : 1.4) : 0; let left = Math.min(dt, 0.1);
      while (left > 1e-9) { const h = Math.min(0.004, left); left -= h; if (!s.place) { s.y = 0; s.vy = 0; } else if (s.place === 1) { s.y = 0.8; s.vy = 0; } else if (now) { s.vy += ((goal - s.y) * 420 - 5 * s.vy) * h; s.y += s.vy * h; } else { s.vy -= 981 * h; s.y += s.vy * h; } if (s.y < 0) { s.y = 0; s.vy = Math.abs(s.vy) > 40 ? -0.3 * s.vy : 0; } }
      const free = s.place === 2 && now; s.w *= Math.exp(-dt / (free ? 14 : 0.15)); s.spin += s.w * dt; if (free && !s.trap && Math.abs(s.vy) < 1) s.lev += dt; if (free && s.trap && s.flip) s.hang += dt;
      return (free && (s.trap ? !!s.flip && s.hang < 1 : s.lev < 1)) || Math.abs(low - s.T) > 0.3 || Math.abs(s.vy) > 0.02 || Math.abs(s.w) > 0.02 || (s.place === 2 && Math.abs(s.y - goal) > 0.01);
    },
    settle: (_, s) => { if (!s.out) return undefined; s.out = 0; return { mag: 0 }; },
    caption: (_, s) => `T = ${n(s.T, 0)} K`,
    reads: (_, s) => [['ტემპერატურა', `${n(s.T, 0)} K`], ['მდგომარეობა', s.T < TC ? 'ზეგამტარი' : 'ჩვეულებრივი'], ['მაგნიტის სიმაღლე', s.place ? `${n(s.y * 10, 0)} mm` : '–']],
    acts: [
      { text: (_, s) => (s.pour ? 'აზოტის გადაღვრა' : 'თხევადი აზოტის ჩასხმა'), off: (p, s) => !s.pour && !p('?cup'), run: (_, s) => { s.pour = s.pour ? 0 : 1; } },
      { text: (_, s) => (s.flip ? 'ფირფიტის დაბრუნება' : 'ფირფიტის გადმობრუნება'), off: (p, s) => !s.flip && (s.place !== 2 || !p('#clamp') || !p('#puck')), run: (_, s) => { if (s.trap) { s.flip = s.flip ? 0 : 1; return; } s.fell = 1; return { mag: 0 }; } },
      { text: () => 'მაგნიტის დატრიალება', off: (_, s) => s.place !== 2 || s.T > TC, run: (_, s) => { s.w = 11; } }],
  },
  loop: {
    size: 27, tall: 27, look: [10, 42, 82], init: { a: 0, run: 0, sum: 0, r: 0, in: 0, out: 0, done: 0, shapes: 0 },
    params: [pick('r', 'წრის რადიუსი', [[0, '3 cm'], [1, '5 cm'], [2, '12 cm']], 1), { key: 'i1', name: 'დენი შუა სადენში', unit: ' A', min: -20, max: 20, step: 1, def: 10, sign: true }, { key: 'i2', name: 'დენი გვერდით სადენში', unit: ' A', min: -20, max: 20, step: 1, def: 0, sign: true }],
    step: (p, s, dt) => {
      const key = p('r') * 1e4 + loopI(p, 1) * 100 + loopI(p, 2); if (s.key !== key) { s.key = key; s.run = 0; s.a = 0; s.sum = 0; } if (!s.run) return false; if (!p('@')) { s.run = 0; s.a = 0; s.sum = 0; return true; }
      const R = radii[p('r')], k = 400, before = Math.round(s.a * k); s.a = Math.min(1, s.a + dt * 0.22); for (let i = before; i < Math.round(s.a * k); i++) { const f = ((i + 0.5) / k) * 2 * Math.PI, [bx, by] = pairB(loopI(p, 1), loopI(p, 2), R * Math.cos(f), R * Math.sin(f)); s.sum += (-bx * Math.sin(f) + by * Math.cos(f)) * ((2 * Math.PI * R) / 100 / k); }
      if (s.a >= 1) { s.run = 0; s.done++; s.r = p('r'); s.in = loopI(p, 1); s.out = loopI(p, 2); s.shapes |= 1 << (p('r') + (p('i2') ? 3 : 0)); } return true;
    },
    caption: (_, s) => (s.a ? `ΣB⃗·Δl⃗/μ₀ = ${n(s.sum / 1.2566, 1)} A` : undefined),
    reads: (p, s) => { const R = radii[p('r')], f = s.a * 2 * Math.PI, [bx, by] = pairB(loopI(p, 1), loopI(p, 2), R * Math.cos(f), R * Math.sin(f)); return [['ველი სენსორთან', `${n(Math.hypot(bx, by), 0)} µT`], ['გავლილი გზა', `${n(s.a * 100, 0)}%`], ['ჯამი ΣB·Δl', `${n(s.sum, 1)} µT·m`], ['ჯამი, გაყოფილი μ₀-ზე', `${n(s.sum / 1.2566, 1)} A`]]; },
    acts: [{ text: (_, s) => (s.run ? 'სენსორი გზაზე მოძრაობს' : 'წრის შემოვლა'), off: (p, s) => !!s.run || !p('@'), run: (_, s) => { s.a = 0; s.sum = 0; s.run = 1; } }],
  },
  hallplate: {
    size: 26, tall: 18, look: [7, 26, 82], init: { t: 0 },
    params: [pick('stuff', 'მასალა', carriers.map((c, i) => [i, c.name])), { key: 'i', name: 'დენი', unit: ' mA', min: 0, max: 50, step: 5, def: 20 }, { key: 'b', name: 'მაგნიტური ველი', unit: ' mT', min: -400, max: 400, step: 20, def: 0, sign: true }],
    step: (p, s, dt) => { s.t += dt * hallNow(p).i; return false; },
    caption: (p) => (p('@') ? `U = ${micro(hallNow(p).u)}` : undefined), reads: (p) => [['ჰოლის ძაბვა', micro(hallNow(p).u)]],
    row: (p) => (p('@') && p('i') && p('b') ? { kind: 'hallu', values: [p('b'), Number((hallNow(p).u * 1000).toPrecision(3)), p('i') + 1000 * p('stuff')] } : undefined),
  },
  gas: {
    size: 21, tall: 23, look: [10, 20, 72], init: { seen: 0 },
    params: [pick('gas', 'მილში', gases.map((g, i) => [i, g.name])), { key: 'nm', name: 'მაჩვენებელი', unit: ' nm', min: 390, max: 700, step: 1, def: 550 }, pick('guess', 'თქვენი ვარაუდი', gases.slice(0, 5).map((g, i) => [i + 1, g.name]), 0, (p) => p('gas') === 5)],
    step: (p, s) => { if (p('@')) s.seen |= 1 << p('gas'); return false; }, caption: (p) => (p('@') ? gases[p('gas')].name : undefined),
    reads: (p) => { if (!p('@')) return []; const l = gases[p('gas')].lines.find(([w]) => Math.abs(w - p('nm')) < 1.6); return [['მაჩვენებელზე', l ? `ხაზი ${n(l[0], 1)} nm` : 'ხაზი არ არის'], ['ფოტონის ენერგია', `${n(1239.8 / p('nm'), 2)} eV`]]; },
  },
  hertz: {
    size: 30, tall: 19, look: [9, 26, 88], init: { t: 0, on: 0, best: 0 },
    params: [{ key: 'dist', name: 'მანძილი მიმღებამდე', unit: ' m', min: 1, max: 5, step: 0.5, def: 1.5, digits: 1 }, { key: 'angle', name: 'მიმღების მობრუნება', unit: '°', min: 0, max: 90, step: 5, def: 0 }, pick('sheet', 'ლითონის ფურცელი შუაში', [[0, 'არ დგას'], [1, 'დგას']]), { key: 'size', name: 'მიმღების რგოლის სიგრძე', unit: ' cm', min: 60, max: 140, step: 5, def: 100 }],
    step: (p, s, dt) => { if (!p('@')) s.on = 0; if (s.on) { s.t += dt; s.best = Math.max(s.best, spark(p)); } return !!s.on; },
    caption: (p, s) => (s.on ? (spark(p) ? 'მიმღებში ნაპერწკალია' : 'მიმღებში ნაპერწკალი არ არის') : 'გამორთულია'),
    reads: (p, s) => [['ველი მიმღებთან', s.on ? `${n((100 * waveAt(p('angle'), p('dist'), p('sheet'), p('size'))), 0)}%` : '0%'], ['ნაპერწკალი მიმღებში', !s.on || !spark(p) ? 'არ ჩანს' : spark(p) > 0.5 ? 'კაშკაშა' : 'სუსტი']],
    acts: [{ text: (_, s) => (s.on ? 'გადამცემის გამორთვა' : 'გადამცემის ჩართვა'), off: (p) => !p('@'), run: (_, s) => { s.on = s.on ? 0 : 1; } }],
  },
  reel: {
    size: 30, tall: 13, look: [5, 32, 80], init: { T: 20 },
    params: [pick('stuff', 'სადენის მასალა', metals.map((m, i) => [i, m.name]), 3), { key: 'len', name: 'სიგრძე', unit: ' m', min: 0.5, max: 5, step: 0.5, def: 1, digits: 1 }, pick('wide', 'დიამეტრი', wide.map((d, i) => [i, `${d} mm`]), 1), { key: 'heat', name: 'ტემპერატურა', unit: ' °C', min: 20, max: 200, step: 20, def: 20 }],
    step: (p, s, dt) => { const to = p('#heater') ? p('heat') : 20; s.T += (to - s.T) * (1 - Math.exp(-dt / 0.8)); return Math.abs(to - s.T) > 0.2; },
    caption: (p, s) => p('@') ? `R = ${ohms(wireR(p('stuff'), p('len'), wide[p('wide')], s.T))}` : undefined,
    reads: (p, s) => [['წინაღობა R', p('@') ? ohms(wireR(p('stuff'), p('len'), wide[p('wide')], s.T)) : '∞'], ['განივი კვეთი S', `${n(Math.PI * (wide[p('wide')] / 2) ** 2, 3)} mm²`]],
    row: (p, s) => (!p('@') || Math.abs(p('heat') - s.T) > 0.5 ? undefined : { kind: 'wirer', values: [p('len'), Number(wireR(p('stuff'), p('len'), wide[p('wide')], p('heat')).toPrecision(3)), p('stuff') + 10 * p('wide') + 100 * p('heat')] }),
  },
  lemon: {
    size: 22, tall: 14, look: [5, 24, 68], init: { lit: 0 },
    params: [pick('a', 'პირველი ელექტროდი', plates.map((m, i) => [i, m.name]), 3), pick('b', 'მეორე ელექტროდი', plates.map((m, i) => [i, m.name]), 3), { key: 'count', name: 'ლიმონების რაოდენობა', min: 1, max: 4, step: 1, def: 1 }, pick('load', 'მიერთებულია', [[0, 'ვოლტმეტრი'], [1, 'წითელი შუქდიოდი']])],
    step: () => false, caption: (p) => { const c = cell(p); return p('load') ? (c.i > 2e-5 ? 'შუქდიოდი ანათებს' : 'შუქდიოდი არ ანათებს') : `U = ${n(c.u, 2)} V`; },
    reads: (p) => { const c = cell(p); return [['ძაბვა', `${n(c.u, 2)} V`], ['დენი', p('load') ? `${n(c.i * 1000, 2)} mA` : '≈ 0']]; },
  },
};
/** ტრანსფორმაციის კოეფიციენტი ნაკადის დანაკარგით: ჰაერში ნაკადის მცირე ნაწილი აღწევს მეორე კოჭამდე. */
const tie = (p: P) => (p('n2') / 200) * (p('core') ? 0.12 : 0.98);
export const radii = [3, 5, 12];
/** სად ჩერდება ხუთკუნჭულა სახელურთან შეხებისას, cm. */
export const TOUCH = 3.2;
/** ორი სადენის ველი, µT; ადგილი სანტიმეტრებში, დენი ჩვენკენ დადებითია. */
export const pairB = (i1: number, i2: number, x: number, y: number): [number, number] => { const f = (i: number, x0: number): [number, number] => { const d = Math.max(0.09, (x - x0) ** 2 + y * y); return [(-20 * i * y) / d, (20 * i * (x - x0)) / d]; }, a = f(i1, 0), b = f(i2, PAIR); return [a[0] + b[0], a[1] + b[1]]; };
const micro = (u: number) => (Math.abs(u) < 1e-6 ? (u ? `${n(u * 1e9, 2)} nV` : '0 mV') : `${n(u * 1000, 1)} mV`);
const ohms = (r: number) => (r < 1 ? `${n(r * 1000, 0)} mΩ` : `${n(r, 2)} Ω`);
/** ნაპერწკალი მიმღებში ჩნდება, თუ ველი ზღვარს აჭარბებს; 0-დან 1-მდე. */
export const spark = (p: P) => { const e = waveAt(p('angle'), p('dist'), p('sheet'), p('size')); return e < 0.18 ? 0 : Math.min(1, (e - 0.1) / 0.5); };
/** ლიმონების ბატარეა: თითო ლიმონის შიდა წინაღობა 1.5 kΩ-ია, შუქდიოდს დაახლოებით 1.7 V სჭირდება. */
export const cell = (p: P) => { const e = p('@') * (plates[p('b')].u - plates[p('a')].u) * p('count'), i = p('load') ? Math.max(0, (e - 1.7) / (1500 * p('count') + 50)) : 0; return { e, i, u: p('load') && i ? 1.7 + 50 * i : e }; };
/** ანოდის ძაბვა სადენების მიხედვით: შებრუნებულ პოლარობას ნიშანი ეცვლება, გახსნილ წრედში ის ნულია. */
const anodeU = (p: P) => p('@') * p('u');
export const coupleU = (p: P, T: number) => p('@') * seebeck(p('k'), T, p('cold') * 20);
export const isRig = (d: string): d is RigDef => Object.hasOwn(rigs, d);
