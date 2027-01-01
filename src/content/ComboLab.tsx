import { useState } from 'react';
import { digits, SEGMENTS, segmentShapes } from '../model/segments';
import { Box, tasks } from './LogicLab';
import { type Bit, signed } from './logic';

const twin: Record<string, number> = { abcdefg: 8, acdefg: 6, abcdfg: 9, abcf: 7 };
/** რომელ ციფრს ჰგავს ანთებული სეგმენტები; 6, 7 და 9 ორნაირად იწერება. */
export const readDigit = (on: string) => { const k = digits.indexOf(on); return k >= 0 ? k : twin[on]; };
export const segmentCode = (on: string) => SEGMENTS.reduce((s, q, i) => s | (on.includes(q === 'dp' ? '.' : q) ? 1 << i : 0), 0);
const shapes = segmentShapes(74, 60, 14);
/** ინდიკატორი, რომლის სეგმენტებსაც მოსწავლე თავად რთავს. */
export function SegLab() {
  const [on, set] = useState('bc'), code = segmentCode(on), bin = code.toString(2).padStart(8, '0'), n = readDigit(on.replace('.', '')), flip = (s: string) => set(on.includes(s) ? on.replace(s, '') : [...'abcdefg.'].filter((q) => q === s || on.includes(q)).join('')), pts = (l: [number, number][]) => l.map(([x, y]) => `${(x + 62).toFixed(1)},${(80 - y).toFixed(1)}`).join(' ');
  return (
    <Box label="შვიდსეგმენტიანი ინდიკატორი" note="სეგმენტს დააჭირე და აინთება ან ჩაქრება. ქვემოთ რვა ბიტი წერია, რომლებითაც მიკროკონტროლერი ამ სურათს მიიღებდა: უფროსი ბიტი წერტილია, ხოლო უმცროსი a სეგმენტი.">
      <div className="seglab">
        <svg viewBox="0 0 132 160" role="group" aria-label="სეგმენტები">
          <rect x="1" y="1" width="130" height="158" rx="9" fill="#262c30" />
          {[...'abcdefg'].map((s) => { const l = shapes.bars[s], cx = l.reduce((a, q) => a + q[0], 0) / l.length, cy = l.reduce((a, q) => a + q[1], 0) / l.length; return <g key={s} role="button" tabIndex={0} aria-pressed={on.includes(s)} aria-label={`${s} სეგმენტი`} onClick={() => flip(s)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(s); } }}><polygon points={pts(l)} fill={on.includes(s) ? '#ff5a3c' : '#4d565b'} stroke="#262c30" /><text x={cx + 62} y={84 - cy}>{s}</text></g>; })}
          <g role="button" tabIndex={0} aria-pressed={on.includes('.')} aria-label="წერტილი" onClick={() => flip('.')} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip('.'); } }}><circle cx={shapes.dot[0] + 64} cy={80 - shapes.dot[1]} r="7" fill={on.includes('.') ? '#ff5a3c' : '#4d565b'} /></g>
        </svg>
        <div><p className="bitsum" role="status">{n === undefined ? (on.replace('.', '') ? 'ასეთი ციფრი არ არსებობს.' : 'ინდიკატორი ჩამქრალია.') : <>ეს ციფრი <b>{n}</b>-ია.</>}</p><dl className="bitout"><div><dt>ჩართული სეგმენტები</dt><dd>{on.replace('.', '').length ? [...on.replace('.', '')].join(', ') : 'არცერთი'}</dd></div><div><dt>რვა ბიტი</dt><dd>{bin.slice(0, 4)} {bin.slice(4)}</dd></div><div><dt>თექვსმეტობითი</dt><dd>{code.toString(16).toUpperCase().padStart(2, '0')}</dd></div></dl></div>
      </div>
      <div className="chips">{digits.map((d, i) => <button key={i} aria-pressed={on.replace('.', '') === d} aria-label={`ციფრი ${i}`} onClick={() => set(d)}>{i}</button>)}<button onClick={() => set('')}>ჩაქრობა</button></div>
    </Box>
  );
}

