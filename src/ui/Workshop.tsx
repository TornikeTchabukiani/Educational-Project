import { newId } from '../model/uuid';
import { strToU8, zipSync } from 'fflate';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toKicad } from '../kicad/export';
import { alignBend, bendIndex, defaultLeads, fits, freeSpot, HOME, holeOf, nearestHole, newJumper, occupied, placeAt, rotate, shift, wireColors, type Hole } from '../model/board';
import { defaults, defOf, eng, isSource, library } from '../model/library';
import type { Instrument, Jumper, Level, Part, Point, Project } from '../model/types';
import { BoardScene, thumbnails } from '../three/scene';
import { Inspector } from './Inspector';
import { Instruments, type Aim } from './Instruments';
import { emptyProject, parseProject, store, useStore } from './store';
import { useSimulation } from './useSimulation';

type Tool = { k: 'select' } | { k: 'place'; def: string; rot: number } | { k: 'wire'; from?: string; via: Point[] } | { k: 'probe'; aim: Aim };
type Drag =
  | { k: 'move'; id: string; grab: Hole; x: number; y: number; moved: boolean; next?: Part['board'] | Jumper }
  | { k: 'leg'; id: string; hole: string; next?: Part['board'] | Jumper }
  /** სადენის მოღუნვა. pin: მოწყობილობის რომელი სადენია; fresh: წერტილი ახლა ემატება. */
  | { k: 'bend'; id: string; pin?: string; index: number; fresh: boolean; x: number; y: number; moved: boolean; done?: Project }
  | { k: 'device'; id: string; from: Point; at: Point; x: number; y: number; moved: boolean; done?: Project }
  | { k: 'palette'; x: number; y: number };
/** მოღუნვის წერტილები სადენის ან მოწყობილობის ერთ-ერთი სადენისა. */
const viaOf = (p: Project, id: string, pin?: string): Point[] => (pin ? p.parts.find((q) => q.uuid === id)?.via?.[pin] : p.jumpers.find((q) => q.uuid === id)?.via) ?? [];
function withVia(p: Project, id: string, pin: string | undefined, via: Point[]): Project {
  if (pin) return { ...p, parts: p.parts.map((q) => { if (q.uuid !== id) return q; const { via: old, ...rest } = q, all = Object.fromEntries(Object.entries({ ...old, [pin]: via }).filter(([, v]) => v.length)); return Object.keys(all).length ? { ...rest, via: all } : rest; }) };
  return { ...p, jumpers: p.jumpers.map((j) => { if (j.uuid !== id) return j; const { via: _, ...rest } = j; return via.length ? { ...rest, via } : rest; }) };
}
const flat = (h: string): Point => { const q = holeOf(h); return [q.x, q.z]; };
const levels: Record<Level, [name: string, text: string]> = {
  child: ['ბავშვი', 'ძირითადი კომპონენტები, მარტივი ახსნები, მხოლოდ მთავარი პარამეტრები და მულტიმეტრი.'],
  hobby: ['მოყვარული', 'ყველა კომპონენტი, დასაშვები ზღვრები და დატვირთვა, ოსცილოსკოპი, KiCad.'],
  pro: ['პროფესიონალი', 'დამატებით: მოდელის პარამეტრები (β, ESR, γ და სხვა), მათი წყარო და შეზღუდვები.'],
};
const remember = (k: string, v?: string) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { /* არ არის აუცილებელი */ } return null; };
const groups = ['წყაროები', 'პასიური', 'ნახევარგამტარი', 'ბგერა', 'მართვა'];
const speeds: [number, string][] = [[1, 'რეალური დრო'], [0.1, '10-ჯერ ნელა'], [0.01, '100-ჯერ ნელა'], [0.001, '1000-ჯერ ნელა'], [0.0001, '10 000-ჯერ ნელა']];

