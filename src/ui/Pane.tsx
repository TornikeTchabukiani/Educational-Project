import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

/** სად ჩანს პანელი: თავის ადგილას, მოძრავ ფანჯარაში თუ ბრაუზერის ცალკე ფანჯარაში. */
export type Place = 'dock' | 'float' | 'window';

/** ბრაუზერის ცალკე ფანჯარა საიტის სტილებით. თუ ბრაუზერი ფანჯარას არ უშვებს, blocked გამოიძახება. */
export function useWindow(open: boolean, title: string, size: string, back: () => void, blocked: () => void): HTMLElement | undefined {
  const [host, setHost] = useState<HTMLElement>(), live = useRef({ back, blocked }); live.current = { back, blocked };
  useEffect(() => {
    if (!open) return;
    const w = window.open('', '', size); if (!w) { live.current.blocked(); return; }
    w.document.title = title; w.document.documentElement.lang = 'ka';
    for (const s of document.querySelectorAll('style, link[rel=stylesheet]')) w.document.head.append(w.document.importNode(s, true));
    const el = w.document.createElement('div'); el.className = 'popped'; w.document.body.append(el); setHost(el);
    const shut = () => live.current.back(), close = () => w.close();
    w.addEventListener('pagehide', shut); addEventListener('pagehide', close);
    return () => { w.removeEventListener('pagehide', shut); removeEventListener('pagehide', close); w.close(); setHost(undefined); };
  }, [open]);
  return host;
}

/** მოძრავი ან ცალკე ფანჯარა. პანელში ყოფნისას არაფერს ხატავს. */
export function Popped({ title, place, setPlace, size, at, className, children }: { title: string; place: Place; setPlace(p: Place): void; size: [number, number]; /** საწყისი ადგილი ეკრანზე. */ at?: [number, number]; className: string; children: ReactNode }) {
  const [w, h] = size, [pos, setPos] = useState({ x: at?.[0] ?? Math.max(20, innerWidth - w - 360), y: Math.max(10, at?.[1] ?? Math.min(120, innerHeight - h - 20)) }), box = useRef<HTMLElement>(null), grip = useRef<{ x: number; y: number }>(undefined);
  const host = useWindow(place === 'window', title, `width=${w},height=${h}`, () => setPlace('dock'), () => setPlace('float'));
  if (place === 'dock') return null;
  const head = <div className="ihead" onPointerDown={(e) => { if (place !== 'float' || (e.target as HTMLElement).closest('button')) return; e.currentTarget.setPointerCapture(e.pointerId); grip.current = { x: e.clientX - pos.x, y: e.clientY - pos.y }; }}
    onPointerMove={(e) => { if (grip.current) setPos({ x: Math.min(innerWidth - 80, Math.max(-200, e.clientX - grip.current.x)), y: Math.min(innerHeight - 50, Math.max(0, e.clientY - grip.current.y)) }); }} onPointerUp={() => { grip.current = undefined; }}>
    <h2>{title}</h2>{place === 'float' && <button onClick={() => setPlace('window')} title="ბრაუზერის ცალკე ფანჯარაში, მაგალითად მეორე მონიტორზე">ცალკე ფანჯარა</button>}<button onClick={() => setPlace('dock')}>დაბრუნება</button></div>;
  // დაჭერილი ფანჯარა სხვების ზემოთ ამოდის
  const front = () => { document.querySelectorAll('.floating.front').forEach((e) => e.classList.remove('front')); box.current?.classList.add('front'); };
  if (place === 'float') return createPortal(<section ref={box} onPointerDownCapture={front} className={`floating ${className}`} style={{ left: pos.x, top: pos.y, width: w, height: h }}>{head}{children}</section>, document.body);
  return host ? createPortal(<section className={className}>{head}{children}</section>, host) : null;
}
/** პანელის გატანის ღილაკი. */
export const PopButton = ({ onClick, title }: { onClick(): void; title: string }) => <button className="popbtn" title={title} aria-label={title} onClick={onClick}>⧉</button>;
