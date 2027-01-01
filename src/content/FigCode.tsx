import { Figure, ink } from '../ui/Figure';
import { mono } from './FigMcu';

/* ---------- 1. ტექსტი ათუჯრიან მასივში ---------- */
const WORDS = ['on', 'Nano', 'LED 13', 'ანა'];
export const bytesOf = (s: string) => [...new TextEncoder().encode(s)];
export const TextFig = () => <Figure h={236} label="როგორ ინახება ტექსტი მასივში" still knobs={[{ key: 's', label: 'ტექსტი', min: 0, max: WORDS.length - 1, def: 1, options: WORDS }]}
  note={(v) => { const w = WORDS[v.s], n = bytesOf(w).length; return v.s === 3 ? `ტექსტში სამი ასოა, მაგრამ strlen(s) = ${n}, რადგან თითოეული ქართული ასო სამ ბაიტს იკავებს.` : `strlen(s) = ${n}: ნიშნები პირველ ნულამდე ითვლება. sizeof(s) = 10: მასივის ზომა ტექსტზე დამოკიდებული არ არის.`; }}
  draw={(p, _, v) => {
    const w = WORDS[v.s], code = bytesOf(w), n = code.length, W = 61, X = (k: number) => 16 + k * W, geo = v.s === 3;
    mono(p, `char s[10] = "${w}";`, 320, 22, { size: 19, bold: true, align: 'center' });
    for (let k = 0; k < 10; k++) {
      const own = k < n, end = k === n, tone = own ? ink.minus : end ? ink.plus : ink.grey;
      p.text(`[${k}]`, X(k) + W / 2 - 3, 56, { size: 14.5 }); p.rect(X(k), 70, W - 6, 50, own ? '#e6edf6' : end ? '#fdeceb' : '#f1f4f3', tone, 6, own || end ? 2.4 : 1.4);
      mono(p, String(code[k] ?? 0), X(k) + W / 2 - 3, 96, { size: 19, bold: own || end, align: 'center', color: own ? ink.text : tone });
      if (own && !geo) mono(p, w[k] === ' ' ? '␣' : w[k], X(k) + W / 2 - 3, 146, { size: 24, bold: true, align: 'center', color: ink.minus });
    }
    if (geo) [...w].forEach((c, i) => { const a = X(i * 3) + 3, b = X(i * 3 + 2) + W - 9; p.line(a, 130, b, 130, { color: ink.minus, w: 2.5 }); p.text(c, (a + b) / 2, 150, { size: 23, bold: true, color: ink.minus }); });
    p.text('null terminator', Math.min(X(n) + W / 2 - 3, 524), 184, { size: 15, bold: true, color: ink.plus }); p.line(X(n) + W / 2 - 3, 124, X(n) + W / 2 - 3, 172, { color: ink.plus, w: 2 });
    p.text(geo ? 'ერთი ქართული ასო სამი რიცხვით ინახება.' : 'უჯრებში რიცხვები წერია. ყოველი რიცხვი ნიშნის კოდია.', 320, 218, { size: 14.5 });
  }} />;

