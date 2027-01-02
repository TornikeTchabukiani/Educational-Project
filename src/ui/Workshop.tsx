import { newId } from '../model/uuid';
import { strToU8, zipSync } from 'fflate';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toKicad } from '../kicad/export';
import { misfit, alignBend, bendIndex, boards, defaultLeads, fits, freeSpot, HOME, LEFT, lostOn, resize, rightOf, holeOf, nearestHole, newJumper, occupied, middle, remoteFree, remoteSpot, placeAt, rotate, seat, shift, turnOf, twoRow, wireColors, type Hole } from '../model/board';
import { defaults, defOf, eng, isSource, offered, polesOf } from '../model/library';
import { silk } from '../model/mcu';
import { CodeError, compile, warm } from '../code/compiler';
import { fresh, stamp, starter } from '../code/program';
import { CodePanel, type Build } from './Code';
import type { Place } from './Pane';
import type { Program } from '../model/types';
import { activeView, isGround, onBoard } from '../model/connect';
import { chipGroups } from '../model/chips';
import { actual } from '../model/real';
import { bounds, flipped, insertInline, layOut, moveItems, removeItems, sheetOf, turned } from '../model/sheet';
import type { Instrument, Jumper, Level, LogicScan, Meter, Part, Point, Project } from '../model/types';
import { compare, inspect, type Issue } from '../model/check';
import { clipOf, isEmpty, likeOf, nextRef, paste, type Clip, type Like } from '../model/copy';
import { link, match, pairs } from '../model/link';
import { BoardScene, thumbnails } from '../three/scene';
import { Check, Linker } from './Check';
import { Control, Inspector } from './Inspector';
import { guides } from '../content/guides';
import { Instruments, type Aim } from './Instruments';
import { meetsAll, partText } from '../search/find';
import { openCircuit, Results, walk } from './Finder';
import { forget, Learn, visit } from './Learn';
import { Sheet, spotName, type SheetHandle } from './Sheet';
import { SoundButton, type Ring } from './SoundButton';
import { newSetup, Spice } from './Spice';
import { RealPanel } from './Conditions';
import { emptyProject, parseProject, store, useStore } from './store';
import { doubling, type Pane, type Tool } from './tools';
import { GroundArt, MeterArt, PartArt } from './Symbols';
import { useSimulation } from './useSimulation';

/** რატომ არ ჩაჯდა და რომელი ხვრელები უნდა მოინიშნოს. */
interface Refusal { holes: string[]; text: string }
type Drag =
  | { k: 'move'; id: string; grab: { x: number; z: number }; x: number; y: number; moved: boolean; next?: Part['board'] | Jumper; /** Ctrl დაჭერილია: საწყისი ადგილზე რჩება. */ copy?: boolean; bad?: Refusal }
  | { k: 'leg'; id: string; hole: string; next?: Part['board'] | Jumper; bad?: Refusal }
  /** სადენის მოღუნვა. pin: მოწყობილობის რომელი სადენია; fresh: წერტილი ახლა ემატება. */
  | { k: 'bend'; id: string; pin?: string; index: number; fresh: boolean; x: number; y: number; moved: boolean; done?: Project }
  | { k: 'device'; id: string; from: Point; at: Point; x: number; y: number; moved: boolean; done?: Project }
  | { k: 'palette'; x: number; y: number; def: string };
/** მოღუნვის წერტილები სადენის ან მოწყობილობის ერთ-ერთი სადენისა. */
const viaOf = (p: Project, id: string, pin?: string): Point[] => (pin ? p.parts.find((q) => q.uuid === id)?.via?.[pin] : p.jumpers.find((q) => q.uuid === id)?.via) ?? [];
function withVia(p: Project, id: string, pin: string | undefined, via: Point[]): Project {
  if (pin) return { ...p, parts: p.parts.map((q) => { if (q.uuid !== id) return q; const { via: old, ...rest } = q, all = Object.fromEntries(Object.entries({ ...old, [pin]: via }).filter(([, v]) => v.length)); return Object.keys(all).length ? { ...rest, via: all } : rest; }) };
  return { ...p, jumpers: p.jumpers.map((j) => { if (j.uuid !== id) return j; const { via: _, ...rest } = j; return via.length ? { ...rest, via } : rest; }) };
}
const flat = (h: string): Point => { const q = holeOf(h); return [q.x, q.z]; };
/** რა კუთხით დევს კომპონენტი დაფაზე. */
const facing = (q: Part) => { const d = defOf(q.def); if (d.place.kind === 'rigid') return turnOf(d, q.board); if (d.place.kind !== 'flex') return 0; const [a, b] = d.place.pins.map((k) => holeOf(q.board[k][0])), x = b.x - a.x, z = b.z - a.z; return Math.abs(x) >= Math.abs(z) ? (x >= 0 ? 0 : 180) : z < 0 ? 90 : 270; };
const levels: Record<Level, [name: string, text: string]> = {
  child: ['საწყისი', 'ძირითადი კომპონენტები, მარტივი ახსნები, მხოლოდ მთავარი პარამეტრები და მულტიმეტრი.'],
  hobby: ['საშუალო', 'ყველა კომპონენტი, დასაშვები ზღვრები და დატვირთვა, ოსცილოსკოპი, SPICE, KiCad.'],
  pro: ['მაღალი', 'დამატებით: მოდელის პარამეტრები (β, ESR, γ და სხვა), მათი წყარო და შეზღუდვები, LC მეტრი, სპექტრისა და ლოგიკური ანალიზატორი.'],
};
const remember = (k: string, v?: string) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { /* არ არის აუცილებელი */ } return null; };
const groups = ['წყაროები', 'მიკროკონტროლერები', 'პასიური', 'ნახევარგამტარი', 'მოდულები', 'მიკროსქემები', ...chipGroups, 'ბგერა', 'მართვა'];
const speeds: [number, string][] = [[1, 'რეალური დრო'], [0.1, '10-ჯერ ნელა'], [0.01, '100-ჯერ ნელა'], [0.001, '1000-ჯერ ნელა'], [0.0001, '10 000-ჯერ ნელა']];

function save(name: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  Object.assign(document.createElement('a'), { href: url, download: name }).click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
}
/** Windows-ისთვის დაუშვებელი სიმბოლოების გარეშე. */
const fileName = (t: string) => t.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'circuit';

/** რას აჩვენებს სახელოსნოს ძებნა კომპონენტების გარდა. */
const ELSEWHERE = ['circuit', 'article', 'lab'] as const;

