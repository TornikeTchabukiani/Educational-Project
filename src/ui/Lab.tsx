import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { themes } from '../three/room';
import { arrows } from '../content/Formula';
import { experiments, mend, open, slipOf, type View } from '../lab/experiments';
import { ahead, begin, changes, comeback, possible, skip as doStep, type Start } from '../lab/guide';
import { measure, platePair } from '../lab/measure';
import { beam, beamPath, dropCharge, dropSpeed, misfit } from '../lab/devices';
import { labGroups, labItems, labName, param } from '../lab/items';
import { bAt, isMagnetic, magnetics, nearestSource } from '../lab/magnet';
import { advance, isElectron, launch, newBits, pose, still, topSpeed, type Motion } from '../lab/motion';
import { freePlace, isCloth, isMetal, isRod, leafAngle, place, relax, sense, settle, solve, spark, type Solved } from '../lab/physics';
import { kinds, valuesOf } from '../lab/records';
import { fitPart, hintOf, seatIn, sync, tidy, kitOf, kits, onShelf, plug, pour, setupOf, shelve, shift, unplug, wireKey, working } from '../lab/kit';
import { labParts, partOf, type LabPart } from '../lab/parts';
import { isRig, paramOf, rigs, salts } from '../lab/rigs';
import { emptyLab, lab, parseLab, useLab } from '../lab/store';
import { TABLE, type LabDef, type LabItem, type LabProject, type Layers, type Row, type RowKind } from '../lab/types';
import { newId } from '../model/uuid';
import { labelHeight, LabScene, labThumbnails, partThumbnails } from '../three/lab';
import { colorOf, fit, LabChart } from './LabChart';
import { captionOf, carry, FORCED, forcesOf, layerNames, MAGNETIC, Param, passMagnet, plain, readArm, signed, Slide, speeds, speedText, tesla, type Flag } from './labParts';
import { meetsAll, toolText } from '../search/find';
import { Results, walk } from './Finder';
import { forget, Learn, visit } from './Learn';
import { Microscope } from './Microscope';
import { RigPanel } from './RigPanel';
import { student } from '../bot/student';
import { BotChat } from './BotChat';
import { Bot, type Mood } from '../three/bot';
import type { Table } from '../bot/brain';
import { corner, greetings, hover, over, Thought, trail, type Seat, type Tone } from './Thought';

const wideOpen = (k: string, v?: boolean) => { try { if (v === undefined) return localStorage.getItem(`gonieri.${k}`); localStorage.setItem(`gonieri.${k}`, v ? '1' : '0'); } catch { /* არ არის აუცილებელი */ } return null; };
/** რამდენი სანტიმეტრით უნდა დაშორდეს ბარათი საგნის ცენტრს. */
const reach: Partial<Record<LabDef, number>> = { balance: 17, plate: 10, metal: 10, ebonite: 5, glass: 5, electroscope: 7, bits: 7, sensor: 6, pendulum: 5, cage: 10, magnet: 8, compass: 5, hall: 6, wire: 4, coil: 8, ...Object.fromEntries(Object.entries(rigs).map(([k, r]) => [k, r.size + 1])), beam: 12, millikan: 8, pipe: 5 };
/** ზოლიდან გახსნილი სია: ნაბიჯები ან მზა ცდები. */
type Open = '' | 'steps' | 'menu';
/** შესრულებული ნაბიჯები; სხვა გვერდიდან დაბრუნებისას არ იკარგება. */
const steps = new Map<string, number>();
const progress = {
  get: (id: string): number | undefined => { if (!steps.has(id)) { const [u, n] = student.read<[string, number] | []>('step', []); if (u === id && Number.isInteger(n) && n! > 0 && n! < 30) steps.set(id, n!); } return steps.get(id); },
  set: (id: string, n: number) => { steps.set(id, n); student.write('step', [id, n]); },
};
type Drag = { k: 'item'; id: string; height: number; dx: number; dz: number; from: LabProject; moved: boolean; x: number; y: number } | { k: 'new'; def: LabDef; x: number; y: number; moved: boolean }
  /** ნაწილი ხელშია. dx, dz: სად ჩავჭიდეთ ხელი; fresh: თაროდან მოდის; over: ბუდის ან ჭურჭლის თავზეა. */
  | { k: 'part'; id: string; part: string; from: LabProject; moved: boolean; x: number; y: number; dx: number; dz: number; height: number; fresh?: boolean; over?: boolean; /** უძრავად დაჭერისას შესრულდება. */ tap?: number; /** თაროდან წავიდა, მაგრამ მაგიდამდე ჯერ არ მისულა. */ away?: boolean }
  /** სადენის ბოლო ხელშია; was: სადენი, რომელიც გამოვაძრეთ. */ | { k: 'wire'; id: string; from: LabProject; anchor: string; was?: [string, string]; moved: boolean; x: number; y: number }
  /** ღილაკი ან სახელური. */ | { k: 'touch'; id: string; from: LabProject; act?: number; param?: string; start: number; moved: boolean; x: number; y: number };

/** პარამეტრი, რომელსაც საგანზე მდგარი სახელური ცვლის. სასწორის თავის კუთხე ცალკე ინახება. */
const knobOf = (q: LabItem, key?: string) => { if (!key) return undefined; if (key === 'head') return { min: 0, max: 540, step: 5, options: undefined, now: q.head ?? 0, put: (v: number): Partial<LabItem> => ({ head: v }) }; const x = labItems[q.def].params?.find((o) => o.key === key); return x && { min: x.min, max: x.max, step: x.step, options: x.options, now: param(q, key), put: (v: number): Partial<LabItem> => ({ p: { ...q.p, [key]: v } }) }; };

