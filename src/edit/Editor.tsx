import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { titles } from '../content/titles';
import { find, findTex, tex, textAt, type Hit } from './dom';
import { checkKey, progress, publish, REPO, Trouble, type Progress } from './github';
import { build, changeAt, show } from './preview';
import { changed, check, getKey, has, load, loadIndex, make, placesOf, published, rebind, setKey, store, type Change, type Saved } from './session';
import { plain, tidy, type Index, type Place, type Token, type Unit } from './units';

/* საიტის ტექსტის რედაქტორი: ტექსტის არჩევა გვერდზე, ჩასწორება ადგილზე და ყველა შესწორების ერთად გამოქვეყნება. */
const OPEN = 'gonieri-edit';
export const EditLink = () => <button className="editlink" onClick={() => dispatchEvent(new Event(OPEN))}>რედაქტირება</button>;
const where = () => { const [p, id] = location.hash.slice(1).split('/'); return p === 'reference' ? (id && titles[id]) || 'ცნობარი' : document.title.split(' · ')[0]; };
interface Work { units: Unit[]; hit?: Hit; box?: DOMRect; id?: string }

export function Editor() {
  const [on, setOn] = useState(false), [ask, setAsk] = useState(false), [key, put] = useState(getKey), [index, setIndex] = useState<Index>(), [saved, save] = useState<Saved>(load), [pick, setPick] = useState(true), [work, setWork] = useState<Work>(), [panel, setPanel] = useState<'review' | 'search'>(), [note, say] = useState(''), [run, setRun] = useState<{ sha: string; p: Progress }>();
  const bar = document.getElementById('editbar');
  const start = useCallback(async (k: string) => { say('ტექსტები იტვირთება…'); try { const i = await loadIndex(); setIndex(i); save((s) => rebind(s, i)); put(k); setOn(true); setAsk(false); say(''); return ''; } catch (e) { say(''); return (e as Error).message; } }, []);
  useEffect(() => { const f = () => { if (key) void start(key).then((m) => { if (m) say(m); }); else setAsk(true); }; addEventListener(OPEN, f); return () => removeEventListener(OPEN, f); }, [key, start]);
  useEffect(() => { document.body.classList.toggle('editing', on); document.body.classList.toggle('picking', on && pick && !panel); dispatchEvent(new Event('resize')); }, [on, pick, panel]);
  useEffect(() => { if (index && !store(saved)) say('ბრაუზერმა შესწორებები ვერ შეინახა. გვერდის დახურვამდე გამოაქვეყნეთ.'); }, [saved, index]);
  useEffect(() => { if (index) show(on ? [...saved.past.filter((p) => !saved.drafts.some((d) => d.id === p.id)), ...saved.drafts] : [], index.units); }, [saved, on, index]);
  useEffect(() => { const f = () => { setWork(undefined); }; addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);

  const open = useCallback((units: Unit[], hit?: Hit, box?: DOMRect) => { say(''); setWork({ units, hit, box }); setPanel(undefined); }, []);
  // არჩევის რეჟიმში გვერდის ღილაკები და ბმულები არ მოქმედებს: დაჭერა ტექსტს ხსნის
  useEffect(() => {
    if (!on || !pick || panel || !index) return;
    const mine = (e: Event) => e.target instanceof Element && !e.target.closest('.edui');
    const stop = (e: Event) => { if (mine(e)) { e.stopPropagation(); if (e.type !== 'pointerdown' && e.type !== 'pointerup') e.preventDefault(); } };
    const click = (e: MouseEvent) => {
      if (!mine(e)) return; stop(e); const el = e.target as Element, k = el.closest('.katex');
      const change = changeAt(el.closest('.ed-new') ?? textAt(el, e.clientX, e.clientY) ?? el), c = change && [...saved.drafts, ...saved.past].find((x) => x.id === change);
      if (c) { const u = index.units.filter((x) => c.edits.some((p) => p.f === x.f && p.s === x.s)); if (u.length) return open(u, undefined, (el.closest('.ed-new') ?? el).getBoundingClientRect()); }
      const box = (n: Node) => { const p = n instanceof Element ? n : n.parentElement!; return (p.closest('p,li,h1,h2,h3,h4,td,th,summary,figcaption,button,dd,dt') ?? p).getBoundingClientRect(); };
      if (k) { const near = k.closest('p,li,td,div'), t = near && [...near.childNodes].find((n) => n.nodeType === 3 && n.textContent?.trim()), h = t ? find(t, index.units) : []; if (h.some((x) => x.nodes.some((n) => n.contains(k)))) return open(h.map((x) => x.unit), h[0], box(t!)); const u = findTex(k, index.units); if (u.length) return open(u, undefined, box(k)); }
      const n = textAt(el, e.clientX, e.clientY); if (!n) return setWork(undefined);
      const h = find(n, index.units); if (h.length) open(h.map((x) => x.unit), h[0], box(n)); else { setWork(undefined); say(/\p{L}/u.test(n.textContent ?? '') ? 'ეს ტექსტი პროგრამამ გამოთვალა და პირდაპირ ვერ შეიცვლება. სცადეთ ღილაკი „ძებნა“.' : 'ეს მნიშვნელობა გამოთვლილია და არ იცვლება.'); }
    };
    const types = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'dblclick', 'submit'] as const;
    for (const t of types) addEventListener(t, stop, true); addEventListener('click', click, true);
    return () => { for (const t of types) removeEventListener(t, stop, true); removeEventListener('click', click, true); };
  }, [on, pick, panel, index, open, saved]);
  // დაკეცილი პასუხების ტექსტიც რომ ჩანდეს
  useEffect(() => { if (!on || !pick) return; const f = () => document.querySelectorAll<HTMLDetailsElement>('main details:not([open])').forEach((d) => { d.open = true; }); f(); const m = new MutationObserver(f); m.observe(document.querySelector('#root')!, { childList: true, subtree: true }); return () => m.disconnect(); }, [on, pick]);
  useEffect(() => {
    if (!run || run.p.state !== 'wait') return;
    const t = setTimeout(() => { progress(key, run.sha).then((p) => setRun({ sha: run.sha, p }), () => setRun({ ...run, p: { ...run.p } })); }, 10_000); return () => clearTimeout(t);
  }, [run, key]);

  const accept = (places: Place[], from: Token[], to: Token[], isTex?: boolean) => { save((s) => { const c = make(s, places, from, to, where(), isTex), rest = s.drafts.filter((d) => !d.edits.some((e) => c.edits.some((x) => x.f === e.f && x.s === e.s))); return { ...s, drafts: changed(c) || c.edits.some((e) => e.at) ? [...rest, c] : rest }; }); setWork(undefined); };
  const send = async () => { const edits = saved.drafts.flatMap((c) => c.edits), sha = await publish(key, edits, saved.past.flatMap((c) => c.edits)); save((s) => ({ drafts: [], past: [...s.past.filter((p) => !s.drafts.some((d) => d.edits.some((e) => p.edits.some((x) => x.f === e.f && x.s === e.s)))), ...s.drafts] })); setRun({ sha, p: { state: 'wait', url: `https://github.com/${REPO}/actions` } }); };
  const leave = () => { setOn(false); setWork(undefined); setPanel(undefined); say(''); };
  const forget = () => { setKey(''); put(''); leave(); };

  return <>
    {!on && key && <button className="edui edstart" onClick={() => void start(key).then((m) => { if (m) say(m); })}>✎ რედაქტირება{saved.drafts.length > 0 && ` (${saved.drafts.length})`}</button>}
    {!on && note && <p className="edui edtoast" role="status">{note} <button onClick={() => say('')}>დახურვა</button></p>}
    {ask && <KeyBox start={start} close={() => setAsk(false)} />}
    {on && index && bar && createPortal(<div className="edui edbar">
      <b>რედაქტირება</b>
      <button aria-pressed={pick} onClick={() => { setPick(!pick); setWork(undefined); }} title="როცა ჩართულია, დაჭერა ტექსტს ხსნის. როცა გამორთულია, საიტი ჩვეულებრივად მუშაობს">ტექსტის არჩევა</button>
      <button aria-pressed={panel === 'search'} onClick={() => { setPanel(panel === 'search' ? undefined : 'search'); setWork(undefined); }}>ძებნა</button>
      <span role="status">{note || (pick ? 'დააჭირეთ ტექსტს, რომლის შეცვლაც გსურთ.' : 'საიტი ჩვეულებრივად მუშაობს.')}</span>
      <span className="edend"><button className="primary" onClick={() => { setPanel(panel === 'review' ? undefined : 'review'); setWork(undefined); }}>შესწორებები: {saved.drafts.length}</button><button onClick={leave}>გასვლა</button></span>
    </div>, bar)}
    {on && index && work && <Box key={work.units[0].f + work.units[0].s} work={work} saved={saved} index={index} accept={accept} close={() => setWork(undefined)} openTex={(u, now) => { if (now) now(); setWork({ units: [u], box: work.box }); }} />}
    {on && index && panel === 'search' && <Search index={index} open={(u) => open([u])} close={() => setPanel(undefined)} />}
    {on && index && panel === 'review' && <Review saved={saved} index={index} run={run} drop={(id) => save((s) => ({ ...s, drafts: s.drafts.filter((d) => d.id !== id) }))} send={send} close={() => setPanel(undefined)} forget={forget} />}
  </>;
}

