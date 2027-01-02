import { circuits } from '../content/circuits';
import { connections } from '../model/connect';
import { fits, holeOf, LEFT, LOOSE, occupied, rightOf } from '../model/board';
import { nextRef } from '../model/copy';
import { defaults, defOf, isSource } from '../model/library';
import type { Jumper, Meter, MeterMode, Params, Part, Point, Program, Project } from '../model/types';
import { newId } from '../model/uuid';
import { enough, fresh, gauge, level, pour, SPOTS, step, wetAt, type Garden, type Sky, type Way } from './garden';
import { armNature, carry, loads, settle, type Arm, type Pose } from './arm';
import { AREA, EYE, flow, full, height, STAND, type Layout, type Tower } from './tower';

/*
 * პროექტების მაგიდა. ყოველი ნივთი ცალკე დგას: მაგიდაზე, ყუთში, ავზში, სამაკეტო დაფაზე ან თაროზე.
 * ზომები მილიმეტრებშია, მაგიდის შუა წერტილიდან; x მარჯვნივ იზრდება, z კი მოსწავლისკენ. კუთხე გრადუსებშია.
 */
export type Box = 'bed' | 'tank' | 'stand' | 'upper' | 'rig';
/** პროექტები, რომელთა მაგიდაც მზადაა. */
export type ProjectId = 'irrigation' | 'tower' | 'arm';
export interface Spot { x: number; z: number; rot?: number; /** ჭურჭელი, რომლის შიგნითაც დევს; კოორდინატი მაშინ ჭურჭლის შუიდან ითვლება. */ in?: Box; /** ტივტივას სიმაღლე ავზში, სმ. მკლავის ნაწილისთვის: რიგითი ადგილი. */ y?: number }
export interface Bench {
  format: 'gonieri-bench'; version: 1; uuid: string; title: string; project: ProjectId;
  /** დეტალები და მოდულები. board-ში მხოლოდ ის ფეხებია, რომლებიც ხვრელშია. */ parts: Part[]; jumpers: Jumper[];
  /** ნივთების ადგილი. null: თაროზეა. დაფაში ჩადგმულ დეტალს აქ ჩანაწერი არ აქვს. */ at: Record<string, Spot | null>;
  /** მაგიდაზე დარჩენილი სადენის ბოლოები: „uuid|ფეხი“. */ ends: Record<string, Point>;
  /** წვეთოვანი მილის ონკანები. */ valves: boolean[];
  hose: { from?: string; to?: boolean; kink?: boolean; /** მილის ბოლო ზედა ავზის წყალშია ჩაშვებული. */ dip?: boolean }; /** ონკანი რამდენად არის გახსნილი, 0-დან 1-მდე. */ tap?: number; /** რომელ დაფაშია USB კაბელი. */ usb?: string;
  meter: { mode: MeterMode; red?: string; black?: string }; program?: Program;
  /** ხუთკუნჭულა აწყობას ნაბიჯ-ნაბიჯ ხელმძღვანელობს. */ guide?: boolean; /** საცდელი პროგრამები, რომლებიც უკვე ჩაიწერა. */ coded?: string[];
}
export const TABLE = { w: 600, d: 400 };
export const BED = { w: 232, d: 100, h: 72 }, TANK = { w: 132, d: 92, h: 112 }, UPPER = { w: 124, d: 88, h: 110 }, SHELF = { w: 146, d: 104, h: STAND * 10 };
export const BOXES: Record<Box, { w: number; d: number; h: number }> = { bed: BED, tank: TANK, stand: SHELF, upper: UPPER, rig: { w: 100, d: 100, h: 9 } };
/** ონკანის ბოლო და გადამღვრელი მილი ზედა ავზის შუა წერტილიდან, მმ. */
export const SPOUT: Point = [96, 8], DRAIN: Point = [-109, 24];
export const METER = '5e1f0000-0000-4000-8000-0127000000ff';
export const base = circuits.irrigation as Project;
const BASES: Record<ProjectId, Project> = { irrigation: base, tower: circuits.tower as Project, arm: circuits.arm as Project };
export const baseOf = (b: { project: ProjectId } | ProjectId) => BASES[typeof b === 'string' ? b : b.project];
export const idOf = (ref: string, project: ProjectId = 'irrigation') => BASES[project].parts.find((q) => q.ref === ref)!.uuid;

