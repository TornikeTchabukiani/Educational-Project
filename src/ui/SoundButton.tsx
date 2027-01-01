import { useImperativeHandle, useRef, useSyncExternalStore, type Ref } from 'react';
import { noteOf, sound } from './voice';

/** კადრი ბგერის ნიშნისთვის: სიძლიერე 0-დან 1-მდე და სიხშირე. */
export type Ring = (level: number, pitch: number) => void;
/** დინამიკის ხმის ჩართვა და გამორთვა. ტალღები ბგერის სიძლიერესა და სიხშირეს მიჰყვება, გამორთული ხმის დროსაც. */
export function SoundButton({ ref }: { ref?: Ref<Ring> }) {
  const on = useSyncExternalStore(sound.listen, () => sound.on), box = useRef<HTMLButtonElement>(null), text = useRef<HTMLSpanElement>(null), last = useRef(0);
  useImperativeHandle(ref, () => (level, pitch) => {
    const b = box.current, t = text.current, now = performance.now(); if (!b || !t) return; b.style.setProperty('--loud', level.toFixed(2)); b.toggleAttribute('data-live', level > 0.02);
    // ნოტებს შორის მოკლე პაუზაში წარწერა რჩება, რომ ღილაკი არ ციმციმებდეს
    if (now - last.current < (level > 0.02 ? 120 : 600) && level + pitch > 0) return; last.current = now; const f = Math.round(pitch), n = pitch ? noteOf(pitch) : undefined, s = level > 0.02 && f ? `${f} Hz${n ? `, ${n}` : ''}` : ''; if (t.textContent !== s) t.textContent = s;
  }, []);
  return <button ref={box} className="soundkey" aria-pressed={on} aria-label={on ? 'დინამიკის ხმის გამორთვა' : 'დინამიკის ხმის ჩართვა'} title={on ? 'ხმის გამორთვა' : 'ხმის ჩართვა'} onClick={() => sound.set(!on)}>
    <svg viewBox="0 0 34 24" width="34" height="24" aria-hidden="true"><path className="cone" d="M3 9h5l7-6v18l-7-6H3z" />{on ? <g className="waves"><path d="M19 8.5q3 3.5 0 7" /><path d="M23 5.5q6 6.5 0 13" /><path d="M27 2.5q9 9.5 0 19" /></g> : <path className="cross" d="M20 8l8 8M28 8l-8 8" />}</svg>
    <span>{on ? 'ხმა' : 'ხმა გამორთულია'}</span><span className="pitch" ref={text} />
  </button>;
}