function KeyBox({ start, close }: { start(k: string): Promise<string>; close(): void }) {
  const [k, set] = useState(''), [bad, fail] = useState(''), [busy, wait] = useState(false);
  const go = async () => { const v = k.trim(); if (!v) return fail('ჯერ გასაღები ჩაწერეთ.'); wait(true); fail(''); try { await checkKey(v); setKey(v); const m = await start(v); if (m) fail(m); } catch (e) { fail((e as Error).message); } wait(false); };
  return <div className="edui edshade"><form className="eddialog" role="dialog" aria-label="რედაქტირების ჩართვა" onSubmit={(e) => { e.preventDefault(); void go(); }}>
    <h2>რედაქტირების ჩართვა</h2><p>ტექსტის შეცვლა მხოლოდ მას შეუძლია, ვისაც საიტის რეპოზიტორიაში ჩაწერის უფლება აქვს. გასაღები მხოლოდ ამ ბრაუზერში ინახება და მხოლოდ GitHub-ს ეგზავნება.</p>
    <label>GitHub-ის გასაღები<input type="password" autoComplete="off" spellCheck={false} value={k} placeholder="github_pat_…" onChange={(e) => { set(e.target.value); fail(''); }} autoFocus /></label>
    <p className="warn" role="alert">{bad}</p>
    <details><summary>როგორ შევქმნა გასაღები?</summary><ol>
      <li>გახსენით <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noreferrer">GitHub-ის გასაღების გვერდი</a> და დაარქვით სახელი, მაგალითად „gonieri“.</li>
      <li>ველში Expiration აირჩიეთ ვადა.</li><li>Repository access: აირჩიეთ Only select repositories და შემდეგ Educational-Project.</li>
      <li>Permissions: დაამატეთ Contents და მიანიჭეთ უფლება Read and write.</li><li>დააჭირეთ Generate token და მიღებული ტექსტი აქ ჩასვით.</li></ol></details>
    <div className="edrow"><button className="primary" disabled={busy}>{busy ? 'მოწმდება…' : 'შემოწმება და ჩართვა'}</button><button type="button" onClick={close}>გაუქმება</button></div>
  </form></div>;
}

