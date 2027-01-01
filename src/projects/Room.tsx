import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { circuits, type CircuitId } from '../content/circuits';
import { programs } from '../content/programs';
import { drawings, withSheet } from '../content/schematics';
import { compile } from '../code/compiler';
import { fresh as built, stamp } from '../code/program';
import { alignBend, bendIndex, fits, holeOf, middle, misfit, nearestHole, newJumper, placeAt, rotate as spin, seat, shift, turnOf, twoRow, wireColors } from '../model/board';
import { defOf, eng, offered, polesOf } from '../model/library';
import type { Meter, MeterMode, Params, Part, Point, Program } from '../model/types';
import { newId } from '../model/uuid';
import { meetsAll, partText } from '../search/find';
import { BenchScene, benchThumbs, RINGS, TRAY, type BenchView, type Held, type Mark } from '../three/bench';
import { Bot, type Mood } from '../three/bot';
import type { V } from '../three/garden';
import { themes } from '../three/room';
import { thumbnails, type BoardScene } from '../three/scene';
import { CodePad, lessonProgram, usePad, type Pad } from '../ui/CodePad';
import { Control } from '../ui/Inspector';
import { display } from '../ui/Instruments';
import { Learn, visit } from '../ui/Learn';
import { ParamField } from '../ui/Num';
import { store } from '../ui/store';
import { corner, hover, over, Thought, trail, type Seat, type Tone } from '../ui/Thought';
import { useSimulation } from '../ui/useSimulation';
import { add, apart, assembled, bare, circuit, erase, felt, inBox, isThing, landing, leaded, lift, live, medium, METER, nameOf, nature, onBoard, onTheBoard, own, parse, partOf, pinsOf, place, plant, plug, pourAt, pull, raised, renew, rotate, shelve, slotOf, taken, things, wayOf, wiring, world, type Bench } from './bench';
import { enough, FULL, level, looks, pour, slow, thirst, type Sky } from './garden';
import { groups } from './names';
import { garden, pack, table, useTable } from './store';
import { next, perform, stages, targets, type Look } from './tasks';

const n = (v: number, d = 0) => v.toFixed(d).replace('.', ',').replace('-', '−');
const WIRES = [...wireColors], GROUPS = ['მოდულები', 'პასიური', 'ნახევარგამტარი', 'წყაროები', 'მართვა', 'ბგერა', 'მიკროკონტროლერები', 'მიკროსქემები'];
const SPEEDS: [number, string][] = [[0, 'დრო გაჩერებულია'], [24, '1 წუთი = 1 საათი'], [1, '1 წუთი = 1 დღე'], [1 / 3, '1 წუთი = 3 დღე']], SKIES: [Sky, string][] = [['cloud', 'ღრუბელი'], ['sun', 'მზე'], ['heat', 'სიცხე']];
const CODES: [string, string][] = [['irrigation', 'სრული პროგრამა'], ['irscreen', '1. ეკრანის შემოწმება'], ['irsoil', '2. სენსორის შემოწმება'], ['irfloat', '3. ტივტივას შემოწმება'], ['irpump', '4. ტუმბოს შემოწმება']];
/** რომელი მზა წრედი აჩვენებს ამ დეტალის მუშაობის პრინციპს. */
const PRINCIPLE: Record<string, CircuitId> = { nano: 'mcu', oled: 'oled', soil: 'soilsense', float: 'floatswitch', pump: 'pumpdrive', nmos: 'mosfet', diode: 'diode', resistor: 'ohm', 'cell-liion': 'battery', 'cell-aa': 'battery', 'cell-coin': 'battery', 'battery-9v': 'batmon', supply: 'psu', generator: 'siggen', led: 'led', button: 'buttonin', photoresistor: 'lightsense', thermistor: 'tempmeter', potentiometer: 'analogin', capacitor: 'filter', 'capacitor-pol': 'capacitor', npn: 'transistor', speaker: 'melody', relay: 'relaydrive', lamp: 'lampdrive', inductor: 'coil', zener: 'zener', njfet: 'jfet', opamp: 'opamp', comparator: 'comparator', microphone: 'microphone', photodiode: 'photodiode', switch: 'relay', digit4: 'multiplex', sevenseg: 'display' };
/** რას აკეთებს დეტალი ამ სისტემაში. */
const ROLE: Record<string, string> = { A1: 'პროგრამას ასრულებს: სენსორს კითხულობს და ტუმბოს მართავს.', DS1: 'ტენიანობასა და სისტემის მდგომარეობას აჩვენებს. დაფასთან I²C კავშირით არის შეერთებული.', Q1: 'ტუმბოს დენს რთავს და თიშავს. D3 ფეხი მხოლოდ მის ჩამკეტს მართავს.', R1: 'D3 ფეხს იცავს დენის ნახტომისგან, როცა ჩამკეტის ტევადობა იმუხტება.', R2: 'ჩამკეტს GND-სთან აკავშირებს, რომ დაფის ჩართვის წამს ტუმბო შემთხვევით არ ამუშავდეს.', D1: 'ტუმბოს გათიშვისას ძრავის კოჭას დენი მასში გადის, ამიტომ ძაბვის ნახტომი არ ჩნდება.', BT1: 'მხოლოდ ტუმბოს კვებავს. დაფას ენერგიას USB კაბელი აძლევს.' };
const remember = (k: string, v?: string) => { try { if (v === undefined) return localStorage.getItem(`gonieri.${k}`); localStorage.setItem(`gonieri.${k}`, v); } catch { /* არ არის აუცილებელი */ } return null; };

type Drag =
  /** ნივთი ხელშია. dx, dz: სად ჩავჭიდეთ ხელი; h: რა სიმაღლეზე; fresh: პანელიდან მოდის. */
  | { k: 'item'; id: string; from: Bench; base: Bench; dx: number; dz: number; h: number; /** ნივთი ჭურჭლიდან მოდის. */ inside: boolean; x: number; y: number; moved: boolean; fresh?: boolean; rot: number; shape?: Part['board']; grab: Point; next?: Bench; bad?: string; away?: boolean }
  | { k: 'end'; key: string; from: Bench; x: number; y: number; moved: boolean; next?: Bench; bad?: string }
  | { k: 'wire'; from: string; x: number; y: number; moved: boolean; old?: string }
  | { k: 'leg'; id: string; hole: string; from: Bench; x: number; y: number; moved: boolean; next?: Bench; bad?: string }
  | { k: 'bend'; id: string; index: number; fresh: boolean; from: Bench; x: number; y: number; moved: boolean; next?: Bench };
/** მისალმება ერთხელ ჩანს, სანამ გვერდი ღიაა. */
let greeted = false;
type Tool = 'hand' | 'wire';
type Menu = '' | 'steps' | 'projects';

/** დროის ერთეულებში გასული ხანი. */
const Row = ({ k, v }: { k: string; v: ReactNode }) => <div><dt>{k}</dt><dd>{v}</dd></div>;
function Slide({ name, value, min, max, step, text, set }: { name: string; value: number; min: number; max: number; step: number; text: string; set(v: number, done: boolean): void }) { return <label className="field range"><span>{name} <b>{text}</b></span><input type="range" min={min} max={max} step={step} value={value} onChange={(e) => set(+e.target.value, false)} /></label>; }