/** ნივთები, რომლებიც წრედის ნაწილი არ არის. half: მაგიდაზე დაკავებული ადგილის ნახევარი. */
export interface Thing { name: string; about: string; half: [number, number]; article?: string }
export const things: Record<string, Thing> = {
  board: { name: 'სამაკეტო დაფა', about: 'ხუთ-ხუთი ხვრელი შიგნით შეერთებულია, გრძელი ზოლები კი კვებისა და მიწისთვისაა. დაფა გადაადგილდება მასზე ჩადგმულ დეტალებთან ერთად.', half: [84, 30], article: 'workshop' },
  bed: { name: 'ყუთი მიწით', about: 'ყუთში დაახლოებით 1,2 ლიტრი მიწაა. ის ყველა წვეთს იკავებს, სანამ არ გაიჟღინთება.', half: [119, 53] },
  tank: { name: 'წყლის ავზი', about: 'ფუძე 13 × 9 სმ-ია, ამიტომ ერთ სანტიმეტრ სიმაღლეს 117 მლ შეესაბამება.', half: [70, 50] },
  line: { name: 'წვეთოვანი მილი', about: 'წყალს სამ საწვეთურამდე ანაწილებს. ყუთზე დადებისას ის მიწის თავზე დგება.', half: [114, 12] },
  hose: { name: 'სილიკონის მილი', about: 'ტუმბოდან წყალი წვეთოვან მილამდე მიაქვს. ორივე ბოლო ცალ-ცალკე იხსნება.', half: [60, 40] },
  ...Object.fromEntries(SPOTS.flatMap((_, i) => [[`plant${i}`, { name: `წიწაკა ${i + 1}`, about: 'წყალს ფესვებით იღებს და ფოთლებიდან აორთქლებს.', half: [17, 17] }], [`drip${i}`, { name: `საწვეთური ${i + 1}`, about: 'მილიდან წყალს წვეთებად უშვებს. ონკანი მხოლოდ ამ მცენარის წყალს კეტავს.', half: [8, 8] }]])),
  stand: { name: 'კოშკი', about: 'ხის სადგამის თარო მაგიდიდან 16,6 სმ-ზეა. ტუმბომ წყალი ამ სიმაღლეზე უნდა აიტანოს: რაც უფრო მაღლაა ავზი, მით ნაკლებია მისი ხარჯი.', half: [70, 54] },
  upper: { name: 'ზედა ავზი', about: 'ფუძის ფართობი 104 სმ²-ია, ამიტომ ერთ სანტიმეტრ სიმაღლეს 104 მლ შეესაბამება.', half: [66, 50] },
  tap: { name: 'ონკანი', about: 'ონკანზე დაჭერა მას ხსნის და კეტავს. ნაკადის სიძლიერე წყლის დონეზეცაა დამოკიდებული.', half: [0, 0] },
  drain: { name: 'გადამღვრელი მილი', about: 'ზედა ავზში 8,8 სმ-ზე მაღლა ასული წყალი ამ მილით ჭაში ბრუნდება. ის პროგრამის გარეშეც მუშაობს.', half: [30, 88] },
  cup: { name: 'ჭიქა', about: 'ონკანის ქვეშ დგას და 360 მლ წყალს იტევს. სავსე ჭიქა ჭის თავზე მიიტანეთ და წყალი უკან ჩაისხმება.', half: [39, 39] },
  rig: { name: 'ფუძე', about: 'მძიმე ფუძე მკლავს აკავებს. მის შუაში ფუძის ძრავა დგას, წინა კიდიდან კი ოთხივე ძრავის სადენები გამოდის.', half: [52, 52] },
  turn: { name: 'მბრუნავი პლატფორმა', about: 'ფუძის ძრავის ღერძზე დგას და მთელ მკლავთან ერთად 180 გრადუსით ბრუნავს.', half: [37, 37] },
  arm1: { name: 'მხარი', about: 'სახსრებს შორის 8 სმ-ია. მხრის ძრავა მთელ მკლავს ასწევს, ამიტომ მას ყველაზე დიდი დატვირთვა აქვს.', half: [54, 20] },
  arm2: { name: 'წინამხარი', about: 'სიგრძე 8 სმ-ია. ბოლოში მარწუხის ძრავის კალათი აქვს.', half: [60, 24] },
  claw: { name: 'მარწუხი', about: 'ერთ თითს ძრავა აბრუნებს, მეორეს კი კბილანა საპირისპირო მხარეს ამოძრავებს. ამიტომ თითები ერთდროულად იხურება.', half: [46, 30] },
  cube: { name: 'კუბი', about: 'გვერდი 24 მმ-ია, მასა 15 გრამი. სადაც გინდათ, იქ დადეთ და მკლავი მასთან მიიყვანეთ.', half: [13, 13] },
  jug: { name: 'სარწყავი დოქი', about: 'ყუთის ან ავზის თავზე მიიტანეთ და გააჩერეთ: წყალი დაისხმება.', half: [64, 52] },
  bank: { name: 'პაუერბანკი', about: 'USB კაბელით დაფას 5 V ძაბვას აძლევს. პროგრამის ჩაწერისას ნამდვილი დაფა კომპიუტერს უერთდება, შემდეგ კი კვებად პაუერბანკიც საკმარისია.', half: [74, 37] },
  meter: { name: 'მულტიმეტრი', about: 'შუპები დაფის ხვრელებში ჩადგით. ძაბვა ორ წერტილს შორის იზომება, დენისთვის კი წრედი უნდა გაწყვიტოთ და ხელსაწყო შუაში ჩართოთ.', half: [43, 78], article: 'multimeter' },
};
export const isThing = (id: string) => Object.hasOwn(things, id);
/** იგივე ნივთს მეორე პროექტში სხვა სახელი და დანიშნულება აქვს. */
const RENAMED: Partial<Record<ProjectId, Record<string, Partial<Thing>>>> = { tower: {
  tank: { name: 'ჭა', about: 'ქვედა ავზი ჭას ცვლის. ფუძე 13 × 9 სმ-ია, ამიტომ ერთ სანტიმეტრ სიმაღლეს 117 მლ შეესაბამება.' },
  hose: { about: 'ტუმბოდან წყალი ზედა ავზში მიაქვს. ორივე ბოლო ცალ-ცალკე იხსნება.' }, jug: { name: 'დოქი', about: 'ჭის ან ზედა ავზის თავზე მიიტანეთ და გააჩერეთ: წყალი დაისხმება.' } } };
export const thingOf = (b: { project: ProjectId }, id: string): Thing => ({ ...things[id], ...RENAMED[b.project]?.[id] });
/** სადენებიანი ნაწილი: თვითონ მაგიდაზე დგას, დაფაში კი მისი სადენები ჯდება. */
export const leaded = (def: string) => isSource(def) || !!defOf(def).remote;
export const pinsOf = (def: string) => (def === 'soil' ? ['GND', 'VCC', 'AOUT'] : def === 'servo' ? ['GND', 'VCC', 'SIG'] : def === 'sonar' ? ['VCC', 'TRIG', 'ECHO', 'GND'] : def === 'float' ? ['1', '2'] : def === 'pump' ? ['+', '-'] : ['-', '+']);
const HALF: Record<string, [number, number]> = { soil: [50, 13], sonar: [24, 16], servo: [20, 9], float: [30, 11], pump: [30, 14], 'cell-liion': [13, 40], 'cell-aa': [26, 32], 'battery-9v': [15, 30], 'cell-coin': [13, 14], supply: [22, 20], generator: [22, 20], nano: [24, 11], oled: [15, 16] };
export const partOf = (b: Bench, id: string) => b.parts.find((q) => q.uuid === id);
export const nameOf = (b: Bench, id: string) => { const q = partOf(b, id); return q ? (['nano', 'oled', 'soil', 'float', 'pump', 'cell-liion', 'sonar', 'servo'].includes(q.def) ? { servo: servoName(b, id), sonar: 'HC-SR04 სენსორი', nano: 'Arduino Nano', oled: 'OLED ეკრანი', soil: 'ნიადაგის სენსორი', float: 'ტივტივა', pump: 'წყლის ტუმბო', 'cell-liion': '18650 აკუმულატორი' }[q.def]! : defOf(q.def).name) : isThing(id) ? thingOf(b, id).name : 'სადენი'; };
/** ძრავას სახელს მისი სახსარი აძლევს. */
function servoName(b: Bench, id: string) { const s = b.at[id], k = s?.in === 'rig' ? (s.y ?? 0) / 2 : -1; return k < 0 ? 'სერვოძრავა SG90' : ['ფუძის ძრავა', 'მხრის ძრავა', 'იდაყვის ძრავა', 'მარწუხის ძრავა'][k]; }
export const halfOf = (b: Bench, id: string): [number, number] => { const [w, d] = things[id]?.half ?? HALF[partOf(b, id)?.def ?? ''] ?? [12, 8], r = Math.abs(((b.at[id]?.rot ?? 0) * Math.PI) / 180), c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r)); return [w * c + d * s, w * s + d * c]; };
export const onTheBoard = (q: Part) => !leaded(q.def) && Object.keys(q.board).length > 0;
export const shelved = (b: Bench, id: string) => b.at[id] === null;

