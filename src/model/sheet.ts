import { meterPins, onBoard, pinAt } from './connect';
import { at, inside, same, type Placed, type XY } from './geometry';
import { defOf, isSource } from './library';
import type { Meter, Part, Project, SchematicView, Wire } from './types';
import { newId } from './uuid';

export const emptySheet = (): SchematicView => ({ wires: [], grounds: [], labels: [] });
export const sheetOf = (p: Project): SchematicView => p.schematic ?? emptySheet();
const flat = (w: { from: XY; to: XY }) => w.from[1] === w.to[1];

/** მართკუთხა გზა ორ წერტილს შორის. first: პირველი მონაკვეთი ჰორიზონტალურია თუ ვერტიკალური. */
export function elbow(a: XY, b: XY, first: 'h' | 'v'): XY[] {
  if (a[0] === b[0] || a[1] === b[1]) return same(a, b) ? [a] : [a, b];
  return [a, first === 'h' ? [b[0], a[1]] : [a[0], b[1]], b];
}
export const segments = (pts: XY[]): Wire[] => pts.slice(1).map((to, i) => ({ uuid: newId(), from: pts[i], to })).filter((w) => !same(w.from, w.to));

/** ერთ წრფეზე გადაბმულ ან გადაფარულ სადენებს აერთიანებს. */
export function tidy(wires: Wire[]): Wire[] {
  const list = wires.filter((w) => !same(w.from, w.to)).map((w) => (w.from[0] > w.to[0] || w.from[1] > w.to[1] ? { ...w, from: w.to, to: w.from } : w));
  for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
    const a = list[i], b = list[j], h = flat(a);
    if (h !== flat(b) || (h ? a.from[1] !== b.from[1] : a.from[0] !== b.from[0])) continue;
    const k = h ? 0 : 1; if (a.to[k] < b.from[k] || b.to[k] < a.from[k]) continue;
    // ბოლოებით შეხებისას მართობულად გამავალ სადენთან შეერთება უნდა შენარჩუნდეს
    const joint = same(a.to, b.from) ? a.to : same(b.to, a.from) ? b.to : undefined;
    if (joint && list.some((w) => flat(w) !== h && inside(w.from, w.to, joint) && !same(w.from, joint) && !same(w.to, joint))) continue;
    // გადაფარვისას მართობულ სადენზე დადებული ბოლო რჩება
    if (!joint && [a.from, a.to, b.from, b.to].some((q) => inside(a.from, a.to, q) && inside(b.from, b.to, q) && list.some((w) => flat(w) !== h && inside(w.from, w.to, q) && !same(w.from, q) && !same(w.to, q)))) continue;
    list[i] = { ...a, from: a.from[k] <= b.from[k] ? a.from : b.from, to: a.to[k] >= b.to[k] ? a.to : b.to };
    list.splice(j, 1); i = -1; break;
  }
  return list;
}

/** ყველა წერტილი, სადაც სადენის ბოლო „მაგრდება“, სადენების გარდა. */
export function anchors(p: Project, except: ReadonlySet<string> = new Set()): XY[] {
  const v = sheetOf(p);
  return [...p.parts.filter((q) => q.sch && !except.has(q.uuid)).flatMap((q) => defOf(q.def).pins.map((d) => pinAt(q, d.id))), ...p.instruments.flatMap((q) => (q.kind === 'meter' && q.sch && !except.has(q.uuid) ? meterPins(q.sch) : [])),
    ...v.grounds.filter((g) => !except.has(g.uuid)).map((g): XY => [g.x, g.y]), ...v.labels.filter((l) => !except.has(l.uuid)).map((l): XY => [l.x, l.y])];
}
const setSheet = (p: Project, change: Partial<SchematicView>): Project => ({ ...p, schematic: { ...sheetOf(p), ...change } });
export const addWire = (p: Project, pts: XY[]): Project => setSheet(p, { wires: tidy([...sheetOf(p).wires, ...segments(pts)]) });