/** პროექტების ოთახი: მთელი მოწყობილობა მაგიდაზე დგას და მისი ყოველი ნაწილი ხელით მოძრაობს. */
export function ProjectRoom({ guide, openGuide }: { /** სტატია ოთახის თავზე. */ guide?: ReactNode; openGuide(on: boolean): void }) {
  const { bench, past, future } = useTable(), host = useRef<HTMLDivElement>(null), scene = useRef<BenchScene>(undefined), file = useRef<HTMLInputElement>(null), tip = useRef<HTMLDivElement>(null), card = useRef<HTMLDivElement>(null), tags = useRef<HTMLDivElement>(null), cloud = useRef<HTMLDivElement>(null), dots = useRef<HTMLDivElement>(null), botBox = useRef<HTMLButtonElement>(null), palette = useRef<HTMLDivElement>(null), set0 = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<BenchView>('table'), [tool, setTool] = useState<Tool>('hand'), [pick, setPick] = useState<string>(), [shown, setShown] = useState<Bench>(), [carry, setCarry] = useState(false), [toShelf, setToShelf] = useState(false), [failed, setFailed] = useState(false), [sky, setSky] = useState<Sky>('sun'), [speed, setSpeed] = useState(1), [message, setMessage] = useState(''), [menu, setMenu] = useState<Menu>(''), [find, setFind] = useState(''), [group, setGroup] = useState('მოდულები'), [pics, setPics] = useState<Record<string, string>>({}), [dock, setDock] = useState(() => remember('dock') !== '0'), [left, setLeft] = useState(() => remember('tools') !== '0'), [color, setColor] = useState<string>(), [pending, setPending] = useState<string>(), [finger, setFinger] = useState<string>(), [, tick] = useState(0), [visible, setVisible] = useState(!document.hidden);
  const [quiet, setQuiet] = useState<string[]>([]), [folded, setFolded] = useState(''), [hello, setHello] = useState(() => !greeted), [clue, setClue] = useState(''), [lesson, setLesson] = useState<{ i: number; k: number }>();
  const team = useRef({}), pad = usePad('irrigation', true, team)!, seen = useRef(pad.loaded), feel = useRef({ joy: 0, wow: 0, pointer: undefined as [number, number] | undefined, down: false });
  const nat = garden.now, drag = useRef<Drag>(undefined), press = useRef({ t: 0, id: '' });
  const now = useRef({ bench, sky, speed, tool, pick, view, color, pending, finger, running: false, guide: false }); Object.assign(now.current, { bench: shown ?? bench, sky, speed, tool, pick, view, color, pending, finger, guide: !!guide });
  const act = shown ?? bench, edit = useCallback((b: Bench | undefined, track = true) => { const s = table.get().bench; if (b && b !== s) table.edit(b, track ? s : undefined); }, []);

  /* ---------- წრედი ---------- */
  const [sense, setSense] = useState(0), project = useMemo(() => circuit(bench, nat, finger), [bench, sense, finger, nat]), powered = project.parts.some((q) => polesOf(q)), running = !failed && powered;
  const view3d = scene as unknown as React.RefObject<BoardScene | undefined>, { snap, sim, logOf } = useSimulation(project, running, 1, view3d, undefined, undefined, !visible), nano = bench.parts.find((q) => q.def === 'nano' && onTheBoard(q)), log = logOf(nano?.uuid ?? ''); now.current.running = running;
  const reading = (id: string) => snap?.readings.get(id), broken = (snap?.failures ?? []).filter((f) => bench.parts.some((q) => q.uuid === f.uuid)), supply = project.parts.find((q) => snap?.limiting.has(q.uuid));
  const meter: Meter = { kind: 'meter', uuid: METER, mode: bench.meter.mode, red: bench.meter.red, black: bench.meter.black }, meterText = display(meter, project, snap).replace('.', ',').replace('-', '−');
  useEffect(() => { scene.current?.readMeter(meterText, bench.meter.mode); }, [meterText, bench.meter.mode]);
  useEffect(() => { if (!hello) greeted = true; }, [hello]);
  useEffect(() => { visit.from = undefined; visit.back = undefined; }, []);
  useEffect(() => { const f = () => setVisible(!document.hidden); document.addEventListener('visibilitychange', f); return () => document.removeEventListener('visibilitychange', f); }, []);

  /* ---------- პროგრამა ---------- */
  useEffect(() => { if (pad.loaded === seen.current || !pad.loaded) return; seen.current = pad.loaded; const b = table.get().bench, id = CODES.find(([k]) => programs[k].code === pad.loaded!.code)?.[0]; if (!b.usb) { setMessage('პროგრამა ვერ ჩაიწერა, რადგან დაფა კვებას არ იღებს. USB კაბელი Nano-ს ბუდეში შეაერთეთ.'); return; } edit({ ...b, program: pad.loaded, coded: id ? [...new Set([...(b.coded ?? []), id])] : b.coded }); setMessage('პროგრამა დაფაში ჩაიწერა.'); if (sim.current && b.usb) sim.current.reset(b.usb); }, [pad.loaded]);
  // შენახული მაგიდის პროგრამას თარგმანი არ ახლავს
  useEffect(() => { const p = bench.program; if (!p || built(p)) return; let over0 = false; const same = CODES.map(([k]) => lessonProgram(k)).find((q) => q.code === p.code && q.image), done = (q: Program) => { const b = table.get().bench; if (!over0 && b.program?.code === p.code) edit({ ...b, program: q }, false); }; if (same) done(same); else void compile(p.lang, p.code).then((r) => done({ ...p, image: r.image, of: stamp(p.lang, p.code), flash: r.flash, ram: r.ram })).catch(() => setMessage('შენახული პროგრამა ვერ ითარგმნა. კოდი ქვედა პანელში შეამოწმეთ.')); return () => { over0 = true; }; }, [bench.program]);
  useEffect(() => { const p = table.get().bench.program; if (p && p.code !== pad.code) pad.setCode(p.code); }, []);
  const roomPad: Pad = { ...pad, tab: 'code' };

  /* ---------- სცენა ---------- */
  const redraw = useCallback((b: Bench, held?: Held) => scene.current?.set(b, held), []);
  useEffect(() => {
    let s: BenchScene; try { s = scene.current = new BenchScene(host.current!, themes.projects); } catch (e) { console.error(e); setFailed(true); return; } s.bot = new Bot(); s.set(table.get().bench); s.view('table', true); const idle = setTimeout(() => setPics({ ...thumbnails(), ...benchThumbs() }), 60);
    let shownAt = 0; const memo: Seat = { id: '', n: 0 }, seatOf: Seat = { id: '', n: 0 }, spot = { id: '', n: 0 }; let last = { m: '', f: '' }, still = 0, lastAt: Point = [0, 0];
    s.onFrame = (dt) => {
      const q = now.current, b = q.bench, on = q.running; live(b, garden.now, on ? dt : 0, on && q.speed ? dt / 60 / q.speed : 0, q.sky, s.spins);
      // დოქი ჭურჭლის თავზე გაჩერებულია: წყალი ისხმება
      const d = drag.current, j = d?.k === 'item' && d.id === 'jug' && d.moved ? world(b, 'jug') : undefined; if (j) { const a = ((j.rot ?? 0) * Math.PI) / 180, at: Point = [j.x - 131 * Math.cos(a), j.z - 131 * Math.sin(a)], box = inBox(b, 'bed', ...at) ? 'bed' : inBox(b, 'tank', ...at) ? 'tank' : undefined; still = box && Math.hypot(at[0] - lastAt[0], at[1] - lastAt[1]) < 2 ? still + dt : 0; lastAt = at; if (box && still > 0.3) { s.spill(at, box === 'bed' ? 64 : (garden.now.g.tank / 117) * 10 + 2); if (still > 0.65) pourAt(b, garden.now, ...at, 60 * dt); } else s.spill(); } else { still = 0; s.spill(); }
      s.show(garden.now, !!b.usb && on, q.finger);
      const t = performance.now(); if (t - shownAt > 160) { shownAt = t; const m = b.parts.filter((p) => p.def === 'soil').map((p) => felt(b, garden.now.g, p.uuid).toFixed(2)).join(), f = b.parts.filter((p) => p.def === 'float').map((p) => +raised(b, garden.now.g, p.uuid, q.finger)).join(); if (m !== last.m || f !== last.f) { last = { m, f }; setSense((k) => k + 1); } tick((k) => k + 1); }
      layout(s, dt, memo, seatOf, spot);
    };
    return () => { clearTimeout(idle); s.dispose(); scene.current = undefined; };
  }, []);
  useEffect(() => { if (!drag.current?.moved) redraw(bench); }, [bench, redraw]);
  useEffect(() => { scene.current?.select(pick); }, [pick, act]);
  useEffect(() => scene.current?.weather(sky), [sky]);
  useEffect(() => { if (pick && !isThing(pick) && !bench.parts.some((q) => q.uuid === pick) && !bench.jumpers.some((q) => q.uuid === pick)) setPick(undefined); }, [bench, pick]);
  useEffect(() => { if (!message) return; const t = setTimeout(() => setMessage(''), 5600); return () => clearTimeout(t); }, [message]);
  useEffect(() => { if (tool !== 'wire') { setPending(undefined); scene.current?.rubber(); } }, [tool]);

  /* ---------- აწყობის ნაბიჯები ---------- */
  const look: Look = useMemo(() => ({ b: bench, w: wiring(bench), coded: new Set(bench.coded ?? []) }), [bench]), at = useMemo(() => (bench.guide ? next(look) : undefined), [look, bench.guide]), task = at && stages[at[0]].tasks[at[1]], doneBefore = useRef(at);
  useEffect(() => { const was = doneBefore.current; doneBefore.current = at; if (!bench.guide || !was || (at && at[0] === was[0] && at[1] === was[1])) return; const fwd = !at || at[0] > was[0] || (at[0] === was[0] && at[1] > was[1]); if (!fwd) { setLesson(undefined); return; } feel.current.joy = performance.now() + 2600; setLesson({ i: was[0], k: was[1] }); setClue(''); }, [at?.[0], at?.[1], bench.guide]);
  const goals: Mark[] = useMemo(() => { if (!task || lesson) return []; const list: Mark[] = targets(task, bench).map((hole) => ({ hole, color: RINGS.hot, pulse: true })); return list; }, [task, bench, lesson]);
  const ringOf = (t?: typeof task): Mark[] => { const s = scene.current; if (!t?.to || !s) return []; const box = s.boxOf(t.to); if (!box) return []; return [{ at: [(box.min.x + box.max.x) / 2, 1, (box.min.z + box.max.z) / 2] as V, color: RINGS.hot, big: true, pulse: true }]; };
  const marksNow = useRef<Mark[]>([]); marksNow.current = [...goals, ...(lesson ? [] : ringOf(task))];
  useEffect(() => { if (!drag.current) scene.current?.marks(marksNow.current); });
  const auto = () => { if (!task) return; if (task.code) { pad.setCode(programs[task.code].code); setDock(true); setMessage('კოდი ქვედა პანელშია. ღილაკს „დაფაში ჩაწერა“ დააჭირეთ.'); return; } const b = perform(task, bench); if (b) edit(b); else setMessage('საჭირო ხვრელი უკვე დაკავებულია. ის დეტალი ან სადენი გადადეთ, რომელიც იქ დგას, ან შეერთება სხვა ხვრელებით გააკეთეთ.'); };

  /* ---------- შენიშვნები ---------- */
  const g = nat.g, soils = bench.parts.filter((q) => q.def === 'soil' && world(bench, q.uuid)), pumpOn = [...(scene.current?.spins ?? [])].some(([id, x]) => x > 0.25 && bench.parts.some((q) => q.uuid === id && q.def === 'pump')), way = wayOf(bench);
  const notes: { id: string; at?: string; text: ReactNode; act?: ReactNode }[] = [];
  for (const f of broken) notes.push({ id: `burn${f.uuid}`, at: f.uuid, text: <>{nameOf(bench, f.uuid)} დაიწვა. {f.label}: {eng(f.value, f.unit)}, დასაშვები კი {eng(f.max, f.unit)}-ია. {f.fix}</>, act: <button className="primary" onClick={() => { const [b] = renew(table.get().bench, f.uuid); edit(b); }}>ახლით შეცვლა</button> });
  if (supply) { const r = reading(supply.uuid); if (r && r.v['+'] - r.v['-'] < 0.3) notes.push({ id: 'short', at: supply.uuid, text: 'მოკლე ჩართვაა! პლიუსი და მინუსი ერთმანეთს პირდაპირ შეუერთდა. კვება გათიშეთ და ბოლო სადენი შეამოწმეთ.' }); }
  const cellShort = project.parts.find((q) => q.def === 'cell-liion' && Math.abs(reading(q.uuid)?.i['+'] ?? 0) > 3); if (cellShort) notes.push({ id: 'short', at: cellShort.uuid, text: 'აკუმულატორი მოკლედ არის ჩართული! ნამდვილი აკუმულატორი ამ დროს ცხელდება და შეიძლება აალდეს. მისი სადენი მაშინვე გამოაძვრეთ.' });
  if (!bench.guide && powered) {
    const out = soils.find((q) => medium(bench, q.uuid) === 'air'), dip = soils.find((q) => medium(bench, q.uuid) === 'water'), dry = bench.parts.find((q) => q.def === 'pump' && world(bench, q.uuid) && medium(bench, q.uuid) !== 'water');
    if (pumpOn && dry) notes.push({ id: 'dry', at: dry.uuid, text: 'ტუმბო ჰაერში ტრიალებს. წყალი მას აგრილებს, ამიტომ მშრალად მუშაობისას ის მალე გადახურდება.' });
    else if (pumpOn && g.flow > 1 && way.to === 'table') notes.push({ id: 'spill', at: 'hose', text: 'წყალი მაგიდაზე იღვრება! მილის ბოლო წვეთოვან მილს შეუერთეთ ან ყუთში ჩადეთ.' });
    else if (pumpOn && g.kink) notes.push({ id: 'kink', at: 'hose', text: 'ტუმბო მუშაობს, წყალი კი არ მოდის. სისტემა ნაკადს არ ზომავს, ამიტომ შეცდომას მხოლოდ რვა დოზის შემდეგ მიხვდება.' });
    else if (out) notes.push({ id: 'air', at: out.uuid, text: 'სენსორი ჰაერშია და დაფას სრულიად მშრალ მიწას აჩვენებს. დააკვირდით: რამდენი დოზის შემდეგ გაჩერდება სისტემა?' });
    else if (dip) notes.push({ id: 'dip', at: dip.uuid, text: 'სენსორი წყალშია, ამიტომ ჩვენება 100 პროცენტია. სანამ ის აქ არის, მცენარეს არავინ მორწყავს.' });
    else if (!enough({ ...g, float: 5 }) && g.tank < 500) notes.push({ id: 'low', at: 'tank', text: 'ავზში წყალი ცოტაა. ტივტივა ჩამოეშვა და სისტემა ტუმბოს აღარ ჩართავს. ავზი დოქით შეავსეთ.' });
    else if (!enough({ ...g, float: 1 }) ) notes.push({ id: 'empty', at: 'tank', text: 'ავზი დაცარიელდა.' });
  }
  const note = notes.find((q) => !quiet.includes(q.id)), live0 = notes.map((q) => q.id).join(); useEffect(() => { setQuiet((l) => (l.some((id) => !live0.split(',').includes(id)) ? l.filter((id) => live0.split(',').includes(id)) : l)); }, [live0]);
  useEffect(() => { if (note?.id.startsWith('burn')) feel.current.wow = performance.now(); }, [note?.id]);

  const mute = (id: string) => setQuiet((l) => [...l, id]), stageNow = at ? stages[at[0]] : undefined, past0 = lesson && stages[lesson.i].tasks[lesson.k];
  const thought: { id: string; tone: Tone; at?: string; body: ReactNode } | undefined = note ? { id: `n${note.id}`, tone: 'note', at: note.at, body: <><p>{note.text}</p><div className="labrow">{note.act}<button onClick={() => mute(note.id)}>გასაგებია</button></div></> }
    : bench.guide && past0?.why ? { id: `w${lesson!.i}${lesson!.k}`, tone: 'why', at: past0.at, body: <><p>{past0.why}</p><div className="labrow"><button className="primary" onClick={() => setLesson(undefined)}>{at && at[0] > lesson!.i ? 'შემდეგი ნაბიჯი' : 'შემდეგი'}</button></div></> }
    : bench.guide && at && task ? { id: `t${at.join()}${clue}`, tone: 'step', at: task.at, body: <>{at[1] === 0 && <p>{stageNow!.intro}</p>}<p><b>{task.text}</b></p>{clue === 'how' && <p>{how(task, goals.length > 0)}</p>}<div className="labrow">{clue !== 'how' && <button onClick={() => setClue('how')}>როგორ?</button>}<button onClick={auto}>{task.code ? 'კოდის გახსნა' : 'თქვენ გააკეთეთ'}</button></div></> }
    : bench.guide && !at && !quiet.includes('end') ? { id: 'end', tone: 'why', body: <><p><b>სისტემა აწყობილია!</b> ის მიწას თვითონ აკვირდება და მხოლოდ საჭირო დროს რწყავს. ახლა სცადეთ მისი მოტყუება ან გაუმჯობესება.</p><div className="labrow"><button className="primary" onClick={() => { edit({ ...bench, guide: undefined }, false); mute('end'); }}>გასაგებია</button><button onClick={() => openGuide(true)}>როგორ მუშაობს?</button></div></> }
    : hello && !bench.guide ? { id: 'hello', tone: 'hello', at: 'bed', body: <><p>სისტემა აწყობილია და მუშაობს. ყოველი ნივთი, სადენიც კი, ხელით გადაადგილდება. რა მოხდება, თუ სენსორს მიწიდან ამოიღებთ?</p><div className="labrow"><button className="primary" onClick={() => setHello(false)}>ვცდი</button><button onClick={() => start(apart(), true)}>თავიდან აწყობა</button></div></> }
    : undefined;
  const aim = useRef<{ id: string; at?: string }>({ id: '' }); aim.current = { id: thought?.id ?? '', at: thought?.at };

  /** რობოტის, ღრუბლის, ბარათისა და წარწერების ადგილი ყოველ კადრში. */
  const layout = (s: BenchScene, dt: number, memo: Seat, seatOf: Seat, spot: { id: string; n: number }) => {
    const el = host.current!, W = el.clientWidth, H = el.clientHeight, r0 = el.getBoundingClientRect(), d = drag.current, held = !!d?.moved || feel.current.down, centre = (id?: string): V | undefined => { if (!id) return undefined; const o = s.boxOf(id.split('|')[0]); return o && [(o.min.x + o.max.x) / 2, Math.min(60, (o.min.y + o.max.y) / 2), (o.min.z + o.max.z) / 2]; };
    const pts = s.spread().map((p): [number, number, number] => [...s.screenOf(p), 1.6]), c = card.current, cr = c && !c.dataset.away ? c.getBoundingClientRect() : undefined, sr = set0.current?.getBoundingClientRect(), boxes: [number, number, number, number][] = [cr, sr].flatMap((q): [number, number, number, number][] => (q?.width ? [[q.left - r0.left, q.top - r0.top, q.width, q.height]] : [])), B = s.bot!, F = feel.current, goal = centre(aim.current.at), to: [number, number] = aim.current.at === 'code' ? [W * 0.3, H] : goal ? s.screenOf(goal) : aim.current.at === 'wires' ? s.screenOf([440, 10, 60]) : s.screenOf([0, 30, 0]), hand = held && F.pointer ? [F.pointer[0] - r0.left, F.pointer[1] - r0.top] as const : undefined, all = hand ? [...pts, [hand[0], hand[1], 7] as [number, number, number]] : pts; if (goal) pts.push([to[0], to[1], 3]); B.size = 74;
    const bubble = cloud.current; if (bubble) { const p = hover(bubble, to, [W, H], B.size, all, boxes, memo, aim.current.id, dt, held, aim.current.id === 'end'); if (!held || Math.hypot(p[0] - B.x, p[1] - B.y) > 90) B.move(p[0], p[1], dt, held); if (dots.current) trail(bubble, dots.current, memo, [B.x, B.y - B.size * 0.2], B.size); } else if (!held) { const p = corner([W, H], B.size, all, boxes, seatOf); B.move(p[0], p[1], dt); }
    B.gaze = hand ? [hand[0], hand[1]] : bubble ? to : undefined; const t = performance.now(); B.mood = (t - F.wow < 2200 ? 'wow' : t < F.joy ? 'joy' : d?.moved ? 'calm' : 'calm') as Mood; const btn = botBox.current; if (btn) btn.style.transform = `translate(${(B.x - B.size * 0.5).toFixed(1)}px,${(B.y - B.size * 0.62).toFixed(1)}px)`;
    for (const q of tags.current?.children ?? []) { const id = (q as HTMLElement).dataset.id!, o = s.boxOf(id); (q as HTMLElement).hidden = !o; if (!o) continue; const [x, y] = s.screenOf([(o.min.x + o.max.x) / 2, o.max.y + 6, o.min.z]); (q as HTMLElement).style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; }
    const id = now.current.pick; if (c && id) {
      const o = s.boxOf(id) ?? s.boxOf(id.split('|')[0]); if (!o) return; const cs = [o.min.x, o.max.x].flatMap((x) => [o.min.y, o.max.y].flatMap((y) => [o.min.z, o.max.z].map((z) => s.screenOf([x, y, z])))), x0 = Math.min(...cs.map((p) => p[0])), x1 = Math.max(...cs.map((p) => p[0])), y0 = Math.min(...cs.map((p) => p[1])), y1 = Math.max(...cs.map((p) => p[1])), w = c.offsetWidth, h = Math.min(c.offsetHeight, H - 24), fit = (x: number, y: number): [number, number] => [Math.max(38, Math.min(W - w - 12, x)), Math.max(12, Math.min(H - h - 12, y))], ym = (y0 + y1) / 2 - h / 2, spots = [fit(x1 + 18, ym), fit(x0 - w - 18, ym), fit(W, 48), fit(W, H), fit(0, 0), fit(0, H)];
      const cost = spots.map(([x, y], k) => k * 0.12 + Math.hypot(Math.max(x - x1, 0, x0 - x - w), Math.max(y - y1, 0, y0 - y - h)) / 500 + over([x, y, w, h], [x0, y0, x1 - x0, y1 - y0]) / 9000 + pts.reduce((a, [px, py]) => a + (px > x - 6 && px < x + w + 6 && py > y - 6 && py < y + h + 6 ? 0.45 : 0), 0)), best = cost.indexOf(Math.min(...cost)); if (spot.id !== id || cost[spot.n] > cost[best] + 1) { spot.id = id; spot.n = best; } const [x, y] = spots[spot.n]; c.style.transform = `translate(${Math.round(x)}px,${Math.round(y + el.offsetTop)}px)`; c.style.maxHeight = `${H - 24}px`;
    }
  };

  /* ---------- ხელით მოქმედება ---------- */
  const preview = (b: Bench, held?: Held) => { now.current.bench = b; setShown(b); redraw(b, held); };
  const begin = (id: string, e: { clientX: number; clientY: number }, from: Bench, baseB: Bench, fresh: boolean, tall = 0): Drag => {
    const q = partOf(baseB, id), s = scene.current!, w = world(baseB, id), inside = !!baseB.at[id]?.in, h = fresh ? 0 : tall, p = s.onTable(e.clientX, e.clientY, h), onIt = q && onTheBoard(q), shape = onIt ? q.board : undefined, bp = onIt ? s.onBoard(e.clientX, e.clientY) : undefined, m = shape && middle(shape);
    return { k: 'item', id, from, base: baseB, dx: w && p && !fresh ? w.x - p[0] : 0, dz: w && p && !fresh ? w.z - p[1] : 0, h, inside, x: e.clientX, y: e.clientY, moved: false, fresh, rot: shape && q ? turnOf(defOf(q.def), shape) : 0, shape, grab: m && bp ? [bp[0] - m[0], bp[1] - m[1]] : [0, 0] };
  };
  const grabNew = (e: React.PointerEvent, def: string, params: Params = {}) => { if (e.button || !scene.current) return; (e.target as HTMLElement).releasePointerCapture?.(e.pointerId); const b = table.get().bench, [c, id] = add(b, def, params); drag.current = begin(id, e, b, c, true); };
  const grabShelf = (e: React.PointerEvent, id: string) => { if (e.button || !scene.current) return; (e.target as HTMLElement).releasePointerCapture?.(e.pointerId); const b = table.get().bench; drag.current = begin(id, e, b, b, true); };
  /** უბრალო დაჭერისას ნივთი თავისუფალ ადგილას დგება. */
  const putDown = (id: string, b = table.get().bench) => { const home = id === 'bed' ? [-98, -92] : id === 'tank' ? [118, -90] : id === 'board' ? [0, 60] : id === 'bank' ? [-292, 62] : id === 'jug' ? [-430, -190] : id === 'meter' ? [-400, 190] : id.startsWith('plant') && b.at.bed ? [b.at.bed.x, b.at.bed.z] : id === 'line' && b.at.bed ? [b.at.bed.x, b.at.bed.z] : [-120, 190]; if (id === 'hose') return edit({ ...b, at: { ...b.at, hose: { x: 40, z: 230 } } }); if (id.startsWith('drip')) { const { [id]: _, ...rest } = b.at; return edit({ ...b, at: rest }); } edit({ ...b, at: { ...b.at, [id]: { ...landing(b, id, home[0], home[1]) } } }); setPick(id); };

  useEffect(() => {
    const el = host.current!, S = () => scene.current;
    const wireColor = (a: string, c: string) => now.current.color ?? (/^[FB]P/.test(a + ' ' + c) || / [FB]P/.test(a + ' ' + c) ? WIRES[0] : /^[FB]N/.test(a) || /^[FB]N/.test(c) ? WIRES[1] : WIRES[2 + (table.get().bench.jumpers.length % 5)]);
    const inPalette = (e: PointerEvent) => !!palette.current?.contains(document.elementFromPoint(e.clientX, e.clientY));
    const near = (e: PointerEvent, id: string, px: number, at?: V) => { const s = S()!, r = el.getBoundingClientRect(), o = at ? undefined : s.boxOf(id), p = at ?? (o && [(o.min.x + o.max.x) / 2, (o.min.y + o.max.y) / 2, (o.min.z + o.max.z) / 2] as V); if (!p) return false; const [x, y] = s.screenOf(p); return Math.hypot(e.clientX - r.left - x, e.clientY - r.top - y) < px; };
    const join = (a: string, c: string) => { const b = table.get().bench; if (a === c) return; const t = taken(b, c); if (t) return setMessage(`ხვრელი ${c} დაკავებულია, იქ უკვე ${t} დევს. იმავე ზოლში სხვა ხვრელი აირჩიეთ.`); edit({ ...b, jumpers: [...b.jumpers, newJumper(a, c, wireColor(a, c))] }); setMessage(''); };

    /** ნივთი ხელშია: სად იქნება, თუ ახლა გავუშვებთ. */
    const carryItem = (d: Extract<Drag, { k: 'item' }>, e: PointerEvent, drop = false): { b: Bench; h?: Held; marks?: Mark[] } => {
      const s = S()!, q = partOf(d.base, d.id); d.bad = undefined; if (inPalette(e)) { setToShelf(true); d.away = true; return { b: d.fresh && !own(d.id) ? d.from : shelve(d.base, d.id) }; } setToShelf(false); d.away = false;
      if (q && !leaded(q.def) && d.base.at.board) {
        const p = s.onBoard(e.clientX, e.clientY), def = defOf(q.def); if (s.nearBoard(p, 4)) {
          const o: Point = [p![0] - d.grab[0], p![1] - d.grab[1]]; let board: Part['board'] | undefined; if (twoRow(def)) board = seat(def, o, d.rot, 40, 'full'); else { const shape = d.shape ?? placeAt(def, holeOf('c30'), d.rot, 'full')!, m = middle(shape), first = holeOf(Object.values(shape).flat()[0]), to = nearestHole(first.x + o[0] - m[0], first.z + o[1] - m[1], 4.5, 'full'); board = to && shift(def, shape, first, to, 'full'); }
          if (board) { const clean = lift(d.base, d.id), ok = fits(onBoard(clean), def, board, d.id), ids = Object.values(board).flat(), color = ok ? RINGS.ok : RINGS.no, marks = (ids.length > 8 ? [ids[0], ids[ids.length >> 1], ids.at(-1)!] : ids).map((hole): Mark => ({ hole, color })); if (ok) return { b: plant(clean, d.id, board)!, h: { id: d.id, over: true }, marks }; d.bad = misfit(onBoard(clean), def, board, d.id)?.text ?? 'აქ ვერ ჩაჯდება.'; const { [d.id]: _, ...at } = clean.at; return { b: { ...clean, at, parts: clean.parts.map((x) => (x.uuid === d.id ? { ...x, board } : x)) }, h: { id: d.id, over: true, bad: true }, marks: marks.map((m) => ({ ...m, color: RINGS.no })) }; }
        }
      }
      /* ყუთისა და ავზის თავზე ნივთს მაღლა ვხედავთ, მაგიდაზე კი დაბლა: სიბრტყე ამის მიხედვით იცვლება */ const RIM = 70, fits0 = q?.def === 'soil' || q?.def === 'pump' || q?.def === 'float' || d.id.startsWith('plant') || d.id === 'line'; if (fits0) { const c = s.onTable(e.clientX, e.clientY, d.inside ? d.h : RIM), on = s.hit(e.clientX, e.clientY, d.id)?.id ?? '', box = on === 'bed' || on === 'tank' ? on : d.base.at[on]?.in, c1 = c && ([c[0] + (d.inside ? d.dx : 0), c[1] + (d.inside ? d.dz : 0)] as Point), c2 = c1 && box ? pull(d.base, box, ...c1) : c1, b = c2 && place(d.base, d.id, c2[0], c2[1], false); if (b?.at[d.id]?.in) return { b, h: { id: d.id } }; }
      const p = s.onTable(e.clientX, e.clientY, d.inside ? 6 : d.h) ?? [0, 0]; if (d.id === 'hose') return { b: { ...d.base, at: { ...d.base.at, hose: { x: p[0], z: p[1] } }, ends: d.base.hose.from || d.base.hose.to ? d.base.ends : { ...d.base.ends, 'hose|a': [p[0] + 50, p[1] - 10], 'hose|b': [p[0] - 40, p[1] + 20] } }, h: { id: 'hose' } };
      if (d.id.startsWith('drip')) { const { [d.id]: _, ...at } = d.base.at; return { b: { ...d.base, at } }; } const b = place(d.base, d.id, p[0] + (d.inside ? 0 : d.dx), p[1] + (d.inside ? 0 : d.dz), drop); return { b, h: { id: d.id } };
    };
    const carryEnd = (d: Extract<Drag, { k: 'end' }>, e: PointerEvent): { b: Bench; h: Held; marks?: Mark[] } => {
      const s = S()!, [id, pin] = d.key.split('|'), b = d.from, p = s.onBoard(e.clientX, e.clientY), nearB = b.at.board && s.nearBoard(p, 3), at = s.onTable(e.clientX, e.clientY, nearB ? 9 : 6) ?? [0, 0]; d.bad = undefined;
      if (id === 'hose') { const off: Bench = { ...b, hose: pin === 'a' ? { ...b.hose, from: undefined } : { ...b.hose, to: undefined } }, hit = s.hit(e.clientX, e.clientY, 'hose'); if (pin === 'a') { const m = b.parts.find((q) => q.def === 'pump' && world(b, q.uuid) && (hit?.id === q.uuid || near(e, q.uuid, 46))); if (m) return { b: { ...off, hose: { ...off.hose, from: m.uuid } }, h: { id: '' } }; } else if (world(b, 'line')) { const w = world(b, 'line')!, a = (w.rot * Math.PI) / 180; if (hit?.id === 'line' || near(e, 'line', 48, [w.x + 104 * Math.cos(a), b.at.line?.in ? 87 : 27, w.z + 104 * Math.sin(a)])) return { b: { ...off, hose: { ...off.hose, to: true } }, h: { id: '' } }; } return { b: { ...off, ends: { ...off.ends, [d.key]: at } }, h: { id: d.key } }; }
      if (id === 'usb') { const m = b.parts.find((q) => q.def === 'nano' && onTheBoard(q) && (s.hit(e.clientX, e.clientY, 'usb')?.id === q.uuid || near(e, q.uuid, 50))); if (m) return { b: { ...b, usb: m.uuid }, h: { id: '' } }; return { b: { ...b, usb: undefined, ends: { ...b.ends, 'usb|': at } }, h: { id: 'usb|' } }; }
      const off: Bench = id === 'meter' ? { ...b, meter: { ...b.meter, [pin]: undefined } } : plug(b, id, pin), hole = nearB ? s.holeAt(e.clientX, e.clientY, 2.4)?.id : undefined;
      if (hole) { const t = taken(off, hole); if (!t) return { b: id === 'meter' ? { ...off, meter: { ...off.meter, [pin]: hole } } : plug(off, id, pin, hole), h: { id: '' }, marks: [{ hole, color: RINGS.ok }] }; d.bad = `ხვრელი ${hole} დაკავებულია, იქ უკვე ${t} დევს.`; return { b: { ...off, ends: { ...off.ends, [d.key]: at } }, h: { id: d.key, y: 22 }, marks: [{ hole, color: RINGS.no }] }; }
      return { b: { ...off, ends: { ...off.ends, [d.key]: at } }, h: { id: d.key, y: nearB ? 21 : 12 } };
    };

    const down = (e: PointerEvent) => {
      const s = S(); if (!s || e.target !== s.canvas || !e.isPrimary) return; if (e.button === 2 && drag.current) return; if (e.button) return; feel.current.down = true; feel.current.pointer = [e.clientX, e.clientY]; setMenu(''); const b = table.get().bench, { tool: t, view: v, pick: sel, pending: pend } = now.current, own0 = () => { s.controls.enabled = false; }; s.controls.enabled = true;
      const hole = b.at.board ? s.holeAt(e.clientX, e.clientY)?.id : undefined, hit = s.hit(e.clientX, e.clientY), x = e.clientX, y = e.clientY;
      if (t === 'wire') { if (!hole) return; own0(); if (pend) { join(pend, hole); setPending(undefined); s.rubber(); return; } const c = taken(b, hole); if (c) return setMessage(`ხვრელი ${hole} დაკავებულია, იქ უკვე ${c} დევს.`); drag.current = { k: 'wire', from: hole, x, y, moved: false }; return; }
      if (!hit) { setPick(undefined); return; }
      if (hit.take) { const [, , def, params] = TRAY[+hit.take], [c, id] = add(b, def, params); own0(); drag.current = begin(id, e, b, c, true); return; }
      if (hit.end) { own0(); setPick(hit.end.startsWith('usb') ? 'bank' : hit.id); drag.current = { k: 'end', key: hit.end, from: b, x, y, moved: false }; return; }
      if (hit.id === 'wires') { own0(); setTool('wire'); setPick(undefined); setMessage('ჯერ ერთ ხვრელს დააჭირეთ, შემდეგ კი მეორეს. Esc სადენს უკან აბრუნებს.'); return; }
      if (hit.id === 'tray') { setPick(undefined); return; }
      // სადენის ბოლო ცალკე გადადის, შუა ნაწილი კი იღუნება
      const j = b.jumpers.find((q) => q.uuid === hit.id) ?? (sel ? b.jumpers.find((q) => q.uuid === sel && (q.from === hole || q.to === hole)) : undefined); if (j) { own0(); setPick(j.uuid); const close = s.holeAt(x, y, 2.3)?.id, p = s.onBoard(x, y, 11); if (close === j.from || close === j.to) drag.current = { k: 'leg', id: j.uuid, hole: close, from: b, x, y, moved: false }; else if (p) { const via = j.via ?? [], k = via.findIndex((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 3.5); drag.current = { k: 'bend', id: j.uuid, index: k >= 0 ? k : bendIndex([holeOf(j.from).x, holeOf(j.from).z], via, [holeOf(j.to).x, holeOf(j.to).z], p), fresh: k < 0, from: b, x, y, moved: false }; } return; }
      const q = partOf(b, hit.id); if (q?.def === 'nano' && hit.key && q.board.TX) { own0(); setPick(q.uuid); sim.current?.reset(q.uuid); setMessage('დაფა გადაიტვირთა.'); return; }
      if (hit.id === 'board') { if (v === 'board') { setPick(hole && !taken(b, hole) ? undefined : 'board'); if (hole && !taken(b, hole)) { own0(); drag.current = { k: 'wire', from: hole, x, y, moved: false }; } return; } }
      own0(); setPick(hit.id); if (q?.def === 'button' && onTheBoard(q)) { edit({ ...b, parts: b.parts.map((p) => (p === q ? { ...p, control: 1 } : p)) }, false); }
      drag.current = begin(hit.id, e, b, b, false, Math.max(0, hit.point.y));
    };
    const move = (e: PointerEvent) => {
      const s = S(); if (!s) return; feel.current.pointer = [e.clientX, e.clientY]; const d = drag.current, label = tip.current!, { pending: pend, tool: t } = now.current, say = (text: string) => { label.textContent = text; label.hidden = !text; if (text) { const r = el.getBoundingClientRect(); label.style.transform = `translate(${Math.min(r.width - 250, e.clientX - r.left + 16)}px, ${e.clientY - r.top + 18}px)`; } };
      if (d) {
        if (!d.moved) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) return; d.moved = true; setCarry(true); setHello(false); s.canvas.style.cursor = 'grabbing'; }
        if (d.k === 'item') { const r = carryItem(d, e); d.next = r.b; preview(r.b, d.away ? undefined : r.h); s.marks(r.marks ?? []); say(d.bad ?? ''); }
        else if (d.k === 'end') { const r = carryEnd(d, e); d.next = r.b; preview(r.b, r.h.id ? r.h : undefined); s.marks(r.marks ?? marksNow.current); say(d.bad ?? ''); }
        else if (d.k === 'wire') { const p = s.onBoard(e.clientX, e.clientY, 11), h = s.holeAt(e.clientX, e.clientY, 2.2)?.id, ok = h && h !== d.from && !taken(table.get().bench, h); s.rubber(d.from, p, wireColor(d.from, h ?? ''), ok ? h : undefined); s.marks(h && h !== d.from ? [{ hole: h, color: ok ? RINGS.ok : RINGS.no }] : [], h); say(h ?? ''); }
        else if (d.k === 'leg') { const h = s.holeAt(e.clientX, e.clientY, 4)?.id, j = d.from.jumpers.find((q) => q.uuid === d.id)!, other = j.from === d.hole ? j.to : j.from; d.next = undefined; d.bad = undefined; if (inPalette(e)) { setToShelf(true); d.next = { ...d.from, jumpers: d.from.jumpers.filter((q) => q !== j) }; preview(d.next); return; } setToShelf(false); if (h && h !== other) { const c = taken(d.from, h, d.id); if (c) d.bad = `ხვრელი ${h} დაკავებულია, იქ უკვე ${c} დევს.`; else { d.next = { ...d.from, jumpers: d.from.jumpers.map((q) => (q === j ? (j.from === d.hole ? { ...j, from: h } : { ...j, to: h }) : q)) }; preview(d.next); } s.marks([{ hole: h, color: c ? RINGS.no : RINGS.ok }]); } say(d.bad ?? h ?? ''); }
        else { const p = s.onBoard(e.clientX, e.clientY, 11), j = d.from.jumpers.find((q) => q.uuid === d.id)!; if (!p) return; const via = [...(j.via ?? [])], line = [[holeOf(j.from).x, holeOf(j.from).z] as Point, ...via, [holeOf(j.to).x, holeOf(j.to).z] as Point]; via.splice(d.index, d.fresh ? 0 : 1, alignBend(p, [line[d.index], line[d.index + (d.fresh ? 1 : 2)]])); d.next = { ...d.from, jumpers: d.from.jumpers.map((q) => (q === j ? { ...j, via } : q)) }; preview(d.next); }
        return;
      }
      if (e.target !== s.canvas || e.pointerType !== 'mouse') { label.hidden = true; return; } if (e.buttons) { label.hidden = true; return; }
      const b = table.get().bench, hole = b.at.board ? s.holeAt(e.clientX, e.clientY)?.id : undefined, hit = s.hit(e.clientX, e.clientY), volts = (h: string) => (now.current.running && sim.current ? ` · ${eng(sim.current.holeVoltage(h), 'V').replace('.', ',')}` : '');
      if (t === 'wire') { s.canvas.style.cursor = 'crosshair'; if (pend) { const p = s.onBoard(e.clientX, e.clientY, 11), ok = hole && hole !== pend && !taken(b, hole); s.rubber(pend, p, wireColor(pend, hole ?? ''), ok ? hole : undefined); } s.marks(marksNow.current, hole); say(hole ? `${hole}${volts(hole)}` : ''); return; }
      const bare0 = hit?.id === 'board' && hole && !taken(b, hole); s.marks(marksNow.current, hit?.id === 'board' ? hole : undefined); s.canvas.style.cursor = !hit ? '' : bare0 && now.current.view === 'board' ? 'crosshair' : hit.id === 'tray' && !hit.take ? '' : 'grab';
      let text = ''; if (hit) { const [id, pin] = (hit.end ?? '').split('|'), q = partOf(b, hit.id); text = hit.take ? `${defOf(TRAY[+hit.take][2]).name}${TRAY[+hit.take][2] === 'resistor' ? `, ${eng(TRAY[+hit.take][3].resistance, 'Ω')}` : ''}` : hit.end ? (id === 'usb' ? 'USB კაბელი' : id === 'hose' ? (pin === 'a' ? 'მილის ბოლო ტუმბოსკენ' : 'მილის ბოლო მიწისკენ') : id === 'meter' ? (pin === 'red' ? 'წითელი შუპი' : 'შავი შუპი') : `${nameOf(b, hit.id)}: ${pin}`) : hit.id === 'wires' ? 'სადენების კონა' : hit.id === 'tray' ? 'დეტალების უჯრა' : hit.id === 'board' && hole ? `${hole}${volts(hole)}` : q ? `${nameOf(b, hit.id)}${q.def === 'resistor' ? `, ${defOf(q.def).valueText(q.params)}` : ''}` : b.jumpers.some((x) => x.uuid === hit.id) ? `სადენი: ${b.jumpers.find((x) => x.uuid === hit.id)!.from} და ${b.jumpers.find((x) => x.uuid === hit.id)!.to}` : things[hit.id]?.name ?? ''; } say(text);
    };
    const finish = () => { drag.current = undefined; setCarry(false); setToShelf(false); setShown(undefined); now.current.bench = table.get().bench; const s = S(); if (s) { s.controls.enabled = true; s.rubber(); s.canvas.style.cursor = ''; redraw(table.get().bench); s.marks(marksNow.current); } tip.current!.hidden = true; };
    const up = (e: PointerEvent) => {
      feel.current.down = false; const d = drag.current, s = S(); const cur = table.get().bench; if (cur.parts.some((q) => q.def === 'button' && q.control === 1)) edit({ ...cur, parts: cur.parts.map((q) => (q.def === 'button' ? { ...q, control: 0 } : q)) }, false); if (!d || !s) return;
      if (!d.moved) {
        drag.current = undefined; s.controls.enabled = true; if (d.k === 'wire') { if (now.current.tool === 'wire') setPending(d.from); else { setTool('wire'); setPending(d.from); } return; }
        if (d.k === 'item' && d.fresh) { if (own(d.id) && !partOf(d.base, d.id)?.board.length) putDown(d.id, d.base); else { edit({ ...d.base, at: { ...d.base.at, [d.id]: landing(d.base, d.id, -120, 190) } }); setPick(d.id); } return; }
        if (d.k === 'item') { const q = partOf(cur, d.id), t = e.timeStamp; if (q?.def === 'switch' && onTheBoard(q)) edit({ ...cur, parts: cur.parts.map((p) => (p === q ? { ...p, control: q.control ? 0 : 1 } : p)) }, false); if (press.current.id === d.id && t - press.current.t < 380) { if (d.id === 'board' || (q && onTheBoard(q))) { setView('board'); s.view('board'); } else s.focus(d.id); } press.current = { t, id: d.id }; } return;
      }
      if (d.k === 'wire') { const h = s.holeAt(e.clientX, e.clientY, 2.2)?.id; finish(); if (h && h !== d.from) join(d.from, h); return; }
      let b = d.next; if (d.k === 'item') { b = d.bad ? undefined : carryItem(d, e, true).b; if (d.bad) setMessage(d.bad); else if (!d.away) setPick(d.id); else setPick(undefined); } else if (d.k === 'end' && d.bad) setMessage(d.bad); else if (d.k === 'leg' && d.bad) setMessage(d.bad);
      drag.current = undefined; if (b && b !== d.from) edit(b); finish();
    };
    const cancel = () => { feel.current.down = false; if (drag.current) finish(); };
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input:not([type=range]), select, textarea, [contenteditable=true], .cm-editor') || now.current.guide) return; const ctrl = e.ctrlKey || e.metaKey, b = table.get().bench, id = now.current.pick, d = drag.current;
      if (ctrl && e.code === 'KeyZ') { e.preventDefault(); if (e.shiftKey) table.redo(); else table.undo(); } else if (ctrl && e.code === 'KeyY') { e.preventDefault(); table.redo(); } else if (ctrl) return;
      else if (e.code === 'Escape') { if (d) cancel(); setTool('hand'); setPending(undefined); setPick(undefined); setMenu(''); } else if (e.code === 'KeyW') setTool('wire');
      else if (e.code === 'KeyR' && d?.k === 'item') { d.rot = (d.rot + 90) % 360; if (d.shape) { const q = partOf(d.base, d.id)!; d.shape = spin(defOf(q.def), d.shape, 1, 'full') ?? d.shape; } const p = feel.current.pointer; if (p && d.moved) move(new PointerEvent('pointermove', { clientX: p[0], clientY: p[1] })); } else if (e.code === 'KeyR' && id) turnIt(id); else if ((e.code === 'Delete' || e.code === 'Backspace') && id) remove(id, b);
    };
    const menuOff = (e: MouseEvent) => { if (drag.current) { e.preventDefault(); } };
    el.addEventListener('pointerdown', down, true); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', cancel); addEventListener('blur', cancel); addEventListener('keydown', key); el.addEventListener('contextmenu', menuOff);
    return () => { el.removeEventListener('pointerdown', down, true); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel); removeEventListener('blur', cancel); removeEventListener('keydown', key); el.removeEventListener('contextmenu', menuOff); };
  }, []);

  const remove = (id: string, b = table.get().bench) => { if (b.jumpers.some((j) => j.uuid === id)) edit({ ...b, jumpers: b.jumpers.filter((j) => j.uuid !== id) }); else if (id !== 'wires' && id !== 'tray') edit(own(id) ? shelve(b, id) : erase(b, id)); setPick(undefined); };
  const turnIt = (id: string) => { const b = table.get().bench, q = partOf(b, id); if (q && onTheBoard(q)) { const d = defOf(q.def); for (let i = 1; i < 4; i++) { const board = spin(d, q.board, i, 'full'), c = board && plant(b, id, board); if (c) return edit(c); } return setMessage('ამ ადგილას შემობრუნება ვერ ხერხდება, რადგან მეზობელი ხვრელები დაკავებულია.'); } edit(rotate(b, id, 45)); };
  const start = (b: Bench, water = false) => { if (water) garden.now = Object.assign(garden.now, nature()); scene.current?.heal(); setLesson(undefined); setClue(''); setQuiet([]); setHello(false); setPick(undefined); setMenu(''); setView('table'); scene.current?.view('table'); if (b.guide) setDock(false); edit(b); if (b.program && b.program.code !== pad.code) pad.setCode(b.program.code); };
  const change = (f: (x: typeof nat) => void) => { f(garden.now); tick((k) => k + 1); }, setPart = (id: string, c: Partial<Part>, track = true) => { const b = table.get().bench; edit({ ...b, parts: b.parts.map((q) => (q.uuid === id ? { ...q, ...c } : q)) }, track); };
  const save = () => { const url = URL.createObjectURL(new Blob([pack(bench)], { type: 'application/json' })); Object.assign(document.createElement('a'), { href: url, download: `${bench.title.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'project'}.json` }).click(); setTimeout(() => URL.revokeObjectURL(url), 10000); };
  const load = async (f?: File) => { if (!f) return; try { if (f.size > 2e6) throw new Error('ფაილი ძალიან დიდია.'); start(parse(await f.text())); } catch (e) { setMessage((e as Error).message); } };
  /** წრედი სახელოსნოში იხსნება; დაბრუნების ღილაკი ისევ ამ ოთახში მოდის. */
  const shop = (id: string) => { const c = circuits[id as CircuitId], d = drawings[id]; store.open(d ? withSheet(c, d) : c, { id: 'irrigation', title: bench.title, page: 'projects' }); location.hash = 'workshop'; };
  const shopAll = () => { const p = circuit(bench, nat), whole = p.parts.filter((q) => Object.values(q.board).flat().every((h) => h[0] !== 'X')), spots: Record<string, Point> = { soil: [-46, -76], float: [44, -76], pump: [126, -78] }; store.open({ ...p, uuid: newId(), instruments: [], parts: whole.map((q) => ({ ...q, ...(spots[q.def] ? { at: spots[q.def] } : q.def === 'cell-liion' ? { at: [155, 0] as Point } : {}) })) }, { id: 'irrigation', title: bench.title, page: 'projects' }); location.hash = 'workshop'; };
  const principle = ({ def, article }: { def?: string; article?: string }) => <>{def && PRINCIPLE[def] && <button onClick={() => shop(PRINCIPLE[def])}>წრედი სახელოსნოში</button>}{(article ?? (def && defOf(def).article)) && <Learn id={article ?? defOf(def!).article} />}</>;

  /* ---------- ნივთის ბარათი ---------- */
  const body = (id: string): { title: string; body: ReactNode } | undefined => {
    const j = bench.jumpers.find((q) => q.uuid === id); if (j) { const v = running && sim.current ? sim.current.holeVoltage(j.from) : undefined; return { title: 'სადენი', body: <><p className="fine">{j.from} და {j.to} ხვრელებს აკავშირებს. ბოლოს სხვა ხვრელში გადაიტანთ, შუა ნაწილს კი გაწევით მოღუნავთ.</p>{v !== undefined && <dl><Row k="ძაბვა GND-ის მიმართ" v={`${n(v, 2)} V`} /></dl>}<div className="colors" role="group" aria-label="ფერი">{WIRES.map((c) => <button key={c} aria-label={`ფერი ${c}`} aria-pressed={j.color === c} style={{ background: c }} onClick={() => edit({ ...bench, jumpers: bench.jumpers.map((q) => (q === j ? { ...q, color: c } : q)) })} />)}</div><div className="labrow">{!!j.via?.length && <button onClick={() => edit({ ...bench, jumpers: bench.jumpers.map((q) => { if (q !== j) return q; const { via: _, ...rest } = q; return rest; }) })}>გასწორება</button>}<button onClick={() => remove(id)}>წაშლა</button></div></> }; }
    const away = <button onClick={() => remove(id)}>{own(id) ? 'თაროზე დადება' : 'წაშლა'}</button>, turnB = <button onClick={() => turnIt(id)} title="კლავიატურაზე: R">შემობრუნება</button>, t = things[id];
    if (t) {
      if (!world(bench, id) && !id.startsWith('drip') && id !== 'hose') return undefined; const i = +id.slice(-1);
      if (id.startsWith('plant')) { const k = slotOf(bench, id), s = k >= 0 ? g.spots[k] : undefined; return { title: t.name, body: <><p className="fine">{s ? t.about : 'ფესვები ჰაერშია. თუ მცენარე მალე არ დარგეთ, ის დაჭკნება.'}</p><dl><Row k="მდგომარეობა" v={looks({ ...(s ?? g.spots[0]), vigor: nat.vigor[i], m: s?.m ?? 0 })} />{s && <><Row k="ტენიანობა ფესვებთან" v={`${n(s.m * 100)} %`} /><Row k="წყლის ხარჯი დღეში" v={`${n(thirst(s, sky))} მლ`} /></>}</dl><div className="labrow">{nat.vigor[i] < 0.6 && <button onClick={() => change((x) => { x.vigor[i] = 1; })}>ახალი ნერგი</button>}{away}</div></> }; }
      if (id.startsWith('drip')) { const open = bench.valves[i]; return { title: t.name, body: <><p className="fine">{t.about}</p><dl><Row k="ონკანი" v={open ? 'ღიაა' : 'დაკეტილია'} /><Row k="ტენიანობა ქვემოთ" v={`${n(g.spots[i].m * 100)} %`} /></dl><div className="labrow"><button onClick={() => edit({ ...bench, valves: bench.valves.map((v, k) => (k === i ? !v : v)) })}>{open ? 'ონკანის დაკეტვა' : 'ონკანის გახსნა'}</button>{away}</div></> }; }
      if (id === 'bed') return { title: t.name, body: <><p className="fine">{t.about}</p><dl>{g.spots.map((s, k) => <Row key={k} k={`ადგილი ${k + 1}`} v={`${n(s.m * 100)} %`} />)}{g.spilt > 1 && <Row k="მაგიდაზე დაიღვარა" v={`${n(g.spilt)} მლ`} />}</dl><div className="labrow"><button onClick={() => change((x) => pour(x.g, 100))}>100 მლ წყალი</button><button onClick={() => change((x) => x.g.spots.forEach((s) => { s.m = 0.1; s.top = 0; }))}>გამოშრობა</button>{turnB}{away}</div></> };
      if (id === 'tank') return { title: t.name, body: <><p className="fine">{t.about}</p><dl><Row k="წყლის დონე" v={`${n(level(g), 1)} სმ`} /><Row k="მოცულობა" v={`${n(g.tank)} მლ`} /></dl><div className="labrow"><button onClick={() => change((x) => { x.g.tank = FULL; })}>შევსება</button><button onClick={() => change((x) => { x.g.tank = Math.max(0, x.g.tank - 300); })}>300 მლ-ის ამოღება</button>{turnB}{away}</div></> };
      if (id === 'hose') return { title: t.name, body: <><p className="fine">{t.about} ბოლოს მაუსით მოჰკიდეთ და სხვაგან გადაიტანეთ.</p><dl><Row k="ტუმბოსთან" v={bench.hose.from ? 'შეერთებულია' : 'მოხსნილია'} /><Row k="წვეთოვან მილთან" v={bench.hose.to ? 'შეერთებულია' : 'მოხსნილია'} /><Row k="ნაკადი" v={`${n(g.flow, 1)} მლ/წმ`} /></dl><div className="labrow"><button onClick={() => edit({ ...bench, hose: { ...bench.hose, kink: bench.hose.kink ? undefined : true } })}>{bench.hose.kink ? 'მილის გასწორება' : 'მილის გადაკეცვა'}</button>{away}</div></> };
      if (id === 'meter') return { title: t.name, body: <><output className="lcd">{meterText}</output><div className="segmented" role="group" aria-label="რეჟიმი">{([['V', 'ძაბვა'], ['A', 'დენი']] as [MeterMode, string][]).map(([m, text]) => <button key={m} aria-pressed={bench.meter.mode === m} onClick={() => edit({ ...bench, meter: { ...bench.meter, mode: m } })}>{text}</button>)}</div><p className="fine">{t.about}</p><dl><Row k="წითელი შუპი" v={bench.meter.red ?? 'მაგიდაზეა'} /><Row k="შავი შუპი" v={bench.meter.black ?? 'მაგიდაზეა'} /></dl><div className="labrow">{(bench.meter.red || bench.meter.black) && <button onClick={() => edit({ ...bench, meter: { mode: bench.meter.mode } })}>შუპების მოხსნა</button>}{turnB}{away}{principle({ article: t.article })}</div></> };
      if (id === 'bank') return { title: t.name, body: <><p className="fine">{t.about}</p><dl><Row k="USB კაბელი" v={bench.usb ? 'დაფაშია' : 'გამოძრობილია'} /></dl><div className="labrow">{bench.usb ? <button onClick={() => edit({ ...bench, usb: undefined })}>კაბელის გამოძრობა</button> : nano && <button onClick={() => edit({ ...bench, usb: nano.uuid })}>კაბელის შეერთება</button>}{turnB}{away}</div></> };
      if (id === 'board') return { title: t.name, body: <><p className="fine">{t.about}</p><dl><Row k="დეტალი დაფაზე" v={bench.parts.filter(onTheBoard).length} /><Row k="სადენი" v={bench.jumpers.length} /></dl><div className="labrow">{view !== 'board' && <button onClick={() => { setView('board'); scene.current?.view('board'); }}>ახლოდან</button>}<button onClick={shopAll}>წრედი სახელოსნოში</button>{turnB}{away}{principle({ article: t.article })}</div></> };
      return { title: t.name, body: <><p className="fine">{t.about}</p><div className="labrow">{turnB}{away}{principle({ article: t.article })}</div></> };
    }
    const q = partOf(bench, id); if (!q) return undefined; const d = defOf(q.def), r = reading(id), on = onTheBoard(q), fail = broken.find((f) => f.uuid === id), vv = (pin: string, d0 = 2) => (r?.v[pin] === undefined ? '–' : `${n(r.v[pin], d0)} V`), s = bench.at[id], where = medium(bench, id), loose = !on && !leaded(q.def), pulled = leaded(q.def) ? pinsOf(q.def).filter((p) => !q.board[p]) : [];
    const text = loose ? 'დეტალი მაგიდაზე დევს. ჩასადგმელად ის დაფასთან მიიტანეთ.' : q.def === 'soil' ? (where === 'soil' ? 'მიწაშია. მაუსით გადაადგილეთ და ნახეთ, როგორ იცვლება ჩვენება საწვეთურიდან დაშორებისას.' : where === 'water' ? 'წყალშია, ამიტომ ჩვენება უდიდესია.' : 'ჰაერშია. ჩასარჭობად ყუთის თავზე მიიტანეთ.') : q.def === 'float' ? (where === 'water' ? 'კონტაქტი იკვრება, როცა წყალი მის სიმაღლეს აღწევს.' : 'მაგიდაზე დევს და კონტაქტი გახსნილია. ავზის კიდეზე მიიტანეთ და თვითონ დამაგრდება.') : q.def === 'pump' ? (where === 'water' ? (level(g) < 1.5 ? 'ტუმბო წყალში აღარ არის. მშრალად მუშაობისას ის გადახურდება.' : 'ავზის ფსკერზე დევს და წყალს მილში აწვება.') : 'მაგიდაზე დევს. წყლის გარეშე ის ვერაფერს გადაქაჩავს.') : ROLE[q.ref] ?? '';
    return { title: `${nameOf(bench, id)}${q.def === 'resistor' ? `, ${d.valueText(q.params)}` : ''}`, body: <>
      {text && <p className="fine">{text}</p>}{fail && <p className="warn">{fail.label}: {eng(fail.value, fail.unit)}, დასაშვები კი {eng(fail.max, fail.unit)}-ია.</p>}{pulled.length > 0 && <p className="fine">დაფაში არ არის: {pulled.join(', ')}. სადენის ბოლოს მოჰკიდეთ და ხვრელში ჩადგით.</p>}
      <dl>
        {q.def === 'soil' && <><Row k="ტენიანობა აქ" v={where === 'air' ? 'ჰაერშია' : `${n(felt(bench, g, id) * 100)} %`} /><Row k="AOUT" v={vv('AOUT')} /></>}
        {q.def === 'float' && <Row k="კონტაქტი" v={raised(bench, g, id, finger) ? 'შეკრულია' : 'გახსნილია'} />}
        {q.def === 'pump' && <><Row k="დენი" v={`${n(Math.abs(r?.i['+'] ?? 0) * 1000)} mA`} /><Row k="ნაკადი" v={`${n(bench.hose.from === id ? g.flow : 0, 1)} მლ/წმ`} /><Row k="სულ გადაქაჩა" v={`${n(g.used)} მლ`} /></>}
        {q.def === 'nano' && on && <><Row k="USB კვება" v={bench.usb === id ? 'ჩართულია' : 'გამორთულია'} /><Row k="D3 ფეხი" v={r ? (r.v.D3 > 2.5 ? 'HIGH' : 'LOW') : '–'} /></>}
        {pinsOf(q.def)[1] === '+' && leaded(q.def) && !['pump'].includes(q.def) && <><Row k="ძაბვა" v={r ? `${n(r.v['+'] - r.v['-'], 2)} V` : '–'} /><Row k="დენი" v={`${n(Math.abs(r?.i['+'] ?? 0) * 1000, 1)} mA`} /></>}
        {on && !['nano', 'oled'].includes(q.def) && r && <Row k="დენი" v={`${n(1000 * Math.max(...Object.values(r.i).map(Math.abs)), 1)} mA`} />}
      </dl>
      {q.def === 'float' && s?.in === 'tank' && <Slide name="ჩართვის სიმაღლე" min={2} max={9} step={0.2} value={s.y ?? 5} text={`${n(s.y ?? 5, 1)} სმ`} set={(y) => edit({ ...bench, at: { ...bench.at, [id]: { ...s, y } } }, false)} />}
      {q.def === 'supply' && <><Slide name="ძაბვა" min={0} max={12} step={0.1} value={q.params.voltage} text={`${n(q.params.voltage, 1)} V`} set={(voltage) => setPart(id, { params: { ...q.params, voltage } }, false)} /><Slide name="დენის ზღვარი" min={0.05} max={2} step={0.05} value={q.params.current} text={`${n(q.params.current, 2)} A`} set={(current) => setPart(id, { params: { ...q.params, current } }, false)} /></>}
      {q.def === 'resistor' && !fail && <ParamField def={d.params.find((p) => p.key === 'resistance')!} value={q.params.resistance} set={(v) => setPart(id, { params: { ...q.params, resistance: v } })} />}
      {on && d.control && q.def !== 'nano' && <Control part={q} set={(v) => setPart(id, { control: v }, false)} />}
      <div className="labrow">{fail && <button className="primary" onClick={() => { const [b, u] = renew(bench, id); edit(b); setPick(u); }}>ახლით შეცვლა</button>}{q.def === 'nano' && on && <><button disabled={!bench.usb} onClick={() => sim.current?.reset(id)}>გადატვირთვა</button><button onClick={() => edit({ ...bench, usb: bench.usb === id ? undefined : id })}>{bench.usb === id ? 'USB-ის გამოძრობა' : 'USB-ის შეერთება'}</button></>}{q.def === 'float' && <button onPointerDown={() => setFinger(id)} onPointerUp={() => setFinger(undefined)} onPointerLeave={() => setFinger(undefined)} onKeyDown={(e) => { if (e.code === 'Space') setFinger(id); }} onKeyUp={() => setFinger(undefined)}>ხელით აწევა</button>}{!s?.in && turnB}{away}{principle({ def: q.def })}</div></> };
  };
  const open = pick ? body(pick) : undefined, shelf = [...Object.keys(things), ...bench.parts.map((q) => q.uuid)].filter((id) => bench.at[id] === null), word = find.trim(), stuff = offered.filter((d) => GROUPS.includes(d.group) && (!word || meetsAll(word, partText(d)))), soil = soils[0], feltNow = soil && felt(bench, g, soil.uuid);
  const status = bench.guide ? (at ? <p className="step"><i>{at[0] + 1}/{stages.length}</i>{stageNow!.title}<small> · {at[1] + 1}/{stageNow!.tasks.length}</small></p> : <p className="step"><i>✓</i>აწყობა დასრულდა</p>) : <p className="step" data-off={!powered || undefined}>{!powered ? 'კვება გამორთულია' : broken.length ? 'ერთი დეტალი დაიწვა' : pumpOn ? 'ტუმბო მუშაობს' : 'სისტემა ჩართულია'}{powered && <small> · დღე {n(Math.floor(g.days) + 1)}{slow(g) && speed > 0 ? ', მორწყვისას დრო ნამდვილია' : ''}</small>}</p>;

  return <div className={`workshop lab room${left ? '' : ' noleft'}${carry ? ' carrying' : ''}`}>
    <div className="toolbar" role="toolbar" aria-label="პროექტების ოთახი">
      <span><button onClick={table.undo} disabled={!past.length}>უკან</button><button onClick={table.redo} disabled={!future.length}>წინ</button></span>
      <span className="segmented" role="group" aria-label="ხედი">{([['table', 'მაგიდა'], ['board', 'დაფა ახლოდან'], ['top', 'ზემოდან']] as [BenchView, string][]).map(([k, t]) => <button key={k} aria-pressed={view === k} onClick={() => { setView(k); scene.current?.view(k); }}>{t}</button>)}</span>
      <span className="segmented" role="group" aria-label="ხელსაწყო"><button aria-pressed={tool === 'hand'} onClick={() => setTool('hand')}>ხელი</button><button aria-pressed={tool === 'wire'} title="კლავიატურაზე: W" onClick={() => setTool('wire')}>სადენი</button></span>
      {tool === 'wire' && <span className="colors" role="group" aria-label="სადენის ფერი">{WIRES.map((c) => <button key={c} aria-label={`ფერი ${c}`} aria-pressed={color === c} style={{ background: c }} onClick={() => setColor(color === c ? undefined : c)} />)}</span>}
      <span className="files edit"><span className="grow" data-text={bench.title}><textarea className="title" rows={1} aria-label="პროექტის სახელი" value={bench.title} maxLength={80} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} onChange={(e) => edit({ ...bench, title: e.target.value.replace(/\s*\n\s*/g, ' ') }, false)} /></span><button onClick={() => start(bare(), true)}>ახალი</button><button onClick={() => file.current!.click()}>გახსნა</button><button onClick={save}>შენახვა</button><input ref={file} type="file" accept=".json" hidden onChange={(e) => { void load(e.target.files?.[0]); e.target.value = ''; }} /></span>
    </div>
    <div className={`palette${toShelf ? ' drop' : ''}`} ref={palette}>
      <input className="find" type="search" aria-label="ძებნა" placeholder="ძებნა, მაგ. სენსორი" value={find} onChange={(e) => setFind(e.target.value.slice(0, 60))} />
      <section className="shelf"><h2>თარო</h2>{shelf.length ? <div>{shelf.map((id) => { const q = partOf(bench, id), src = pics[q?.def ?? id]; return <button key={id} onPointerDown={(e) => grabShelf(e, id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); putDown(id); } }}>{src ? <img src={src} alt="" draggable={false} /> : <i className="nopic" />}{nameOf(bench, id)}{q?.def === 'resistor' ? ` ${d2(q)}` : ''}</button>; })}</div> : <p className="fine">ნივთი აქ მოიტანეთ და ის თაროზე დაიდება.</p>}</section>
      {GROUPS.map((t) => { const list = stuff.filter((d) => d.group === t), shownG = !!word || group === t; return list.length > 0 && <section key={t}><h2><button aria-expanded={shownG} onClick={() => setGroup(group === t ? '' : t)}><i aria-hidden="true">{shownG ? '▾' : '▸'}</i>{t}<small>{list.length}</small></button></h2><div hidden={!shownG}>{list.map((d) => <button key={d.id} onPointerDown={(e) => grabNew(e, d.id)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const [b, id] = add(bench, d.id); edit({ ...b, at: { ...b.at, [id]: landing(b, id, -120, 190) } }); setPick(id); } }}>{pics[d.id] ? <img src={pics[d.id]} alt="" draggable={false} /> : <i className="nopic" />}{d.name}</button>)}</div></section>; })}
      {word && !stuff.length && <p className="nohit">ასეთი ნაწილი ვერ მოიძებნა.</p>}
    </div>
    <div className="center">
      <button className="edge l" aria-expanded={left} aria-label={left ? 'პანელის აკეცვა' : 'პანელის გაშლა'} onClick={() => { setLeft(!left); remember('tools', left ? '0' : '1'); }}>{left ? '‹' : '›'}</button>
      <div className="labbar">
        <div className="labnow" title={stageNow?.title}>{status}</div>
        <div className="labrow">
          <button className="primary" onClick={() => openGuide(true)}>როგორ მუშაობს?</button>
          {bench.guide && <button aria-expanded={menu === 'steps'} onClick={() => setMenu(menu === 'steps' ? '' : 'steps')}>ყველა ნაბიჯი</button>}
          <button onClick={() => start(apart(), true)} title="ნივთები ცალ-ცალკე დაიშლება და სისტემას თქვენ ააწყობთ">თავიდან აწყობა</button>
          <button onClick={() => start(assembled(lessonProgram('irrigation')), true)} title="ყველაფერი საწყის, მოქმედ მდგომარეობას უბრუნდება">აწყობილი</button>
          <button aria-expanded={menu === 'projects'} onClick={() => setMenu(menu === 'projects' ? '' : 'projects')}>პროექტები ({groups.reduce((a, q) => a + q.list.length, 0)})</button>
        </div>
        {menu === 'projects' && <div className="labsteps wide"><div className="labmenu">{groups.map((q) => <section key={q.id}><h3>{q.name}</h3><div>{q.list.map(([t, about, id]) => <button key={t} className="labcard" disabled={!id} onClick={() => start(assembled(lessonProgram('irrigation')), true)}><b>{t}</b><span>{id ? about : 'მზადდება'}</span></button>)}</div></section>)}</div></div>}
        {menu === 'steps' && <div className="labsteps"><ol>{stages.map((s, i) => <li key={s.title} data-n={i + 1} className={!at || i < at[0] ? 'done' : 'now'}><p><b>{s.title}</b></p>{(!at || i <= at[0]) && <ul className="checks">{s.tasks.map((t) => <li key={t.text} data-ok={t.done(look) || undefined}>{t.text}</li>)}</ul>}</li>)}</ol><button onClick={() => setMenu('')}>დახურვა</button></div>}
      </div>
      <div className="stage" ref={host}>
        <div className="tip" ref={tip} hidden />
        <div className="roomset" ref={set0}><select aria-label="ამინდი" value={sky} onChange={(e) => setSky(e.target.value as Sky)}>{SKIES.map(([k, t]) => <option key={k} value={k}>ამინდი: {t}</option>)}</select><select aria-label="დროის სიჩქარე" value={speed} onChange={(e) => setSpeed(+e.target.value)}>{SPEEDS.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></div>
        <div className="labtags" ref={tags}>{bench.at.bed && soil && <span data-id="bed">სენსორთან {n((feltNow ?? 0) * 100)} %</span>}{bench.at.tank && <span data-id="tank">{n(g.tank)} მლ</span>}</div>
        {failed && <p className="notice empty">ბრაუზერი 3D გრაფიკას ვერ ხსნის. სხვა ბრაუზერი სცადეთ ან აპარატული აჩქარება ჩართეთ.</p>}
        {message && <p className="notice" role="status">{message}</p>}
        {!failed && thought && <Thought id={thought.id} tone={thought.tone} small={folded === thought.id} toggle={() => setFolded(folded === thought.id ? '' : thought.id)} box={cloud} dots={dots}>{thought.body}</Thought>}
        {!failed && <button className="botspot" ref={botBox} data-away={carry || undefined} aria-label="ხუთკუნჭულას რჩევა" title="ხუთკუნჭულას რჩევა" onClick={() => { setFolded(''); setQuiet([]); if (!bench.guide) setHello(true); feel.current.joy = performance.now() + 1200; }} />}
      </div>
      {open && <div className="labobj" ref={card} data-away={carry || undefined}><section><div className="labhead"><h2>{open.title}</h2><button className="x" aria-label="ბარათის დახურვა" onClick={() => setPick(undefined)}>×</button></div>{open.body}</section></div>}
      <div className={`benchdock${dock ? '' : ' shut'}`}>
        <button className="docktab" aria-expanded={dock} onClick={() => { setDock(!dock); remember('dock', dock ? '0' : '1'); }}>{dock ? '▾' : '▴'} კოდი და პლოტერი</button>
        {dock && <CodePad pad={roomPad} log={log} version={log.lines.length + log.end} send={(t) => nano && sim.current?.send(nano.uuid, t)} flash={{ live: running && !!bench.usb, tools: <><label className="grow1"><span className="sr">პროგრამა</span><select value={CODES.find(([k]) => programs[k].code === pad.code)?.[0] ?? ''} onChange={(e) => { if (e.target.value) pad.setCode(programs[e.target.value].code); }}>{!CODES.some(([k]) => programs[k].code === pad.code) && <option value="">საკუთარი პროგრამა</option>}{CODES.map(([k, t]) => <option key={k} value={k}>{t}</option>)}</select></label>{bench.program && bench.program.code !== pad.code && <small>დაფაში ჯერ სხვა პროგრამაა</small>}</> }} />}
      </div>
      {guide}
    </div>
  </div>;
}
const d2 = (q: Part) => defOf(q.def).valueText(q.params);
/** როგორ სრულდება დავალება ხელით. */
function how(t: (typeof stages)[number]['tasks'][number], rings: boolean): string {
  if (t.code) return 'ქვედა პანელში პროგრამა აირჩიეთ და „დაფაში ჩაწერა“ დააჭირეთ.'; const mark = rings ? ' საჭირო ხვრელები ნარინჯისფრად ციმციმებს.' : '';
  if (t.part) return `დეტალი მაგიდიდან ან თაროდან აიღეთ და დაფასთან მიიტანეთ. R კლავიში მას აბრუნებს.${mark}`; if (t.wire !== undefined) return `სადენების კონას ან ღილაკს „სადენი“ დააჭირეთ, შემდეგ კი ჯერ ერთ ხვრელს და მერე მეორეს.${mark}`; if (t.lead) return `სადენის შავ ბოლოს მოჰკიდეთ და ხვრელში ჩადგით. თუ საჭირო ფეხი შორსაა, იმავე სვეტიდან მასთან სადენი გაიყვანეთ.${mark}`; return 'ნივთს მაუსით მოჰკიდეთ და ნარინჯისფერი რგოლის თავზე მიიტანეთ.';
}
