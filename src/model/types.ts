import type { Placed, XY } from './geometry';
import type { Logic } from './logic';

/** ერთი საერთო მოდელი: სამაკეტო დაფა, სქემა, გამოთვლა და KiCad ამ მონაცემებს კითხულობს. */

/** რამდენად სანდოა მოდელი; ეს ნიშანი მომხმარებელსაც უჩანს. */
export type Trust = 'ideal' | 'typical' | 'vendor' | 'measured';
export type Level = 'child' | 'hobby' | 'pro';
export type Params = Record<string, number>;

export interface ParamDef {
  key: string; label: string; unit: string; default: number;
  /** ფიზიკურად აზრიანი დიაპაზონი. */
  min: number; max: number;
  /** ყველაზე მარტივი დონე, რომელზეც პარამეტრი ჩანს. */
  level: Level;
  options?: { value: number; label: string }[];
  /** რამდენად განსხვავდება ეგზემპლარის ნამდვილი მნიშვნელობა ნომინალურისგან: პროცენტი ან იმ პარამეტრის სახელი, რომელშიც პროცენტი წერია. */
  spread?: number | string;
}

export interface PinDef {
  id: string;
  /** ადამიანისთვის გასაგები სახელი. */
  label?: string;
  /** KiCad-ის კონტაქტის ნომერი; footprint-ის ნომერს ემთხვევა. */
  number: string;
  x: number; y: number;
  dir: 0 | 90 | 180 | 270;
  length: number;
}

/** სიმბოლოს გრაფიკა მილიმეტრებში, y ღერძი ზემოთ. */
export type Prim =
  | { t: 'poly'; pts: [number, number][]; fill?: boolean }
  | { t: 'rect'; a: [number, number]; b: [number, number] }
  | { t: 'circle'; c: [number, number]; r: number };

/**
 * ფიზიკური ელემენტები. კვანძი ან კონტაქტის სახელია, ან შიდა კვანძი "_x".
 * ამავე სიიდან იქმნება SPICE-ის ნეტლისტიც, ამიტომ ორივე ძრავა ერთსა და იმავე წრედს ითვლის.
 */
export type El =
  | { k: 'R'; a: string; b: string; r: number }
  | { k: 'C'; a: string; b: string; c: number; esr: number }
  | { k: 'L'; a: string; b: string; l: number; dcr: number }
  /** lim: დენის შეზღუდვა; მის ზემოთ წყარო მუდმივ დენს იძლევა (CC რეჟიმი). */
  | { k: 'V'; a: string; b: string; v: number; r: number; lim?: number; wave?: Wave }
  /** eg: აკრძალული ზონა eV-ში, საიდანაც ტემპერატურული დამოკიდებულება ითვლება; 0 ნიშნავს, რომ is ტემპერატურაზე არ არის დამოკიდებული. */
  | { k: 'D'; a: string; b: string; is: number; n: number; eg?: number }
  | { k: 'Q'; c: string; b: string; e: string; is: number; bf: number; br: number; vaf: number; pnp: boolean }
  | { k: 'M'; d: string; g: string; s: string; vto: number; kp: number; lambda: number }
  /** დიფერენციალური გამაძლიერებელი: გამოსავალი კვების ძაბვებს შორისაა, მათ hi და lo ვოლტით ვერ უახლოვდება. p, n: შესავლები, vp, vn: კვება, o: გამოსავალი. */
  | { k: 'U'; p: string; n: string; vp: string; vn: string; o: string; gain: number; hi: number; lo: number; r: number }
  /** ვარვარა ძაფი: u და i ნომინალური ძაბვა და დენია, ta გარემოს ტემპერატურა K-ში. წინაღობა ძაფის ტემპერატურას მიჰყვება. */
  | { k: 'F'; a: string; b: string; u: number; i: number; ta: number }
  /** ლოგიკური მიკროსქემა: კვანძები თავად აღწერაშია (logic.nodes). */
  | { k: 'G'; logic: Logic };

/** ცვლადი ძაბვა მუდმივ დონეზე დადებული. shape: 0 სინუსი, 1 მართკუთხა, 2 სამკუთხა; amp: ამპლიტუდა, duty: მაღალი ნაწილის წილი. */
export interface Wave { shape: number; f: number; amp: number; duty: number }

/** v: კონტაქტების ძაბვა, i: კონტაქტში შემავალი დენი. */
export interface Reading { v: Record<string, number>; i: Record<string, number>; power: number }

export interface Limit {
  label: string; unit: string;
  value(r: Reading, p: Params): number;
  max(p: Params): number;
  /** ზღვრის რამდენჯერ გადაჭარბებას ვერ უძლებს და რამდენ წამში ზიანდება. */
  breakAt: number; tau: number;
  fix: string;
}

export interface Control { kind: 'toggle' | 'hold' | 'slider'; label: string; min: number; max: number; default: number; text(v: number): string }

