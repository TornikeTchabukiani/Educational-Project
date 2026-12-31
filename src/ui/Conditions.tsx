import { useState } from 'react';
import { guides } from '../content/guides';
import { ideal } from '../model/real';
import type { Conditions, Level } from '../model/types';
import { Learn } from './Learn';
import { ParamField } from './Num';

const paces: [number, string][] = [[0, 'არ იცლება'], [1, 'რეალურ დროში'], [60, '1 წამი = 1 წუთი'], [3600, '1 წამი = 1 საათი'], [36000, '1 წამი = 10 საათი']];
export const isIdeal = (c?: Conditions) => !c || (c.temp === ideal.temp && !c.spread && !c.contact && !c.drain && !c.noise);

/** რეალური პირობები: ტემპერატურა, ტოლერანსი, დაფის კონტაქტები და ელემენტების დაცლა. */
export function RealPanel({ value, level, sheet, nano, set }: { value?: Conditions; level: Level; sheet: boolean; /** წრედში Nano დგას. */ nano: boolean; set(c?: Conditions): void }) {
  const c = value ?? ideal, still = isIdeal(value), [open, setOpen] = useState(!still), put = (x: Partial<Conditions>) => { const n = { ...c, ...x }; set(isIdeal(n) ? undefined : n); };
  if (level === 'child') return still ? null : <section className="panel real"><h2>რეალური პირობები</h2><p>ამ წრედში რეალური პირობებია ჩართული, ამიტომ ჩვენებები იდეალურისგან ოდნავ განსხვავდება.</p><button onClick={() => set(undefined)}>იდეალურ პირობებზე დაბრუნება</button></section>;
  return <section className="panel real">
    <h2><button aria-expanded={open} onClick={() => setOpen(!open)}><i>{open ? '▾' : '▸'}</i>რეალური პირობები{!still && <small>ჩართულია</small>}</button></h2>
    {open && <>
      <label className="field range"><span>ტემპერატურა <b>{Math.round(c.temp)} °C</b></span><input type="range" min={-40} max={125} step={1} value={c.temp} onChange={(e) => put({ temp: +e.target.value })} /></label>
      <label className="check"><input type="checkbox" checked={c.spread} onChange={(e) => put({ spread: e.target.checked })} /> კომპონენტების ტოლერანსი</label>
      {c.spread && <div className="row"><button onClick={() => put({ seed: (c.seed % 9999) + 1 })}>სხვა ეგზემპლარების აღება</button><span className="fine">ნაკრები № {c.seed}</span></div>}
      <label className="check"><input type="checkbox" checked={!!c.contact} onChange={(e) => put({ contact: e.target.checked ? 0.03 : 0 })} /> დაფის კონტაქტების წინაღობა</label>
      {!!c.contact && <ParamField def={{ key: 'contact', label: 'ერთი კონტაქტი', unit: 'Ω', default: 0.03, min: 0.001, max: 10, level: 'hobby' }} value={c.contact} set={(contact) => put({ contact })} />}
      {!!c.contact && sheet && <p className="fine">სქემაზე სადენები იდეალურია, ამიტომ კონტაქტის წინაღობა მხოლოდ დაფის ჩართვისას მოქმედებს.</p>}
      <label className="field"><span>ელემენტების დაცლა</span><select value={c.drain} onChange={(e) => put({ drain: +e.target.value })}>{paces.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select></label>
      {nano && <label className="check"><input type="checkbox" checked={!!c.noise} onChange={(e) => put({ noise: e.target.checked || undefined })} /> Nano-ს ანალოგური შესავლის ხმაური</label>}
      {!still && <button className="wide" onClick={() => set(undefined)}>იდეალურ პირობებზე დაბრუნება</button>}
    </>}
    <p className="learnrow"><Learn id={guides.real} /></p>
  </section>;
}
