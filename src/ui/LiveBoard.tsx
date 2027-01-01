import { useEffect, useRef, useState, type CSSProperties, type Ref } from 'react';
import { drawBits } from '../model/pixels';
import { DIGITS, SEGMENTS, segmentShapes } from '../model/segments';
import { defOf } from '../model/library';
import type { Analyzer, Lcr, LogicScan, Meter, Project } from '../model/types';
import { BoardScene } from '../three/scene';
import { drawings, withSheet } from '../content/schematics';
import { usePhone } from './device';
import { Control } from './Inspector';
import { Schematic } from './Schematic';
import { CodePad, usePad } from './CodePad';
import { display } from './Instruments';
import { AnalyzerBody, LcrBody } from './Pro';
import { LogicBody } from './Logic';
import { ScopeScreen } from './Scope';
import { SoundButton, type Ring } from './SoundButton';
import { store, type Origin } from './store';
import { useSimulation } from './useSimulation';

const names = { V: 'ვოლტმეტრი', A: 'ამპერმეტრი', R: 'ომმეტრი', 'V~': 'ვოლტმეტრი, ცვლადი (RMS)', 'A~': 'ამპერმეტრი, ცვლადი (RMS)' };
/** შუქდიოდის ნიშნის ფერი, როცა დაფა არ ჩანს. */
const dyes = ['#f0483a', '#f0b400', '#2fae5c', '#3b7de0', '#9fb6c8'];
export const scrollKey = (id: string) => `wredebi.scroll.${id}`;

/** ოთხციფრიანი ინდიკატორი დაფის გარეშე: პროგრამის ქვეშ მხოლოდ მისი სახე ჩანს. */
function FourDigits({ ink, ref }: { ink: string; ref: Ref<SVGSVGElement> }) {
  const { bars, dot } = segmentShapes(4.9, 4.25, 0.95), pts = (l: [number, number][], x: number) => l.map(([a, b]) => `${(a + x).toFixed(2)},${(-b).toFixed(2)}`).join(' ');
  return <svg ref={ref} className="fourdigits" viewBox="-15.05 -6 30.1 12" role="img" aria-label="ოთხციფრიანი ინდიკატორი"><rect x="-15.05" y="-6" width="30.1" height="12" rx="0.8" fill="#1f2427" />{DIGITS.map((d, k) => { const x = (k - 1.5) * 7.52 - 0.25; return <g key={d}>{[...SEGMENTS.slice(0, 7).map((s) => [s, (c: object) => <polygon points={pts(bars[s], x)} {...c} />] as const), ['dp', (c: object) => <circle cx={dot[0] + x} cy={-dot[1]} r="0.5" {...c} />] as const].map(([s, shape]) => <g key={s}>{shape({ fill: '#3b4043' })}{shape({ fill: ink, 'data-lit': '', style: { opacity: 0 } })}</g>)}</g>; })}</svg>;
}