/** [სვეტი, მწკრივი] მილიმეტრებში პირველი კონტაქტიდან. */
export type Offset = [number, number];
export type Placement =
  /** chip: DIP კორპუსი, რომლის ქვეშაც გამოუყენებელი ფეხებიც დგას. */
  | { kind: 'rigid'; pins: Record<string, Offset[]>; chip?: boolean }
  | { kind: 'flex'; pins: [string, string]; span: number; min: number; max: number }
  /** მოწყობილობა დაფის გარეთ დგას და სადენებით უერთდება. */
  | { kind: 'leads' };

export interface ComponentDef {
  id: string; name: string; refPrefix: string; group: string;
  /** ცნობარის სტატია, სადაც მუშაობის პრინციპია ახსნილი. სავალდებულოა: ახალი კომპონენტი სტატიის გარეშე არ ემატება. */
  article: string;
  /** საწყის დონეზეც ჩანს პანელში. */
  basic?: boolean;
  /** პანელში აღარ ჩანს. ძველ ფაილებში მუშაობას აგრძელებს, ამიტომ აღწერა არ იშლება. */
  retired?: boolean;
  /** სადენის ბოლო დაფაში დგას, თვითონ ნივთი კი დაფის უკან, მაგიდაზე. */
  remote?: boolean;
  /** სიმბოლო მართკუთხედია, რომელზეც ფეხების სახელები და ნომრები წერია. */
  box?: boolean;
  /** სიმბოლოზე ფეხების სახელები ჩანს, თუმცა ეს მიკროსქემა არ არის. */
  named?: boolean;
  description: Record<Level, string>;
  params: ParamDef[]; pins: PinDef[]; graphics: Prim[];
  footprint: string; trust: Trust; source: string;
  place: Placement; control?: Control; limits: Limit[];
  /** სქემაზე საჩვენებელი მნიშვნელობა. KiCad-ის შრიფტს ქართული არ აქვს, ამიტომ ლათინურია. */
  valueText(p: Params): string;
  /** t: გარემოს ტემპერატურა, °C. */
  elements(p: Params, control: number, t: number): El[];
}

/** წერტილი დაფის სიბრტყეში: [x, z] მილიმეტრებში დაფის ცენტრიდან. */
export type Point = [number, number];
export interface Part {
  uuid: string; ref: string; def: string; params: Params;
  /** ჩამრთველის, სახელურის ან განათების მდგომარეობა. */
  control?: number;
  /** ხვრელები კონტაქტების მიხედვით; ცარიელია, თუ კომპონენტი დაფაზე ჯერ არ დევს. */
  board: Record<string, string[]>;
  /** დაფის გარეთ მდგომი მოწყობილობის ადგილი, mm. */
  at?: Point;
  /** მოწყობილობის სადენების მოღუნვის წერტილები კონტაქტების მიხედვით. */
  via?: Record<string, Point[]>;
  /** ადგილი სქემაზე; სქემაზე ჯერ დაუხატავ კომპონენტს არ აქვს. */
  sch?: Placed;
  /** მიკროკონტროლერის პროგრამა. თუ არ წერია, დაფაზე ქარხნული პროგრამაა. */
  program?: Program;
  /** სერიალური პლოტერის წარწერები. */
  plot?: PlotLabels;
  /** მწარმოებლის მოდელის სახელი SPICE-ისთვის; თავად მოდელი დირექტივებში წერია. */
  model?: string;
  /** შეივსება PCB-ის ეტაპზე. */
  pcb?: { x: number; y: number; rot: number; side: 'front' | 'back' };
}

/** ino: არდუინოს კოდი setup და loop ფუნქციებით, c: სუფთა C საკუთარი main ფუნქციით. */
export type Lang = 'ino' | 'c';
/** image თარგმნილი პროგრამაა (base64), of კი იმ კოდის ანაბეჭდი, რომლიდანაც ის მიიღეს: თუ კოდი შეიცვალა, პროგრამა ხელახლა ითარგმნება. */
export interface Program { lang: Lang; code: string; /** ბლოკების რედაქტორის შიგთავსი. */ blocks?: object; /** კოდი ბლოკების შემდეგ ხელით შეიცვალა. */ own?: boolean; image?: string; of?: string; /** დაკავებული მეხსიერება, ბაიტი. */ flash?: number; ram?: number }

/** სერიალური პლოტერის სათაური, ღერძების წარწერები და სიგნალებისთვის დარქმეული სახელები. */
export interface PlotLabels { title?: string; x?: string; y?: string; names?: Record<string, string> }

