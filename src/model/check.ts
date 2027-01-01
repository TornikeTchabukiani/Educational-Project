import { DIGITS, SEGMENTS } from './segments';
import { floating } from './chips';
import { type Hole, holesOn, occupied } from './board';
import { boardView, connections, isGround, meterPins, onBoard, sheetView } from './connect';
import { inside, same } from './geometry';
import { defOf, isSource, polesOf } from './library';
import { nanoIO } from './mcu';
import { SYMMETRIC } from './link';
import { anchors, sheetOf } from './sheet';
import type { Meter, Part, Project } from './types';

const LOOP = 8;
/** ფეხის სახელი მომხმარებლისთვის: „R1“, „D1 (ანოდი)“. */
export function pinName(part: Part, pin: string): string {
  if (SYMMETRIC.has(part.def)) return part.ref;
  const d = defOf(part.def).pins.find((q) => q.id === pin)!; return `${part.ref} (${(d.label ?? pin).replace(/\s*\([+−]\)$/, '').toLowerCase()})`;
}

export interface Issue {
  k: 'reversed' | 'short' | 'place' | 'extra' | 'wire'; text: string; /** რა მოინიშნოს დაჭერისას. */ ids: string[];
  /** შემდეგი სადენის ორი ბოლო დაფაზე. */ wire?: [from: string, to: string]; /** სქემის კვანძი, რომელსაც ეხება. */ net?: string;
}
interface Pin { part: Part; pin: string; s: string; b: string }

/** ამპერმეტრი ორივე ხედში სადენად ითვლება, რომ შედარებას მხოლოდ თავად წრედი აინტერესებდეს. */
function plain(p: Project): { board: Project; sheet: Project } {
  const amps = p.instruments.filter((q): q is Meter => q.kind === 'meter' && q.mode[0] === 'A'), v = sheetOf(p);
  return {
    board: { ...boardView(p), jumpers: [...p.jumpers, ...amps.flatMap((m) => (m.red && m.black ? [{ uuid: `~${m.uuid}`, from: m.red, to: m.black, color: '' }] : []))] },
    sheet: sheetView({ ...p, schematic: { ...v, wires: [...v.wires, ...amps.flatMap((m) => { if (!m.sch) return []; const [from, to] = meterPins(m.sch); return [{ uuid: `~${m.uuid}`, from, to }]; })] } }),
  };
}
/** რამდენი წყვილია სწორად შეერთებული, გამოკლებული ზედმეტი შეერთებები. */
function score(pins: Pin[]): number { let n = 0; for (let i = 0; i < pins.length; i++) for (let j = 0; j < i; j++) if (pins[i].b === pins[j].b && pins[i].part !== pins[j].part) n += pins[i].s === pins[j].s ? 1 : -1; return n; }
const swap = (pins: Pin[], id: string): Pin[] => { const [a, b] = pins.filter((q) => q.part.uuid === id); return pins.map((q) => (q === a ? { ...q, b: b.b } : q === b ? { ...q, b: a.b } : q)); };
const excess = (pins: Pin[]) => { const m = new Map<string, Set<string>>(); for (const q of pins) { if (!m.has(q.b)) m.set(q.b, new Set()); m.get(q.b)!.add(q.s); } return [...m.values()].reduce((s, x) => s + x.size - 1, 0); };