/** რას აჩვენებს ლაბორატორიის ძებნა ხელსაწყოების გარდა. */
const ELSEWHERE = ['lab', 'article', 'circuit'] as const;
export function Lab() {
  const { project, past, future, origin } = useLab(), host = useRef<HTMLDivElement>(null), scene = useRef<LabScene>(undefined), file = useRef<HTMLInputElement>(null), tags = useRef<HTMLDivElement>(null), card = useRef<HTMLDivElement>(null), panel = useRef<HTMLDivElement>(null);
  const [selected, select] = useState<string | undefined>(() => { const p = lab.get().project; return p.items.length === 1 ? p.items[0].uuid : undefined; }), [view, setView] = useState<'top' | 'angle'>('angle'), [message, setMessage] = useState(''), [broken, setBroken] = useState(false), [tools, setTools] = useState(() => { if (visit.seek) return true; try { return localStorage.getItem('gonieri.tools') !== '0'; } catch { return true; } }), [pics, setPics] = useState<Record<string, string>>({}), [axis, setAxis] = useState<string>('r'), [kind, setKind] = useState<RowKind>('balance'), [quantity, setQuantity] = useState(0), [grain, setGrain] = useState(2.4), [speed, setSpeed] = useState(20), [group, setGroup] = useState<string>(labGroups[0]), [find, setFind] = useState(() => visit.seek ?? ''), [passed, setPassed] = useState(() => { const p = lab.get().project; return Math.min(progress.get(p.uuid) ?? 0, experiments.find((e) => e.id === p.experiment)?.steps.length ?? 0); }), [, tick] = useState(0), [carrying, setCarrying] = useState(false), [show, setShow] = useState(() => wideOpen('show') !== '0' && innerWidth > 720), [book, setBook] = useState(false), [list, setList] = useState<Open>('');
  /** ack: ბოლო ახსნა, რომელიც მომხმარებელმა უკვე წაიკითხა; hello: მისალმება, რომელიც ლაბორატორიაში შემოსვლისას ერთხელ ჩანს. */
  const [ack, setAck] = useState(() => (progress.get(lab.get().project.uuid) ? progress.get(lab.get().project.uuid)! : -1)), [hello, setHello] = useState(() => { const p = lab.get().project; return !p.items.length ? greetings.empty() : p.experiment && !progress.get(p.uuid) ? greetings.ask() : greetings.back(); }), [hint, setHint] = useState(false), [folded, setFolded] = useState('');
  /** ხუთკუნჭულა: chat – საუბარი გახსნილია; rest – კუთხეში სძინავს და თავისით არაფერს ამბობს. */
  const [chat, setChat] = useState(false), [rest, setRest] = useState(() => student.read('rest', false)), [about, setAbout] = useState<string>(), botBox = useRef<HTMLButtonElement>(null), feel = useRef<{ joy: number; busy: boolean; spark: number; rest: boolean; pointer?: [number, number]; /** ხედი ან საგანი უჭირავს. */ down: boolean; used: number }>({ joy: 0, busy: false, down: false, spark: -1e9, rest, used: performance.now() }); feel.current.rest = rest && !chat;
  /** ნაბიჯის დასაწყისი და ის, რაც ხუთკუნჭულამ შენიშნა: ნაბიჯი ვეღარ სრულდება ან მოსწავლემ წინ გაასწრო. */
  const mark0 = useRef<Start>(undefined), pace = useRef({ acted: performance.now(), checked: 0, moving: false }), waived = useRef(new Set<string>()), [trouble, setTrouble] = useState<{ uuid: string; n: number; next?: number }>();
  const cloudBox = useRef<HTMLDivElement>(null), cloudDots = useRef<HTMLDivElement>(null), aim = useRef<{ id: string; at?: string }>({ id: '' });
  const motion = useRef<Motion>(still()), forces = useRef(new Map<string, [number, number]>()), solved = useRef<Solved>(undefined), drag = useRef<Drag>(undefined), dirty = useRef(true), chosen = useRef(selected); chosen.current = selected;
  const angles = () => pose(motion.current);
  if (!solved.current) solved.current = solve(project.items);
  /** მონიშნული ნაწილი, თუ დანადგარი ნაწილებად იყოფა. */
  const [part, setPart] = useState<{ id: string; k?: string }>(), pieceNow = useRef<LabPart>(undefined);
  const putAway = useRef(() => {});
  const experiment = experiments.find((e) => e.id === project.experiment), found = project.items.find((q) => q.uuid === selected), near = found && partOf(found.def, part?.id === selected ? part?.k : undefined), /* თაროზე დადებულ ნაწილს ბარათი არ აქვს */ item = near && found.kit && !near[0].startsWith('w:') && !shift(found.def, found.kit, near[0]) ? undefined : found, piece = item && near, side = piece?.[0]; pieceNow.current = piece?.[1];
  /** ცდის საგნები, რომლებიც მაგიდაზე არ არის, და დანადგარი, რომელიც ჯერ აწყობილი არ არის. */
  const absent = experiment ? open(experiment).items.filter((q) => !project.items.some((o) => o.uuid === q.uuid)) : [], unbuilt = project.items.find((q) => q.kit && !working(q)), building = !!unbuilt || (!!absent.length && passed === 0), buildNow = useRef(building), [clue, setClue] = useState(false); buildNow.current = building;
  putAway.current = () => { if (!item || !piece) return; const [k, me] = piece, p = lab.get().project; if (k.startsWith('w:')) { swap(unplug(item, k.slice(2).split('|') as [string, string]), p); setPart({ id: item.uuid }); } else if (!me.ghost) { swap(shelve(item, k), p); select(undefined); } };

  /** ყველა ცვლილება აქ გადის: ხახუნი, შეხება და გამტარების წონასწორობა ერთდროულად ითვლება. from: „უკან“ ღილაკის მდგომარეობა. */
  const change = useCallback((items: LabItem[], from?: LabProject, more: Partial<LabProject> = {}) => { const p = lab.get().project; lab.edit({ ...p, ...more, items: settle(p.items, items, angles()) }, from); }, []);
  const edit = useCallback((id: string, c: Partial<LabItem>, track = true) => { const p = lab.get().project; change(p.items.map((q) => (q.uuid === id ? (c.p ? tidy({ ...q, ...c }, q) : { ...q, ...c }) : q)), track ? p : undefined); }, [change]);
  const patch = (c: Partial<LabProject>, track = true) => { const p = lab.get().project; lab.edit({ ...p, ...c }, track ? p : undefined); };

  const logged = useRef(new Set<string>()), log = useCallback((r: Row) => { const p = lab.get().project; setKind(r.kind); setQuantity(0);
    // რვეული მიკროსკოპს ადგილს წაართმევდა, ამიტომ წვეთების ცდაში ის საკმარისი გაზომვების შემდეგ იხსნება
    if (r.kind !== 'millikan' || p.rows.filter((q) => q.kind === 'millikan').length >= 5) setBook(true); lab.edit({ ...p, rows: [...p.rows, p.run ? { ...r, run: p.run } : r].slice(-200) }, p); }, []);
  useEffect(() => { visit.from = undefined; forget(); }, []);
  useEffect(() => {
    let s: LabScene; try { s = scene.current = new LabScene(host.current!, themes.electromagnetism); s.bot = new Bot(); } catch { setBroken(true); return; }
    const stop = labThumbnails(setPics, labGroups[0]);
    let shown = 0, cool = 0, framed = false; const spot = { id: '', n: 0 }, memo: Seat = { id: '', n: 0 }, seat: Seat = { id: '', n: 0 }, post: { key: string; at?: [number, number, number] } = { key: '' };
    s.onFrame = (dt) => {
      const m = motion.current, p = lab.get().project, r = advance(p.items, m, dt, dirty.current, drag.current?.k === 'item' && drag.current.moved ? drag.current.id : undefined); cool -= dt;
      if (pace.current.moving && !r.moving) pace.current.acted = performance.now(); pace.current.moving = r.moving; if (r.items !== p.items) { lab.edit({ ...p, items: r.items }); dirty.current = true; }
      // შეხებისას ტოლი ბურთულები მუხტს შუაზე იყოფს
      const b = r.contact ? r.items.find((q) => q.uuid === r.contact) : undefined; if (b && Math.abs(b.q - (b.q2 ?? 0)) > 0.01) { const half = (b.q + (b.q2 ?? 0)) / 2; change(lab.get().project.items.map((o) => (o === b ? { ...o, q: half, q2: half } : o))); setMessage('ბურთულები ერთმანეთს შეეხო და მათი მუხტი გათანაბრდა.'); }
      if (r.moving || dirty.current) {
        let now = lab.get().project; const at = angles(); dirty.current = false; solved.current = solve(now.items, at);
        const pair = cool <= 0 ? spark(now.items, solved.current, at) : undefined;
        if (pair) { cool = 0.35; const [a, c] = pair.map((id) => solved.current!.sources.filter((q) => q.owner === id)); let best = Infinity, ends: [[number, number], [number, number]] = [[0, 0], [0, 0]]; for (const x of a) for (const y of c) { const d = Math.hypot(x.x - y.x, x.z - y.z); if (d < best) { best = d; const u = (y.x - x.x) / d, v = (y.z - x.z) / d; ends = [[(x.x + u * (x.r ?? 0.003)) * 100, (x.z + v * (x.r ?? 0.003)) * 100], [(y.x - u * (y.r ?? 0.003)) * 100, (y.z - v * (y.r ?? 0.003)) * 100]]; } } s.flash(...ends); s.bot!.startle(); feel.current.spark = performance.now(); lab.edit({ ...now, items: relax(now.items, at, [pair]) }); now = lab.get().project; solved.current = solve(now.items, at); setMessage('ნაპერწკალი! ველი 3 MV/m-ს გასცდა, ჰაერი გაირღვა და მუხტი ერთი გამტარიდან მეორეზე გადავიდა.'); }
        // სადენი ისრების გამორთვის შემდეგაც იღუნება, ამიტომ მისი ძალა ყოველთვის გვჭირდება
        forces.current = forcesOf(now, solved.current!);
        s.set(now, solved.current, m, forces.current); if (!framed) { framed = true; s.view('angle'); } if (performance.now() - shown > 90 || !r.moving) { shown = performance.now(); tick((k) => k + 1); }
      }
      // ავტომატური ცდების შედეგი რვეულში თავისით იწერება
      for (const q of lab.get().project.items) {
        const c = m.coils[q.uuid], f = m.falls[q.uuid]; if (c?.run?.done) { const v = c.run.speed; c.run = undefined; log({ kind: 'coil', values: [v, Math.round(Math.abs(c.peak) * 1000), param(q, 'turns')] }); }
        if (f?.done && !logged.current.has(q.uuid)) { logged.current.add(q.uuid); log({ kind: 'pipe', values: [param(q, 'wall'), Number(f.t.toFixed(2)), param(q, 'stuff') + (param(q, 'slit') && param(q, 'stuff') !== 3 ? 10 : 0)] }); }
      }
      // ახლოს მდგომი საგნების წარწერები ერთმანეთის თავზე ლაგდება და არ იფარება
      const taken: [number, number, number][] = [];
      for (const el of tags.current?.children ?? []) { const q = lab.get().project.items.find((o) => o.uuid === (el as HTMLElement).dataset.id); if (!q) continue; const w = m.swings[q.uuid], top = s.stage(q.uuid)?.crown(), [x, y] = s.screen(q.x + (w?.x ?? top?.[0] ?? 0), labelHeight[q.def], q.z + (w?.z ?? top?.[2] ?? 0)); const half = (el as HTMLElement).offsetWidth / 2; let up = y - (s.top && q.def !== 'balance' ? 24 : 0); for (let i = 0; i < 6 && taken.some(([a, b, c]) => Math.abs(a - x) < half + c + 3 && Math.abs(b - up) < 23); i++) up -= 24; taken.push([x, up, half]); (el as HTMLElement).style.transform = `translate(${x.toFixed(1)}px,${up.toFixed(1)}px) translate(-50%,0px) translateY(-100%)`; }
      const bubble = cloudBox.current, stage = host.current!;
      {
        // ხუთკუნჭულა იმ საგანთან მიდის, რომელსაც მისი აზრი ეხება; რვეულისა და ბარათის აზრი მათკენ არის მიმართული
        const W = stage.clientWidth, H = stage.clientHeight, { id, at } = aim.current, list = lab.get().project.items, q = list.find((o) => o.uuid === at), b = stage.getBoundingClientRect(), rect = (e: HTMLElement | null): [number, number, number, number][] => { if (!e || e.dataset.away) return []; const r = e.getBoundingClientRect(); return r.width ? [[r.left - b.left, r.top - b.top, r.width, r.height]] : []; }, pr = rect(panel.current)[0];
        // საგნის ადგილი აზრის გაჩენისას იმახსოვრება: ხელით გადატანილ საგანს რობოტი აღარ დაჰყვება
        const key = `${id}|${at}`; if (post.key !== key) { if (!drag.current?.moved || !post.at) post.at = q ? [q.x, q.def === 'pipe' || q.def === 'wire' ? 22 : TABLE.y, q.z] : [0, 3, 0]; post.key = key; }
        const to: [number, number] = at === 'book' ? [W * 0.5, H] : at === 'show' && pr ? [pr[0], pr[1] + Math.min(pr[3], 60)] : s.screen(...post.at!);
        const points = list.flatMap((o): [number, number, number][] => { const body = s.stage(o.uuid); if (body) { const all = body.spread(), c = Math.min(1, 20 / Math.max(1, all.length)); return all.map(([x, y, z]) => [...s.screen(o.x + x, y, o.z + z), c]); } const a = (o.rot * Math.PI) / 180, long = isRod(o) ? [0, -10, -20] : o.def === 'plate' || o.def === 'metal' ? [-7, 0, 7] : [0], big = ['beam', 'balance', 'millikan', 'cage', 'pipe', 'coil'].includes(o.def) || isRig(o.def), rig = isRig(o.def) ? rigs[o.def] : undefined; return [...(rig ? [-1, -0.6, -0.2, 0.2, 0.6, 1].flatMap((k) => [2, rig.tall * 0.4, rig.tall * 0.75].map((y): [number, number, number] => [...s.screen(o.x + k * rig.size * 0.85, y, o.z), 1.3])) : []),...(o.def === 'hertz' ? /* ორივე ნაპერწკალი უნდა ჩანდეს */ [[-15, 9], [-15, 15], [-14 + param(o, 'dist') * 5, 9]].map(([x, y]): [number, number, number] => [...s.screen(o.x + x, y, o.z), 4]) : []), ...(o.def === 'pipe' ? [12, 22, 32, 42].map((y): [number, number, number] => [...s.screen(o.x, y, o.z), 2.2]) : []), ...long.flatMap((k) => [TABLE.y, 3].map((y): [number, number, number] => [...s.screen(o.x + k * Math.cos(a), y, o.z + k * Math.sin(a)), o === q ? 3 : 2.2])), [...s.screen(o.x, labelHeight[o.def], o.z), 1.6] as [number, number, number], ...(big ? [-9, 9].map((k): [number, number, number] => [...s.screen(o.x + k, 14, o.z), 1.5]) : [])]; });
        const B = s.bot!, F = feel.current, boxes = [...rect(innerWidth > 720 ? card.current : null), ...rect(panel.current)], d = drag.current, held = !!d?.moved || F.down, hand = held && F.pointer ? [F.pointer[0] - b.left, F.pointer[1] - b.top] as const : undefined, now = performance.now(); B.size = W > 720 ? 74 : 56;
        // ხალიჩის ცდაში ხუთკუნჭულა თავად დადის მაგიდაზე, ამიტომ მეორე რობოტი აღარ ჩანს და აზრი მაგიდაზე მდგომს ეკუთვნის
        const mat = list.find((o) => o.def === 'carpet' && (!o.kit || !!shift('carpet', o.kit, 'robot'))); B.visible = !mat; if (mat) { const off = mat.kit ? shift('carpet', mat.kit, 'robot')! : [0, 0]; const a = (mat.rot * Math.PI) / 180, x = m.rigs[mat.uuid]?.x ?? rigs.carpet.init.x, X = mat.x + off[0] + x * Math.cos(a), Z = mat.z + off[1] + x * Math.sin(a), up = s.screen(X, 9.5, Z), low = s.screen(X, 1, Z); B.x = up[0]; B.size = Math.max(40, Math.hypot(low[0] - up[0], low[1] - up[1]) * 1.15); B.y = up[1] + B.size * 0.12; for (const dx of [-0.45, 0, 0.45]) for (const dy of [-0.5, 0, 0.6, 1]) points.push([B.x + dx * B.size, B.y + dy * B.size, 1.3]); }
        // სანამ მოსწავლე საგანს გადააადგილებს, რობოტი ადგილიდან არ იძვრის და მხოლოდ მაშინ იწევს განზე, როცა ხელს უშლის
        const go = (goal: readonly number[]) => { if (!mat) B.move(goal[0], goal[1], dt, near); }, near: boolean = !!d?.moved && !!hand && Math.hypot(hand[0] - B.x, hand[1] - B.y) < 120, all: typeof points = hand ? [...points, [hand[0], hand[1], 6]] : points, still = held && !near && !Number.isNaN(B.x);
        if (bubble && F.down && !d && memo.id === id) { if (cloudDots.current) trail(bubble, cloudDots.current, memo, [B.x, B.y - B.size * 0.2], B.size); } else if (bubble) { const read = id === 'end', goal = hover(bubble, to, [W, H], B.size, all, boxes, memo, id, dt, held, read);
          // დასკვნის კითხვისას ბარათი საჭირო აღარ არის: თუ ღრუბელი მას ფარავს, ბარათი დროებით იმალება
          const c = card.current, k = c && !c.dataset.away ? rect(c)[0] : undefined; if (c) { const o = k ? over([memo.x!, memo.y!, bubble.offsetWidth, bubble.offsetHeight], k) : 0; c.toggleAttribute('data-under', read && o > (c.hasAttribute('data-under') ? 300 : 900)); }
          if (!still || Math.hypot(goal[0] - B.x, goal[1] - B.y) > 90) go(goal); if (cloudDots.current) trail(bubble, cloudDots.current, memo, [B.x, B.y - B.size * 0.2], B.size); } else if (card.current?.removeAttribute('data-under'), !still) { const goal = corner([W, H], B.size, all, boxes, seat); go(goal); }
        const look = d?.k === 'item' ? list.find((o) => o.uuid === d.id) : q; B.gaze = hand ? [hand[0], hand[1]] : F.busy ? undefined : look && id !== 'chat' ? s.screen(look.x, TABLE.y, look.z) : undefined;
        B.mood = F.rest || (!id && now - F.used > 60000) ? 'sleep' : now - F.spark < 1800 ? 'wow' : now < F.joy ? 'joy' : F.busy || id === 'ask' ? 'think' : 'calm' as Mood;
        const btn = botBox.current; if (btn) btn.style.transform = `translate(${(B.x - B.size * 0.5).toFixed(1)}px,${(B.y - B.size * 0.62).toFixed(1)}px)`;
      }
      // ბარათი საგნის გვერდით დგას და მას არ ფარავს
      const c = card.current, q = c && lab.get().project.items.find((o) => o.uuid === chosen.current), el = host.current!;
      if (c && q) {
        const R = reach[q.def] ?? 4, [x0, y0] = s.screen(q.x, TABLE.y - 3, q.z), [x1] = s.screen(q.x + R, TABLE.y - 3, q.z), g = Math.abs(x1 - x0) + 16, w = c.offsetWidth, h = Math.min(c.offsetHeight, el.clientHeight - 24), W = el.clientWidth - (panel.current ? panel.current.offsetWidth + 24 : 12), H = el.clientHeight - 12;
        const fit = (x: number, y: number): [number, number] => [Math.max(12, Math.min(W - w, x)), Math.max(12, Math.min(H - h, y))], spots = [fit(x0 + g, y0 - h / 2), fit(x0 - g - w, y0 - h / 2), fit(x0 - w / 2, y0 + g), fit(x0 - w / 2, y0 - g - h), fit(12, H), fit(W, H), fit(12, 12)];
        // იმ ადგილს ვირჩევთ, სადაც ბარათი ყველაზე ნაკლებ საგანს დაფარავს
        const seen = lab.get().project.items.flatMap((o) => { const a = (o.rot * Math.PI) / 180, long = isRod(o) ? [0, -7, -14, -20] : o.def === 'particle' ? [0, 8, 16, 24] : [0]; return long.flatMap((k) => [TABLE.y, 4].map((y) => ({ p: s.screen(o.x + k * Math.cos(a), y, o.z + k * Math.sin(a)), cost: o === q ? 3 : 1 }))); });
        for (const o of lab.get().project.items) for (const [px, py, pz] of s.stage(o.uuid)?.spread() ?? []) seen.push({ p: s.screen(o.x + px, py, o.z + pz), cost: 0.45 });
        if (q.def === 'sensor' || q.def === 'balance') { const [lx, ly] = s.screen(q.x, labelHeight[q.def], q.z); for (const k of [-80, 0, 80]) seen.push({ p: [lx + k, ly - (s.top ? 36 : 12)], cost: 1 }); }
        const cost = spots.map(([x, y], n) => n * 0.1 - (n === 5 && el.clientHeight < 400 ? 1.6 : 0) + seen.reduce((a, { p: [px, py], cost: v }) => a + (px > x - 14 && px < x + w + 14 && py > y - 14 && py < y + h + 14 ? v : 0), 0)), best = cost.indexOf(Math.min(...cost)); if (spot.id !== q.uuid || cost[spot.n] > cost[best] + 0.9) { spot.id = q.uuid; spot.n = best; }
        const [x, y] = spots[spot.n]; c.style.transform = `translate(${Math.round(x)}px,${Math.round(y + el.offsetTop)}px)`; c.style.maxHeight = innerWidth > 720 ? `${el.clientHeight - 24}px` : '';
      }
    };
    return () => { stop(); s.dispose(); scene.current = undefined; };
  }, [change]);
  const busy = !!project.items.length; useEffect(() => { scene.current?.inset(busy && show && innerWidth > 720 ? 258 : 0); }, [busy, show]);
  useEffect(() => { dirty.current = true; }, [project]);
  useEffect(() => { scene.current?.select(selected, side); }, [selected, side, project]);
  useEffect(() => { if (!message) return; const t = setTimeout(() => setMessage(''), 5200); return () => clearTimeout(t); }, [message]);

  const now: View = { project, solved: solved.current, motion: motion.current, axis, grain };
  useEffect(() => { if (experiment && passed < experiment.steps.length && !dirty.current && experiment.steps[passed].done(now)) { progress.set(project.uuid, passed + 1); setPassed(passed + 1); feel.current.joy = performance.now() + 3200; } });
  // ნაბიჯის დასაწყისს ვიმახსოვრებთ, რომ მოსწავლეს ყოველთვის ჰქონდეს დასაბრუნებელი ადგილი
  useEffect(() => { if (experiment && passed < experiment.steps.length && !dirty.current && (mark0.current?.uuid !== project.uuid || mark0.current.n !== passed)) mark0.current = begin(experiment, passed, now); });
  const live = useRef({ now, experiment, passed, trouble }); live.current = { now, experiment, passed, trouble };
  useEffect(() => {
    const acted = () => { pace.current.acted = performance.now(); }, kinds = ['pointerup', 'keyup', 'input'] as const; kinds.forEach((k) => addEventListener(k, acted));
    // მაგიდას მხოლოდ მაშინ ვამოწმებთ, როცა მოსწავლე შეჩერდა: თამაშში ხელს არ ვუშლით
    const t = setInterval(() => {
      const { experiment: e, passed: n, trouble: had } = live.current, w = pace.current, s = mark0.current; if (!e || buildNow.current || n >= e.steps.length || !s || s.n !== n || drag.current || dirty.current || w.acted <= w.checked || performance.now() - w.acted < (had ? 900 : 2600)) return;
      const project = lab.get().project, v: View = { ...live.current.now, project, solved: solved.current!, motion: motion.current }; if (w.moving && project.items.some((q) => q.def === 'pendulum')) return; w.checked = performance.now();
      const next = ahead(e, s, v), key = `${project.uuid}|${n}|${next}`; setTrouble(next !== undefined && !waived.current.has(key) ? { uuid: project.uuid, n, next } : possible(e, n, v) ? undefined : { uuid: project.uuid, n });
    }, 400);
    return () => { clearInterval(t); kinds.forEach((k) => removeEventListener(k, acted)); };
  }, []);
  const apply = (v: View, all = false) => { const old = lab.get().project; motion.current = v.motion; logged.current = new Set(Object.entries(v.motion.falls).filter(([, f]) => f.done).map(([k]) => k)); lab.edit(v.project, old); if (all) { setAxis(v.axis); setGrain(v.grain); } select(v.project.items.length === 1 ? v.project.items[0].uuid : undefined); setTrouble(undefined); setFolded(''); dirty.current = true; pace.current.checked = performance.now(); };
  useEffect(() => { pace.current.acted = performance.now(); }, [project.rows.length, project.layers, axis, grain]);
  /** ნაბიჯის დასაწყისზე დაბრუნება; რვეული და გაზომვები რჩება. */
  const again = () => { if (!experiment || passed >= experiment.steps.length) return; const v = comeback(experiment, passed, mark0.current, lab.get().project); mark0.current = begin(experiment, passed, v); apply(v); setAck(passed); setHello(''); };
  const start = (p: LabProject) => { const old = lab.get().project; motion.current = still(); setList(''); setBook(!!p.rows.length); select(p.items.length === 1 ? p.items[0].uuid : undefined); logged.current.clear(); setAxis('r'); setGrain(2.4); setQuantity(0); setKind(p.rows[0]?.kind ?? 'sensor'); setPassed(0); setAck(-1); setTrouble(undefined); waived.current.clear(); mark0.current = undefined; setHint(false); setFolded(''); setChat(false); setAbout(undefined); lab.edit({ ...p, uuid: newId() }, old); setView('angle'); requestAnimationFrame(() => requestAnimationFrame(() => scene.current?.view('angle'))); };

  /** ცდა ცარიელი მაგიდით: ყველა ხელსაწყო თაროზეა. */
  const scratch = (e: (typeof experiments)[number]) => { const p = open(e); start({ ...p, items: p.items.filter((q) => kits[q.def]).map((q) => ({ ...q, kit: { at: {}, wires: [] } })) }); setAck(0); setHello(''); setClue(false); select(undefined); setTools(true); };
  /** ცდის საგანი თაროდან. */
  const fetch0 = (q: LabItem, at?: [number, number]) => { const p = lab.get().project, put = freePlace(at ? { ...q, x: at[0], z: at[1] } : q, p.items); if (!put) return setMessage('ამ საგნისთვის თავისუფალი ადგილი ვერ მოიძებნა. მაგიდიდან რამე აიღეთ.'); change([...p.items, put], p); select(q.uuid); };
  const add = (def: LabDef, at?: [number, number]) => {
    const p = lab.get().project; if (p.items.length >= 40) return setMessage('მაგიდაზე მეტი საგანი აღარ ეტევა.');
    const base: LabItem = { uuid: newId(), def, x: at?.[0] ?? 0, z: at?.[1] ?? 0, rot: 0, q: def === 'ball' || def === 'balance' ? 20 : def === 'plate' ? 40 : def === 'particle' ? -1 : 0, ...(def === 'balance' ? { q2: 20, head: 0 } : {}), ...(def === 'cage' ? { lift: true } : {}) }, q = freePlace(base, p.items);
    if (!q) return setMessage('ამ საგნისთვის თავისუფალი ადგილი ვერ მოიძებნა. მაგიდიდან რამე აიღეთ.'); change([...p.items, q], p); select(q.uuid);
  };
  /* ---------- დანადგარის ნაწილები ---------- */
  const swap = useCallback((raw: LabItem, from?: LabProject) => { const next = sync(raw), p = lab.get().project; dirty.current = true; lab.edit({ ...p, items: p.items.map((q) => (q.uuid === next.uuid ? next : q)) }, from); }, []), itemOf = (id: string) => lab.get().project.items.find((q) => q.uuid === id);
  const from0 = useRef<LabItem>(undefined), wiring = useRef<{ id: string; from: string }>(undefined), calm = (id?: string) => { const st = id ? scene.current?.stage(id) : undefined; if (st) { st.hold = undefined; st.rubber = undefined; st.hot = undefined; } wiring.current = undefined; setCarrying(false); };
  /** ღილაკზე დაჭერა უშუალოდ საგანზე. */
  const press = useCallback((id: string, n: number) => { const q = itemOf(id); if (q?.def === 'pipe') { if (!working(q)) return setMessage('ჯერ სადგამში მილი ჩადგით.'); const f = motion.current.falls[id]; if (f && !f.done) return; logged.current.delete(id); motion.current.falls[id] = { t: 0, done: false }; dirty.current = true; return; } if (!q || !isRig(q.def)) return; const rig = rigs[q.def], a = rig.acts?.[n], s = (motion.current.rigs[id] ??= { ...rig.init }), p = paramOf(rig, q); if (!a) return; if (a.off?.(p, s)) return setMessage('ეს ღილაკი ახლა არ მუშაობს. ბარათზე ნახავთ, რა უნდა გააკეთოთ მანამდე.'); const jug = Object.entries(labParts[q.def] ?? {}).find(([, x]) => x.pour?.act === n)?.[0]; if (jug && !s.pour) scene.current?.stage(id)?.pour(jug, '#cfeaff'); const c = a.run(p, s); if (c) edit(id, { p: { ...q.p, ...c } }); dirty.current = true; tick((k) => k + 1); }, [edit]);
  const fill = useCallback((id: string, k: string, from: LabProject) => { const q = itemOf(id)!, b = labParts[q.def]![k].pour!; if (kitOf(q).at[b.into] === undefined) return setMessage('ჯერ ჭურჭელი დადგით მაგიდაზე, ხსნარი მერე ჩაასხით.'); if (b.act !== undefined) { if (lab.get().project !== from) lab.edit(lab.get().project, from); if (motion.current.rigs[id]?.pour) return setMessage('ჭიქაში აზოტი უკვე ასხია.'); return press(id, b.act); } scene.current?.stage(id)?.pour(k, salts[b.value]?.water ?? '#bfe0ea'); swap(pour(q, k), from); }, [swap]);
  const limits = (q: LabItem): [number, number, number, number] => [-TABLE.w - q.x, TABLE.w - q.x, -TABLE.d - q.z, TABLE.d - q.z];
  /** ხელში მყოფი ნაწილი ახალ ადგილზე გადააქვს; ბუდესთან ახლოს ის მაღლა იწევს და ჩადგმას ელოდება. */
  const bring = useCallback((d: Extract<Drag, { k: 'part' }>, x: number, z: number, px: number, pz: number) => {
    const q = itemOf(d.id); if (!q) return; const all = labParts[q.def]!, me = all[d.part], kit = kitOf(q), root = me.pour?.into ?? me.seat, h = root ? all[root].home! : [0, 0], moved = root ? shift(q.def, kit, root) : undefined, base = moved && [h[0] + moved[0], h[1] + moved[1]], [bx, bz] = base ?? [Infinity, 0], half = root ? all[root].half! : [0, 0];
    if (kits[q.def]!.anchor === d.part) { // მთელი საგანი მოძრაობს, თავისუფლად მდგარი ნაწილები კი ადგილზე რჩება
      const s = scene.current; if (!s) return; const st = s.stage(d.id), o = s.worldOf(d.id, 0, 0), e1 = s.worldOf(d.id, 1, 0), e2 = s.worldOf(d.id, 0, 1), goal = s.worldOf(d.id, x - me.home![0], z - me.home![1]); if (st) st.hold = undefined; const now = lab.get().project, next = place({ ...q, kit: undefined, x: goal[0], z: goal[1] }, now.items.filter((k) => k.uuid !== q.uuid)), dx = next.x - q.x, dz = next.z - q.z, u = (e1[0] - o[0]) * dx + (e1[1] - o[1]) * dz, v = (e2[0] - o[0]) * dx + (e2[1] - o[1]) * dz; if (Math.hypot(dx, dz) < 0.02 && kit.at[d.part] !== undefined) return;
      const at = q.kit && (Object.fromEntries([...Object.entries(q.kit.at).map(([k, w]) => [k, Array.isArray(w) ? [w[0] - u, w[1] - v] : w]), [d.part, [...me.home!]]]) as typeof q.kit.at); change(now.items.map((k) => (k.uuid === q.uuid ? { ...q, x: next.x, z: next.z, ...(at ? { kit: { ...q.kit!, at } } : {}) } : k))); dirty.current = true; return;
    }
    // ბუდეს კურსორი ან თვითონ ნაწილი უნდა დაემთხვეს; ამ დროს ნაწილი ზუსტად ბუდის თავზე ჩერდება
    const ox = x - (bx + me.home![0] - h[0]), oz = z - (bz + me.home![1] - h[1]), alongX = me.slide?.axis === 'x';
    if (me.slide && root && base && Math.abs(alongX ? oz : ox) < 5) {
      const o = labItems[q.def].params!.find((s) => s.key === me.slide!.param)!, v = Number(Math.max(o.min, Math.min(o.max, o.min + Math.round(((alongX ? ox : oz) / (me.slide.k ?? 1) - o.min) / o.step) * o.step)).toFixed(4)); if (scene.current?.stage(d.id)) scene.current.stage(d.id)!.hold = undefined; d.over = true; if (kit.at[d.part] !== 1 || param(q, o.key) !== v) swap({ ...q, p: { ...q.p, [o.key]: v }, kit: { ...kit, at: { ...kit.at, [d.part]: 1 } } }); return;
    }
    d.over = !!root && !!base && (!!scene.current?.aimed(d.id, root, px, pz, !!me.pour) || (me.pour ? Math.abs(x - bx) < half[0] && Math.abs(z - bz) < half[1] : Math.hypot(x - (bx + me.home![0] - h[0]), z - (bz + me.home![1] - h[1])) < 4));
    const to = d.over ? ((me.pour ? [bx - 4.2, bz] : [bx + me.home![0] - h[0], bz + me.home![1] - h[1]]) as [number, number]) : fitPart(q.def, kit, d.part, x, z, limits(q)); if (!to) return; const st = scene.current?.stage(d.id); if (st) st.hold = { id: d.part, over: !!d.over }; swap({ ...q, kit: { ...kit, at: { ...kit.at, [d.part]: to } } });
  }, [swap, change]);
  const letGo = useCallback((d: Extract<Drag, { k: 'part' }>, inside: boolean) => {
    const q = itemOf(d.id); calm(d.id); if (!q) return; const me = labParts[q.def]![d.part], kit = kitOf(q), was = d.from.items.find((o) => o.uuid === d.id), old = was && kitOf(was).at[d.part];
    if (!inside) return swap(shelve(q, d.part), d.from);
    if (d.over && me.pour) { const home = old ?? fitPart(q.def, kit, d.part, ...me.home!, limits(q)) ?? me.home!, back = { ...q, kit: d.fresh || was?.kit ? { ...kit, at: { ...kit.at, [d.part]: home } } : was?.kit }; swap(back); return fill(d.id, d.part, d.from); }
    if (d.over) return swap(seatIn(q, d.part), d.from); lab.edit(lab.get().project, d.from);
  }, [swap, fill]);
  /** თაროდან დაჭერით: ნაწილი თავის ჩვეულ ადგილას დგება. */
  const setDown = (id: string, k: string) => { const q = itemOf(id); if (!q) return; const me = labParts[q.def]![k], kit = kitOf(q), to = me.seat && kit.at[me.seat] !== undefined ? 1 : kits[q.def]!.anchor === k ? me.home! : fitPart(q.def, kit, k, ...me.home!, limits(q)); if (to) swap(to === 1 ? seatIn(q, k) : { ...q, kit: { ...kit, at: { ...kit.at, [k]: to } } }, lab.get().project); select(id); setPart({ id, k }); };
  const remove = useCallback((id: string) => { const p = lab.get().project; change(p.items.filter((q) => q.uuid !== id), p); select(undefined); }, [change]);
  const turn = useCallback((id: string, by: number) => { const p = lab.get().project, q = p.items.find((o) => o.uuid === id); if (!q) return; const others = p.items.filter((o) => o !== q), next = place({ ...q, rot: (((q.rot + by) % 360) + 360) % 360 }, others); change(p.items.map((o) => (o === q ? next : o)), p); }, [change]);
  /** საგანი მიზნამდე მცირე ნაბიჯებით მიდის, რომ სხვა საგანს არ გადაახტეს და ხახუნის გზაც სწორად დაითვალოს. */
  const moveTo = useCallback((id: string, x: number, z: number) => { const p = lab.get().project, items = carry(p.items, id, x, z, angles()); if (items !== p.items) lab.edit({ ...p, items }); }, []);

  useEffect(() => {
    const el = host.current!, down = (e: PointerEvent) => {
      const s = scene.current; if (!s || e.target !== s.canvas || e.button !== 0) return; feel.current.down = true; setList(''); const h = s.hit(e.clientX, e.clientY), w = wiring.current;
      if (w) { s.controls.enabled = false; const q = itemOf(w.id); calm(w.id); if (q && h?.id === w.id && h.term && h.term !== w.from) { swap(plug(q, w.from, h.term), lab.get().project); setPart({ id: w.id, k: wireKey([w.from, h.term]) }); } return; }
      s.controls.enabled = !h; if (!h) { drag.current = undefined; select(undefined); return; }
      const p = lab.get().project, q = p.items.find((o) => o.uuid === h.id)!, at = s.pointAt(e.clientX, e.clientY, h.height); select(h.id); setPart({ id: h.id, k: h.part }); setChat(false); const all = labParts[q.def], common = { id: h.id, from: p, moved: false, x: e.clientX, y: e.clientY };
      if (all && kits[q.def]) {
        if (h.term) { const old = kitOf(q).wires.filter((o) => o.includes(h.term!)).at(-1); drag.current = { k: 'wire', ...common, anchor: old ? old[old[0] === h.term ? 1 : 0] : h.term, was: old }; if (!old) { const st = s.stage(h.id), to = s.reachAt(h.id, e.clientX, e.clientY, h.height); if (st && to) st.rubber = { from: h.term, to }; } return; }
        const t = h.touch ? all[h.part ?? '']?.touch?.[h.touch] : undefined; if (t && t.act === undefined) { drag.current = { k: 'touch', ...common, act: t.act, param: t.param, start: knobOf(q, t.param)?.now ?? 0 }; return; }
        const k = h.part && all[h.part]?.ghost ? all[h.part].seat : h.part, own = k ? all[k] : undefined, l = s.reachAt(h.id, e.clientX, e.clientY, h.height); if (!k || !own || !l) return; const kit = kitOf(q), put = kit.at[k], off = shift(q.def, kit, k), now = Array.isArray(put) ? put : off ? [own.home![0] + off[0], own.home![1] + off[1]] : own.home!;
        drag.current = { k: 'part', ...common, part: k, height: h.height, dx: now[0] + (own.slide?.axis === 'x' && put === 1 ? param(q, own.slide.param) * (own.slide.k ?? 1) : 0) - l.x, dz: now[1] + (own.slide && !own.slide.axis && put === 1 ? param(q, own.slide.param) : 0) - l.z, tap: t?.act }; return;
      }
      if (at) drag.current = { k: 'item', id: h.id, height: h.height, dx: q.x - at[0], dz: q.z - at[1], from: p, moved: false, x: e.clientX, y: e.clientY };
    };
    const move = (e: PointerEvent) => {
      const s = scene.current, d = drag.current; feel.current.pointer = [e.clientX, e.clientY]; feel.current.used = performance.now(); if (!s) return; const w = wiring.current;
      if (w || d?.k === 'wire') {
        const id = w?.id ?? (d as { id: string }).id, st = s.stage(id), h = s.hit(e.clientX, e.clientY), to = s.reachAt(id, e.clientX, e.clientY, 3); if (d?.k === 'wire' && !d.moved) { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4) return; d.moved = true; setCarrying(true); if (d.was) { const q = itemOf(id); if (q) swap(unplug(q, d.was)); } }
        if (st && to) st.rubber = { from: w?.from ?? (d as { anchor: string }).anchor, to, term: h?.id === id ? h.term : undefined }; s.canvas.style.cursor = 'crosshair'; return;
      }
      if (d?.k === 'touch') { if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4 && !d.moved) return; d.moved = true; const q = itemOf(d.id), x = q && knobOf(q, d.param); if (q && x && !x.options) { const v = Math.max(x.min, Math.min(x.max, d.start + Math.round((((e.clientX - d.x - (e.clientY - d.y)) / 150) * (x.max - x.min)) / x.step) * x.step)), r = Number(v.toFixed(4)); if (r !== x.now) swap({ ...q, ...x.put(r) }); } return; }
      if (d?.k === 'part') { if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4) return; if (!d.moved) setCarrying(true); if (d.fresh && !s.inside(e.clientX, e.clientY)) { d.away = !d.moved; return; } d.moved = true; const l = s.reachAt(d.id, e.clientX, e.clientY, d.height); if (l) bring(d, l.x + d.dx, l.z + d.dz, e.clientX, e.clientY); s.canvas.style.cursor = 'grabbing'; return; }
      if (!d) { if (e.target === s.canvas && e.pointerType === 'mouse' && !e.buttons) { const h = s.hit(e.clientX, e.clientY), def = h && lab.get().project.items.find((q) => q.uuid === h.id)?.def; const t = def && h.touch ? labParts[def]?.[h.part ?? '']?.touch?.[h.touch] : undefined; s.canvas.style.cursor = !h ? '' : h.term ? 'crosshair' : t ? 'pointer' : 'grab'; s.canvas.title = (def && (h.term ? kits[def]?.terms[h.term].name : t ? t.name : h.part && partOf(def, h.part)?.[1].name)) || ''; for (const o of lab.get().project.items) { const st = s.stage(o.uuid); if (st) st.hot = h?.id === o.uuid ? h.term : undefined; } } return; }
      if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 4) return; if (!d.moved && d.k === 'item') setCarrying(true); d.moved = true;
      if (d.k === 'item') { const at = s.pointAt(e.clientX, e.clientY, d.height); if (at) moveTo(d.id, at[0] + d.dx, at[1] + d.dz); s.canvas.style.cursor = 'grabbing'; }
      else { const at = s.inside(e.clientX, e.clientY) ? s.pointAt(e.clientX, e.clientY, 0) : undefined, on = at && Math.abs(at[0]) < TABLE.w && Math.abs(at[1]) < TABLE.d; s.ghost(at && { uuid: 'ghost', def: d.def, x: at[0], z: at[1], rot: 0, q: 0 }, !!on); }
    };
    const up = (e: PointerEvent) => {
      const s = scene.current, d = drag.current; drag.current = undefined; feel.current.down = false; if (s) { s.controls.enabled = true; s.ghost(); s.canvas.style.cursor = ''; } setCarrying(false); if (!d) return;
      if (d.k === 'wire') { const h = s?.hit(e.clientX, e.clientY), q = itemOf(d.id), end = h?.id === d.id ? h.term : undefined; if (!d.moved) { if (d.was) { calm(d.id); setPart({ id: d.id, k: wireKey(d.was) }); } else { wiring.current = { id: d.id, from: d.anchor }; setCarrying(true); } return; } calm(d.id); if (q) { const next = end && end !== d.anchor ? plug(q, d.anchor, end) : q; if (next !== q) setPart({ id: d.id, k: wireKey([d.anchor, end!]) }); swap(next, d.from); } return; }
      if (d.k === 'touch') { if (d.moved) { if (lab.get().project !== d.from) lab.edit(lab.get().project, d.from); } else if (d.act !== undefined) press(d.id, d.act); else if (d.param) { const q = itemOf(d.id), x = q && knobOf(q, d.param); if (q && x?.options) { const i = x.options.findIndex(([v]) => v === x.now); edit(d.id, x.put(x.options[(i + 1) % x.options.length][0])); } } return; }
      if (d.k === 'part') { if (!d.moved) { if (d.fresh && !d.away) setDown(d.id, d.part); else if (d.tap !== undefined) press(d.id, d.tap); return; } const l = s?.reachAt(d.id, e.clientX, e.clientY, d.height), q = itemOf(d.id); return letGo(d, !!s?.inside(e.clientX, e.clientY) && !!l && !!q && !!d.over || !!s?.inside(e.clientX, e.clientY) && !!l && !!q && Math.abs(q.x + l.x) < TABLE.w + 6 && Math.abs(q.z + l.z) < TABLE.d + 6); }
      if (d.k === 'item') { if (d.moved && lab.get().project !== d.from) lab.edit(lab.get().project, d.from); }
      else if (e.type === 'pointerup') { const own = from0.current; from0.current = undefined; if (!d.moved) return; const at = s?.inside(e.clientX, e.clientY) ? s.pointAt(e.clientX, e.clientY, 0) : undefined; if (at && Math.abs(at[0]) < TABLE.w && Math.abs(at[1]) < TABLE.d) { if (own) fetch0(own, at); else add(d.def, at); } }
    };
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('input:not([type=range]),select,textarea')) return; const id = chosen.current;
      if ((e.ctrlKey || e.metaKey) && ['KeyZ', 'KeyY'].includes(e.code)) { e.preventDefault(); if (e.code === 'KeyY' || e.shiftKey) lab.redo(); else lab.undo(); return; } if (!id || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'Delete' || e.code === 'Backspace') { e.preventDefault(); if (pieceNow.current) putAway.current(); else remove(id); } else if (e.code === 'KeyR') turn(id, e.shiftKey ? -15 : 15); else if (e.code === 'Escape') { if (wiring.current) calm(wiring.current.id); else select(undefined); }
      else if (e.code.startsWith('Arrow') && !(e.target instanceof HTMLInputElement)) { e.preventDefault(); const q = lab.get().project.items.find((o) => o.uuid === id), from = lab.get().project; if (q) { moveTo(id, q.x + (e.code === 'ArrowRight' ? 1 : e.code === 'ArrowLeft' ? -1 : 0), q.z + (e.code === 'ArrowDown' ? 1 : e.code === 'ArrowUp' ? -1 : 0)); if (lab.get().project !== from) lab.edit(lab.get().project, from); } }
    };
    // სახელურზე გორგოლაჭი მას ატრიალებს და არა კამერას
    const wheel = (e: WheelEvent) => { const s = scene.current; if (!s || e.target !== s.canvas) return; const h = s.hit(e.clientX, e.clientY), q = h && itemOf(h.id), t = q && h.touch ? labParts[q.def]?.[h.part ?? '']?.touch?.[h.touch] : undefined, x = q && knobOf(q, t?.param); if (!q || !x || x.options) return; e.preventDefault(); e.stopPropagation(); const v = Number(Math.max(x.min, Math.min(x.max, x.now - Math.sign(e.deltaY) * x.step)).toFixed(4)); if (v !== x.now) edit(q.uuid, x.put(v)); };
    el.addEventListener('wheel', wheel, { capture: true, passive: false });
    el.addEventListener('pointerdown', down, true); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('keydown', key);
    return () => { el.removeEventListener('wheel', wheel, true); el.removeEventListener('pointerdown', down, true); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('keydown', key); };
  }, [moveTo, remove, turn, bring, letGo, press, edit, swap]);

  /** რას ფიქრობს ლაბორატორია ახლა: შეტყობინებას, ახსნას, მითითებას თუ მისალმებას. */
  const total = experiment?.steps.length ?? 0, spotOf = (n: number) => { const at = experiment?.steps[n]?.at ?? 0; return typeof at === 'string' ? at : (project.items.find((q) => q.uuid === `${experiment!.id}-${at}`) ?? project.items[0])?.uuid; };
  const slip = slipOf(experiment, passed, now), odd = trouble?.uuid === project.uuid && trouble.n === passed ? trouble : undefined, missed = experiment && odd?.next !== undefined ? experiment.steps.slice(passed, odd.next) : [], choose = (id: string) => { lab.origin(); setHello(''); start(open(experiments.find((e) => e.id === id)!)); };
  const table = (): Table => ({ project: lab.get().project, solved: solved.current!, motion: motion.current, axis, grain, passed, selected, spark: (performance.now() - feel.current.spark) / 1000 }), sleep = (on: boolean) => { student.write('rest', on); setRest(on); };
  const thought: { id: string; tone: Tone; at?: string; body: React.ReactNode } | undefined = chat ? { id: 'chat', tone: 'chat', at: about ?? selected ?? (experiment && passed < total ? spotOf(passed) : undefined), body: <BotChat table={table} look={setAbout} think={(on) => { feel.current.busy = on; }} close={() => setChat(false)} rest={() => { setChat(false); sleep(true); }} /> } : rest && !message ? undefined : message ? { id: `m${message}`, tone: 'note', at: selected, body: <p>{message}</p> }
    : experiment && passed === 0 && ack < 0 ? { id: 'ask', tone: 'hello', at: spotOf(0), body: <>{hello && <p>{hello}</p>}<p><b>{experiment.question}</b></p><div className="labrow"><button className="primary" onClick={() => { setAck(0); setHello(''); }}>გავარკვიოთ!</button>{innerWidth > 720 && <button onClick={() => scratch(experiment)}>თავად ავაწყობ</button>}</div></> }
    : experiment && passed > 0 && hello ? { id: 'back', tone: 'hello', at: spotOf(Math.min(passed, total - 1)), body: <><p>{hello}</p><div className="labrow"><button className="primary" onClick={() => setHello('')}>გავაგრძელოთ</button></div></> }
    : experiment && passed > 0 && ack < passed ? { id: `w${passed}`, tone: 'why', at: spotOf(passed - 1), body: <><p>{experiment.steps[passed - 1].why}</p><div className="labrow"><button className="primary" onClick={() => setAck(passed)}>{passed >= total ? 'დასკვნა' : 'შემდეგი ნაბიჯი'}</button></div></> }
    : experiment && passed >= total ? { id: 'end', tone: 'why', at: spotOf(total - 1), body: <><p>{arrows(experiment.result)}</p><div className="labrow"><button className="primary" onClick={() => setList('menu')}>სხვა ცდა ავირჩიოთ</button><Learn id={experiment.article} text="სტატია" /></div></> }
    : building && (ack >= 0 || !experiment) ? { id: `b${unbuilt ? hintOf(unbuilt) : absent.length}${clue}`, tone: 'step', at: unbuilt?.uuid, body: <><p>{clue ? (absent.length && !unbuilt ? `მარცხენა პანელიდან მაგიდაზე გადმოიტანეთ: „${labItems[absent[0].def].name}“.` : hintOf(unbuilt!)) : unbuilt ? (setupOf(unbuilt).short ? hintOf(unbuilt) : kits[unbuilt.def]!.plan) : 'საჭირო ხელსაწყოები მარცხენა პანელზე, თაროზეა. მაგიდაზე გადმოიტანეთ და ისე განალაგეთ, როგორც ცდას სჭირდება.'}</p><div className="labrow">{!clue && <button className="primary" onClick={() => setClue(true)}>მინიშნება</button>}<button onClick={() => { const p = lab.get().project; setClue(false); change([...p.items.map((q) => (q.kit && !working(q) ? { ...q, kit: undefined } : q)), ...absent], p); }}>მზა დანადგარი მაჩვენეთ</button></div></> }
    : experiment && slip ? { id: `x${passed}${slip.button}`, tone: 'note', at: spotOf(passed), body: <><p>{slip.text}</p><div className="labrow"><button className="primary" onClick={() => { const p = lab.get().project; lab.edit({ ...p, items: settle(p.items, mend(experiment, slip, p.items), angles()) }, p); if (slip.back !== undefined) { progress.set(p.uuid, slip.back); setPassed(slip.back); setAck(slip.back); } }}>{slip.button}</button></div></> }
    : experiment && odd?.next !== undefined ? { id: `n${passed}${odd.next}`, tone: 'note', at: spotOf(odd.next), body: <><p>წინ გამისწარით და {['', 'მეორე', 'მესამე', 'მეოთხე', 'მეხუთე', 'მეექვსე', 'მეშვიდე', 'მერვე'][odd.next] ?? 'შემდეგი'} ნაბიჯი უკვე შეასრულეთ! {missed.length > 1 ? 'მანამდე კი ესეც იყო:' : 'გამოტოვებული ნაბიჯი ასეთი იყო:'}</p>{missed.map((m, i) => <p key={i}>{m.text}</p>)}<div className="labrow"><button className="primary" onClick={() => { const k = odd.next!; progress.set(project.uuid, k + 1); setPassed(k + 1); setAck(k); setTrouble(undefined); feel.current.joy = performance.now() + 3200; }}>გავაგრძელოთ</button><button onClick={() => { waived.current.add(`${project.uuid}|${passed}|${odd.next}`); again(); }}>ჯერ ის შევასრულოთ</button></div></> }
    : experiment && odd ? { id: `t${passed}`, tone: 'note', at: spotOf(passed), body: <><p>საინტერესო ცდაა, თავისუფლად გააგრძელეთ! {((c) => (c ? `${c} ამიტომ ამ ნაბიჯს ახლა ვეღარ შევასრულებთ.` : 'მაგიდა ახლა ისეთია, რომ ამ ნაბიჯს ვეღარ შევასრულებთ.'))(changes(mark0.current, project.items))} როცა მოგინდებათ, იქიდან გავაგრძელოთ, სადაც გავჩერდით.</p><div className="labrow"><button className="primary" onClick={again}>ნაბიჯზე დაბრუნება</button></div></> }
    : experiment ? { id: `s${passed}`, tone: 'step', at: spotOf(passed), body: <p>{experiment.steps[passed].text}</p> }
    : hello && !project.items.length ? { id: 'hello', tone: 'hello', body: <><p>{hello}</p><div className="labrow"><button className="primary" onClick={() => { setHello(''); setList('menu'); }}>მზა ცდას ავირჩევ</button>{innerWidth > 720 && <button onClick={() => { setTools(true); setHello(''); setHint(true); }}>თავად ავაწყობ</button>}</div></> }
    : hint && !project.items.length ? { id: 'hint', tone: 'step', body: <p>მშვენიერია! საგანი მარცხენა პანელიდან მაგიდაზე გადმოიტანეთ. დანარჩენს ერთად მოვიფიქრებთ.</p> }
    : hello && project.items.length ? { id: 'back', tone: 'hello', body: <p>{hello}</p> } : undefined;
  aim.current = { id: thought?.id ?? '', at: thought?.at };
  // თავისუფალ მაგიდაზე დაბრუნებისას მისალმება თავად ქრება
  useEffect(() => { if (!hello || experiment || !project.items.length) return; const t = setTimeout(() => setHello(''), 7000); return () => clearTimeout(t); }, [hello, experiment, project.items.length]);

  const record = log, shelfDef = project.items.find((q) => q.kit && onShelf(q).length)?.def, shots = useMemo(() => (shelfDef ? partThumbnails(shelfDef) : {}), [shelfDef]);
  const save = () => { const url = URL.createObjectURL(new Blob([JSON.stringify(project, null, 1)], { type: 'application/json' })); Object.assign(document.createElement('a'), { href: url, download: `${project.title.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'ცდა'}.lab.json` }).click(); setTimeout(() => URL.revokeObjectURL(url), 10000); };
  const load = async (f?: File) => { if (!f) return; try { start(parseLab(await f.text())); } catch (e) { setMessage((e as Error).message); } };
  const read = (q: LabItem) => readArm(q, motion.current), step = useMemo(() => scene.current?.step(), [project, passed, solved.current]);

  return (
    <div className={`workshop lab${tools ? '' : ' noleft'}${carrying ? ' carrying' : ''}`}>
      <div className="toolbar" role="toolbar" aria-label="ლაბორატორია">
        <span><button onClick={lab.undo} disabled={!past.length}>უკან</button><button onClick={lab.redo} disabled={!future.length}>წინ</button></span>
        <span className="segmented" role="group" aria-label="ხედი">{([['angle', '3D'], ['top', 'ზემოდან']] as const).map(([k, t]) => <button key={k} aria-pressed={view === k} onClick={() => { setView(k); scene.current?.view(k); }}>{t}</button>)}</span>
        {origin && <a className="button" href={`#reference/${origin}`}>← სტატიაში</a>}
        <span className="files edit"><span className="grow" data-text={project.title}><textarea className="title" rows={1} aria-label="ცდის სახელი" value={project.title} maxLength={80} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} onChange={(e) => patch({ title: e.target.value.replace(/\s*\n\s*/g, ' ') }, false)} /></span><button onClick={() => { lab.origin(); start(emptyLab()); }}>ახალი</button><button onClick={() => file.current!.click()}>გახსნა</button><button onClick={save} disabled={!project.items.length}>შენახვა</button><input ref={file} type="file" accept=".json" hidden onChange={(e) => { void load(e.target.files?.[0]); e.target.value = ''; }} /></span>
      </div>
      <div className="palette" onKeyDown={(e) => { if (find) walk(e, () => setFind('')); }}>
        <input className="find" type="search" aria-label="ძებნა" placeholder="ძებნა, მაგ. კომპასი" value={find} onChange={(e) => setFind(e.target.value.slice(0, 60))} />
        {(!!absent.length || project.items.some((q) => onShelf(q).length > 0)) && <section className="shelf"><h2>თარო</h2><div>
          {absent.map((q) => <button key={q.uuid} title={labItems[q.def].about} onPointerDown={(e) => { if (e.button === 0) { drag.current = { k: 'new', def: q.def, x: e.clientX, y: e.clientY, moved: false }; from0.current = q; (e.target as HTMLElement).releasePointerCapture?.(e.pointerId); } }} onClick={() => fetch0(q)}>{pics[q.def] ? <img src={pics[q.def]} alt="" draggable={false} /> : <i className="nopic" />}{labItems[q.def].name}</button>)}
          {project.items.flatMap((q) => onShelf(q).map((k) => { const me = labParts[q.def]![k], src = shots[`${q.def}/${k}`]; return <button key={`${q.uuid}${k}`} title={me.name} onPointerDown={(e) => { if (e.button === 0) { drag.current = { k: 'part', id: q.uuid, part: k, from: lab.get().project, moved: false, x: e.clientX, y: e.clientY, dx: 0, dz: 0, height: 3, fresh: true }; select(q.uuid); setPart({ id: q.uuid, k }); (e.target as HTMLElement).releasePointerCapture?.(e.pointerId); } }} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setDown(q.uuid, k); } }}>{src ? <img src={src} alt="" draggable={false} /> : <i className="nopic" />}{me.name}</button>; }))}
        </div></section>}
        {labGroups.map((g) => { const word = find.trim(), list = Object.values(labItems).filter((d) => d.group === g && (!word || meetsAll(word, toolText(d)))), shown = !!word || group === g; return list.length > 0 && <section key={g}><h2><button aria-expanded={shown} onClick={() => setGroup(group === g ? '' : g)}><i aria-hidden="true">{shown ? '▾' : '▸'}</i>{g}<small>{list.length}</small></button></h2><div hidden={!shown}>{list.map((d) => <button key={d.id} title={d.about} onPointerDown={(e) => { if (e.button === 0) { drag.current = { k: 'new', def: d.id, x: e.clientX, y: e.clientY, moved: false }; (e.target as HTMLElement).releasePointerCapture?.(e.pointerId); } }} onClick={() => { add(d.id); }}>{pics[d.id] ? <img src={pics[d.id]} alt="" draggable={false} /> : <i className="nopic" />}{d.name}</button>)}</div></section>; })}
        {find.trim() && <Results q={find} kinds={ELSEWHERE} title="სხვა შედეგები" none="სხვა განყოფილებებში ვერაფერი მოიძებნა." take={(h) => { if (h.kind !== 'lab') return false; setFind(''); choose(h.id); return true; }} />}
      </div>
      <div className="center">
        <button className="edge l" aria-expanded={tools} aria-label={tools ? 'ხელსაწყოების აკეცვა' : 'ხელსაწყოების გაშლა'} title={tools ? 'ხელსაწყოების აკეცვა' : 'ხელსაწყოების გაშლა'} onClick={() => { setTools(!tools); try { localStorage.setItem('gonieri.tools', tools ? '0' : '1'); } catch { /* მეხსიერება მიუწვდომელია */ } }}>{tools ? '‹' : '›'}</button>
        <StepBar quiet={rest} slip={slip?.text ?? (odd && 'ეს ნაბიჯი ახლანდელ მაგიდაზე აღარ სრულდება. ღილაკს „ნაბიჯის თავიდან“ დააჭირეთ.')} e={experiment} passed={passed} list={list} setList={setList} again={again} skip={() => { if (!experiment) return; apply(doStep(experiment, passed, mark0.current, now), true); progress.set(project.uuid, passed + 1); setPassed(passed + 1); setAck(passed); setHello(''); }}  restart={() => experiment && start(open(experiment))} bare={() => experiment && scratch(experiment)} choose={choose} />
        <div className="stage" ref={host}>
          <div className="labtags" ref={tags}>{project.items.map((q) => { if (q.kit && !working(q)) return null; const t = captionOf(q, project, solved.current!, motion.current, forces.current); return t && <span key={q.uuid} data-id={q.uuid} className={FORCED.has(q.def) && q.def !== 'electroscope' && Math.abs(q.q) >= 0.05 ? (q.q > 0 ? 'pos' : 'neg') : ''}>{arrows(t)}</span>; })}</div>
          {broken && <p className="notice empty">ბრაუზერი 3D გრაფიკას ვერ ხსნის. სხვა ბრაუზერი სცადეთ ან აპარატული აჩქარება ჩართეთ.</p>}
          {broken && message && <p className="notice" role="status">{message}</p>}
          {!broken && thought && <Thought id={thought.id} tone={thought.tone} small={folded === thought.id} toggle={() => { if (chat) setChat(false); else setFolded(folded === thought.id ? '' : thought.id); }} box={cloudBox} dots={cloudDots}>{thought.body}</Thought>}
          {!broken && <button className="botspot" ref={botBox} data-away={carrying || undefined} aria-expanded={chat} aria-label="ჰკითხეთ ხუთკუნჭულას" title={rest ? 'ხუთკუნჭულას გაღვიძება' : 'ჰკითხეთ ხუთკუნჭულას'} onClick={() => { feel.current.used = performance.now(); if (rest) { sleep(false); feel.current.joy = performance.now() + 1500; } setChat(!chat); }} />}
          {!!project.items.length && <Show layers={project.layers} step={step} open={show} setOpen={(v) => { wideOpen('show', v); setShow(v); }} set={(c) => patch({ layers: { ...lab.get().project.layers, ...c } }, false)} box={panel} items={project.items} />}
        </div>
        {item && <div className="labobj" data-wide={item.def === 'millikan' || isRig(item.def) || undefined} ref={card} data-away={carrying || undefined} data-chat={chat || undefined}><ItemPanel key={item.uuid + (side ?? '')} part={piece?.[1]} tools={piece && <>{piece[1].pour && piece[1].pour.act === undefined && <button onClick={() => fill(item.uuid, side!, lab.get().project)}>ჭურჭელში ჩასხმა</button>}{side!.startsWith('w:') ? <button onClick={() => putAway.current()}>სადენის გამოძრობა</button> : !piece[1].ghost && <button onClick={() => putAway.current()}>თაროზე დაბრუნება</button>}</>} q={item} edit={edit} turn={turn} remove={remove} close={() => select(undefined)}>
          {piece && !isRig(item.def) && !!item.kit && !working(item) && <p className="fine" role="status">დანადგარი ჯერ აწყობილი არ არის, ამიტომ გაზომვა ვერ დაიწყება.</p>}
          {item.def === 'balance' && working(item) && (() => { const m = read(item), calm = Math.abs(motion.current.arms[item.uuid]?.speed ?? 0) < 0.004; return <>
            {(side === 'case' || side === 'head') && <><dl><div><dt>მანძილი r</dt><dd>{m.r.toFixed(2)} cm</dd></div><div><dt>ძაფის გრეხა</dt><dd>{m.contact ? '–' : `${m.twist.toFixed(1)}°`}</dd></div><div><dt>ძალა F</dt><dd>{m.contact ? '–' : `${m.force.toFixed(2)} mN`}</dd></div></dl>
            <button className="primary wide" disabled={!calm || m.contact} onClick={() => { const r = measure(project, solved.current!, motion.current, item); if (r) record(r); }}>{m.contact ? 'ბურთულები ერთმანეთს ეხება' : calm ? 'გაზომვის ჩაწერა' : 'ღერო ჯერ მოძრაობს'}</button></>}
            {side === 'head' && <Slide name="თავის შემობრუნება" unit="°" min={0} max={540} step={5} value={item.head ?? 0} set={(head, track) => edit(item.uuid, { head }, track)} />}
            {side === 'fixed' && <Slide name="უძრავი ბურთულის მუხტი" unit=" nC" min={-20} max={20} step={1} value={item.q} sign set={(q, track) => edit(item.uuid, { q }, track)} />}
            {side === 'arm' && <Slide name="მოძრავი ბურთულის მუხტი" unit=" nC" min={-20} max={20} step={1} value={item.q2 ?? 0} sign set={(q2, track) => edit(item.uuid, { q2 }, track)} />}
            {side === 'fixed' && <button className="wide" disabled={Math.abs(item.q) < 0.1} title="უძრავ ბურთულას ისეთივე ნეიტრალური ბურთულა შეეხება და მუხტის ნახევარს წაიღებს" onClick={() => edit(item.uuid, { q: item.q / 2 })}>უძრავის მუხტის განახევრება</button>}</>; })()}
          {item.def === 'sensor' && (() => { const m = sense(project, solved.current!.sources, item); return <>
            <dl><div><dt>დაძაბულობა E</dt><dd>{plain(m.e, 1)} kV/m</dd></div><div><dt>პოტენციალი V</dt><dd>{plain(m.v, 2)} kV</dd></div><div><dt>უახლოეს ბურთულამდე</dt><dd>{m.r === undefined ? '–' : `${m.r.toFixed(1)} cm`}</dd></div></dl>
            <button className="primary wide" disabled={m.r === undefined} onClick={() => { const r = measure(project, solved.current!, motion.current, item); if (r) record(r); }}>გაზომვის ჩაწერა</button>
            <button className="wide" onClick={() => { setBook(true); patch({ marks: [...project.marks, { x: item.x, z: item.z, v: Math.round(m.v * 100) / 100 }].slice(-60) }); }}>წერტილის მონიშვნა</button></>; })()}
          {item.def === 'electroscope' && <dl><div><dt>ფურცლების კუთხე</dt><dd>{leafAngle(solved.current.leaves.get(item.uuid) ?? 0).toFixed(0)}°</dd></div>{project.layers.signs && <><div><dt>საერთო მუხტი</dt><dd>{signed(item.q)} nC</dd></div><div><dt>აქედან ფურცლებზე</dt><dd>{signed(solved.current.leaves.get(item.uuid) ?? 0)} nC</dd></div></>}</dl>}
          {item.def === 'metal' && (() => { const k = platePair(project, solved.current!, item); if (!k) return null; const { other, d, u, q, pair } = k; return <>
            <dl><div><dt>ფირფიტებს შორის</dt><dd>{d.toFixed(1)} cm</dd></div><div><dt>ძაბვა U</dt><dd>{u.toFixed(2)} kV</dd></div>{pair && <div><dt>ენერგია QU/2</dt><dd>{((u * q) / 2).toFixed(1)} µJ</dd></div>}</dl>
            <button className="wide" title="მეორე ფირფიტას იგივე სიდიდის საპირისპირო მუხტი მიენიჭება" onClick={() => edit(other.uuid, { q: -item.q })}>მეორე ფირფიტაზე საპირისპირო მუხტი</button>
            <button className="primary wide" disabled={!pair} onClick={() => { const r = measure(project, solved.current!, motion.current, item); if (r) record(r); }}>{pair ? 'გაზომვის ჩაწერა' : 'მუხტები ტოლი და საპირისპირო უნდა იყოს'}</button></>; })()}
          {item.def === 'pendulum' && (() => { const w = motion.current.swings[item.uuid], d = w ? Math.hypot(w.x, w.z) : 0; return <dl><div><dt>ძაფის გადახრა</dt><dd>{((Math.asin(Math.min(1, d / 22)) * 180) / Math.PI).toFixed(1)}°</dd></div></dl>; })()}
          {item.def === 'particle' && (() => { const e = isElectron(item), top = topSpeed(item); return <>
            <div className="segmented" role="group" aria-label="ნაწილაკი">{([[-1, 'ელექტრონი'], [1, 'პროტონი']] as const).map(([v, t]) => <button key={v} aria-pressed={(item.q < 0) === (v < 0)} onClick={() => { delete motion.current.flights[item.uuid]; edit(item.uuid, { q: v, speed: 0 }); }}>{t}</button>)}</div>
            <Slide name="საწყისი სიჩქარე" unit="·10⁶ m/s" digits={e ? 0 : 2} min={0} max={top} step={e ? 1 : 0.02} value={Math.min(top, item.speed ?? 0)} set={(speed, track) => edit(item.uuid, { speed }, track)} />
            <button className="primary wide" onClick={() => { motion.current.flights[item.uuid] = launch(item); dirty.current = true; }}>გაშვება</button>{motion.current.flights[item.uuid] && <button className="wide" onClick={() => { delete motion.current.flights[item.uuid]; dirty.current = true; tick((k) => k + 1); }}>კვალის წაშლა</button>}</>; })()}
          {labItems[item.def].params?.filter((x) => (!piece || piece[1].params?.includes(x.key)) && (!x.when || x.when((k) => param(item, k)))).map((x) => <Param key={x.key} x={x} value={param(item, x.key)} set={(v, track) => { if (item.def === 'pipe') { delete motion.current.falls[item.uuid]; logged.current.delete(item.uuid); } edit(item.uuid, { p: { ...item.p, [x.key]: v } }, track); }} />)}
          {isRig(item.def) && <RigPanel part={piece?.[1]} q={item} motion={motion} patch={(p) => edit(item.uuid, { p: { ...item.p, ...p } })} wake={() => { dirty.current = true; tick((k) => k + 1); }} record={record} />}
          {item.def === 'hall' && (() => { const [x, z] = bAt(magnetics(project.items), item.x / 100, item.z / 100), b = Math.hypot(x, z), near = nearestSource(item, project.items); return <>
            <dl><div><dt>ინდუქცია B</dt><dd>{tesla(b)}</dd></div><div><dt>{near ? (near.item.def === 'wire' ? 'სადენამდე' : near.item.def === 'magnet' ? 'მაგნიტის შუამდე' : 'კოჭის შუამდე') : 'წყარომდე'}</dt><dd>{near ? `${near.r.toFixed(1)} cm` : '–'}</dd></div></dl>
            <button className="primary wide" disabled={!near} onClick={() => { const r = measure(project, solved.current!, motion.current, item); if (r) record(r); }}>გაზომვის ჩაწერა</button></>; })()}
          {item.def === 'coil' && param(item, 'mode') === 0 && (() => { const c = motion.current.coils[item.uuid], magnet = project.items.filter((q) => q.def === 'magnet').sort((a, b) => Math.hypot(a.x - item.x, a.z - item.z) - Math.hypot(b.x - item.x, b.z - item.z))[0]; return <>
            <dl><div><dt>ძაბვა ახლა</dt><dd>{((c?.emf ?? 0) * 1000).toFixed(0)} mV</dd></div><div><dt>ბოლო უდიდესი ძაბვა</dt><dd>{(Math.abs(c?.peak ?? 0) * 1000).toFixed(0)} mV</dd></div></dl>
            <p className="fine">მაგნიტის სიჩქარე, cm/s</p><div className="chips">{speeds.map((v) => <button key={v} aria-pressed={v === speed} onClick={() => setSpeed(v)}>{v}</button>)}</div>
            <button className="primary wide" disabled={!magnet || !!c?.run} onClick={() => { const p = lab.get().project; change(passMagnet(p.items, item, magnet, speed, motion.current), p); dirty.current = true; }}>{magnet ? 'მაგნიტის გატარება' : 'ჯერ მაგნიტი დაამატეთ'}</button></>; })()}
          {item.def === 'beam' && side !== 'bulb' && working(item) && (() => { const b = beam(item), closed = beamPath(item).closed, r = Number(b.r.toFixed(1)); return <>
            <dl><div><dt>ინდუქცია B</dt><dd>{(b.b * 1000).toFixed(2)} mT</dd></div><div><dt>სიჩქარე</dt><dd>{speedText(b.v)}</dd></div><div><dt>წრის რადიუსი</dt><dd>{closed ? `${r.toFixed(1)} cm` : '–'}</dd></div></dl>
            <button className="primary wide" disabled={!closed} onClick={() => { const row = measure(project, solved.current!, motion.current, item); if (row) record(row); }}>{closed ? 'გაზომვის ჩაწერა' : 'კონა წრედ არ იკეტება'}</button></>; })()}
          {item.def === 'pipe' && side === 'magnet' && working(item) && (() => { const f = motion.current.falls[item.uuid], busy = !!f && !f.done; return <button className="primary wide" disabled={busy} onClick={() => { logged.current.delete(item.uuid); motion.current.falls[item.uuid] = { t: 0, done: false }; dirty.current = true; }}>{busy ? `ვარდება: ${f.t.toFixed(1)} s` : 'მაგნიტის ჩაგდება'}</button>; })()}
          {item.def === 'millikan' && (side === 'psu' || side === 'scope') && working(item) && (() => { const o = motion.current.oil[item.uuid], d = o?.drops.find((k) => k.id === o.chosen), u = param(item, 'volt') * setupOf(item).sign, v0 = d ? -dropSpeed(d, 0) : 0, v = d ? dropSpeed(d, u) : 0, calm = !!d && u > 0 && Math.abs(v) < 0.025 * v0, bump = (k: number) => edit(item.uuid, { p: { ...item.p, volt: Math.max(0, Math.min(600, param(item, 'volt') + k)) } }); return <>
            <Microscope motion={motion} id={item.uuid} volt={u} pick={(n) => { motion.current.oil[item.uuid].chosen = n; tick((k) => k + 1); }} />
            <div className="chips">{[-20, -5, -1, 1, 5, 20].map((k) => <button key={k} onClick={() => bump(k)}>{signed(k, 0)} V</button>)}</div>
            <p className="fine" role="status">{!d ? `${project.rows.some((r) => r.kind === 'millikan') ? `რვეულში ჩაწერილია ${project.rows.filter((r) => r.kind === 'millikan').length} წვეთი. ` : ''}აირჩიეთ წვეთი: მას დააჭირეთ.` : calm ? 'წვეთი გაჩერდა.' : v > 0 ? 'წვეთი ადის, ძაბვა ზედმეტია.' : 'წვეთი ეშვება, ძაბვა არ ჰყოფნის.'}</p>
            <button className="primary wide" disabled={!calm} onClick={() => { const seen = v0 * (1 + (Math.random() - 0.5) * 0.015), { q } = dropCharge(seen * 1, u); record({ kind: 'millikan', values: [u, Number((seen * 1e6).toFixed(1)), Number((q * 1e19).toFixed(2))] }); const n = o.drops.findIndex((k) => k.id === o.chosen); if (n >= 0) o.drops.splice(n, 1, { ...o.drops[n], y: 5 }); o.chosen = undefined; edit(item.uuid, { p: { ...item.p, volt: 0 } }, false); }}>ჩაწერა</button></>; })()}
          {item.def === 'magnet' && <button className="wide" onClick={() => turn(item.uuid, 180)}>პოლუსების გაცვლა</button>}
          {item.def === 'cage' && <button className="primary wide" onClick={() => { const p = lab.get().project, others = p.items.filter((q) => q !== item), next = item.lift ? place({ ...item, lift: undefined }, others) : { ...item, lift: true, ground: undefined }; change(p.items.map((q) => (q === item ? next : q)), p); }}>{item.lift ? 'დაშვება' : 'აწევა'}</button>}
          {item.def === 'bits' && <button className="wide" onClick={() => { motion.current.bits[item.uuid] = newBits(item); dirty.current = true; }}>ნაგლეჯების შეგროვება</button>}
        </ItemPanel></div>}
        <section className="labbook" data-open={book || undefined}>
          <button className="labbookhead" aria-expanded={book} onClick={() => setBook(!book)}><b>ლაბორატორიული რვეული</b><span>{project.rows.length || project.marks.length ? `გაზომვა: ${project.rows.length}, მონიშნული წერტილი: ${project.marks.length}` : 'აქ თქვენი გაზომვები და გრაფიკი გამოჩნდება'}</span><i aria-hidden="true">{book ? '▾' : '▴'}</i></button>
          {book && <Rows rows={project.rows} run={project.run ?? 0} newRun={() => patch({ run: Math.max(project.run ?? 0, ...project.rows.map((r) => r.run ?? 0)) + 1 })} marks={project.marks} clearMarks={() => patch({ marks: [] })} kind={kind} setKind={setKind} axis={axis} setAxis={setAxis} quantity={quantity} setQuantity={setQuantity} grain={grain} setGrain={setGrain} clear={(k) => { const rows = project.rows.filter((r) => r.kind !== k); patch(rows.length ? { rows } : { rows, run: undefined }); }} drop={(r) => patch({ rows: project.rows.filter((q) => q !== r) })} />}
        </section>
      </div>
    </div>
  );
}

