import { useState, type ReactNode } from 'react';
import { F } from './Formula';
import { gray, halves, letters, literals, minimize, product, signed, sum, type Bit, type Cell, type Term } from './logic';

/* სავარჯიშოები, რომლებსაც მოსწავლე პირდაპირ უჯრებზე დაჭერით ავსებს. */
export const Box = ({ label, children, note }: { label: string; children: ReactNode; note?: ReactNode }) => <figure className="figure bitlab" aria-label={label}>{children}{note && <figcaption>{note}</figcaption>}</figure>;
const hex = (v: number, n = 2) => v.toString(16).toUpperCase().padStart(n, '0'), minus = (v: number) => String(v).replace('-', '−');

/** რვა ბიტი: ყოველ უჯრაზე დაჭერა მის მნიშვნელობას ცვლის. sign: უფროსი ბიტის წონა უარყოფითია. */
export function Bits({ start = 0b01001101, sign }: { start?: number; sign?: boolean }) {
  const [v, set] = useState(start), on = Array.from({ length: 8 }, (_, i) => (v >> (7 - i)) & 1), weight = (i: number) => (sign && i === 0 ? -1 : 1) * 2 ** (7 - i), used = on.flatMap((b, i) => (b ? [weight(i)] : [])), value = sign ? signed(v) : v;
  return (
    <Box label="რვაბიტიანი რიცხვი" note="ბიტის შესაცვლელად უჯრას დააჭირე. უჯრის ზემოთ მისი წონა წერია.">
      <div className="bitrow">{on.map((b, i) => <div key={i} data-gap={i === 4 || undefined}><small>{minus(weight(i))}</small><button aria-pressed={!!b} aria-label={`ბიტი, რომლის წონაა ${weight(i)}`} onClick={() => set(v ^ (1 << (7 - i)))}>{b}</button></div>)}</div>
      <p className="bitsum">{used.length ? used.map((w, i) => (i ? (w < 0 ? ` − ${-w}` : ` + ${w}`) : minus(w))).join('') : '0'}{used.length > 1 && <> = <b>{minus(value)}</b></>}</p>
      <dl className="bitout"><div><dt>ორობითი</dt><dd>{on.slice(0, 4).join('')} {on.slice(4).join('')}</dd></div><div><dt>{sign ? 'ნიშნიანი ათობითი' : 'ათობითი'}</dt><dd>{minus(value)}</dd></div>{sign ? <div><dt>უნიშნო ათობითი</dt><dd>{v}</dd></div> : <div><dt>თექვსმეტობითი</dt><dd>{hex(v)}</dd></div>}</dl>
      <div className="chips">{sign ? <><button onClick={() => set(~v & 255)}>ყველა ბიტის შებრუნება</button><button onClick={() => set((v + 1) & 255)}>1-ის მიმატება</button><button onClick={() => set((v - 1) & 255)}>1-ის გამოკლება</button></> : <><button onClick={() => set((v + 1) & 255)}>1-ის მიმატება</button><button onClick={() => set((v << 1) & 255)}>მარცხნივ გადაწევა</button><button onClick={() => set(v >> 1)}>მარჯვნივ გადაწევა</button><button onClick={() => set(0)}>განულება</button></>}</div>
    </Box>
  );
}

/** ათობითი რიცხვის გადაყვანა ორზე თანმიმდევრული გაყოფით. */
export function Divide() {
  const [v, set] = useState(77), l = halves(v);
  return (
    <Box label="გადაყვანა ორზე გაყოფით" note="ნაშთები ქვემოდან ზემოთ უნდა წავიკითხოთ, რადგან პირველი ნაშთი უმცროსი ბიტია.">
      <label className="field range"><span>ათობითი რიცხვი <b>{v}</b></span><input type="range" min={0} max={255} value={v} onChange={(e) => set(+e.target.value)} /></label>
      <div className="scroll"><table className="tight"><thead><tr><th>გაყოფა</th><th>განაყოფი</th><th>ნაშთი</th><th>ბიტის წონა</th></tr></thead><tbody>{l.map(([a, q, r], i) => <tr key={i}><td>{a} : 2</td><td>{q}</td><td><b>{r}</b></td><td>{2 ** i}</td></tr>)}</tbody></table></div>
      <p className="bitsum">{v} = <b>{v.toString(2)}</b><sub>2</sub></p>
    </Box>
  );
}