/** დაფის შედარება სქემასთან: ჯერ შეცდომები, შემდეგ დასადები კომპონენტები და ბოლოს სადენები, აწყობის თანმიმდევრობით. */
export function compare(p: Project): Issue[] {
  const drawn = p.parts.filter((q) => q.sch); if (!drawn.length) return [];
  const { board, sheet } = plain(p), sc = connections(sheet), both = drawn.filter(onBoard), out: Issue[] = [];
  const read = (view: Project): Pin[] => { const bc = connections(view); return both.flatMap((part) => defOf(part.def).pins.map((d) => ({ part, pin: d.id, s: sc.netOfPin(part.uuid, d.id), b: bc.netOfPin(part.uuid, d.id) }))); };
  /** ერთნაირი ფეხების ისეთი განაწილება, რომელიც სქემას ყველაზე კარგად ემთხვევა. */
  const settle = (pins: Pin[]): Pin[] => {
    const free = both.filter((q) => SYMMETRIC.has(q.def)); let best = pins, top = score(pins);
    if (free.length <= LOOP) { for (let m = 1; m < 1 << free.length; m++) { let t = pins; free.forEach((q, i) => { if (m & (1 << i)) t = swap(t, q.uuid); }); const x = score(t); if (x > top) { top = x; best = t; } } return best; }
    for (let go = true; go;) { go = false; for (const a of free) for (const b of [undefined, ...free]) { if (a === b) continue; let t = swap(best, a.uuid); if (b) t = swap(t, b.uuid); const x = score(t); if (x > top) { top = x; best = t; go = true; } } }
    return best;
  };
  let pins = settle(read(board));

  // უკუღმა ჩართული პოლარული კომპონენტი
  for (const q of both) {
    if (SYMMETRIC.has(q.def) || defOf(q.def).pins.length !== 2) continue;
    const t = settle(swap(pins, q.uuid)); if (score(t) <= score(pins) + 1 || excess(t) >= excess(pins)) continue;
    pins = t; out.push({ k: 'reversed', ids: [q.uuid], text: isSource(q.def) ? `${q.ref}: პლიუსისა და მინუსის სადენებს ადგილები გაუცვალეთ.` : `${q.ref} უკუღმა დევს: პლიუსი და მინუსი ერთმანეთშია არეული. კომპონენტი 180°-ით შემოაბრუნეთ.` });
  }

  // ზედმეტი შეერთება: ჯერ სადენს ვეძებთ, რომლის მოხსნაც მას აცილებს, შემდეგ არასწორ ზოლში ჩასმულ ფეხს
  let view = board;
  for (let guard = 0; guard < 12 && !out.some((q) => q.k === 'reversed') && excess(pins) > 0; guard++) {
    const now = excess(pins); let pick: { id: string; pins: Pin[]; gain: number; view: Project } | undefined;
    for (const j of view.jumpers) { const v = { ...view, jumpers: view.jumpers.filter((x) => x !== j) }, t = settle(read(v)), gain = (now - excess(t)) * 100 + score(t) - score(pins); if (excess(t) < now && (!pick || gain > pick.gain)) pick = { id: j.uuid, pins: t, gain, view: v }; }
    if (pick) {
      const j = view.jumpers.find((x) => x.uuid === pick.id)!, meter = j.uuid[0] === '~';
      out.push({ k: 'short', ids: meter ? [] : [j.uuid], text: meter ? `ამპერმეტრი (${j.from} და ${j.to}) ისეთ ადგილებს აერთებს, რომლებიც სქემაზე ცალკეა. ამპერმეტრი სადენივით ატარებს.` : `სადენი ${j.from}–${j.to} ზედმეტია, რადგან სქემაზე ცალ-ცალკე მდებარე წერტილებს აერთებს.` });
      pins = pick.pins; view = pick.view; continue;
    }
    // ყველაზე „მარტოხელა“ ფეხი ზოლში
    const groups = new Map<string, Pin[]>(); for (const q of pins) groups.set(q.b, [...(groups.get(q.b) ?? []), q]);
    const mixed = [...groups.values()].find((g) => new Set(g.map((q) => q.s)).size > 1)!, size = (s: string) => mixed.filter((q) => q.s === s).length;
    const own = both.find((q) => mixed.filter((x) => x.part === q).length > 1 && new Set(mixed.filter((x) => x.part === q).map((x) => x.s)).size > 1);
    if (own) { out.push({ k: 'short', ids: [own.uuid], text: `${own.ref}: ფეხები ერთ ზოლშია, ამიტომ ერთმანეთთან პირდაპირ არის შეერთებული. ისინი სხვადასხვა ზოლში გადაიტანეთ.` }); pins = pins.filter((q) => q.part !== own); continue; }
    const odd = [...mixed].sort((a, b) => size(a.s) - size(b.s) || +isSource(a.part.def) - +isSource(b.part.def))[0], rest = mixed.find((q) => q.s !== odd.s)!;
    out.push({ k: 'short', ids: [odd.part.uuid], net: odd.s, text: `${pinName(odd.part, odd.pin)} სხვის ზოლშია ჩასმული: იქ უკვე არის ${pinName(rest.part, rest.pin)}, სქემაზე კი ისინი შეერთებული არ არის.` });
    pins = pins.filter((q) => q !== odd);
  }

  const lost = drawn.filter((q) => !onBoard(q)).sort((a, b) => +isSource(b.def) - +isSource(a.def));
  for (const q of lost) out.push({ k: 'place', ids: [q.uuid], text: `დადეთ დაფაზე ${q.ref}: ${/^[A-Z0-9]/.test(defOf(q.def).name) ? defOf(q.def).name : defOf(q.def).name.toLowerCase()}.` });
  const alien = p.parts.filter((q) => onBoard(q) && !q.sch); if (alien.length) { const rest = alien.filter((q) => !lost.some((x) => x.def === q.def)); if (rest.length) out.push({ k: 'extra', ids: rest.map((q) => q.uuid), text: `დაფაზე დევს, სქემაზე კი არ არის: ${rest.map((q) => q.ref).join(', ')}. დახატეთ სქემაზეც ან დაფიდან მოხსენით.` }); }

  // გაწყვეტილი კვანძები: ზოლებს შორის უმოკლესი სადენები
  const bc = connections(view), used = occupied(p); for (const m of p.instruments) if (m.kind === 'meter') for (const h of [m.red, m.black]) if (h) used.set(h, 'შუპი');
  const strips = new Map<string, Hole[]>(); for (const h of holesOn(p.size)) if (!used.has(h.id)) { const n = bc.netOfHole(h.id); if (!strips.has(n)) strips.set(n, []); strips.get(n)!.push(h); }
  const order = (n: string) => (n === 'VCC' ? 0 : n === 'GND' ? 1 : 2);
  for (const net of [...sc.nets].sort((a, b) => order(a.name) - order(b.name))) {
    const mine = pins.filter((q) => q.s === net.name), trees = [...new Set(mine.map((q) => q.b))].map((b) => [b]);
    while (trees.length > 1) {
      let best: { d: number; i: number; j: number; from?: string; to?: string } = { d: Infinity, i: 0, j: 1 };
      for (let i = 0; i < trees.length; i++) for (let j = i + 1; j < trees.length; j++) for (const a of trees[i].flatMap((n) => strips.get(n) ?? [])) for (const b of trees[j].flatMap((n) => strips.get(n) ?? [])) { const d = Math.hypot(a.x - b.x, a.z - b.z); if (d < best.d) best = { d, i, j, from: a.id, to: b.id }; }
      const say = (t: string[]) => { const q = mine.filter((x) => t.includes(x.b)); return pinName(q[0].part, q[0].pin); }, A = trees[best.i], B = trees[best.j];
      out.push({ k: 'wire', net: net.name, ids: [], ...(best.from ? { wire: [best.from, best.to!] as [string, string] } : {}), text: `${say(A)} და ${say(B)} ერთმანეთთან უნდა შეაერთოთ${best.from ? '.' : ', მაგრამ მათ ზოლებში თავისუფალი ხვრელი აღარ დარჩა. ერთ-ერთი კომპონენტი სხვა ზოლში გადაიტანეთ.'}` });
      trees[best.i] = [...A, ...B]; trees.splice(best.j, 1);
    }
  }
  return out;
}

