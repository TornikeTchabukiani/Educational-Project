import { defOf } from './library';
import type { Part, PinDef, SchematicView } from './types';

type Drawn = Part & { sch: NonNullable<Part['sch']> };

/** სიმბოლოს წერტილი → ფურცლის წერტილი (ფურცელზე y ქვემოთ იზრდება, როგორც KiCad-ში). */
export function toSheet(part: Drawn, x: number, y: number): [number, number] {
  let [px, py] = [x, -y];
  for (let a = 0; a < part.sch.rot; a += 90) [px, py] = [py, -px];
  return [round(part.sch.x + px), round(part.sch.y + py)];
}
export const round = (v: number) => Math.round(v * 1e4) / 1e4 + 0;
export const pinPos = (part: Drawn, pin: PinDef) => toSheet(part, pin.x, pin.y);

/** წერტილები, სადაც სამი ან მეტი ბოლო ხვდება ან სადენი სხვის შუაში ერთდება. */
export function junctions(parts: Drawn[], view: SchematicView, sheet: string): [number, number][] {
  const count = new Map<string, number>();
  const add = (q: [number, number], n = 1) => count.set(q.join(), (count.get(q.join()) ?? 0) + n);
  const wires = view.wires.filter((w) => w.sheet === sheet);
  for (const w of wires) { add(w.from); add(w.to); }
  for (const part of parts) if (part.sch.sheet === sheet) for (const pin of defOf(part.def).pins) add(pinPos(part, pin));
  for (const key of [...count.keys()]) {
    const [x, y] = key.split(',').map(Number);
    for (const w of wires) if (insideWire(w.from, w.to, x, y)) add([x, y], 2);
  }
  return [...count].filter(([, n]) => n >= 3).map(([k]) => k.split(',').map(Number) as [number, number]);
}
function insideWire(a: [number, number], b: [number, number], x: number, y: number) {
  if (a[0] === b[0]) return x === a[0] && y > Math.min(a[1], b[1]) && y < Math.max(a[1], b[1]);
  return y === a[1] && x > Math.min(a[0], b[0]) && x < Math.max(a[0], b[0]);
}