/** მზა ცდების სია ორ ჯგუფად. */
function Menu({ choose }: { choose: (id: string) => void }) {
  return <div className="labmenu">{([['ელექტრული ველი', 0], ['მაგნიტური ველი', 1], ['ნივთიერება, დენი და ტალღა', 2]] as const).map(([t, m]) => <section key={t}><h3>{t}</h3><div>{experiments.filter((e) => (e.matter ? 2 : e.magnetic ? 1 : 0) === m).map((e) => <button key={e.id} className="labcard" onClick={() => choose(e.id)}><b>{e.title}</b><span>{e.summary}</span></button>)}</div></section>)}</div>;
}
/** მიმდინარე ნაბიჯი მაგიდის თავზე; სრული სია ღილაკით იშლება. */
function StepBar({ quiet, slip, e, passed, list, setList, skip, again, restart, bare, choose }: { bare: () => void; /** ხუთკუნჭულას სძინავს და მითითება ზოლში იწერება. */ quiet: boolean; slip?: string; e?: (typeof experiments)[number]; passed: number; list: Open; setList: (v: Open) => void; skip: () => void; again: () => void; restart: () => void; choose: (id: string) => void }) {
  if (!e) return <div className="labbar"><div className="labnow"><b>თავისუფალი მაგიდა</b></div><div className="labrow"><button className="primary" aria-expanded={list === 'menu'} onClick={() => setList(list ? '' : 'menu')}>მზა ცდები ({experiments.length})</button></div>{list === 'menu' && <div className="labsteps wide"><Menu choose={choose} /></div>}</div>;
  const over = passed >= e.steps.length;
  return (
    <div className="labbar">
      <div className="labnow">
        {over ? <p className="end"><i>✓</i><b>{e.title}</b></p> : <p className="step"><i>{passed + 1}/{e.steps.length}</i>{quiet ? (slip ?? e.steps[passed].text) : e.title}</p>}
      </div>
      <div className="labrow">{!over && <><button onClick={again} title="მაგიდა ისეთი გახდება, როგორიც ამ ნაბიჯის დასაწყისში იყო. გაზომვები რვეულში დარჩება.">ნაბიჯის თავიდან</button><button onClick={skip} title="ხუთკუნჭულა ამ ნაბიჯს თქვენს ნაცვლად შეასრულებს">გამოტოვება</button></>}<button aria-expanded={list === 'steps'} onClick={() => setList(list === 'steps' ? '' : 'steps')}>ყველა ნაბიჯი</button><button onClick={restart}>ცდის თავიდან</button><button className="bare" onClick={bare} title="მაგიდა ცარიელდება და დანადგარს თქვენ აწყობთ">ნულიდან აწყობა</button><button aria-expanded={list === 'menu'} onClick={() => setList(list === 'menu' ? '' : 'menu')}>სხვა ცდა</button></div>
      {list === 'menu' && <div className="labsteps wide"><Menu choose={choose} /></div>}
      {list === 'steps' && <div className="labsteps"><p className="ask"><b>დაფიქრდით.</b> {e.question}</p><ol>{e.steps.slice(0, passed + 1).map((s, i) => <li key={i} className={i < passed ? 'done' : 'now'} data-n={i + 1}><p>{s.text}</p>{i < passed && <p className="why">{s.why}</p>}</li>)}</ol>{!over && passed + 1 < e.steps.length && <p className="fine">დანარჩენი ნაბიჯები თანდათან გამოჩნდება.</p>}<div className="labrow"><Learn id={e.article} text="სტატია ამ თემაზე" /><button onClick={() => setList('')}>დახურვა</button></div></div>}
    </div>
  );
}
const icons: Record<Flag, React.ReactNode> = {
  signs: <><circle cx="8" cy="12" r="6" fill="#d8261c" /><path d="M5 12h6M8 9v6" stroke="#fff" strokeWidth="1.8" /><circle cx="21" cy="12" r="6" fill="#2463b5" /><path d="M18 12h6" stroke="#fff" strokeWidth="1.8" /></>,
  forces: <path d="M3 12h17M20 12l-6-4.5v9z" stroke="#7a3f98" strokeWidth="3" fill="#7a3f98" />,
  lines: <path d="M2 6C10 1 18 1 26 6M2 12h24M2 18c8 5 16 5 24 0M12 9.5l5 2.5-5 2.5z" stroke="#17231f" strokeWidth="1.5" fill="none" />,
  levels: <><circle cx="14" cy="12" r="4" fill="none" stroke="#b3231f" strokeWidth="1.8" /><circle cx="14" cy="12" r="9" fill="none" stroke="#b3231f" strokeWidth="1.8" /></>,
  blines: <><path d="M9 12C2 1 26 1 19 12M9 12c-7 11 17 11 10 0" stroke="#0b6b4f" strokeWidth="1.6" fill="none" /><rect x="9" y="9.5" width="5" height="5" fill="#2463b5" /><rect x="14" y="9.5" width="5" height="5" fill="#cf2a20" /></>,
  filings: <path d="M3 8l5-3M11 5l5-1M20 5l5 3M3 13l5 0M20 13l5 0M4 17l5 2M12 20l5 0M20 19l5-3M11 12l6 0" stroke="#2a2f33" strokeWidth="1.7" />,
  map: <><rect x="1" y="5" width="9" height="14" fill="#d8261c" /><rect x="10" y="5" width="8" height="14" fill="#eef1f0" /><rect x="18" y="5" width="9" height="14" fill="#2463b5" /></>,
};
/** ბარათი მაგიდის კუთხეში: რა გამოჩნდეს და რას ნიშნავს ფერები. */
function Show({ layers, step, open, setOpen, set, box, items }: { items: LabItem[]; layers: Layers; step?: number; open: boolean; setOpen: (v: boolean) => void; set: (c: Partial<Layers>) => void; box: React.RefObject<HTMLDivElement | null> }) {
  const magnetic = items.some(isMagnetic), electric = items.some((q) => FORCED.has(q.def) || q.def === 'sensor' || q.def === 'particle' || q.def === 'balance'), rows = layerNames.filter(([k]) => (k === 'forces' ? magnetic || electric : MAGNETIC.has(k) ? magnetic : electric)); if (!rows.length) return null;
  return (
    <div className="labshow" ref={box}>
      <button className="labshowhead" aria-expanded={open} onClick={() => setOpen(!open)}><b>რა გამოჩნდეს</b><i aria-hidden="true">{open ? '▴' : '▾'}</i></button>
      {open && <>
        {rows.map(([k, t]) => <label key={k}><input type="checkbox" checked={layers[k]} onChange={(e) => set({ [k]: e.target.checked })} /><svg viewBox="0 0 28 24" aria-hidden="true">{icons[k]}</svg>{t}</label>)}
        {((layers.lines && electric) || (layers.blines && magnetic)) && <label className="tune"><span>წირების სიხშირე</span><input type="range" min={6} max={32} step={2} value={layers.density} onChange={(e) => set({ density: +e.target.value })} /></label>}
        {layers.map && electric && <label className="tune"><span>ფერის სიმკვეთრე</span><input type="range" min={0.2} max={1} step={0.05} value={layers.strength} onChange={(e) => set({ strength: +e.target.value })} /></label>}
        {electric && (layers.map || layers.levels) && <p className="fine">წითელი დადებითი პოტენციალია, ლურჯი უარყოფითი.{layers.levels && step !== undefined && ` მეზობელ წირებს შორის ${step >= 1000 ? `${step / 1000} kV` : `${step} V`} სხვაობაა.`}</p>}
      </>}
    </div>
  );
}

