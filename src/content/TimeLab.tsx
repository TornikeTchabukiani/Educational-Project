import { useState } from 'react';
import { ink } from '../ui/Figure';
import { Box } from './LogicLab';

const bin = (n: number, k = 4) => n.toString(2).padStart(k, '0');
/** ციფრულ-ანალოგური გარდამქმნელი: ყოველი ბიტის წილი გამოსავალ ძაბვაში. */
export function DacLab() {
  const [n, set] = useState(10), [r2r, setKind] = useState(true), u = (5 * n) / 16, part = [8, 4, 2, 1], fill = [ink.plus, ink.orange, ink.yellow, ink.green], X = (i: number) => 470 - i * 120; let base = 0;
  return (
    <Box label="ციფრულ-ანალოგური გარდამქმნელი" note="ბიტს დააჭირე და შეიცვლება. სვეტის ფერი აჩვენებს, რამდენი ვოლტი დაამატა თითოეულმა ბიტმა.">
      <div className="chips"><button aria-pressed={r2r} onClick={() => setKind(true)}>R-2R კიბე</button><button aria-pressed={!r2r} onClick={() => setKind(false)}>აწონილი რეზისტორები</button></div>
      <svg className="latch wide" viewBox="0 0 640 250" role="img" aria-label={`შესავალზე ${bin(n)} წერია, გამოსავალზე ${u.toFixed(2)} V`}>
        <g fill="none" stroke="#1c2723" strokeWidth="2.4">
          <path d={`M40,70 H560`} />
          {part.map((_, i) => <g key={i}><path d={`M${X(i)},70 V88 M${X(i)},138 V168`} /><rect x={X(i) - 11} y="88" width="22" height="50" rx="3" fill="#fff" />{r2r && i < 3 && <rect x={X(i) - 86} y="59" width="52" height="22" rx="3" fill="#fff" />}</g>)}
          <path d="M40,70 V88 M40,138 V206 M28,206 H52 M33,212 H47" /><rect x="29" y="88" width="22" height="50" rx="3" fill="#fff" />
        </g>
        <g fontSize="15" fill="#4f5f59" textAnchor="middle">{part.map((_, i) => <g key={i}><text x={X(i) + 30} y="118">{r2r ? '2R' : ['R', '2R', '4R', '8R'][i]}</text>{r2r && i < 3 && <text x={X(i) - 60} y="50">R</text>}</g>)}<text x="70" y="118">{r2r ? '2R' : '8R'}</text></g>
        {part.map((b, i) => { const on = !!(n & b); return <g key={b} role="button" tabIndex={0} aria-pressed={on} aria-label={`D${3 - i}`} style={{ cursor: 'pointer' }} onClick={() => set(n ^ b)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); set(n ^ b); } }}><rect x={X(i) - 24} y="168" width="48" height="40" rx="8" fill={on ? fill[i] : '#dfe5e2'} stroke="#1c2723" strokeWidth="1.6" /><text x={X(i)} y="195" fontSize="22" fontWeight="700" textAnchor="middle" fill={on && i !== 2 ? '#fff' : '#1c2723'}>{on ? 1 : 0}</text><text x={X(i)} y="230" fontSize="15" textAnchor="middle" fill="#4f5f59">D{3 - i}</text></g>; })}
        <rect x="560" y="20" width="46" height="188" rx="5" fill="#eef3f0" stroke="#1c2723" strokeWidth="1.6" />
        {[...part].reverse().map((b) => { const i = part.indexOf(b); if (!(n & b)) return null; const h = (b / 16) * 188, y = 208 - base - h; base += h; return <rect key={b} x="561" y={y} width="44" height={h} fill={fill[i]} />; })}
        <text x="583" y="230" fontSize="15" textAnchor="middle" fill="#4f5f59">გამოსავალი</text>
      </svg>
      <p className="bitsum" role="status">{part.filter((b) => n & b).map((b) => `${((5 * b) / 16).toFixed(2)}`).join(' + ') || '0'} = <b>{u.toFixed(2)} V</b></p>
      <p>{r2r ? 'კიბეში მხოლოდ ორი ნომინალია, R და 2R. ყოველი საფეხური წინა ბიტის წვლილს ანახევრებს.' : 'ყოველ ბიტს საკუთარი ნომინალი აქვს. ოთხი ბიტისთვის უდიდესი რეზისტორი უმცირესზე რვაჯერ მეტია, ხოლო რვა ბიტისთვის უკვე 128-ჯერ.'}</p>
    </Box>
  );
}

