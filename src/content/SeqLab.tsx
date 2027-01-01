import { useState } from 'react';
import { ink } from '../ui/Figure';
import { Box } from './LogicLab';

const hot = (on: unknown) => (on ? ink.plus : ink.minus);
/** ორი „და-არა“ ელემენტისგან შედგენილი ლაჩის შემდეგი მდგომარეობა. შესავლები დაბალი დონით მუშაობს. */
export const latchNext = (s: number, r: number, q: number): [number, number] => (!s && !r ? [1, 1] : !s ? [1, 0] : !r ? [0, 1] : [q, 1 - q]);
const Nand = ({ y }: { y: number }) => <g fill="#fff" stroke="#1c2723" strokeWidth="2.6"><path d={`M210,${y} h38 a32,32 0 0 1 0,64 h-38 z`} /><circle cx="287" cy={y + 32} r="6.5" /></g>;
export function LatchLab() {
  const [down, set] = useState({ s: false, r: false }), [q, setQ] = useState(0), S = down.s ? 0 : 1, R = down.r ? 0 : 1, [Q, N] = latchNext(S, R, q);
  const flip = (k: 's' | 'r') => { const next = { ...down, [k]: !down[k] }, a = latchNext(next.s ? 0 : 1, next.r ? 0 : 1, Q); setQ(a[0]); set(next); };
  const row = !S && !R ? 3 : !S ? 0 : !R ? 1 : 2, W = (on: number, d: string) => <path d={d} fill="none" stroke={hot(on)} strokeWidth="3.4" strokeLinejoin="round" />;
  return (
    <Box label="RS ლაჩი" note="ღილაკს თუ დააჭერ, დაჭერილი დარჩება. მეორედ დააჭირე და აეშვება. წითელ სადენზე 1-ია, ხოლო ლურჯზე 0.">
      <svg className="latch" viewBox="0 0 520 250" role="img" aria-label={`S̅ = ${S}, R̅ = ${R}, Q = ${Q}, Q̅ = ${N}`}>
        {W(S, 'M70,42 H210')}{W(R, 'M70,208 H210')}{W(Q, 'M294,58 H440')}{W(N, 'M294,192 H440')}{W(Q, 'M340,58 V104 L176,146 V176 H210')}{W(N, 'M340,192 V146 L176,104 V74 H210')}
        <circle cx="340" cy="58" r="5" fill={hot(Q)} /><circle cx="340" cy="192" r="5" fill={hot(N)} /><Nand y={26} /><Nand y={160} />
        {([['S̅', S, 46, 48], ['R̅', R, 46, 214], ['Q', Q, 480, 64], ['Q̅', N, 480, 198]] as const).map(([t, v, x, y]) => <g key={t} fontSize="19" fontWeight="700" textAnchor="middle"><text x={x} y={y - 24} fill="#1c2723">{t}</text><circle cx={x} cy={y - 6} r="15" fill={v ? ink.plus : '#d5dcd9'} /><text x={x} y={y + 1} fill={v ? '#fff' : '#5b6863'}>{v}</text></g>)}
      </svg>
      <div className="chips"><button aria-pressed={down.s} onClick={() => flip('s')}>S ღილაკი: {down.s ? 'დაჭერილია' : 'აშვებულია'}</button><button aria-pressed={down.r} onClick={() => flip('r')}>R ღილაკი: {down.r ? 'დაჭერილია' : 'აშვებულია'}</button></div>
      <div className="scroll"><table className="tight truth"><thead><tr><th>S̅</th><th>R̅</th><th>Q</th><th>რა ხდება</th></tr></thead><tbody>{[[0, 1, 1, 'იწერება 1'], [1, 0, 0, 'იწერება 0'], [1, 1, 'Q', 'ინახება ბოლო მნიშვნელობა'], [0, 0, 1, 'აკრძალულია: ორივე გამოსავალზე 1-ია']].map((l, i) => <tr key={i} data-now={i === row || undefined}>{l.map((c, k) => <td key={k}>{c}</td>)}</tr>)}</tbody></table></div>
    </Box>
  );
}

/** მთვლელის დაბრუნება ნულზე: სინქრონული განულება ბოლო რიცხვზე ირთვება, ხოლო ასინქრონული მის შემდეგ. */
export const detect = (n: number, sync: boolean) => (sync ? n - 1 : n);
export function ModLab() {
  const [n, setN] = useState(6), [sync, setSync] = useState(true), [k, setK] = useState(0), d = detect(n, sync), pins = ['QA', 'QB', 'QC', 'QD'].filter((_, i) => (d >> i) & 1), pick = (x: number) => { setN(x); setK(0); };
  return (
    <Box label="თვლა ნებისმიერ რიცხვამდე" note="მწვანე უჯრები მთვლელის მდგომარეობებია, ხოლო ყვითელი ის რიცხვია, რომელსაც ლოგიკური ელემენტი ამოიცნობს.">
      <div className="knobrow"><div className="field"><span>რამდენი მდგომარეობა გვინდა</span><div className="chips">{[3, 5, 6, 10, 12].map((x) => <button key={x} aria-pressed={x === n} onClick={() => pick(x)}>{x}</button>)}</div></div><div className="field"><span>განულება</span><div className="chips"><button aria-pressed={sync} onClick={() => { setSync(true); setK(0); }}>სინქრონული (163)</button><button aria-pressed={!sync} onClick={() => { setSync(false); setK(0); }}>ასინქრონული (161, 393)</button></div></div></div>
      <div className="states">{Array.from({ length: 16 }, (_, i) => <span key={i} data-in={i < n || undefined} data-hit={i === d || undefined} data-now={i === k || undefined}>{i}<small>{i.toString(2).padStart(4, '0')}</small></span>)}</div>
      <div className="row"><button className="primary" onClick={() => setK((k + 1) % n)}>ერთი იმპულსი</button></div>
      <p role="status">მთვლელზე წერია <b>{k}</b>. {k === n - 1 ? (sync ? `ელემენტმა ${d} ამოიცნო და განულების ფეხზე 0 გააჩინა. შემდეგი იმპულსი მთვლელს ნულზე დააბრუნებს.` : `შემდეგ იმპულსზე ${n} რამდენიმე ნანოწამით გაჩნდება და მთვლელი მაშინვე განულდება.`) : `„და-არა“ ელემენტის ${pins.length > 1 ? 'შესავლებს' : 'შესავალს'} ${pins.join(' და ')} ${pins.length > 1 ? 'გამოსავლები' : 'გამოსავალი'} უერთდება, რადგან ${d} ორობითად ${d.toString(2).padStart(4, '0')}-ია.`}</p>
    </Box>
  );
}

