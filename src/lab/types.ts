import type { RigDef } from './rigs';

export type LabDef = RigDef | 'ball' | 'pendulum' | 'metal' | 'plate' | 'bits' | 'particle' | 'ebonite' | 'glass' | 'wool' | 'silk' | 'electroscope' | 'balance' | 'sensor' | 'cage' | 'millikan' | 'magnet' | 'iron' | 'wire' | 'coil' | 'compass' | 'hall' | 'beam' | 'pipe';
/** აწყობის მდგომარეობა. at: ნაწილის ადგილი დანადგარის ცენტრიდან, სმ, ან 1, თუ ის თავის ბუდეშია; თაროზე დარჩენილი ნაწილი აქ არ წერია. wires: შეერთებული კლემები. */
export interface Kit { at: Record<string, [number, number] | 1>; wires: [string, string][] }
/** მაგიდაზე დადგმული საგანი. ადგილი სანტიმეტრებშია, მუხტი ნანოკულონებში, კუთხე გრადუსებში. */
export interface LabItem {
  uuid: string; def: LabDef; x: number; z: number; rot: number; q: number;
  /** გამტარს თითით ვეხებით, ანუ ის დამიწებულია. */ ground?: boolean;
  /** გრეხითი სასწორი: მოძრავი ბურთულის მუხტი და თავის შემობრუნება. უძრავი ბურთულის მუხტი q-შია. */ q2?: number; head?: number;
  /** თავისუფალი ნაწილაკი: საწყისი სიჩქარე 10⁶ m/s-ში; q-ის ნიშანი გვიჩვენებს, ელექტრონია თუ პროტონი. */ speed?: number;
  /** ფარადეის გალია აწეულია და მაგიდაზე არაფერს ეხება. */ lift?: boolean;
  /** დანარჩენი პარამეტრები; ზღვრები `items.ts`-ში წერია. */ p?: Record<string, number>;
  /** ნაწილებად აწყობილი დანადგარი. თუ არ წერია, დანადგარი მზად არის. */ kit?: Kit;
}
/** დაფიქსირებული წერტილი პოტენციალით, კილოვოლტებში. */
export interface Mark { x: number; z: number; v: number }
export type RowKind = 'balance' | 'sensor' | 'hall' | 'coil' | 'beam' | 'millikan' | 'pipe' | 'plates' | 'dynamo' | 'trafo' | 'lift' | 'hallu' | 'wirer' | 'gapu' | 'jar' | 'walk' | 'bh' | 'rail' | 'brake' | 'slip' | 'earth' | 'bath' | 'accu' | 'paschen' | 'valve' | 'cryo' | 'couple' | 'piezo' | 'lampiv' | 'ampere' | 'pulse' | 'grid' | 'flame';
export interface Row { kind: RowKind; values: number[]; /** გაზომვების სერიის ნომერი; პირველ სერიას არ უწერია. */ run?: number }
export interface Layers { signs: boolean; forces: boolean; lines: boolean; levels: boolean; map: boolean; /** მაგნიტური ძალწირები და რკინის ნაქლიბი. */ blines: boolean; filings: boolean; /** რამდენი ძალწირი გამოდის უდიდესი მუხტიდან. */ density: number; /** პოტენციალის ფერის სიმკვეთრე, 0-დან 1-მდე. */ strength: number }
export interface LabProject { format: 'gonieri-lab'; version: 1; uuid: string; title: string; experiment?: string; items: LabItem[]; marks: Mark[]; rows: Row[]; /** სერია, რომელშიც შემდეგი გაზომვა ჩაიწერება. */ run?: number; layers: Layers }

/** მაგიდის ნახევარი სიგრძე და სიგანე; ყველა დამუხტული საგანი ერთ სიმაღლეზე დგას. */
export const TABLE = { w: 60, d: 35, y: 14 };
export const SIZE = { ball: 2, knob: 1.5, rod: 0.6, reach: 20, handle: 4, small: 0.8, arm: 12, plate: 8, plateH: 12, hung: 1, thread: 22, metal: 0.3, cage: 8, cageH: 26 };
/** მაგნიტური საგნების ზომები, სმ. y: სიმაღლე, რომელზეც მაგნიტი დევს. */
export const MAG = { half: 5, iron: 1.1, coilR: 3, coilL: 4, y: 4.2, wire: 40 };