/** ტექსტის ველი: დაცული ნაწილები ერთ მთლიანობად გადაადგილდება. */
function Box({ work, saved, index, accept, close, openTex }: { work: Work; saved: Saved; index: Index; accept(p: Place[], from: Token[], to: Token[], tex?: boolean): void; close(): void; openTex(u: Unit, now?: () => void): void }) {
  const unit = work.units[0], draft = has(saved, unit) ?? published(saved, unit), all = useMemo(() => placesOf(work.units, index), [work, index]), [only, setOnly] = useState(-1), field = useRef<HTMLDivElement>(null), card = useRef<HTMLDivElement>(null), list = useRef<Token[]>([]), first = draft?.to ?? unit.t;
  const [code, setCode] = useState(unit.tex ? plain(first) : ''), [dash, setDash] = useState(false), rich = unit.kind === 'jsx' && !unit.tex;
  const texUnit = (x: Token) => (typeof x !== 'string' && 'lock' in x && x.tex ? index.units.find((u) => u.tex && u.f === unit.f && u.s >= unit.s + x.lock[0] && u.s + u.src.length <= unit.s + x.lock[1]) : undefined);
  const fill = (t: Token[]) => {
    const f = field.current; if (!f) return; list.current = [];
    const make = (x: Token): Node => {
      if (typeof x === 'string') return document.createTextNode(x);
      const n = String(list.current.push(x) - 1);
      if ('lock' in x) {
        const s = document.createElement('span'), u = texUnit(x); s.className = 'edlock'; s.contentEditable = 'false'; s.dataset.i = n;
        if (x.tex) { const d = u && has(saved, u); s.innerHTML = tex(d ? plain(d.to) : x.label); s.title = 'ფორმულის შესაცვლელად დააჭირეთ'; if (u) s.dataset.tex = '1'; } else { const live = build([x], work.hit?.map ?? new Map(), false, unit.t); s.append(...live); if (!s.textContent?.trim() && !s.querySelector('svg,img,canvas')) s.textContent = x.label; s.title = 'დაცული ნაწილი: ტექსტში გადატანა შეიძლება, შეცვლა კი არა'; }
        return s;
      }
      const e = document.createElement(/^(b|strong)$/.test(x.tag) ? 'b' : /^(i|em|sub|sup|small)$/.test(x.tag) ? x.tag : 'span'); if (e.tagName === 'SPAN') e.className = 'edlink'; e.dataset.i = n; e.append(...x.kids.map(make)); return e;
    };
    f.replaceChildren(...t.map(make));
  };
  useEffect(() => { fill(first); field.current?.focus({ preventScroll: true }); }, []);
  const read = (): Token[] => {
    if (unit.tex) return [code];
    const go = (n: Node): Token[] => [...n.childNodes].flatMap((c): Token[] => {
      if (c.nodeType === 3) return [(c.textContent ?? '').replace(/\u200b/g, '')]; if (!(c instanceof HTMLElement)) return [];
      const x = c.dataset.i === undefined ? undefined : list.current[+c.dataset.i];
      if (x && typeof x !== 'string') return 'lock' in x ? [x] : [{ ...x, kids: go(c) }];
      return rich && /^(B|STRONG)$/.test(c.tagName) ? [{ tag: 'b', kids: go(c) }] : go(c);
    });
    // contenteditable ბოლოში ჩვეულებრივ ჰარს ხშირად nbsp-ით ცვლის
    const nb = JSON.stringify(unit.t).includes('\u00a0'), clean = (t: Token[]): Token[] => t.map((x) => (typeof x === 'string' ? (nb ? x : x.replace(/\u00a0/g, ' ')) : 'kids' in x ? { ...x, kids: clean(x.kids) } : x));
    return tidy(clean(go(field.current!)));
  };
  const done = () => { const to = read(); accept(only < 0 ? all.places : [all.places[only]], unit.t, to, unit.tex); };
  const bold = () => { document.execCommand('bold'); field.current?.focus(); };
  const [place, move] = useState<React.CSSProperties>({ opacity: 0, left: scrollX + 12, top: scrollY + 112 });
  useEffect(() => { const c = card.current!, b = work.box, w = Math.min(Math.max(b?.width ?? 560, 440) + 34, innerWidth - 24, 860); c.style.width = `${w}px`; const h = c.offsetHeight, x = b ? Math.min(Math.max(12, b.left - 17), innerWidth - w - 12) : (innerWidth - w) / 2, y = b ? Math.min(Math.max(112, b.top - 15), Math.max(112, innerHeight - h - 12)) : 130; move({ width: w, left: x + scrollX, top: y + scrollY }); }, []);
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') close(); }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [close]);
  const near = (p: Place) => { const i = index.units.findIndex((u) => u.f === p.f && u.s === p.s), u = i > 0 ? index.units[i - 1] : undefined; return `${p.f.replace(/^src\//, '')}${u && u.f === p.f ? `, ტექსტის „${plain(u.t).slice(0, 40)}“ შემდეგ` : ''}`; };
  return <div className="edui edbox" style={place} ref={card} role="dialog" aria-label="ტექსტის ჩასწორება" onKeyDown={(e) => e.stopPropagation()}>
    {unit.tex ? <><label>ფორმულა (LaTeX)<textarea value={code} rows={2} spellCheck={false} onChange={(e) => setCode(e.target.value)} autoFocus /></label><p className="edtex" dangerouslySetInnerHTML={{ __html: tex(code) || '<span class="warn">ფორმულაში შეცდომაა</span>' }} /></>
      : <div ref={field} className="edfield" contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label="ტექსტი" spellCheck={false} onInput={() => setDash(/[–—]|\s-\s/.test(plain(read())) && !/[–—]|\s-\s/.test(plain(unit.t)))}
        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (e.ctrlKey || e.metaKey) done(); } if ((e.ctrlKey || e.metaKey) && /^[iu]$/i.test(e.key)) e.preventDefault(); if ((e.ctrlKey || e.metaKey) && e.code === 'KeyB') { e.preventDefault(); if (rich) bold(); } }}
        onPaste={(e) => { e.preventDefault(); document.execCommand('insertText', false, e.clipboardData.getData('text/plain').replace(/\s+/g, ' ')); }}
        onClick={(e) => { const s = (e.target as Element).closest<HTMLElement>('.edlock[data-tex]'), u = s && texUnit(list.current[+s.dataset.i!]); if (u) { const to = read(); openTex(u, JSON.stringify(tidy(to)) !== JSON.stringify(tidy(first)) ? done : undefined); } }} />}
    {all.places.length > 1 && (all.linked ? <p className="fine">ეს სახელი კოდში {all.places.length} ადგილას წერია და ყველგან ერთად შეიცვლება.</p> : <label className="edwhere">სად შეიცვალოს?<select value={only} onChange={(e) => setOnly(+e.target.value)}><option value={-1}>ყველგან ({all.places.length} ადგილას)</option>{all.places.map((p, i) => <option key={i} value={i}>{near(p)}</option>)}</select></label>)}
    {dash && <p className="ednote">ტექსტში ტირეა. თუ შესაძლებელია, ის მძიმით ან კავშირით შეცვალეთ.</p>}
    <div className="edrow">{rich && <button title="მუქი (Ctrl+B)" aria-label="მუქი" onMouseDown={(e) => e.preventDefault()} onClick={bold}><b>B</b></button>}<button className="primary" onClick={done} disabled={unit.tex && !tex(code)}>მზადაა</button><button onClick={() => { if (unit.tex) setCode(plain(unit.t)); else { fill(unit.t); setDash(false); } }}>საწყისი ტექსტი</button><button onClick={close}>გაუქმება</button></div>
  </div>;
}

