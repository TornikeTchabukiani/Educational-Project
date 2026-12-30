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
import { ohmLaw } from './Ohm';
import { captypes, contacts, mosfet, pwm } from './Parts';
import { semiconductors } from './Semiconductor';
import { hall, jfet, junction, zener, zones } from './Solid';
import { machines, points, safety } from './Static';
import { standard } from './Standard';

export interface Page { id: string; title: string; summary: string; needs?: string[]; /** სტანდარტული წრედი და არა ახალი მოვლენა. */ circuit?: boolean; view: ReactNode }
export interface Chapter { title: string; about: string; pages: Page[] }

const circuitIds = new Set(['divider', 'rectifier', 'led', 'night', 'delay', 'blinker']);
/** სტატია, რომელსაც უშუალოდ მოსდევს სხვა სტატიები. */
const after = (list: Entry[], next: Record<string, Entry[]>) => list.flatMap((e) => [e, ...(next[e.id] ?? [])]);
const page = (e: Entry): Page => ({ ...e, circuit: circuitIds.has(e.id), view: <Article key={e.id} entry={e} /> });

/**
 * სტატიები სასწავლო თანმიმდევრობით. ყოველი მხოლოდ უკვე ახსნილ ცნებებსა და კომპონენტებს იყენებს;
 * ამას ტესტი ამოწმებს (tests/model.test.ts), ამიტომ ახალი სტატია სწორ ადგილას უნდა ჩაჯდეს.
 */
export const chapters: Chapter[] = [
  { title: 'ელექტრული მოვლენები: ელემენტარული მუხტიდან ელექტრულ წრედამდე', about: 'მუხტი, ელექტრული ველი, პოტენციალი და ატომის აგებულება. შემდეგ დენი, წინაღობა და ელექტრული წრედის კანონები.', pages: [...basics.flatMap((e) => (e.id === 'charge' ? [e, coulomb, field, gauss, work, potential, points, levels] : [e])), ...after(ohmLaw, { power: [lamp] }), ...direct, safety].map(page) },
  { title: 'კონდენსატორი', about: 'მუხტისა და ენერგიის შენახვა ელექტრულ ველში, დიელექტრიკი და პირველი წრედი, სადაც დროს მნიშვნელობა აქვს.', pages: [...after(capacitors, { capacitor: [dielectric], capjoin: [capenergy, machines] }), captypes, contacts].map(page) },
  { title: 'მაგნიტური მოვლენები', about: 'მაგნიტი, დენის ველი, ძალა და ინდუქცია. შემდეგ კოჭა, რელე, ცვლადი დენი, ტრანსფორმატორი, ბგერა, ფილტრები და რეზონანსი. თავი მაქსველის განტოლებებითა და ელექტრომაგნიტური ტალღით სრულდება.', pages: after(magnetism, { fieldcurrent: [biot, earthfield, circulation, ferro], force: [lorentz], induction: [motional, eddy], ac: [transformer, threephase, motors], rlc: [acpower], lc: [maxwell, emwave] }).map(page) },
  { title: 'დენი სხვადასხვა გარემოში', about: 'რა ატარებს დენს სითხეში, აირსა და ვაკუუმში, როდის ქრება წინაღობა და როგორ იქცევა სითბო ან წნევა ძაბვად. ელექტროლიზი, პლაზმა, ელექტრონული სხივი, ზეგამტარობა, თერმოწყვილი და პიეზოკრისტალი.', pages: [liquids, plasma, vacuum, superconductor, thermo, piezo].map(page) },
  { title: 'ნახევარგამტარები', about: 'ნახევარგამტარის თვისებები, სენსორები, დიოდი, შუქდიოდი, ფოტოდიოდი, სტაბილიტრონი და ტრანზისტორები. თავის ბოლოს მათგან მოწყობილობებს ავაწყობთ და მიკროსქემებს გავეცნობით.', pages: [...after(semiconductors, { semi: [zones], doping: [hall], diode: [junction], rectifier: [zener], transistor: [mosfet, jfet, pwm] }), ...standard, comparator, opamp, regulator, microchip].map(page) },
  { title: 'ციფრული ელექტრონიკა: ლოგიკა', about: 'რატომ ჰყოფნის წრედს ორი მნიშვნელობა, როგორ იწერება მათით რიცხვი და ასო, და როგორ მივიდეთ პირობიდან ჭეშმარიტების ცხრილამდე, ფორმულამდე და მოქმედ წრედამდე. თავის ბოლოს წრედი ციფრს დაწერს, სიგნალს აირჩევს და რიცხვებს შეკრებს.', pages: [...logic, ...combo].map(page) },
  { title: 'ციფრული ელექტრონიკა: მეხსიერება, თვლა და დრო', about: 'ლაჩი, ტრიგერი, რეგისტრი, მთვლელი და მდგომარეობების მანქანა. შემდეგ დროის გაზომვა, რიცხვის ძაბვად და ძაბვის რიცხვად გარდაქმნა, თავის ბოლოს კი მეხსიერება და პროცესორი, რომელიც პროგრამას ასრულებს.', pages: digital.map(page) },
  { title: 'ხელსაწყოები და სიმულაცია', about: 'სახელოსნოს სახელმძღვანელო, დაფა, ელემენტები, კვების ბლოკი, გენერატორი, გამზომი ხელსაწყოები და SPICE: როგორ მუშაობს და როგორ გამოვიყენოთ.', pages: devices.map(page) },
];
/** რომელ სტატიაში ჩნდება კომპონენტი პირველად. */
export const introduced: Record<string, string> = {
  supply: 'voltage', resistor: 'current', potentiometer: 'rheostat', 'capacitor-pol': 'capacitor', capacitor: 'capacitor', button: 'capacitor', switch: 'rc', inductor: 'coil', relay: 'relay', generator: 'ac', 'cell-aa': 'battery', nmos: 'mosfet',
  lamp: 'lamp', photoresistor: 'photo', thermistor: 'thermistor', speaker: 'speaker', microphone: 'microphone', photodiode: 'photodiode', diode: 'diode', led: 'led', npn: 'transistor', zener: 'zener', njfet: 'jfet', comparator: 'comparator', opamp: 'opamp',
  hc00: 'gates', hc10: 'karnaugh', hc05: 'buffers', hc125: 'buffers', hc74: 'flipflop', hc164: 'registers', hc4017: 'registers', hc393: 'counters', hc160: 'synccount', hc163: 'synccount', hc02: 'fsm', hc14: 'multivibrator', hc175: 'processor', hc139: 'decoders', sevenseg: 'decoders', hc4511: 'decoders', hc151: 'multiplexer', hc283: 'adders', hc86: 'adders', hc08: 'adders', ne555: 'timer555',
};
