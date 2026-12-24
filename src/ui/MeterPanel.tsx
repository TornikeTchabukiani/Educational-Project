import { eng } from '../model/library';
import type { Meter, MeterMode } from '../model/types';
import { Scope } from './Scope';

const modes: [MeterMode, string, string][] = [
  ['V', 'ძაბვა', 'შუპები იმ ორ წერტილს შეახეთ, რომელთა შორისაც ძაბვა გაინტერესებთ.'],
  ['A', 'დენი', 'ამპერმეტრი წრედში მიმდევრობით ჩართეთ: გაწყვიტეთ წრედი და შუპებით შეკარით. წყაროს პირდაპირ არ შეაერთოთ!'],
  ['R', 'წინაღობა', 'წინაღობა მხოლოდ გამორთულ წრედში იზომება.'],
];
const units = { V: 'V', A: 'A', R: 'Ω' };
interface Props { meter?: Meter; running: boolean; value?: number; ohms?: number; trace?: { t: number[]; y: number[] }; speed: number; active?: 'red' | 'black'; onMode(m: MeterMode): void; onProbe(s: 'red' | 'black'): void; onRemove(): void }

export function display(m: Meter, running: boolean, value?: number, ohms?: number): string {
  if (!m.red || !m.black) return '– – –';
  if (m.mode === 'R') return running ? 'გამორთეთ' : ohms === undefined ? 'O.L' : eng(ohms, 'Ω');
  return running && value !== undefined ? eng(value, units[m.mode]) : '– – –';
}
export function MeterPanel(p: Props) {
  const m = p.meter ?? { mode: 'V' as const }, info = modes.find(([k]) => k === m.mode)!;
  return (
    <section className="panel meter">
      <h2>მულტიმეტრი</h2>
      <output className="lcd">{display(m, p.running, p.value, p.ohms)}</output>
      <div className="segmented" role="group" aria-label="რეჟიმი">{modes.map(([k, name]) => <button key={k} aria-pressed={m.mode === k} onClick={() => p.onMode(k)}>{name}</button>)}</div>
      <div className="row">{(['red', 'black'] as const).map((s) => <button key={s} className={`probe ${s}`} aria-pressed={p.active === s} onClick={() => p.onProbe(s)}>{s === 'red' ? 'წითელი' : 'შავი'} შუპი{m[s] ? `: ${m[s]}` : ''}</button>)}</div>
      <p className="fine">{info[2]}</p>
      {p.running && m.mode !== 'R' && m.red && m.black && p.trace && p.trace.t.length > 1 && <><h3>ოსცილოსკოპი</h3><Scope trace={p.trace} window={2 * p.speed} unit={units[m.mode]} /></>}
      {(m.red || m.black) && <div className="row"><button onClick={p.onRemove}>შუპების მოხსნა</button></div>}
    </section>
  );
}