const hidden = [11, 6, 13, 4, 9, 2, 14, 7];
/** თანდათანობითი გარდამქმნელის ალგორითმი: მოსწავლე თავად წყვეტს, დატოვოს თუ არა ბიტი. */
export function SarLab() {
  const [k, setK] = useState(0), [step, setStep] = useState(0), [code, setCode] = useState(0), [said, say] = useState(''), n = hidden[k % hidden.length], bit = 8 >> step, trial = code | bit, done = step === 4, more = trial <= n;
  const pick = (keep: boolean) => { if (keep !== more) { say(more ? 'დააკვირდი კომპარატორს: უცნობი ძაბვა მეტია, ამიტომ ეს ბიტი საჭიროა.' : 'დააკვირდი კომპარატორს: უცნობი ძაბვა ნაკლებია, ამიტომ ამ ბიტით საცდელი ძაბვა ზედმეტად დიდია.'); return; } say(''); setCode(keep ? trial : code); setStep(step + 1); };
  return (
    <Box label="იპოვე უცნობი ძაბვა" note="ყოველი ნაბიჯი დარჩენილ შუალედს ორად ყოფს. ასე მუშაობს გარდამქმნელების უმეტესობა მიკროკონტროლერებში.">
      <div className="bitrow">{[8, 4, 2, 1].map((b, i) => <div key={b}><small>{((5 * b) / 16).toFixed(2)} V</small><button disabled aria-pressed={i < step ? !!(code & b) : i === step}>{i < step ? (code & b ? 1 : 0) : i === step ? '1?' : '–'}</button></div>)}</div>
      {done ? <p role="status">უცნობი ძაბვა <b>{((5 * code) / 16).toFixed(2)} V</b>-სა და {((5 * (code + 1)) / 16).toFixed(2)} V-ს შორისაა, ხოლო მისი კოდი {bin(code)} = {code}. ოთხი შედარება საკმარისი აღმოჩნდა.</p>
        : <p role="status">საცდელი ძაბვა <b>{((5 * trial) / 16).toFixed(2)} V</b>-ია. კომპარატორი ამბობს, რომ უცნობი ძაბვა მასზე <b>{more ? 'მეტია' : 'ნაკლებია'}</b>. დავტოვოთ ეს ბიტი?</p>}
      {said && <p className="warn">{said}</p>}
      <div className="row">{done ? <button className="primary" onClick={() => { setK(k + 1); setStep(0); setCode(0); }}>სხვა ძაბვა</button> : <><button className="primary" onClick={() => pick(true)}>დავტოვოთ 1</button><button onClick={() => pick(false)}>შევცვალოთ 0-ით</button></>}</div>
    </Box>
  );
}

/** რვაუჯრედიანი მეხსიერება. */
export function MemLab() {
  const [cells, set] = useState([3, 12, 0, 7, 9, 0, 15, 1]), [at, setAt] = useState(2), [data, setData] = useState(5), [said, say] = useState('');
  return (
    <Box label="მეხსიერება: მისამართი და მონაცემი" note="მისამართით უჯრედს ვირჩევთ, ხოლო მონაცემი ის რიცხვია, რომელსაც უჯრედში ვწერთ.">
      <div className="states mem" role="group" aria-label="მისამართი">{cells.map((c, i) => <span key={i} data-now={i === at || undefined} data-in={i === at || undefined}><small>{bin(i, 3)}</small>{bin(c)}<small>{c}</small></span>)}</div>
      <div className="knobrow"><div className="field"><span>მისამართი: {at}</span><div className="chips">{cells.map((_, i) => <button key={i} aria-pressed={i === at} onClick={() => { setAt(i); say(''); }}>{i}</button>)}</div></div>
        <div className="field"><span>მონაცემი: {data}</span><div className="chips">{[8, 4, 2, 1].map((b) => <button key={b} aria-pressed={!!(data & b)} aria-label={`ბიტი ${b}`} onClick={() => setData(data ^ b)}>{data & b ? 1 : 0}</button>)}</div></div></div>
      <div className="row"><button className="primary" onClick={() => { set(cells.map((c, i) => (i === at ? data : c))); say(`უჯრედში ${at} ჩაიწერა ${data}. ძველი მნიშვნელობა, ${cells[at]}, დაიკარგა.`); }}>ჩაწერა</button><button onClick={() => { setData(cells[at]); say(`უჯრედიდან ${at} წავიკითხეთ ${cells[at]}. უჯრედში ის ისევ წერია.`); }}>წაკითხვა</button></div>
      <p role="status">{said || 'აირჩიე მისამართი, შეადგინე რიცხვი და ჩაწერე ის უჯრედში.'}</p>
    </Box>
  );
}

