import '@fontsource-variable/noto-sans-georgian';
import 'katex/dist/katex.min.css';
import './style.css';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { About } from './content/About';
import { Reference } from './ui/Reference';
import { scrollKey } from './ui/LiveBoard';
import { Workshop } from './ui/Workshop';

const pages = { workshop: 'სახელოსნო', reference: 'ცნობარი', about: 'საიტის შესახებ' } as const;
type Page = keyof typeof pages;
function route(): [Page, string | undefined] { const [p, id] = location.hash.slice(1).split('/'); return [p in pages ? (p as Page) : 'workshop', id]; }

function App() {
  const [[page, id], go] = useState(route);
  useEffect(() => { const f = () => {
      const next = route(); go(next);
      // სახელოსნოდან დაბრუნებისას სტატია იმავე ადგილას იხსნება
      let y: string | null = null; const key = scrollKey(next[1] ?? '');
      try { y = sessionStorage.getItem(key); if (next[0] === 'reference') sessionStorage.removeItem(key); } catch { /* გაიხსნება თავიდან */ }
      requestAnimationFrame(() => scrollTo(0, next[0] === 'reference' ? Number(y ?? 0) : 0));
    }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return (
    <>
      <header>
        <a className="brand" href="#workshop">წრედების სიმულატორი</a>
        <nav>{(Object.keys(pages) as Page[]).map((k) => <a key={k} href={`#${k}`} aria-current={k === page ? 'page' : undefined}>{pages[k]}</a>)}</nav>
      </header>
      {page === 'workshop' ? <main className="full"><Workshop /></main> : <main>{page === 'reference' ? <Reference id={id} /> : <About />}</main>}
    </>
  );
}
createRoot(document.getElementById('root')!).render(<App />);