function Search({ index, open, close }: { index: Index; open(u: Unit): void; close(): void }) {
  const [q, set] = useState(''), list = useMemo(() => { const x = q.trim().toLowerCase(); if (x.length < 2) return []; return index.units.filter((u) => !u.tex && plain(u.t).toLowerCase().includes(x)); }, [q, index]);
  return <div className="edui edside" role="dialog" aria-label="ტექსტის ძებნა"><div className="edhead"><h2>ტექსტის ძებნა</h2><button onClick={close} aria-label="დახურვა">✕</button></div>
    <p className="fine">აქ ის ტექსტებიც იპოვება, რომლებსაც გვერდზე ვერ დააჭერთ: შეტყობინებები, მინიშნებები, 3D სცენის წარწერები და ხუთკუნჭულას პასუხები.</p>
    <input type="search" value={q} onChange={(e) => set(e.target.value)} placeholder="ტექსტის ნაწილი" aria-label="ტექსტის ნაწილი" autoFocus />
    <p className="fine" role="status">{q.trim().length < 2 ? '' : list.length ? `ნაპოვნია: ${list.length}${list.length > 60 ? ', ნაჩვენებია პირველი 60' : ''}` : 'ასეთი ტექსტი ვერ მოიძებნა.'}</p>
    <ul className="edlist">{list.slice(0, 60).map((u) => <li key={u.f + u.s}><button onClick={() => open(u)}>{plain(u.t).slice(0, 180)}<small>{u.f.replace(/^src\//, '')}</small></button></li>)}</ul></div>;
}

/** სიტყვების შედარება: რა წაიშალა და რა დაემატა. */
export function diff(a: string, b: string): [kind: -1 | 0 | 1, text: string][] {
  const cut = (s: string) => s.split(/(\s+|[.,:;?!„“()]+)/).filter(Boolean), x = cut(a), y = cut(b), n = x.length, m = y.length, t = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i][j] = x[i] === y[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
  const out: [-1 | 0 | 1, string][] = [], add = (k: -1 | 0 | 1, s: string) => { const l = out.at(-1); if (l?.[0] === k) l[1] += s; else out.push([k, s]); };
  let i = 0, j = 0; while (i < n || j < m) if (i < n && j < m && x[i] === y[j]) { add(0, x[i]); i++; j++; } else if (i < n && (j >= m || t[i + 1][j] >= t[i][j + 1])) add(-1, x[i++]); else add(1, y[j++]);
  return out;
}
const Diff = ({ c }: { c: Change }): ReactNode => { const a = plain(c.from), b = plain(c.to); return a === b ? <p>{b} <small>(შეიცვალა მხოლოდ გაფორმება ან დაცული ნაწილების რიგი)</small></p> : <p>{diff(a, b).map(([k, s], i) => (k < 0 ? <del key={i}>{s}</del> : k > 0 ? <ins key={i}>{s}</ins> : s))}</p>; };

function Review({ saved, index, run, drop, send, close, forget }: { saved: Saved; index: Index; run?: { sha: string; p: Progress }; drop(id: string): void; send(): Promise<void>; close(): void; forget(): void }) {
  const list = saved.drafts, remarks = useMemo(() => check(list, index), [list, index]), [busy, wait] = useState(false), [bad, fail] = useState(''), stop = remarks.some((r) => r.stop), alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const go = async () => { wait(true); fail(''); try { await send(); } catch (e) { if (alive.current) fail(e instanceof Trouble ? [e.message, ...e.lost.map((x) => `„${plain(x.t).slice(0, 60)}“`)].join(' ') : 'გამოქვეყნება ვერ მოხერხდა. თავიდან სცადეთ.'); } if (alive.current) wait(false); };
  return <div className="edui edside" role="dialog" aria-label="შესწორებები"><div className="edhead"><h2>შესწორებები</h2><button onClick={close} aria-label="დახურვა">✕</button></div>
    {run && <p className={`edrun ${run.p.state}`} role="status">{run.p.state === 'wait' ? 'შესწორებები შენახულია. GitHub ახლა ტესტებს უშვებს და საიტს აწყობს. ეს რამდენიმე წუთს გრძელდება და გვერდის დახურვა შეგიძლიათ.' : run.p.state === 'done' ? 'გამოქვეყნდა. საიტის ახალი ვერსია გვერდის განახლების შემდეგ გამოჩნდება.' : 'ტესტმა შეცდომა იპოვა, ამიტომ საიტი ძველ ვერსიაზე დარჩა. შესწორებები რეპოზიტორიაში შენახულია: ტექსტი ისევ ჩაასწორეთ და თავიდან გამოაქვეყნეთ.'} <a href={run.p.url} target="_blank" rel="noreferrer">დეტალები GitHub-ზე</a></p>}
    {!list.length && !run && <p>ჯერ არაფერი შეგიცვლიათ.</p>}
    <ul className="edchanges">{list.map((c) => <li key={c.id}><div className="edhead"><small>{c.where}{c.edits.length > 1 && `, ${c.edits.length} ადგილას`}</small><button disabled={busy} onClick={() => drop(c.id)}>გაუქმება</button></div><Diff c={c} />{remarks.filter((r) => r.id === c.id).map((r, i) => <p key={i} className={r.stop ? 'edstop' : 'ednote'}>{r.text}</p>)}</li>)}</ul>
    {bad && <p className="edstop" role="alert">{bad}</p>}
    {list.length > 0 && <><div className="edrow"><button className="primary" disabled={busy || stop} onClick={() => void go()}>{busy ? 'ინახება…' : `გამოქვეყნება (${list.length})`}</button></div>{stop && <p className="fine">გამოქვეყნებამდე წითლად მონიშნული შესწორებები გაასწორეთ ან გააუქმეთ.</p>}</>}
    <p className="edforget"><button onClick={forget}>გასაღების წაშლა ამ ბრაუზერიდან</button></p></div>;
}
