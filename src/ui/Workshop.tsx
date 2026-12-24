import { newId } from '../model/uuid';
import { strToU8, zipSync } from 'fflate';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toKicad } from '../kicad/export';
import { defaultLeads, fits, holeOf, nearestHole, newJumper, occupied, placeAt, rotate, shift, wireColors, type Hole } from '../model/board';
import { defaults, defOf, eng, library } from '../model/library';
import type { Instrument, Jumper, Level, Part, Project } from '../model/types';
import { BoardScene, thumbnails } from '../three/scene';
import { Inspector } from './Inspector';
import { Instruments, type Aim } from './Instruments';
import { emptyProject, parseProject, store, useStore } from './store';
import { useSimulation } from './useSimulation';

type Tool = { k: 'select' } | { k: 'place'; def: string; rot: number } | { k: 'wire'; from?: string } | { k: 'probe'; aim: Aim };
type Drag =
  | { k: 'move'; id: string; grab: Hole; x: number; y: number; moved: boolean; next?: Part['board'] | Jumper }
  | { k: 'leg'; id: string; hole: string; next?: Part['board'] | Jumper }
  | { k: 'palette'; x: number; y: number };
const levels: Record<Level, [name: string, text: string]> = {
  child: ['ბავშვი', '8 ძირითადი კომპონენტი, მარტივი ახსნები, მხოლოდ მთავარი პარამეტრები და მულტიმეტრი.'],
  hobby: ['მოყვარული', 'ყველა კომპონენტი, დასაშვები ზღვრები და დატვირთვა, ოსცილოსკოპი, KiCad.'],
  pro: ['პროფესიონალი', 'დამატებით: მოდელის პარამეტრები (β, ESR, γ და სხვა), მათი წყარო და შეზღუდვები.'],
};
const remember = (k: string, v?: string) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch { /* არ არის აუცილებელი */ } return null; };
const groups = ['კვება', 'პასიური', 'ნახევარგამტარი', 'მართვა'];
const speeds: [number, string][] = [[1, 'რეალური დრო'], [0.1, '10-ჯერ ნელა'], [0.01, '100-ჯერ ნელა'], [0.001, '1000-ჯერ ნელა']];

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
  const [message, setMessage] = useState(''), [view, setView] = useState<'top' | 'angle'>('top'), [broken3d, setBroken3d] = useState(false), [color, setColor] = useState<string>();
  const [pics, setPics] = useState<Record<string, string>>({}), [group, setGroup] = useState(() => remember('wredebi.group') ?? 'კვება'), [left, setLeft] = useState(() => remember('wredebi.left') !== '0'), [right, setRight] = useState(true), [menu, setMenu] = useState(false);
  // მოვლენები რენდერს არ ელოდება: სწრაფი დაჭერისას ხელსაწყო და მონიშვნა მაშინვე უნდა განახლდეს
  const live = useRef({ tool, selected, running, color, get project() { return store.get().project; }, get hasSupply() { return store.get().project.parts.some((q) => q.def === 'supply'); } });
  live.current.running = running; live.current.color = color;
  const setTool = useCallback((t: Tool) => { live.current.tool = t; renderTool(t); }, []), setSelected = useCallback((id?: string) => { live.current.selected = id; renderSelected(id); }, []);
  const { snap, sim } = useSimulation(project, running, speed, scene);
  const part = project.parts.find((q) => q.uuid === selected), jumper = project.jumpers.find((q) => q.uuid === selected);
  const hasSupply = project.parts.some((q) => q.def === 'supply');

  const drag = useRef<Drag>(undefined), hold = useRef<string>(undefined);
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
      else if (code === 'KeyW') setTool({ k: 'wire' });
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
    const legged = (q: Part) => defOf(q.def).place.kind !== 'rigid';

    const down = (e: PointerEvent) => {
      if (e.target !== S()?.canvas || e.button !== 0 || !e.isPrimary) return;
      const { tool: t, project: p, selected: sel, running: run } = live.current, s = S()!;
      s.controls.enabled = true;
      const own = () => { s.controls.enabled = false; };
      const hole = s.holeAt(e.clientX, e.clientY);
      if (t.k === 'place') { own(); if (e.pointerType !== 'mouse') hover(e); return; }
      if (t.k === 'probe') { aimAt(t.aim, hole?.id, s.itemAt(e.clientX, e.clientY)) && own(); return; }
      if (t.k === 'wire') {
        if (!hole) return;
        own();
        if (!t.from) { if (free(hole.id)) setTool({ k: 'wire', from: hole.id }); else setMessage(`ხვრელი ${hole.id} დაკავებულია. აირჩიეთ სხვა იმავე ზოლში.`); }
        return;
      }
      const close = s.holeAt(e.clientX, e.clientY, 1)?.id;
      const item = p.parts.find((q) => q.uuid === sel) ?? p.jumpers.find((q) => q.uuid === sel) ?? p.jumpers.find((j) => j.from === close || j.to === close) ?? p.parts.find((q) => q.def === 'supply' && Object.values(q.board).flat().includes(close!));
      // მონიშნული სადენის ან ფეხებიანი კომპონენტის ბოლო ცალკე გადაიტანება
      if (!run && item && hole && (('from' in item && (item.from === hole.id || item.to === hole.id)) || ('def' in item && legged(item) && Object.values(item.board).flat().includes(hole.id)))) { own(); setSelected(item.uuid); drag.current = { k: 'leg', id: item.uuid, hole: hole.id }; return; }
      const id = s.itemAt(e.clientX, e.clientY);
      if (!id) { setSelected(undefined); return; }
      own(); setSelected(id);
      const q = p.parts.find((z) => z.uuid === id), control = q && defOf(q.def).control;
      if (run) {
        if (control?.kind === 'toggle') setPart(id, { control: (q!.control ?? control.default) ? 0 : 1 }, false);
        if (control?.kind === 'hold') { hold.current = id; setPart(id, { control: 1 }, false); }
        return;
      }
      const j = p.jumpers.find((z) => z.uuid === id), ids = q ? Object.values(q.board).flat() : [j!.from, j!.to];
      const near = s.holeAt(e.clientX, e.clientY, 30), grab = near && ids.map(holeOf).sort((a, b) => Math.hypot(a.x - near.x, a.z - near.z) - Math.hypot(b.x - near.x, b.z - near.z))[0];
      if (grab && q?.def !== 'supply') drag.current = { k: 'move', id, grab: near!, x: e.clientX, y: e.clientY, moved: false };
    };
    const hover = (e: PointerEvent) => {
      const s = S(); if (!s) return;
      const { tool: t, project: p, running: run, selected: sel } = live.current, d = drag.current, over = s.inside(e.clientX, e.clientY);
      const hole = over || d ? s.holeAt(e.clientX, e.clientY, t.k === 'place' ? 4 : 1.7) : undefined;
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
        if (hole && hole.id !== t.from) s.ghost({ uuid: 'ghost', from: t.from, to: hole.id, color: wireColor(t.from, hole.id) }, free(hole.id)); else s.ghost();
      }
      const item = p.parts.find((q) => q.uuid === sel), j = p.jumpers.find((q) => q.uuid === sel);
      const handles = run || d ? [] : j ? [j.from, j.to] : item && legged(item) ? Object.values(item.board).flat() : [];
      s.hint(over && !d && t.k !== 'place' ? hole?.id : undefined, handles);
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
      if (d) {
        s.ghost();
        if (d.next) { const p = store.get().project; if ('color' in d.next) { const n = d.next as Jumper; store.edit({ ...p, jumpers: p.jumpers.map((j) => (j.uuid === n.uuid ? n : j)) }); } else setPart(d.id, { board: d.next as Part['board'] }); }
        else if (d.k === 'leg' || d.moved) setMessage('იქ არ ეტევა: ხვრელი დაკავებულია ან ფეხები ვერ სწვდება.');
        return;
      }
      if (e.target !== s.canvas || e.button !== 0) return;
      if (t.k === 'place') { place(e.clientX, e.clientY); return; }
      if (t.k === 'wire' && t.from) {
        const hole = s.holeAt(e.clientX, e.clientY);
        if (!hole || hole.id === t.from) return;
        if (!free(hole.id)) return setMessage(`ხვრელი ${hole.id} დაკავებულია. აირჩიეთ სხვა იმავე ზოლში.`);
        const p = store.get().project; store.edit({ ...p, jumpers: [...p.jumpers, newJumper(t.from, hole.id, wireColor(t.from, hole.id))] });
        setTool({ k: 'wire' }); s.ghost(); setMessage('');
      }
    };
    const cancel = () => { if (hold.current) setPart(hold.current, { control: 0 }, false); hold.current = undefined; if (drag.current?.k === 'palette') setTool({ k: 'select' }); drag.current = undefined; if (S()) { S()!.ghost(); S()!.controls.enabled = true; } };
    el.addEventListener('pointerdown', down, true); addEventListener('pointermove', hover); addEventListener('pointerup', upEvent); addEventListener('pointercancel', cancel); addEventListener('blur', cancel);
    return () => { el.removeEventListener('pointerdown', down, true); removeEventListener('pointermove', hover); removeEventListener('pointerup', upEvent); removeEventListener('pointercancel', cancel); removeEventListener('blur', cancel); };
  }, [setPart, setInstruments, sim]);

  /** კვების ბლოკი დაფის გვერდით დგება, სადენები კი თავისუფალ კვების ზოლებში ჯდება. */
  const addSupply = () => {
    const p = store.get().project, board = defaultLeads(p), d = defOf('supply');
    if (!board) return setMessage('კვების ზოლებში თავისუფალი ხვრელი აღარ არის.');
    const uuid = newId(); store.edit({ ...p, parts: [...p.parts, { uuid, ref: nextRef(p, d.refPrefix), def: d.id, params: defaults(d), board }] });
    setTool({ k: 'select' }); setSelected(uuid); setMessage('კვების ბლოკი მიერთებულია. სადენის ბოლო სხვა ხვრელში გადაიტანეთ, თუ გჭირდებათ.');
  };
  const pick = (e: React.PointerEvent, def: string) => {
    if (e.button !== 0) return;
    (e.target as HTMLElement).releasePointerCapture?.(e.pointerId);
    drag.current = { k: 'palette', x: e.clientX, y: e.clientY };
    if (defOf(def).place.kind === 'leads') { drag.current = undefined; return addSupply(); }
    setSelected(undefined); setMessage(''); setTool({ k: 'place', def, rot: 0 });
  };
  const open = async (f?: File) => { if (!f) return; try { if (f.size > 2e6) throw new Error('ფაილი ძალიან დიდია.'); store.edit(parseProject(await f.text())); store.origin(); setSelected(undefined); setMessage(''); } catch (e) { setMessage((e as Error).message); } };
  const kicad = () => {
    const files = toKicad(project, 'circuit');
    save('circuit-kicad.zip', zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [`circuit/${k}`, strToU8(v)]))) as BlobPart, 'application/zip');
    setMessage('KiCad-ის პროექტი ჩამოიტვირთა. ამოიღეთ საქაღალდე ZIP-იდან და გახსენით circuit.kicad_pro.');
  };
  const failure = snap?.failures.at(-1), supply = project.parts.find((q) => q.def === 'supply'), out = supply && snap?.readings.get(supply.uuid);
  const shorted = !!snap?.limiting && !!out && out.v['+'] - out.v['-'] < Math.min(0.3, supply.params.voltage * 0.1);
  const status = snap?.stuck ? 'ამ წრედის გამოთვლა ვერ მოხერხდა. გააჩერეთ, შეამოწმეთ მნიშვნელობები და სცადეთ თავიდან.'
    : shorted ? `მოკლე ჩართვა! კვების ბლოკი დენს ${eng(supply!.params.current, 'A')}-ზე ზღუდავს და ძაბვა თითქმის ნულამდე დაეცა. შეამოწმეთ, პლიუსი და მინუსი პირდაპირ ხომ არ არის შეერთებული.`
    : failure ? `${failure.ref} დაზიანდა. ${failure.label}: ${eng(failure.value, failure.unit)}, დასაშვებია ${eng(failure.max, failure.unit)}. ${failure.fix}`
    : snap?.warnings[0] ? `${snap.warnings[0].ref} გადატვირთულია. ${snap.warnings[0].label}: ${eng(snap.warnings[0].value, snap.warnings[0].unit)}, დასაშვებია ${eng(snap.warnings[0].max, snap.warnings[0].unit)}.` : snap?.limiting ? `კვების ბლოკი დენს ${eng(supply!.params.current, 'A')}-ზე ზღუდავს (CC), ამიტომ ძაბვა დაყენებულზე დაბალია.` : '';
  const guide = tool.k === 'place' ? 'დააჭირეთ ხვრელს, სადაც პირველი ფეხი უნდა ჩაჯდეს. R აბრუნებს, Esc აუქმებს.' : tool.k === 'wire' ? (tool.from ? `სადენი იწყება ხვრელიდან ${tool.from}. დააჭირეთ მეორე ხვრელს.` : 'დააჭირეთ ხვრელს, საიდანაც სადენი იწყება.')
    : tool.k === 'probe' ? (tool.aim.side === 'clamp' ? 'დააჭირეთ კომპონენტს, რომლის დენიც გაინტერესებთ.' : `დააჭირეთ ხვრელს, სადაც ${tool.aim.side === 'red' ? 'წითელი' : 'შავი'} შუპი უნდა შეეხოს.`) : '';

  return (
    <div className={`workshop${running ? ' running' : ''}${left ? '' : ' noleft'}${right ? '' : ' noright'}`}>
      <div className="toolbar">
        <button className="primary run" onClick={() => { if (!running && !hasSupply) return setMessage('ჯერ დაამატეთ კვების ბლოკი: მის გარეშე წრედში დენი არ გაივლის.'); setRunning(!running); }} aria-pressed={running}>{running ? '■ გაჩერება' : '▶ ჩართვა'}</button>
        <span className="edit">
          <button disabled={running || !past.length} onClick={store.undo} title="Ctrl+Z">უკან</button><button disabled={running || !future.length} onClick={store.redo} title="Ctrl+Y">წინ</button>
          <button disabled={running} aria-pressed={tool.k === 'wire'} onClick={() => setTool(tool.k === 'wire' ? { k: 'select' } : { k: 'wire' })} title="W">სადენი</button>
        </span>
        <span className="views" role="group" aria-label="ხედი">{(['top', 'angle'] as const).map((v) => <button key={v} aria-pressed={view === v} onClick={() => { setView(v); scene.current?.view(v); }}>{v === 'top' ? 'ზემოდან' : '3D'}</button>)}</span>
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
              <button key={d.id} disabled={running || (d.id === 'supply' && hasSupply)} aria-pressed={tool.k === 'place' && tool.def === d.id} onPointerDown={(e) => pick(e, d.id)} onKeyDown={(e) => { if (e.key === 'Enter') { if (d.id === 'supply') addSupply(); else setTool({ k: 'place', def: d.id, rot: 0 }); } }}>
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
        <Inspector part={part} jumper={jumper} reading={part && snap?.readings.get(part.uuid)} running={running} broken={!!snap?.failures.some((f) => f.uuid === selected)} level={level} empty={!project.parts.length}
          onParams={(params) => setPart(part!.uuid, { params }, !running)} onControl={(control) => setPart(part!.uuid, { control }, false)} onRotate={turn} onRemove={() => remove(selected!)}
          onColor={(c) => store.edit({ ...project, jumpers: project.jumpers.map((j) => (j.uuid === selected ? { ...j, color: c } : j)) })} />
        <Instruments project={project} snap={snap} speed={speed} scopeAllowed={level !== 'child'} aim={tool.k === 'probe' ? tool.aim : undefined} setAim={(aim) => setTool(aim ? { k: 'probe', aim } : { k: 'select' })} edit={setInstruments} />
      </aside>
      <p className="phone-note">ტელეფონზე წრედის ნახვა და ჩართვა შეგიძლიათ. ასაწყობად გახსენით პლანშეტზე ან კომპიუტერზე.</p>
    </div>
  );
}
