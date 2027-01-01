import type { ReactNode } from 'react';
import { LiveBoard } from '../ui/LiveBoard';
import { circuits, type CircuitId } from './circuits';
import { titles } from './titles';

/** სტატიაში ჩასმული პროგრამა დაფის გარეშე: კოდი, გაშვების ღილაკი და სერიალური კავშირი. of: რომელ სტატიას ეკუთვნის, circuit: რომელ წრედში მუშაობს (თუ არ წერია, მხოლოდ Nano დგას). */
export const Prog = ({ id, of, circuit = 'mcu', lit, still, mate }: { mate?: string; /** ღილაკი და სახელური პროგრამას არ სჭირდება. */ still?: boolean; id: string; of: string; circuit?: CircuitId; /** წრედის შუქდიოდებიც ჩანს. */ lit?: boolean }) => <LiveBoard bare lit={lit} still={still} mate={mate} program={id} initial={circuits[circuit]} sheet={circuit === 'mcu' ? of : circuit} origin={{ id: of, title: titles[of] }} />;
/** წრედი დაფასთან ერთად, რომლის Nano-ში ეს პროგრამა წერია. */
export const ProgBoard = ({ id, of, circuit, mate }: { mate?: string; id: string; of: string; circuit: CircuitId }) => <LiveBoard mate={mate} program={id} initial={circuits[circuit]} sheet={circuit === 'mcu' ? of : circuit} origin={{ id: of, title: titles[of] }} />;

const WORDS: [RegExp, string][] = [[/^\/\/.*/, 'c'], [/^"[^"]*"|^'[^']*'/, 's'], [/^(if|else|while|for|return|const|break)\b/, 'k'], [/^(void|int|long|float|double|byte|char|bool|unsigned|String)\b/, 't'], [/^[A-Za-z_]\w*(?=\()/, 'f'], [/^\d[\w.]*/, 'n'], [/^[A-Za-z_]\w*/, ''], [/^[^\w"'/]+|^./, '']];
const paint = (line: string): ReactNode[] => { const out: ReactNode[] = []; for (let s = line, k = 0; s; k++) { const [r, c] = WORDS.find(([q]) => q.test(s))!, w = r.exec(s)![0]; out.push(c ? <span key={k} className={c}>{w}</span> : w); s = s.slice(w.length); } return out; };
/** კოდის მოკლე ნაწყვეტი, რომელიც მხოლოდ იკითხება. */
export const Snip = ({ lines }: { lines: string[] }) => <pre className="snippet">{lines.map((l, i) => <div key={i}>{l ? paint(l) : ' '}</div>)}</pre>;