/** სტატიის ცოცხალი წრედი. initial-ის შეცვლა (მაგ. სლაიდერით) გაშვებულ წრედზე აისახება. off: წრედი გამორთულია, ომმეტრისთვის. */
export function LiveBoard({ initial, origin, sheet = origin.id, children, off, flip, program, mate, bare, lit, still }: { /** მეორე Nano-ს პროგრამა, თუ წრედში ორი დაფაა. */ mate?: string;  /** დაფის გარეშე მართვის ელემენტები არ ჩანს. */ still?: boolean;  /** დაფის გარეშე წრედის შუქდიოდებიც ჩანს. */ lit?: boolean;  /** სტატიის პროგრამა, რომელიც წრედის Nano-ში წერია (programs.ts). */ program?: string; /** დაფა არ ჩანს: მხოლოდ კოდი და სერიალური კავშირი. */ bare?: boolean; initial: Project; origin: Origin; /** ნახაზის სახელი, თუ ის სტატიისას არ ემთხვევა */ sheet?: string; children?: React.ReactNode; off?: boolean; /** ნახაზზე შემობრუნებული კომპონენტები; "M" ხელსაწყოს აბრუნებს. */ flip?: string[] }) {
  const host = useRef<HTMLDivElement>(null), scene = useRef<BoardScene>(undefined), held = useRef<string>(undefined);
  const [control, setControl] = useState<Record<string, number>>({}), [failed, setFailed] = useState(false), [visible, setVisible] = useState(!!bare), [begun, setBegun] = useState(!!bare), [tuned, setTuned] = useState<Analyzer | Lcr | LogicScan>(), [view, setView] = useState<'angle' | 'top'>('angle');
  const team = useRef({}), padA = usePad(program, !bare, team), padB = usePad(mate, !bare, team), nanos = initial.parts.filter((p) => p.def === 'nano'), [turn, setTurn] = useState(0), two = padA && padB, mcu = padA && nanos[two ? turn : 0], lamps = useRef(new Map<string, HTMLElement>());
  // ორივე დაფის პროგრამა ერთად ითარგმნება და ერთად იშვება
  const shown = two && turn ? padB : padA, pad = two && shown ? { ...shown, on: padA.on && padB.on, busy: padA.busy || padB.busy, run: () => { padA.run(); padB.run(); }, stop: () => { padA.stop(); padB.stop(); } } : padA;
  const project: Project = { ...initial, parts: initial.parts.map((p) => ({ ...p, ...(p.uuid in control ? { control: control[p.uuid] } : {}), ...(padA && p === nanos[0] ? { program: padA.loaded } : two && p === nanos[1] ? { program: padB.loaded } : {}) })) };
  const key = JSON.stringify(project), stable = useRef({ key, project });
  if (stable.current.key !== key) stable.current = { key, project };
  const current = stable.current.project, phone = usePhone();
  const dots = useRef(new Map<string, HTMLElement>()), faces = useRef(new Map<string, SVGSVGElement>()), screens = useRef(new Map<string, HTMLCanvasElement>());
  // დაფის გარეშე მხოლოდ შუქდიოდები ჩანს, ამიტომ სცენის ადგილას მათი ნიშნები დგას
  const shade = useRef({ lamps: (id: string, x: number[]) => { const i = lamps.current.get(id); if (i) i.style.opacity = String(Math.min(1, x[0] * 1.3)); }, burn() {}, glow: (id: string, x: number) => { const i = dots.current.get(id); if (i) i.style.opacity = String(Math.min(1, x * 1.3)); if (!x) faces.current.get(id)?.querySelectorAll<SVGElement>('[data-lit]').forEach((e) => { e.style.opacity = '0'; }); }, segments: (id: string, x: number[]) => faces.current.get(id)?.querySelectorAll<SVGElement>('[data-lit]').forEach((e, i) => { e.style.opacity = String(Math.min(1, (x[i] ?? 0) * 1.5)); }), control() {}, display() {}, sound() {}, screen: (id: string, bits: Uint8Array) => { const c = screens.current.get(id); if (c) drawBits(c, bits); } } as unknown as BoardScene);
  const ring = useRef<Ring>(null), noisy = initial.parts.some((p) => p.def === 'speaker');
  const { snap, sim, logOf } = useSimulation(current, begun && !failed && !off && (!pad || pad.on), 1, bare ? shade : scene, undefined, ring, !visible), log = mcu && logOf(mcu.uuid);
  const set = (id: string, v: number) => setControl((c) => ({ ...c, [id]: v }));
  const latest = useRef(current); latest.current = current;

  useEffect(() => {
    if (bare) return; const el = host.current!;
    try { scene.current = new BoardScene(el); scene.current.setProject(latest.current); scene.current.view('angle'); } catch { setFailed(true); return; }
    // მაღალ წრედში ღილაკი და პროგრამა სცენისგან შორს არის, ამიტომ მთელი ბლოკის გამოჩენას ვამოწმებთ
    const io = new IntersectionObserver(([e]) => { setVisible(e.isIntersecting); /* ეკრანიდან გასული წრედი მხოლოდ ჩერდება: დაბრუნებისას გრაფიკი და პროგრამა იმავე ადგილიდან გრძელდება */ if (e.isIntersecting) setBegun(true); }); io.observe(el.parentElement!);
    const eye = new IntersectionObserver(([e]) => { if (scene.current) scene.current.idle = !e.isIntersecting; }, { rootMargin: '80px' }); eye.observe(el);
    const down = (e: PointerEvent) => {
      const s = scene.current!; s.controls.enabled = true;
      const p = latest.current.parts.find((q) => q.uuid === s.itemAt(e.clientX, e.clientY)), c = p && defOf(p.def).control;
      if (!p || !c || c.kind === 'slider') return;
      s.controls.enabled = false;
      if (c.kind === 'toggle') set(p.uuid, (p.control ?? c.default) ? 0 : 1); else { held.current = p.uuid; set(p.uuid, 1); }
    };
    const up = () => { if (held.current) set(held.current, 0); held.current = undefined; if (scene.current) scene.current.controls.enabled = true; };
    el.addEventListener('pointerdown', down, true); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    return () => { io.disconnect(); eye.disconnect(); el.removeEventListener('pointerdown', down, true); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); scene.current?.dispose(); scene.current = undefined; };
  }, []);
  useEffect(() => scene.current?.setProject(current), [current]);

  const controls = current.parts.filter((p) => defOf(p.def).control), meters = current.instruments.filter((q): q is Meter => q.kind === 'meter'), scope = current.instruments.find((q) => q.kind === 'scope'), analyzer = current.instruments.find((q) => q.kind === 'spectrum'), lcr = current.instruments.find((q) => q.kind === 'lcr'), logic = current.instruments.find((q) => q.kind === 'logic');
  const open = () => {
    try { sessionStorage.setItem(scrollKey(origin.id), String(scrollY)); } catch { /* დაბრუნებისას სტატია თავიდან გაიხსნება */ }
    const out: Project = pad ? { ...current, parts: current.parts.map((p) => (p.uuid === nanos[0]?.uuid ? { ...p, program: padA!.current() } : two && p.uuid === nanos[1].uuid ? { ...p, program: padB.current() } : p)) } : current; store.open(drawings[sheet] ? withSheet(out, drawings[sheet], flip) : out, origin); location.hash = 'workshop';
  };
  const written = pad && log && <CodePad key={turn} pad={pad} boards={two ? nanos.slice(0, 2).map((p, i) => ({ name: p.ref, bad: !!(i ? padB : padA).problems.length })) : undefined} board={turn} setBoard={setTurn} log={log} version={log.lines.length + log.end} send={(text) => sim.current?.send(mcu!.uuid, text)} lamps={bare && !lit ? nanos.slice(0, two ? 2 : 1).map((p) => ({ name: two ? `${p.ref} L` : 'L', ref: (e: HTMLElement | null) => { if (e) lamps.current.set(p.uuid, e); else lamps.current.delete(p.uuid); } })) : undefined} onOpen={bare && !phone ? open : undefined} />;
  // დაფის გარეშე მუშაობისას ღილაკი და სახელური პროგრამის ქვეშ ჩანს
  const loose = bare && !still ? controls.filter((p) => p !== mcu && p.def !== 'nano') : [], leds = lit ? current.parts.filter((p) => p.def === 'led').sort((a, b) => a.ref.localeCompare(b.ref)) : [], shows = lit ? current.parts.filter((p) => p.def === 'digit4' || p.def === 'oled') : [];
  if (bare) return <div className="liveboard">{written}{(loose.length + leds.length + shows.length > 0 || noisy) && <div className="under">{noisy && <SoundButton ref={ring} />}<div className="knobs">{shows.map((p) => p.def === 'oled' ? <canvas key={p.uuid} className="oledface" width={768} height={384} role="img" aria-label="OLED ეკრანი" ref={(e) => { if (e && screens.current.get(p.uuid) !== e) { screens.current.set(p.uuid, e); drawBits(e, undefined); } else if (!e) screens.current.delete(p.uuid); }} /> : <FourDigits key={p.uuid} ink={dyes[p.params.color] ?? dyes[0]} ref={(e) => { if (e) faces.current.set(p.uuid, e); else faces.current.delete(p.uuid); }} />)}{leds.length > 0 && <div className={leds.length > 5 ? 'marks many' : 'marks'}>{leds.map((p) => <span key={p.uuid} className="lampmark"><i style={{ '--lamp': dyes[p.params.color] ?? dyes[0] } as CSSProperties} ref={(e) => { if (e) dots.current.set(p.uuid, e); else dots.current.delete(p.uuid); }} />{leds.length > 1 ? p.ref : 'შუქდიოდი'}</span>)}</div>}{loose.map((p) => <Control key={p.uuid} part={p} set={(v) => set(p.uuid, v)} />)}</div></div>}</div>;
  return (
    <div className="liveboard">
      <div className="stage" ref={host}>{failed && <p className="notice bad">ამ ბრაუზერში 3D გრაფიკის ჩართვა ვერ მოხერხდა.</p>}<div className="views">{noisy && <SoundButton ref={ring} />}<button onClick={() => { const v = view === 'top' ? 'angle' : 'top'; setView(v); scene.current?.view(v); }}>{view === 'top' ? '3D' : 'ზემოდან'}</button></div></div>
      {scope && <div className="livescope">{snap && snap.trace.t.length > 1 ? <ScopeScreen scope={scope} trace={snap.trace} hold={false} /> : <div className="screen off">სიგნალს ველოდებით</div>}</div>}
      {analyzer && <div className="livescope"><AnalyzerBody q={tuned && tuned.kind === 'spectrum' ? tuned : analyzer} snap={snap} change={setTuned} probes={null} /></div>}
      {lcr && <div className="livescope"><LcrBody q={tuned && tuned.kind === 'lcr' ? tuned : lcr} view={current} seen={tuned && tuned.kind === 'lcr' ? tuned : lcr} change={setTuned} probes={null} /></div>}
      {logic && <div className="livescope"><LogicBody q={tuned && tuned.kind === 'logic' ? tuned : logic} view={current} snap={snap} change={setTuned} /></div>}
      {written}
      <div className="under">
        <div className="knobs">{children}{controls.map((p) => <Control key={p.uuid} part={p} named={nanos.length > 1} set={(v) => set(p.uuid, v)} />)}</div>
        {meters.map((m, i) => <div className="reads" key={m.uuid}><span>{names[m.mode]}{meters.length > 1 ? ` ${i + 1}` : ''}</span><output className="lcd">{display(m, current, snap)}</output></div>)}
        {phone ? <p className="fine onlybig">წრედის შეცვლა ლეპტოპზე ან ტაბლეტზე შეგიძლია.</p> : <button className="primary" onClick={open}>სახელოსნოში გახსნა</button>}
      </div>
      {drawings[sheet] && <Schematic project={current} drawing={drawings[sheet]} flip={flip} />}
    </div>
  );
}