function nextRef(p: Project, prefix: string) { let n = 1; while (p.parts.some((q) => q.ref === `${prefix}${n}`)) n++; return `${prefix}${n}`; }
function save(name: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  Object.assign(document.createElement('a'), { href: url, download: name }).click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
}
/** Windows-ისთვის დაუშვებელი სიმბოლოების გარეშე. */
const fileName = (t: string) => t.replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'circuit';

export function Workshop() {
  const { project, past, future, level, origin } = useStore();
  const host = useRef<HTMLDivElement>(null), scene = useRef<BoardScene>(undefined), tip = useRef<HTMLDivElement>(null), file = useRef<HTMLInputElement>(null);
  const [tool, renderTool] = useState<Tool>({ k: 'select' }), [selected, renderSelected] = useState<string>(), [running, setRunning] = useState(false), [speed, setSpeed] = useState(1);
  const [message, setMessage] = useState(''), [view, setView] = useState<'top' | 'angle'>('top'), [broken3d, setBroken3d] = useState(false), viewRef = useRef<'top' | 'angle'>('top'), [color, setColor] = useState<string>();
  const [pics, setPics] = useState<Record<string, string>>({}), [group, setGroup] = useState(() => (remember('wredebi.group') ?? 'კვება').replace('კვება', 'წყაროები')), [left, setLeft] = useState(() => remember('wredebi.left') !== '0'), [right, setRight] = useState(true), [menu, setMenu] = useState(false);
  // მოვლენები რენდერს არ ელოდება: სწრაფი დაჭერისას ხელსაწყო და მონიშვნა მაშინვე უნდა განახლდეს
  const live = useRef({ tool, selected, running, color, get project() { return store.get().project; }, });
  live.current.running = running; live.current.color = color;
  const setTool = useCallback((t: Tool) => { live.current.tool = t; renderTool(t); }, []), setSelected = useCallback((id?: string) => { live.current.selected = id; renderSelected(id); }, []);
  const { snap, sim } = useSimulation(project, running, speed, scene, selected);
  const part = project.parts.find((q) => q.uuid === selected), jumper = project.jumpers.find((q) => q.uuid === selected);
  const powered = project.parts.some((q) => isSource(q.def));

  const drag = useRef<Drag>(undefined), press = useRef({ x: 0, y: 0, t: 0, key: '' }), hold = useRef<string>(undefined);
  const setInstruments = useCallback((instruments: Instrument[]) => store.edit({ ...store.get().project, instruments }, !live.current.running), []);
  const setPart = useCallback((id: string, change: Partial<Part>, track = true) => { const p = store.get().project; store.edit({ ...p, parts: p.parts.map((q) => (q.uuid === id ? { ...q, ...change } : q)) }, track); }, []);

  useEffect(() => {
    setPics(thumbnails());
    try { scene.current = new BoardScene(host.current!); scene.current.setProject(live.current.project); } catch { setBroken3d(true); }
    return () => { scene.current?.dispose(); scene.current = undefined; };
  }, []);
  useEffect(() => { scene.current?.setProject(project); scene.current?.select(selected); }, [project, selected]);
  useEffect(() => { if (selected && !part && !jumper) setSelected(undefined); }, [selected, part, jumper]);
  // სიმულაციის გაჩერებისას გადამწვარი კომპონენტები ახლით იცვლება
  useEffect(() => { if (!running) scene.current?.setProject(live.current.project); else { setTool({ k: 'select' }); setMessage(''); } }, [running]);
  useEffect(() => { if (tool.k !== 'place' && tool.k !== 'wire') scene.current?.ghost(); }, [tool]);

  useEffect(() => {
    if (!menu) return;
    const close = (e: Event) => { if (e instanceof KeyboardEvent ? e.key === 'Escape' : !(e.target as HTMLElement).closest('.level')) setMenu(false); };
    addEventListener('pointerdown', close); addEventListener('keydown', close); return () => { removeEventListener('pointerdown', close); removeEventListener('keydown', close); };
  }, [menu]);

  const remove = useCallback((id: string) => { const p = store.get().project; store.edit({ ...p, parts: p.parts.filter((q) => q.uuid !== id), jumpers: p.jumpers.filter((q) => q.uuid !== id) }); setSelected(undefined); }, []);
  const turn = useCallback(() => {
    const { tool: t, selected: id, project: p } = live.current;
    if (t.k === 'place') return setTool({ ...t, rot: (t.rot + 90) % 360 });
    const q = p.parts.find((x) => x.uuid === id); if (!q) return;
    let board: Part['board'] | undefined = q.board;
    for (let i = 0; i < 3; i++) { board = board && rotate(defOf(q.def), board); if (board && fits(p, defOf(q.def), board, id)) return setPart(q.uuid, { board }); }
    setMessage('აქ არ ტრიალდება: ხვრელები დაკავებულია ან ფეხები ვერ სწვდება.');
  }, [setPart]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, select, textarea')) return;
      const ctrl = e.ctrlKey || e.metaKey, code = e.code;
      if (ctrl && code === 'KeyZ' && !live.current.running) { e.preventDefault(); if (e.shiftKey) store.redo(); else store.undo(); }
      else if (ctrl && code === 'KeyY' && !live.current.running) { e.preventDefault(); store.redo(); }
      else if (ctrl) return;
      else if (code === 'Escape') { setTool({ k: 'select' }); setSelected(undefined); }
      else if (live.current.running) return;
      else if ((code === 'Delete' || code === 'Backspace') && live.current.selected) remove(live.current.selected);
      else if (code === 'KeyR') turn();
      else if (code === 'KeyW') { setMessage(''); setTool({ k: 'wire', via: [] }); }
    };
    addEventListener('keydown', key); return () => removeEventListener('keydown', key);
  }, [remove, turn]);

  /** ყველა მოქმედება დაფაზე: განთავსება, გადატანა, სადენი, შუპები, ჩამრთველები. */
  useEffect(() => {
    const el = host.current!, S = () => scene.current;
    const candidate = (def: string, h: Hole, rot: number) => { const d = defOf(def), board = placeAt(d, h, rot), p = live.current.project; return board && { board, ok: fits(p, d, board) }; };
    const place = (x: number, y: number) => {
      const t = live.current.tool; if (t.k !== 'place') return false;
      const h = S()?.holeAt(x, y, 4), c = h && candidate(t.def, h, t.rot);
      if (!c?.ok) { setMessage('აქ არ ეტევა. აირჩიეთ თავისუფალი ხვრელები.'); return false; }
      const p = store.get().project, d = defOf(t.def), uuid = newId();
      store.edit({ ...p, parts: [...p.parts, { uuid, ref: nextRef(p, d.refPrefix), def: d.id, params: defaults(d), board: c.board }] });
      setSelected(uuid); setTool({ k: 'select' }); setMessage(''); return true;
    };
    const wireColor = (from: string, to: string) => {
      if (live.current.color) return live.current.color;
      if (/^[FB]P/.test(from) || /^[FB]P/.test(to)) return wireColors[0];
      if (/^[FB]N/.test(from) || /^[FB]N/.test(to)) return wireColors[1];
      return wireColors[2 + (live.current.project.jumpers.length % 5)];
    };
    const free = (h: string, except?: string) => !occupied(live.current.project, except).has(h);

    /** შუპის ან მომჭერის დადება. წითლის შემდეგ პროგრამა თავად გადადის შავზე. */
    const aimAt = (a: Aim, hole?: string, item?: string): boolean => {
      const list = store.get().project.instruments, q = list.find((x) => x.uuid === a.id);
      if (!q) { setTool({ k: 'select' }); return false; }
      if (a.side === 'clamp') {
        const part = live.current.project.parts.find((x) => x.uuid === item);
        if (!part || q.kind !== 'scope') { setMessage('დააჭირეთ კომპონენტს, რომლის დენიც გაინტერესებთ.'); return false; }
        setInstruments(list.map((x) => (x === q ? { ...q, channels: q.channels.map((c) => (c.id === a.channel ? { ...c, part: part.uuid } : c)) } : x)));
        setTool({ k: 'select' }); return true;
      }
      if (!hole) return false;
      const put = <T extends { red?: string; black?: string }>(x: T): T => ({ ...x, [a.side]: hole });
      const next = q.kind === 'meter' ? put(q) : { ...q, channels: q.channels.map((c) => (c.id === a.channel ? put(c) : c)) };
      setInstruments(list.map((x) => (x === q ? next : x)));
      const pair = next.kind === 'meter' ? next : next.channels.find((c) => c.id === a.channel);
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
      if (e.target !== S()?.canvas || e.button !== 0 || !e.isPrimary) return;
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
        if (!t.from) { if (free(hole.id)) setTool({ k: 'wire', from: hole.id, via: [] }); else setMessage(`ხვრელი ${hole.id} დაკავებულია. აირჩიეთ სხვა იმავე ზოლში.`); }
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
      if (!run && item && hole && (('from' in item && (item.from === hole.id || item.to === hole.id)) || ('def' in item && legged(item) && Object.values(item.board).flat().includes(hole.id)))) { own(); setSelected(item.uuid); drag.current = { k: 'leg', id: item.uuid, hole: hole.id }; return; }
      const hit = s.hitAt(e.clientX, e.clientY), id = hit?.id;
      if (!id) { setSelected(undefined); return; }
      own(); setSelected(id);
      const q = p.parts.find((z) => z.uuid === id), control = q && defOf(q.def).control;
      if (run) {
        if (control?.kind === 'toggle') setPart(id, { control: (q!.control ?? control.default) ? 0 : 1 }, false);
        if (control?.kind === 'hold') { hold.current = id; setPart(id, { control: 1 }, false); }
        return;
      }
      const j = p.jumpers.find((z) => z.uuid === id);
      if (q && isSource(q.def) && !hit!.pin) { const at = s.pointAt(e.clientX, e.clientY); if (at) drag.current = { k: 'device', id, from: at, at: q.at ?? HOME, x: e.clientX, y: e.clientY, moved: false }; return; }
      if (j || hit!.pin) {
        const pin = hit!.pin, at = s.pointAt(e.clientX, e.clientY), a = j ? flat(j.from) : s.post(id, pin!), b = flat(j ? j.to : q!.board[pin!][0]);
        if (at && a) drag.current = { k: 'bend', id, pin, index: bendIndex(a, viaOf(p, id, pin), b, at), fresh: true, x: e.clientX, y: e.clientY, moved: false };
        return;
      }
      const ids = Object.values(q!.board).flat();
      const near = s.holeAt(e.clientX, e.clientY, 30), grab = near && ids.map(holeOf).sort((a, b) => Math.hypot(a.x - near.x, a.z - near.z) - Math.hypot(b.x - near.x, b.z - near.z))[0];
      if (grab) drag.current = { k: 'move', id, grab: near!, x: e.clientX, y: e.clientY, moved: false };
    };
    const label0 = () => { tip.current!.hidden = true; };
    const hover = (e: PointerEvent) => {
      const s = S(); if (!s) return;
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
        const to = hole ?? s.holeAt(e.clientX, e.clientY, 4); if (!to) return;
        if (d.k === 'move') d.moved = true;
        if (q) {
          const def = defOf(q.def), board = d.k === 'move' ? shift(def, q.board, d.grab, to) : Object.fromEntries(Object.entries(q.board).map(([k, v]) => [k, v.map((h) => (h === d.hole ? to.id : h))]));
          const ok = !!board && fits(p, def, board, d.id); d.next = ok ? board : undefined;
          if (board && new Set(Object.values(board).flat()).size > 1) s.ghost({ ...q, board }, ok);
        } else if (j) {
          const move = (h: string) => { const a = holeOf(h); return d.k === 'move' ? nearestHole(a.x + to.x - d.grab.x, a.z + to.z - d.grab.z)?.id : h === d.hole ? to.id : h; };
          const from = move(j.from), end = move(j.to), ok = !!from && !!end && from !== end && free(from, j.uuid) && free(end, j.uuid);
          d.next = ok ? { ...j, from: from!, to: end! } : undefined;
          if (from && end && from !== end) s.ghost({ ...j, from, to: end }, ok);
        }
      } else if (t.k === 'place') {
        const c = hole && candidate(t.def, hole, t.rot);
        if (c) s.ghost({ uuid: 'ghost', ref: '', def: t.def, params: defaults(defOf(t.def)), board: c.board }, c.ok); else s.ghost();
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
      s.hint(over && !d && t.k !== 'place' ? hole?.id : undefined, handles, bends);
      // მინიშნება კურსორთან
      const label = tip.current!; let text = '';
      if (over && !d && e.pointerType === 'mouse' && t.k !== 'place') {
        const id = t.k === 'select' ? s.itemAt(e.clientX, e.clientY) : undefined, q = p.parts.find((z) => z.uuid === id);
        if (q) text = `${q.ref} · ${q.def === 'led' ? defOf(q.def).name : defOf(q.def).valueText(q.params)}`;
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
        if (s.inside(e.clientX, e.clientY)) place(e.clientX, e.clientY);
        else if (Math.hypot(e.clientX - d.x, e.clientY - d.y) > 12) setTool({ k: 'select' });
        return;
      }
      if (d?.k === 'bend' || d?.k === 'device') { if (d.done) store.edit(d.done); return; }
      if (d) {
        s.ghost();
        if (d.next) { const p = store.get().project; if ('color' in d.next) { const n = d.next as Jumper; store.edit({ ...p, jumpers: p.jumpers.map((j) => (j.uuid === n.uuid ? n : j)) }); } else setPart(d.id, { board: d.next as Part['board'] }); }
        else if (d.k === 'leg' || d.moved) setMessage('იქ არ ეტევა: ხვრელი დაკავებულია ან ფეხები ვერ სწვდება.');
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
        if (!free(hole.id)) return setMessage(`ხვრელი ${hole.id} დაკავებულია. აირჩიეთ სხვა იმავე ზოლში.`);
        const p = store.get().project; store.edit({ ...p, jumpers: [...p.jumpers, newJumper(t.from, hole.id, wireColor(t.from, hole.id), t.via)] });
        setTool({ k: 'wire', via: [] }); s.ghost(); setMessage('');
      }
    };
    const cancel = () => { if (hold.current) setPart(hold.current, { control: 0 }, false); hold.current = undefined; if (drag.current?.k === 'palette') setTool({ k: 'select' }); else if (drag.current) S()?.setProject(live.current.project); drag.current = undefined; if (S()) { S()!.ghost(); S()!.controls.enabled = true; } };
    el.addEventListener('pointerdown', down, true); addEventListener('pointermove', hover); addEventListener('pointerup', upEvent); addEventListener('pointercancel', cancel); addEventListener('blur', cancel);
    return () => { el.removeEventListener('pointerdown', down, true); removeEventListener('pointermove', hover); removeEventListener('pointerup', upEvent); removeEventListener('pointercancel', cancel); removeEventListener('blur', cancel); };
  }, [setPart, setInstruments, sim]);

  /** წყარო დაფის გვერდით დგება, სადენები კი თავისუფალ ზოლებში ჯდება. */
  const addSource = (id: string) => {
    const p = store.get().project, at = freeSpot(p), board = defaultLeads(p, at), d = defOf(id);
    if (!board) return setMessage('დაფაზე თავისუფალი ზოლი აღარ არის.');
    const uuid = newId(); store.edit({ ...p, parts: [...p.parts, { uuid, ref: nextRef(p, d.refPrefix), def: d.id, params: defaults(d), board, ...(at === HOME ? {} : { at }) }] });
    scene.current?.setProject(store.get().project); if (at !== HOME) scene.current?.view(viewRef.current);
    setTool({ k: 'select' }); setSelected(uuid); setMessage(`${d.name} მიერთებულია: პლიუსი ${board['+'][0]}, მინუსი ${board['-'][0]}. ბოლოების გადატანა, სადენის მოღუნვა და თავად მოწყობილობის გადაადგილება მაუსით შეგიძლიათ.`);
  };
  const pick = (e: React.PointerEvent, def: string) => {
    if (e.button !== 0) return;
    (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
    drag.current = { k: 'palette', x: e.clientX, y: e.clientY };
    if (defOf(def).place.kind === 'leads') { drag.current = undefined; return addSource(def); }
    setSelected(undefined); setMessage(''); setTool({ k: 'place', def, rot: 0 });
  };
  const open = async (f?: File) => { if (!f) return; try { if (f.size > 2e6) throw new Error('ფაილი ძალიან დიდია.'); store.edit(parseProject(await f.text())); store.origin(); setSelected(undefined); setMessage(''); } catch (e) { setMessage((e as Error).message); } };
  const kicad = () => {
    const files = toKicad(project, 'circuit');
    save('circuit-kicad.zip', zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [`circuit/${k}`, strToU8(v)]))) as BlobPart, 'application/zip');
    setMessage('KiCad-ის პროექტი ჩამოიტვირთა. ამოიღეთ საქაღალდე ZIP-იდან და გახსენით circuit.kicad_pro.');
  };
  const failure = snap?.failures.at(-1), supply = project.parts.find((q) => snap?.limiting.has(q.uuid)), out = supply && snap?.readings.get(supply.uuid);
  const shorted = !!supply && !!out && out.v['+'] - out.v['-'] < Math.min(0.3, supply.params.voltage * 0.1);
  const status = snap?.stuck ? 'ამ წრედის გამოთვლა ვერ მოხერხდა. გააჩერეთ, შეამოწმეთ მნიშვნელობები და სცადეთ თავიდან.'
    : shorted ? `მოკლე ჩართვა! კვების ბლოკი დენს ${eng(supply!.params.current, 'A')}-ზე ზღუდავს და ძაბვა თითქმის ნულამდე დაეცა. შეამოწმეთ, პლიუსი და მინუსი პირდაპირ ხომ არ არის შეერთებული.`
    : failure ? `${failure.ref} დაზიანდა. ${failure.label}: ${eng(failure.value, failure.unit)}, დასაშვებია ${eng(failure.max, failure.unit)}. ${failure.fix}`
    : snap?.warnings[0] ? `${snap.warnings[0].ref} გადატვირთულია. ${snap.warnings[0].label}: ${eng(snap.warnings[0].value, snap.warnings[0].unit)}, დასაშვებია ${eng(snap.warnings[0].max, snap.warnings[0].unit)}.` : supply ? `კვების ბლოკი დენს ${eng(supply!.params.current, 'A')}-ზე ზღუდავს (CC), ამიტომ ძაბვა დაყენებულზე დაბალია.`
    : snap && snap.pace < 0.8 ? `ეს სიხშირე რეალურ დროში ვერ ითვლება: სიმულაცია დაახლოებით ${Math.max(2, Math.round(1 / Math.max(snap.pace, 0.001)))}-ჯერ უფრო ნელა მიდის. აირჩიეთ შენელებული სიჩქარე.` : '';
  const guide = tool.k === 'place' ? 'დააჭირეთ ხვრელს, სადაც პირველი ფეხი უნდა ჩაჯდეს. R აბრუნებს, Esc აუქმებს.' : tool.k === 'wire' ? (tool.from ? `სადენი იწყება ხვრელიდან ${tool.from}. დააჭირეთ მეორე ხვრელს. დაფის გარეთ ან Shift-ით დაჭერა სადენს იმ ადგილას მოღუნავს.` : 'დააჭირეთ ხვრელს, საიდანაც სადენი იწყება.')
    : tool.k === 'probe' ? (tool.aim.side === 'clamp' ? 'დააჭირეთ კომპონენტს, რომლის დენიც გაინტერესებთ.' : `დააჭირეთ ხვრელს, სადაც ${tool.aim.side === 'red' ? 'წითელი' : 'შავი'} შუპი უნდა შეეხოს.`) : '';

  return (
    <div className={`workshop${running ? ' running' : ''}${left ? '' : ' noleft'}${right ? '' : ' noright'}`}>
      <div className="toolbar">
        <button className="primary run" onClick={() => { if (!running && !powered) return setMessage('ჯერ დაამატეთ წყარო, მაგალითად კვების ბლოკი: მის გარეშე წრედში დენი არ გაივლის.'); setRunning(!running); }} aria-pressed={running}>{running ? '■ გაჩერება' : '▶ ჩართვა'}</button>
        <span className="edit">
          <button disabled={running || !past.length} onClick={store.undo} title="Ctrl+Z">უკან</button><button disabled={running || !future.length} onClick={store.redo} title="Ctrl+Y">წინ</button>
          <button disabled={running} aria-pressed={tool.k === 'wire'} onClick={() => { setMessage(''); setTool(tool.k === 'wire' ? { k: 'select' } : { k: 'wire', via: [] }); }} title="W">სადენი</button>
        </span>
        <span className="views" role="group" aria-label="ხედი">{(['top', 'angle'] as const).map((v) => <button key={v} aria-pressed={view === v} onClick={() => { setView(v); viewRef.current = v; scene.current?.view(v); }}>{v === 'top' ? 'ზემოდან' : '3D'}</button>)}</span>
        <span className="level"><button aria-expanded={menu} onClick={() => setMenu(!menu)}>დონე: {levels[level][0]} ▾</button>
          {menu && <div className="menu" role="menu">{(Object.keys(levels) as Level[]).map((k) => <button key={k} role="menuitemradio" aria-checked={k === level} onClick={() => { store.level(k); setMenu(false); }}><b>{levels[k][0]}</b><span>{levels[k][1]}</span></button>)}</div>}</span>
        <span className="edit files">
          <input className="title" aria-label="წრედის სახელი" value={project.title} maxLength={80} onChange={(e) => store.edit({ ...project, title: e.target.value }, false)} />
          <button disabled={running} onClick={() => { store.edit(emptyProject()); store.origin(); setSelected(undefined); }}>ახალი</button><button disabled={running} onClick={() => file.current!.click()}>გახსნა</button>
          <button onClick={() => save(`${fileName(project.title)}.json`, JSON.stringify(project, null, 2), 'application/json')}>შენახვა</button>{level !== 'child' && <button disabled={!project.parts.length} onClick={kicad}>KiCad</button>}
          <input ref={file} type="file" accept=".json,application/json" hidden onChange={(e) => { void open(e.target.files?.[0]); e.target.value = ''; }} />
        </span>
      </div>
      <aside className="palette" aria-label="კომპონენტები">
        {groups.map((g) => { const list = [...library.values()].filter((d) => d.group === g && (d.basic || level !== 'child')), open = group === g; return list.length > 0 && (
          <section key={g}><h2><button aria-expanded={open} onClick={() => { const n = open ? '' : g; setGroup(n); remember('wredebi.group', n); }}><i>{open ? '▾' : '▸'}</i>{g}<small>{list.length}</small></button></h2>
            {open && <div>{list.map((d) => (
              <button key={d.id} disabled={running} aria-pressed={tool.k === 'place' && tool.def === d.id} onPointerDown={(e) => pick(e, d.id)} onKeyDown={(e) => { if (e.key === 'Enter') { if (isSource(d.id)) addSource(d.id); else setTool({ k: 'place', def: d.id, rot: 0 }); } }}>
                {pics[d.id] && <img src={pics[d.id]} alt="" draggable={false} />}<span>{d.name}</span></button>))}</div>}</section>); })}
      </aside>
      <div className="stage" ref={host}>
        <div className="tip" ref={tip} hidden />
        <button className="edge l" aria-label={left ? 'კომპონენტების აკეცვა' : 'კომპონენტების გაშლა'} title={left ? 'კომპონენტების აკეცვა' : 'კომპონენტების გაშლა'} onClick={() => { setLeft(!left); remember('wredebi.left', left ? '0' : '1'); }}>{left ? '‹' : '›'}</button>
        <button className="edge r" aria-label={right ? 'მარჯვენა პანელის აკეცვა' : 'მარჯვენა პანელის გაშლა'} title={right ? 'მარჯვენა პანელის აკეცვა' : 'მარჯვენა პანელის გაშლა'} onClick={() => setRight(!right)}>{right ? '›' : '‹'}</button>
        <div className="float">
          {origin && <a className="button" href={`#reference/${origin.id}`}>← სტატიაში: {origin.title}</a>}
          {running && <select aria-label="სიმულაციის სიჩქარე" value={speed} onChange={(e) => setSpeed(+e.target.value)}>{speeds.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>}
          {tool.k === 'wire' && <span className="colors" role="group" aria-label="სადენის ფერი"><button aria-pressed={!color} onClick={() => setColor(undefined)}>ავტო</button>{wireColors.map((c) => <button key={c} aria-label={`ფერი ${c}`} aria-pressed={color === c} style={{ background: c }} onClick={() => setColor(c)} />)}</span>}
        </div>
        {broken3d && <p className="notice bad">ამ ბრაუზერში 3D გრაფიკა ვერ ჩაირთო. სცადეთ სხვა ბრაუზერი.</p>}
        {!broken3d && !project.parts.length && !project.jumpers.length && tool.k === 'select' && <p className="notice empty">დაფა ცარიელია. დაიწყეთ კვების ბლოკით: დააჭირეთ მას მარცხენა პანელში.</p>}
        {(status || guide || message) && <p className={`notice ${status || (message && !guide) ? (failure || shorted || snap?.stuck ? 'bad' : 'warnish') : ''}`} role="status">{status || message || guide}</p>}
      </div>
      <aside className="side">
        <Inspector part={part} jumper={jumper} reading={part && snap?.readings.get(part.uuid)} detail={snap?.detail?.uuid === selected ? snap?.detail : undefined} onStraighten={() => { let p = project; for (const pin of part ? Object.keys(part.via ?? {}) : [undefined]) p = withVia(p, selected!, pin, []); store.edit(p); }} running={running} broken={!!snap?.failures.some((f) => f.uuid === selected)} level={level} empty={!project.parts.length}
          onParams={(params) => setPart(part!.uuid, { params }, !running)} onControl={(control) => setPart(part!.uuid, { control }, false)} onRotate={turn} onRemove={() => remove(selected!)}
          onColor={(c) => store.edit({ ...project, jumpers: project.jumpers.map((j) => (j.uuid === selected ? { ...j, color: c } : j)) })} />
        <Instruments project={project} snap={snap} speed={speed} scopeAllowed={level !== 'child'} aim={tool.k === 'probe' ? tool.aim : undefined} setAim={(aim) => setTool(aim ? { k: 'probe', aim } : { k: 'select' })} edit={setInstruments} />
      </aside>
      <p className="phone-note">ტელეფონზე წრედის ნახვა და ჩართვა შეგიძლიათ. ასაწყობად გახსენით პლანშეტზე ან კომპიუტერზე.</p>
    </div>
  );
}