/** პრიორიტეტული შიფრატორი: დაჭერილი ღილაკებიდან უდიდესი ნომერი. */
export function KeyLab() {
  const [v, set] = useState(0b00100100), n = v ? 31 - Math.clz32(v) : 0, down = Array.from({ length: 8 }, (_, i) => i).filter((i) => (v >> i) & 1);
  return (
    <Box label="პრიორიტეტული შიფრატორი" note="ღილაკს თუ დააჭერ, დაჭერილი დარჩება. მეორედ დააჭირე და აეშვება. სცადე რამდენიმე ღილაკი ერთდროულად.">
      <div className="bitrow">{Array.from({ length: 8 }, (_, k) => 7 - k).map((i) => <div key={i}><small>{i}</small><button aria-pressed={!!((v >> i) & 1)} aria-label={`ღილაკი ${i}`} onClick={() => set(v ^ (1 << i))}>{(v >> i) & 1 ? '●' : '○'}</button></div>)}</div>
      <dl className="bitout"><div><dt>გამოსავალზე ჩაწერილი რიცხვი</dt><dd>{n.toString(2).padStart(3, '0')} = {n}</dd></div><div><dt>არის თუ არა ღილაკი დაჭერილი</dt><dd>{v ? 'კი' : 'არა'}</dd></div></dl>
      <p role="status">{!v ? 'არცერთი ღილაკი არ არის დაჭერილი. რიცხვი მაინც 000-ია, ამიტომ მიკროსქემას ცალკე ფეხი სჭირდება, რომელიც ამ შემთხვევას ნულოვანი ღილაკისგან განასხვავებს.' : down.length > 1 ? `დაჭერილია ${down.join(', ')}. შიფრატორი უდიდეს ნომერს ირჩევს, ამიტომ გამოსავალზე ${n} წერია.` : `დაჭერილია მხოლოდ ${n}.`}</p>
    </Box>
  );
}

const three = tasks.filter((t) => t.n === 3);
/** მოსწავლე მულტიპლექსორის რვა შესავალს ცხრილის მიხედვით პლიუსთან ან მინუსთან აერთებს. */
export function MuxLab() {
  const [k, setK] = useState(0), [d, setD] = useState<Bit[]>(Array(8).fill(0)), [checked, check] = useState(false), t = three[k], right = Array.from({ length: 8 }, (_, i) => t.f((i & 1) as Bit, ((i >> 1) & 1) as Bit, (i >> 2) as Bit)), wrong = right.filter((r, i) => r !== d[i]).length;
  return (
    <Box label="ცხრილი მულტიპლექსორში">
      <div className="chips">{three.map((x, i) => <button key={x.name} aria-pressed={i === k} onClick={() => { setK(i); setD(Array(8).fill(0)); check(false); }}>{x.name}</button>)}</div>
      <p>{t.ask} ყოველი D შესავალი პლიუსს (1) ან მინუსს (0) ისე შეუერთე, რომ მულტიპლექსორმა ეს პირობა შეასრულოს.</p>
      <div className="scroll"><table className="tight truth"><thead><tr><th>C</th><th>B</th><th>A</th><th>შესავალი</th><th>შეერთება</th></tr></thead><tbody>{right.map((r, i) => <tr key={i}><td>{i >> 2}</td><td>{(i >> 1) & 1}</td><td>{i & 1}</td><td>D{i}</td><td><button className="cellbit" data-is={checked ? (d[i] === r ? 'ok' : 'no') : undefined} aria-label={`D${i}`} onClick={() => { check(false); setD(d.map((x, j) => (j === i ? ((1 - x) as Bit) : x))); }}>{d[i]}</button></td></tr>)}</tbody></table></div>
      <div className="row"><button className="primary" onClick={() => check(true)}>შემოწმება</button><button onClick={() => { setD(right as Bit[]); check(true); }}>პასუხის ჩვენება</button></div>
      <p role="status">{!checked ? 'სვეტები შებრუნებული რიგითაა დალაგებული, რადგან მიკროსქემაზე უფროსი ბიტი C-ა.' : wrong ? `${wrong} შესავალი არასწორადაა შეერთებული.` : 'წრედი მზადაა: ერთმა მიკროსქემამ მთელი ცხრილი შეასრულა.'}</p>
    </Box>
  );
}

