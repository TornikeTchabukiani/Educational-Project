import { segmentCurrents, shine } from '../model/segments';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type RefObject } from 'react';
import type { Runner } from '../engine/runner';
import { connections, loosePins, pinAt, sheetView, spot, spotAt } from '../model/connect';
import { at as pointAt, dots, inside, same, type Placed, type XY } from '../model/geometry';
import { defaults, defOf, eng } from '../model/library';
import { addWire, anchors, bounds, boxOf, elbow, insertInline, segments, sheetOf, shiftItems } from '../model/sheet';
import type { Meter, Part, Project } from '../model/types';
import { newId } from '../model/uuid';
import { channelColors } from '../three/scene';
import { leadColors } from '../three/pod';
import { display } from './Instruments';
import { store } from './store';
import { GroundArt, MeterArt, PartArt, path, U } from './Symbols';
import { clipOf, isEmpty, nextRef, paste } from '../model/copy';
import { doubling, type Tool } from './tools';
import type { Snapshot } from './useSimulation';

export interface SheetHandle { fit(): void; drop(x: number, y: number): boolean; over(x: number, y: number): boolean }
interface Props {
  project: Project; tool: Tool; setTool(t: Tool): void; chosen: string[]; choose(ids: string[]): void;
  running: boolean; active: boolean; snap?: Snapshot; sim: RefObject<Runner | undefined>; level: string;
  onActivate(): void; /** მარჯვენა ღილაკი დასმამდე აბრუნებს. */ onTurn(): void; say(text: string): void; setControl(id: string, v: number): void; aimAt(at: string | undefined, item?: string): void; onTrace(expr: string): void;
  /** კვანძების ძაბვები .op ანალიზის შემდეგ. */ tags?: Map<string, string>; showNets: boolean; handle: RefObject<SheetHandle | undefined>;
}
interface View { x: number; y: number; k: number }
type Drag =
  | { k: 'pan'; x: number; y: number; from: View }
  | { k: 'move'; at: XY; ids: string[]; moved: boolean; x: number; y: number; /** Ctrl დაჭერილია: საწყისი ადგილზე რჩება და ასლი გადააქვთ. */ copy?: boolean }
  | { k: 'box'; at: XY }
  /** სადენი ფეხიდან გაწევით იწყება. */
  | { k: 'pull'; from: XY; x: number; y: number; pick?: string };

const snapTo = (q: XY): XY => [Math.round(q[0]), Math.round(q[1])];