/** შუქნიშნის მდგომარეობები: 0 მწვანე, 1 ყვითელი, 2 წითელი, 3 წითელი და ყვითელი. */
export const lights = [{ name: 'მწვანე', on: [0, 0, 1] }, { name: 'ყვითელი', on: [0, 1, 0] }, { name: 'წითელი', on: [1, 0, 0] }, { name: 'წითელი და ყვითელი', on: [1, 1, 0] }];
export const nextLight = (s: number, wait: boolean) => (s === 0 && !wait ? 0 : (s + 1) % 4);
const place = [[250, 96], [420, 180], [250, 264], [80, 180]];
export function TrafficLab() {
  const [s, set] = useState(0), [wait, press] = useState(false), [log, setLog] = useState([0]), go = () => { const n = nextLight(s, wait); set(n); setLog([...log, n].slice(-9)); }, next = nextLight(s, wait);
  const arrow = (a: number) => { const [x, y] = place[a], [X, Y] = place[(a + 1) % 4], l = Math.hypot(X - x, Y - y), u = [(X - x) / l, (Y - y) / l]; return `M${x + u[0] * 60},${y + u[1] * 46} L${X - u[0] * 64},${Y - u[1] * 48}`; };
  return (
    <Box label="შუქნიშანი" note="მდგომარეობას ტაქტური იმპულსი ცვლის. მწვანე მდგომარეობიდან შუქნიშანი მხოლოდ მაშინ გადადის, თუ ღილაკი დაჭერილია.">
      <div className="traffic">
        <svg viewBox="0 0 500 312" role="img" aria-label={`ახლა ანთია ${lights[s].name}`}>
          <defs><marker id="fsma" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#5b6863" /></marker></defs>
          {[0, 1, 2, 3].map((a) => <path key={a} d={arrow(a)} stroke={next !== s && a === s ? ink.green : '#5b6863'} strokeWidth={next !== s && a === s ? 4 : 2.4} fill="none" markerEnd="url(#fsma)" />)}
          <path d="M226,60 C206,6 294,6 276,56" stroke={s === 0 && !wait ? ink.green : '#5b6863'} strokeWidth={s === 0 && !wait ? 4 : 2.4} fill="none" markerEnd="url(#fsma)" /><text x="290" y="26" fontSize="14" fill="#5b6863">ღილაკი აშვებულია</text><text x="402" y="118" fontSize="14" fill="#5b6863" textAnchor="middle">ღილაკი დაჭერილია</text>
          {place.map(([x, y], i) => <g key={i}><ellipse cx={x} cy={y} rx="56" ry="38" fill={i === s ? '#dcefe6' : '#fff'} stroke={i === s ? ink.green : '#5b6863'} strokeWidth={i === s ? 4 : 2} />{lights[i].on.map((o, k) => <circle key={k} cx={x + (k - 1) * 21} cy={y - 9} r="8.5" fill={o ? ['#e2382d', '#f0b41c', '#2fa35a'][k] : '#dfe5e2'} />)}<text x={x} y={y + 21} fontSize="16" fontWeight="700" textAnchor="middle" fill="#1c2723">{i >> 1}{i & 1}</text></g>)}
        </svg>
        <div className="lamps" aria-hidden>{lights[s].on.map((o, k) => <i key={k} data-on={o || undefined} style={{ ['--c' as string]: ['#ff4438', '#ffc52e', '#37d072'][k] }} />)}</div>
      </div>
      <div className="row"><button className="primary" onClick={go}>ერთი იმპულსი</button><button aria-pressed={wait} onClick={() => press(!wait)}>ფეხით მოსიარულის ღილაკი: {wait ? 'დაჭერილია' : 'აშვებულია'}</button></div>
      <p role="status">ახლა ანთია: <b>{lights[s].name}</b>. {next === s ? 'ღილაკს ჯერ არავინ აჭერს, ამიტომ იმპულსი ვერაფერს შეცვლის.' : `შემდეგ იმპულსზე აინთება: ${lights[next].name}.`} გავლილი მდგომარეობები: {log.map((x) => `${x >> 1}${x & 1}`).join(' → ')}</p>
    </Box>
  );
}
