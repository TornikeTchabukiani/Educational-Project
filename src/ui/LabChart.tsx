export interface Dot { x: number; y: number; group: number }
const nice = (top: number) => { const p = 10 ** Math.floor(Math.log10(top)), step = [0.2, 0.25, 0.5, 1, 2].map((k) => k * p).find((k) => top / k <= 5) ?? p; return Array.from({ length: Math.floor(top / step + 1e-9) + 1 }, (_, i) => Number((i * step).toPrecision(6))); };
const colors = ['#0b6b4f', '#d9822b', '#7a3f98', '#2463b5', '#b3231f', '#0d8ea3', '#7d6608', '#c2418a'];
export const colorOf = (i: number) => colors[i % colors.length];
/** ნულზე გამავალი წრფე, რომელიც წერტილებს ყველაზე კარგად ემთხვევა, და უდიდესი გადახრა მისგან პროცენტებში. */
export function fit(dots: Dot[]): { slope: number; off: number } | undefined { const xx = dots.reduce((a, d) => a + d.x * d.x, 0); if (dots.length < 3 || !xx) return undefined; const slope = dots.reduce((a, d) => a + d.x * d.y, 0) / xx; return { slope, off: Math.max(...dots.map((d) => Math.abs(d.y - slope * d.x))) / Math.max(...dots.map((d) => Math.abs(d.y)), 1e-12) * 100 }; }

/** გაზომვების გრაფიკი: წერტილები და, თუ საჭიროა, ნულზე გამავალი წრფე. */
export function LabChart({ dots, xName, yName, lines = [], names, grain }: { /** ჰორიზონტალური ხაზები ყოველ grain ერთეულზე. */ grain?: number; dots: Dot[]; xName: string; yName: string; /** ნულზე გამავალი წრფეები; ფერი ჯგუფისაა, თუ ჯგუფი ერთზე მეტია. */ lines?: { group: number; slope: number }[]; names?: Record<number, string> }) {
  const W = 340, H = 250, L = 48, R = 14, T = 30, B = 44, top = (list: number[]) => Math.max(...list, 1e-9) * 1.1, X = top(dots.map((d) => d.x)), Y = top(dots.map((d) => d.y)), px = (x: number) => L + (x / X) * (W - L - R), py = (y: number) => H - B - (y / Y) * (H - T - B), groups = [...new Set(dots.map((d) => d.group))], many = groups.length > 1;
  return (
    <figure className="labchart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`გაზომვების გრაფიკი: ${yName}, ${xName}`}>
        {nice(X).map((v) => <g key={`x${v}`}><line x1={px(v)} x2={px(v)} y1={T} y2={H - B} /><text x={px(v)} y={H - B + 17} textAnchor="middle">{v}</text></g>)}
        {nice(Y).map((v) => <g key={`y${v}`}><line x1={L} x2={W - R} y1={py(v)} y2={py(v)} /><text x={L - 7} y={py(v) + 4} textAnchor="end">{v}</text></g>)}
        <text className="name" x={W - R} y={H - 7} textAnchor="end">{xName}</text><text className="name" x={6} y={16}>{yName}</text>
        {grain ? Array.from({ length: Math.floor(Y / grain) }, (_, i) => <g key={`g${i}`} className="grain"><line x1={L} x2={W - R} y1={py((i + 1) * grain)} y2={py((i + 1) * grain)} /><text x={W - R} y={py((i + 1) * grain) - 3} textAnchor="end">{i + 1}</text></g>) : null}
        {lines.map((l) => { const end = l.slope > 0 ? Math.min(X, Y / l.slope) : X; return <path key={l.group} style={many ? { stroke: colorOf(groups.indexOf(l.group)) } : undefined} d={`M${px(0)} ${py(0)}L${px(end)} ${py(end * l.slope)}`} />; })}
        {dots.map((d, i) => <circle key={i} cx={px(d.x)} cy={py(d.y)} r={5} fill={colorOf(groups.indexOf(d.group))} />)}
      </svg>
      {names && groups.length > 1 && <figcaption>{groups.map((g, i) => <span key={g}><i style={{ background: colorOf(i) }} />{names[g]}</span>)}</figcaption>}
    </figure>
  );
}