/** ოთხბიტიანი პროცესორის ბრძანებები: ოთხი ბიტი ბრძანებაა, ხოლო ოთხი რიცხვი ან მისამართი. */
export const OPS = ['LDA', 'ADD', 'SUB', 'OUT', 'JMP', 'JZ', 'HLT'] as const;
export type Op = (typeof OPS)[number];
const means: Record<Op, string> = { LDA: 'A-ში ჩაწერე', ADD: 'A-ს დაუმატე', SUB: 'A-ს გამოაკელი', OUT: 'A გამოიტანე ეკრანზე', JMP: 'გადადი მისამართზე', JZ: 'თუ A ნულია, გადადი მისამართზე', HLT: 'გაჩერდი' };
const bare = new Set<Op>(['OUT', 'HLT']);
export interface Line { op: Op; n: number }
export interface Cpu { pc: number; a: number; out: number[]; stop: boolean }
export const boot: Cpu = { pc: 0, a: 0, out: [], stop: false };
export function run(prog: Line[], s: Cpu): Cpu {
  if (s.stop) return s; const { op, n } = prog[s.pc] ?? { op: 'HLT', n: 0 }, go = (s.pc + 1) % 8;
  switch (op) {
    case 'LDA': return { ...s, a: n, pc: go };
    case 'ADD': return { ...s, a: (s.a + n) & 15, pc: go };
    case 'SUB': return { ...s, a: (s.a - n) & 15, pc: go };
    case 'OUT': return { ...s, out: [...s.out, s.a].slice(-10), pc: go };
    case 'JMP': return { ...s, pc: n & 7 };
    case 'JZ': return { ...s, pc: s.a === 0 ? n & 7 : go };
    default: return { ...s, stop: true };
  }
}
const L = (op: Op, n = 0): Line => ({ op, n });
export const programs: { name: string; list: Line[] }[] = [
  { name: 'თვლა სამ-სამად', list: [L('LDA', 0), L('OUT'), L('ADD', 3), L('JMP', 1), L('HLT'), L('HLT'), L('HLT'), L('HLT')] },
  { name: 'უკუთვლა ნულამდე', list: [L('LDA', 5), L('OUT'), L('JZ', 5), L('SUB', 1), L('JMP', 1), L('HLT'), L('HLT'), L('HLT')] },
  { name: 'ორი რიცხვის შეკრება', list: [L('LDA', 6), L('ADD', 7), L('OUT'), L('HLT'), L('HLT'), L('HLT'), L('HLT'), L('HLT')] },
];
export function CpuLab() {
  const [prog, setProg] = useState(programs[0].list), [s, set] = useState(boot), now = prog[s.pc], load = (l: Line[]) => { setProg(l); set(boot); }, edit = (i: number, c: Partial<Line>) => { setProg(prog.map((q, k) => (k === i ? { ...q, ...c } : q))); set(boot); }, code = (q: Line) => `${bin(OPS.indexOf(q.op) + 1)} ${bin(bare.has(q.op) ? 0 : q.n)}`;
  return (
    <Box label="მარტივი პროცესორი" note="ყოველი ნაბიჯი სამი ნაწილისგან შედგება: ბრძანების ამოკითხვა, მისი გაშიფვრა და შესრულება. პროგრამის ნებისმიერი სტრიქონი შეცვალე და ნახე, რა მოხდება.">
      <div className="chips">{programs.map((q) => <button key={q.name} aria-pressed={q.list === prog} onClick={() => load(q.list)}>{q.name}</button>)}</div>
      <div className="cpu">
        <table><thead><tr><th>მისამართი</th><th>მეხსიერებაში წერია</th><th>ბრძანება</th></tr></thead><tbody>{prog.map((q, i) => <tr key={i} data-now={(i === s.pc && !s.stop) || undefined}><td>{i}</td><td><code>{code(q)}</code></td><td><select aria-label={`ბრძანება ${i}`} value={q.op} onChange={(e) => edit(i, { op: e.target.value as Op })}>{OPS.map((o) => <option key={o}>{o}</option>)}</select>{!bare.has(q.op) && <select aria-label={`რიცხვი ${i}`} value={q.n} onChange={(e) => edit(i, { n: +e.target.value })}>{Array.from({ length: /^J/.test(q.op) ? 8 : 16 }, (_, k) => <option key={k}>{k}</option>)}</select>}</td></tr>)}</tbody></table>
        <dl><div><dt>ბრძანების მთვლელი</dt><dd>{s.pc}</dd></div><div><dt>რეგისტრი A</dt><dd>{bin(s.a)} = {s.a}</dd></div><div><dt>ეკრანი</dt><dd>{s.out.join(', ') || '–'}</dd></div></dl>
      </div>
      <p role="status">{s.stop ? 'პროცესორი გაჩერდა. თავიდან დასაწყებად „განულებას“ დააჭირე.' : <>შემდეგი ბრძანებაა <b>{now.op}{bare.has(now.op) ? '' : ` ${now.n}`}</b>: {means[now.op]}{bare.has(now.op) ? '' : ` ${now.n}`}.</>}</p>
      <div className="row"><button className="primary" disabled={s.stop} onClick={() => set(run(prog, s))}>ერთი ბრძანება</button><button disabled={s.stop} onClick={() => { let q = s; for (let i = 0; i < 12 && !q.stop; i++) q = run(prog, q); set(q); }}>12 ბრძანება</button><button onClick={() => set(boot)}>განულება</button></div>
    </Box>
  );
}