/** via: მოღუნვის წერტილები from-იდან to-მდე. */
export interface Jumper { uuid: string; from: string; to: string; color: string; via?: Point[] }
/** V და A საშუალო მნიშვნელობას აჩვენებს, V~ და A~ კი ცვლადი ნაწილის მოქმედ (RMS) მნიშვნელობას. */
export type MeterMode = 'V' | 'A' | 'R' | 'V~' | 'A~';
export interface Meter { kind: 'meter'; uuid: string; mode: MeterMode; red?: string; black?: string; /** სქემაზე ხელსაწყო სიმბოლოა. */ sch?: Placed }
/** არხი ან ძაბვას ზომავს ორ შუპს შორის, ან კომპონენტის დენს მომჭერით, წრედის გაწყვეტის გარეშე. */
export interface Channel { id: string; source: 'V' | 'A'; red?: string; black?: string; part?: string; /** შუპები სქემაზე: "@x,y". */ sred?: string; sblack?: string }
export interface Scope { kind: 'scope'; uuid: string; view: 'yt' | 'xy' | 'fft'; /** ეკრანის სიგრძე წამებში. */ span: number; channels: Channel[] }
/** სპექტრის ანალიზატორი: to ეკრანის ბოლო სიხშირეა. */
export type Window = 'hann' | 'rect' | 'flat';
export interface Analyzer { kind: 'spectrum'; uuid: string; red?: string; black?: string; sred?: string; sblack?: string; to: number; log: boolean; window: Window; average: number }
/** LC მეტრი: გამორთულ წრედში ორ წერტილს შორის წინაღობას f სიხშირეზე ზომავს. */
export interface Lcr { kind: 'lcr'; uuid: string; red?: string; black?: string; sred?: string; sblack?: string; f: number; as: 'auto' | 'L' | 'C' }
/** ლოგიკური ანალიზატორი: რვა სადენი და საერთო GND. level ძაბვაა, რომლის ზემოთაც 1 იკითხება. */
export interface LogicLead { id: string; /** მომხმარებლის დარქმეული სახელი. */ name?: string; /** შედის თუ არა რიცხვში. */ bus?: boolean; red?: string; sred?: string }
export interface LogicScan { kind: 'logic'; uuid: string; channels: LogicLead[]; black?: string; sblack?: string; span: number; /** რომელი არხის ფრონტს ელოდება; -1 ნიშნავს, რომ პირობა არ არის. */ trigger: number; edge: 'up' | 'down'; level: number; base: 2 | 10 | 16 }
export type Instrument = Meter | Scope | Analyzer | Lcr | LogicScan;

export interface Net { name: string; pins: { part: string; pin: string }[] }
/** სქემის სადენი: ერთი ჰორიზონტალური ან ვერტიკალური მონაკვეთი. */
export interface Wire { uuid: string; from: XY; to: XY }
export interface Ground { uuid: string; x: number; y: number; /** 0: ნიშანი წერტილის ქვემოთაა. */ rot?: number }
/** ერთი და იგივე სახელი კვანძებს სადენის გარეშეც აერთებს. */
export interface NetLabel { uuid: string; x: number; y: number; text: string }
export interface SchematicView { wires: Wire[]; grounds: Ground[]; labels: NetLabel[] }

export type Analysis =
  | { k: 'op' }
  | { k: 'tran'; stop: number; step: number; start: number; /** კონდენსატორები დაუმუხტავია და კოჭებში დენი ნულია. */ zero: boolean }
  | { k: 'ac'; from: number; to: number; points: number }
  | { k: 'dc'; part: string; from: number; to: number; step: number };
/** პარამეტრის გადარჩევა: ანალიზი ყოველ მნიშვნელობაზე მეორდება. */
export interface Sweep { part: string; key: string; values: string }
/** Monte Carlo: გამოთვლა ბევრ შემთხვევით ეგზემპლარზე მეორდება. measure: რომელი რიცხვი ამოიღება მრუდიდან; lo და hi: დასაშვები ზღვრები. */
export const measures = ['max', 'min', 'mean', 'pp', 'last', 'corner', 'peak'] as const;
export interface Chance { runs: number; spread: 'flat' | 'gauss'; measure: (typeof measures)[number]; lo?: number; hi?: number }
export interface SpiceSetup { chance?: Chance; analysis: Analysis; sweep?: Sweep; directives: string; traces: string[] }

/** რეალური პირობები: ნაგულისხმევად ყველაფერი იდეალურია. */
export interface Conditions {
  /** ოთახის ტემპერატურა, °C. */
  temp: number;
  /** კომპონენტების ნამდვილი მნიშვნელობები ნომინალურისგან განსხვავდება; seed კონკრეტულ ეგზემპლარებს ირჩევს. */
  spread: boolean; seed: number;
  /** დაფის ერთი კონტაქტის წინაღობა, Ω. */
  contact: number;
  /** ელემენტების დაცლა: რამდენჯერ უფრო სწრაფად იცლება ელემენტი; 0 ნიშნავს, რომ არ იცლება. */
  drain: number;
  /** მიკროკონტროლერის ანალოგური შესავლის ხმაური: კვებისა და სადენების მცირე რყევა. */
  noise?: boolean;
}

export type BoardSize = 'mini' | 'half' | 'full';
export interface Project {
  format: 'electro-project';
  version: 2;
  uuid: string; title: string;
  /** რომელი ხედიდან ითვლება შეერთებები. მეორე ხედი მას ედარება. */
  source: 'board' | 'schematic';
  /** სამაკეტო დაფის ზომა; თუ არ წერია, დაფა 400-ხვრელიანია. */
  size?: BoardSize;
  parts: Part[]; jumpers: Jumper[];
  instruments: Instrument[];
  schematic?: SchematicView;
  spice?: SpiceSetup;
  conditions?: Conditions;
}