/** ოთხბიტიანი შეკრება და გამოკლება: გამოკლებისას B-ს ბიტები ბრუნდება და უმცროს თანრიგს 1 ემატება. */
export const addsub = (a: number, b: number, sub: boolean) => { const y = sub ? ~b & 15 : b, s: number[] = [], c = [sub ? 1 : 0]; for (let i = 0; i < 4; i++) { const q = ((a >> i) & 1) + ((y >> i) & 1) + c[i]; s.push(q & 1); c.push(q >> 1); } return { y, c, s: s.reduce((m, q, i) => m | (q << i), 0) }; };
export function AddSubLab() {
  const [a, setA] = useState(7), [b, setB] = useState(5), [sub, setSub] = useState(true), r = addsub(a, b, sub), cells = (v: number) => [3, 2, 1, 0].map((i) => (v >> i) & 1), edit = (name: string, v: number, set: (x: number) => void) => <tr><th>{name}</th><td />{cells(v).map((x, i) => <td key={i}><button className="cellbit" aria-label={`${name}, წონა ${8 >> i}`} onClick={() => set(v ^ (8 >> i))}>{x}</button></td>)}<td>{v}</td></tr>;
  return (
    <Box label="შეკრება და გამოკლება ერთი შემკრებით" note="A და B რიცხვები რომ შეცვალო, მათ ბიტებს დააჭირე.">
      <div className="chips"><button aria-pressed={!sub} onClick={() => setSub(false)}>A + B</button><button aria-pressed={sub} onClick={() => setSub(true)}>A − B</button></div>
      <div className="scroll"><table className="tight truth"><thead><tr><th>წონა</th><th>16</th><th>8</th><th>4</th><th>2</th><th>1</th><th>ათობითი</th></tr></thead><tbody>
        {edit('A', a, setA)}{edit('B', b, setB)}
        <tr><th>შემკრებში შესული B</th><td />{cells(r.y).map((x, i) => <td key={i}>{x}</td>)}<td>{sub ? 'შებრუნებული' : 'უცვლელი'}</td></tr>
        <tr><th>გადატანა</th><td>{r.c[4]}</td>{[3, 2, 1, 0].map((i) => <td key={i}>{r.c[i]}</td>)}<td /></tr>
        <tr><th>შედეგი</th><td />{cells(r.s).map((x, i) => <td key={i}><b>{x}</b></td>)}<td><b>{sub ? (r.c[4] ? r.s : `−${16 - r.s}`) : r.s + 16 * r.c[4]}</b></td></tr>
      </tbody></table></div>
      <p role="status">{!sub ? (r.c[4] ? 'ჯამი ოთხ ბიტში აღარ ეტევა, ამიტომ 16-ის წონის თანრიგში ერთიანი გადავიდა.' : 'ჯამი ოთხ ბიტში ეტევა.') : a === b ? 'გადატანა 1-ია და შედეგის ყველა ბიტი 0: რიცხვები ტოლია.' : r.c[4] ? 'ბოლო გადატანა 1-ია, ამიტომ A მეტია B-ზე და შედეგი დადებითია.' : `ბოლო გადატანა 0-ია, ამიტომ A ნაკლებია B-ზე. ბიტები უარყოფით რიცხვს დამატებით კოდში აღნიშნავს${r.s > 7 ? `: ${String(signed(r.s | 240)).replace('-', '−')}` : ''}.`}</p>
    </Box>
  );
}