const turn = (x: number, z: number, deg = 0): Point => { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return [x * c - z * s, x * s + z * c]; };
/** ნივთის ადგილი მაგიდაზე. undefined: თაროზეა ან დაფაშია. */
export function world(b: Bench, id: string): { x: number; z: number; rot: number; in?: Box; y?: number } | undefined {
  const s = b.at[id]; if (!s) return undefined; if (!s.in) return { x: s.x, z: s.z, rot: s.rot ?? 0 };
  const c = world(b, s.in); if (!c) return undefined; const [x, z] = turn(s.x, s.z, c.rot); return { x: c.x + x, z: c.z + z, rot: (c.rot ?? 0) + (s.rot ?? 0), in: s.in, y: s.y };
}
/** რა სიმაღლეზე დგას ნივთი ან ჭურჭელი, მმ: კოშკზე დადგმული ავზი თავის სენსორთან ერთად მაღლაა. */
export const floorOf = (b: Bench, id: string): number => { const s = b.at[id]; return s?.in === 'stand' ? SHELF.h : s?.in === 'upper' ? floorOf(b, 'upper') : 0; };
/** მაგიდის წერტილი ჭურჭლის კოორდინატებში. */
export const into = (b: Bench, c: string, x: number, z: number): Point | undefined => { const s = world(b, c); return s ? turn(x - s.x, z - s.z, -(s.rot ?? 0)) : undefined; };
/** ხვრელი დაფის შუა წერტილიდან. */
export const MID = (LEFT + rightOf('full')) / 2;
export const inBox = (b: Bench, c: Box, x: number, z: number, pad = 0) => { const p = into(b, c, x, z), { w, d } = BOXES[c]; return !!p && Math.abs(p[0]) < w / 2 + pad && Math.abs(p[1]) < d / 2 + pad ? p : undefined; };

/** უახლოესი წერტილი ჭურჭლის შიგნით: კურსორი კედელსაც რომ ეხებოდეს, ნივთი შიგნით ჩავა. */
export function pull(b: Bench, c: Box, x: number, z: number): Point { const p = into(b, c, x, z), s = world(b, c); if (!p || !s) return [x, z]; const { w, d } = BOXES[c], q = turn(Math.max(3 - w / 2, Math.min(w / 2 - 3, p[0])), Math.max(3 - d / 2, Math.min(d / 2 - 3, p[1])), s.rot); return [s.x + q[0], s.z + q[1]]; }