/* ---------- 2. ცხრილი მეხსიერებაში ---------- */
export const DAYS = [[8, 14, 19, 11], [9, 16, 22, 13], [7, 12, 15, 10]];
export const GridFig = () => <Figure h={318} label="ორგანზომილებიანი მასივი ცხრილად და მეხსიერებაში" still knobs={[{ key: 'i', label: 'სტრიქონი i', min: 0, max: 2, def: 1, step: 1 }, { key: 'j', label: 'სვეტი j', min: 0, max: 3, def: 2, step: 1 }]}
  note={(v) => `t[${v.i}][${v.j}] = ${DAYS[v.i][v.j]}. მეხსიერებაში მის წინ ${v.i} სრული სტრიქონი და კიდევ ${v.j} ელემენტია, ამიტომ მისი ადგილია ${v.i} · 4 + ${v.j} = ${v.i * 4 + v.j}.`}
  draw={(p, _, v) => {
    const X = (j: number) => 226 + j * 66, Y = (i: number) => 48 + i * 48, rows = ['#e6edf6', '#e3f1ea', '#fbf0dc'], edge = [ink.minus, ink.green, ink.orange];
    for (let j = 0; j < 4; j++) p.text(`j = ${j}`, X(j) + 30, 30, { size: 15, bold: j === v.j, color: j === v.j ? ink.text : ink.soft });
    DAYS.forEach((r, i) => { p.text(`i = ${i}`, 194, Y(i) + 21, { size: 15, bold: i === v.i, color: i === v.i ? ink.text : ink.soft }); r.forEach((x, j) => { const on = i === v.i && j === v.j; p.rect(X(j), Y(i), 60, 42, on ? '#fff3c4' : rows[i], on ? ink.plus : edge[i], 6, on ? 4 : 1.8); mono(p, String(x), X(j) + 30, Y(i) + 22, { size: 20, bold: on, align: 'center' }); }); });
    p.text('ცხრილი', 24, 117, { size: 15.5, bold: true, align: 'left', color: ink.text }); p.text('მეხსიერება', 24, 212, { size: 15.5, bold: true, align: 'left', color: ink.text });
    DAYS.flat().forEach((x, k) => { const on = k === v.i * 4 + v.j, i = Math.floor(k / 4), x0 = 20 + k * 50; p.rect(x0, 228, 46, 42, on ? '#fff3c4' : rows[i], on ? ink.plus : edge[i], 5, on ? 4 : 1.8); mono(p, String(x), x0 + 23, 250, { size: 18, bold: on, align: 'center' }); p.text(String(k), x0 + 23, 290, { size: 14, bold: on, color: on ? ink.plus : ink.soft }); });
  }} />;

/* ---------- 3. შუაზე გაყოფა შეცდომის ძებნისას ---------- */
/** ყოველი შემოწმება: საეჭვო შუალედი და ხაზი, რომლის შემდეგაც მნიშვნელობას ვბეჭდავთ. */
export const halving = (bug: number, top = 16) => { const out: [lo: number, hi: number, at: number, good: boolean][] = []; for (let lo = 1, hi = top; lo < hi;) { const at = Math.floor((lo + hi) / 2), good = at < bug; out.push([lo, hi, at, good]); if (good) lo = at + 1; else hi = at; } return out; };
export const BugFig = () => <Figure h={314} label="შეცდომის ძებნა შუაზე გაყოფით" still knobs={[{ key: 'b', label: 'შეცდომა ამ ხაზშია', min: 1, max: 16, def: 11, step: 1 }]}
  note={(v) => `პროგრამაში 16 ხაზია. ოთხი შემოწმების შემდეგ მხოლოდ ერთი საეჭვო ხაზი რჩება: მე-${v.b}. რიგრიგობით შემოწმებას 15-მდე ცდა დასჭირდებოდა.`.replace('მე-1.', 'პირველი.')}
  draw={(p, _, v) => {
    const X = (n: number) => 44 + (n - 1) * 29, list = halving(v.b), cell = (n: number, y: number, fill: string, edge: string, bold = false) => { p.rect(X(n), y, 26, 34, fill, edge, 4, 1.6); mono(p, String(n), X(n) + 13, y + 18, { size: 13.5, bold, align: 'center' }); };
    list.forEach(([lo, hi, at, good], r) => { const y = 14 + r * 56; p.text(String(r + 1), 22, y + 18, { size: 16, bold: true }); for (let n = 1; n <= 16; n++) { const open = n >= lo && n <= hi; cell(n, y, open ? '#fff3c4' : '#f1f4f3', open ? ink.orange : ink.line); }
      const tone = good ? ink.green : ink.plus; p.line(X(at) + 27.5, y - 6, X(at) + 27.5, y + 41, { color: tone, w: 4 }); p.text(good ? 'აქამდე სწორია' : 'უკვე მცდარია', 516, y + 18, { size: 14.5, bold: true, align: 'left', color: tone }); });
    const y = 14 + 4 * 56; for (let n = 1; n <= 16; n++) cell(n, y, n === v.b ? '#fdeceb' : '#f1f4f3', n === v.b ? ink.plus : ink.line, n === v.b); p.text('შეცდომა', 516, y + 18, { size: 14.5, bold: true, align: 'left', color: ink.plus });
    p.text('ყვითელია საეჭვო ხაზები. სქელ ხაზთან მნიშვნელობას ვბეჭდავთ.', 320, 298, { size: 14 });
  }} />;