export function Workshop() {
  const { project, past, future, level, origin } = useStore();
  const host = useRef<HTMLDivElement>(null), scene = useRef<BoardScene>(undefined), tip = useRef<HTMLDivElement>(null), file = useRef<HTMLInputElement>(null);
  const [tool, renderTool] = useState<Tool>({ k: 'select' }), [chosen, renderChosen] = useState<string[]>(() => visit.back?.chosen ?? []), [running, setRunning] = useState(false), [speed, setSpeed] = useState(1);
  const [message, setMessage] = useState(''), [view, setView] = useState<'top' | 'angle'>('top'), [broken3d, setBroken3d] = useState(false), viewRef = useRef<'top' | 'angle'>('top'), [color, setColor] = useState<string>();
  const [refused, setRefused] = useState<Refusal>(), refuse = useCallback((q: Refusal) => { setRefused(q); setMessage(q.text); }, []);
  useEffect(() => { scene.current?.refuse(refused?.text === message ? refused.holes : []); if (!message) scene.current?.ghost(); }, [refused, message]);
  const [find, setFind] = useState(() => visit.seek ?? ''); useEffect(forget, []);
  const higher = level === 'child' && find.trim() ? offered.filter((d) => !d.basic && meetsAll(find, partText(d))).length : 0;
  const [pics, setPics] = useState<Record<string, string>>({}), [group, setGroup] = useState(() => (remember('wredebi.group') ?? 'კვება').replace('კვება', 'წყაროები')), [left, setLeft] = useState(() => !!visit.seek || remember('wredebi.left') !== '0'), [right, setRight] = useState(true), [menu, setMenu] = useState(false);
  const selected = chosen.length === 1 ? chosen[0] : undefined, sheetPane = useRef<SheetHandle>(undefined), drawing = project.source === 'schematic';
  const [pane, renderPane] = useState<Pane>(() => (level === 'child' || innerWidth <= 720 ? 'board' : ((['sheet', 'board', 'both'] as const).find((k) => k === remember('wredebi.pane')) ?? 'both'))), [spice, setSpice] = useState(() => !!visit.back?.spice), [checking, setChecking] = useState(() => !!visit.back?.checking), [asked, setAsked] = useState<Issue>(), [tags, setTags] = useState<Map<string, string>>();
  // მოვლენები რენდერს არ ელოდება: სწრაფი დაჭერისას ხელსაწყო და მონიშვნა მაშინვე უნდა განახლდეს
  const live = useRef({ tool, selected, chosen, running, color, get project() { return store.get().project; }, });
  visit.now = { chosen, spice, checking }; useEffect(() => { visit.back = undefined; visit.from = undefined; }, []);
  live.current.running = running; live.current.color = color;
  const setTool = useCallback((t: Tool) => { live.current.tool = t; renderTool(t); }, []), choose = useCallback((ids: string[]) => { live.current.chosen = ids; live.current.selected = ids.length === 1 ? ids[0] : undefined; renderChosen(ids); }, []), setSelected = useCallback((id?: string) => choose(id ? [id] : []), [choose]);
  const activate = useCallback((source: Project['source']) => { const p = store.get().project; if (p.source !== source) store.edit({ ...p, source }, false); }, []);
  const showPane = (k: Pane) => { renderPane(k); remember('wredebi.pane', k); if (k !== 'both') activate(k === 'sheet' ? 'schematic' : 'board'); if (k === 'board') setSpice(false); };
  const view3d = useMemo(() => activeView(project), [project]);
  const ring = useRef<Ring>(null);
  const { snap, sim, logOf } = useSimulation(view3d, running, speed, scene, selected, ring);
  const part = project.parts.find((q) => q.uuid === selected), jumper = project.jumpers.find((q) => q.uuid === selected);
  const powered = view3d.parts.some((q) => polesOf(q));
  // მიკროკონტროლერის პროგრამა
  const nanos = project.parts.filter((q) => q.def === 'nano'), [coding, setCoding] = useState(false), [codeOf, setCodeOf] = useState(''), [builds, setBuilds] = useState<Record<string, Build>>({}), [codePlace, setCodePlace] = useState<Place>('dock'), codeId = nanos.find((q) => q.uuid === codeOf)?.uuid ?? nanos[0]?.uuid ?? '', docked = coding && nanos.length > 0 && codePlace === 'dock';
  const setProgram = (id: string, program: Program | undefined) => { const p = store.get().project; store.edit({ ...p, parts: p.parts.map((q) => { if (q.uuid !== id) return q; const { program: _, ...rest } = q; return program ? { ...rest, program } : rest; }) }, false); };
  /** თარგმნის ყველა პროგრამას, რომელიც ჯერ არ არის თარგმნილი; false, თუ შეცდომაა. */
  const compileAll = async (ids: string[]): Promise<boolean> => {
    let ok = true;
    for (const id of ids) {
      const q = store.get().project.parts.find((x) => x.uuid === id), program = q?.program; if (!program || fresh(program)) { setBuilds((b) => ({ ...b, [id]: {} })); continue; }
      setBuilds((b) => ({ ...b, [id]: { busy: true } }));
      try { const r = await compile(program.lang, program.code), now = store.get().project.parts.find((x) => x.uuid === id)?.program; if (now?.code === program.code && now.lang === program.lang) setProgram(id, { ...now, image: r.image, of: stamp(now.lang, now.code), flash: r.flash, ram: r.ram }); setBuilds((b) => ({ ...b, [id]: {} })); }
      catch (e) { ok = false; setBuilds((b) => ({ ...b, [id]: e instanceof CodeError ? { problems: e.problems } : { error: (e as Error).message } })); setCodeOf(id); setCoding(true); }
    }
    return ok;
  };
  const toggleRun = async () => { if (running) return setRunning(false); if (!powered) return setMessage('ჯერ წყარო დაამატეთ, მაგალითად კვების ბლოკი. მის გარეშე წრედში დენი არ გაივლის.'); if (await compileAll(nanos.map((q) => q.uuid))) setRunning(true); };
  const upload = async () => { const q = store.get().project.parts.find((x) => x.uuid === codeId); if (q && !q.program) setProgram(codeId, { lang: 'ino', code: starter.ino }); if (await compileAll([codeId]) && !running) { if (powered) setRunning(true); else setMessage('Nano-ს კვება სჭირდება: ჩართეთ USB ან წყარო მიუერთეთ.'); } };

  const findings = useMemo(() => (checking ? inspect(project, level !== 'child') : []), [checking, project, level]), issues = useMemo(() => (checking ? compare(project) : []), [checking, project]), mates = useMemo(() => pairs(project), [project]);
  // მინიშნება მხოლოდ ერთ ნაბიჯს ეხება: შესრულების შემდეგ თავისით ქრება
  const hint = !running && asked ? issues.find((q) => q.text === asked.text && q.wire?.join() === asked.wire?.join()) : undefined;
  useEffect(() => { if (asked && !hint) setAsked(undefined); scene.current?.guide(hint?.wire); }, [asked, hint]);
  const reveal = (where: 'sheet' | 'board') => { if (pane !== 'both' && pane !== where) showPane(innerWidth > 720 ? 'both' : where); activate(where === 'sheet' ? 'schematic' : 'board'); };

  /** კურსორის ბოლო ადგილი: შემობრუნებისას გამჭვირვალე კომპონენტი მაუსის გაუნძრევლადაც ახლდება. */
  const lastMove = useRef<() => void>(undefined);
  useEffect(() => { if (tool.k === 'place') lastMove.current?.(); }, [tool]);
  const drag = useRef<Drag>(undefined), press = useRef({ x: 0, y: 0, t: 0, key: '' }), hold = useRef<string>(undefined);
  const setInstruments = useCallback((instruments: Instrument[]) => store.edit({ ...store.get().project, instruments }, !live.current.running), []);
  const setPart = useCallback((id: string, change: Partial<Part>, track = true) => { const p = store.get().project; store.edit({ ...p, parts: p.parts.map((q) => (q.uuid === id ? { ...q, ...change } : q)) }, track); }, []);

  useEffect(() => {
    setPics(thumbnails());
    try { scene.current = new BoardScene(host.current!); scene.current.setProject(live.current.project); } catch { setBroken3d(true); }
    return () => { scene.current?.dispose(); scene.current = undefined; };
  }, []);
  useEffect(() => { scene.current?.setProject(project); scene.current?.select(selected); }, [project, selected]);
  const drawn = sheetOf(project), known = useMemo(() => new Set([...project.parts, ...project.jumpers, ...project.instruments, ...drawn.wires, ...drawn.grounds, ...drawn.labels].map((q) => q.uuid)), [project]);
  useEffect(() => { if (chosen.some((id) => !known.has(id))) choose(chosen.filter((id) => known.has(id))); }, [chosen, known]);
  // დონის შეცვლა ხედსაც ცვლის: საწყის დონეზე მხოლოდ დაფაა ნაჩვენები, სანამ სქემას თავად არ გახსნის
  const firstLevel = useRef(level);
  useEffect(() => { if (firstLevel.current === level) return; firstLevel.current = level; if (level === 'child') { setSpice(false); showPane('board'); } else if (innerWidth > 720) showPane('both'); }, [level]);
  useEffect(() => { if (pane === 'sheet') activate('schematic'); else if (pane === 'board') activate('board'); }, [project.uuid]);
  // სიმულაციის გაჩერებისას გადამწვარი კომპონენტები ახლით იცვლება
  useEffect(() => { if (!running) scene.current?.setProject(live.current.project); else { setTool({ k: 'select' }); setMessage(''); } }, [running]);
  useEffect(() => { if (tool.k !== 'place' && tool.k !== 'wire') scene.current?.ghost(); }, [tool]);

  useEffect(() => {
    if (!menu) return;
    const close = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !(e.target as HTMLElement).closest('.level')) setMenu(false); };
    addEventListener('pointerdown', close); addEventListener('keydown', close); return () => { removeEventListener('pointerdown', close); removeEventListener('keydown', close); };
  }, [menu]);

  const remove = useCallback((id?: string) => {
    const p = store.get().project, ids = new Set(id ? [id] : live.current.chosen);
    if (p.source === 'schematic' && !p.jumpers.some((q) => ids.has(q.uuid))) {
      const both = p.parts.filter((q) => ids.has(q.uuid) && q.sch && onBoard(q)); store.edit(removeItems(p, ids)); setSelected(undefined);
      if (both.length) setMessage(`სქემიდან წაიშალა. დაფაზე ისევ დევს: ${both.map((q) => q.ref).join(', ')}.`); return;
    }
    const kept = p.parts.filter((q) => ids.has(q.uuid) && q.sch && onBoard(q)); if (!p.parts.some((q) => ids.has(q.uuid) && onBoard(q)) && !p.jumpers.some((q) => ids.has(q.uuid))) return;
    store.edit({ ...p, parts: p.parts.flatMap((q) => { if (!ids.has(q.uuid)) return [q]; if (!q.sch) return []; const { at: _a, via: _v, ...rest } = q; return [{ ...rest, board: {} }]; }), jumpers: p.jumpers.filter((q) => !ids.has(q.uuid)) }); setSelected(undefined);
    if (kept.length) setMessage(`დაფიდან მოიხსნა. სქემაზე ისევ არის: ${kept.map((q) => q.ref).join(', ')}.`);
  }, []);
  const mirror = useCallback(() => {
    const { tool: t, chosen: ids } = live.current, p = store.get().project;
    if (t.k === 'place') return setTool({ ...t, mirror: !t.mirror, rot: (360 - t.rot) % 360 });
    if (p.source === 'schematic' && ids.length === 1) store.edit(moveItems(p, new Set(ids), flipped));
  }, []);
  const turn = useCallback(() => {
    const { tool: t, selected: id, project: p } = live.current;
    if (t.k === 'place' || t.k === 'meter' || t.k === 'ground') return setTool({ ...t, rot: (t.rot + 90) % 360 });
    if (p.source === 'schematic') { if (id) store.edit(moveItems(p, new Set([id]), turned)); return; }
    const q = p.parts.find((x) => x.uuid === id); if (!q || !onBoard(q)) return;
    for (let i = 1; i < 4; i++) { const board = rotate(defOf(q.def), q.board, i, p.size); if (board && fits(p, defOf(q.def), board, id)) return setPart(q.uuid, { board }); }
    setMessage('ამ ადგილას კომპონენტის შემობრუნება ვერ ხერხდება, რადგან ხვრელები დაკავებულია ან ფეხები ვერ სწვდება.');
  }, [setPart]);

  /** ასლი: ერთი კომპონენტის დადების ადგილს მომხმარებელი ირჩევს, სქემის რამდენიმე ელემენტი კი ერთად ჯდება. */
  const clip = useRef<{ one?: Part; many?: Clip }>(undefined);
  const double = useCallback((q: Part) => { setMessage(''); setSelected(undefined); if (isSource(q.def) && store.get().project.source === 'board') addSource.current(q.def, undefined, likeOf(q)); else setTool({ k: 'place', def: q.def, rot: store.get().project.source === 'schematic' ? q.sch?.rot ?? 0 : onBoard(q) ? facing(q) : 0, ...(store.get().project.source === 'schematic' && q.sch?.mirror ? { mirror: true } : {}), like: likeOf(q) }); }, [setTool, setSelected]);
  const copy = useCallback(() => {
    if (getSelection()?.toString()) return false; const p = store.get().project, ids = live.current.chosen, one = ids.length === 1 ? p.parts.find((q) => q.uuid === ids[0]) : undefined, many = p.source === 'schematic' && !one ? clipOf(p, new Set(ids)) : undefined;
    if (!one && (!many || isEmpty(many))) return false; clip.current = { one, many }; setMessage(one ? `${one.ref} დაკოპირდა. Ctrl+V დააჭირეთ და ასლის ადგილი მიუთითეთ.` : 'მონიშნული ნაწილი დაკოპირდა. ჩასასმელად Ctrl+V დააჭირეთ.'); return true;
  }, []);
  const pasteIn = useCallback(() => {
    const c = clip.current, p = store.get().project; if (!c) return false; if (c.one) { double(c.one); return true; }
    if (p.source !== 'schematic') { setMessage('ეს ასლი სქემისაა. ჯერ სქემას დააჭირეთ და Ctrl+V გაიმეორეთ.'); return true; }
    // ასლი სქემის ქვემოთ ჯდება, რომ მისი სადენები ძველს შემთხვევით არ შეუერთდეს
    const { parts, ...view } = c.many!, own = bounds({ ...p, parts, instruments: [], schematic: view }), all = bounds(p), n = paste(p, c.many!, 0, own && all ? Math.ceil(all[3] - own[1]) + 2 : 0);
    store.edit(n.project); choose(n.ids); setMessage(''); requestAnimationFrame(() => sheetPane.current?.fit()); return true;
  }, [double, choose]);
  const spin = useRef(turn); spin.current = turn;

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input:not([type=range]), select, textarea, [contenteditable=true], .side.code, .codepop')) return;
      const ctrl = e.ctrlKey || e.metaKey, code = e.code;
      if (ctrl && (code === 'KeyC' || code === 'KeyV') && !live.current.running && !e.shiftKey && !e.altKey) { if (code === 'KeyC' ? copy() : pasteIn()) e.preventDefault(); }
      else if (ctrl && code === 'KeyZ' && !live.current.running) { e.preventDefault(); if (e.shiftKey) store.redo(); else store.undo(); }
      else if (ctrl && code === 'KeyY' && !live.current.running) { e.preventDefault(); store.redo(); }
      else if (ctrl) return;
      else if (code === 'Escape') { setTool({ k: 'select' }); setSelected(undefined); }
      else if (live.current.running) return;
      else if ((code === 'Delete' || code === 'Backspace') && live.current.chosen.length) remove();
      else if (code === 'KeyR') turn();
      else if (code === 'KeyM') mirror();
      else if (code === 'KeyW') { setMessage(''); setTool({ k: 'wire', via: [] }); }
    };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  }, [remove, turn, mirror, copy, pasteIn]);

  /** ყველა მოქმედება დაფაზე: განთავსება, გადატანა, სადენი, შუპები, ჩამრთველები. */
  useEffect(() => {
    const el = host.current!, S = () => scene.current;
    const candidate = (def: string, h: Hole | undefined, at: Point | undefined, rot: number) => { const p = live.current.project, d = defOf(def), board = twoRow(d) ? at && at[0] > LEFT - 4 && at[0] < rightOf(p.size) + 4 && Math.abs(at[1]) < 32 ? seat(d, at, rot, 32, p.size) : undefined : h && placeAt(d, h, rot, p.size); return board && { board, ok: fits(p, d, board), bad: misfit(p, d, board) }; };
    const place = (x: number, y: number) => {
      const t = live.current.tool; if (t.k !== 'place') return false;
      if (isSource(t.def)) { addSource.current(t.def, t.id, t.like); return true; }
      const c = candidate(t.def, S()?.holeAt(x, y, 4), S()?.pointAt(x, y), t.rot);
      if (!c?.ok) { refuse({ holes: c?.bad?.holes ?? [], text: `${t.id ? live.current.project.parts.find((q) => q.uuid === t.id)?.ref : defOf(t.def).name} აქ არ ეტევა. ${c?.bad?.text ?? 'ფეხები დაფის კიდეს სცდება.'}` }); return false; }
      const p = store.get().project, d = defOf(t.def), uuid = t.id ?? newId(), at = d.remote ? remoteFree(p, c.board, t.id, t.def) : undefined, spotted = at ? { at } : {};
      if (t.id) store.edit({ ...p, parts: p.parts.map((q) => (q.uuid === t.id ? { ...q, board: c.board, ...spotted } : q)) });
      else store.edit({ ...p, parts: [...p.parts, { uuid, ref: nextRef(p, d.refPrefix), def: d.id, params: defaults(d), ...t.like, board: c.board, ...spotted }] });
      if (d.remote) { S()?.setProject(store.get().project); S()?.view(viewRef.current); }
      setSelected(uuid); setTool({ k: 'select' }); setMessage(''); return true;
    };
    const wireColor = (from: string, to: string) => {
      if (live.current.color) return live.current.color;
      if (/^[FB]P/.test(from) || /^[FB]P/.test(to)) return wireColors[0];
      if (/^[FB]N/.test(from) || /^[FB]N/.test(to)) return wireColors[1];
      return wireColors[2 + (live.current.project.jumpers.length % 5)];
    };
    const busy = (h: string) => refuse({ holes: [h], text: `ხვრელი ${h} დაკავებულია, იქ უკვე ${occupied(live.current.project).get(h)} დევს. იმავე ზოლში სხვა ხვრელი აირჩიეთ.` });
    const free = (h: string, except?: string) => !occupied(live.current.project, except).has(h);

    /** შუპის ან მომჭერის დადება. წითლის შემდეგ პროგრამა თავად გადადის შავზე. */
    const aimAt = (a: Aim, hole?: string, item?: string): boolean => {
      const list = store.get().project.instruments, q = list.find((x) => x.uuid === a.id);
      if (!q) { setTool({ k: 'select' }); return false; }
      if (a.side === 'clamp') {
        const part = live.current.project.parts.find((x) => x.uuid === item);
        if (!part || q.kind !== 'scope') { setMessage('ის კომპონენტი აირჩიეთ, რომლის დენიც გაინტერესებთ.'); return false; }
        setInstruments(list.map((x) => (x === q ? { ...q, channels: q.channels.map((c) => (c.id === a.channel ? { ...c, part: part.uuid } : c)) } : x)));
        setTool({ k: 'select' }); return true;
      }
      if (!hole) return false;
      const put = <T extends { red?: string; black?: string }>(x: T): T => ({ ...x, [a.side]: hole });
      if (q.kind === 'logic') {
        const now: LogicScan = a.side === 'black' ? { ...q, black: hole } : { ...q, channels: q.channels.map((c) => (c.id === a.channel ? { ...c, red: hole } : c)) }; setInstruments(list.map((x) => (x === q ? now : x)));
        const fresh = a.side === 'black' ? !q.black : !q.channels.find((c) => c.id === a.channel)?.red, rest = fresh ? now.channels.find((c) => !c.red) : undefined; setTool(a.side === 'red' && !now.black ? { k: 'probe', aim: { id: q.uuid, side: 'black' } } : rest ? { k: 'probe', aim: { id: q.uuid, channel: rest.id, side: 'red' } } : { k: 'select' });
        setMessage(rest ? `შემდეგია D${now.channels.indexOf(rest)}. თუ მეტი სადენი აღარ გჭირდებათ, Esc დააჭირეთ.` : ''); return true;
      }
      const next = q.kind !== 'scope' ? put(q) : { ...q, channels: q.channels.map((c) => (c.id === a.channel ? put(c) : c)) };
      setInstruments(list.map((x) => (x === q ? next : x)));
      const pair = next.kind !== 'scope' ? next : next.channels.find((c) => c.id === a.channel);
      setTool(a.side === 'red' && !pair?.black ? { k: 'probe', aim: { ...a, side: 'black' } } : { k: 'select' });
      return true;
    };
    /** მონიშნული სადენის მოღუნვის წერტილი კურსორთან. */
    const bendAt = (x: number, y: number) => {
      const { selected: id, project: p } = live.current, at = id && S()?.pointAt(x, y), q = p.parts.find((z) => z.uuid === id); if (!at) return undefined;
      for (const pin of q ? Object.keys(q.via ?? {}) : [undefined]) { const index = viaOf(p, id!, pin).findIndex((v) => Math.hypot(v[0] - at[0], v[1] - at[1]) < 2); if (index >= 0) return { pin, index }; }
      return undefined;
    };
    const legged = (q: Part) => defOf(q.def).place.kind !== 'rigid';

    const down = (e: PointerEvent) => {
      if (e.target === S()?.canvas && e.button === 2 && live.current.tool.k === 'place') { spin.current(); return; }
      if (e.target !== S()?.canvas || e.button !== 0 || !e.isPrimary) return;
      activate('board'); setRefused((q) => { if (q) setMessage((m) => (m === q.text ? '' : m)); return undefined; });
      const { tool: t, project: p, selected: sel, running: run } = live.current, s = S()!;
      s.controls.enabled = true;
      const own = () => { s.controls.enabled = false; };
      const hole = s.holeAt(e.clientX, e.clientY);
      if (t.k === 'place') { own(); if (e.pointerType !== 'mouse') hover(e); return; }
      if (t.k === 'probe') { aimAt(t.aim, hole?.id, s.itemAt(e.clientX, e.clientY)) && own(); return; }
      press.current = { ...press.current, x: e.clientX, y: e.clientY };
      if (t.k === 'wire') {
        if (!hole) return;
        own();
        if (!t.from) { if (free(hole.id)) setTool({ k: 'wire', from: hole.id, via: [] }); else busy(hole.id); }
        return;
      }
      const close = s.holeAt(e.clientX, e.clientY, 1)?.id;
      const item = p.parts.find((q) => q.uuid === sel) ?? p.jumpers.find((q) => q.uuid === sel) ?? p.jumpers.find((j) => j.from === close || j.to === close) ?? p.parts.find((q) => isSource(q.def) && Object.values(q.board).flat().includes(close!));
      // მონიშნული სადენის მოღუნვის წერტილი; სწრაფი ორმაგი დაჭერა მას შლის
      const spot = !run && bendAt(e.clientX, e.clientY);
      if (spot) {
        own(); const key = `${sel}${spot.pin}${spot.index}`, last = press.current;
        if (last.key === key && e.timeStamp - last.t < 400) { store.edit(withVia(p, sel!, spot.pin, viaOf(p, sel!, spot.pin).filter((_, i) => i !== spot.index))); press.current.key = ''; return; }
        press.current = { ...last, key, t: e.timeStamp };
        drag.current = { k: 'bend', id: sel!, ...spot, fresh: false, x: e.clientX, y: e.clientY, moved: false }; return;
      }
      // მონიშნული სადენის ან ფეხებიანი კომპონენტის ბოლო ცალკე გადაიტანება
      if (!run && !doubling(e) && item && hole && (('from' in item && (item.from === hole.id || item.to === hole.id)) || ('def' in item && legged(item) && Object.values(item.board).flat().includes(hole.id)))) { own(); setSelected(item.uuid); drag.current = { k: 'leg', id: item.uuid, hole: hole.id }; return; }
      const hit = s.hitAt(e.clientX, e.clientY), id = hit?.id;
      if (!id) { setSelected(undefined); return; }
      own(); setSelected(id);
      const q = p.parts.find((z) => z.uuid === id), control = q && defOf(q.def).control;
      if (run) {
        // დაფაზე დაჭერა კვებას არ თიშავს: მხოლოდ გადატვირთვის ღილაკი მუშაობს
        if (q?.def === 'nano') { if (hit!.key) sim.current?.reset(id); return; }
        if (control?.kind === 'toggle') setPart(id, { control: (q!.control ?? control.default) ? 0 : 1 }, false);
        if (control?.kind === 'hold') { hold.current = id; setPart(id, { control: 1 }, false); }
        return;
      }
      const j = p.jumpers.find((z) => z.uuid === id);
      if (q && isSource(q.def) && !hit!.pin) { const at = s.pointAt(e.clientX, e.clientY); if (at) drag.current = { k: 'device', id, from: at, at: q.at ?? HOME, x: e.clientX, y: e.clientY, moved: false }; return; }
      if (q && hit!.body && defOf(q.def).remote) { const at = s.pointAt(e.clientX, e.clientY); if (at) drag.current = { k: 'device', id, from: at, at: remoteSpot(q, p.size), x: e.clientX, y: e.clientY, moved: false }; return; }
      if (j || hit!.pin) {
        const pin = hit!.pin, at = s.pointAt(e.clientX, e.clientY), a = j ? flat(j.from) : s.post(id, pin!), b = flat(j ? j.to : q!.board[pin!][0]);
        if (at && a) drag.current = { k: 'bend', id, pin, index: bendIndex(a, viaOf(p, id, pin), b, at), fresh: true, x: e.clientX, y: e.clientY, moved: false };
        return;
      }
      const ids = Object.values(q!.board).flat();
      const at = s.pointAt(e.clientX, e.clientY);
      if (at && ids.length) drag.current = { k: 'move', id, grab: { x: at[0], z: at[1] }, x: e.clientX, y: e.clientY, moved: false };
    };
    const label0 = () => { tip.current!.hidden = true; };
    const hover = (e: PointerEvent) => {
      const s = S(); if (!s) return; lastMove.current = () => hover(e);
      const { tool: t, project: p, running: run, selected: sel } = live.current, d = drag.current, over = s.inside(e.clientX, e.clientY);
      const hole = over || d ? s.holeAt(e.clientX, e.clientY, t.k === 'place' ? 4 : 1.7) : undefined;
      if (d?.k === 'bend' || d?.k === 'device') {
        if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) return;
        const at = s.pointAt(e.clientX, e.clientY); if (!at) return;
        d.moved = true; label0();
        if (d.k === 'device') {
          const to: Point = [Math.round(Math.max(-400, Math.min(400, d.at[0] + at[0] - d.from[0]))), Math.round(Math.max(-400, Math.min(400, d.at[1] + at[1] - d.from[1])))];
          d.done = { ...p, parts: p.parts.map((q) => (q.uuid === d.id ? { ...q, at: to } : q)) };
        } else {
          const j = p.jumpers.find((z) => z.uuid === d.id), q = p.parts.find((z) => z.uuid === d.id), via = [...viaOf(p, d.id, d.pin)];
          if (!j && !q) return;
          const line = [j ? flat(j.from) : s.post(d.id, d.pin!)!, ...via, flat(j ? j.to : q!.board[d.pin!][0])];
          const next = line[d.index + (d.fresh ? 1 : 2)];
          via.splice(d.index, d.fresh ? 0 : 1, alignBend(at, [line[d.index], next]));
          d.done = withVia(p, d.id, d.pin, via);
        }
        s.setProject(d.done); const q = d.done.parts.find((z) => z.uuid === d.id); s.hint(undefined, [], d.k === 'bend' ? viaOf(d.done, d.id, d.pin) : Object.values(q?.via ?? {}).flat());
        return;
      }
      if (d && d.k !== 'palette') {
        if (d.k === 'move' && !d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 5) return;
        const q = p.parts.find((z) => z.uuid === d.id), j = p.jumpers.find((z) => z.uuid === d.id);
        // გადატანისას მანძილი კურსორის გზით ითვლება და არა უახლოესი ხვრელებით, ამიტომ კომპონენტი ზუსტად იქ ჯდება, სადაც მიიტანეს
        const free2 = d.k === 'move' ? s.pointAt(e.clientX, e.clientY) : undefined, base = d.k === 'move' && q && holeOf(Object.values(q.board).flat()[0]), rows = free2 && q && twoRow(defOf(q.def)) ? free2 : undefined;
        const to = rows ? holeOf('e1') : base && free2 ? nearestHole(base.x + free2[0] - d.grab.x, base.z + free2[1] - d.grab.z, 4, p.size) : hole ?? s.holeAt(e.clientX, e.clientY, 4); if (!to) return;
        if (d.k === 'move') d.moved = true;
        if (q) {
          const def = defOf(q.def), board = rows && d.k === 'move' ? (([x, z]) => seat(def, [x + rows[0] - d.grab.x, z + rows[1] - d.grab.z], turnOf(def, q.board), 32, p.size))(middle(q.board)) : base ? shift(def, q.board, base, to, p.size) : Object.fromEntries(Object.entries(q.board).map(([k, v]) => [k, v.map((h) => (d.k === 'leg' && h === d.hole ? to.id : h))]));
          if (d.k === 'move') d.copy = doubling(e);
          const mine = d.k === 'move' && d.copy ? undefined : d.id, ok = !!board && fits(p, def, board, mine); d.next = ok ? board : undefined; d.bad = ok ? undefined : board ? misfit(p, def, board, mine) : { holes: [], text: 'ფეხების ნაწილი დაფის კიდეს სცდება.' };
          if (board && new Set(Object.values(board).flat()).size > 1) s.ghost({ ...q, board }, ok);
        } else if (j) {
          const move = (h: string) => { return d.k === 'leg' && h === d.hole ? to.id : h; };
          const from = move(j.from), end = move(j.to), ok = !!from && !!end && from !== end && free(from, j.uuid) && free(end, j.uuid);
          d.next = ok ? { ...j, from: from!, to: end! } : undefined; d.bad = ok ? undefined : from === end ? { holes: [end], text: 'სადენის ორივე ბოლო ერთ ხვრელში ხვდება.' } : { holes: [to.id], text: `ხვრელი ${to.id} დაკავებულია, იქ უკვე ${occupied(p, j.uuid).get(to.id)} დევს.` };
          if (from && end && from !== end) s.ghost({ ...j, from, to: end }, ok);
        }
      } else if (t.k === 'place' && !isSource(t.def)) {
        const c = candidate(t.def, hole, over ? s.pointAt(e.clientX, e.clientY) : undefined, t.rot);
        if (c) s.ghost({ uuid: 'ghost', ref: '', def: t.def, params: t.like?.params ?? defaults(defOf(t.def)), board: c.board }, c.ok); else s.ghost();
      } else if (t.k === 'wire' && t.from) {
        const at = s.pointAt(e.clientX, e.clientY), last = t.via.at(-1) ?? flat(t.from);
        if (hole && hole.id !== t.from && !e.shiftKey) s.ghost({ uuid: 'ghost', from: t.from, to: hole.id, color: wireColor(t.from, hole.id), via: t.via }, free(hole.id));
        // ხვრელის გარეთ სადენის დაუსრულებელი ბოლო კურსორს მიჰყვება
        else if (over && at) { const end = s.holeAt(e.clientX, e.clientY, 1000); if (end && end.id !== t.from) s.ghost({ uuid: 'ghost', from: t.from, to: end.id, color: wireColor(t.from, t.from), via: [...t.via, alignBend(at, [last])], open: true }, true); }
        else s.ghost();
      }
      const item = p.parts.find((q) => q.uuid === sel), j = p.jumpers.find((q) => q.uuid === sel);
      const handles = run || d ? [] : j ? [j.from, j.to] : item && legged(item) ? Object.values(item.board).flat() : [];
      const bends = run || d ? [] : j ? j.via ?? [] : item ? Object.values(item.via ?? {}).flat() : [];
      // მიკროკონტროლერის დაფა ხვრელებს ფარავს: იქ ფეხის სახელი ჩანს და არა ხვრელისა
      const hit = over && !d && t.k !== 'place' ? s.hitAt(e.clientX, e.clientY) : undefined, cover = hit && p.parts.find((z) => z.uuid === hit.id && z.def === 'nano');
      s.hint(over && !d && t.k !== 'place' && !cover ? hole?.id : undefined, handles, bends);
      // მინიშნება კურსორთან
      const label = tip.current!; let text = '';
      if (over && !d && e.pointerType === 'mouse' && t.k !== 'place') {
        const id = t.k === 'select' ? hit?.id : undefined, q = p.parts.find((z) => z.uuid === id);
        if (cover && hit.pad) { const at = cover.board[hit.pad][0]; text = `${cover.ref} · ${silk(hit.pad)}${run && sim.current ? ` · ${eng(sim.current.holeVoltage(at), 'V')}` : ` · ${at}`}`; }
        else if (cover && hit.key) text = 'გადატვირთვის ღილაკი';
        else if (q) text = `${q.ref} · ${q.def === 'led' ? defOf(q.def).name : defOf(q.def).valueText(q.params)}`;
        else if (hole) text = run && sim.current ? `${hole.id} · ${eng(sim.current.holeVoltage(hole.id), 'V')}` : hole.id;
      }
      label.textContent = text; label.hidden = !text;
      if (text) { const b = el.getBoundingClientRect(); label.style.transform = `translate(${e.clientX - b.left + 14}px, ${e.clientY - b.top + 16}px)`; }
      if (over && s.canvas) s.canvas.style.cursor = t.k !== 'select' ? 'crosshair' : text && !hole ? 'pointer' : 'default';
    };
    const upEvent = (e: PointerEvent) => {
      const s = S(); if (!s) return;
      if (hold.current) { setPart(hold.current, { control: 0 }, false); hold.current = undefined; }
      const d = drag.current; drag.current = undefined; s.controls.enabled = true;
      const { tool: t } = live.current;
      if (d?.k === 'palette') {
        if (s.inside(e.clientX, e.clientY)) { activate('board'); place(e.clientX, e.clientY); }
        else if (sheetPane.current?.drop(e.clientX, e.clientY)) activate('schematic');
        else if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) setTool({ k: 'select' });
        // წყაროს ღილაკზე უბრალო დაჭერა მას დაფასთან მაშინვე აერთებს
        else if (isSource(d.def) && store.get().project.source === 'board' && t.k === 'place') addSource.current(d.def, t.id);
        return;
      }
      if (d?.k === 'bend' || d?.k === 'device') { if (d.done) store.edit(d.done); return; }
      if (d) {
        if (d.next || !d.bad) s.ghost();
        if (d.k === 'move' && d.copy && d.next && !('color' in d.next)) { const p = store.get().project, q = p.parts.find((x) => x.uuid === d.id)!, uuid = newId(); store.edit({ ...p, parts: [...p.parts, { uuid, ref: nextRef(p, defOf(q.def).refPrefix), def: q.def, ...likeOf(q), board: d.next as Part['board'] }] }); setSelected(uuid); setMessage(''); }
        else if (d.next) { const p = store.get().project; if ('color' in d.next) { const n = d.next as Jumper; store.edit({ ...p, jumpers: p.jumpers.map((j) => (j.uuid === n.uuid ? n : j)) }); } else setPart(d.id, { board: d.next as Part['board'] }); setMessage(''); }
        else if (d.k === 'leg' || d.moved) { const q = live.current.project.parts.find((x) => x.uuid === d.id); if (d.bad) refuse({ holes: d.bad.holes, text: `${q?.ref ?? 'სადენის ბოლო'} იქ არ ეტევა. ${d.bad.text}` }); else s.ghost(); }
        return;
      }
      if (e.target !== s.canvas || e.button !== 0) return;
      if (t.k === 'place') { place(e.clientX, e.clientY); return; }
      if (t.k === 'wire' && t.from) {
        const hole = e.shiftKey ? undefined : s.holeAt(e.clientX, e.clientY);
        if (!hole) {
          // დაფის გარეთ ან Shift-ით დაჭერა სადენს ამ ადგილას მოღუნავს; გადაადგილებისას კი უბრალოდ ხედს ვწევდით
          const at = s.pointAt(e.clientX, e.clientY); if (!at || Math.hypot(e.clientX - press.current.x, e.clientY - press.current.y) > 6 || t.via.length > 38) return;
          setTool({ ...t, via: [...t.via, alignBend(at, [t.via.at(-1) ?? flat(t.from)])] }); return;
        }
        if (hole.id === t.from) return;
        if (!free(hole.id)) return busy(hole.id);
        const p = store.get().project; store.edit({ ...p, jumpers: [...p.jumpers, newJumper(t.from, hole.id, wireColor(t.from, hole.id), t.via)] });
        setTool({ k: 'wire', via: [] }); s.ghost(); setMessage('');
      }
    };
    const cancel = () => { if (hold.current) setPart(hold.current, { control: 0 }, false); hold.current = undefined; if (drag.current?.k === 'palette') setTool({ k: 'select' }); else if (drag.current) S()?.setProject(live.current.project); drag.current = undefined; if (S()) { S()!.ghost(); S()!.controls.enabled = true; } };
    el.addEventListener('pointerdown', down, true); addEventListener('pointermove', hover); addEventListener('pointerup', upEvent); addEventListener('pointercancel', cancel); addEventListener('blur', cancel);
    return () => { el.removeEventListener('pointerdown', down, true); removeEventListener('pointermove', hover); removeEventListener('pointerup', upEvent); removeEventListener('pointercancel', cancel); removeEventListener('blur', cancel); };
  }, [setPart, setInstruments, sim, activate]);

  /** წყარო დაფის გვერდით დგება, სადენები კი თავისუფალ ზოლებში ჯდება. */
  const addSource = useRef<(def: string, id?: string, like?: Like) => void>(() => {});
  addSource.current = (id, own, like) => {
    const p = store.get().project, at = freeSpot(p), board = defaultLeads(p, at), d = defOf(id);
    if (!board) return setMessage('დაფაზე თავისუფალი ზოლი აღარ არის.');
    const uuid = own ?? newId(), spotted = at === HOME ? {} : { at };
    store.edit({ ...p, parts: own ? p.parts.map((q) => (q.uuid === own ? { ...q, board, ...spotted } : q)) : [...p.parts, { uuid, ref: nextRef(p, d.refPrefix), def: d.id, params: defaults(d), ...like, board, ...spotted }] });
    scene.current?.setProject(store.get().project); if (at !== HOME) scene.current?.view(viewRef.current);
    setTool({ k: 'select' }); setSelected(uuid); setMessage(`${d.name} მიერთებულია: პლიუსი ${board['+'][0]}, მინუსი ${board['-'][0]}. ბოლოების გადატანა, სადენის მოღუნვა და თავად მოწყობილობის გადაადგილება მაუსით შეგიძლიათ.`);
  };
  const pick = (e: React.PointerEvent, def: string, id?: string) => {
    if (e.button !== 0) return;
    (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
    drag.current = { k: 'palette', x: e.clientX, y: e.clientY, def };
    setSelected(undefined); setMessage(''); setTool({ k: 'place', def, rot: 0, ...(id ? { id } : {}) });
  };
  const open = async (f?: File) => { if (!f) return; try { if (f.size > 2e6) throw new Error('ფაილი ძალიან დიდია.'); store.edit(parseProject(await f.text())); store.origin(); setSelected(undefined); setMessage(''); } catch (e) { setMessage((e as Error).message); } };
  const kicad = () => {
    // KiCad სქემას ხსნის და არა დაფას, ამიტომ დაუხაზავი სქემა არ გადის
    if (!project.parts.some((q) => q.sch)) return setMessage('სქემა ცარიელია, ამიტომ KiCad-ის ფაილი არ შეიქმნა. ჯერ სქემა დახაზეთ და შემდეგ სცადეთ.');
    const files = toKicad(project, 'circuit'), missing = project.parts.filter((q) => !q.sch).map((q) => q.ref);
    save('circuit-kicad.zip', zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [`circuit/${k}`, strToU8(v)]))) as BlobPart, 'application/zip');
    setMessage(`KiCad-ის პროექტი ჩამოიტვირთა. საქაღალდე ZIP არქივიდან ამოიღეთ და ფაილი circuit.kicad_pro გახსენით.${missing.length ? ` სქემაზე არ არის და ფაილშიც ვერ მოხვდა: ${missing.join(', ')}.` : ''}`);
  };
  /** შუპის ან მომჭერის დადება სქემაზე. */
  const aimSheet = (at?: string, item?: string) => {
    const t = live.current.tool; if (t.k !== 'probe') return; const a = t.aim, list = store.get().project.instruments, q = list.find((x) => x.uuid === a.id);
    if (q?.kind === 'spectrum' || q?.kind === 'lcr') { if (!at) return setMessage('სადენს ან ფეხს დააჭირეთ.'); const next = { ...q, [a.side === 'red' ? 'sred' : 'sblack']: at }; setInstruments(list.map((x) => (x === q ? next : x))); setMessage(''); return setTool(a.side === 'red' && !next.sblack ? { k: 'probe', aim: { ...a, side: 'black' } } : { k: 'select' }); }
    if (q?.kind === 'logic') {
      if (!at) return setMessage('სადენს ან ფეხს დააჭირეთ.');
      const now: LogicScan = a.side === 'black' ? { ...q, sblack: at } : { ...q, channels: q.channels.map((c) => (c.id === a.channel ? { ...c, sred: at } : c)) }, fresh = a.side === 'black' ? !q.sblack : !q.channels.find((c) => c.id === a.channel)?.sred, rest = fresh ? now.channels.find((c) => !c.sred) : undefined; setInstruments(list.map((x) => (x === q ? now : x)));
      setMessage(rest ? `შემდეგია D${now.channels.indexOf(rest)}. თუ მეტი სადენი აღარ გჭირდებათ, Esc დააჭირეთ.` : ''); return setTool(rest ? { k: 'probe', aim: { id: q.uuid, channel: rest.id, side: 'red' } } : { k: 'select' });
    }
    if (q?.kind !== 'scope') return setTool({ k: 'select' });
    if (a.side === 'clamp' ? !item : !at) return setMessage(a.side === 'clamp' ? 'კომპონენტს დააჭირეთ.' : 'სადენს ან ფეხს დააჭირეთ.');
    setInstruments(list.map((x) => (x === q ? { ...q, channels: q.channels.map((c) => (c.id !== a.channel ? c : a.side === 'clamp' ? { ...c, part: item } : { ...c, [a.side === 'red' ? 'sred' : 'sblack']: at })) } : x))); setMessage('');
    setTool(a.side === 'red' && !q.channels.find((c) => c.id === a.channel)?.sblack ? { k: 'probe', aim: { ...a, side: 'black' } } : { k: 'select' });
  };
  /** დაფაზე მდგომი კომპონენტი სქემის კომპონენტს უკავშირდება: ადგილი არ იცვლება, სახელი კი სქემისა ხდება. */
  const tie = (from: string, to: string) => { const p = store.get().project, a = p.parts.find((q) => q.uuid === from), b = p.parts.find((q) => q.uuid === to); if (!a || !b) return; store.edit(link(p, from, to)); setSelected(to); const same = defOf(a.def).valueText(a.params) === defOf(b.def).valueText(b.params); setMessage(`დაფის ${a.ref} ახლა სქემის ${b.ref}-ია.${same ? '' : ` მნიშვნელობა სქემიდან აიღო: ${defOf(b.def).valueText(b.params)}.`}`); };
  const tieAll = () => { const p = store.get().project, list = match(p); if (!list.length) return; store.edit(list.reduce((q, [a, b]) => link(q, a, b), p)); setSelected(undefined); setMessage(`სქემას ${list.length} კომპონენტი დაუკავშირდა. თუ რომელიმე სწორი არ არის, ღილაკს „უკან“ დააჭირეთ და შესაბამისობა თავად მიუთითეთ.`); };
  const missing = project.parts.filter((q) => (drawing ? !q.sch : !onBoard(q)));
  const meterSel = project.instruments.find((q): q is Meter => q.kind === 'meter' && q.uuid === selected && !!q.sch), labelSel = drawn.labels.find((l) => l.uuid === selected);
  const placing = !running && (tool.k === 'place' || tool.k === 'meter' || tool.k === 'ground') ? <PlacingPanel tool={tool} sheet={drawing} part={tool.k === 'place' ? project.parts.find((q) => q.uuid === tool.id) : undefined} onRotate={turn} onMirror={mirror} onCancel={() => setTool({ k: 'select' })} /> : undefined;
  const extra = placing ?? (!drawing || part || jumper || running ? undefined : chosen.length > 1 ? <SheetPanel title={`მონიშნულია: ${chosen.length}`} text="მონიშნული ელემენტები ერთად გადაადგილდება." onRemove={() => remove()} />
    : meterSel ? <SheetPanel learn={guides.meter} title="მულტიმეტრი" text="ვოლტმეტრი პარალელურად ირთვება, ამპერმეტრი კი მიმდევრობით. რეჟიმის შეცვლა ქვემოთ შეგიძლიათ." onRotate={turn} onRemove={() => remove()} />
    : labelSel ? <LabelPanel key={labelSel.uuid} text={labelSel.text} set={(text) => store.edit({ ...project, schematic: { ...drawn, labels: drawn.labels.map((l) => (l === labelSel ? { ...l, text } : l)) } })} onRemove={() => remove()} />
    : drawn.wires.some((w) => w.uuid === selected) ? <SheetPanel title="სადენი" text={`კვანძი: ${spotName(project, `@${drawn.wires.find((w) => w.uuid === selected)!.from.join()}`)}. სადენის გაწევა მას პარალელურად გადაიტანს.`} onRemove={() => remove()} />
    : drawn.grounds.some((g) => g.uuid === selected) ? <SheetPanel learn={guides.ground} title="მიწა" onRotate={turn} text="ამ წერტილის პოტენციალი 0 V-ია და სხვა ძაბვები მის მიმართ აითვლება. მიწის ყველა ნიშანი ერთმანეთთან შეერთებულია." onRemove={() => remove()} /> : undefined);
  const failure = snap?.failures.at(-1), supply = view3d.parts.find((q) => snap?.limiting.has(q.uuid)), out = supply && snap?.readings.get(supply.uuid);
  const shorted = !!supply && !!out && out.v['+'] - out.v['-'] < Math.min(0.3, supply.params.voltage * 0.1);
  const status = snap?.stuck ? 'ამ წრედის გამოთვლა ვერ მოხერხდა. სიმულაცია გააჩერეთ, მნიშვნელობები შეამოწმეთ და თავიდან სცადეთ.'
    : shorted ? `მოკლე ჩართვა! კვების ბლოკი დენს ${eng(supply!.params.current, 'A')}-ზე ზღუდავს, ამიტომ ძაბვა თითქმის ნულამდე დაეცა. შეამოწმეთ, პლიუსი და მინუსი ერთმანეთთან პირდაპირ ხომ არ არის შეერთებული.`
    : failure ? `${failure.ref} დაზიანდა. ${failure.label}: ${eng(failure.value, failure.unit)}, დასაშვებია ${eng(failure.max, failure.unit)}. ${failure.fix}`
    : snap?.warnings[0] ? `${snap.warnings[0].ref} გადატვირთულია. ${snap.warnings[0].label}: ${eng(snap.warnings[0].value, snap.warnings[0].unit)}, დასაშვებია ${eng(snap.warnings[0].max, snap.warnings[0].unit)}.` : supply ? `კვების ბლოკი დენს ${eng(supply!.params.current, 'A')}-ზე ზღუდავს (CC), ამიტომ ძაბვა დაყენებულზე დაბალია.`
    : snap && snap.pace < 0.8 ? `ეს სიხშირე რეალურ დროში ვერ ითვლება. სიმულაცია დაახლოებით ${Math.max(2, Math.round(1 / Math.max(snap.pace, 0.001)))}-ჯერ უფრო ნელა მიმდინარეობს. შენელებული სიჩქარე აირჩიეთ.` : '';
  const guide = tool.k === 'trace' ? '' : tool.k === 'ground' ? 'იმ წერტილს დააჭირეთ, რომლის პოტენციალიც 0 V უნდა იყოს.' : tool.k === 'label' ? 'იმ სადენს ან ფეხს დააჭირეთ, რომელსაც სახელს არქმევთ. ერთნაირი სახელის მქონე წერტილები ერთმანეთთან შეერთებულია.' : tool.k === 'meter' ? 'სქემაზე მულტიმეტრის ადგილი მიუთითეთ. შემობრუნებისთვის R გამოიყენეთ.'
    : drawing && tool.k === 'place' ? 'სქემაზე კომპონენტის ადგილი მიუთითეთ. R კომპონენტს აბრუნებს, M სარკისებურად აბრუნებს, Esc კი მოქმედებას აუქმებს.' : drawing && tool.k === 'wire' ? 'ჯერ სადენის დასაწყისი მიუთითეთ, შემდეგ მოღუნვის ადგილები, ბოლოს კი ფეხი ან სადენი. Enter სადენს ასრულებს.' : drawing && tool.k === 'probe' ? (tool.aim.side === 'clamp' ? 'ის კომპონენტი აირჩიეთ, რომლის დენიც გაინტერესებთ.' : `სადენს დააჭირეთ, რომელსაც ${tool.aim.side === 'red' ? 'წითელი' : 'შავი'} შუპი უნდა შეეხოს.`)
    : tool.k === 'place' && twoRow(defOf(tool.def)) ? 'კომპონენტი დაფაზე მიიტანეთ და დააჭირეთ: ფეხები უახლოეს თავისუფალ რიგებში თავისით ჩაჯდება. R კომპონენტს აბრუნებს, Esc კი მოქმედებას აუქმებს.' : tool.k === 'place' ? 'ის ხვრელი აირჩიეთ, სადაც პირველი ფეხი უნდა ჩაჯდეს. R კომპონენტს აბრუნებს, Esc კი მოქმედებას აუქმებს.' : tool.k === 'wire' ? (tool.from ? `სადენი ${tool.from} ხვრელიდან იწყება. მეორე ხვრელი აირჩიეთ. თუ დაფის გარეთ ან Shift-ით დააჭერთ, სადენი იმ ადგილას მოიღუნება.` : 'ის ხვრელი აირჩიეთ, საიდანაც სადენი უნდა დაიწყოს.')
    : tool.k === 'probe' ? (tool.aim.side === 'clamp' ? 'ის კომპონენტი აირჩიეთ, რომლის დენიც გაინტერესებთ.' : `ხვრელს დააჭირეთ, სადაც ${leadOf(project, tool.aim) ?? `${tool.aim.side === 'red' ? 'წითელი' : 'შავი'} შუპი`} უნდა შეეხოს.`) : '';

  return (
    <div className={`workshop pane-${pane}${running ? ' running' : ''}${left ? '' : ' noleft'}${right ? '' : ' noright'}${docked ? ' coding' : ''}`}>
      <div className="toolbar">
        <button className="primary run" onClick={() => void toggleRun()} aria-pressed={running}>{running ? '■ გაჩერება' : pane === 'both' ? (drawing ? '▶ სქემის ჩართვა' : '▶ დაფის ჩართვა') : '▶ ჩართვა'}</button>
        <span className="segmented three" role="group" aria-label="რა ჩანს">{([['sheet', 'სქემა'], ['board', 'დაფა'], ['both', 'ორივე']] as const).map(([k, n]) => <button key={k} aria-pressed={pane === k} onClick={() => showPane(k)}>{n}</button>)}</span>
        <span className="edit">
          <button disabled={running || !past.length} onClick={store.undo} title="Ctrl+Z">უკან</button><button disabled={running || !future.length} onClick={store.redo} title="Ctrl+Y">წინ</button>
          <button disabled={running} aria-pressed={tool.k === 'wire'} onClick={() => { setMessage(''); setTool(tool.k === 'wire' ? { k: 'select' } : { k: 'wire', via: [] }); }} title="W">სადენი</button>
          {drawing && <><button disabled={running} aria-pressed={tool.k === 'ground'} onClick={() => { setMessage(''); setTool(tool.k === 'ground' ? { k: 'select' } : { k: 'ground', rot: 0 }); }}>მიწა</button>{level !== 'child' && <button disabled={running} aria-pressed={tool.k === 'label'} onClick={() => { setMessage(''); setTool(tool.k === 'label' ? { k: 'select' } : { k: 'label' }); }}>სახელი</button>}</>}
          {level !== 'child' && <button aria-pressed={spice} disabled={running} title="SPICE-ის ანალიზი სქემიდან" onClick={() => { if (!spice) { if (pane === 'board') showPane('both'); activate('schematic'); if (!project.spice) store.edit({ ...store.get().project, spice: newSetup() }, false); } else if (tool.k === 'trace') setTool({ k: 'select' }); setSpice(!spice); }}>SPICE</button>}
        </span>
        {nanos.length > 0 && <button className="codebtn" aria-pressed={coding} title="მიკროკონტროლერის პროგრამა" onClick={() => { setCoding(!coding); if (!coding) { warm(); setRight(true); const q = nanos.find((x) => x.uuid === selected); if (q) setCodeOf(q.uuid); } }}>კოდი</button>}
        <button className="checkbtn" disabled={running} aria-pressed={checking && !running} title="სქემის შეცდომები და დაფის შედარება სქემასთან" onClick={() => { setChecking(!checking); if (!checking) setRight(true); }}>შემოწმება</button>
        {pane !== 'sheet' && <span className="views" role="group" aria-label="დაფის ხედი">{(['top', 'angle'] as const).map((v) => <button key={v} aria-pressed={view === v} onClick={() => { setView(v); viewRef.current = v; scene.current?.view(v); }}>{v === 'top' ? 'ზემოდან' : '3D'}</button>)}</span>}
        <span className="level"><button aria-expanded={menu} onClick={() => setMenu(!menu)}>დონე: {levels[level][0]} ▾</button>
          {menu && <div className="menu" role="menu">{(Object.keys(levels) as Level[]).map((k) => <button key={k} role="menuitemradio" aria-checked={k === level} onClick={() => { store.level(k); setMenu(false); }}><b>{levels[k][0]}</b><span>{levels[k][1]}</span></button>)}</div>}</span>
        <span className="edit files">
          <input className="title" aria-label="წრედის სახელი" value={project.title} maxLength={80} onChange={(e) => store.edit({ ...project, title: e.target.value }, false)} />
          <button disabled={running} onClick={() => { store.edit(emptyProject()); store.origin(); setSelected(undefined); }}>ახალი</button><button disabled={running} onClick={() => file.current!.click()}>გახსნა</button>
          <button onClick={() => save(`${fileName(project.title)}.json`, JSON.stringify(project, null, 2), 'application/json')}>შენახვა</button>{level !== 'child' && <button onClick={kicad}>KiCad</button>}
          <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => { void open(e.target.files?.[0]); e.target.value = ''; }} />
        </span>
      </div>
      <aside className="palette" aria-label="კომპონენტები" onKeyDown={(e) => { if (find) walk(e, () => setFind('')); }}>
        {missing.length > 0 && !running && <section className="tray"><h2>{drawing ? 'დაფიდან სქემაზე' : 'სქემიდან დაფაზე'}</h2><p>{drawing ? 'დაფაზე დევს, სქემაზე ჯერ არ არის:' : 'სქემაზეა, დაფაზე ჯერ არ დევს:'}</p><div className="chips">{missing.map((q) => <button key={q.uuid} aria-pressed={tool.k === 'place' && tool.id === q.uuid} title={defOf(q.def).name} onPointerDown={(e) => pick(e, q.def, q.uuid)}>{q.ref}</button>)}</div>
          {drawing && <button className="wide" onClick={() => { store.edit(layOut(store.get().project)); requestAnimationFrame(() => sheetPane.current?.fit()); }}>ყველას განლაგება</button>}</section>}
        <input className="find" type="search" aria-label="ძებნა" placeholder={level === 'child' ? 'ძებნა, მაგ. დიოდი' : 'ძებნა, მაგ. 595'} value={find} onChange={(e) => setFind(e.target.value.slice(0, 60))} />
        {groups.map((g) => { const word = find.trim(), list = offered.filter((d) => d.group === g && (d.basic || level !== 'child') && (!word || meetsAll(word, partText(d)))), open = group === g || !!word; return list.length > 0 && (
          <section key={g}><h2><button aria-expanded={open} onClick={() => { const n = open ? '' : g; setGroup(n); remember('wredebi.group', n); }}><i>{open ? '▾' : '▸'}</i>{g}<small>{list.length}</small></button></h2>
            {open && <div className={g === 'მიკროკონტროლერები' ? 'boards' : list[0].box ? 'rows' : ''}>{list.map((d) => (
              <button key={d.id} title={d.box ? d.description.hobby : undefined} aria-label={d.box ? d.name : undefined} disabled={running} aria-pressed={tool.k === 'place' && tool.def === d.id} onPointerDown={(e) => pick(e, d.id)} onKeyDown={(e) => { if (e.key === 'Enter') { if (isSource(d.id) && !drawing) addSource.current(d.id); else setTool({ k: 'place', def: d.id, rot: 0 }); } }}>
                {pics[d.id] && <img src={pics[d.id]} alt="" draggable={false} />}{d.box ? <><b>{d.name.split(' · ')[0]}</b><span>{d.name.split(' · ')[1]}</span></> : <span>{d.name}</span>}</button>))}</div>}</section>); })}
        {find.trim() && <>{higher > 0 && <div className="nohit">საშუალო დონეზე კიდევ {higher} კომპონენტი გამოჩნდება.<button disabled={running} onClick={() => store.level('hobby')}>საშუალო დონის ჩართვა</button></div>}<Results q={find} kinds={ELSEWHERE} busy={running} title="სხვა შედეგები" none="სხვა განყოფილებებში ვერაფერი მოიძებნა." take={(h) => { if (h.kind !== 'circuit') return false; setTool({ k: 'select' }); setSelected(undefined); setMessage(''); openCircuit(h.id); requestAnimationFrame(() => sheetPane.current?.fit()); return true; }} /></>}
      </aside>
      <div className="center">
      <div className={`sheetpane${drawing ? ' active' : ''}`}>
        {pane !== 'board' && <Sheet project={project} tool={tool} setTool={setTool} chosen={chosen} choose={choose} running={running} active={drawing} snap={snap} sim={sim} level={level} onActivate={() => activate('schematic')} onTurn={turn} say={setMessage} setControl={(id, control) => setPart(id, { control }, false)} aimAt={aimSheet} tags={tags} showNets={spice} handle={sheetPane}
          onTrace={(t) => { const p = store.get().project, q = p.spice ?? newSetup(); if (!q.traces.includes(t)) store.edit({ ...p, spice: { ...q, traces: [...q.traces, t].slice(-12) } }, false); }} />}
        {!running && pane !== 'board' && !project.parts.some((q) => q.sch) && !bounds(project) && tool.k === 'select' && <p className="notice empty">სქემა ცარიელია. კომპონენტი მარცხენა პანელში აირჩიეთ და შემდეგ ფურცელზე დააჭირეთ.</p>}
        {pane === 'both' && <span className="paneno">სქემა{drawing ? ', აქტიური' : ''}</span>}
        {drawing && (status || guide || message) && <p className={`notice ${status || (message && !guide) ? (failure || shorted || snap?.stuck ? 'bad' : 'warnish') : ''}`} role="status">{status || message || guide}</p>}
      </div>
      <div className={`stage${drawing ? '' : ' active'}`} ref={host}>
        <div className="tip" ref={tip} hidden />
        {pane === 'both' && <span className="paneno">დაფა{drawing ? '' : ', აქტიური'}</span>}
        {broken3d && <p className="notice bad">ამ ბრაუზერში 3D გრაფიკის ჩართვა ვერ მოხერხდა. სხვა ბრაუზერი სცადეთ.</p>}
        {!broken3d && !running && !project.parts.some(onBoard) && !project.jumpers.length && tool.k === 'select' && <p className="notice empty">{project.parts.some((q) => q.sch) ? 'დაფა ცარიელია. სქემის ასაწყობად კომპონენტები მარცხენა პანელში, სიიდან „სქემიდან დაფაზე“, აიღეთ.' : 'დაფა ცარიელია. ჯერ კვების ბლოკი დაამატეთ: მარცხენა პანელში მას დააჭირეთ.'}</p>}
        {!drawing && (status || guide || message) && <p className={`notice ${status || (message && !guide) ? (failure || shorted || snap?.stuck ? 'bad' : 'warnish') : ''}`} role="status">{status || message || guide}</p>}
      </div>
        <button className="edge l" aria-label={left ? 'კომპონენტების აკეცვა' : 'კომპონენტების გაშლა'} title={left ? 'კომპონენტების აკეცვა' : 'კომპონენტების გაშლა'} onClick={() => { setLeft(!left); remember('wredebi.left', left ? '0' : '1'); }}>{left ? '‹' : '›'}</button>
        <button className="edge r" aria-label={right ? 'მარჯვენა პანელის აკეცვა' : 'მარჯვენა პანელის გაშლა'} title={right ? 'მარჯვენა პანელის აკეცვა' : 'მარჯვენა პანელის გაშლა'} onClick={() => setRight(!right)}>{right ? '›' : '‹'}</button>
        {docked && part && part.def !== 'nano' && <div className="quick"><b>{part.ref}</b><Control part={part} set={(control) => setPart(part.uuid, { control }, false)} /><button onClick={() => setCoding(false)}>თვისებები</button></div>}
        <div className="float">
          {origin && <a className="button" href={`#${origin.page ?? 'reference'}/${origin.id}`} title={origin.title}>← {origin.page ? 'პროექტში' : 'სტატიაში'}: {origin.title}</a>}
          {running && speed === 1 && project.parts.some((q) => q.def === 'speaker') && <SoundButton ref={ring} />}
          {running && <select aria-label="სიმულაციის სიჩქარე" value={speed} onChange={(e) => setSpeed(+e.target.value)}>{speeds.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>}
          {tool.k === 'wire' && <span className="colors" role="group" aria-label="სადენის ფერი"><button aria-pressed={!color} onClick={() => setColor(undefined)}>ავტო</button>{wireColors.map((c) => <button key={c} aria-label={`ფერი ${c}`} aria-pressed={color === c} style={{ background: c }} onClick={() => setColor(c)} />)}</span>}
        </div>
      </div>
      {spice && pane !== 'board' && <Spice pro={level === 'pro'} project={project} edit={(q) => store.edit({ ...store.get().project, spice: q }, false)} picking={tool.k === 'trace'} pick={(on) => setTool(on ? { k: 'trace' } : { k: 'select' })} onTags={setTags} onClose={() => { setSpice(false); if (tool.k === 'trace') setTool({ k: 'select' }); }} save={(name, data) => save(name, data, 'text/plain')} />}
      {coding && nanos.length > 0 && <CodePanel level={level} parts={nanos} id={codeId} pick={setCodeOf} running={running} build={builds[codeId] ?? {}} log={logOf(codeId)} place={codePlace} setPlace={setCodePlace} onLabels={(plot) => { const p = store.get().project; store.edit({ ...p, parts: p.parts.map((q) => (q.uuid === codeId ? { ...q, plot } : q)) }, false); }} onProgram={(q) => { setProgram(codeId, q); if (builds[codeId]?.problems || builds[codeId]?.error) setBuilds((b) => ({ ...b, [codeId]: {} })); }} onUpload={() => void upload()} onSend={(x) => sim.current?.send(codeId, x)} onClose={() => setCoding(false)} />}
      <aside className="side" hidden={docked}>
        {checking && !running && <Check findings={findings} issues={issues} hint={hint} drawn={project.parts.some((q) => q.sch) || drawn.wires.length > 0} built={project.parts.some(onBoard)} chosen={chosen} show={(ids, where) => { setTool({ k: 'select' }); reveal(where); choose(ids); }} mates={mates} onLink={tie} onMatch={() => tieAll()} onHint={(q) => { if (q) { setTool({ k: 'select' }); reveal('board'); } setAsked(q); }} onClose={() => setChecking(false)} />}
        <Inspector sheet={drawing} onReset={() => sim.current?.reset(selected!)} extra={extra} onCopy={() => double(part!)} linker={mates.some((q) => q.part.uuid === selected) && !checking ? <Linker mates={mates.filter((q) => q.part.uuid === selected)} onLink={tie} /> : undefined} onMirror={mirror} onModel={level !== 'child' && drawing ? (model) => setPart(part!.uuid, { model: model || undefined }) : undefined} part={part} jumper={jumper} reading={part && snap?.readings.get(part.uuid)} charge={selected ? snap?.charge.get(selected) : undefined} actual={part && project.conditions?.spread ? actual(part, project.conditions) : undefined} detail={snap?.detail?.uuid === selected ? snap?.detail : undefined} onStraighten={() => { let p = project; for (const pin of part ? Object.keys(part.via ?? {}) : [undefined]) p = withVia(p, selected!, pin, []); store.edit(p); }} running={running} broken={!!snap?.failures.some((f) => f.uuid === selected)} level={level} empty={!project.parts.length}
          onParams={(params) => setPart(part!.uuid, { params }, !running)} onControl={(control) => setPart(part!.uuid, { control }, false)} onRotate={turn} onRemove={() => remove()}
          onColor={(c) => store.edit({ ...project, jumpers: project.jumpers.map((j) => (j.uuid === selected ? { ...j, color: c } : j)) })} />
        <Instruments project={project} view={view3d} sheet={drawing} name={(at) => spotName(project, at)} draw={(id) => { setMessage(''); setTool({ k: 'meter', rot: 0, ...(id ? { id } : {}) }); }} snap={snap} speed={speed} scopeAllowed={level !== 'child'} pro={level === 'pro'} aim={tool.k === 'probe' ? tool.aim : undefined} setAim={(aim) => setTool(aim ? { k: 'probe', aim } : { k: 'select' })} edit={(list) => { const was = project.instruments, turned = list.find((q) => q.kind === 'meter' && q.mode[0] !== 'V' && was.some((x) => x.uuid === q.uuid && x.kind === 'meter' && x.mode[0] === 'V')); setInstruments(list); if (drawing && turned) store.edit(insertInline(store.get().project, turned.uuid), false); }} />
        {!drawing && <section className="panel sizes"><h2>სამაკეტო დაფა</h2><div className="row" role="group" aria-label="დაფის ზომა">{(['mini', 'half', 'full'] as const).map((k) => { const { cols, holes, name } = boards[k], on = (project.size ?? 'half') === k; return <button key={k} disabled={running} aria-pressed={on} onClick={() => { if (on) return; const lost = lostOn(project, k); if (lost.length) return setMessage(`წრედი ამ დაფაზე არ ეტევა. ჯერ გაათავისუფლეთ ხვრელები: ${lost.slice(0, 6).join(', ')}${lost.length > 6 ? ' და სხვა' : ''}.`); setMessage(''); store.edit(resize(project, k)); }}><svg viewBox="0 0 66 26" aria-hidden="true"><rect x={33 - cols / 2} y={k === 'mini' ? 6 : 1} width={cols} height={k === 'mini' ? 14 : 24} rx="1.5" /><path d={`M${35 - cols / 2} 13h${cols - 4}`} /></svg>{name}<small>{holes} ხვრელი</small></button>; })}</div></section>}
        <RealPanel key={project.uuid} value={project.conditions} level={level} sheet={drawing} nano={project.parts.some((q) => q.def === 'nano')} set={(c) => { const { conditions: _, ...rest } = store.get().project; store.edit(c ? { ...rest, conditions: c } : rest, !running); }} />
      </aside>
      <p className="phone-note">ტელეფონზე წრედის ნახვა და ჩართვა შეგიძლიათ. აწყობისთვის საიტი პლანშეტზე ან კომპიუტერზე გახსენით.</p>
    </div>
  );
}

