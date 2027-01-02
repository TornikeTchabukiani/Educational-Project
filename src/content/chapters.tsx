import type { ReactNode } from 'react';
import { Article, type Entry } from './Article';
import { basics } from './Basics';
import { capacitors } from './Capacitor';
import { capenergy, circulation, dielectric, ferro, lorentz, transformer } from './Electro';
import { comparator, microchip, opamp, regulator } from './Chips';
import { devices } from './Devices';
import { acpower, biot, earthfield, eddy, motional, motors, threephase } from './Induced';
import { digital } from './Digital';
import { direct } from './Direct';
import { combo } from './Combo';
import { logic } from './Logic';
import { magnetism } from './Magnetism';
import { coulomb, field, gauss, levels, potential, work } from './Fields';
import { emwave, maxwell } from './Maxwell';
import { lamp, liquids, plasma, vacuum } from './Media';
import { piezo, superconductor, thermo } from './MediaSolid';
import { mcu, sketch, variables } from './Mcu';
import { commands, conditions, loops } from './McuFlow';
import { analogin, digout, millis } from './McuPins';
import { buttonin, pwmout } from './McuInput';
import { array, func } from './McuCode';
import { crosswalk, guess } from './McuState';
import { records, textstr } from './McuText';
import { classlib, debugging, memory } from './McuTools';
import { adcnoise, melody, pcint, pulsein } from './McuMeasure';
import { control, selfpower, sleep, spi } from './McuAuto';
import { multiplex } from './McuDisplay';
import { servo } from './McuServo';
import { floatswitch, oled, pumpdrive, soilsense, sonar } from './McuModule';
import { drive, lightsense, tempmeter } from './McuSense';
import { interrupt, shiftout, timerint } from './McuEvent';
import { eeprom, i2c, uart } from './McuLink';
import { avr, bitops } from './McuCore';
import { ohmLaw } from './Ohm';
import { captypes, contacts, mosfet, pwm } from './Parts';
import { semiconductors } from './Semiconductor';
import { hall, jfet, junction, zener, zones } from './Solid';
import { machines, points, safety } from './Static';
import { standard } from './Standard';

export interface Page { id: string; title: string; summary: string; needs?: string[]; /** სტანდარტული წრედი და არა ახალი მოვლენა. */ circuit?: boolean; view: ReactNode }
/** სწავლის თანმიმდევრობის საფეხური. როგორ არის ცნობარი დაყოფილი, `divisions.ts`-შია აღწერილი. */
export interface Stage { title: string; pages: Page[] }
export interface Chapter extends Stage { about: string }

const circuitIds = new Set(['divider', 'rectifier', 'led', 'night', 'delay', 'blinker']);
/** სტატია, რომელსაც პირდაპირ მოსდევს სხვა სტატიები. */
const after = (list: Entry[], next: Record<string, Entry[]>) => list.flatMap((e) => [e, ...(next[e.id] ?? [])]);
const page = (e: Entry): Page => ({ ...e, circuit: circuitIds.has(e.id), view: <Article key={e.id} entry={e} /> });

/**
 * სტატიები სასწავლო თანმიმდევრობით. ყოველი მხოლოდ უკვე ახსნილ ცნებებსა და კომპონენტებს იყენებს;
 * ამას ტესტი ამოწმებს (tests/model.test.ts), ამიტომ ახალი სტატია სწორ ადგილას უნდა ჩაჯდეს.
 */
export const chapters: Stage[] = [
  { title: 'ელექტრული მოვლენები: ელემენტარული მუხტიდან ელექტრულ წრედამდე', pages: [...basics.flatMap((e) => (e.id === 'charge' ? [e, coulomb, field, gauss, work, potential, points, levels] : [e])), ...after(ohmLaw, { power: [lamp] }), ...direct, safety].map(page) },
  { title: 'კონდენსატორი', pages: [...after(capacitors, { capacitor: [dielectric], capjoin: [capenergy, machines] }), captypes, contacts].map(page) },
  { title: 'მაგნიტური მოვლენები', pages: after(magnetism, { fieldcurrent: [biot, earthfield, circulation, ferro], force: [lorentz], induction: [motional, eddy], ac: [transformer, threephase, motors], rlc: [acpower], lc: [maxwell, emwave] }).map(page) },
  { title: 'დენი სხვადასხვა გარემოში', pages: [liquids, plasma, vacuum, superconductor, thermo, piezo].map(page) },
  { title: 'ნახევარგამტარები', pages: [...after(semiconductors, { semi: [zones], doping: [hall], diode: [junction], rectifier: [zener], transistor: [mosfet, jfet, pwm] }), ...standard, comparator, opamp, regulator, microchip].map(page) },
  { title: 'ციფრული ელექტრონიკა: ლოგიკა', pages: [...logic, ...combo].map(page) },
  { title: 'ციფრული ელექტრონიკა: მეხსიერება, თვლა და დრო', pages: digital.map(page) },
  { title: 'ხელსაწყოები და სიმულაცია', pages: devices.map(page) },
  { title: 'მიკროკონტროლერები', pages: [mcu, sketch, variables, conditions, loops, commands, digout, analogin, millis, buttonin, pwmout, array, func, guess, crosswalk, textstr, records, classlib, debugging, lightsense, tempmeter, adcnoise, melody, drive, bitops, avr, memory, shiftout, multiplex, interrupt, pcint, timerint, pulsein, uart, i2c, spi, eeprom, selfpower, sleep, control, soilsense, floatswitch, pumpdrive, oled, sonar, servo].map(page) },
];
/** რომელ სტატიაში ჩნდება კომპონენტი პირველად. */
export const introduced: Record<string, string> = {
  supply: 'voltage', resistor: 'current', potentiometer: 'rheostat', 'capacitor-pol': 'capacitor', capacitor: 'capacitor', button: 'capacitor', switch: 'rc', inductor: 'coil', relay: 'relay', generator: 'ac', 'cell-aa': 'battery', nmos: 'mosfet',
  lamp: 'lamp', photoresistor: 'photo', thermistor: 'thermistor', speaker: 'speaker', microphone: 'microphone', photodiode: 'photodiode', diode: 'diode', led: 'led', npn: 'transistor', zener: 'zener', njfet: 'jfet', comparator: 'comparator', opamp: 'opamp',
  nano: 'mcu', hc00: 'gates', hc10: 'karnaugh', hc05: 'buffers', hc125: 'buffers', hc74: 'flipflop', hc164: 'registers', hc4017: 'registers', hc393: 'counters', hc160: 'synccount', hc163: 'synccount', hc02: 'fsm', hc14: 'multivibrator', hc175: 'processor', hc139: 'decoders', sevenseg: 'decoders', digit4: 'multiplex', soil: 'soilsense', float: 'floatswitch', pump: 'pumpdrive', oled: 'oled', sonar: 'sonar', servo: 'servo', hc4511: 'decoders', hc151: 'multiplexer', hc283: 'adders', hc86: 'adders', hc08: 'adders', ne555: 'timer555',
};
