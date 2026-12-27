import katex from 'katex';
export const F = ({ children, block }: { children: string; block?: boolean }) =>
  <span className={block ? 'formula' : ''} dangerouslySetInnerHTML={{ __html: katex.renderToString(children, { displayMode: block, output: 'html' }) }} />;
/** ჩვეულებრივ ტექსტში ვექტორის ასოს (მაგალითად, „B⃗“) თავზე ისარს ვადებთ. შრიფტზე ვერ დავეყრდნობით, რადგან U+20D7 ბევრში არ არის. */
export const arrows = (text: string) => (text.includes('\u20d7') ? text.split(/(\p{L}\u20d7)/u).map((t, i) => (i % 2 ? <span key={i} className="vec">{t[0]}</span> : t)) : text);
/** შეხსენება იმ სტატიებში, სადაც ვექტორსა და მის მოდულს ერთი ასოთი აღვნიშნავთ. */
export const Arrow = () => <p className="fine"><F>{'\\vec{F}'}</F> ვექტორს აღნიშნავს, რომელსაც სიდიდეც აქვს და მიმართულებაც, ხოლო იმავე ასოთი ისრის გარეშე, <F>F</F>, მხოლოდ მის სიდიდეს, ანუ მოდულს ვწერთ. ეს წესი ყველა ვექტორულ სიდიდეს ეხება.</p>;
