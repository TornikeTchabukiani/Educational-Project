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
const V: Row = ['V1', 'supply', { '+': 'FP1', '-': 'FN1' }], VB: Row = ['V1', 'supply', { '+': 'BP1', '-': 'FN1' }], G: Row = ['G1', 'generator', { '+': 'FP1', '-': 'FN1' }];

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
  current: make(8, 'დენის გაზომვა', [V, ['R1', 'resistor', { 1: 'c10', 2: 'c15' }, { resistance: 330 }], ['R2', 'resistor', { 1: 'd15', 2: 'd20' }, { resistance: 220 }]], [['FP5', 'a5', RED], ['a24', 'FN20', BLACK]], [['A', 'b5', 'b10'], ['A', 'b20', 'b24']]),
  resistance: make(9, 'წინაღობის გაზომვა', [['R1', 'resistor', { 1: 'c5', 2: 'c10' }, { resistance: 330 }], ['R2', 'resistor', { 1: 'c14', 2: 'c19' }, { resistance: 4700 }], ['R3', 'resistor', { 1: 'c23', 2: 'c28' }, { resistance: 100000 }]], [], [['R', 'a5', 'a10'], ['R', 'a14', 'a19'], ['R', 'a23', 'a28']]),
  power: make(25, 'სიმძლავრე', [VB, ['R1', 'resistor', { 1: 'c10', 2: 'c15' }, { resistance: 100, power: 0.5 }]], [['a15', 'FN13', BLACK]], [['A', 'BP5', 'a10'], ['V', 'b10', 'b15']]),
  rheostat: make(10, 'რეოსტატი', [V, ['R1', 'resistor', { 1: 'c5', 2: 'c10' }, { resistance: 100 }], ['RV1', 'potentiometer', { 1: 'd10', W: 'd11', 2: 'd12' }, { resistance: 1000 }]], [['FP5', 'a5', RED]], [['A', 'a11', 'FN11']]),
  series: make(11, 'მიმდევრობითი შეერთება', [[V[0], V[1], V[2], { voltage: 6 }], ['R1', 'resistor', { 1: 'c5', 2: 'c10' }, { resistance: 1000 }], ['R2', 'resistor', { 1: 'd10', 2: 'd15' }, { resistance: 2000 }], ['R3', 'resistor', { 1: 'c15', 2: 'c20' }, { resistance: 3000 }]], [['FP5', 'a5', RED], ['a20', 'FN17', BLACK]], [['V', 'b5', 'b10'], ['V', 'a10', 'b15'], ['V', 'a15', 'b20']]),
  parallel: make(12, 'პარალელური შეერთება', [VB, ['R1', 'resistor', { 1: 'FP5', 2: 'd5' }, { resistance: 1000 }], ['R2', 'resistor', { 1: 'FP10', 2: 'd11' }, { resistance: 2000 }], ['R3', 'resistor', { 1: 'FP15', 2: 'd17' }, { resistance: 4000 }]], [], [['A', 'b5', 'FN5'], ['A', 'b11', 'FN10'], ['A', 'b17', 'FN15'], ['A', 'BP22', 'FP22']]),
  sources: make(13, 'წყაროების მიმდევრობითი შეერთება', [[V[0], V[1], V[2], { voltage: 1.5 }], ['V2', 'supply', { '+': 'j27', '-': 'FP25' }, { voltage: 3 }]], [], [['V', 'FP6', 'FN6'], ['V', 'g27', 'FP20'], ['V', 'h27', 'FN19']]),
  capacitor: make(14, 'კონდენსატორი', [V, ['SW1', 'button', { 1: 'f4 e4', 2: 'f6 e6' }], ['R1', 'resistor', { 1: 'c6', 2: 'c11' }, { resistance: 100 }], ['C1', 'capacitor-pol', { '+': 'b11', '-': 'b12' }], ['SW2', 'button', { 1: 'f14 e14', 2: 'f16 e16' }], ['R2', 'resistor', { 1: 'c16', 2: 'c21' }, { resistance: 100 }]],
    [['FP3', 'a4', RED], ['d11', 'd14', YELLOW], ['a12', 'FN10', BLACK], ['a21', 'FN17', BLACK]], [['V', 'a11', 'FN12']]),
  rc: make(15, 'დამუხტვის დრო', [VB, ['SW1', 'switch', { 1: 'f4', 2: 'e4' }], ['R1', 'resistor', { 1: 'c4', 2: 'c9' }, { resistance: 47000 }], ['C1', 'capacitor-pol', { '+': 'b9', '-': 'b10' }], ['SW2', 'button', { 1: 'f9 e9', 2: 'f11 e11' }], ['R2', 'resistor', { 1: 'c11', 2: 'c16' }, { resistance: 100 }]],
    [['BP4', 'j4', RED], ['a10', 'FN8', BLACK], ['a16', 'FN13', BLACK]], [['V', 'a9', 'FN10']]),
  capenergy: make(46, 'ორი კონდენსატორის ენერგია', [[V[0], V[1], V[2], { voltage: 10 }], ['SW1', 'button', { 1: 'f4 e4', 2: 'f6 e6' }], ['R1', 'resistor', { 1: 'c6', 2: 'c11' }, { resistance: 100 }], ['C1', 'capacitor-pol', { '+': 'b11', '-': 'b12' }], ['SW2', 'button', { 1: 'f14 e14', 2: 'f16 e16' }], ['R2', 'resistor', { 1: 'c16', 2: 'c21' }, { resistance: 10000 }], ['C2', 'capacitor-pol', { '+': 'b21', '-': 'b22' }]],
    [['FP3', 'a4', RED], ['d11', 'd14', YELLOW], ['a12', 'FN10', BLACK], ['a22', 'FN18', BLACK]], [['V', 'a11', 'FN12'], ['V', 'a21', 'FN20']]),
  capjoin: make(16, 'კონდენსატორების შეერთება', [[V[0], V[1], V[2], { voltage: 6 }], ['R1', 'resistor', { 1: 'c5', 2: 'c10' }, { resistance: 1000 }], ['C1', 'capacitor-pol', { '+': 'b10', '-': 'b11' }, { capacitance: 1e-4 }], ['C2', 'capacitor-pol', { '+': 'd11', '-': 'd12' }, { capacitance: 2e-4 }]], [['FP5', 'a5', RED], ['a12', 'FN10', BLACK]], [['V', 'a10', 'a11'], ['V', 'c11', 'c12']]),
  coil: make(17, 'კოჭა', [VB, ['SW1', 'switch', { 1: 'f4', 2: 'e4' }], ['R1', 'resistor', { 1: 'c4', 2: 'c9' }, { resistance: 100 }], ['L1', 'inductor', { 1: 'd9', 2: 'd14' }, { inductance: 10, dcr: 50 }]], [['BP4', 'j4', RED]], [['A', 'a14', 'FN12']]),
  relay: make(18, 'რელე', [['V1', 'supply', { '+': 'BP1', '-': 'BN1' }], ['SW1', 'switch', { 1: 'f4', 2: 'e4' }], ['K1', 'relay', { A1: 'e12', C1: 'e15', NC1: 'e17', NO1: 'e19', A2: 'f12', C2: 'f15', NC2: 'f17', NO2: 'f19' }], ['R1', 'resistor', { 1: 'h19', 2: 'h24' }, { resistance: 100 }]],
    [['BP4', 'j4', RED], ['a4', 'a12', GREEN], ['j12', 'BN10', BLACK], ['BP13', 'j15', RED]], [['A', 'j24', 'BN20']]),
  ac: make(19, 'ცვლადი ძაბვა', [G, ['R1', 'resistor', { 1: 'c5', 2: 'c10' }, { resistance: 1000 }]], [['FP5', 'a5', RED], ['a10', 'FN8', BLACK]], [['V', 'b5', 'FN5'], ['V~', 'd5', 'FN6']]),
  filter: make(20, 'დაბალი სიხშირის გამტარი ფილტრი', [G, ['R1', 'resistor', { 1: 'c5', 2: 'c10' }, { resistance: 1000 }], ['C1', 'capacitor', { 1: 'd10', 2: 'd12' }, { capacitance: 1e-6 }]], [['FP5', 'a5', RED], ['a12', 'FN10', BLACK]], [['V~', 'b5', 'FN5'], ['V~', 'a10', 'FN9']]),
  photo: make(21, 'ფოტორეზისტორი', [V, ['R1', 'resistor', { 1: 'c5', 2: 'c10' }, { resistance: 10000 }], ['R2', 'photoresistor', { 1: 'd10', 2: 'd12' }, {}, 2]], [['FP5', 'a5', RED], ['a12', 'FN10', BLACK]], [['V', 'a10', 'FN9']]),
  diode: make(22, 'დიოდი', [V, ['R1', 'resistor', { 1: 'c5', 2: 'c10' }, { resistance: 330 }], ['D1', 'diode', { A: 'd10', K: 'd13' }]], [['FP5', 'a5', RED]], [['V', 'a10', 'b13'], ['A', 'a13', 'FN11']]),
  rectifier: make(23, 'გამმართველი', [['G1', 'generator', { '+': 'FP1', '-': 'FN1' }, { amplitude: 10 }], ['D1', 'diode', { A: 'c5', K: 'c8' }], ['C1', 'capacitor-pol', { '+': 'b8', '-': 'b9' }], ['R1', 'resistor', { 1: 'd8', 2: 'd13' }, { resistance: 1000 }]], [['FP5', 'a5', RED], ['a9', 'FN7', BLACK], ['a13', 'FN11', BLACK]], [['V', 'a8', 'FN9'], ['V~', 'e8', 'FN10']]),
  transistor: make(24, 'ტრანზისტორი', [V, ['RV1', 'potentiometer', { 1: 'c4', W: 'c5', 2: 'c6' }, {}, 0.6], ['R1', 'resistor', { 1: 'b7', 2: 'b12' }, { resistance: 47000 }], ['Q1', 'npn', { E: 'a11', B: 'a12', C: 'a13' }], ['D1', 'led', { A: 'e17', K: 'e15' }], ['R2', 'resistor', { 1: 'FP17', 2: 'd17' }, { resistance: 220 }]],
    [['FP4', 'a6', RED], ['a4', 'FN3', BLACK], ['b11', 'FN10', BLACK]], [['A', 'd5', 'd7'], ['A', 'b15', 'b13']]),
  thermistor: make(26, 'თერმისტორი', [V, ['R1', 'resistor', { 1: 'c5', 2: 'c10' }, { resistance: 10000 }], ['TH1', 'thermistor', { 1: 'd10', 2: 'd12' }, {}, 25]], [['FP5', 'a5', RED], ['a12', 'FN10', BLACK]], [['V', 'a10', 'FN9']]),
  speaker: make(27, 'დინამიკი', [['G1', 'generator', { '+': 'FP1', '-': 'FN1' }, { frequency: 440, amplitude: 5 }], ['LS1', 'speaker', { 1: 'd10', 2: 'd14' }]], [['FP5', 'a5', RED], ['a14', 'FN12', BLACK]], [['A~', 'b5', 'b10'], ['V~', 'a10', 'b14']]),
  microphone: make(28, 'მიკროფონი', [V, ['R1', 'resistor', { 1: 'c5', 2: 'c9' }, { resistance: 2200 }], ['MK1', 'microphone', { '+': 'd9', '-': 'd10' }, {}, 80], ['C1', 'capacitor', { 1: 'b9', 2: 'b13' }, { capacitance: 1e-6 }], ['R2', 'resistor', { 1: 'c13', 2: 'c18' }, { resistance: 10000 }]],
    [['FP5', 'a5', RED], ['a10', 'FN8', BLACK], ['a18', 'FN16', BLACK]], [['V', 'a9', 'FN7'], ['V~', 'a13', 'FN12']]),
  photodiode: make(29, 'ფოტოდიოდი', [V, ['D1', 'photodiode', { K: 'c5', A: 'c7' }, {}, 2.7], ['R1', 'resistor', { 1: 'c11', 2: 'c16' }, { resistance: 10000 }]], [['FP5', 'a5', RED], ['a16', 'FN14', BLACK]], [['A', 'b7', 'b11'], ['V', 'a11', 'FN10']]),
  darlington: make(30, 'შედგენილი ტრანზისტორი', [V, ['SW1', 'button', { 1: 'f3 e3', 2: 'f5 e5' }], ['R1', 'resistor', { 1: 'c5', 2: 'c9' }, { resistance: 1e6 }], ['Q1', 'npn', { E: 'a10', B: 'a11', C: 'a12' }], ['Q2', 'npn', { E: 'a14', B: 'a15', C: 'a16' }], ['D1', 'led', { A: 'e20', K: 'e18' }], ['R2', 'resistor', { 1: 'FP20', 2: 'd20' }, { resistance: 330 }]],
    [['FP2', 'a3', RED], ['c10', 'c15', YELLOW], ['d12', 'd16', BLUE], ['b14', 'FN13', BLACK]], [['A', 'b9', 'b11'], ['A', 'b18', 'b16']]),
  contacts: make(31, 'ღილაკი და დამჭერი რეზისტორი', [V, ['R1', 'resistor', { 1: 'c5', 2: 'c10' }, { resistance: 10000 }], ['SW1', 'button', { 1: 'e10 f10', 2: 'e12 f12' }]], [['FP5', 'a5', RED], ['a12', 'FN10', BLACK]], [['V', 'a10', 'FN9']]),
  mosfet: make(32, 'ველის ტრანზისტორი', [V, ['RV1', 'potentiometer', { 1: 'c4', W: 'c5', 2: 'c6' }, {}, 0.4], ['Q1', 'nmos', { S: 'a11', G: 'a12', D: 'a13' }], ['D1', 'led', { A: 'e17', K: 'e15' }], ['R1', 'resistor', { 1: 'FP17', 2: 'd17' }, { resistance: 220 }]],
    [['FP4', 'a6', RED], ['a4', 'FN3', BLACK], ['b5', 'b12', GREEN], ['b11', 'FN10', BLACK]], [['V', 'c12', 'FN9'], ['A', 'b15', 'b13']]),
  battery: make(33, 'ელემენტები დატვირთვაზე', [['BT1', 'cell-aa', { '+': 'BP1', '-': 'FN1' }], ['SW1', 'switch', { 1: 'f4', 2: 'e4' }], ['R1', 'resistor', { 1: 'c4', 2: 'c9' }, { resistance: 10, power: 2 }]], [['BP4', 'j4', RED], ['a9', 'FN8', BLACK]], [['V', 'BP6', 'FN6']]),
  psu: make(34, 'დენის შეზღუდვა', [['V1', 'supply', { '+': 'FP1', '-': 'FN1' }, { voltage: 5, current: 0.05 }], ['R1', 'resistor', { 1: 'c5', 2: 'c10' }, { resistance: 47, power: 1 }], ['RV1', 'potentiometer', { 1: 'd10', W: 'd11', 2: 'd12' }, { resistance: 1000 }, 0.5]], [['FP5', 'a5', RED]], [['V', 'FP8', 'FN8'], ['A', 'a11', 'FN11']]),
  siggen: make(35, 'გენერატორი დატვირთვაზე', [G, ['RV1', 'potentiometer', { 1: 'c5', W: 'c6', 2: 'c7' }, { resistance: 1000 }, 0.5]], [['FP5', 'a5', RED], ['a6', 'FN6', BLACK]], [['V~', 'b5', 'FN8']]),
  multimeter: make(36, 'ვოლტმეტრი დიდ წინაღობებთან', [V, ['R1', 'resistor', { 1: 'c5', 2: 'c10' }, { resistance: 1e6 }], ['R2', 'resistor', { 1: 'd10', 2: 'd15' }, { resistance: 1e6 }]], [['FP5', 'a5', RED], ['FN13', 'a15', BLACK]], [['V', 'a10', 'FN10']]),
  oscilloscope: make(37, 'მართკუთხა სიგნალი და კონდენსატორი', [['G1', 'generator', { '+': 'FP1', '-': 'FN1' }, { shape: 1, frequency: 5, amplitude: 5 }], ['R1', 'resistor', { 1: 'c5', 2: 'c10' }, { resistance: 10000 }], ['C1', 'capacitor', { 1: 'd10', 2: 'd12' }, { capacitance: 2.2e-6 }]], [['FP5', 'a5', RED], ['a12', 'FN10', BLACK]]),
  idealsource: make(38, 'დენის წყარო დიდი რეზისტორით', [[V[0], V[1], V[2], { voltage: 12 }], ['R1', 'resistor', { 1: 'c5', 2: 'c10' }, { resistance: 10000 }], ['RV1', 'potentiometer', { 1: 'd10', W: 'd11', 2: 'd12' }, { resistance: 1000 }, 0.5]], [['FP5', 'a5', RED]], [['A', 'a11', 'FN11'], ['V', 'a10', 'b11']]),
  pwm: make(39, 'PWM და ფილტრი', [['G1', 'generator', { '+': 'FP1', '-': 'FN1' }, { shape: 1, frequency: 200, amplitude: 2.5, offset: 2.5, duty: 0.3 }], ['R1', 'resistor', { 1: 'c5', 2: 'c10' }, { resistance: 10000 }], ['C1', 'capacitor', { 1: 'd10', 2: 'd12' }, { capacitance: 4.7e-6 }]], [['FP5', 'a5', RED], ['a12', 'FN10', BLACK]], [['V', 'a10', 'FN12']]),
  kirchhoff: make(40, 'ორკონტურიანი წრედი', [V, ['V2', 'supply', { '+': 'j27', '-': 'FN25' }, { voltage: 3 }], ['R1', 'resistor', { 1: 'c5', 2: 'c10' }, { resistance: 1000 }], ['R2', 'resistor', { 1: 'g27', 2: 'g20' }, { resistance: 1000 }], ['R3', 'resistor', { 1: 'd10', 2: 'd15' }, { resistance: 2000 }]], [], [['A', 'FP5', 'a5'], ['A', 'f20', 'b10'], ['A', 'a15', 'FN13']]),
  potseries: make(41, 'პოტენციომეტრი: ორი მიმდევრობითი რეზისტორი', [[V[0], V[1], V[2], { voltage: 6 }], ['RV1', 'potentiometer', { 1: 'c10', W: 'c11', 2: 'c12' }, { resistance: 10000 }, 0.4]], [['FP8', 'a10', RED], ['a12', 'FN13', BLACK]], [['V', 'b10', 'b11'], ['V', 'a11', 'b12']]),
  decibel: make(42, 'ათჯერ შემამცირებელი ძაბვის გამყოფი', [G, ['R1', 'resistor', { 1: 'c5', 2: 'c10' }, { resistance: 9000 }], ['R2', 'resistor', { 1: 'd10', 2: 'd15' }, { resistance: 1000 }]], [['FP5', 'a5', RED], ['a15', 'FN13', BLACK]], [['V~', 'b5', 'FN5'], ['V~', 'a10', 'FN9']]),
  rl: make(43, 'RL ფილტრი', [G, ['L1', 'inductor', { 1: 'c5', 2: 'c10' }, { inductance: 1, dcr: 5 }], ['R1', 'resistor', { 1: 'd10', 2: 'd15' }, { resistance: 1000 }]], [['FP5', 'a5', RED], ['a15', 'FN13', BLACK]], [['V~', 'b5', 'FN5'], ['V~', 'a10', 'FN9']]),
  rlc: make(44, 'მიმდევრობითი RLC წრედი', [G, ['L1', 'inductor', { 1: 'c5', 2: 'c10' }, { inductance: 1, dcr: 5 }], ['C1', 'capacitor', { 1: 'd10', 2: 'd12' }, { capacitance: 1e-6 }], ['R1', 'resistor', { 1: 'c12', 2: 'c17' }, { resistance: 100 }]], [['FP5', 'a5', RED], ['a17', 'FN14', BLACK]], [['V~', 'b12', 'FN10'], ['V~', 'a10', 'a12']]),
  lc: make(45, 'LC ფილტრი', [G, ['L1', 'inductor', { 1: 'c5', 2: 'c10' }, { inductance: 1, dcr: 5 }], ['C1', 'capacitor', { 1: 'd10', 2: 'd12' }, { capacitance: 1e-6 }], ['R1', 'resistor', { 1: 'b10', 2: 'b15' }, { resistance: 680 }]], [['FP5', 'a5', RED], ['a12', 'FN10', BLACK], ['a15', 'FN13', BLACK]], [['V~', 'b5', 'FN5'], ['V~', 'a10', 'FN9']]),
} satisfies Record<string, Project>;
circuits.oscilloscope.instruments.push({ kind: 'scope', uuid: uid(37, 200), view: 'yt', span: 0.5, channels: [{ id: uid(37, 201), source: 'V', red: 'b5', black: 'FN5' }, { id: uid(37, 202), source: 'V', red: 'a10', black: 'FN7' }] });
// მეორე წყარო დაფის მარჯვნივ დგას
circuits.sources.parts[1].at = [69, 0]; circuits.kirchhoff.parts[1].at = [69, 0];
export type CircuitId = keyof typeof circuits;
