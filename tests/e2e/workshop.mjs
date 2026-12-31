/*
 * E2E: სახელოსნოს ყველა კომპონენტი ნამდვილ ბრაუზერში, მაუსით.
 *  1. კომპონენტი პანელიდან დაფაზე გადადის, გადაადგილდება, ტრიალდება, უქმდება და იშლება.
 *  2. კომპონენტით წრედი ნულიდან აიწყობა, ჩაირთვება და პანელის ჩვენება ძრავის გამოთვლას შეედარება.
 * გაშვება ისეთივეა, როგორც play.mjs-ის:  node tests/e2e/workshop.mjs [კომპონენტი …]
 */
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..'), shots = process.env.SHOTS, wanted = process.argv.slice(2), home = process.env.PAGE ?? pathToFileURL(resolve(root, 'dist/index.html')).href, sleep = (t) => new Promise((r) => setTimeout(r, t));
if (shots) mkdirSync(shots, { recursive: true });
const vite = await createServer({ root, configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } }), load = (p) => vite.ssrLoadModule(p);
const B = await load('/src/model/board.ts'), { library, defOf, defaults, isSource } = await load('/src/model/library.ts'), { circuits } = await load('/src/content/circuits.ts'), { Simulation } = await load('/src/engine/simulation.ts'), { emptyProject } = await load('/src/ui/store.ts');

