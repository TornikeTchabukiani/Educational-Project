import type { Point } from '../model/types';
import type { Aim } from './Instruments';

export type Tool =
  | { k: 'select' }
  /** id: კომპონენტი უკვე არსებობს და მხოლოდ მეორე ხედზე იდება. */
  | { k: 'place'; def: string; rot: number; mirror?: boolean; id?: string }
  | { k: 'wire'; from?: string; via: Point[] }
  | { k: 'probe'; aim: Aim }
  | { k: 'ground'; rot: number } | { k: 'label' }
  | { k: 'meter'; rot: number; id?: string }
  /** დაჭერილი სადენი ან კომპონენტი SPICE-ის გრაფიკზე ემატება. */
  | { k: 'trace' };
export type Pane = 'sheet' | 'board' | 'both';
