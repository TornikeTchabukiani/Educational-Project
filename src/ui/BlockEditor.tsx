import { useEffect, useRef, useState } from 'react';
import type { Clash } from '../blocks/clash';
import type { Hooks, Lines, mount, Mounted } from '../blocks/mount';

type Kit = { mount: typeof mount };
/** ბლოკების ბიბლიოთეკა ცალკე ფაილია. ბრაუზერის ცალკე ფანჯარაში ის თავიდან იტვირთება, რადგან მხოლოდ თავის გვერდთან მუშაობს. */
const load = (w: Window) => new Promise<Kit>((done, fail) => {
  const g = w as unknown as { gonieriBlocks?: Kit }; if (g.gonieriBlocks) return done(g.gonieriBlocks);
  const s = w.document.createElement('script'); s.src = new URL('blocks.js', document.baseURI).href; s.onload = () => (g.gonieriBlocks ? done(g.gonieriBlocks) : fail(new Error('blocks'))); s.onerror = () => { s.remove(); fail(new Error('blocks')); }; w.document.head.append(s);
});
/** ბლოკების რედაქტორი. blocks გარედანაც იცვლება: მაგალითად, როცა მოსწავლე ნიმუშს ირჩევს. */
export function BlockEditor({ id, blocks, onChange, onPick }: { id: string; blocks: object; onChange: Hooks['onChange']; onPick: Hooks['onPick'] }) {
  const host = useRef<HTMLDivElement>(null), live = useRef({ onChange, onPick }), kit = useRef<Mounted>(undefined), mine = useRef<object>(blocks), [state, setState] = useState<'wait' | 'ready' | 'fail'>('wait'), [clash, setClash] = useState<Clash[]>([]), [seen, setSeen] = useState(0); live.current = { onChange, onPick };
  useEffect(() => {
    let gone = false; const el = host.current!; setState('wait'); mine.current = blocks;
    load(el.ownerDocument.defaultView!).then((k) => {
      if (gone) return; const first = mine.current;
      kit.current = k.mount(el, first, { onChange: (b, c, f) => { if (!f) mine.current = b; live.current.onChange(b, c, f); }, onPick: (l: Lines) => live.current.onPick(l), onClash: setClash }); setState('ready');
    }).catch(() => { if (!gone) setState('fail'); });
    return () => { gone = true; kit.current?.dispose(); kit.current = undefined; live.current.onPick(undefined); };
  }, [id]);
  useEffect(() => { if (blocks === mine.current) return; mine.current = blocks; kit.current?.load(blocks); }, [blocks]);
  const at = clash.length ? clash[seen % clash.length] : undefined;
  return <div className="blockbox"><div className="blockhost" ref={host} />
    {state === 'wait' && <p className="blockwait">ბლოკები იტვირთება…</p>}{state === 'fail' && <p className="blockwait" role="alert">ბლოკები ვერ ჩაიტვირთა. თუ საიტს ფაილიდან ხსნით, მის გვერდით blocks.js ფაილიც უნდა იდოს.</p>}
    {state === 'ready' && <div className="blocktools"><button title="უკან" aria-label="უკან" onClick={() => kit.current?.undo(false)}>↶</button><button title="წინ" aria-label="წინ" onClick={() => kit.current?.undo(true)}>↷</button><button title="დაპატარავება" aria-label="დაპატარავება" onClick={() => kit.current?.zoom(-1)}>−</button><button title="გადიდება" aria-label="გადიდება" onClick={() => kit.current?.zoom(1)}>+</button></div>}
    {state === 'ready' && at && <div className="clash" role="status"><span>⚠ {at.text}</span><button onClick={() => kit.current?.show(at.id)}>ბლოკის ჩვენება</button>{clash.length > 1 && <button onClick={() => setSeen((seen % clash.length) + 1)}>შემდეგი ({(seen % clash.length) + 1}/{clash.length})</button>}</div>}</div>;
}