export interface Finding { level: 'bad' | 'warn' | 'info'; text: string; ids: string[] }
/** სქემის შემოწმება ჩართვამდე: მიუერთებელი ფეხები, მოკლე ჩართვა და ხშირი შეცდომები. */
export function inspect(p: Project, ground = true): Finding[] {
  const v = sheetView(p), sheet = sheetOf(p), con = connections(v), out: Finding[] = [];
  if (!v.parts.length && !sheet.wires.length) return out;
  const net = (q: Part, pin: string) => con.netOfPin(q.uuid, pin), list = (qs: Part[]) => qs.map((q) => q.ref).join(', ');
  const add = (level: Finding['level'], text: string, qs: { uuid: string }[] = []) => out.push({ level, text, ids: qs.map((q) => q.uuid) });
  const meters = v.instruments.filter((q): q is Meter => q.kind === 'meter'), touch = new Map<string, number>(), up = (n: string) => touch.set(n, (touch.get(n) ?? 0) + 1);
  for (const q of v.parts) for (const d of defOf(q.def).pins) up(net(q, d.id));
  const ends = meters.map((m) => [con.netOfHole(m.red!), con.netOfHole(m.black!)] as const); for (const e of ends) e.forEach(up);
  const sources = v.parts.filter((q) => polesOf(q)), plus = (q: Part) => net(q, polesOf(q)![0]), minus = (q: Part) => net(q, polesOf(q)![1]), volts = (q: Part) => (q.def === 'nano' ? 5 : q.params.voltage);
  if (v.parts.length && !sources.length && !meters.some((m) => m.mode === 'R') && !v.instruments.some((q) => q.kind === 'lcr')) add('warn', 'სქემაზე წყარო არ არის, ამიტომ დენი ვერ გაივლის.');
  for (const s of sources) if (plus(s) === minus(s)) add('bad', `${s.ref}: პლიუსი და მინუსი პირდაპირ არის შეერთებული. ეს მოკლე ჩართვაა.`, [s]);
  for (let i = 0; i < sources.length; i++) for (const b of sources.slice(i + 1)) { const a = sources[i]; if (plus(a) === minus(a) || plus(b) === minus(b)) continue; if (plus(a) === minus(b) && minus(a) === plus(b)) add('bad', `${a.ref} და ${b.ref} ერთმანეთის პირისპირ არის ჩართული: დიდი დენი გაივლის.`, [a, b]); else if (plus(a) === plus(b) && minus(a) === minus(b) && volts(a) !== volts(b)) add('warn', `${a.ref} და ${b.ref} პარალელურად არის ჩართული, მათი ძაბვები კი განსხვავებულია. ამის გამო ერთი წყარო მეორეზე განიმუხტება.`, [a, b]); }

  const across = (a: string, b: string) => sources.find((s) => (plus(s) === a && minus(s) === b) || (plus(s) === b && minus(s) === a));
  for (const q of v.parts) {
    if (polesOf(q) && plus(q) === minus(q)) continue;
    const d = defOf(q.def), open = d.pins.filter((x) => touch.get(net(q, x.id)) === 1), two = d.pins.length === 2;
    if (open.length === d.pins.length) { if (q.def !== 'nano') add('warn', `${q.ref} არაფერთან არის მიერთებული.`, [q]); }
    else if (q.def === 'relay') { const coil = open.filter((x) => x.id[0] === 'A'); if (coil.length) add('warn', `${q.ref}: კოჭის ფეხი მიუერთებელია, რელე ვერ ჩაირთვება.`, [q]); }
    else if (q.def === 'potentiometer') { if (open.length > 1 || open.some((x) => x.id === 'W')) add('warn', `${q.ref}: ${open.some((x) => x.id === 'W') ? 'მცოცი კონტაქტი მიუერთებელია, სახელურის ტრიალი არაფერს შეცვლის' : 'მხოლოდ ერთი ფეხია მიერთებული'}.`, [q]); }
    else if (defOf(q.def).box) for (const id of floating(q.def, open.map((x) => x.id))) add('warn', `${q.ref} (${id}): ${id === 'VCC' || id === 'GND' ? 'კვების ფეხი მიუერთებელია, მიკროსქემა ვერ იმუშავებს' : 'შესავალი თავისუფალია. ის პლიუსს ან მინუსს უნდა შევუერთოთ, რადგან თავისუფალი შესავალი შემთხვევით მნიშვნელობას იღებს'}.`, [q]);
    else if (q.def === 'sevenseg') { if (open.some((x) => x.id === 'COM')) add('warn', `${q.ref}: საერთო ფეხი (COM) მიუერთებელია, ამიტომ არც ერთი სეგმენტი არ აინთება.`, [q]); }
    else if (q.def === 'digit4') { const off = open.filter((x) => x.id[0] === 'D'); if (off.length) add('warn', `${q.ref}: ${off.map((x) => x.id).join(', ')} ციფრის საერთო ფეხი მიუერთებელია, ამიტომ ეს ციფრი არ აინთება.`, [q]); }
    else for (const x of open) add('warn', SYMMETRIC.has(q.def) ? `${q.ref}: ერთი ფეხი მიუერთებელია.` : `${pinName(q, x.id)}: ფეხი მიუერთებელია.`, [q]);
    if (two && !isSource(q.def) && net(q, d.pins[0].id) === net(q, d.pins[1].id)) add('warn', `${q.ref}: ორივე ფეხი ერთ კვანძთან არის შეერთებული, ამიტომ კომპონენტში დენი არ გაივლის.`, [q]);
    if (q.def === 'led') { const a = net(q, 'A'), k = net(q, 'K'), s = a === k ? undefined : across(a, k); if (s) add('bad', plus(s) === a ? `${q.ref} წყაროზე პირდაპირ არის ჩართული და გადაიწვება. მიმდევრობით რეზისტორი დაამატეთ, მაგალითად 330 Ω.` : `${q.ref} უკუღმაა და წყაროზე პირდაპირ არის ჩართული. მოაბრუნეთ და მიმდევრობით რეზისტორი დაამატეთ.`, [q]);
      // შუქდიოდი მიკროკონტროლერის ფეხზე რეზისტორის გარეშე
      else if (a !== k) for (const [x, y] of [[a, k], [k, a]]) { const m = v.parts.find((n) => n.def === 'nano' && nanoIO.some((id) => net(n, id) === x) && [net(n, 'GND'), net(n, 'GND2'), net(n, '5V'), ...nanoIO.map((id) => net(n, id))].includes(y)); if (m && !sources.some((n) => plus(n) === x || minus(n) === x)) { add('bad', `${q.ref} ${m.ref}-ის ფეხზე რეზისტორის გარეშეა ჩართული: ფეხიც გადაიტვირთება და შუქდიოდიც. მიმდევრობით რეზისტორი დაამატეთ, მაგალითად 220 Ω.`, [q]); break; } }
    }
    if (q.def === 'sevenseg') { const bare = SEGMENTS.filter((s) => net(q, s) !== net(q, 'COM') && across(net(q, s), net(q, 'COM'))); if (bare.length) add('bad', `${q.ref}: ${bare.join(', ')} სეგმენტი წყაროზე რეზისტორის გარეშეა ჩართული და გადაიწვება. ყოველ სეგმენტს მიმდევრობით რეზისტორი დაუმატეთ, მაგალითად 330 Ω.`, [q]); }
    if (q.def === 'digit4') {
      const io = (n: string) => v.parts.some((m) => m.def === 'nano' && nanoIO.some((id) => net(m, id) === n)), ends = DIGITS.map((d) => net(q, d)), bare = SEGMENTS.filter((s) => { const n = net(q, s); return ends.some((e) => e !== n && (across(n, e) || (io(n) && (io(e) || v.parts.some((m) => m.def === 'nano' && ['GND', 'GND2', '5V'].some((id) => net(m, id) === e)))))); });
      if (bare.length) add('bad', `${q.ref}: ${bare.join(', ')} სეგმენტი რეზისტორის გარეშეა ჩართული. ყოველ სეგმენტს მიმდევრობით რეზისტორი დაუმატეთ, მაგალითად 1,5 kΩ.`, [q]);
    }
    if (q.def === 'capacitor-pol') { const s = across(net(q, '+'), net(q, '-')); if (s && s.def !== 'generator' && minus(s) === net(q, '+') && net(q, '+') !== net(q, '-')) add('bad', `${q.ref} უკუღმაა: მისი პლიუსი წყაროს მინუსს უერთდება. ასეთი კონდენსატორი ფუჭდება.`, [q]); }
  }
  meters.forEach((m, i) => {
    const [a, b] = ends[i], name = meters.length > 1 ? `მულტიმეტრი ${i + 1}` : 'მულტიმეტრი';
    if (touch.get(a) === 1 || touch.get(b) === 1) add('warn', `${name}: ფეხი მიუერთებელია.`, [m]);
    else if (m.mode[0] === 'A' && a !== b && across(a, b)) add('bad', `${name} ამპერმეტრად არის ჩართული და წყაროს პლიუსს მინუსთან აერთებს. ეს მოკლე ჩართვაა: ამპერმეტრი მიმდევრობით უნდა ჩაერთოს.`, [m]);
    else if (a === b) add('warn', `${name}: ორივე ფეხი ერთ კვანძზეა და ${m.mode[0] === 'A' ? 'დენს' : 'ძაბვას'} ვერ გაზომავს.`, [m]);
    else if (m.mode[0] === 'V') { const thin = [a, b].find((n) => { const own = con.nets.find((x) => x.name === n)?.pins ?? []; return own.length === 1 && touch.get(n) === 2 && SYMMETRIC.has(v.parts.find((q) => q.ref === own[0].part)!.def); }); if (thin && sources.length) add('warn', `${name} ვოლტმეტრია და მიმდევრობით არის ჩართული: დენს თითქმის არ გაატარებს. ვოლტმეტრი კომპონენტის პარალელურად ერთვება.`, [m]); }
  });

  // წრედის ნაწილი, რომელიც წყარომდე ვერ აღწევს
  if (sources.length) {
    const near = new Set(sources.flatMap((s) => (s.def === 'nano' ? defOf('nano').pins.map((d) => net(s, d.id)) : [plus(s), minus(s)]))), left = new Set(v.parts.filter((q) => !polesOf(q)));
    ends.forEach(([a, b], i) => { if (meters[i].mode[0] === 'A') { if (near.has(a)) near.add(b); else if (near.has(b)) near.add(a); } });
    for (let go = true; go;) { go = false; for (const q of left) { const n = defOf(q.def).pins.map((d) => net(q, d.id)); if (n.some((x) => near.has(x))) { n.forEach((x) => near.add(x)); left.delete(q); go = true; } } ends.forEach(([a, b], i) => { if (meters[i].mode[0] === 'A' && near.has(a) !== near.has(b)) { near.add(a); near.add(b); go = true; } }); }
    const far = [...left].filter((q) => defOf(q.def).pins.some((d) => touch.get(net(q, d.id))! > 1)); if (far.length) add('warn', `წყაროსთან არ არის დაკავშირებული: ${list(far)}.`, far);
  }
  // სადენის ბოლო, რომელიც არსად მიდის
  const probed = new Set(p.instruments.flatMap((q) => (q.kind === 'meter' ? [] : q.kind === 'scope' ? q.channels.flatMap((c) => [c.sred, c.sblack]) : q.kind === 'logic' ? [q.sblack, ...q.channels.map((c) => c.sred)] : [q.sred, q.sblack])));
  const pins = anchors(p), tail = sheet.wires.flatMap((w) => [w.from, w.to].filter((e) => !probed.has(`@${e.join()}`) && !pins.some((a) => same(a, e)) && !sheet.wires.some((x) => x !== w && inside(x.from, x.to, e))).map(() => w));
  if (tail.length) add('warn', tail.length === 1 ? 'ერთი სადენის ბოლო არსად მიდის.' : `${tail.length} სადენის ბოლო არსად მიდის.`, tail);
  const main = sources.find((q) => q.def === 'supply') ?? sources.find((q) => isSource(q.def)) ?? sources[0];
  if (ground && sources.length && !sheet.grounds.length && !sheet.labels.some((l) => isGround(l.text))) add('info', `მიწის ნიშანი არ არის. ძაბვა ${main.ref}-ის ${main.def === 'nano' ? 'GND ფეხიდან' : 'მინუსიდან'} ითვლება.`);
  return out.sort((a, b) => 'bad warn info'.indexOf(a.level) - 'bad warn info'.indexOf(b.level));
}
