import type { Point } from '../model/types';
import type { Like } from '../model/copy';
import type { Aim } from './Instruments';

export type Tool =
  | { k: 'select' }
  /** id: კომპონენტი უკვე არსებობს და მხოლოდ მეორე ხედზე იდება. */
  | { k: 'place'; def: string; rot: number; mirror?: boolean; id?: string; /** ასლის დადება: რომელი მნიშვნელობებით. */ like?: Like }
  | { k: 'wire'; from?: string; via: Point[] }
  | { k: 'probe'; aim: Aim }
  | { k: 'ground'; rot: number } | { k: 'label' }
  | { k: 'meter'; rot: number; id?: string }
  /** დაჭერილი სადენი ან კომპონენტი SPICE-ის გრაფიკზე ემატება. */
  | { k: 'trace' };
export type Pane = 'sheet' | 'board' | 'both';
/** ასლის კლავიში: Ctrl, Mac-ზე კი Cmd ან Option. */
export const doubling = (e: { ctrlKey: boolean; metaKey: boolean; altKey: boolean }) => e.ctrlKey || e.metaKey || e.altKey;
