import type { Meter, Params, Part, Project } from '../model/types';
import { defaults, defOf } from '../model/library';

type Row = [ref: string, def: string, board: Record<string, string>, params?: Params, control?: number];
const uid = (circuit: number, n: number) => `5e1f0000-0000-4000-8000-${String(circuit).padStart(4, '0')}${String(n).padStart(8, '0')}`;
const RED = '#c62f2f', BLACK = '#22262b', BLUE = '#2463b5', GREEN = '#2f8f45', YELLOW = '#e0a11b';

function make(no: number, title: string, rows: Row[], wires: [string, string, string][], meter?: Meter): Project {
  const parts: Part[] = rows.map(([ref, def, board, over, control], i) => ({
    uuid: uid(no, i + 1), ref, def, params: { ...defaults(defOf(def)), ...over }, ...(control === undefined ? {} : { control }),
    board: Object.fromEntries(Object.entries(board).map(([k, v]) => [k, v.split(' ')])),
  }));
  return { format: 'electro-project', version: 1, uuid: uid(no, 0), title, source: 'board', parts, jumpers: wires.map(([from, to, color], i) => ({ uuid: uid(no, 100 + i), from, to, color })), meter };
}
const V: Row = ['V1', 'supply', { '+': 'BP1 FP1', '-': 'BN1 FN1' }];

export const circuits = {
  ohm: make(1, 'ომის კანონი', [V, ['R1', 'resistor', { 1: 'c5', 2: 'c10' }, { resistance: 1000 }]], [['FP5', 'a5', RED]], { mode: 'A', red: 'b10', black: 'FN10' }),
  led: make(2, 'შუქდიოდი რეზისტორით', [V, ['R1', 'resistor', { 1: 'c5', 2: 'c10' }, { resistance: 330 }], ['D1', 'led', { A: 'e10', K: 'e11' }]], [['FP5', 'a5', RED], ['FN10', 'a11', BLACK]]),
  divider: make(3, 'ძაბვის გამყოფი', [V, ['R1', 'resistor', { 1: 'c5', 2: 'c10' }, { resistance: 1000 }], ['R2', 'resistor', { 1: 'd10', 2: 'd15' }, { resistance: 2000 }]], [['FP5', 'a5', RED], ['FN13', 'a15', BLACK]], { mode: 'V', red: 'a10', black: 'FN10' }),
  delay: make(4, 'შუქდიოდი დაყოვნებით', [
    V, ['SW1', 'switch', { 1: 'f4', 2: 'e4' }], ['R1', 'resistor', { 1: 'c4', 2: 'c9' }, { resistance: 330 }], ['R2', 'resistor', { 1: 'a4', 2: 'a11' }, { resistance: 47000 }],
    ['C1', 'capacitor-pol', { '+': 'e11', '-': 'e12' }], ['D1', 'led', { A: 'd9', K: 'd10' }], ['Q1', 'npn', { E: 'b12', B: 'b11', C: 'b10' }],
  ], [['BP4', 'j4', RED], ['FN12', 'a12', BLACK]], { mode: 'V', red: 'c11', black: 'FN14' }),
  night: make(5, 'ღამის ნათურა', [
    V, ['R1', 'resistor', { 1: 'BP12', 2: 'd15' }, { resistance: 330 }], ['R2', 'resistor', { 1: 'BP9', 2: 'd11' }, { resistance: 10000 }], ['R3', 'photoresistor', { 1: 'c11', 2: 'c13' }, {}, 2.5],
    ['D1', 'led', { A: 'e15', K: 'e16' }, { color: 4 }], ['Q1', 'npn', { E: 'b10', B: 'b11', C: 'b12' }],
  ], [['a16', 'a12', BLUE], ['FN8', 'a10', BLACK], ['FN11', 'a13', BLACK]]),
  blinker: make(6, 'მოციმციმე შუქდიოდები', [
    V, ['R1', 'resistor', { 1: 'BP7', 2: 'd8' }, { resistance: 1000 }], ['R2', 'resistor', { 1: 'BP6', 2: 'd7' }, { resistance: 10000 }], ['R3', 'resistor', { 1: 'BP17', 2: 'd21' }, { resistance: 10000 }], ['R4', 'resistor', { 1: 'BP18', 2: 'd22' }, { resistance: 1000 }],
    ['C1', 'capacitor-pol', { '+': 'b12', '-': 'b13' }], ['C2', 'capacitor-pol', { '+': 'b17', '-': 'b16' }], ['Q1', 'npn', { E: 'b6', B: 'b7', C: 'b8' }], ['Q2', 'npn', { E: 'b20', B: 'b21', C: 'b22' }],
    ['D1', 'led', { A: 'e8', K: 'e9' }], ['D2', 'led', { A: 'e22', K: 'e23' }, { color: 3 }],
  ], [['a8', 'a12', YELLOW], ['a13', 'a21', GREEN], ['a16', 'a7', GREEN], ['a17', 'a22', YELLOW], ['FN5', 'a6', BLACK], ['FN7', 'a9', BLACK], ['FN16', 'a20', BLACK], ['FN19', 'a23', BLACK]], { mode: 'V', red: 'c8', black: 'FN8' }),
} satisfies Record<string, Project>;
export type CircuitId = keyof typeof circuits;
