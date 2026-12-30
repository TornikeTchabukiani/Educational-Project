/*
 * E2E: ყველა მზა ცდას ნამდვილი ბრაუზერი თავიდან ბოლომდე გადის, მაუსით, სრიალებითა და ღილაკებით, როგორც მოსწავლე.
 * სცენარი ცალკე არ იწერება: src/lab/solutions.ts-ის ამოხსნა ჯერ ეკრანის გარეშე სრულდება, მისი მოქმედებები კი აქ მეორდება.
 * ამიტომ ახალი ცდა ამ შემოწმებაშიც თავისით ხვდება.
 *
 * გაშვება:  npm run build
 *           npm i --no-save playwright && npx playwright install chromium
 *           node tests/e2e/play.mjs            ყველა ცდა
 *           node tests/e2e/play.mjs hertz gap  მხოლოდ დასახელებული
 *           WILD=1 …                           ცდის ნაცვლად 30 შემთხვევითი მოქმედება: გვერდი არ უნდა გაფუჭდეს
 *           SHOTS=საქაღალდე                    ყოველი ნაბიჯის სურათი
 */
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { createServer } from 'vite';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..'), shots = process.env.SHOTS, wanted = process.argv.slice(2), page0 = process.env.PAGE ?? pathToFileURL(resolve(root, 'dist/index.html')).href;
if (shots) mkdirSync(shots, { recursive: true });
const vite = await createServer({ root, configFile: false, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true } }), load = (p) => vite.ssrLoadModule(p);
const { experiments } = await load('/src/lab/experiments.ts'), { solutions } = await load('/src/lab/solutions.ts'), { Bench } = await load('/src/lab/bench.ts'), { labItems } = await load('/src/lab/items.ts'), { labParts } = await load('/src/lab/parts.ts'), { rigs, isRig, paramOf } = await load('/src/lab/rigs.ts'), { TABLE, MAG } = await load('/src/lab/types.ts'), Y0 = TABLE.y;

/** იგივე Bench, რომელიც ყველა გარე მოქმედებას იწერს. */
class Tape extends Bench {
  ops = []; deep = 0;
  note(op, run) { if (!this.deep) this.ops.push(op); const from = this.time; this.deep++; try { return run(); } finally { this.deep--; op.time = this.time - from; } }
}
const taped = {
  move: (b, [def, x, z, n = 0]) => ({ def, n, x, z, from: [b.get(def, n).x, b.get(def, n).z] }), set: (b, [def, c, n = 0]) => ({ def, n, c }), par: (b, [def, c, n = 0]) => ({ def, n, c }), log: (b, [def, n = 0]) => ({ def, n }), add: (b, [def, x, z]) => ({ def, x, z }), remove: (b, [q]) => ({ def: q.def, n: b.all(q.def).indexOf(q) }),
  layers: (b, [c]) => ({ c }), mark: (b, [q]) => ({ def: q.def, n: 0, x: q.x, z: q.z }), fire: () => ({ def: 'particle', n: 0 }), drop: () => ({ def: 'pipe', n: 0 }), pass: (b, [speed]) => ({ def: 'coil', n: 0, speed }), droplet: () => ({ def: 'millikan', n: 0 }), wait: (b, [, until]) => ({ until: !!until }),
  act: (b, [def, i]) => ({ def, n: 0, i, text: rigs[def].acts[i].text(paramOf(rigs[def], b.get(def)), b.state(def)) }),
};
for (const [k, f] of Object.entries(taped)) Tape.prototype[k] = function (...a) { return this.note({ k, ...f(this, a) }, () => Bench.prototype[k].apply(this, a)); };