/** სადენს ჭრის იქ, სადაც შუაში რაღაც უერთდება: გადატანისას მხოლოდ უკიდურესი ნაჭერი იცვლება. */
function split(wires: Wire[], joints: XY[]): Wire[] {
  return wires.flatMap((w) => {
    const k = flat(w) ? 0 : 1, cuts = [...new Map(joints.filter((q) => inside(w.from, w.to, q) && !same(q, w.from) && !same(q, w.to)).map((q) => [q.join(), q])).values()].sort((a, b) => (a[k] - b[k]) * Math.sign(w.to[k] - w.from[k]));
    const pts = [w.from, ...cuts, w.to]; return cuts.length ? pts.slice(1).map((to, i) => ({ uuid: i ? newId() : w.uuid, from: pts[i], to })) : [w];
  });
}
/** ელემენტების გადატანა ან მობრუნება; მიერთებული სადენები თან მიჰყვება და მართკუთხა რჩება. */
export function moveItems(p: Project, ids: ReadonlySet<string>, move: (q: Placed) => Placed, shift: XY = [0, 0]): Project {
  const old = sheetOf(p), chosen = old.wires.filter((w) => ids.has(w.uuid)), rest = old.wires.filter((w) => !ids.has(w.uuid)), map = new Map<string, XY>(), put = (a: XY, b: XY) => map.set(a.join(), b), slide = (q: XY): XY => [q[0] + shift[0], q[1] + shift[1]];
  const v = { ...old, wires: [...chosen, ...split(rest, [...anchors(p), ...old.wires.flatMap((w) => [w.from, w.to])])] };
  const parts = p.parts.map((q) => { if (!ids.has(q.uuid) || !q.sch) return q; const n: Part = { ...q, sch: move(q.sch) }; for (const d of defOf(q.def).pins) put(pinAt(q, d.id), pinAt(n, d.id)); return n; });
  const instruments = p.instruments.map((q) => { if (q.kind !== 'meter' || !q.sch || !ids.has(q.uuid)) return q; const n: Meter = { ...q, sch: move(q.sch) }, [a, b] = meterPins(q.sch), [c, d] = meterPins(n.sch!); put(a, c); put(b, d); return n; });
  const still = <T extends { uuid: string; x: number; y: number }>(q: T): T => { if (!ids.has(q.uuid)) return q; const [x, y] = slide([q.x, q.y]); put([q.x, q.y], [x, y]); return { ...q, x, y }; };
  const grounds = v.grounds.map((g) => { if (!ids.has(g.uuid)) return g; const n = move({ x: g.x, y: g.y, rot: g.rot ?? 0 }); put([g.x, g.y], [n.x, n.y]); return { uuid: g.uuid, x: n.x, y: n.y, ...(n.rot ? { rot: n.rot } : {}) }; }), labels = v.labels.map(still), extra: Wire[] = [];
  for (const w of v.wires) if (ids.has(w.uuid)) { put(w.from, slide(w.from)); put(w.to, slide(w.to)); }
  // უძრავ ფეხზე პირდაპირ დადებული ფეხი მოშორებისას სადენით რჩება მიბმული
  const fixed = new Set(anchors(p, ids).map((q) => q.join()));
  for (const [k, to] of map) if (fixed.has(k)) { const from = k.split(',').map(Number) as XY; if (!same(from, to)) extra.push(...segments(elbow(from, to, 'h'))); map.delete(k); }
  const list = v.wires.map((w) => (ids.has(w.uuid) ? { ...w, from: slide(w.from), to: slide(w.to) } : w)), out: Wire[] = [];
  // მოღუნვის წერტილი, სადაც მხოლოდ ორი მართობული სადენი ხვდება, თავად გადაიწევს
  const corner = (w: Wire, f: XY) => { const near = v.wires.filter((x) => x.uuid !== w.uuid && !ids.has(x.uuid) && inside(x.from, x.to, f)); return !map.has(f.join()) && !fixed.has(f.join()) && near.length === 1 && flat(near[0]) !== flat(w) && (same(near[0].from, f) || same(near[0].to, f)); };
  const bent = new Map<string, XY>();
  for (const w of v.wires) {
    if (ids.has(w.uuid)) continue;
    const a = map.get(w.from.join()), b = map.get(w.to.join()); if (!a === !b) continue;
    const f = a ? w.to : w.from, m = (a ?? b)!; if (f[0] === m[0] || f[1] === m[1]) { if ((f[1] === m[1]) === flat(w)) continue; }
    if (corner(w, f)) { const n: XY = flat(w) ? [f[0], m[1]] : [m[0], f[1]]; const other = v.wires.find((x) => x.uuid !== w.uuid && inside(x.from, x.to, f))!, far = same(other.from, f) ? other.to : other.from; if (!bent.has(far.join()) && !(flat(w) ? n[1] === far[1] : n[0] === far[0])) bent.set(f.join(), n); }
  }
  for (const w of list) {
    if (ids.has(w.uuid)) { out.push(w); continue; }
    const a = map.get(w.from.join()) ?? bent.get(w.from.join()) ?? w.from, b = map.get(w.to.join()) ?? bent.get(w.to.join()) ?? w.to;
    if (a === w.from && b === w.to) { out.push(w); continue; }
    if (a[0] === b[0] || a[1] === b[1]) { out.push({ ...w, from: a, to: b }); continue; }
    const moved = map.has(w.to.join()), pts = moved ? elbow(a, b, flat(w) ? 'h' : 'v') : elbow(b, a, flat(w) ? 'h' : 'v');
    out.push(...segments(pts).map((s, i) => (i ? s : { ...s, uuid: w.uuid })));
  }
  const next = { ...p, parts, instruments, schematic: { grounds, labels, wires: [...out, ...extra] } };
  return setSheet(next, { wires: tidy(next.schematic.wires) });
}
export const shiftItems = (p: Project, ids: ReadonlySet<string>, dx: number, dy: number) => (dx || dy ? moveItems(p, ids, (q) => ({ ...q, x: q.x + dx, y: q.y + dy }), [dx, dy]) : p);
export const turned = (q: Placed): Placed => ({ ...q, rot: (q.rot + 90) % 360 });
/** სარკისებურად მარცხნიდან მარჯვნივ, მიმდინარე შემობრუნების გათვალისწინებით. */
export const flipped = (q: Placed): Placed => { const { mirror, ...rest } = q; return { ...rest, rot: (360 - q.rot) % 360, ...(mirror ? {} : { mirror: true }) }; };

