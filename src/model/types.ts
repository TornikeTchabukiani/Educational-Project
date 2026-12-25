import type { Placed, XY } from './geometry';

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
  | { k: 'D'; a: string; b: string; is: number; n: number }
  | { k: 'Q'; c: string; b: string; e: string; is: number; bf: number; br: number; vaf: number; pnp: boolean }
  | { k: 'M'; d: string; g: string; s: string; vto: number; kp: number; lambda: number }
  /** დიფერენციალური გამაძლიერებელი: გამოსავალი კვების ძაბვებს შორისაა, მათ hi და lo ვოლტით ვერ უახლოვდება. p, n: შესავლები, vp, vn: კვება, o: გამოსავალი. */
  | { k: 'U'; p: string; n: string; vp: string; vn: string; o: string; gain: number; hi: number; lo: number; r: number };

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
  /** ბავშვის დონეზეც ჩანს პანელში. */
  basic?: boolean;
  description: Record<Level, string>;
  params: ParamDef[]; pins: PinDef[]; graphics: Prim[];
  footprint: string; trust: Trust; source: string;
  place: Placement; control?: Control; limits: Limit[];
  /** სქემაზე საჩვენებელი მნიშვნელობა. KiCad-ის შრიფტს ქართული არ აქვს, ამიტომ ლათინურია. */
  valueText(p: Params): string;
  elements(p: Params, control: number): El[];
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
  /** მწარმოებლის მოდელის სახელი SPICE-ისთვის; თავად მოდელი დირექტივებში წერია. */
  model?: string;
  /** შეივსება PCB-ის ეტაპზე. */
  pcb?: { x: number; y: number; rot: number; side: 'front' | 'back' };
}

/** via: მოღუნვის წერტილები from-იდან to-მდე. */
export interface Jumper { uuid: string; from: string; to: string; color: string; via?: Point[] }
/** V და A საშუალო მნიშვნელობას აჩვენებს, V~ და A~ კი ცვლადი ნაწილის მოქმედ (RMS) მნიშვნელობას. */
export type MeterMode = 'V' | 'A' | 'R' | 'V~' | 'A~';
export interface Meter { kind: 'meter'; uuid: string; mode: MeterMode; red?: string; black?: string; /** სქემაზე ხელსაწყო სიმბოლოა. */ sch?: Placed }
/** არხი ან ძაბვას ზომავს ორ შუპს შორის, ან კომპონენტის დენს მომჭერით, წრედის გაწყვეტის გარეშე. */
export interface Channel { id: string; source: 'V' | 'A'; red?: string; black?: string; part?: string; /** შუპები სქემაზე: "@x,y". */ sred?: string; sblack?: string }
export interface Scope { kind: 'scope'; uuid: string; view: 'yt' | 'xy'; /** ეკრანის სიგრძე წამებში. */ span: number; channels: Channel[] }
export type Instrument = Meter | Scope;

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
export interface SpiceSetup { analysis: Analysis; sweep?: Sweep; directives: string; traces: string[] }

export interface Project {
  format: 'electro-project';
  version: 2;
  uuid: string; title: string;
  /** რომელი ხედიდან ითვლება შეერთებები. მეორე ხედი მას ედარება. */
  source: 'board' | 'schematic';
  parts: Part[]; jumpers: Jumper[];
  instruments: Instrument[];
  schematic?: SchematicView;
  spice?: SpiceSetup;
}