const clampTo = (x: number, z: number, [a, c]: [number, number]): Point => [Math.max(a + 6 - TABLE.w, Math.min(TABLE.w - a - 6, x)), Math.max(c + 6 - TABLE.d, Math.min(TABLE.d - c - 6, z))];
/** მაგიდაზე ცალკე მდგომი ნივთები და მათი ადგილი. */
export const standing = (b: Bench) => Object.entries(b.at).flatMap(([id, s]) => (s && !s.in && id !== 'hose' ? [{ id, x: s.x, z: s.z, half: halfOf(b, id) }] : []));
/** დეტალების უჯრა და სადენების კონა ადგილიდან არ იძვრის. */
export const FIXED = [{ id: 'tray', x: 470, z: -230, half: [109, 83] as Point }, { id: 'wires', x: 440, z: 60, half: [88, 40] as Point }];
/** უახლოესი თავისუფალი ადგილი: ერთი ნივთი მეორეში ვერ შევა. */
export function free(b: Bench, id: string, x: number, z: number): Point {
  const half = halfOf(b, id), others = [...standing(b).filter((q) => q.id !== id), ...FIXED], small = half[0] < 20 && half[1] < 20, ok = (u: number, v: number) => others.every((q) => (small && q.half[0] < 20 && q.half[1] < 20 ? 0.6 : 1) * (half[0] + q.half[0]) + 3 < Math.abs(u - q.x) || (small && q.half[0] < 20 && q.half[1] < 20 ? 0.6 : 1) * (half[1] + q.half[1]) + 3 < Math.abs(v - q.z));
  const [a, c] = clampTo(x, z, half); if (ok(a, c)) return [a, c];
  for (let r = 6; r < 1000; r += 6) for (let k = 0; k < 32; k++) { const t = (k / 32) * 2 * Math.PI, [u, v] = clampTo(a + r * Math.cos(t), c + r * Math.sin(t), half); if (ok(u, v)) return [u, v]; }
  return [a, c];
}
/* ---------- მექანიკური მკლავი ---------- */
/** მკლავის ადგილები ქვემოდან ზემოთ: ყოველი ნაწილი წინას ეყრდნობა. */
export const SLOTS = ['servo', 'turn', 'servo', 'arm1', 'servo', 'arm2', 'servo', 'claw'] as const;
/** რომელი ნაწილი დგას მკლავის k ადგილას. */
export const slotted = (b: Bench, k: number) => Object.keys(b.at).find((id) => b.at[id]?.in === 'rig' && b.at[id]!.y === k);
/** პირველი თავისუფალი ადგილი, თუ ის ამ ნაწილისთვისაა. */
export function seatFor(b: Bench, id: string): number | undefined { if (b.at[id]?.in === 'rig') return b.at[id]!.y; const k = SLOTS.findIndex((_, i) => !slotted(b, i)); return k >= 0 && SLOTS[k] === (partOf(b, id)?.def ?? id) ? k : undefined; }
/** ნაწილის მოხსნისას ყველაფერი, რაც მას ეყრდნობა, მაგიდაზე ჩამოდის. */
function topple(b: Bench, k: number): Bench { const w = world(b, 'rig')!; let c = b; const ids = SLOTS.flatMap((_, i) => (i > k ? (slotted(b, i) ?? []) : [])); for (const id of ids) c = { ...c, at: { ...c.at, [id]: null } }; ids.forEach((id, i) => { const [x, z] = free(c, id, w.x + (i % 2 ? 150 : -150), w.z - 60 + 40 * i); c = { ...c, at: { ...c.at, [id]: { x: Math.round(x), z: Math.round(z) } } }; }); return c; }
/** სად დგება ნივთი, თუ მას (x, z) წერტილში დავდებთ. tight: სხვა ნივთებისგან თავისუფალ ადგილს ეძებს. */
export function landing(b: Bench, id: string, x: number, z: number, tight = true): Spot {
  const q = partOf(b, id), old = b.at[id], rot = old?.in ? undefined : old?.rot, keep = rot ? { rot } : {};
  if (q?.def === 'soil') { const bed = inBox(b, 'bed', x, z), tank = inBox(b, 'tank', x, z); if (bed) return { in: 'bed', x: Math.round(Math.max(-98, Math.min(98, bed[0]))), z: 26 }; if (tank) return { in: 'tank', x: Math.max(-50, Math.min(50, tank[0])), z: 20 }; }
  if (b.project === 'arm' && inBox(b, 'rig', x, z, 34)) { const k = seatFor(b, id); if (k !== undefined) return { in: 'rig', x: 0, z: 0, y: k }; }
  // სენსორის სამაგრი ზედა ავზსაც ერგება და ჭასაც
  if (q?.def === 'sonar') for (const c of ['upper', 'tank'] as const) { const p = inBox(b, c, x, z); if (p) return { in: c, x: Math.round(Math.max(-22, Math.min(34, p[0]))), z: -4 }; }
  if (id === 'upper' && inBox(b, 'stand', x, z)) return { in: 'stand', x: 0, z: 0 }; if (id === 'drain' && inBox(b, 'upper', x, z, 60)) return { in: 'upper', x: 0, z: 0 };
  if (q?.def === 'pump') { const p = inBox(b, 'tank', x, z); if (p) return { in: 'tank', x: Math.max(-28, Math.min(30, Math.round(p[0]))), z: Math.max(-26, Math.min(4, Math.round(p[1]))), rot: 180 }; }
  if (q?.def === 'float') { const p = inBox(b, 'tank', x, z, 34); if (p) return { in: 'tank', x: Math.max(-50, Math.min(40, Math.round(p[0]))), z: 28, y: old?.y ?? 5 }; }
  if (id.startsWith('plant')) { const p = inBox(b, 'bed', x, z); if (p) { const taken = SPOTS.map((s) => Object.entries(b.at).some(([k, v]) => k !== id && k.startsWith('plant') && v?.in === 'bed' && v.x === s)), best = SPOTS.filter((_, i) => !taken[i]).sort((a, c) => Math.abs(a - p[0]) - Math.abs(c - p[0]))[0]; if (best !== undefined) return { in: 'bed', x: best, z: -8 }; } }
  if (id === 'line') { const p = inBox(b, 'bed', x, z); if (p) return { in: 'bed', x: 0, z: 14 }; }
  const [u, v] = tight ? free(b, id, x, z) : clampTo(x, z, halfOf(b, id)); return { x: Math.round(u), z: Math.round(v), ...keep };
}
const put = (b: Bench, id: string, s: Spot | null): Bench => ({ ...b, at: { ...b.at, [id]: s } });
const setPart = (b: Bench, id: string, f: (q: Part) => Part): Bench => ({ ...b, parts: b.parts.map((q) => (q.uuid === id ? f(q) : q)) });
/** დეტალი დაფიდან ამოღებულია და მაგიდაზე ან თაროზე მიდის. */
export function lift(b: Bench, id: string): Bench { const q = partOf(b, id); return q && !leaded(q.def) && Object.keys(q.board).length ? { ...setPart(b, id, (p) => ({ ...p, board: {} })), usb: b.usb === id ? undefined : b.usb } : b; }
export function place(b: Bench, id: string, x: number, z: number, tight = true): Bench { const c = lift(b, id), to = landing(c, id, x, z, tight), was = c.at[id]; if (was?.in === 'rig' && to.in !== 'rig') { const d = topple(c, was.y ?? 0); return put(d, id, landing(d, id, x, z, tight)); } return put(c, id, to); }
/** დეტალის ჩადგმა დაფაში. undefined: ადგილი დაკავებულია. */
export function plant(b: Bench, id: string, board: Part['board']): Bench | undefined { const q = partOf(b, id); if (!q || !fits(onBoard(b), defOf(q.def), board, id)) return undefined; const { [id]: _, ...at } = b.at; return { ...setPart(b, id, (p) => ({ ...p, board })), at }; }
/** მხოლოდ ის, რაც დაფაზეა: თავისუფალი ხვრელების შესამოწმებლად. */
export const onBoard = (b: Bench): Project => ({ ...baseOf(b), uuid: b.uuid, title: b.title, parts: b.parts.filter((q) => Object.keys(q.board).length), jumpers: b.jumpers, instruments: [] });
export const taken = (b: Bench, hole: string, except?: string) => { const m = occupied(onBoard(b), except); return m.get(hole) ?? (b.meter.red === hole || b.meter.black === hole ? 'შუპი' : undefined); };
export const plug = (b: Bench, id: string, pin: string, hole?: string, end?: Point): Bench => { const key = `${id}|${pin}`, { [key]: _, ...ends } = b.ends; return { ...setPart(b, id, (q) => { const { [pin]: __, ...rest } = q.board; return { ...q, board: hole ? { ...rest, [pin]: [hole] } : rest }; }), ends: end && !hole ? { ...ends, [key]: end } : ends }; };
const unplugAll = (b: Bench, id: string): Bench => pinsOf(partOf(b, id)!.def).reduce((c, pin) => plug(c, id, pin), b);