export function Sheet(props: Props) {
  const { project, tool, chosen, running, active, snap, showNets, tags } = props;
  const host = useRef<HTMLDivElement>(null), [view, setView] = useState<View>({ x: 40, y: 40, k: 1 }), viewRef = useRef(view), tip = useRef<HTMLDivElement>(null);
  const [cursor, setCursor] = useState<XY>(), [pts, setPts] = useState<XY[]>([]), [preview, setPreview] = useState<Project>(), [frame, setFrame] = useState<[XY, XY]>(), [hot, setHot] = useState<XY>();
  const live = useRef(props); live.current = props;
  const look = useCallback((v: View) => { viewRef.current = v; setView(v); }, []);
  const ptsRef = useRef<XY[]>([]), wirePts = useCallback((p: XY[]) => { ptsRef.current = p; setPts(p); }, []);
  const shown = preview ?? project, sheet = sheetOf(shown), v = useMemo(() => sheetView(shown), [shown]), con = useMemo(() => connections(v), [v]);
  const pins = useMemo(() => anchors(shown), [shown]), loose = useMemo(() => loosePins(shown), [shown]), joints = useMemo(() => dots(pins, sheet.wires.map((w) => [w.from, w.to])), [pins, sheet]);

  const toGrid = (x: number, y: number): XY => { const b = host.current!.getBoundingClientRect(), q = viewRef.current; return [(x - b.left - q.x) / (U * q.k), (y - b.top - q.y) / (U * q.k)]; };
  const over = (x: number, y: number) => { const b = host.current?.getBoundingClientRect(); return !!b && b.width > 0 && x >= b.left && x <= b.right && y >= b.top && y <= b.bottom && !!host.current!.contains(document.elementFromPoint(x, y)); };
  const fit = useCallback(() => {
    const el = host.current; if (!el?.clientWidth) return;
    const b = bounds(live.current.project); if (!b) return look({ x: 60, y: 70, k: 1 });
    const w = (b[2] - b[0] + 8) * U, h = (b[3] - b[1] + 5) * U, k = Math.max(0.3, Math.min(1.4, el.clientWidth / w, (el.clientHeight - 70) / h));
    look({ k, x: el.clientWidth / 2 - ((b[0] + b[2]) / 2 + 0.8) * U * k, y: 20 + el.clientHeight / 2 - ((b[1] + b[3]) / 2) * U * k });
  }, [look]);

  /** სადენის დასასრული: ფეხი, სადენი, მიწა ან სახელი. */
  const joins = (p: Project, q: XY) => anchors(p).some((a) => same(a, q)) || sheetOf(p).wires.some((w) => inside(w.from, w.to, q));
  /** ფეხიდან სადენი მისი მიმართულებით გამოდის, რომ სიმბოლოს არ გადაკვეთოს. */
  const lead = (p: Project, a: XY, b: XY): 'h' | 'v' => {
    for (const q of p.parts) if (q.sch) for (const d of defOf(q.def).pins) if (same(pinAt(q, d.id), a)) { const near = q.sch, dx = a[0] - near.x, dy = a[1] - near.y; const h = Math.abs(dx) > Math.abs(dy); if (h ? (b[0] - a[0]) * dx > 0 : (b[1] - a[1]) * dy > 0) return h ? 'h' : 'v'; return h ? 'v' : 'h'; }
    return Math.abs(b[0] - a[0]) >= Math.abs(b[1] - a[1]) ? 'h' : 'v';
  };
  const route = (p: Project, list: XY[], end: XY): XY[] => {
    if (!list.length) return []; const a = list[list.length - 1], prev = list[list.length - 2];
    return [...list.slice(0, -1), ...elbow(a, end, prev ? (prev[1] === a[1] ? 'v' : 'h') : lead(p, a, end))];
  };
  const finishWire = useCallback((list: XY[]) => { wirePts([]); if (segments(list).length) store.edit(addWire(store.get().project, list)); }, [wirePts]);

  const hit = (q: XY, touch = false): string | undefined => {
    const p = live.current.project, s = sheetOf(p), r = touch ? 0.6 : 0.32;
    const g = s.grounds.find((o) => { const c = pointAt({ x: o.x, y: o.y, rot: o.rot ?? 0 }, 0, -1.5); return Math.hypot(c[0] - q[0], c[1] - q[1]) < 0.7; }) ?? s.labels.find((o) => q[0] > o.x - 0.4 && q[0] < o.x + 0.5 + o.text.length * 0.62 && q[1] > o.y - 1.1 && q[1] < o.y + 0.2); if (g) return g.uuid;
    const box = (o: { sch?: Placed; def?: string }) => { const b = boxOf(o); return q[0] >= b[0] && q[0] <= b[2] && q[1] >= b[1] && q[1] <= b[3]; };
    const m = p.instruments.find((o) => o.kind === 'meter' && o.sch && box({ sch: o.sch })) ?? p.parts.find((o) => o.sch && box(o)); if (m) return m.uuid;
    return s.wires.map((w) => { const h = w.from[1] === w.to[1], a = h ? 0 : 1, lo = Math.min(w.from[a], w.to[a]), hi = Math.max(w.from[a], w.to[a]), t = Math.max(lo, Math.min(hi, q[a])); return { id: w.uuid, d: Math.hypot(q[a] - t, q[1 - a] - w.from[1 - a]) }; }).filter((w) => w.d < r).sort((a, b) => a.d - b.d)[0]?.id;
  };
  const pinNear = (q: XY, r = 0.42) => anchors(live.current.project).find((a) => Math.hypot(a[0] - q[0], a[1] - q[1]) < r);
  /** უახლოესი წერტილი სადენზე ან ფეხზე: შუპისა და გრაფიკისთვის. */
  const netPoint = (q: XY): XY | undefined => {
    const pin = pinNear(q, 0.6); if (pin) return pin;
    const s = snapTo(q); if (sheetOf(live.current.project).wires.some((w) => inside(w.from, w.to, s)) && Math.hypot(s[0] - q[0], s[1] - q[1]) < 0.75) return s;
    const id = hit(q), w = sheetOf(live.current.project).wires.find((x) => x.uuid === id); return w && snapTo(w.from[1] === w.to[1] ? [Math.max(Math.min(w.from[0], w.to[0]), Math.min(Math.max(w.from[0], w.to[0]), q[0])), w.from[1]] : [w.from[0], Math.max(Math.min(w.from[1], w.to[1]), Math.min(Math.max(w.from[1], w.to[1]), q[1]))]);
  };

  /** სიმბოლოს, მიწის, სახელის ან ხელსაწყოს დადება. */
  const put = (at: XY): boolean => {
    const { tool: t, setTool, choose, say } = live.current, p = store.get().project, [x, y] = at, s = sheetOf(p);
    if (t.k === 'place') {
      const sch: Placed = { x, y, rot: t.rot, ...(t.mirror ? { mirror: true } : {}) };
      if (t.id) { store.edit({ ...p, schematic: s, parts: p.parts.map((q) => (q.uuid === t.id ? { ...q, sch } : q)) }); choose([t.id]); store.edit(insertInline(store.get().project, t.id), false); }
      else { const d = defOf(t.def), uuid = newId(); store.edit(insertInline({ ...p, schematic: s, parts: [...p.parts, { uuid, ref: nextRef(p, d.refPrefix), def: d.id, params: defaults(d), ...t.like, board: {}, sch } as Part] }, uuid)); choose([uuid]); }
    } else if (t.k === 'meter') {
      const sch: Placed = { x, y, rot: t.rot }, id = t.id ?? newId();
      store.edit({ ...p, schematic: s, instruments: t.id ? p.instruments.map((q) => (q.uuid === t.id && q.kind === 'meter' ? { ...q, sch } : q)) : [...p.instruments, { kind: 'meter', uuid: id, mode: 'V', sch }] }); choose([id]);
    } else if (t.k === 'ground') store.edit({ ...p, schematic: { ...s, grounds: [...s.grounds, { uuid: newId(), x, y, ...(t.rot ? { rot: t.rot } : {}) }] } });
    else if (t.k === 'label') { const uuid = newId(); let n = 1; while (s.labels.some((l) => l.text === `OUT${n > 1 ? n : ''}`)) n++; store.edit({ ...p, schematic: { ...s, labels: [...s.labels, { uuid, x, y, text: `OUT${n > 1 ? n : ''}` }] } }); choose([uuid]); }
    else return false;
    setTool({ k: 'select' }); say(''); return true;
  };
  props.handle.current = { fit, over, drop: (x, y) => over(x, y) && put(snapTo(toGrid(x, y))) };

  useLayoutEffect(() => { fit(); }, [fit, project.uuid]);
  useEffect(() => { const ro = new ResizeObserver(() => { const el = host.current, was = sizes.current; if (!el) return; sizes.current = [el.clientWidth, el.clientHeight]; if (!was || !was[0] || Math.abs(was[0] - el.clientWidth) > 40 || Math.abs(was[1] - el.clientHeight) > 40) fit(); }); ro.observe(host.current!); return () => ro.disconnect(); }, [fit]);
  const sizes = useRef<[number, number]>(undefined);
  useEffect(() => { if (tool.k !== 'wire') wirePts([]); }, [tool.k, wirePts]);
  useEffect(() => {
    const el = host.current!; let drag: Drag | undefined, held: string | undefined; const touch = new Map<number, XY>(); let pinch: { d: number; mid: XY; from: View } | undefined;
    const zoom = (x: number, y: number, k: number, from = viewRef.current) => { const b = el.getBoundingClientRect(), n = Math.max(0.25, Math.min(4, k)), px = x - b.left, py = y - b.top; look({ k: n, x: px - ((px - from.x) / from.k) * n, y: py - ((py - from.y) / from.k) * n }); };
    const wheel = (e: WheelEvent) => { e.preventDefault(); zoom(e.clientX, e.clientY, viewRef.current.k * Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : 0.0016))); };
    const down = (e: PointerEvent) => {
      if ((e.target as Element).closest('button, select, a, input')) return;
      const c = live.current; c.onActivate(); (document.activeElement as HTMLElement | null)?.blur?.();
      touch.set(e.pointerId, [e.clientX, e.clientY]);
      if (touch.size === 2) { const [a, b] = [...touch.values()]; pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], from: viewRef.current }; drag = undefined; setPreview(undefined); setFrame(undefined); return; }
      const g = toGrid(e.clientX, e.clientY), finger = e.pointerType !== 'mouse', pan = () => { drag = { k: 'pan', x: e.clientX, y: e.clientY, from: viewRef.current }; };
      if (e.button === 1) { e.preventDefault(); return pan(); }
      if (e.button === 2 && (c.tool.k === 'place' || c.tool.k === 'meter' || c.tool.k === 'ground')) { c.onTurn(); return; }
      if (e.button === 2) { if (c.tool.k === 'wire' && ptsRef.current.length) finishWire(ptsRef.current); else c.setTool({ k: 'select' }); return; }
      if (e.button !== 0) return;
      if (finger) move(e);
      const id = hit(g, finger), part = c.project.parts.find((q) => q.uuid === id && q.sch);
      if (c.tool.k === 'probe') { const at = netPoint(g); c.aimAt(at && spot(at), part?.uuid); return; }
      if (c.tool.k === 'trace') {
        const p = sheetView(c.project), k = connections(p), at = pinNear(g, 0.5) ?? (part ? undefined : netPoint(g));
        if (at) c.onTrace(`V(${k.netOfHole(spot(at))})`); else if (part) c.onTrace(`I(${part.ref})`);
        else { const m = p.instruments.filter((q): q is Meter => q.kind === 'meter').findIndex((q) => q.uuid === id), q = p.instruments.filter((x): x is Meter => x.kind === 'meter')[m]; if (q?.mode[0] === 'A') c.onTrace(`I(A${m + 1})`); else pan(); }
        return;
      }
      if (c.tool.k === 'place' || c.tool.k === 'meter' || c.tool.k === 'ground' || c.tool.k === 'label') return;
      if (c.tool.k === 'wire') { const at = pinNear(g, 0.6) ?? snapTo(g); if (!ptsRef.current.length) { wirePts([at]); drag = { k: 'pull', from: at, x: e.clientX, y: e.clientY }; } return; }
      if (c.running) {
        const q = part && defOf(part.def).control;
        c.choose(id ? [id] : []);
        if (part && q?.kind === 'toggle') c.setControl(part.uuid, (part.control ?? q.default) ? 0 : 1); else if (part && q?.kind === 'hold') { held = part.uuid; c.setControl(part.uuid, 1); } else if (!id) pan();
        return;
      }
      const pin = pinNear(g, finger ? 0.7 : 0.42);
      if (pin) { drag = { k: 'pull', from: pin, x: e.clientX, y: e.clientY, pick: id }; return; }
      if (!id) { if (e.shiftKey) { drag = { k: 'box', at: g }; return; } c.choose([]); return pan(); }
      const ids = e.shiftKey ? (c.chosen.includes(id) ? c.chosen.filter((x) => x !== id) : [...c.chosen, id]) : c.chosen.includes(id) ? c.chosen : [id];
      c.choose(ids); drag = { k: 'move', at: g, ids, moved: false, x: e.clientX, y: e.clientY };
    };
    const move = (e: PointerEvent) => {
      const c = live.current;
      if (touch.has(e.pointerId)) touch.set(e.pointerId, [e.clientX, e.clientY]);
      if (pinch && touch.size === 2) { const [a, b] = [...touch.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m: XY = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; const f = { ...pinch.from, x: pinch.from.x + m[0] - pinch.mid[0], y: pinch.from.y + m[1] - pinch.mid[1] }; zoom(m[0], m[1], (pinch.from.k * d) / pinch.d, f); return; }
      const inPane = over(e.clientX, e.clientY), g = toGrid(e.clientX, e.clientY);
      if (!inPane && !drag) { setCursor(undefined); setHot(undefined); tip.current!.hidden = true; return; }
      setCursor(snapTo(g));
      if (drag?.k === 'pan') { look({ ...drag.from, x: drag.from.x + e.clientX - drag.x, y: drag.from.y + e.clientY - drag.y }); return; }
      if (drag?.k === 'box') { setFrame([drag.at, g]); return; }
      if (drag?.k === 'pull') { if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 7 && !ptsRef.current.length) wirePts([drag.from]); setHot(ptsRef.current.length ? pinNear(g, 0.6) : drag.from); return; }
      if (drag?.k === 'move') { const d = snapTo([g[0] - drag.at[0], g[1] - drag.at[1]]); if (drag.moved || d[0] || d[1]) { drag.moved = true; drag.copy = doubling(e); setPreview(drag.copy ? paste(c.project, clipOf(c.project, new Set(drag.ids)), d[0], d[1]).project : shiftItems(c.project, new Set(drag.ids), d[0], d[1])); } return; }
      const near = c.tool.k === 'select' || c.tool.k === 'wire' || c.tool.k === 'label' || c.tool.k === 'ground' ? pinNear(g, 0.5) : c.tool.k === 'probe' || c.tool.k === 'trace' ? netPoint(g) : undefined; setHot(near && !(c.running && c.tool.k === 'select') ? near : undefined);
      // მინიშნება კურსორთან
      const label = tip.current!; let text = '';
      if (e.pointerType === 'mouse' && c.tool.k !== 'place' && c.tool.k !== 'meter') {
        const id = hit(g), part = c.project.parts.find((q) => q.uuid === id), at = netPoint(g);
        if (part && !(near && c.running)) text = `${part.ref} · ${part.def === 'led' ? defOf(part.def).name : defOf(part.def).valueText(part.params)}`;
        else if (at) { const name = connections(sheetView(c.project)).netOfHole(spot(at)), u = c.running && c.active && c.sim.current ? eng(c.sim.current.holeVoltage(spot(at)), 'V') : ''; text = [c.level !== 'child' && !name.startsWith('H') ? name : '', u].filter(Boolean).join(' · '); }
      }
      label.textContent = text; label.hidden = !text; if (text) { const b = el.getBoundingClientRect(); label.style.transform = `translate(${e.clientX - b.left + 14}px, ${e.clientY - b.top + 16}px)`; }
    };
    const up = (e: PointerEvent) => {
      const c = live.current, mine = touch.delete(e.pointerId);
      if (held) { c.setControl(held, 0); held = undefined; }
      if (pinch) { if (!touch.size) pinch = undefined; drag = undefined; return; }
      const d = drag; drag = undefined; if (!mine || e.button > 0) return;
      const g = toGrid(e.clientX, e.clientY), at = pinNear(g, 0.6) ?? snapTo(g), t = c.tool.k;
      if (d?.k === 'move') { setPreview(undefined); if (d.moved) { const s = snapTo([g[0] - d.at[0], g[1] - d.at[1]]); if (doubling(e)) { const clip = clipOf(c.project, new Set(d.ids)); if (isEmpty(clip)) { c.say('ხელსაწყო არ კოპირდება. ახალი ხელსაწყო მარჯვენა პანელიდან დაამატეთ.'); return; } if (s[0] || s[1]) { const n = paste(c.project, clip, s[0], s[1]); store.edit(n.ids.length === 1 ? insertInline(n.project, n.ids[0]) : n.project); c.choose(n.ids); } return; } const free = d.ids.length === 1 && loosePins(c.project).length, n = shiftItems(c.project, new Set(d.ids), s[0], s[1]), own = c.project.parts.find((q) => q.uuid === d.ids[0]), alone = free && (own ? defOf(own.def).pins.every((q) => loosePins(c.project).some((a) => same(a, pinAt(own, q.id)))) : false); store.edit(alone ? insertInline(n, d.ids[0]) : n); } return; }
      if (d?.k === 'box') {
        const [x0, x1] = [Math.min(d.at[0], g[0]), Math.max(d.at[0], g[0])], [y0, y1] = [Math.min(d.at[1], g[1]), Math.max(d.at[1], g[1])], isIn = (q: XY) => q[0] >= x0 && q[0] <= x1 && q[1] >= y0 && q[1] <= y1, s = sheetOf(c.project); setFrame(undefined);
        c.choose([...c.project.parts.filter((q) => q.sch && isIn([q.sch.x, q.sch.y])), ...c.project.instruments.filter((q) => q.kind === 'meter' && q.sch && isIn([q.sch.x, q.sch.y])), ...s.wires.filter((w) => isIn(w.from) && isIn(w.to)), ...[...s.grounds, ...s.labels].filter((q) => isIn([q.x, q.y]))].map((q) => q.uuid)); return;
      }
      const list = ptsRef.current;
      if (d?.k === 'pull') {
        // გაწევით გავლებული სადენი მაშინვე სრულდება; უბრალო დაჭერა მხოლოდ იწყებს
        if (list.length && !same(at, d.from)) finishWire(route(c.project, list, at)); else if (t !== 'wire') { wirePts([]); if (d.pick) c.choose([d.pick]); }
        return;
      }
      if (t === 'wire' && list.length) { if (same(at, list[list.length - 1])) { finishWire(list); return; } const next = route(c.project, list, at); if (joins(c.project, at)) finishWire(next); else wirePts(next); return; }
      if (!d && over(e.clientX, e.clientY)) put(t === 'place' || t === 'meter' ? snapTo(g) : at);
    };
    const cancel = (e?: Event) => { if (e instanceof PointerEvent) touch.delete(e.pointerId); else touch.clear(); pinch = undefined; drag = undefined; setPreview(undefined); setFrame(undefined); if (held) live.current.setControl(held, 0); held = undefined; };
    const key = (e: KeyboardEvent) => { if ((e.code === 'Escape' || e.code === 'Enter') && ptsRef.current.length) { e.stopImmediatePropagation(); if (e.code === 'Enter' || ptsRef.current.length > 1) finishWire(ptsRef.current); else wirePts([]); } };
    const menu = (e: Event) => e.preventDefault();
    el.addEventListener('wheel', wheel, { passive: false }); el.addEventListener('pointerdown', down); el.addEventListener('contextmenu', menu); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', cancel); addEventListener('blur', cancel); addEventListener('keydown', key, true);
    return () => { el.removeEventListener('wheel', wheel); el.removeEventListener('pointerdown', down); el.removeEventListener('contextmenu', menu); removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', cancel); removeEventListener('blur', cancel); removeEventListener('keydown', key, true); };
  }, [look, finishWire, wirePts]);

  const meters = v.instruments.filter((q): q is Meter => q.kind === 'meter'), picked = new Set(chosen), now = active ? snap : undefined;
  const ghost = cursor && !running && (tool.k === 'place' || tool.k === 'meter' || tool.k === 'ground' || tool.k === 'label') ? cursor : undefined;
  const line = tool.k === 'wire' || pts.length ? (pts.length && cursor ? route(project, pts, hot ?? cursor) : pts) : [];
  /** კვანძის სახელის ან ძაბვის ადგილი: ყველაზე გრძელი სადენის შუა. */
  const names = useMemo(() => {
    if (!showNets && !tags?.size) return []; const best = new Map<string, { at: XY; len: number }>(), own = new Set(sheet.labels.map((l) => con.netOfHole(spot([l.x, l.y]))));
    for (const w of sheet.wires) { const n = con.netOfHole(spot(w.from)), len = Math.abs(w.from[0] - w.to[0]) * 1.5 + Math.abs(w.from[1] - w.to[1]); if (len > (best.get(n)?.len ?? 0)) best.set(n, { at: [(w.from[0] + w.to[0]) / 2, (w.from[1] + w.to[1]) / 2], len }); }
    return [...best].map(([n, b]) => ({ n, at: b.at, text: [n, tags?.get(n)].filter(Boolean).join(' = ') })).filter((q) => !own.has(q.n));
  }, [showNets, tags, sheet, con]);
  const probes = v.instruments.flatMap((q) => (q.kind === 'spectrum' || q.kind === 'lcr' ? ([[q.red, '+'], [q.black, '−']] as const).flatMap(([at, t]) => (at ? [{ at: spotAt(at), t: `${q.kind === 'lcr' ? 'LC' : 'Sp'}${t}`, c: channelColors[2] }] : [])) : q.kind === 'logic' ? [...q.channels.map((c, i) => ({ at: c.red, t: `D${i}`, c: leadColors[i] })), { at: q.black, t: 'GND', c: '#c3cbc7' }].flatMap((x) => (x.at ? [{ ...x, at: spotAt(x.at) }] : [])) : q.kind === 'scope' ? q.channels.flatMap((c, i) => (c.source === 'V' ? [[c.red, `${i + 1}+`], [c.black, `${i + 1}−`]] : [[project.parts.find((x) => x.uuid === c.part)?.sch && spot([project.parts.find((x) => x.uuid === c.part)!.sch!.x, project.parts.find((x) => x.uuid === c.part)!.sch!.y]), `${i + 1}A`]]).filter(([at]) => at).map(([at, t]) => ({ at: spotAt(at as string), t: t as string, c: channelColors[i] }))) : []));
  const T = `translate(${view.x} ${view.y}) scale(${view.k})`, grid = U * view.k;
  return (
    <div className={`sheet${tool.k !== 'select' ? ' aiming' : ''}`} ref={host}>
      <svg width="100%" height="100%" aria-label="სქემის რედაქტორი">
        <defs><pattern id="sheetgrid" width={grid} height={grid} patternUnits="userSpaceOnUse" x={view.x - grid / 2} y={view.y - grid / 2}><circle cx={grid / 2} cy={grid / 2} r={Math.max(0.7, view.k * 0.9)} /></pattern></defs>
        {view.k > 0.45 && <rect width="100%" height="100%" style={{ fill: 'url(#sheetgrid)', stroke: 'none' }} />}
        <g transform={T}>
          {sheet.wires.map((w) => <path key={w.uuid} d={path([w.from, w.to])} className={`wire${picked.has(w.uuid) ? ' picked' : ''}`} />)}
          {joints.map((q) => <circle key={q.join()} cx={q[0] * U} cy={q[1] * U} r="4" className="joint" />)}
          {v.parts.map((q) => {
            const c = defOf(q.def).control, on = q.def === 'relay' ? !!now && !!props.sim.current?.relay(q.uuid) : !!c && c.kind !== 'slider' && !!(q.control ?? c.default), r = now?.readings.get(q.uuid), glow = q.def === 'led' && r ? Math.min(1, Math.sqrt(Math.max(0, r.i.A) / q.params.iMax)) : 0, dead = now?.failures.some((f) => f.uuid === q.uuid), [x0, y0, x1, y1] = boxOf(q);
            return <g key={q.uuid} className={`${picked.has(q.uuid) ? 'picked' : ''}${dead ? ' dead' : ''}`}>
              {picked.has(q.uuid) && <rect x={x0 * U} y={y0 * U} width={(x1 - x0) * U} height={(y1 - y0) * U} rx="5" className="halo" />}
              {glow > 0.02 && <circle cx={q.sch!.x * U} cy={q.sch!.y * U} r={U * (1.1 + glow)} className="glow" style={{ opacity: glow * 0.8 }} />}
              <PartArt part={q} sch={q.sch!} on={on} lit={q.def === 'sevenseg' && r ? segmentCurrents(r, !!q.params.type).map((x) => shine(x, q.params.iMax)) : q.def === 'digit4' && now?.faces.get(q.uuid) || undefined} />{dead && <path d={`${path([[q.sch!.x - 1, q.sch!.y - 1], [q.sch!.x + 1, q.sch!.y + 1]])}${path([[q.sch!.x + 1, q.sch!.y - 1], [q.sch!.x - 1, q.sch!.y + 1]])}`} className="cross" />}
            </g>;
          })}
          {meters.map((m, i) => { const [x0, y0, x1, y1] = boxOf({ sch: m.sch }); return <g key={m.uuid}>{picked.has(m.uuid) && <rect x={x0 * U} y={y0 * U} width={(x1 - x0) * U} height={(y1 - y0) * U} rx="5" className="halo" />}<MeterArt mode={m.mode} sch={m.sch!} no={meters.length > 1 ? i + 1 : undefined} reading={now || (m.mode === 'R' && !running) ? display(m, v, now) : undefined} /></g>; })}
          {sheet.grounds.map((g) => <g key={g.uuid} className={picked.has(g.uuid) ? 'chosen' : ''}><GroundArt x={g.x} y={g.y} rot={g.rot} /></g>)}
          {sheet.labels.map((l) => <g key={l.uuid} className={`netname${picked.has(l.uuid) ? ' chosen' : ''}`}><circle cx={l.x * U} cy={l.y * U} r="3.4" /><text x={l.x * U + 5} y={l.y * U - 6}>{[l.text, tags?.get(con.netOfHole(spot([l.x, l.y])))].filter(Boolean).join(' = ')}</text></g>)}
          {names.map((q) => <g key={q.n} className="net"><text x={q.at[0] * U} y={q.at[1] * U - 5} textAnchor="middle">{q.text}</text></g>)}
          {!running && loose.map((q) => <rect key={q.join()} x={q[0] * U - 3.5} y={q[1] * U - 3.5} width="7" height="7" className="loose" />)}
          {probes.map((q, i) => <g key={i}><circle cx={q.at[0] * U} cy={q.at[1] * U} r="7" style={{ fill: q.c, stroke: '#fff' }} /><text x={q.at[0] * U + 10} y={q.at[1] * U - 8} style={{ fill: '#17231f' }} className="ref">{q.t}</text></g>)}
          {line.length > 1 && <path d={path(line)} className="wire draft" />}
          {pts.length > 0 && <circle cx={pts[0][0] * U} cy={pts[0][1] * U} r="5" className="hot" />}
          {hot && <circle cx={hot[0] * U} cy={hot[1] * U} r="7" className="hot" />}
          {ghost && <g className="ghost">{tool.k === 'place' ? <PartArt part={project.parts.find((q) => q.uuid === tool.id) ?? { uuid: 'ghost', ref: '', def: tool.def, params: defaults(defOf(tool.def)), board: {} }} sch={{ x: ghost[0], y: ghost[1], rot: tool.rot, mirror: tool.mirror }} /> : tool.k === 'meter' ? <MeterArt mode="V" sch={{ x: ghost[0], y: ghost[1], rot: tool.rot }} /> : tool.k === 'ground' ? <GroundArt x={(hot ?? ghost)[0]} y={(hot ?? ghost)[1]} rot={tool.rot} /> : <text x={(hot ?? ghost)[0] * U + 5} y={(hot ?? ghost)[1] * U - 6} className="ref">OUT</text>}</g>}
          {frame && <rect x={Math.min(frame[0][0], frame[1][0]) * U} y={Math.min(frame[0][1], frame[1][1]) * U} width={Math.abs(frame[0][0] - frame[1][0]) * U} height={Math.abs(frame[0][1] - frame[1][1]) * U} className="halo" />}
        </g>
      </svg>
      <div className="tip" ref={tip} hidden />
      <div className="zoom" role="group" aria-label="მასშტაბი"><button aria-label="გადიდება" onClick={() => { const b = host.current!; const n = Math.min(4, view.k * 1.25); look({ k: n, x: b.clientWidth / 2 - ((b.clientWidth / 2 - view.x) / view.k) * n, y: b.clientHeight / 2 - ((b.clientHeight / 2 - view.y) / view.k) * n }); }}>+</button><button aria-label="დაპატარავება" onClick={() => { const b = host.current!; const n = Math.max(0.25, view.k / 1.25); look({ k: n, x: b.clientWidth / 2 - ((b.clientWidth / 2 - view.x) / view.k) * n, y: b.clientHeight / 2 - ((b.clientHeight / 2 - view.y) / view.k) * n }); }}>−</button><button onClick={fit} title="მთელი სქემა ეკრანზე">მთლიანად</button></div>
    </div>
  );
}
/** ხელსაწყოს შუპი სქემაზე: რომელ კვანძს ეხება. */
export const spotName = (p: Project, at?: string) => { if (!at) return undefined; const n = connections(sheetView(p)).netOfHole(at); return n.startsWith('H') ? 'ცარიელი' : n; };
