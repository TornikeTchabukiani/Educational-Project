import { useEffect, useState } from 'react';
import type { ParamDef } from '../model/types';
import { eng } from '../model/library';

const prefix: Record<string, number> = { p: 1e-12, n: 1e-9, u: 1e-6, µ: 1e-6, μ: 1e-6, m: 1e-3, k: 1e3, K: 1e3, M: 1e6, '': 1 };
/** "4.7k", "100 µF", "0,25" → რიცხვი. */
export function parseValue(text: string, unit: string): number | undefined {
  let s = text.trim().replace(',', '.').replace(/ohms?|ომი?$/i, '');
  if (unit && s.endsWith(unit)) s = s.slice(0, -unit.length);
  const m = /^([-+]?\d*\.?\d+(?:e[-+]?\d+)?)\s*([pnuµμmkKM]?)$/i.exec(s.trim());
  if (!m || !(m[2] in prefix)) return undefined;
  return Number((+m[1] * prefix[m[2]]).toPrecision(12));
}
const quick: Record<string, number[]> = {
  resistance: [100, 220, 330, 1000, 10000, 100000], capacitance: [1e-7, 1e-6, 1e-5, 1e-4, 4.7e-4, 1e-3], voltage: [3.3, 5, 9, 12], frequency: [1, 50, 1000, 10000], amplitude: [1, 2, 5],
};

export function ParamField({ def, value, set, presets, slider }: { def: ParamDef; value: number; set: (v: number) => void; presets?: boolean; slider?: boolean }) {
  const show = (v: number) => (def.unit ? eng(v, def.unit).trim() : String(Number(v.toPrecision(6))));
  const [text, setText] = useState(show(value)), [error, setError] = useState('');
  useEffect(() => { setText(show(value)); setError(''); }, [value]);
  if (def.options) return <label className="field"><span>{def.label}</span><select value={value} onChange={(e) => set(+e.target.value)}>{def.options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>;
  const commit = () => {
    const v = parseValue(text, def.unit);
    if (v === undefined) return setError('რიცხვი ჩაწერეთ, მაგალითად 4.7k ან 100µ.');
    if (v < def.min || v > def.max) return setError(`დასაშვებია ${show(def.min)}-დან ${show(def.max)}-მდე.`);
    setError(''); setText(show(v)); if (v !== value) set(v);
  };
  const list = presets ? quick[def.key]?.filter((v) => v >= def.min && v <= def.max) : undefined;
  return (
    <div className="field">
      <label><span>{def.label}</span><input value={text} inputMode="text" aria-invalid={!!error} onChange={(e) => setText(e.target.value)} onBlur={commit} onKeyDown={(e) => { /* ველიდან გასვლის შემდეგ კლავიშები R, W და Delete ისევ დაფას ემსახურება */ if (e.key === 'Enter') e.currentTarget.blur(); }} /></label>
      {slider && <input type="range" aria-label={def.label} {...(def.min > 0 && def.max / def.min > 1e4 ? { min: Math.log10(def.min), max: Math.log10(def.max), step: 0.01, value: Math.log10(value), onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(Math.min(def.max, Math.max(def.min, Number((10 ** +e.target.value).toPrecision(2))))) } : { min: def.min, max: def.max, step: (def.max - def.min) / 300, value, onChange: (e: React.ChangeEvent<HTMLInputElement>) => set(Number((+e.target.value).toPrecision(3))) })} />}
      {list && <div className="chips">{list.map((v) => <button key={v} type="button" aria-pressed={v === value} onClick={() => set(v)}>{show(v)}</button>)}</div>}
      {error && <p className="warn" role="alert">{error}</p>}
    </div>
  );
}