/** თაროზე დადება. სადენები იხსნება; ჭურჭლიდან მოდულები მაგიდაზე რჩება, მცენარეები კი ყუთს მიჰყვება. */
export function shelve(b0: Bench, id: string): Bench {
  const on = b0.at[id], b = on?.in === 'rig' ? topple(b0, on.y ?? 0) : id === 'rig' && on ? topple(b0, -1) : b0;
  const q = partOf(b, id); if (q) { let c = leaded(q.def) ? unplugAll(b, id) : lift(b, id); if (c.hose.from === id) c = { ...c, hose: { ...c.hose, from: undefined } }; return put(c, id, null); }
  if (id === 'hose') return put({ ...b, hose: {} }, id, null);
  let c = b; if (id === 'board') { for (const p of b.parts) if (leaded(p.def)) c = unplugAll(c, p.uuid); c = { ...c, usb: undefined, meter: { mode: c.meter.mode } }; }
  if (id === 'stand' && b.at.upper?.in === 'stand') { const w = world(b, 'upper')!; c = put(put(c, 'stand', null), 'upper', null); return put(c, 'upper', landing(c, 'upper', w.x, w.z)); }
  if (id === 'upper') c = { ...c, hose: { ...c.hose, to: undefined } };
  if (id === 'bed' || id === 'tank' || id === 'upper') { const inner = b.parts.flatMap((p) => { const w = b.at[p.uuid]?.in === id ? world(b, p.uuid) : undefined; return w ? [[p.uuid, w] as const] : []; }); c = put(c, id, null); for (const [u] of inner) c = put(c, u, null); for (const [u, w] of inner) c = put(c, u, landing(c, u, w.x, w.z)); }
  if (id === 'line') c = { ...c, hose: { ...c.hose, to: undefined } }; if (id === 'bank') c = { ...c, usb: undefined };
  return put(c, id, null);
}
/** საკუთარი, საწყის პროექტში არარსებული ნაწილის წაშლა. */
export const erase = (b: Bench, id: string): Bench => { const c = shelve(b, id), { [id]: _, ...at } = c.at; return { ...c, parts: c.parts.filter((q) => q.uuid !== id), at }; };
export const own = (id: string) => Object.values(BASES).some((q) => q.parts.some((p) => p.uuid === id)) || isThing(id);
/** პანელიდან ან უჯრიდან აღებული ახალი ნაწილი: ჯერ თაროზეა და იქიდან მაგიდაზე გადადის. */
export function add(b: Bench, def: string, params: Params = {}): [Bench, string] { const d = defOf(def), uuid = newId(); return [{ ...b, parts: [...b.parts, { uuid, ref: nextRef({ ...base, parts: b.parts }, d.refPrefix), def, params: { ...defaults(d), ...params }, board: {} }], at: { ...b.at, [uuid]: null } }, uuid]; }
/** დამწვარი დეტალის შეცვლა ისეთივე ახლით. */
export const renew = (b: Bench, id: string): [Bench, string] => { const uuid = newId(), { [id]: spot, ...at } = b.at; return [{ ...b, usb: b.usb === id ? uuid : b.usb, hose: b.hose.from === id ? { ...b.hose, from: uuid } : b.hose, parts: b.parts.map((q) => (q.uuid === id ? { ...q, uuid } : q)), at: spot === undefined ? at : { ...at, [uuid]: spot }, ends: Object.fromEntries(Object.entries(b.ends).map(([k, v]) => [k.replace(id, uuid), v])) }, uuid]; };
export const rotate = (b: Bench, id: string, by: number): Bench => { const s = b.at[id]; if (!s || s.in) return b; const c = put(b, id, { ...s, rot: (((s.rot ?? 0) + by) % 360 + 360) % 360 }); return put(c, id, { ...c.at[id]!, ...(([x, z]) => ({ x: Math.round(x), z: Math.round(z) }))(free(c, id, s.x, s.z)) }); };

/* ---------- საწყისი მაგიდები ---------- */
const HOMES: Record<ProjectId, Record<string, Spot>> = { irrigation: { bed: { x: -98, z: -92 }, tank: { x: 118, z: -90 }, board: { x: 0, z: 60 }, line: { in: 'bed', x: 0, z: 14 }, hose: { x: 40, z: -40 }, jug: { x: -430, z: -190 }, bank: { x: -292, z: 62 }, meter: { x: -400, z: 190, rot: -14 }, plant0: { in: 'bed', x: SPOTS[0], z: -8 }, plant1: { in: 'bed', x: SPOTS[1], z: -8 }, plant2: { in: 'bed', x: SPOTS[2], z: -8 } },
  tower: { tank: { x: -172, z: -96 }, stand: { x: -4, z: -112 }, upper: { in: 'stand', x: 0, z: 0 }, drain: { in: 'upper', x: 0, z: 0 }, cup: { x: 112, z: -104 }, board: { x: 0, z: 60 }, hose: { x: 190, z: -60 }, jug: { x: -430, z: -190 }, bank: { x: -292, z: 62 }, meter: { x: -400, z: 190, rot: -14 } },
  arm: { rig: { x: -10, z: -130 }, turn: { in: 'rig', x: 0, z: 0, y: 1 }, arm1: { in: 'rig', x: 0, z: 0, y: 3 }, arm2: { in: 'rig', x: 0, z: 0, y: 5 }, claw: { in: 'rig', x: 0, z: 0, y: 7 }, cube: { x: 120, z: -55 }, board: { x: 40, z: 96 }, bank: { x: -292, z: 96 }, meter: { x: -400, z: 210, rot: -14 } } };
export const homeOf = (b: Bench, id: string): Spot | undefined => HOMES[b.project][id];
const PARTS: Record<ProjectId, Record<string, Spot>> = { irrigation: { B1: { in: 'bed', x: 30, z: 26 }, M1: { in: 'tank', x: 0, z: -4, rot: 180 }, S1: { in: 'tank', x: -46, z: 28, y: 5 }, BT1: { x: 122, z: 62 } },
  tower: { U1: { in: 'upper', x: 18, z: -4 }, M1: { in: 'tank', x: 2, z: -6, rot: 180 }, S1: { in: 'tank', x: -46, z: 28, y: 5 }, BT1: { x: 122, z: 62 } },
  arm: { M1: { in: 'rig', x: 0, z: 0, y: 0 }, M2: { in: 'rig', x: 0, z: 0, y: 2 }, M3: { in: 'rig', x: 0, z: 0, y: 4 }, M4: { in: 'rig', x: 0, z: 0, y: 6 }, V1: { x: 200, z: 74 } } };
