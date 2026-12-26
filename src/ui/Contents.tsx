import { useEffect, useRef, useState } from 'react';
import { visit } from './Learn';

interface Head { el: HTMLElement; text: string; /** ჩასმული ცდა სექციის შიგნით. */ sub: boolean }

/** სტატიის სარჩევი: სექციებს თავად სტატიიდან კრებს და მიმდინარეს მონიშნავს. ვიწრო ეკრანზე არ ჩანს. */
export function Contents({ id }: { id: string }) {
  const [heads, setHeads] = useState<Head[]>([]), [now, setNow] = useState(0), list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const found = [...document.querySelectorAll<HTMLElement>('article>h2,article>.analysis>h2,article>.livelab>h3')].map((el) => ({ el, text: el.textContent ?? '', sub: el.tagName === 'H3' })); setHeads(found);
    let wait = 0; const look = () => { wait = 0; const last = innerHeight + scrollY >= document.documentElement.scrollHeight - 4, n = found.filter((h) => h.el.getBoundingClientRect().top < 140).length - 1; setNow(last && scrollY > 0 ? found.length - 1 : n); };
    const f = () => { wait ||= requestAnimationFrame(look); }; look(); addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); return () => { cancelAnimationFrame(wait); removeEventListener('scroll', f); removeEventListener('resize', f); };
  }, [id]);
  // ხუთკუნჭულას ბმული სტატიის კონკრეტულ სექციას ხსნის
  useEffect(() => {
    const want = visit.head; visit.head = undefined; if (!want) return; const el = [...document.querySelectorAll<HTMLElement>('article h2,article h3,article summary,article .myth .no')].find((x) => x.textContent?.includes(want)); if (!el) return; el.closest('details')?.setAttribute('open', '');
    const show = () => scrollTo({ top: el.getBoundingClientRect().top + scrollY - 20 }), t = [60, 400].map((ms) => setTimeout(show, ms)); el.classList.add('found'); const off = setTimeout(() => el.classList.remove('found'), 3500); return () => { [...t, off].forEach(clearTimeout); };
  }, [id]);
  // გრძელ სარჩევში მიმდინარე სექცია ყოველთვის უნდა ჩანდეს
  useEffect(() => { const box = list.current, li = box?.children[now] as HTMLElement | undefined; if (!box) return; if (!li) { box.scrollTop = 0; return; } if (li.offsetTop < box.scrollTop + 30 || li.offsetTop + li.offsetHeight > box.scrollTop + box.clientHeight - 30) box.scrollTop = li.offsetTop - box.clientHeight / 2; }, [now, heads]);
  const go = (el: HTMLElement) => { scrollTo({ top: el.getBoundingClientRect().top + scrollY - 20, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  return (
    <nav className="contents" aria-label="სტატიის სარჩევი">
      <b>სტატიის სარჩევი</b>
      <ol ref={list}>{heads.map((h, i) => <li key={i} className={h.sub ? 'sub' : undefined}><button aria-current={i === now ? 'location' : undefined} onClick={() => go(h.el)}>{h.text}</button></li>)}</ol>
    </nav>
  );
}
