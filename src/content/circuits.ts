import type { MeterMode, Params, Part, Project } from '../model/types';
import { defaults, defOf } from '../model/library';

type Row = [ref: string, def: string, board: Record<string, string>, params?: Params, control?: number];
const uid = (circuit: number, n: number) => `5e1f0000-0000-4000-8000-${String(circuit).padStart(4, '0')}${String(n).padStart(8, '0')}`;
const RED = '#c62f2f', BLACK = '#22262b', BLUE = '#2463b5', GREEN = '#2f8f45', YELLOW = '#e0a11b';

function make(no: number, title: string, rows: Row[], wires: [string, string, string][], meters: [MeterMode, string, string][] = []): Project {
  const parts: Part[] = rows.map(([ref, def, board, over, control], i) => ({
    uuid: uid(no, i + 1), ref, def, params: { ...defaults(defOf(def)), ...over }, ...(control === undefined ? {} : { control }),
    board: Object.fromEntries(Object.entries(board).map(([k, v]) => [k, v.split(' ')])),
  }));
  return { format: 'electro-project', version: 2, uuid: uid(no, 0), title, source: 'board', parts, jumpers: wires.map(([from, to, color], i) => ({ uuid: uid(no, 100 + i), from, to, color })),
    instruments: meters.map(([mode, red, black], i) => ({ kind: 'meter', uuid: uid(no, 200 + i), mode, red, black })) };
}
const V: Row = ['V1', 'supply', { '+': 'FP1', '-': 'FN1' }], VB: Row = ['V1', 'supply', { '+': 'BP1', '-': 'FN1' }];

export const circuits = {
  ohm: make(1, 'ომის კანონი', [V, ['R1', 'resistor', { 1: 'c5', 2: 'c10' }, { resistance: 1000 }]], [['FP5', 'a5', RED]], [['A', 'b10', 'FN10']]),
  led: make(2, 'შუქდიოდი რეზისტორით', [V, ['R1', 'resistor', { 1: 'c5', 2: 'c10' }, { resistance: 330 }], ['D1', 'led', { A: 'e10', K: 'e11' }]], [['FP5', 'a5', RED], ['FN10', 'a11', BLACK]]),
  divider: make(3, 'ძაბვის გამყოფი', [V, ['R1', 'resistor', { 1: 'c5', 2: 'c10' }, { resistance: 1000 }], ['R2', 'resistor', { 1: 'd10', 2: 'd15' }, { resistance: 2000 }]], [['FP5', 'a5', RED], ['FN13', 'a15', BLACK]], [['V', 'a10', 'FN10']]),
  delay: make(4, 'შუქდიოდი დაყოვნებით', [
    VB, ['SW1', 'switch', { 1: 'f4', 2: 'e4' }], ['R1', 'resistor', { 1: 'c4', 2: 'c9' }, { resistance: 330 }], ['R2', 'resistor', { 1: 'b4', 2: 'b11' }, { resistance: 47000 }],
    ['C1', 'capacitor-pol', { '+': 'e11', '-': 'e12' }], ['D1', 'led', { A: 'e9', K: 'e10' }], ['Q1', 'npn', { E: 'a12', B: 'a11', C: 'a10' }],
  ], [['BP4', 'j4', RED], ['FN12', 'b12', BLACK]], [['V', 'd11', 'FN14']]),
  night: make(5, 'ღამის ნათურა', [
    VB, ['R1', 'resistor', { 1: 'BP12', 2: 'd15' }, { resistance: 330 }], ['R2', 'resistor', { 1: 'BP16', 2: 'e19' }, { resistance: 10000 }], ['R3', 'photoresistor', { 1: 'c19', 2: 'c21' }, {}, 2.5],
    ['D1', 'led', { A: 'e15', K: 'e16' }, { color: 4 }], ['Q1', 'npn', { E: 'a10', B: 'a11', C: 'a12' }],
  ], [['a16', 'b12', BLUE], ['b11', 'b19', GREEN], ['FN8', 'b10', BLACK], ['FN17', 'a21', BLACK]]),
  blinker: make(6, 'მოციმციმე შუქდიოდები', [
    VB, ['R1', 'resistor', { 1: 'BP7', 2: 'd8' }, { resistance: 1000 }], ['R2', 'resistor', { 1: 'BP6', 2: 'd7' }, { resistance: 10000 }], ['R3', 'resistor', { 1: 'BP17', 2: 'd21' }, { resistance: 10000 }], ['R4', 'resistor', { 1: 'BP18', 2: 'd22' }, { resistance: 1000 }],
    ['C1', 'capacitor-pol', { '+': 'b12', '-': 'b13' }], ['C2', 'capacitor-pol', { '+': 'b17', '-': 'b16' }], ['Q1', 'npn', { E: 'a6', B: 'a7', C: 'a8' }], ['Q2', 'npn', { E: 'a20', B: 'a21', C: 'a22' }],
    ['D1', 'led', { A: 'e8', K: 'e9' }], ['D2', 'led', { A: 'e22', K: 'e23' }, { color: 3 }],
  ], [['b8', 'a12', YELLOW], ['a13', 'b21', GREEN], ['a16', 'b7', GREEN], ['a17', 'b22', YELLOW], ['FN5', 'b6', BLACK], ['FN7', 'a9', BLACK], ['FN16', 'b20', BLACK], ['FN19', 'a23', BLACK]], [['V', 'c8', 'FN8']]),
  voltage: make(7, 'ძაბვის გაზომვა', [V], [], [['V', 'FP10', 'FN10']]),
  current: make(8, 'დენის გაზომვა', [V, ['R1', 'resistor', { 1: 'c10', 2: 'c15' }, { resistance: 330 }], ['D1', 'led', { A: 'e15', K: 'e16' }]], [['FP5', 'a5', RED], ['a21', 'FN18', BLACK]], [['A', 'b5', 'b10'], ['A', 'b16', 'b21']]),
  resistance: make(9, 'წინაღობის გაზომვა', [['R1', 'resistor', { 1: 'c5', 2: 'c10' }, { resistance: 330 }], ['R2', 'resistor', { 1: 'c14', 2: 'c19' }, { resistance: 4700 }], ['R3', 'resistor', { 1: 'c23', 2: 'c28' }, { resistance: 100000 }]], [], [['R', 'a5', 'a10'], ['R', 'a14', 'a19'], ['R', 'a23', 'a28']]),
} satisfies Record<string, Project>;
export type CircuitId = keyof typeof circuits;