export const TITLES: Record<ProjectId, string> = { irrigation: 'ავტომატური სარწყავი სისტემა', tower: 'წყლის ავზი და ტუმბო', arm: 'მექანიკური მკლავი' };
/** აწყობილი პროექტი. */
export const assembled = (program?: Program, project: ProjectId = 'irrigation'): Bench => ({ format: 'gonieri-bench', version: 1, uuid: newId(), title: TITLES[project], project, parts: BASES[project].parts.map(({ at: _, ...q }) => ({ ...q })), jumpers: BASES[project].jumpers.map((j) => ({ ...j })), at: { ...HOMES[project], ...Object.fromEntries(Object.entries(PARTS[project]).map(([r, s]) => [idOf(r, project), { ...s }])) }, ends: {}, valves: [true, true, true], hose: project === 'arm' ? {} : { from: idOf('M1', project), to: true }, ...(project === 'tower' ? { tap: 0.6 } : {}), usb: idOf('A1', project), meter: { mode: 'V' }, coded: [project], ...(program ? { program } : {}) });
/** იგივე ნივთები ცალ-ცალკე: მოდულები მაგიდაზეა, წვრილი დეტალები თაროზე, სადენები კი კონაში. */
const LAY: Record<ProjectId, { parts: Record<string, Spot | null>; things: Record<string, Spot> }> = {
  tower: { parts: { A1: { x: -150, z: 150 }, DS1: { x: -90, z: 152 }, U1: { x: -190, z: 210 }, S1: { x: 190, z: 130 }, M1: { x: 190, z: 190 }, BT1: { x: 262, z: 90 }, Q1: null, R1: null, R2: null, D1: null, D2: null, R3: null, R4: null, LS1: null }, things: { drain: { x: 262, z: -90 }, hose: { x: 190, z: 262 } } },
  arm: { things: { turn: { x: 130, z: -60 }, arm1: { x: -180, z: -150 }, arm2: { x: -180, z: -90 }, claw: { x: 130, z: -150 }, cube: { x: 230, z: -60 } }, parts: { A1: { x: -170, z: 180 }, M1: { x: -50, z: 186 }, M2: { x: 44, z: 186 }, M3: { x: 138, z: 186 }, M4: { x: 232, z: 186 }, V1: { x: 200, z: 74 }, C1: null, RV1: null, RV2: null, RV3: null, RV4: null, SW1: null } },
  irrigation: { things: { line: { x: -60, z: 250 }, hose: { x: 190, z: 262 } }, parts: { A1: { x: -150, z: 150 }, DS1: { x: -90, z: 152 }, B1: { x: -190, z: 210 }, S1: { x: 190, z: 130 }, M1: { x: 190, z: 190 }, BT1: { x: 262, z: 90 }, Q1: null, R1: null, R2: null, D1: null } },
};
export function apart(project: ProjectId = 'irrigation'): Bench {
  const b = assembled(undefined, project), lay = LAY[project];
  return { ...b, guide: true, coded: [], parts: b.parts.map((q) => ({ ...q, board: {} })), jumpers: [], hose: {}, usb: undefined, ...(project === 'tower' ? { tap: 0 } : {}), at: { ...b.at, ...lay.things, ...Object.fromEntries(Object.entries(lay.parts).map(([r, s]) => [idOf(r, project), s])) } };
}
/** ცარიელი მაგიდა: ყველაფერი თაროზეა, დარჩენილია მხოლოდ სამაკეტო დაფა. */
export function bare(project: ProjectId = 'irrigation'): Bench { const b = apart(project); return { ...b, guide: undefined, title: 'ჩემი პროექტი', at: Object.fromEntries(Object.keys(b.at).map((k) => [k, ['board', 'meter', 'bank', 'jug'].includes(k) ? b.at[k] : null])) }; }