/** ორფეხა ელემენტი, რომელიც პირდაპირ სადენზე დაიდო, წრედში მიმდევრობით ჯდება: სადენი მის ქვეშ იჭრება. */
export function insertInline(p: Project, id: string): Project {
  const part = p.parts.find((q) => q.uuid === id && q.sch), meter = p.instruments.find((q) => q.uuid === id), pins = part ? defOf(part.def).pins.map((d) => pinAt(part, d.id)) : meter?.kind === 'meter' && meter.sch && meter.mode[0] !== 'V' ? meterPins(meter.sch) : [];
  if (pins.length !== 2) return p; const [a, b] = pins, v = sheetOf(p), w = v.wires.find((x) => inside(x.from, x.to, a) && inside(x.from, x.to, b)); if (!w) return p;
  const k = flat(w) ? 0 : 1, [s, e] = (a[k] < b[k]) === (w.from[k] < w.to[k]) ? [a, b] : [b, a];
  return setSheet(p, { wires: [...v.wires.filter((x) => x !== w), { uuid: w.uuid, from: w.from, to: s }, { uuid: newId(), from: e, to: w.to }].filter((x) => !same(x.from, x.to)) });
}

/** სქემიდან წაშლა. კომპონენტი, რომელიც დაფაზეც დევს, პროექტში რჩება. */
export function removeItems(p: Project, ids: ReadonlySet<string>): Project {
  const v = sheetOf(p), keep = (q: { uuid: string }) => !ids.has(q.uuid);
  const drop = <T extends { sch?: Placed }>(q: T): T => { const { sch: _, ...rest } = q; return rest as T; };
  return { ...p, parts: p.parts.flatMap((q) => (!ids.has(q.uuid) ? [q] : onBoard(q) ? [drop(q)] : [])), instruments: p.instruments.flatMap((q) => (q.kind !== 'meter' || !ids.has(q.uuid) ? [q] : q.red || q.black ? [drop(q)] : [])),
    schematic: { wires: v.wires.filter(keep), grounds: v.grounds.filter(keep), labels: v.labels.filter(keep) } };
}