interface Task { name: string; ask: ReactNode; n: number; f: (...x: Bit[]) => number }
const b = (x: unknown) => (x ? 1 : 0);
export const tasks: Task[] = [
  { name: 'ლიფტი', ask: <>ლიფტი იძვრის (Y = 1), თუ კარი დაკეტილია (A = 1) და ღილაკს დააჭირეს (B = 1).</>, n: 2, f: (x, y) => x & y },
  { name: 'დერეფანი', ask: <>დერეფნის ორ ბოლოში თითო ჩამრთველია. ნათურა ანათებს (Y = 1), როცა A და B ჩამრთველის მდებარეობა განსხვავებულია.</>, n: 2, f: (x, y) => x ^ y },
  { name: 'სიგნალიზაცია', ask: <>სიგნალიზაცია ჩართულია (A = 1). ხმოვანი სიგნალი ირთვება (Y = 1), თუ კარი ან ფანჯარა გაიღო (B = 1 ან C = 1).</>, n: 3, f: (x, y, z) => x & (y | z) },
  { name: 'ხმის მიცემა', ask: <>სამი მსაჯული ხმას აძლევს. მცდელობა ჩაითვლება (Y = 1), თუ ორმა მაინც თანხმობა განაცხადა.</>, n: 3, f: (x, y, z) => b(x + y + z >= 2) },
  { name: 'ტუმბო', ask: <>ტუმბო მუშაობს (Y = 1), თუ ავზი ცარიელია (A = 0), ჭაში წყალია (B = 1) და ავარიული ღილაკი დაჭერილი არ არის (C = 0).</>, n: 3, f: (x, y, z) => b(!x && y && !z) },
];
const bitsOf = (m: number, n: number) => Array.from({ length: n }, (_, i) => ((m >> (n - 1 - i)) & 1) as Bit);
/** მოსწავლე ამოცანის პირობით ჭეშმარიტების ცხრილს ავსებს. */
export function TruthTask() {
  const [k, setK] = useState(0), t = tasks[k], size = 2 ** t.n, [y, setY] = useState<(Bit | undefined)[]>([]), [checked, check] = useState(false), right = Array.from({ length: size }, (_, m) => t.f(...bitsOf(m, t.n))), full = right.every((_, m) => y[m] !== undefined), wrong = right.filter((r, m) => y[m] !== r).length;
  const go = (i: number) => { setK(i); setY([]); check(false); };
  return (
    <Box label="ჭეშმარიტების ცხრილის შევსება">
      <div className="chips">{tasks.map((x, i) => <button key={x.name} aria-pressed={i === k} onClick={() => go(i)}>{x.name}</button>)}</div>
      <p>{t.ask} Y სვეტი თავად შეავსე: უჯრაზე დაჭერით 0 და 1 ერთმანეთს ენაცვლება.</p>
      <div className="scroll"><table className="tight truth"><thead><tr>{bitsOf(0, t.n).map((_, i) => <th key={i}>{letters[i]}</th>)}<th>Y</th></tr></thead><tbody>{right.map((r, m) => <tr key={m}>{bitsOf(m, t.n).map((x, i) => <td key={i}>{x}</td>)}<td><button className="cellbit" data-is={checked && y[m] !== undefined ? (y[m] === r ? 'ok' : 'no') : undefined} aria-label={`Y, სტრიქონი ${m + 1}`} onClick={() => { check(false); setY(right.map((_, i) => (i === m ? (y[m] === 1 ? 0 : y[m] === 0 ? 1 : 0) : y[i]))); }}>{y[m] ?? '?'}</button></td></tr>)}</tbody></table></div>
      <div className="row"><button className="primary" disabled={!full} onClick={() => check(true)}>შემოწმება</button><button onClick={() => { setY(right.map((r) => r as Bit)); check(true); }}>პასუხის ჩვენება</button></div>
      <p role="status">{checked ? (wrong ? `${wrong} უჯრაში შეცდომაა. წითელ სტრიქონში A-ს, B-სა და სხვა შესავლების მნიშვნელობები ხელახლა წაიკითხე და პირობას შეადარე.` : 'ყველა უჯრა სწორია.') : full ? 'ცხრილი სავსეა, შეგიძლია შეამოწმო.' : `შესავსებია ${size - y.filter((q) => q !== undefined).length} უჯრა.`}</p>
    </Box>
  );
}