/* ---------- წრედი და წყალი ---------- */
export type Medium = 'soil' | 'water' | 'air';
/** სად არის სენსორი ან ტუმბო. */
export const medium = (b: Bench, id: string): Medium => { const s = world(b, id); return s?.in === 'bed' ? 'soil' : s?.in === 'tank' ? 'water' : 'air'; };
/** სენსორის ტენიანობა, 0-დან 1-მდე. */
export const felt = (b: Bench, g: Garden, id: string) => { const m = medium(b, id); return m === 'soil' ? Math.min(1, wetAt(g, b.at[id]!.x)) : m === 'water' && level(g) > 2 ? 1 : 0; };
/** ტივტივა ავზის კიდეზეა და წყალი მის სიმაღლეს აღწევს. held: ხელით აწეულია. */
export const raised = (b: Bench, g: Garden, id: string, held?: string) => held === id || (medium(b, id) === 'water' && enough({ ...g, float: b.at[id]!.y ?? 5 }));
/** მილის ბოლოს ადგილი, როცა ის წვეთოვან მილს არ უერთდება. */
export const hoseEnd = (b: Bench): Point => b.ends['hose|b'] ?? [(b.at.hose?.x ?? 0) - 40, (b.at.hose?.z ?? 0) + 20];
export const hoseStart = (b: Bench): Point => b.ends['hose|a'] ?? [(b.at.hose?.x ?? 0) + 50, (b.at.hose?.z ?? 0) - 10];
export function wayOf(b: Bench): Way {
  if (!b.at.hose || !b.hose.from) return { wet: false, to: 'none', bed: false }; const wet = medium(b, b.hose.from) === 'water';
  if (b.hose.to && world(b, 'line')) return { wet, to: 'line', bed: b.at.line?.in === 'bed' }; const [x, z] = hoseEnd(b), bed = inBox(b, 'bed', x, z), tank = inBox(b, 'tank', x, z);
  return bed ? { wet, to: 'bed', bed: true, x: bed[0] } : { wet, to: tank ? 'tank' : 'table', bed: false };
}
/** წყალსადენი კოშკის განლაგება: რა დგას ონკანის ქვეშ და სად მთავრდება ტუმბოს მილი. */
export function towerOf(b: Bench): Layout {
  const w = world(b, 'upper'), out = ([x, z]: Point): Point => { const [u, v] = turn(x, z, w!.rot); return [w!.x + u, w!.z + v]; }, p = w && out(SPOUT), d = w && out(DRAIN), cup = world(b, 'cup'), high = floorOf(b, 'upper') > 0, wet = !!b.hose.from && medium(b, b.hose.from) === 'water', [hx, hz] = hoseEnd(b);
  return { wet, kink: !!b.hose.kink, dip: !!b.hose.dip, end: !b.at.hose || !b.hose.from ? 'none' : b.hose.to && w ? 'upper' : inBox(b, 'tank', hx, hz) ? 'tank' : 'table', ...(w ? { floor: floorOf(b, 'upper') / 10 } : {}), tap: b.tap ?? 0,
    spout: p && high && cup && Math.hypot(cup.x - p[0], cup.z - p[1]) < 33 ? 'cup' : p && high && inBox(b, 'tank', ...p) ? 'tank' : 'table', port: d && high && b.at.drain?.in === 'upper' && inBox(b, 'tank', ...d) ? 'tank' : 'table' };
}
/** რა მანძილს ზომავს ულტრაბგერითი სენსორი, სმ: წყლამდე ან, თუ მაგიდაზე დევს და ზემოთ იყურება, ჭერამდე. */
export const reach = (b: Bench, n: Nature, id: string) => { const c = world(b, id)?.in; return c === 'upper' ? EYE - height(n.w) : c === 'tank' ? EYE - level(n.g) : 180; };
export const slotOf = (b: Bench, plant: string) => { const s = b.at[plant]; return s?.in === 'bed' ? SPOTS.indexOf(s.x) : -1; };
/** მაგიდის წყალი და მცენარეები. */
export interface Nature { g: Garden; /** წყალსადენი კოშკი. */ w: Tower; /** მექანიკური მკლავი და კუბი. */ a: Arm; vigor: number[]; /** სად დაიღვარა წყალი. */ puddle: Point }
export const nature = (): Nature => ({ g: fresh(), w: full(), a: armNature(), vigor: [1, 1, 1], puddle: [0, 0] });
export function live(b: Bench, n: Nature, dt: number, days: number, sky: Sky, spins: ReadonlyMap<string, number>) {
  if (b.project === 'arm') {
    const joints = [0, 2, 4, 6].map((k) => slotted(b, k)); joints.forEach((u, i) => { const x = u ? spins.get(u) : undefined; if (x !== undefined && dt) n.a.q[i] = x * 180; }); n.a.q = settle(n.a.q); const s = b.at.cube; if (s && n.a.of !== s) { if (!n.a.moved) Object.assign(n.a.cube, { x: s.x, z: s.z, y: 12, rot: s.rot ?? 0, held: false, v: 0 }); n.a.of = s; n.a.moved = false; }
    if (s) carry(n.a, dt, world(b, 'rig'), !!slotted(b, 7)); return;
  }
  if (b.project === 'tower') {
    const q = towerOf(b); n.g.kink = q.kink; const lost = flow(n.w, n.g, dt, (b.hose.from && spins.get(b.hose.from)) || 0, q), w = world(b, 'upper'), at = (p: Point): Point => { const [u, v] = turn(p[0], p[1], w?.rot); return w ? [w.x + u, w.z + v] : n.puddle; };
    if (lost === 'hose') n.puddle = hoseEnd(b); else if (lost === 'tap') n.puddle = at(SPOUT); else if (lost === 'port') n.puddle = at(DRAIN); else if (lost === 'cup' && b.at.cup) n.puddle = [b.at.cup.x + 8, b.at.cup.z + 44]; return;
  }
  const { g } = n, way = wayOf(b); g.kink = !!b.hose.kink; g.spots.forEach((s, i) => { const p = [0, 1, 2].find((k) => slotOf(b, `plant${k}`) === i); s.plant = p !== undefined; s.open = b.valves[i] && b.at[`drip${i}`] !== null; if (p !== undefined) s.vigor = n.vigor[p]; });
  const was = g.spilt; step(g, dt, days, sky, (b.hose.from && spins.get(b.hose.from)) || 0, way);
  [0, 1, 2].forEach((k) => { const i = slotOf(b, `plant${k}`); if (i >= 0) n.vigor[k] = g.spots[i].vigor; else n.vigor[k] = Math.max(0, n.vigor[k] - 0.35 * days); });
  if (g.spilt > was + 1e-6) { const line = world(b, 'line'), bed = world(b, 'bed'); n.puddle = way.to === 'table' ? hoseEnd(b) : way.to === 'line' && !way.bed && line ? [line.x, line.z] : bed ? [bed.x + 10, bed.z + BED.d / 2 + 14] : n.puddle; }
}
/** დოქიდან წყლის დასხმა მაგიდის წერტილში. პასუხი: სად დაისხა. */
export function pourAt(b: Bench, n: Nature, x: number, z: number, ml: number, from?: string): Box | 'table' { if (from === 'cup') { ml = Math.min(ml, n.w.cup); n.w.cup -= ml; } if (inBox(b, 'upper', x, z)) { const room = Math.max(0, 10.7 * AREA - n.w.up), a = Math.min(room, ml); n.w.up += a; n.g.spilt += ml - a; return 'upper'; } const bed = inBox(b, 'bed', x, z), tank = inBox(b, 'tank', x, z), { g } = n; if (bed) { pour(g, ml, bed[0]); return 'bed'; } if (tank) { const room = Math.max(0, 1230 - g.tank), a = Math.min(room, ml); g.tank += a; g.spilt += ml - a; if (ml > a) n.puddle = [b.at.tank!.x, b.at.tank!.z + TANK.d / 2 + 14]; return 'tank'; } g.spilt += ml; n.puddle = [x, z]; return 'table'; }

