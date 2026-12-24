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
  | { k: 'V'; a: string; b: string; v: number; r: number; lim?: number }
  | { k: 'D'; a: string; b: string; is: number; n: number }
  | { k: 'Q'; c: string; b: string; e: string; is: number; bf: number; br: number; vaf: number; pnp: boolean }
  | { k: 'M'; d: string; g: string; s: string; vto: number; kp: number; lambda: number };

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
  | { kind: 'rigid'; pins: Record<string, Offset[]> }
  | { kind: 'flex'; pins: [string, string]; span: number; min: number; max: number }
  /** მოწყობილობა დაფის გარეთ დგას და სადენებით უერთდება. */
  | { kind: 'leads' };

export interface ComponentDef {
  id: string; name: string; refPrefix: string; group: string;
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

export interface Part {
  uuid: string; ref: string; def: string; params: Params;
  /** ჩამრთველის, სახელურის ან განათების მდგომარეობა. */
  control?: number;
  board: Record<string, string[]>;
  sch?: { sheet: string; x: number; y: number; rot: 0 | 90 | 180 | 270 };
  /** შეივსება PCB-ის ეტაპზე. */
  pcb?: { x: number; y: number; rot: number; side: 'front' | 'back' };
}

export interface Jumper { uuid: string; from: string; to: string; color: string }
export type MeterMode = 'V' | 'A' | 'R';
export interface Meter { kind: 'meter'; uuid: string; mode: MeterMode; red?: string; black?: string }
/** არხი ან ძაბვას ზომავს ორ შუპს შორის, ან კომპონენტის დენს მომჭერით, წრედის გაწყვეტის გარეშე. */
export interface Channel { id: string; source: 'V' | 'A'; red?: string; black?: string; part?: string }
export interface Scope { kind: 'scope'; uuid: string; view: 'yt' | 'xy'; span: number; channels: Channel[] }
export type Instrument = Meter | Scope;

export interface Net { name: string; pins: { part: string; pin: string }[] }
export interface Wire { sheet: string; net: string; from: [number, number]; to: [number, number] }
export interface SchematicView { sheets: { id: string; name: string }[]; nets: Net[]; wires: Wire[] }

export interface Project {
  format: 'electro-project';
  version: 2;
  uuid: string; title: string;
  /** რომელი ხედიდან ითვლება შეერთებები. მეორე ხედი მას ედარება. */
  source: 'board' | 'schematic';
  parts: Part[]; jumpers: Jumper[];
  instruments: Instrument[];
  schematic?: SchematicView;
}