const browser = await chromium.launch({ executablePath: process.env.CHROMIUM, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const report = [], sleep = (t) => new Promise((r) => setTimeout(r, t));

async function play(e) {
  const issues = [], ctx = await browser.newContext({ viewport: { width: 1240, height: 740 } }), pg = await ctx.newPage(); let where = 'დასაწყისი'; const say = (t) => { if (process.env.DEBUG) console.log('  !', t); issues.push(`${where}: ${t}`); };
  pg.on('pageerror', (x) => say(`შეცდომა გვერდზე: ${(x.stack ?? x.message).slice(0, 300)}`)); pg.on('console', (m) => { if (m.type() === 'error') say(`კონსოლი: ${m.text().slice(0, 200)}`); }); pg.setDefaultTimeout(15000);
  const project = () => pg.evaluate(() => JSON.parse(localStorage['gonieri.lab'])), item = async (def, n) => (await project()).items.filter((q) => q.def === def)[n], card = pg.locator('.labobj');
  const passed = () => pg.evaluate((all) => { const t = document.querySelector('.labnow .step i')?.textContent; return t ? Number(t.split('/')[0]) - 1 : document.querySelector('.labnow .end') ? all : -1; }, e.steps.length);
  const high = (q) => (['magnet', 'iron', 'compass', 'hall', 'coil', 'wire'].includes(q.def) ? MAG.y : q.def === 'cage' ? (q.lift ? 38 : 20) : q.def === 'bits' ? 8 : Y0);
  /** მაგიდის წერტილი ეკრანზე ზედხედში. */
  const spot = async (x, z, h = Y0) => { const { r, side } = await pg.evaluate(() => { const b = document.querySelector('.stage').getBoundingClientRect(); return { r: { x: b.x, y: b.y, width: b.width, height: b.height }, side: document.querySelector('.labshowhead[aria-expanded=true]') ? 258 : 0 }; }), d = 440 * Math.max(1, 1.62 / ((r.width - side) / r.height)), k = ((r.height / 2 / (d * Math.tan((5 * Math.PI) / 180))) * d) / (d - (h - Y0)); return [r.x + (r.width - side) / 2 + x * k, r.y + r.height / 2 + z * k]; };
  const close = async () => { const p = await pg.evaluate(() => { const b = document.querySelector('.labobj .labhead .x')?.getBoundingClientRect(); return b && [b.x + b.width / 2, b.y + b.height / 2]; }); if (p) { await pg.mouse.click(...p); await sleep(60); } };
  /** რაც საგანს ფარავს, მოსწავლემ უნდა მოაშოროს. */
  const clear = async (p) => { for (let i = 0; i < 25; i++) { const top = await pg.evaluate(([x, y]) => { const o = document.elementFromPoint(x, y); return !o ? 'ეკრანს გარეთ' : o.tagName === 'CANVAS' ? '' : o.closest('.thought') ? 'thought' : o.className || o.tagName; }, p); if (!top) return true; if (top === 'thought' && i > 12) { await pg.locator('.thought .x').click().catch(() => {}); say('ღრუბელი საგანს ფარავდა'); } await sleep(120); if (i === 24) { if (shots) await pg.screenshot({ path: resolve(shots, `${e.id}-cover.png`) }); say(`საგანს ფარავს: ${top}`); } } return false; };
  const named = (def) => labItems[def].name, single = async () => (await project()).items.length === 1;
  const pick = async (o) => {
    const q = await item(o.def, o.n ?? 0); if (!q) { say(`${o.def} მაგიდაზე აღარ არის`); return; } if ((await single()) && (await card.count())) return; if (picked === q.uuid && (await card.count())) return;
    for (let i = 0; i < 3; i++) { await close(); const p = await spot(q.x, q.z, high(q)); await clear(p); await pg.mouse.click(...(q.def === 'cage' && !q.lift ? await spot(q.x + 8, q.z, 38) : p)); await sleep(200); if (await card.count()) { picked = q.uuid; return; } } if (shots) await pg.screenshot({ path: resolve(shots, `${e.id}-pick.png`) }); say(`${o.def} ვერ მოინიშნა`);
  }; let picked = '';
  /** დანადგარის ის ნაწილი, რომელსაც მოქმედება ეკუთვნის: კურსორს ვატარებთ, სანამ მისი სახელი არ გამოჩნდება. */
  const named2 = (h, k) => h === k.name || (!!k.role && ['ანოდი', 'კათოდი'].includes(h) && (h === 'კათოდი') === (k === labParts.bath.right));
  const maps = {}, side = async (def, own) => {
    const k = Object.values(labParts[def] ?? {}).find(own); if (!labParts[def]) return; if (!k) return say(`${def}: ამ მოქმედებას არც ერთი ნაწილი არ ფლობს`); if ((await card.count()) && named2(await card.locator('h2').innerText(), k)) return;
    const free = (p) => pg.evaluate(([x, y]) => document.elementFromPoint(x, y)?.tagName === 'CANVAS', p), press = async (p) => { if (!(await free(p))) await close(); if (!(await free(p))) return false; await pg.mouse.click(...p); await sleep(150); return (await card.count()) && named2(await card.locator('h2').innerText(), k); };
    if (maps[k.name] && (await press(maps[k.name]))) return;
    await close(); // ბარათი ნაწილს არ უნდა ფარავდეს
    // ერთი გავლა ყველა ნაწილის ადგილს პოულობს, რომ ცივდება თუ იმუხტება რამე, დრო აღარ დაიკარგოს
    const found = await pg.evaluate(() => { const c = document.querySelector('.stage canvas'), r = c.getBoundingClientRect(), all = {}; for (let y = r.y + 40; y < r.bottom - 10; y += 8) for (let x = r.x + 10; x < r.right - 10; x += 8) { if (document.elementFromPoint(x, y) !== c) continue; c.dispatchEvent(new PointerEvent('pointermove', { clientX: x, clientY: y, pointerType: 'mouse', bubbles: true })); if (c.title) (all[c.title] ??= []).push([x, y]); } return all; });
    for (const [name, l] of Object.entries(found)) maps[name] = l[Math.floor(l.length / 2)]; const spots = [...(found[k.name] ?? []), ...Object.values(k.touch ?? {}).filter((t) => t.act === undefined).flatMap((t) => found[t.name] ?? [])];
    for (const n of [0.5, 0.25, 0.75]) { const p = spots[Math.floor(spots.length * n)]; if (!p) break; if (await press(p)) { maps[k.name] = p; return; } }
    say(`${def}: ნაწილი „${k.name}“ ვერ მოინიშნა`);
  };
  const button = async (t, exact = true) => { await card.getByRole('button', { name: t, exact }).first().click({ timeout: 45000 }); await sleep(120); };
  const slide = async (name, v) => { await card.locator('label.range', { hasText: name }).first().locator('input').fill(String(v)); await sleep(120); };
  const param = async (def, key, v) => { const x = labItems[def].params.find((p) => p.key === key); if (x.options) await card.locator('.field', { hasText: x.name }).getByRole('button', { name: x.options.find(([k]) => k === v)[1], exact: true }).click(); else await slide(x.name, v); await sleep(120); };
  const book = async () => { if (!(await pg.locator('.labbook[data-open]').count())) await pg.locator('.labbookhead').click(); await sleep(150); };
  const act = {
    async move(o) { const q = await item(o.def, o.n), goal = [Math.max(-TABLE.w, Math.min(TABLE.w, o.x)), Math.max(-TABLE.d, Math.min(TABLE.d, o.z))]; if (Math.hypot(q.x - o.x, q.z - o.z) < 0.15) return; await close(); picked = ''; if (await pg.locator('.labbook[data-open]').count()) { await pg.locator('.labbookhead').click(); await sleep(350); }
      const h = high(q), a = await spot(q.x, q.z, h), b = await spot(...goal, h); await clear(a); await pg.mouse.move(...a); await pg.mouse.down(); await pg.mouse.move(...b, { steps: 3 }); await sleep(60); await pg.mouse.up(); await sleep(150); const now = await item(o.def, o.n); if (Math.hypot(now.x - q.x, now.z - q.z) < 0.01) { const m = bench.all(o.def)[o.n]; if (o.from && m && Math.hypot(m.x - o.from[0], m.z - o.from[1]) > 0.3) say(`${o.def} ადგილიდან ვერ დაიძრა`); } else if (process.env.DEBUG) console.log('   ', o.def, [now.x, now.z].map((v) => v.toFixed(1)), 'მიზანი', goal.map((v) => v.toFixed(1))); },
    async set(o) { for (const [k, v] of Object.entries(o.c)) { const q = await item(o.def, o.n); if (!q) return say(`${o.def} აღარ არის`); if (q[k] === v || (v === undefined && !q[k])) continue; await pick(o); if (o.def === 'balance' && ['head', 'q', 'q2'].includes(k)) await side(o.def, (x) => x.params?.includes(k));
      if (k === 'rot') { for (let i = 0; i < 24; i++) { const r = (((v - (await item(o.def, o.n)).rot) % 360) + 540) % 360 - 180; if (Math.abs(r) < 8) break; await card.getByRole('button', { name: r > 0 ? '↻ 15°' : '↺ 15°' }).or(card.getByLabel(r > 0 ? 'შემობრუნება საათის ისრის მიმართულებით' : 'შემობრუნება საათის ისრის საპირისპიროდ')).first().click(); await sleep(60); } }
      else if (k === 'ground') await button(v ? 'თითის შეხება' : 'თითის მოცილება'); else if (k === 'lift') { await button(v ? 'აწევა' : 'დაშვება'); await sleep(900); }
      else if (k === 'head') await slide('თავის შემობრუნება', v); else if (k === 'speed') await slide('საწყისი სიჩქარე', v); else if (k === 'q2') await slide('მოძრავი ბურთულის მუხტი', v);
      else if (k === 'q' && o.def === 'balance') { if (Math.abs(v - q.q / 2) < 0.01) await button('უძრავის მუხტის განახევრება'); else await slide('უძრავი ბურთულის მუხტი', v); } else if (k === 'q' && o.def === 'particle') await button(v < 0 ? 'ელექტრონი' : 'პროტონი'); else if (k === 'q' && !labItems[o.def].charge) await button('განმუხტვა'); else if (k === 'q') await slide('მუხტი', Math.round(v)); else say(`უცნობი ცვლილება ${k}`); } },
    async par(o) { await pick(o); for (const [k, v] of Object.entries(o.c)) { await side(o.def, (x) => x.params?.includes(k)); await param(o.def, k, v); } },
    async log(o) { await pick(o); await side(o.def, (x) => x.record); await button('გაზომვის ჩაწერა'); }, async mark(o) { await act.move(o); await pick(o); await button('წერტილის მონიშვნა'); }, async act(o) { await pick(o); await side(o.def, (x) => x.acts?.includes(o.i)); await button(o.text); await sleep(200); },
    async fire(o) { await pick(o); await button('გაშვება'); await sleep(o.time * 1000 + 500); }, async drop(o) { await pick(o); await side(o.def, (x) => x.acts?.length); await button('მაგნიტის ჩაგდება'); await card.getByRole('button', { name: 'მაგნიტის ჩაგდება' }).waitFor({ timeout: 60000 }); await sleep(200); },
    async pass(o) { await pick(o); await card.locator('.chips').getByRole('button', { name: String(o.speed), exact: true }).click(); await button('მაგნიტის გატარება'); await sleep(400); await pg.waitForFunction(() => [...document.querySelectorAll('.labobj button')].some((b) => b.textContent === 'მაგნიტის გატარება' && !b.disabled), undefined, { timeout: 60000 }); },
    async layers(o) { for (const [k, v] of Object.entries(o.c)) { const h = pg.locator('.labshowhead[aria-expanded=false]'); if (await h.count()) { await h.click(); await sleep(300); } const all = await pg.evaluate(() => [...document.querySelectorAll('.labshow label')].map((x) => x.textContent)); const i = all.findIndex((t) => t === (names.find(([n]) => n === k) ?? [])[1]); if (i < 0) say(`ფენა ${k} სიაში არ არის`); else await pg.locator('.labshow label').nth(i).locator('input').setChecked(v); await sleep(600); } },
    async add(o) { const had = (await project()).items.length, g = labItems[o.def].group, h = pg.locator('.palette h2 button', { hasText: g }); if ((await h.getAttribute('aria-expanded')) !== 'true') await h.click(); const r = await pg.locator('.palette').getByRole('button', { name: named(o.def), exact: true }).boundingBox(); await pg.mouse.move(r.x + r.width / 2, r.y + r.height / 2); await pg.mouse.down(); await pg.mouse.move(...(await spot(o.x, o.z)), { steps: 8 }); await pg.mouse.up(); await sleep(300); if ((await project()).items.length !== had + 1) say(`${o.def} არ დაემატა`); picked = ''; },
    async remove(o) { await pick(o); await button('წაშლა'); picked = ''; },
    async choose(o) { await pick(o); const scope = pg.locator('.labscope'), line = card.locator('[role=status]'); for (let i = 0; i < 80 && (await line.innerText()).includes('აირჩიეთ'); i++) { const r = await scope.boundingBox(); await pg.mouse.click(r.x + r.width * (0.1 + 0.8 * Math.random()), r.y + r.height * (0.15 + 0.7 * Math.random())); } },
    async droplet(o) { await pick(o); const line = card.locator('[role=status]'); await act.choose(o); let lo = 0, hi = 600; for (let i = 0; i < 12; i++) { const m = Math.round((lo + hi) / 2); await slide('ფირფიტების ძაბვა', m); const t = await line.innerText(); if (t.includes('გაჩერდა')) break; if (t.includes('ეშვება')) lo = m; else hi = m; } const w = card.getByRole('button', { name: 'ჩაწერა', exact: true }); if (await w.isEnabled()) await w.click(); await sleep(200); },
    async wait(o) { await sleep(o.until ? Math.min(90000, o.time * (e.id === 'cryo' ? 1100 : 2500) + (e.id === 'cryo' ? 0 : 1000)) : Math.min(30000, o.time * 1000)); },
  };
  const names = (await load('/src/ui/labParts.tsx')).layerNames;
  await pg.goto(`${page0}#lab`); await sleep(900); await pg.locator('.labbar .labrow button').last().click(); await pg.locator('.labcard', { has: pg.getByText(e.title, { exact: true }) }).click(); await sleep(900);
  const first = await project(); if (first.items.length > 1) { await close(); await pg.getByRole('button', { name: 'ზემოდან' }).click(); await sleep(400); }
  let bench = new Tape(first); const text = async () => { const t = await pg.evaluate(() => document.querySelector('.lab')?.innerText ?? 'ლაბორატორია გაქრა'), m = /.{0,25}(NaN|undefined|Infinity|\[object|ლაბორატორია გაქრა).{0,25}/.exec(t); if (m) say(`უცნაური ტექსტი „${m[0].replace(/\s+/g, ' ')}“`); };
  if (process.env.WILD) {
    let seed = Number(process.env.WILD) * 7919 + e.id.length * 104729; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, any = (l) => l[Math.floor(rnd() * l.length)], tap = async (l) => { const n = await l.count(); if (n) await l.nth(Math.floor(rnd() * n)).click({ timeout: 2500 }).catch(() => {}); };
    for (let i = 0; i < 30; i++) {
      const p = await project(), q = any(p.items), top = await pg.getByRole('button', { name: 'ზემოდან' }).getAttribute('aria-pressed'), n = rnd(); where = `ქმედება ${i + 1}`; let what = '';
      if (n < 0.3 && q && top === 'true') { what = `${q.def} გადაადგილება`; await close(); await pg.mouse.move(...(await spot(q.x, q.z, high(q)))); await pg.mouse.down(); await pg.mouse.move(...(await spot((rnd() * 2 - 1) * 66, (rnd() * 2 - 1) * 40, high(q))), { steps: 3 }); await pg.mouse.up(); }
      else if (n < 0.4 && q && top === 'true') { what = `${q.def} მონიშვნა`; await pg.mouse.click(...(await spot(q.x, q.z, high(q)))); }
      else if (n < 0.65) { const l = card.locator('input[type=range]'), k = await l.count(); if (k) { const o = l.nth(Math.floor(rnd() * k)), [a, b, d] = await o.evaluate((x) => [+x.min, +x.max, +x.step || 1]), v = any([a, b, a + Math.round((rnd() * (b - a)) / d) * d]); what = `სრიალა ${v}`; await o.fill(String(Number(v.toFixed(4)))).catch(() => {}); } }
      else if (n < 0.85) { what = 'ბარათის ღილაკი'; await tap(card.locator('button:not([disabled])')); } else if (n < 0.9) { what = 'ფენა'; await tap(pg.locator('.labshow label input')); } else if (n < 0.94) { what = 'უკან/წინ'; await tap(pg.locator('.toolbar > span:first-child button:not([disabled])')); } else { what = 'ღრუბელი'; await tap(pg.locator('.thought .primary')); }
      where += ` (${what})`; await sleep(150 + rnd() * 500); await text(); if (issues.length) break;
    }
    if (shots) await pg.screenshot({ path: resolve(shots, `wild-${e.id}.png`) }); where = 'თავიდან დაწყება'; const p = await project().catch(() => undefined); if (!p || p.items.some((q) => ![q.x, q.z, q.q].every(Number.isFinite) || Math.abs(q.q) > 1000)) say(`მაგიდაზე უცნაური მონაცემია: ${JSON.stringify(p?.items).slice(0, 300)}`);
    if ((await passed()) < 0) { await ctx.close(); return issues; } // „უკან“ ცდის გახსნამდე დააბრუნა
    await pg.getByRole('button', { name: 'ცდის თავიდან' }).click({ timeout: 5000 }).catch((x) => say(x.message.split('\n')[0])); await sleep(600); if ((await passed()) !== 0) say(`ცდა თავიდან არ დაიწყო (${await passed()})`); await ctx.close(); return issues;
  }
  for (let i = 0; i < e.steps.length; i++) {
    where = `ნაბიჯი ${i + 1}`; const early = (await passed()) > i;
    // ამოხსნა მოსწავლის ნამდვილ მაგიდაზე იწყება
    const live = await project(); bench = Object.assign(new Tape({ ...live, rows: live.rows }, bench.motion, bench.axis, bench.grain)); const axis = bench.axis, grain = bench.grain; let bad; try { solutions[e.id][i](bench); } catch (x) { bad = x; } if (bad) say(`ამოხსნა ვერ შესრულდა: ${bad.message}`);
    if (bench.ops.every((o) => o.k === 'wait') && e.id === 'millikan' && !i) bench.ops.push({ k: 'choose', def: 'millikan', n: 0, time: 0 }); // წვეთის არჩევას Bench-ში ცალკე მოქმედება არ აქვს
    if (early && bench.ops.some((o) => o.k !== 'wait')) say('ნაბიჯი მოქმედების გარეშე ჩაითვალა');
    if (!early) for (const o of bench.ops) { if (process.env.DEBUG) console.log(`  ${i + 1} ${JSON.stringify(o)}`); try { await act[o.k](o); } catch (x) { say(`${o.k} ${o.def ?? ''} ${JSON.stringify(o.c ?? o.text ?? '')}: ${String(x.message).split('\n')[0]}`); } }
    if (bench.axis !== axis) { await book(); await pg.locator('.labside').getByRole('button', { name: bench.axis, exact: true }).click().catch((x) => say(`ღერძი ${bench.axis}: ${x.message.split('\n')[0]}`)); } if (bench.grain !== grain) { await book(); await pg.locator('.labside input[type=range]').fill(String(bench.grain)); }
    const limit = Date.now() + 15000 + 2500 * bench.ops.reduce((a, o) => a + (o.k === 'wait' ? o.time : 0), 0); while ((await passed()) <= i && Date.now() < limit) await sleep(200);
    if (shots) await pg.screenshot({ path: resolve(shots, `${e.id}-${i + 1}.png`) }); await text();
    if ((await passed()) <= i) { say('ნაბიჯი არ ჩაითვალა'); if (shots) await pg.screenshot({ path: resolve(shots, `${e.id}-${i + 1}-FAIL.png`) }); await pg.getByRole('button', { name: 'გამოტოვება' }).click().catch(() => {}); await sleep(500); }
    const cover = await pg.evaluate(() => { const t = document.querySelector('.thought')?.getBoundingClientRect(), b = [...document.querySelectorAll('.thought .labrow button')].map((x) => x.getBoundingClientRect()), s = document.querySelector('.stage')?.getBoundingClientRect(); if (!t || !s) return ''; const over = ['.labobj', '.labshow'].map((q) => { const r = document.querySelector(q)?.getBoundingClientRect(); return r ? Math.max(0, Math.min(t.right, r.right) - Math.max(t.left, r.left)) * Math.max(0, Math.min(t.bottom, r.bottom) - Math.max(t.top, r.top)) : 0; }); return `${over[0] > 1500 && !document.querySelector('.labobj[data-under]') ? 'ღრუბელი ბარათს ფარავს ' + Math.round(over[0]) : ''}${b.some((r) => r.bottom > t.bottom || r.top < t.top) ? ' ღილაკი იმალება' : ''}`; }); if (cover) console.log(`  ~ ${e.id} ${where}: ${cover}`);
    const next = pg.locator('.thought').getByRole('button', { name: i + 1 < e.steps.length ? 'შემდეგი ნაბიჯი' : 'დასკვნა' }); await next.click({ timeout: 25000 }).catch(() => say('ახსნის ღრუბელი არ გამოჩნდა')); await sleep(250);
  }
  where = 'დასასრული'; if ((await passed()) !== e.steps.length) say('ცდა ბოლომდე ვერ მივიდა'); await text(); if (shots) await pg.screenshot({ path: resolve(shots, `${e.id}-end.png`) });
  await ctx.close(); return issues;
}
for (const e of experiments.filter((x) => !wanted.length || wanted.includes(x.id))) { const t = Date.now(); let issues; try { issues = await play(e); } catch (x) { issues = [`გაჩერდა: ${x.stack.split('\n').slice(0, 3).join(' ')}`]; } report.push(issues.length); console.log(`${issues.length ? '✗' : '✓'} ${e.id} – ${e.steps.length} ნაბიჯი, ${((Date.now() - t) / 1000).toFixed(0)} s`); issues.forEach((x) => console.log(`    ${x}`)); }
await browser.close(); await vite.close(); const bad = report.filter(Boolean).length; console.log(bad ? `შეცდომა ${bad} ცდაშია` : `ყველა ცდა (${report.length}) ბოლომდე გაიარა`); process.exit(bad ? 1 : 0);
