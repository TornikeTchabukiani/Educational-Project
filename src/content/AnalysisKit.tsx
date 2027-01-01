import { useMemo, useState } from 'react';
import type { ParamDef, Params } from '../model/types';
import { comma } from '../ui/comma';
import { Chart, type ChartProps } from '../ui/Chart';
import { ParamField } from '../ui/Num';

export const SIM = '#0b6b4f', FORMULA = '#d9822b';
export const P = (key: string, label: string, unit: string, def: number, min: number, max: number): ParamDef => ({ key, label, unit, default: def, min, max, level: 'child' });
export interface Result { chart: ChartProps; rows: [string, string][] }

/** ანალიზი: მკითხველი პარამეტრებს ცვლის, ხოლო გრაფიკი და ცხრილი მაშინვე თავიდან ითვლება. */
export function Analysis({ title, intro, params, compute }: { title: string; intro: string; params: ParamDef[]; compute: (p: Params) => Result }) {
  const [values, set] = useState<Params>(() => Object.fromEntries(params.map((q) => [q.key, q.default])));
  const { chart, rows } = useMemo(() => compute(values), [values, compute]);
  return (
    <section className="analysis">
      <h2>{title}</h2><p>{intro}</p>
      <div className="split">
        <div>{params.map((q) => <ParamField key={q.key} def={q} value={values[q.key]} set={(v) => set((o) => ({ ...o, [q.key]: v }))} />)}</div>
        <div><Chart {...chart} /><table><tbody>{rows.map(([a, b]) => <tr key={a}><th>{comma(a)}</th><td>{comma(b)}</td></tr>)}</tbody></table></div>
      </div>
    </section>
  );
}
export const steps = (from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
export const percent = (v: number) => `${v < 0.01 ? '0,01%-ზე ნაკლები' : `${v.toPrecision(2)}%`}`;
