import '@fontsource-variable/noto-sans-georgian';
import 'katex/dist/katex.min.css';
import './style.css';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { About } from './content/About';
import { BigScreen } from './ui/BigScreen';
import { Editor } from './edit/Editor';
import { Feedback } from './feedback/Feedback';
import { watch } from './feedback/trail';
import { usePhone } from './ui/device';
import { Home } from './ui/Home';
import { SiteMap } from './ui/SiteMap';
import { Lab } from './ui/Lab';
import { Projects } from './projects/Projects';
import { Reference } from './ui/Reference';
import { scrollKey } from './ui/LiveBoard';
import { Workshop } from './ui/Workshop';

/** მენიუ: სრული სახელი და მოკლე, ვიწრო ეკრანისთვის. */
const pages = { workshop: ['ელექტრული წრედების სახელოსნო', 'სახელოსნო'], lab: ['ფიზიკის ლაბორატორია', 'ლაბორატორია'], projects: ['პროექტები', 'პროექტები'], robotics: ['რობოტიკა', 'რობოტიკა'], reference: ['ცნობარი', 'ცნობარი'], map: ['საიტის რუკა', 'რუკა'], about: ['საიტის შესახებ', 'შესახებ'] } as const;
type Page = keyof typeof pages | 'home';
/** მისამართი: გვერდი, სტატია ან განყოფილება და სასწავლო გზა, რომლითაც მას კითხულობენ. */
function route(): [Page, string | undefined, string | undefined] { const [p, id, way] = location.hash.slice(1).split('/'); return [p in pages ? (p as Page) : 'home', id, way]; }

function App() {
  const [[page, id, way], go] = useState(route), phone = usePhone();
  useEffect(() => { document.title = page === 'home' ? 'გონიერი' : `${pages[page][0]} · გონიერი`; }, [page]);
  useEffect(() => { const f = () => {
      const next = route(); go(next);
      // სახელოსნოდან დაბრუნებისას სტატია იმავე ადგილას იხსნება
      const place = (history.state as { y?: number } | null)?.y ?? 0; // ბრაუზერის „უკან“ სტატიაში იმ ადგილას ბრუნდება, საიდანაც წავედით
      let y: string | null = null; const key = scrollKey(next[1] ?? '');
      try { y = sessionStorage.getItem(key); if (next[0] !== 'home') sessionStorage.removeItem(key); } catch { /* გაიხსნება თავიდან */ }
      requestAnimationFrame(() => scrollTo(0, next[0] === 'reference' || ((next[0] === 'projects' || next[0] === 'robotics') && next[1]) ? Number(y ?? place) : 0));
    }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  return (
    <>
      <header>
        <a className="brand" href="#home">გონიერი</a>
        <nav>{(Object.keys(pages) as (keyof typeof pages)[]).map((k) => <a key={k} href={`#${k}`} aria-label={pages[k][0]} aria-current={k === page ? 'page' : undefined}><span className="long">{pages[k][0]}</span><span className="short">{pages[k][1]}</span></a>)}</nav>
        <Feedback />
      </header>
      <div id="editbar" />
      {phone && (page === 'workshop' || page === 'lab') ? <main><BigScreen lab={page === 'lab'} /></main> : page === 'workshop' || page === 'lab' || ((page === 'projects' || page === 'robotics') && !phone) ? <main className="full">{page === 'lab' ? <Lab /> : page === 'projects' || page === 'robotics' ? <Projects key={page} id={id} sub={way} robotics={page === 'robotics'} /> : <Workshop />}</main> : page === 'home' ? <main className="full"><Home /></main> : <main>{page === 'map' ? <SiteMap /> : page === 'reference' ? <Reference id={id} way={way} /> : page === 'projects' || page === 'robotics' ? <Projects key={page} id={id} sub={way} robotics={page === 'robotics'} /> : <About />}</main>}
    </>
  );
}
watch();
createRoot(document.getElementById('root')!).render(<><App /><Editor /></>);