/* ---------- 4. SRAM-ის 2048 ბაიტი ---------- */
const CORE = 188, LINE = 40;
export const ramUse = (lines: number, flash: boolean, arr: number, deep: number) => ({ fixed: CORE + (flash ? 0 : lines * LINE) + arr * 2, stack: 36 + deep * 58 });
export const MemFig = () => <Figure h={270} label="როგორ ნაწილდება 2048 ბაიტი" knobs={[{ key: 'n', label: 'დასაბეჭდი ტექსტები', min: 0, max: 30, def: 12, step: 1 }, { key: 'f', label: 'სად წერია ტექსტი', min: 0, max: 1, def: 0, options: ['SRAM', 'F() და Flash'] }, { key: 'a', label: 'int ელემენტები', min: 0, max: 600, def: 200, step: 20 }, { key: 'd', label: 'გამოძახებები', min: 0, max: 20, def: 3, step: 1 }]} still
  note={(v) => { const { fixed, stack } = ramUse(v.n, !!v.f, v.a, v.d), free = 2048 - fixed - stack; return fixed > 2048 ? `გლობალურ ცვლადებს ${fixed} ბაიტი სჭირდება. ასეთ პროგრამას კომპილატორი არ ჩაწერს, რადგან SRAM მხოლოდ 2048 ბაიტია.` : free < 0 ? 'stack გლობალურ ცვლადებს გადაეწერა. კომპილატორი ამას ვერ ხედავს: პროგრამა ჩაიწერება, მაგრამ მუშაობისას უცნაურად მოიქცევა ან თავიდან დაიწყება.' : `გლობალური ცვლადები ${fixed} ბაიტია, stack ${stack} ბაიტი, თავისუფალია ${free} ბაიტი.${v.f ? ` ტექსტები Flash მეხსიერებაშია და SRAM-ს აღარ ავსებს.` : ''}`; }}
  draw={(p, _, v) => {
    const { fixed, stack } = ramUse(v.n, !!v.f, v.a, v.d), X = (b: number) => 20 + (Math.min(2048, Math.max(0, b)) / 2048) * 600, seg = (a: number, b: number, fill: string, edge: string) => { if (X(b) - X(a) > 0.5) p.rect(X(a), 62, X(b) - X(a), 66, fill, edge, 3, 1.8); };
    p.text('SRAM, 2048 ბაიტი', 20, 22, { size: 16, bold: true, align: 'left', color: ink.text }); p.rect(20, 62, 600, 66, '#f7f9f8', ink.grey, 3, 1.6);
    const t = v.f ? 0 : v.n * LINE, clash = fixed + stack > 2048; seg(0, CORE, '#dfe5e2', ink.grey); seg(CORE, CORE + t, '#f6dcb8', ink.orange); seg(CORE + t, fixed, '#cfe0f3', ink.minus); if (fixed <= 2048) { p.c.globalAlpha = 1; seg(2048 - stack, 2048, clash ? '#f5b9b6' : '#cfe6dc', clash ? ink.plus : ink.green); p.arrow(X(2048 - stack), 46, X(2048 - stack) - 34, 46, { color: clash ? ink.plus : ink.green, w: 3 }); p.text('stack იზრდება', X(2048 - stack) - 42, 46, { size: 14.5, align: 'right', bold: true, color: clash ? ink.plus : ink.green }); }
    for (const b of [0, 512, 1024, 1536, 2048]) { p.line(X(b), 128, X(b), 136, { color: ink.grey, w: 1.6 }); p.text(String(b), X(b), 148, { size: 13.5 }); }
    const key: [string, string, string, number][] = [['#dfe5e2', ink.grey, 'არდუინოს საკუთარი ცვლადები', CORE], ['#f6dcb8', ink.orange, 'ტექსტები', t], ['#cfe0f3', ink.minus, 'მასივი', v.a * 2], ['#cfe6dc', ink.green, 'stack (სტეკი)', stack]];
    key.forEach(([f, e, n, b], i) => { const x = i % 2 ? 350 : 20, y = 176 + Math.floor(i / 2) * 30; p.rect(x, y - 9, 18, 18, f, e, 3, 1.6); p.text(`${n}: ${b}`, x + 28, y + 1, { size: 14.5, align: 'left', color: ink.text }); });
    p.text(v.f ? `Flash-ში გადავიდა ${v.n * LINE} ბაიტი ტექსტი. Flash 32 კილობაიტია.` : 'ერთი დასაბეჭდი ტექსტი აქ 40 ბაიტია, ერთი int ელემენტი 2 ბაიტი.', 320, 250, { size: 14 });
  }} />;