export type Side = 'right' | 'left' | 'top' | 'bottom';
/** მხარე, საითაც ფეხი არ გადის: წარწერა იქ ეტევა და სადენს არ ეფარება. */
export function labelSide(def: string, s: Placed): Side {
  const busy = new Set(defOf(def).pins.map((d): Side => { const rad = (d.dir * Math.PI) / 180, a = at(s, d.x, d.y), b = at(s, d.x + Math.cos(rad), d.y + Math.sin(rad)), dx = a[0] - b[0], dy = a[1] - b[1]; return Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'bottom' : 'top'; }));
  return (['right', 'left', 'top', 'bottom'] as const).find((k) => !busy.has(k)) ?? 'right';
}
/** მხოლოდ გრაფიკის ჩარჩო, ფეხების გარეშე. */
export function artBox(def: string, s: Placed): [number, number, number, number] {
  const pts = defOf(def).graphics.flatMap((g): XY[] => (g.t === 'poly' ? g.pts : g.t === 'rect' ? [g.a, g.b] : [[g.c[0] - g.r, g.c[1] - g.r], [g.c[0] + g.r, g.c[1] + g.r]])).map(([x, y]) => at(s, x, y));
  return [Math.min(...pts.map((q) => q[0])), Math.min(...pts.map((q) => q[1])), Math.max(...pts.map((q) => q[0])), Math.max(...pts.map((q) => q[1]))];
}

/** სიმბოლოს ჩარჩო ბადის ბიჯებში. */
export function boxOf(q: { sch?: Placed; def?: string }): [number, number, number, number] {
  const s = q.sch!, d = q.def ? defOf(q.def) : undefined;
  const pts: XY[] = d ? d.pins.map((x) => [x.x, x.y] as XY).concat(d.graphics.flatMap((g): XY[] => (g.t === 'poly' ? g.pts : g.t === 'rect' ? [g.a, g.b] : [[g.c[0] - g.r, g.c[1] - g.r], [g.c[0] + g.r, g.c[1] + g.r]]))) : [[-2.8, 5.08], [2.8, -5.08]];
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [x, y] of pts) { let [a, b] = [(s.mirror ? -x : x) / 2.54, -y / 2.54]; for (let r = 0; r < s.rot; r += 90) [a, b] = [b, -a]; x0 = Math.min(x0, s.x + a); x1 = Math.max(x1, s.x + a); y0 = Math.min(y0, s.y + b); y1 = Math.max(y1, s.y + b); }
  return [x0 - 0.3, y0 - 0.3, x1 + 0.3, y1 + 0.3];
}
/** ნახაზის ჩარჩო; ცარიელი ფურცლისთვის undefined. */
export function bounds(p: Project): [number, number, number, number] | undefined {
  const v = sheetOf(p), boxes = [...p.parts.filter((q) => q.sch).map(boxOf), ...p.instruments.flatMap((q) => (q.kind === 'meter' && q.sch ? [boxOf({ sch: q.sch })] : [])), ...v.wires.map((w): [number, number, number, number] => [Math.min(w.from[0], w.to[0]), Math.min(w.from[1], w.to[1]), Math.max(w.from[0], w.to[0]), Math.max(w.from[1], w.to[1])]), ...[...v.grounds, ...v.labels].map((g): [number, number, number, number] => [g.x - 1, g.y - 1, g.x + 1, g.y + 1])];
  return boxes.length ? boxes.reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]) : undefined;
}
/** დაფის კომპონენტებს სქემაზე სვეტებად ალაგებს: წყაროები მარცხნივ, დანარჩენი მარჯვნივ. სადენებს მომხმარებელი ავლებს. */
export function layOut(p: Project): Project {
  const b = bounds(p), y0 = b ? Math.ceil(b[3]) + 5 : 4, todo = [...p.parts.filter((q) => !q.sch)].sort((a, c) => +isSource(c.def) - +isSource(a.def)), place = new Map<string, Placed>();
  // რიგის სიმაღლე ყველაზე დიდ სიმბოლოზეა დამოკიდებული: მიკროსქემა რეზისტორზე ბევრად მაღალია
  let x = 0, y = y0, tall = 0;
  for (const q of todo) { const [x0, t, x1, u] = boxOf({ def: q.def, sch: { x: 0, y: 0, rot: 0 } }), w = Math.max(9, Math.ceil(x1 - x0) + 4), h = Math.max(10, Math.ceil(u - t) + 4); if (x && x + w > 45) { x = 0; y += tall; tall = 0; } place.set(q.uuid, { x: x + (w > 9 ? Math.ceil(-x0) + 2 : 4), y: y + (h > 10 ? Math.ceil(-t) : 0), rot: 0 }); x += w; tall = Math.max(tall, h); }
  return { ...p, schematic: sheetOf(p), parts: p.parts.map((q) => (place.has(q.uuid) ? { ...q, sch: place.get(q.uuid) } : q)) };
}
