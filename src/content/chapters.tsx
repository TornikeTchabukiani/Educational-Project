import type { ReactNode } from 'react';
import { Article, type Entry } from './Article';
import { Charge, Current, Resistance, Voltage } from './Basics';
import { capacitors } from './Capacitor';
import { direct } from './Direct';
import { magnetism } from './Magnetism';
import { Ohm } from './Ohm';
import { semiconductors } from './Semiconductor';
import { standard } from './Standard';

export interface Page { id: string; title: string; summary: string; needs?: string[]; /** სტანდარტული წრედი და არა ახალი მოვლენა. */ circuit?: boolean; view: ReactNode }
export interface Chapter { title: string; about: string; pages: Page[] }

const circuitIds = new Set(['divider', 'rectifier', 'led', 'night', 'delay', 'blinker']);
const page = (e: Entry): Page => ({ ...e, circuit: circuitIds.has(e.id), view: <Article key={e.id} entry={e} circuit={circuitIds.has(e.id)} /> });

/**
 * სტატიები სასწავლო თანმიმდევრობით. ყოველი მხოლოდ უკვე ახსნილ ცნებებსა და კომპონენტებს იყენებს;
 * ამას ტესტი ამოწმებს (tests/model.test.ts), ამიტომ ახალი სტატია სწორ ადგილას უნდა ჩაჯდეს.
 */
export const chapters: Chapter[] = [
  { title: 'მუდმივი დენი', about: 'მუხტიდან წრედამდე: ძირითადი სიდიდეები და შეერთების წესები.', pages: [
    { id: 'charge', title: 'ელექტრული მუხტი', summary: 'ატომი, მუხტის ნიშანი, კულონის კანონი და ელექტრული ველი.', view: <Charge /> },
    { id: 'voltage', title: 'ელექტრული ძაბვა', summary: 'რა აიძულებს მუხტს იმოძრაოს. ბატარეა და მისი ტევადობა.', needs: ['charge'], view: <Voltage /> },
    { id: 'current', title: 'ელექტრული დენი', summary: 'მუხტების მიმართული მოძრაობა და ამპერმეტრი.', needs: ['charge', 'voltage'], view: <Current /> },
    { id: 'resistance', title: 'ელექტრული წინაღობა', summary: 'რატომ ეწინააღმდეგება ნივთიერება დენს. ფერადი კოდი.', needs: ['current'], view: <Resistance /> },
    { id: 'ohm', title: 'ომის კანონი', summary: 'როგორ უკავშირდება ერთმანეთს დენი, ძაბვა და წინაღობა.', needs: ['voltage', 'current', 'resistance'], view: <Ohm /> },
    ...direct.map(page),
  ] },
  { title: 'კონდენსატორი', about: 'მუხტის შენახვა ელექტრულ ველში და პირველი წრედი, სადაც დროს მნიშვნელობა აქვს.', pages: capacitors.map(page) },
  { title: 'მაგნიტური მოვლენები', about: 'დენის მაგნიტური ველი, კოჭა, რელე, ცვლადი ძაბვა და ფილტრები.', pages: magnetism.map(page) },
  { title: 'ნახევარგამტარები', about: 'ფოტორეზისტორი, დიოდი, შუქდიოდი და ტრანზისტორი. ბოლოს კი წრედები, სადაც ყველაფერი ერთად მუშაობს.', pages: [...semiconductors, ...standard].map(page) },
];
/** რომელ სტატიაში ჩნდება კომპონენტი პირველად. */
export const introduced: Record<string, string> = {
  supply: 'voltage', resistor: 'current', potentiometer: 'rheostat', 'capacitor-pol': 'capacitor', capacitor: 'capacitor', button: 'capacitor', switch: 'rc', inductor: 'coil', relay: 'relay', generator: 'ac',
  photoresistor: 'photo', diode: 'diode', led: 'led', npn: 'transistor',
};
