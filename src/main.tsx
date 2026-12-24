import '@fontsource-variable/noto-sans-georgian';
import 'katex/dist/katex.min.css';
import './style.css';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { About } from './content/About';
import type { Level } from './model/types';
import { Reference } from './ui/Reference';
import { store, useStore } from './ui/store';
import { Workshop } from './ui/Workshop';

const pages = { workshop: 'სახელოსნო', reference: 'ცნობარი', about: 'საიტის შესახებ' } as const;
type Page = keyof typeof pages;
const levels: [Level, string][] = [['child', 'ბავშვი'], ['hobby', 'მოყვარული'], ['pro', 'პროფესიონალი']];
function route(): [Page, string | undefined] { const [p, id] = location.hash.slice(1).split('/'); return [p in pages ? (p as Page) : 'workshop', id]; }

function App() {
  const [[page, id], go] = useState(route), { level } = useStore();
  useEffect(() => { const f = () => { go(route()); scrollTo(0, 0); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return (
    <>
      <header>
        <a className="brand" href="#workshop">წრედების სიმულატორი</a>
        <nav>{(Object.keys(pages) as Page[]).map((k) => <a key={k} href={`#${k}`} aria-current={k === page ? 'page' : undefined}>{pages[k]}</a>)}</nav>
        <label className="level"><span>დონე</span><select value={level} onChange={(e) => store.level(e.target.value as Level)}>{levels.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>
      </header>
      {page === 'workshop' ? <main className="full"><Workshop /></main> : <main>{page === 'reference' ? <Reference id={id} /> : <About />}</main>}
    </>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