/** ლოგიკური ანალიზატორის რომელი სადენი იდება. */
const leadOf = (p: Project, a: Aim) => { const q = p.instruments.find((x) => x.uuid === a.id); return q?.kind === 'logic' ? (a.side === 'black' ? 'GND სადენი' : `D${q.channels.findIndex((c) => c.id === a.channel)} სადენი`) : undefined; };

/** სქემის ელემენტის მოკლე პანელი. */
function SheetPanel({ title, text, learn, onRotate, onRemove }: { title: string; text: string; learn?: string; onRotate?(): void; onRemove(): void }) {
  return <section className="panel"><h2>{title}</h2><p>{text}</p>{learn && <p><Learn id={learn} /></p>}<div className="row">{onRotate && <button onClick={onRotate} title="R">შემობრუნება</button>}<button onClick={onRemove} title="Delete">წაშლა</button></div></section>;
}
function LabelPanel({ text: value, set, onRemove }: { text: string; set(v: string): void; onRemove(): void }) {
  const [text, setText] = useState(value), ok = /^[A-Za-z]\w{0,19}$/.test(text) || isGround(text), done = () => { if (ok && text !== value) set(text); };
  return <section className="panel"><h2>კვანძის სახელი</h2><label className="field"><span>სახელი</span><input autoFocus value={text} aria-invalid={!ok} maxLength={20} onFocus={(e) => e.target.select()} onChange={(e) => setText(e.target.value)} onBlur={done} onKeyDown={(e) => { if (e.key === 'Enter') done(); }} /></label>
    {!ok && <p className="warn">სახელი ლათინური ასოთი უნდა იწყებოდეს და მხოლოდ ასოებს, ციფრებსა და ქვედა ტირეს შეიცავდეს, რადგან SPICE და KiCad სხვა სიმბოლოებს ვერ კითხულობს.</p>}<p>ერთნაირი სახელის კვანძები სადენის გარეშეც შეერთებულია. GND მიწას აღნიშნავს.</p><div className="row"><button onClick={onRemove}>წაშლა</button></div></section>;
}
/** კომპონენტი არჩეულია, მაგრამ ჯერ არ დევს: აქედანაც ტრიალდება, ტაბლეტზე კლავიატურის გარეშე. */
function PlacingPanel({ tool, sheet, part, onRotate, onMirror, onCancel }: { tool: Extract<Tool, { rot: number }>; sheet: boolean; part?: Part; onRotate(): void; onMirror(): void; onCancel(): void }) {
  const d = tool.k === 'place' ? defOf(tool.def) : undefined, sch = { x: 0, y: 0, rot: tool.rot, ...(tool.k === 'place' && tool.mirror ? { mirror: true } : {}) };
  return <section className="panel"><h2>{d?.name ?? (tool.k === 'ground' ? 'მიწა' : 'მულტიმეტრი')}</h2>
    {sheet ? <div className="sheet preview"><svg viewBox="-170 -90 340 180" aria-hidden="true">{d ? <PartArt part={part ?? { uuid: '', ref: d.refPrefix, def: d.id, params: (tool.k === 'place' && tool.like?.params) || defaults(d), board: {} }} sch={sch} /> : tool.k === 'ground' ? <GroundArt {...sch} /> : <MeterArt mode="V" sch={sch} />}</svg></div> : <p>{d && isSource(d.id) ? 'წყარო დაფის გვერდით განთავსდება.' : `შემობრუნება: ${tool.rot}°`}</p>}
    <p>{sheet ? 'კომპონენტი საჭიროებისამებრ შემოაბრუნეთ და შემდეგ სქემაზე მისი ადგილი მიუთითეთ.' : 'კომპონენტი საჭიროებისამებრ შემოაბრუნეთ და შემდეგ დაფაზე მისი ადგილი მიუთითეთ.'} კლავიატურაზე R, მაუსზე მარჯვენა ღილაკი.</p>
    <p><Learn id={d?.article ?? (tool.k === 'ground' ? guides.ground : guides.meter)} /></p>
    <div className="row"><button className="primary" onClick={onRotate} title="R">შემობრუნება</button>{sheet && d && <button onClick={onMirror} title="M">სარკე</button>}<button onClick={onCancel} title="Esc">გაუქმება</button></div></section>;
}