const COLORS = ['#c62f2f', '#2463b5', '#0b6b4f', '#d9822b', '#7a3f98', '#8a6d1a', '#0f8a9a', '#b03a7a'];
const seg = [1, 0, 1, 1, 0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2] as Cell[];
const presets: { name: string; n: number; f: Cell[]; about: string }[] = [
  { name: 'ხმის მიცემა', n: 3, f: [0, 0, 0, 1, 0, 1, 1, 1], about: 'სამიდან ორი მაინც თანახმაა.' },
  { name: 'ციფრის a სეგმენტი', n: 4, f: seg, about: 'ინდიკატორის ზედა ხაზი ციფრებისთვის 0-დან 9-მდე. რიცხვი 10 და მეტი არასოდეს მოდის, ამიტომ იქ X წერია.' },
  { name: 'ოთხივე კუთხე', n: 4, f: Array.from({ length: 16 }, (_, m) => (m & 5 ? 0 : 1)) as Cell[], about: 'რუკის კიდეები ერთმანეთის მეზობელია, ამიტომ ოთხივე კუთხე ერთ ჯგუფში ჯდება.' },
  { name: 'ჭადრაკი', n: 4, f: Array.from({ length: 16 }, (_, m) => ((m ^ (m >> 1) ^ (m >> 2) ^ (m >> 3)) & 1)) as Cell[], about: 'ერთიანები ერთმანეთს მხოლოდ კუთხით ეხება. აქ რუკა ვერ გვეხმარება, ხოლო „გამომრიცხავი-ან“ ელემენტები ამოცანას მაშინვე ხსნის.' },
];
/** ციკლური მონაკვეთები: რომელ სტრიქონებს (ან სვეტებს) იკავებს ჯგუფი და გადადის თუ არა კიდეზე. */
const runs = (hit: boolean[]) => { const n = hit.length; if (hit.every(Boolean)) return [{ a: 0, b: n, from: false, to: false }]; const out: { a: number; b: number; from: boolean; to: boolean }[] = []; for (let i = 0; i < n; i++) if (hit[i] && !hit[i - 1]) { let e = i; while (e < n && hit[e]) e++; out.push({ a: i, b: e, from: false, to: false }); } if (out.length > 1) { out[0].from = true; out[out.length - 1].to = true; } return out; };
/** კარნოს რუკა: უჯრებზე დაჭერით ფუნქცია იცვლება, ხოლო ჯგუფები და უმარტივესი გამოსახულება თავიდან ითვლება. */
export function KMap() {
  const [n, setN] = useState(3), [f, setF] = useState<Cell[]>(presets[0].f), [shown, show] = useState(true), [pre, setPre] = useState(0), left = n >> 1, right = n - left, R = 2 ** left, C = 2 ** right, S = 54, at = (r: number, c: number) => (gray(r) << right) | gray(c);
  const best = minimize(f), ones = f.filter((x) => x === 1).length, plain = ones * n, text = (v: number, k: number) => v.toString(2).padStart(k, '0'), put = (g: Cell[]) => { setF(g); setPre(-1); };
  const same = (t: Term) => { const l = bitsOf(t.mask, n).flatMap((m, i) => (m ? [`${letters[i]} = ${(t.value >> (n - 1 - i)) & 1}`] : [])); return l.length ? `ჯგუფში ყველგან ${l.join(', ')}` : 'ყველა უჯრა ერთ ჯგუფშია, ამიტომ პასუხი ყოველთვის 1-ია'; };
  return (
    <Box label="კარნოს რუკა" note={pre >= 0 ? presets[pre].about : 'უჯრაზე დაჭერით მნიშვნელობა რიგრიგობით იცვლება: 0, 1 და X. ასო X ნიშნავს, რომ ეს შემთხვევა არასოდეს გვხვდება.'}>
      <div className="knobrow"><div className="field"><span>მაგალითი</span><div className="chips">{presets.map((p, i) => <button key={p.name} aria-pressed={i === pre} onClick={() => { setN(p.n); setF(p.f); setPre(i); }}>{p.name}</button>)}</div></div><div className="field"><span>შესავლების რაოდენობა</span><div className="chips">{[2, 3, 4].map((k) => <button key={k} aria-pressed={k === n} onClick={() => { setN(k); put(Array(2 ** k).fill(0)); }}>{k}</button>)}</div></div></div>
      <div className="kmap">
        <div className="kgrid" style={{ gridTemplateColumns: `52px repeat(${C}, ${S}px)`, gridTemplateRows: `34px repeat(${R}, ${S}px)` }}>
          <span className="corner">{letters.slice(0, left)} \ {letters.slice(left, n)}</span>{Array.from({ length: C }, (_, c) => <b key={c}>{text(gray(c), right)}</b>)}
          {Array.from({ length: R }, (_, r) => [<b key={`r${r}`}>{text(gray(r), left)}</b>, ...Array.from({ length: C }, (_, c) => { const m = at(r, c); return <button key={m} data-v={f[m]} aria-label={`${bitsOf(m, n).map((x, i) => `${letters[i]} = ${x}`).join(', ')}: ${f[m] === 2 ? 'X' : f[m]}`} onClick={() => put(f.map((x, i) => (i === m ? (((x + 1) % 3) as Cell) : x)))}>{f[m] === 2 ? 'X' : f[m]}</button>; })])}
          {shown && best.map((t, i) => { const rows = Array.from({ length: R }, (_, r) => Array.from({ length: C }, (_, c) => (at(r, c) & t.mask) === t.value).some(Boolean)), cols = Array.from({ length: C }, (_, c) => Array.from({ length: R }, (_, r) => (at(r, c) & t.mask) === t.value).some(Boolean)), d = 3 + (i % 4) * 4, line = `2.5px solid ${COLORS[i % 8]}`; return runs(rows).flatMap((y) => runs(cols).map((x) => <i key={`${i}-${y.a}-${x.a}`} style={{ left: 52 + x.a * S + (x.from ? 0 : d), top: 34 + y.a * S + (y.from ? 0 : d), width: (x.b - x.a) * S - (x.from ? 0 : d) - (x.to ? 0 : d), height: (y.b - y.a) * S - (y.from ? 0 : d) - (y.to ? 0 : d), borderTop: y.from ? 0 : line, borderBottom: y.to ? 0 : line, borderLeft: x.from ? 0 : line, borderRight: x.to ? 0 : line, borderRadius: `${y.from || x.from ? 0 : 12}px ${y.from || x.to ? 0 : 12}px ${y.to || x.to ? 0 : 12}px ${y.to || x.from ? 0 : 12}px`, background: `${COLORS[i % 8]}14` }} />)); })}
        </div>
        <div className="kside">
          {shown ? <><ul>{best.map((t, i) => <li key={i}><i style={{ background: COLORS[i % 8] }} /><F>{product(t, n)}</F><span>{same(t)}</span></li>)}</ul><p className="bitsum"><F>{`Y = ${sum(best, n)}`}</F></p><p className="fine">გამარტივებამდე: {ones} ნამრავლი, {plain} ასო. გამარტივების შემდეგ: {best.length} ნამრავლი, {literals(best)} ასო.</p></> : <p>ჯერ შენ თვითონ სცადე: ერთიანები უდიდეს მართკუთხედებად დააჯგუფე და გამოსახულება ფურცელზე დაწერე. შემდეგ პასუხი შეამოწმე.</p>}
          <button onClick={() => show(!shown)}>{shown ? 'ჯგუფების დამალვა' : 'ჯგუფების ჩვენება'}</button>
        </div>
      </div>
    </Box>
  );
}