function ItemPanel({ q, part, tools, edit, turn, remove, close, children }: { close: () => void; q: LabItem; part?: LabPart; /** ნაწილის ღილაკები. */ tools?: React.ReactNode; edit: (id: string, c: Partial<LabItem>, track?: boolean) => void; turn: (id: string, by: number) => void; remove: (id: string) => void; children?: React.ReactNode }) {
  const d = labItems[q.def], metal = isMetal(q) && !q.lift, quick = d.charge! < 40 ? [-20, -10, 0, 10, 20] : [-40, -20, 0, 20, 40];
  return (
    <section>
      <div className="labhead"><h2>{part ? (isRig(q.def) && part.role?.(paramOf(rigs[q.def], q))) || part.name : labName(q)}</h2><button className="x" aria-label="ბარათის დახურვა" onClick={close}>×</button></div>{part && <p className="fine">{part.about}</p>}{children}
      {d.charge && !q.ground && <><Slide name="მუხტი" unit=" nC" min={-d.charge} max={d.charge} step={1} value={q.q} sign set={(v, track) => edit(q.uuid, { q: v }, track)} /><div className="chips">{quick.map((v) => <button key={v} aria-pressed={Math.abs(q.q - v) < 0.01} onClick={() => edit(q.uuid, { q: v })}>{signed(v)}</button>)}</div></>}
      {(isRod(q) || isCloth(q)) && <dl><div><dt>მუხტი</dt><dd>{signed(q.q)} nC</dd></div></dl>}
      <div className="labrow">
        {metal && <button aria-pressed={!!q.ground} onClick={() => edit(q.uuid, { ground: q.ground ? undefined : true })}>{q.ground ? 'თითის მოცილება' : 'თითის შეხება'}</button>}
        {(isRod(q) || isCloth(q)) && <button disabled={Math.abs(q.q) < 0.01} onClick={() => edit(q.uuid, { q: 0 })}>განმუხტვა</button>}
        {!['ball', 'sensor', 'bits', 'cage', 'iron', 'compass', 'hall', 'wire', 'beam', 'millikan', 'pipe'].includes(q.def) && !isRig(q.def) && <><button aria-label="შემობრუნება საათის ისრის საპირისპიროდ" onClick={() => turn(q.uuid, -15)}>↺ 15°</button><button aria-label="შემობრუნება საათის ისრის მიმართულებით" onClick={() => turn(q.uuid, 15)}>↻ 15°</button></>}
        {part ? tools : <button onClick={() => remove(q.uuid)}>წაშლა</button>}
      </div>
      {q.ground && <p className="fine">გამტარი თქვენი სხეულით მიწასთან არის შეერთებული, ამიტომ მისი პოტენციალი ნულის ტოლია.</p>}
      <details><summary>{part ? 'როგორ მუშაობს მთელი დანადგარი' : 'მუშაობის პრინციპი'}</summary><p>{d.about} {d.how}</p><Learn id={d.article} text="სტატია ამ თემაზე" />{part && <button onClick={() => remove(q.uuid)}>მთელი დანადგარის წაშლა</button>}</details>
    </section>
  );
}
function Rows({ rows, run, newRun, marks, clearMarks, kind, setKind, axis, setAxis, quantity, setQuantity, grain, setGrain, clear, drop }: { rows: Row[]; run: number; newRun: () => void; marks: LabProject['marks']; clearMarks: () => void; kind: RowKind; setKind: (k: RowKind) => void; axis: string; setAxis: (a: string) => void; quantity: number; setQuantity: (n: number) => void; grain: number; setGrain: (n: number) => void; clear: (k: RowKind) => void; drop: (r: Row) => void }) {
  const points = !!marks.length && <div className="labmarks"><b>მონიშნული წერტილები</b>{marks.map((m, i) => <span key={i}>{i + 1}. {plain(m.v, 2)} kV</span>)}<button onClick={clearMarks}>წაშლა</button></div>;
  if (!rows.length) return <div className="labpage">{points || <p className="fine">გაზომვა ჯერ არ ჩაგიწერიათ. გამზომ ხელსაწყოს დააჭირეთ და მის ბარათში ჩაწერის ღილაკი აირჩიეთ.</p>}</div>;
  const have = [...new Set(rows.map((r) => r.kind))], shown = have.includes(kind) ? kind : have[0], K = kinds[shown], list = rows.filter((r) => r.kind === shown), x = K.x.find((a) => a.name === axis) ?? K.x[0], y = K.y[Math.min(quantity, K.y.length - 1)], oil = shown === 'millikan';
  // წერტილის ჯგუფი: სერია და ის სიდიდე, რომლითაც ეს გაზომვები ერთმანეთისგან ისედაც განსხვავდება
  const keyOf = (r: Row) => `${r.run ?? 0}|${K.group?.(r.values) ?? 0}`, keys = [...new Set(list.map(keyOf))], runs = [...new Set(list.map((r) => r.run ?? 0))], values = new Set(keys.map((k) => k.split('|')[1]));
  const nameOf = (i: number) => { const [s, g] = keys[i].split('|'), own = K.groupName && (runs.length < 2 || values.size > 1) ? K.groupName(+g) : ''; return runs.length < 2 ? own : `სერია ${runs.indexOf(+s) + 1}${own && `: ${own}`}`; };
  const dots = list.map((r, i) => ({ x: x ? x.f(r.values) : i + 1, y: y.f(r.values), group: keys.indexOf(keyOf(r)) })), size = (g: number) => dots.filter((d) => d.group === g).length;
  // ძალიან ახლო ბურთულებზე მუხტი გადანაწილებულია და ეს წერტილები კულონის წრფიდან იხრება
  const lineOf = (g: number) => { const all = x?.line ? fit(dots.filter((d) => d.group === g)) : undefined, far = shown === 'balance' && x?.name === '1/r²' && all && all.off >= 3 ? fit(dots.filter((d, i) => d.group === g && list[i].values[0] >= 3)) : undefined, near = !!far && far.off < 6; return { near, line: near ? far : all }; };
  const main = runs.length > 1 ? keys.length - 1 : keys.reduce((a, _, g) => (size(g) > size(a) ? g : a), 0), { near, line } = lineOf(main), lines = keys.flatMap((_, g) => { const l = lineOf(g).line; return l && (g === main || l.off < 6) ? [{ group: g, slope: l.slope }] : []; });
  const good = !!line && line.off < 6, off = oil ? misfit(valuesOf(rows, 'millikan').map((v) => v[2]), grain) : 0, waiting = run > 0 && !list.some((r) => r.run === run);
  return (
    <div className="labpage">
      <div className="labtable"><table><thead><tr>{K.cols.map((c) => <th key={c}>{c}</th>)}<th /></tr></thead><tbody>{list.map((r, i) => <tr key={i}>{r.values.map((v, k) => <td key={k}>{k === 0 && keys.length > 1 && <i className="dot" style={{ background: colorOf(keys.indexOf(keyOf(r))) }} />}{K.cell ? K.cell(v, k) : v}</td>)}<td><button className="x" aria-label="სტრიქონის წაშლა" onClick={() => drop(r)}>×</button></td></tr>)}</tbody></table></div>
      <LabChart dots={dots} xName={x?.label ?? 'გაზომვის ნომერი'} yName={y.label} lines={lines} grain={oil ? grain : undefined} names={K.groupName || runs.length > 1 ? Object.fromEntries(keys.map((_, g) => [g, nameOf(g)])) : undefined} />
      <div className="labside">
        {have.length > 1 && <div className="labrow">{have.map((k) => <button key={k} aria-pressed={k === shown} onClick={() => setKind(k)}>{kinds[k].name}</button>)}</div>}
        {K.x.length > 1 && <div className="labrow"><span className="fine">ჰორიზონტალური ღერძი</span>{K.x.map((a) => <button key={a.name} aria-pressed={x === a} onClick={() => setAxis(a.name)}>{a.name}</button>)}</div>}
        {K.y.length > 1 && <div className="labrow"><span className="fine">ვერტიკალური ღერძი</span>{K.y.map((a, i) => <button key={a.name} aria-pressed={y === a} onClick={() => setQuantity(i)}>{a.name}</button>)}</div>}
        <div className="labrow">{!oil && <button className="primary" disabled={waiting} onClick={newRun}>ახალი სერია</button>}<button onClick={() => clear(shown)}>ცხრილის გასუფთავება</button></div>
        {!oil && <p className="fine">{waiting ? 'ახალი სერია დაიწყო. შემდეგი გაზომვა სხვა ფერით დაიხატება.' : <>თუ ცდაში რაიმე შეცვალეთ, ახალი სერია დაიწყეთ: შემდეგი წერტილები სხვა ფერის იქნება.{K.group && ` „${K.cols[2]}“ სვეტში ახალი მნიშვნელობის გამოჩენისას ფერი თავისითაც იცვლება.`}</>}</p>}
        {oil && <><label className="field range"><span>საფეხური:&nbsp;<b>{grain.toFixed(2)}·10⁻¹⁹ C</b></span><input type="range" min={1.2} max={3} step={0.02} value={grain} onChange={(e) => setGrain(+e.target.value)} /></label><p className="labfit">{list.length < 3 ? 'რამდენიმე წვეთი კიდევ გაზომეთ.' : off < 0.09 ? 'ყველა მუხტი ამ საფეხურის მთელი ჯერადია.' : 'წერტილები ხაზებს ჯერ არ ემთხვევა.'}</p></>}
        {line && <p className="labfit">{keys.length > 1 && runs.length > 1 && <b>{nameOf(main)}. </b>}{near ? 'წერტილები, რომლებისთვისაც r ≥ 3 cm, ნულზე გამავალ წრფეს კარგად ემთხვევა. უფრო ახლოს ძალა ოდნავ ნაკლებია, რადგან მუხტები ბურთულების შორეულ მხარეს გადადის.' : good ? 'წერტილები ნულზე გამავალ წრფეს კარგად ემთხვევა.' : 'წერტილები ნულზე გამავალ წრფეს არ ემთხვევა.'}{!near && ` უდიდესი გადახრა ${line.off.toFixed(0)}%-ია.`}{good && K.meaning && ` ${K.meaning(line.slope, x!.name, +keys[main].split('|')[1]) ?? ''}`}</p>}
        {points}
      </div>
    </div>
  );
}