/** გამოსათვლელი წრედი: დაფაზე მდგომი დეტალები, მოდულები და მათი ჩვენება. მაგიდაზე დარჩენილი ბოლო არაფერს უერთდება. */
export function circuit(b: Bench, n: Nature, held?: string): Project {
  const has = (k: number) => !!slotted(b, k), weigh: Pose | undefined = b.project === 'arm' ? loads(n.a.q, { arm1: has(3), m3: has(4), arm2: has(5), m4: has(6), claw: has(7), cube: n.a.cube.held }) : undefined;
  const base = baseOf(b); if (!b.at.board) return { ...base, uuid: b.uuid, parts: [], jumpers: [], instruments: [] }; let k = 0;
  const parts = b.parts.flatMap((q): Part[] => {
    const have = Object.keys(q.board).length; if (!have || (leaded(q.def) && !world(b, q.uuid))) return [];
    const board = have < defOf(q.def).pins.length && leaded(q.def) ? Object.fromEntries(pinsOf(q.def).map((pin) => [pin, q.board[pin] ?? [`X${(k++ % LOOSE) + 1}`]])) : q.board, p = { ...q, board };
    if (q.def === 'nano') return [{ ...p, control: b.usb === q.uuid && b.at.bank ? 1 : 0, program: b.program }];
    if (q.def === 'servo') { const s = b.at[q.uuid]; return [{ ...p, params: { ...p.params, load: weigh && s?.in === 'rig' ? Math.round(weigh[(s.y ?? 0) / 2] * 50) / 50 : 0 } }]; }
    if (q.def === 'soil') return [{ ...p, control: gauge(felt(b, n.g, q.uuid)) }]; if (q.def === 'float') return [{ ...p, control: raised(b, n.g, q.uuid, held) ? 0.8 : 0.1 }]; if (q.def === 'sonar') return [{ ...p, control: reach(b, n, q.uuid) }]; return [p];
  });
  const m: Meter = { kind: 'meter', uuid: METER, mode: b.meter.mode, red: b.meter.red, black: b.meter.black };
  return { ...base, uuid: b.uuid, title: b.title, parts, jumpers: b.jumpers, instruments: b.at.meter && m.red && m.black ? [m] : [] };
}
/** ერთმანეთთან შეერთებულია თუ არა ორი ფეხი: „A1.A0“. ნაწილი აღნიშვნით ან ტიპით მოიძებნება. */
export function wiring(b: Bench) { const p = circuit(b, nature()), con = connections(p), net = (id: string, pin: string) => (p.parts.some((q) => q.uuid === id) ? con.netOfPin(id, pin) : undefined); return { p, net, all: (def: string) => p.parts.filter((q) => q.def === def) }; }

/* ---------- შენახვა ---------- */
const num = (v: unknown, a = 5000): v is number => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= a;
/** ფაილიდან ან ბრაუზერის მეხსიერებიდან წაკითხული მაგიდა. */
export function parse(text: string): Bench {
  const bad = () => new Error('ეს ფაილი პროექტის მაგიდა არ არის.'); let b: Bench; try { b = JSON.parse(text); } catch { throw bad(); }
  if (b?.format !== 'gonieri-bench' || b.version !== 1 || !Array.isArray(b.parts) || !Array.isArray(b.jumpers) || b.parts.length > 200 || b.jumpers.length > 400 || typeof b.at !== 'object' || !b.at) throw bad();
  const project: ProjectId = b.project === 'tower' || b.project === 'arm' ? b.project : 'irrigation';
  const hole = (h: unknown): h is string => { try { return typeof h === 'string' && h[0] !== 'X' && !!holeOf(h); } catch { return false; } };
  const parts = b.parts.map((q): Part => { const d = defOf(String(q.def)), params = defaults(d); for (const k of Object.keys(params)) if (num(q.params?.[k], 1e12)) params[k] = q.params[k]; const pins = new Set(d.pins.map((p) => p.id)), board = Object.fromEntries(Object.entries(q.board ?? {}).filter(([k, l]) => pins.has(k) && Array.isArray(l) && l.length > 0 && l.every(hole))); return { uuid: String(q.uuid).slice(0, 60), ref: String(q.ref).slice(0, 12), def: d.id, params, board: leaded(d.id) || pins.size === Object.keys(board).length ? board : {}, ...(num(q.control, 1e6) ? { control: q.control } : {}) }; });
  const ids = new Set(parts.map((q) => q.uuid)), at: Bench['at'] = {}; for (const [k, s] of Object.entries(b.at)) if (ids.has(k) || isThing(k)) at[k] = s && num(s.x) && num(s.z) ? { x: s.x, z: s.z, ...(num(s.rot) ? { rot: s.rot } : {}), ...(s.in && Object.hasOwn(BOXES, s.in) ? { in: s.in } : {}), ...(num(s.y, 20) ? { y: s.y } : {}) } : null;
  for (const q of parts) if (!(q.uuid in at) && !onTheBoard(q)) at[q.uuid] = null; for (const k of Object.keys(HOMES[project])) if (!(k in at)) at[k] = null;
  const ends: Bench['ends'] = {}; for (const [k, p] of Object.entries(b.ends ?? {})) if (Array.isArray(p) && num(p[0]) && num(p[1])) ends[k] = [p[0], p[1]];
  return { format: 'gonieri-bench', version: 1, uuid: String(b.uuid).slice(0, 60), title: String(b.title ?? '').slice(0, 80) || 'ჩემი პროექტი', project, parts, at, ends, jumpers: b.jumpers.filter((j) => hole(j.from) && hole(j.to) && j.from !== j.to).map((j) => ({ uuid: String(j.uuid).slice(0, 60), from: j.from, to: j.to, color: /^#[0-9a-f]{6}$/i.test(j.color) ? j.color : '#2463b5', ...(Array.isArray(j.via) ? { via: j.via.filter((v) => Array.isArray(v) && num(v[0], 400) && num(v[1], 400)).slice(0, 40) as Point[] } : {}) })),
    valves: [0, 1, 2].map((i) => b.valves?.[i] !== false), hose: { ...(ids.has(b.hose?.from ?? '') ? { from: b.hose.from } : {}), ...(b.hose?.to ? { to: true } : {}), ...(b.hose?.kink ? { kink: true } : {}), ...(b.hose?.dip ? { dip: true } : {}) }, ...(num(b.tap, 1) && b.tap! >= 0 ? { tap: b.tap } : {}), ...(ids.has(b.usb ?? '') ? { usb: b.usb } : {}), meter: { mode: (['V', 'A', 'V~', 'A~'] as const).find((m) => m === b.meter?.mode) ?? 'V', ...(hole(b.meter?.red) ? { red: b.meter.red } : {}), ...(hole(b.meter?.black) ? { black: b.meter.black } : {}) },
    ...(b.guide === true ? { guide: true } : {}), coded: Array.isArray(b.coded) ? b.coded.filter((c) => typeof c === 'string').slice(0, 20) : [],
    ...(b.program && typeof b.program.code === 'string' && b.program.code.length < 2e5 ? { program: { lang: b.program.lang === 'c' ? 'c' : 'ino', code: b.program.code } as Program } : {}) };
}