/** წრედი, რომელშიც კომპონენტი მუშაობს. ამპერმეტრის ადგილას სადენია. */
const cell = (def) => ({ rows: [['BT1', def, { '+': 'FP1', '-': 'FN1' }], ['R1', 'resistor', { 1: 'c5', 2: 'c10' }, { resistance: 1000 }]], wires: [['FP5', 'a5'], ['a10', 'FN10']] });
const own = { 'cell-aa': cell('cell-aa'), 'battery-9v': cell('battery-9v'), 'cell-coin': cell('cell-coin'), 'cell-liion': cell('cell-liion'), pnp: { rows: [['V1', 'supply', { '+': 'FP1', '-': 'FN1' }], ['Q1', 'pnp', { E: 'a10', B: 'a11', C: 'a12' }], ['R1', 'resistor', { 1: 'b11', 2: 'b16' }, { resistance: 47000 }], ['R2', 'resistor', { 1: 'c12', 2: 'c17' }, { resistance: 1000 }]], wires: [['FP8', 'b10'], ['a16', 'FN14'], ['a17', 'FN16']] } };
const from = { supply: 'led', generator: 'ac', resistor: 'ohm', potentiometer: 'mosfet', photoresistor: 'comparator', thermistor: 'thermistor', capacitor: 'filter', 'capacitor-pol': 'rc', inductor: 'rl', speaker: 'speaker', lamp: 'lamp', microphone: 'microphone', led: 'led', diode: 'diode', zener: 'zener', photodiode: 'photodiode', npn: 'transistor', nmos: 'mosfet', njfet: 'jfet', opamp: 'opamp', comparator: 'comparator', switch: 'battery', relay: 'relay', button: 'contacts', hc00: 'gates', hc125: 'buffers', hc74: 'flipflop', hc164: 'registers', hc4017: 'runner', hc393: 'counters', hc160: 'synccount', hc163: 'mod6', hc02: 'fsm', hc139: 'decoders', sevenseg: 'display', hc4511: 'display', hc151: 'voting', hc283: 'adder2', hc86: 'adders', hc08: 'adders', hc14: 'multivibrator', hc175: 'processor', ne555: 'timer555' };
/** დანარჩენი მიკროსქემები მხოლოდ კვებით მოწმდება: ლოგიკას tests/logic.test.ts ამოწმებს. */
{ const at = Object.fromEntries(defOf('nano').pins.map((q, i) => [q.id, i < 15 ? `d${16 + i}` : `h${45 - i}`])); own.nano = { rows: [['A1', 'nano', at], ['R1', 'resistor', { 1: 'j19', 2: 'j12' }, { resistance: 1000 }]], wires: [['i12', 'c19'], ['j29', 'j3']] }; }
for (const d of library.values()) if (d.box && d.id !== 'nano' && !from[d.id]) { const n = d.pins.length, at = Object.fromEntries(d.pins.map((q, i) => [q.id, i < n / 2 ? `e${10 + i}` : `f${10 + n - 1 - i}`])), side = (h) => (h[0] === 'e' ? `a${h.slice(1)}` : `j${h.slice(1)}`); own[d.id] = { rows: [['V1', 'supply', { '+': 'FP1', '-': 'FN1' }], ['U1', d.id, at]], wires: [['FP20', side(at.VCC)], ['FN5', side(at.GND)]] }; }
const plan = (def) => own[def] ?? (({ parts, jumpers, instruments, size }) => ({ size, rows: parts.map((p) => [p.ref, p.def, Object.fromEntries(Object.entries(p.board).map(([k, l]) => [k, l.join(' ')])), p.params, def === 'relay' && p.def === 'switch' ? 1 : p.control]), wires: [...jumpers.map((j) => [j.from, j.to]), ...instruments.filter((q) => q.mode?.startsWith('A')).map((q) => [q.red, q.black])] }))(circuits[from[def]]);
/** ცვლადი სიგნალი პანელზე ყოველ წამს სხვაა, ამიტომ მნიშვნელობას არ ვადარებთ. */
const moving = new Set([...library.keys()].filter((d) => plan(d).rows.some((r) => r[1] === 'generator' || r[1] === 'microphone')));
const units = { p: 1e-12, n: 1e-9, µ: 1e-6, μ: 1e-6, m: 1e-3, k: 1e3, M: 1e6 }, number = (t) => { const m = /([-−]?[\d.]+)\s*([pnµμmkM]?)(V|A|W)/.exec(t.replace(/\u00a0/g, ' ')); return m ? Number(m[1].replace('−', '-')) * (units[m[2]] ?? 1) : NaN; };

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
async function table(def) {
  const issues = [], ctx = await browser.newContext({ viewport: { width: 1240, height: 740 } }); await ctx.addInitScript(() => { if (!localStorage['wredebi.level']) { localStorage['wredebi.level'] = 'pro'; localStorage['wredebi.pane'] = 'board'; } }); const pg = await ctx.newPage(); let where = ''; const say = (t) => { if (process.env.DEBUG) console.log('  !', where, t); issues.push(`${where}: ${t}`); };
  pg.on('pageerror', (x) => say(`შეცდომა გვერდზე: ${(x.stack ?? x.message).slice(0, 300)}`)); pg.on('console', (m) => { if (m.type() === 'error') say(`კონსოლი: ${m.text().slice(0, 200)}`); }); pg.setDefaultTimeout(8000);
  await pg.goto(`${home}#workshop`); await sleep(700); await pg.getByRole('button', { name: 'ზემოდან', exact: true }).click({ timeout: 40000 }); await sleep(300);
  const project = () => pg.evaluate(() => JSON.parse(localStorage['wredebi.project'] ?? 'null')), part = async (ref) => (await project())?.parts.find((q) => q.ref === ref), notice = async () => (await pg.locator('.notice').allInnerTexts()).join(' '), stage = () => pg.locator('.stage').boundingBox(), key = async (k) => { await pg.keyboard.press(k); await sleep(80); };
  let map; /** ხვრელის ადგილი ეკრანზე: კურსორთან გამოსული სახელებით ვპოულობთ. */
  const calibrate = async () => {
    const r = await stage(), found = []; await key('Escape'); for (let i = 1; i < 60 && found.length < 14; i++) { const x = r.x + r.width * (0.1 + 0.8 * ((i * 0.618) % 1)), y = r.y + r.height * (0.25 + 0.5 * ((i * 0.381) % 1)); await pg.mouse.move(x, y); await sleep(40); const t = await pg.evaluate(() => { const o = document.querySelector('.tip'); return o.hidden ? '' : o.textContent; }); if (B.isHole(t)) found.push([B.holeOf(t), x, y]); }
    const fit = (h, s) => { const n = found.length, a = found.reduce((q, f) => q + f[0][h], 0) / n, b = found.reduce((q, f) => q + f[s], 0) / n, k = found.reduce((q, f) => q + (f[0][h] - a) * (f[s] - b), 0) / found.reduce((q, f) => q + (f[0][h] - a) ** 2, 0); return (v) => b + k * (v - a); }; if (found.length < 6) throw new Error('დაფის ხვრელები ვერ ვიპოვე'); map = [fit('x', 1), fit('z', 2)];
  };
  const at = (x, z) => [map[0](x), map[1](z)], hole = (id) => { const h = B.holeOf(id); return at(h.x, h.z); };
  const drag = async (a, b) => { await pg.mouse.move(...a); await pg.mouse.down(); await pg.mouse.move((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, { steps: 2 }); await pg.mouse.move(...b, { steps: 2 }); await sleep(40); await pg.mouse.up(); await sleep(100); };
  const palette = async (id) => { const h = pg.locator('.palette h2 button', { hasText: defOf(id).group }); if ((await h.getAttribute('aria-expanded')) !== 'true') await h.click(); const q = pg.locator('.palette').getByRole('button', { name: defOf(id).name, exact: true }); await q.scrollIntoViewIfNeeded(); const r = await q.boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
  /** პანელიდან დაფამდე გადატანა; turns: რამდენჯერ დავაჭიროთ R-ს. */
  const bring = async (id, to, turns = 0) => { await pg.mouse.move(...(await palette(id))); await pg.mouse.down(); await pg.mouse.move(to[0] - 20, to[1] - 14, { steps: 2 }); for (let i = 0; i < turns; i++) await key('r'); await pg.mouse.move(...to, { steps: 2 }); await sleep(50); await pg.mouse.up(); await sleep(140); };
  const run = async (on) => { const b = pg.locator('.run'); if (((await b.getAttribute('aria-pressed')) === 'true') !== on) await b.click(); await sleep(on ? 900 : 200); };
  const same = (a, b) => Object.keys(b).every((k) => [...(a?.[k] ?? [])].sort().join() === (Array.isArray(b[k]) ? [...b[k]] : b[k].split(' ')).sort().join());
  const text = async () => { const t = await pg.evaluate(() => document.querySelector('.workshop')?.innerText ?? 'სახელოსნო გაქრა'), m = /.{0,25}(NaN|undefined|Infinity|\[object|სახელოსნო გაქრა).{0,25}/.exec(t); if (m) say(`უცნაური ტექსტი „${m[0].replace(/\s+/g, ' ')}“`); };
  const point = async (q) => { const [x, z] = B.middle(q.board); return at(x, z); };
  return { pg, issues, set where(v) { where = v; if (process.env.DEBUG) console.log(new Date().toISOString().slice(14, 19), v); }, say, project, part, notice, key, calibrate, at, hole, drag, palette, bring, run, same, text, point, close: () => ctx.close() };
}

/** 1. კომპონენტის გადატანა, შემობრუნება, გაუქმება და წაშლა. */
async function handle(def) {
  const t = await table(def), d = defOf(def), two = B.twoRow(d), ref = `${d.refPrefix}1`; let q;
  try {
    t.where = 'დაფაზე დადება';
    if (isSource(def)) {
      const p = await t.palette(def); await t.pg.mouse.click(...p); await sleep(300); q = await t.part(ref); if (!q) return t.say('პანელში დაჭერით არ დაემატა'), t.issues; await t.calibrate();
      t.where = 'სადენის გადატანა'; await t.drag(t.hole(q.board['+'][0]), t.hole('BP7')); if ((await t.part(ref)).board['+'][0] !== 'BP7') t.say(`პლიუსის სადენი არ გადავიდა: ${JSON.stringify((await t.part(ref)).board)}`);
      t.where = 'მოწყობილობის გადატანა'; const [x, z] = q.at ?? B.HOME; await t.drag(t.at(x, z), t.at(x + 6, z - 12)); const m = await t.part(ref); if (!m.at || Math.hypot(m.at[0] - x - 6, m.at[1] - z + 12) > 3) t.say(`მოწყობილობა არ გადაადგილდა: ${m.at}`);
    } else {
      await t.calibrate(); const spots = two ? [['e10', 0], ['b8', 0], ['i20', 0], ['f16', 1]] : [['c8', 0], ['h15', 0], ['h12', 2]];
      for (const [h, r] of spots) { t.where = `დადება: ${h}, R × ${r}`; await t.bring(def, t.hole(h), r); q = await t.part(ref); if (!q) { t.say(`არ დაიდო. ${await t.notice()}`); await t.key('Escape'); continue; } if (B.shorts(d, q.board)) t.say(`ფეხები ერთმანეთს უერთდება: ${JSON.stringify(q.board)}`); if (shots && h === spots[0][0]) await t.pg.screenshot({ path: resolve(shots, `w-${def}.png`) }); if (h !== spots.at(-1)[0]) { await t.key('Delete'); if (await t.part(ref)) t.say('Delete-ით არ წაიშალა'); } }
      if (!q) return t.issues; t.where = 'გადატანა'; const was = q.board, [x, z] = B.middle(was); await t.key('Escape');
      for (const [dx, dz] of [[3, 0], [-5, two ? 2 : -1]]) { const a = await t.part(ref), [mx, mz] = B.middle(a.board), lift = two ? 0 : d.id === 'lamp' ? -9 : d.place.kind !== 'flex' ? -3 : d.place.span < 6 ? -5 : 0; /* მოკლეფეხიანი კორპუსი ზედხედში ფეხების ზემოთ წევს */ await t.drag(t.at(mx, mz + lift), t.at(mx + dx * B.PITCH, mz + lift + dz * B.PITCH)); const b = await t.part(ref); if (t.same(b.board, a.board)) t.say(`ადგილიდან არ დაიძრა (${dx}, ${dz}): ${JSON.stringify(a.board)} ${await t.notice()}`); else { const [nx] = B.middle(b.board); if (Math.abs(nx - mx - dx * B.PITCH) > 2) t.say(`სხვა ადგილას დაჯდა: ${JSON.stringify(b.board)}`); if (B.shorts(d, b.board)) t.say('გადატანის შემდეგ ფეხები ერთმანეთს უერთდება'); } }
      t.where = 'შემობრუნება'; let b = (await t.part(ref)).board; for (let i = 0; i < 4; i++) { await t.key('r'); const n = (await t.part(ref)).board; if (t.same(n, b)) { t.say(`R არ მუშაობს (${i + 1}): ${JSON.stringify(b)} ${await t.notice()}`); break; } if (B.shorts(d, n)) t.say(`შემობრუნების შემდეგ ფეხები ერთმანეთს უერთდება: ${JSON.stringify(n)}`); b = n; }
      t.where = 'დაკავებულ ადგილას დადება'; const mid = await t.point(await t.part(ref)), count = (await t.project()).parts.length; if (two || d.place.kind === 'rigid') { await t.bring(def, two ? mid : t.hole(Object.values(b)[0][0])); const n = (await t.project()).parts, used = n.flatMap((q) => [...Object.values(q.board).flat(), ...B.idlePins(d, q.board)]); if (n.length > count && new Set(used).size !== used.length) t.say('ერთმანეთზე დაიდო ორი კომპონენტი'); await t.key('Escape'); }
      void x; void z;
    }
    t.where = 'გაუქმება და წაშლა'; const before = (await t.project()).parts.length; const all = (name) => t.pg.evaluate(async (n) => { const b = [...document.querySelectorAll('.toolbar button')].find((x) => x.textContent === n); for (let i = 0; i < 80 && !b.disabled; i++) { b.click(); await new Promise((r) => setTimeout(r, 0)); } }, name); await all('უკან'); if ((await t.project()).parts.length) t.say('„უკან“ ცარიელ დაფამდე არ მივიდა'); await all('წინ'); if ((await t.project()).parts.length !== before) t.say('„წინ“ კომპონენტს არ აბრუნებს');
    await t.text();
  } catch (x) { t.say(`გაჩერდა: ${String(x.message).split('\n')[0]}`); } await t.close(); return t.issues;
}

/** 2. წრედის აწყობა ნულიდან და მუშაობის შემოწმება. */
async function work(def) {
  const t = await table(def), { rows, wires, size } = plan(def), { pg } = t; let me;
  try {
    if (size) { t.where = 'დაფის ზომა'; await pg.locator('.sizes button', { hasText: { mini: 'მცირე', full: 'დიდი' }[size] }).click(); await sleep(700); if ((await t.project()).size !== size) t.say('დაფა არ შეიცვალა'); }
    for (const [, id] of rows.filter((r) => isSource(r[1]))) { t.where = `${id}: მიერთება`; await pg.mouse.click(...(await t.palette(id))); await sleep(250); } await t.calibrate();
    for (const [ref, id, want, params = {}, control] of [...rows].sort((a, b) => isSource(b[1]) - isSource(a[1]) || a[0].localeCompare(b[0], undefined, { numeric: true }))) {
      const d = defOf(id), board = Object.fromEntries(Object.entries(want).map(([k, v]) => [k, v.split(' ')])), holes = Object.values(board).flat(); t.where = `${ref} (${id})`;
      const legs = async () => { for (let n = 0; n < 3; n++) for (const [k, l] of Object.entries(board)) { const now = (await t.part(ref)).board; if (now[k][0] !== l[0] && !Object.values(now).flat().includes(l[0])) { await t.drag(t.hole(now[k][0]), t.hole(l[0])); } } };
      if (isSource(id)) await legs();
      else if (d.place.kind === 'rigid') { const r = B.turnOf(d, board); await t.bring(id, B.twoRow(d) ? t.at(...B.middle(board)) : t.hole(holes[0]), r / 90); }
      else { const p = await t.project() ?? emptyProject(), first = d.place.pins[0], ok = (h, r) => { const b = B.placeAt(d, B.holeOf(h), r, size); return b && B.fits(p, d, b); }, start = [0, 90, 180, 270].map((r) => [board[first][0], r]).find(([h, r]) => ok(h, r)) ?? B.holesOn(size).map((h) => [h.id, 0]).find(([h, r]) => ok(h, r)); await t.bring(id, t.hole(start[0]), start[1] / 90); if (await t.part(ref)) await legs(); }
      const q = await t.part(ref); if (!q) { t.say(`არ დაიდო. ${await t.notice()}`); continue; } if (!t.same(q.board, want)) t.say(`სხვა ხვრელებშია: ${JSON.stringify(q.board)}, საჭიროა ${JSON.stringify(want)}. ${await t.notice()}`);
      if (!isSource(id) && !(await pg.locator('.side h2 small', { hasText: ref }).count())) { t.say('დადების შემდეგ პანელი არ გაიხსნა'); continue; }
      if (isSource(id) && Object.entries(params).some(([k, v]) => q.params[k] !== v)) { await pg.mouse.click(...t.at(...(q.at ?? B.HOME))); await sleep(200); }
      for (const [k, v] of Object.entries(params)) { const f = d.params.find((x) => x.key === k); if (q.params[k] === v || !f) continue; const box = pg.locator('.side label', { hasText: f.label }).first(); if (f.options) await box.locator('select').selectOption(String(v)); else { await box.locator('input').first().fill(String(v)); await t.key('Enter'); } const now = (await t.part(ref)).params[k]; if (Math.abs(now - v) > Math.abs(v) * 1e-3 + 1e-15) t.say(`პარამეტრი ${f.label}: ${now}, საჭიროა ${v}`); }
      if (control !== undefined) { if (d.control.kind === 'slider') await pg.locator('.side label.range', { hasText: d.control.label }).locator('input').fill(String(control)); else if (control) await pg.locator('.side button.wide').first().click(); } if (id === def) me ??= ref;
    }
    t.where = 'სადენები'; await t.key('Escape'); await t.key('w'); if (!(await pg.getByRole('button', { name: 'სადენი', exact: true }).getAttribute('aria-pressed') === 'true')) { t.say('კლავიში W სადენს არ რთავს'); await pg.getByRole('button', { name: 'სადენი', exact: true }).click(); } for (const [a, b] of wires) { await pg.mouse.click(...t.hole(a)); await sleep(40); await pg.mouse.click(...t.hole(b)); await sleep(80); if (!(await t.project()).jumpers.some((j) => [j.from, j.to].sort().join() === [a, b].sort().join())) { t.say(`${a}–${b} არ დაიდო. ${await t.notice()}`); await t.key('Escape'); await t.key('w'); } } await t.key('Escape'); await t.key('Escape');
    t.where = 'ჩართვა'; await t.run(true); const d = defOf(def), q = await t.part(me), open = async () => { if (await pg.locator('.side h2 small', { hasText: me }).count()) return; if (isSource(def)) await pg.mouse.click(...t.at(...(q.at ?? B.HOME))); else { const [x, z] = B.middle(q.board); for (const dz of [0, -3, -6, -9, 3]) { await pg.mouse.click(...t.at(x, z + dz)); await sleep(80); if (await pg.locator('.side h2 small', { hasText: me }).count()) break; } } await sleep(200); };
    const compare = async (what) => {
      t.where = what; await sleep(1300); const bad = await pg.locator('.notice.bad').allInnerTexts(); if (bad.length) t.say(bad.join(' ')); await t.text(); if (!(await pg.locator('.side h2 small', { hasText: me }).count())) return t.say(`${me} დაჭერით არ მოინიშნა`);
      const p = await t.project(), sim = new Simulation(p); for (let i = 0; i < 4000; i++) sim.tick(1e-3); const r = sim.readings.get(q.uuid), seen = Object.fromEntries((await pg.locator('.side .panel dl div:has(dt)').evaluateAll((l) => l.map((x) => [x.querySelector('dt').textContent, x.querySelector('dd').textContent])))), list = def === 'nano' ? await pg.locator('.pinout > div:not(.usb)').allInnerTexts().then((l) => l.flatMap((x) => { const [a, m, n, b] = x.split('\n').map((y) => y.trim()).filter(Boolean); return [[m, a], [n, b]]; }).filter(([n]) => n !== 'D13').map(([n, x]) => [n, number(x), r.v[({ TX1: 'TX', RX0: 'RX', REF: 'AREF' })[n] ?? n] - r.v.GND])) : d.box ? await pg.locator('.pintable span').allInnerTexts().then((l) => d.pins.map((k, i) => [k.id, number((l[i] ?? '').replace(/^\s*\d+\s*/, '').replace(/^\S+?\s*(?=-?[\d.]+\s*[a-zµ]?V)/, '')), r.v[k.id]])) : d.pins.length === 2 ? [['ძაბვა', number(seen['ძაბვა'] ?? ''), r.v[d.pins[0].id] - r.v[d.pins[1].id]], ['დენი', number(seen['დენი'] ?? ''), Math.abs(r.i[d.pins[0].id])]] : d.pins.map((k) => [k, d.pins.some((o) => o !== k && o.label === k.label) ? `${k.label} ${k.id}` : k.label]).map(([k, n]) => [n, number(seen[n] ?? ''), r.v[k.id]]);
      for (const [n, a, b] of list) { if (Number.isNaN(a)) t.say(`${n}: პანელზე მნიშვნელობა არ ჩანს`); else if (!moving.has(def) && Math.abs(a - b) > Math.abs(b) * 0.04 + (n === 'დენი' ? 2e-6 : 0.02)) t.say(`${n}: პანელზე ${a}, გამოთვლით ${b.toPrecision(4)}`); } if (moving.has(def) && !isSource(def) && d.pins.length === 2) { const v = number(seen['ცვლადი ძაბვა (RMS)'] ?? seen['ცვლადი დენი (RMS)'] ?? ''); if (!(v > 1e-6)) t.say(`ცვლადი ძაბვა არ ჩანს: ${JSON.stringify(seen)}`); } return Object.values(seen).join(' ');
    };
    if (isSource(def) && !q.at) q.at = undefined; const start = (await t.part(me)).control ?? 0; await open(); if (d.control?.kind === 'toggle' && def !== 'nano' && ((await t.part(me)).control ?? 0) === start) t.say('დაჭერით არ გადაირთო'); const one = await compare('ჩვენება'); if (shots) await pg.screenshot({ path: resolve(shots, `w-${def}-on.png`) });
    if (d.control) { const c = d.control; let two; if (c.kind === 'slider') { const s = pg.locator('.side label.range', { hasText: c.label }).locator('input'); for (const v of [c.min, c.max]) { await s.fill(String(v)); two = await compare(`${c.label}: ${v}`); if (two === one && !moving.has(def)) one === two && v === c.max && t.say('სრიალა ჩვენებას არ ცვლის'); } } else if (c.kind === 'toggle') { if (def === 'nano') await pg.locator('.side button.wide', { hasText: c.label }).click(); else await pg.mouse.click(...(await t.point(q))); await sleep(200); two = await compare('გადართვის შემდეგ'); if (two === one) t.say('გადართვა ჩვენებას არ ცვლის'); } else { await pg.mouse.move(...(await t.point(q))); await pg.mouse.down(); await sleep(200); two = await compare('ღილაკი დაჭერილია'); await pg.mouse.up(); await sleep(200); if (two === one) t.say('ღილაკი ჩვენებას არ ცვლის'); if ((await t.part(me)).control) t.say('აშვებისას ღილაკი დაჭერილი დარჩა'); } }
    t.where = 'გაჩერება'; await t.run(false); await t.text();
  } catch (x) { t.say(`გაჩერდა: ${String(x.message).split('\n')[0]}`); } if (shots && t.issues.length) await pg.screenshot({ path: resolve(shots, `w-${def}-FAIL.png`) }).catch(() => {}); await t.close(); return t.issues;
}
/** 3. ყველა კომპონენტი სქემაზე: დადება, შემობრუნება, სარკე და წაშლა. */
async function sheet() {
  const t = await table('resistor'), { pg } = t; try {
    await pg.getByRole('button', { name: 'სქემა', exact: true }).click(); await sleep(300); const r = await pg.locator('.sheetpane').boundingBox();
    for (const d of [...library.values()].filter((q) => !q.retired)) { t.where = `სქემა, ${d.id}`; await pg.mouse.move(...(await t.palette(d.id))); await pg.mouse.down(); await pg.mouse.move(r.x + r.width / 2, r.y + r.height / 2, { steps: 3 }); await pg.mouse.up(); await sleep(120); const last = async () => (await t.project())?.parts.at(-1); const q = await last(); if (q?.def !== d.id || !q.sch) { t.say('არ დაიდო'); await t.key('Escape'); continue; } await t.key('r'); const a = (await last()).sch; if (a.rot === q.sch.rot) t.say('R არ მუშაობს'); await t.key('m'); if (!!(await last()).sch.mirror === !!a.mirror) t.say('M არ მუშაობს'); await t.text(); await t.key('Delete'); if ((await t.project()).parts.length) t.say('Delete არ მუშაობს'); await t.key('Escape'); }
  } catch (x) { t.say(`გაჩერდა: ${String(x.message).split('\n')[0]}`); } await t.close(); return t.issues;
}
let bad = 0; if (!wanted.length || wanted.includes('sheet')) { const l = await sheet(); if (l.length) bad++; console.log(l.length ? '✗ სქემის ფურცელი' : '✓ სქემის ფურცელი'); l.forEach((x) => console.log(`    ${x}`)); }
for (const def of [...library.keys()].filter((k) => !library.get(k).retired && (!wanted.length || wanted.includes(k)))) { const s = Date.now(), l = [...(process.env.PART === '2' ? [] : await handle(def)), ...(process.env.PART === '1' ? [] : await work(def))]; if (l.length) bad++; console.log(`${l.length ? '✗' : '✓'} ${def} – ${defOf(def).name}, ${((Date.now() - s) / 1000).toFixed(0)} s`); l.forEach((x) => console.log(`    ${x}`)); }
void defaults; await browser.close(); await vite.close(); console.log(bad ? `შეცდომა ${bad} კომპონენტშია` : 'ყველა კომპონენტი მუშაობს'); process.exit(bad ? 1 : 0);