/* ---------- 5. ერთი კლასი, სამი object ---------- */
export const ClassFig = () => <Figure h={318} label="კლასი და მისი object-ები" knobs={[{ key: 'a', label: 'a object-ის პაუზა', min: 200, max: 1500, def: 400, step: 100, show: (x) => `${x} ms` }, { key: 'b', label: 'b object-ის პაუზა', min: 200, max: 1500, def: 700, step: 100, show: (x) => `${x} ms` }, { key: 'c', label: 'c object-ის პაუზა', min: 200, max: 1500, def: 1200, step: 100, show: (x) => `${x} ms` }]}
  note={() => 'bolo ცვლადი ყველა object-ში სხვადასხვა დროს იცვლება, რადგან პაუზები განსხვავებულია. ერთი და იგივე კოდი სამ შუქდიოდს სხვადასხვა რიტმით ამციმციმებს.'}
  draw={(p, t, v) => {
    p.rect(14, 40, 222, 246, '#fbfcfb', ink.grey, 10); p.text('კლასი Mocimcime', 125, 22, { size: 15.5, bold: true, color: ink.text });
    p.rect(26, 56, 198, 100, '#e6edf6', ink.minus, 7, 1.6); p.text('რა ახსოვს', 125, 74, { size: 13.5, bold: true, color: ink.minus }); ['byte pexi', 'int pauza', 'long bolo'].forEach((s, i) => mono(p, s, 42, 98 + i * 21, { size: 15.5 }));
    p.rect(26, 170, 198, 102, '#e3f1ea', ink.green, 7, 1.6); p.text('რა შეუძლია', 125, 188, { size: 13.5, bold: true, color: ink.green }); ['daiwye()', 'sheamowme()'].forEach((s, i) => mono(p, s, 42, 214 + i * 26, { size: 15.5 }));
    ([['a', 6, v.a], ['b', 5, v.b], ['c', 4, v.c]] as const).forEach(([n, pin, pause], i) => {
      const y = 40 + i * 86, ms = t * 1000, k = Math.floor(ms / pause), on = k % 2 === 1; p.arrow(240, 163, 292, y + 37, { color: ink.grey, w: 2.5 }); p.rect(296, y, 330, 74, '#fff', on ? ink.plus : ink.grey, 10, 2);
      mono(p, n, 318, y + 38, { size: 24, bold: true, align: 'center' }); mono(p, `pexi  = ${pin}`, 344, y + 17, { size: 15 }); mono(p, `pauza = ${pause}`, 344, y + 38, { size: 15 }); mono(p, `bolo  = ${k * pause}`, 344, y + 59, { size: 15 });
      if (on) p.glow(578, y + 37, 42, '#ff5a4d', 0.7); p.ball(578, y + 37, 15, on ? '#ff4b3e' : '#a8625c');
    });
    p.text('object-ები (ობიექტები)', 461, 22, { size: 15.5, bold: true, color: ink.text }); p.text('აღწერა ერთია, ცვლადები ყველა object-ს საკუთარი აქვს.', 320, 306, { size: 14 });
  }} />;
