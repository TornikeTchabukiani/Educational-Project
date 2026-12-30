import { student } from '../bot/student';
import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';

/** ღრუბლის ფორმა: მომრგვალებული მართკუთხედის კიდეს ამობურცული რკალები მიუყვება. კუთხის სიმრგვალე ზომაზე არ არის დამოკიდებული, ამიტომ გრძელი ტექსტიც ყოველთვის ღრუბლის შიგნით რჩება. */
function cloud(width: number, height: number): string {
  // დამალულ გვერდზე ზომა ნულია და უარყოფითი რადიუსი მთელ ლაბორატორიას გააჩერებდა
  const w = Math.max(60, width), h = Math.max(40, height);
  const r = Math.min(26, h / 2.4), a = w / 2 - 12, b = h / 2 - 12, c = Math.min(32, a, b), pts: [number, number][] = [], n = 360;
  const sides = [2 * (b - c), (Math.PI / 2) * c, 2 * (a - c), (Math.PI / 2) * c], half = sides.reduce((x, y) => x + y, 0);
  /** კიდის წერტილი მარჯვენა მხრიდან დაწყებული; t იცვლება 0-დან 1-მდე. */
  const at = (t: number): [number, number] => {
    let d = (t % 1) * 2 * half, f = 1; if (d >= half) { d -= half; f = -1; } const p = (x: number, y: number): [number, number] => [w / 2 + f * x, h / 2 + f * y];
    if (d < sides[0]) return p(a, -(b - c) + d); d -= sides[0]; if (d < sides[1]) return p(a - c + c * Math.cos(d / c), b - c + c * Math.sin(d / c)); d -= sides[1]; if (d < sides[2]) return p(a - c - d, b); d -= sides[2]; return p(-(a - c) - c * Math.sin(d / c), b - c + c * Math.cos(d / c));
  };
  const fine = Array.from({ length: n + 1 }, (_, i) => at(i / n)); let total = 0; const run = fine.map((p, i) => (i ? (total += Math.hypot(p[0] - fine[i - 1][0], p[1] - fine[i - 1][1])) : 0)), k = Math.max(9, Math.round(total / (r * 1.75)));
  for (let i = 0, j = 0; i < k; i++) { const want = ((i + 0.12 * Math.sin(i * 2.4)) / k) * total; while (j < n && run[j] < want) j++; pts.push(fine[j]); }
  return `${pts.map(([x, y], i) => { const [u, v] = pts[(i + 1) % k], q = Math.hypot(u - x, v - y) * 0.58; return `${i ? '' : `M${x.toFixed(1)} ${y.toFixed(1)}`}A${q.toFixed(1)} ${q.toFixed(1)} 0 0 1 ${u.toFixed(1)} ${v.toFixed(1)}`; }).join('')}Z`;
}

export type Tone = 'hello' | 'why' | 'step' | 'note' | 'chat';
export interface ThoughtBox { box: RefObject<HTMLDivElement | null>; dots: RefObject<HTMLDivElement | null> }
/** ხუთკუნჭულას აზრი: ღრუბელი, რომელიც მის თავთან ჩნდება. ადგილს ყოველ კადრში Lab ირჩევს (hover). */
export function Thought({ id, tone, children, small, toggle, box, dots }: ThoughtBox & { id: string; tone: Tone; children: ReactNode; /** აკეცილი აზრი. */ small: boolean; toggle: () => void }) {
  const [size, setSize] = useState<[number, number]>([260, 110]), body = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { const el = body.current!; const text = el.querySelector<HTMLElement>('.thoughttext'), look = () => { text?.toggleAttribute('data-long', text.scrollHeight > text.clientHeight + 1); setSize((s) => (s[0] === el.offsetWidth && s[1] === el.offsetHeight ? s : [el.offsetWidth, el.offsetHeight])); }; look(); const ro = new ResizeObserver(look); ro.observe(el); return () => ro.disconnect(); }, [id, small]);
  return (
    <>
      <div className="thoughtdots" ref={dots} aria-hidden="true"><i /><i /><i /></div>
      <div className="thought" data-tone={tone} ref={box}><div className="thoughtpop" key={`${id}${small}`}>
        <svg width={size[0]} height={size[1]} aria-hidden="true"><path d={cloud(size[0], size[1])} /></svg>
        <div className={small ? 'thoughtbody small' : 'thoughtbody'} ref={body} role={tone === 'chat' ? 'dialog' : 'status'} aria-label={tone === 'chat' ? 'საუბარი ხუთკუნჭულასთან' : undefined}>
          {small ? <button aria-label="აზრის ჩვენება" title="აზრის ჩვენება" onClick={toggle}>• • •</button> : <><div className="thoughttext">{children}</div><button className="x" aria-label="აზრის დამალვა" title="დამალვა" onClick={toggle}>×</button></>}
        </div>
      </div></div>
    </>
  );
}

type Box = [x: number, y: number, w: number, h: number];
export const over = (a: Box, b: Box) => Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
type Dot3 = [x: number, y: number, cost: number];
export interface Seat { id: string; n: number; x?: number; y?: number; wait?: number }
/**
 * ღრუბელსა და ხუთკუნჭულას ერთად უძებნის ადგილს: რობოტი ღრუბლის გვერდით უნდა იდგეს და არც ერთი არ უნდა
 * ფარავდეს საგანს ან ბარათს. აბრუნებს წერტილს, სადაც რობოტი მივა.
 */
export function hover(el: HTMLElement, [ax, ay]: [number, number], [W, H]: [number, number], size: number, points: Dot3[], boxes: Box[], memo: Seat, id: string, dt: number, /** საგანი ხელში უჭირავთ: უმიზეზოდ არ უნდა გადავადგილდეთ. */ calm = false, /** დასკვნა: მის ქვეშ მოქცეული ბარათი იმალება. */ read = false): [number, number] {
  if (el.dataset.room !== String(H)) { el.dataset.room = String(H); el.style.setProperty('--room', `${H - 20}px`); /* დაბალ სცენაზე ღრუბელი განიერია, რომ ტექსტი და ღილაკი ერთად ჩაეტიოს */ el.style.setProperty('--wide', H < 400 && W > 760 ? '430px' : '330px'); }
  const w = el.offsetWidth, h = el.offsetHeight, fit = (x: number, y: number): [number, number] => [Math.max(10, Math.min(W - w - 10, x)), Math.max(10, Math.min(H - h - 10, y))], g = 46, r = size * 0.56, side = r + 10;
  const spots = [fit(ax - w - g, ay - h - g), fit(ax + g, ay - h - g), fit(ax - w / 2, ay - h - g * 1.5), fit(ax - w - g * 1.4, ay - h / 2), fit(ax + g * 1.4, ay - h / 2), fit(ax - w - g, ay + g), fit(ax + g, ay + g), fit(ax - w / 2, ay + g * 1.6), fit(0, 0), fit(size + 22, 0), fit(W, 0), fit(0, H), fit(size + 22, H), fit(W, H), fit(W - w - size - 32, H), fit((W - w) / 2, 0), fit((W - w) / 2, H),
    // ბარათების გვერდით, რომ მათი ღილაკები არ დაიფაროს
    ...[...boxes].reverse().flatMap(([x, y, bw, bh]) => [fit(x - w - 12, y), fit(x - w - 12, y + bh - h), fit(x - w - size - 34, y), fit(x + bw - w, y + bh + 12), fit(x + bw + 12, y)])];
  const seats = ([x, y]: [number, number]): [number, number][] => [[x + w + side, y + h * 0.5], [x - side, y + h * 0.5], [x + w + side, y + r + 12], [x - side, y + r + 12], [x + w + side, y + h - r], [x - side, y + h - r], [x + w * 0.5, y + h + side + 4], [x + w * 0.5, y - side - 8], [x + w * 0.8, y + h + side + 4], [x + w * 0.2, y + h + side + 4]];
  const load = (x: number, y: number) => points.reduce((a, [px, py, c]) => a + Math.max(0, 1 - Math.hypot(px - x, py - y) / (r + 30)) * Math.max(c, 1) * 1.5, 0) + boxes.reduce((a, b) => a + (over([x - r, y - r, 2 * r, 2.3 * r], b) / (4 * r * r)) * 9, 0) + (Math.max(0, r + 4 - x, x + r + 4 - W) + Math.max(0, r + 8 - y, y + r * 1.3 - H)) / 8;
  const cost: number[] = [], where: [number, number][] = [];
  spots.forEach(([x, y], n) => {
    const own = n * 0.05 + Math.hypot(Math.max(x - ax, 0, ax - x - w), Math.max(y - ay, 0, ay - y - h)) / 260 + points.reduce((a, [px, py, c]) => a + (px > x - 8 && px < x + w + 8 && py > y - 8 && py < y + h + 8 ? c : 0), 0) + boxes.reduce((a, b) => { const o = over([x, y, w, h], b); return a + (o / (w * h)) * (read ? 7 : 34) + (o > 300 ? (read ? 1 : 10) : 0); }, 0);
    seats([x, y]).forEach(([u, v]) => { cost.push(own + load(u, v) + Math.hypot(u - ax, v - ay) / 420); where.push([u, v]); });
  });
  // ახალი ადგილი ძველთან ახლოს უნდა იყოს: რობოტი განზე იწევს და მაგიდას არ გადაუფრენს
  if (memo.x !== undefined) spots.forEach(([x, y], n) => { for (let k = 0; k < 10; k++) cost[n * 10 + k] += Math.hypot(x - memo.x!, y - memo.y!) / 420; });
  const best = cost.indexOf(Math.min(...cost)), fresh = memo.id !== id; if (fresh && calm && memo.n < cost.length) memo.id = id; if (memo.id !== id || memo.n >= cost.length || cost[memo.n] > cost[best] + 1.5) { memo.id = id; memo.n = best; if (memo.x === undefined) [memo.x, memo.y] = spots[Math.floor(best / 10)]; }
  const [tx, ty] = spots[Math.floor(memo.n / 10)]; const ease = 1 - Math.exp(-dt * 11); memo.x! += (tx - memo.x!) * ease; memo.y! += (ty - memo.y!) * ease; if (Math.hypot(tx - memo.x!, ty - memo.y!) < 0.5) { memo.x = tx; memo.y = ty; }
  el.style.transform = `translate(${memo.x!.toFixed(1)}px,${memo.y!.toFixed(1)}px)`; const [u, v] = where[memo.n]; return [Math.max(r + 4, Math.min(W - r - 4, u)), Math.max(r + 8, Math.min(H - r * 1.3, v))];
}
/** პატარა წრეები ღრუბლიდან რობოტის თავისკენ; სახეს არ ფარავს. */
export function trail(el: HTMLElement, dots: HTMLElement, memo: Seat, head: [number, number], size: number) {
  const x = memo.x!, y = memo.y!, w = el.offsetWidth, h = el.offsetHeight, [ax, ay] = head, cx = Math.max(x + 16, Math.min(x + w - 16, ax)), cy = Math.max(y + 14, Math.min(y + h - 14, ay)), d = Math.hypot(ax - cx, ay - cy) || 1, ux = (ax - cx) / d, uy = (ay - cy) / d, from = 16, far = d - size * 0.5 - from;
  [...dots.children].forEach((o, i) => { const s = [12, 8, 5][i], k = from + [0.12, 0.55, 0.92][i] * Math.max(far, 8); (o as HTMLElement).style.cssText = `width:${s}px;height:${s}px;opacity:${far > 2 ? 1 : 0};transform:translate(${(cx + ux * k - s / 2).toFixed(1)}px,${(cy + uy * k - s / 2).toFixed(1)}px)`; });
}

const day = () => { const h = new Date().getHours(); return h < 5 ? 'გამარჯობა, ღამის მკვლევარო!' : h < 12 ? 'დილა მშვიდობისა!' : h < 18 ? 'გამარჯობა!' : 'საღამო მშვიდობისა!'; };
const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];
/** პირველ შეხვედრაზე ხუთკუნჭულა თავს წარადგენს, შემდეგ კი მოკლედ ესალმება და ხუმრობს. */
const met = () => { const was = student.read('met', false); student.write('met', true); return was; };
const ME = 'მე ხუთკუნჭულა ვარ, ამ ლაბორატორიის რობოტი. თუ რამე გაინტერესებთ, დამაჭირეთ და მკითხეთ.';
export const greetings = {
  empty: () => (met() ? `${day()} ${pick(['ელექტრონების თვლა ვცადე და ავირიე. მოდით, რამე უფრო საინტერესო გავაკეთოთ!', 'მაგიდა სუფთაა, იდეები კი უამრავი მაქვს. საიდან დავიწყოთ?', 'სწორედ თქვენზე ვფიქრობდი. დღეს რა აღმოვაჩინოთ?', 'ანტენა გავაპრიალე და მზად ვარ. რომელ ცდას ჩავატარებთ?'])}` : `${day()} ${ME} რომელი ცდით დავიწყოთ?`),
  ask: () => (met() ? `${day()} ${pick(['ერთი კითხვა მოსვენებას არ მაძლევს:', 'ამაზე მთელი დღეა ვფიქრობ:', 'თქვენს მოლოდინში საინტერესო კითხვა გამიჩნდა:'])}` : `${day()} ${ME} ახლა კი ერთი კითხვა მაქვს:`),
  back: () => `${day()} ${pick(['კარგია, რომ დაბრუნდით. მაგიდა ისე დაგახვედრეთ, როგორც დატოვეთ.', 'უთქვენოდ აქ არაფერი შეცვლილა, მუხტებიც კი შევინახე. გავაგრძელოთ!'])}`,
};

/** როცა ხუთკუნჭულას სათქმელი არაფერი აქვს, თავისუფალ კუთხეში დგას. */
export function corner([W, H]: [number, number], size: number, points: Dot3[], boxes: Box[], memo: Seat): [number, number] {
  const r = size * 0.62, spots: [number, number][] = [[r + 6, H - r - 12], [r + 6, r + 10], [r + 6, H * 0.55], [W - r - 6, H - r - 12], [W * 0.33, H - r - 12], [W * 0.33, r + 10]];
  const cost = spots.map(([x, y], n) => n * 0.25 + points.reduce((a, [px, py, c]) => a + Math.max(0, 1 - Math.hypot(px - x, py - y) / (r + 34)) * c * 1.6, 0) + boxes.reduce((a, b) => a + (over([x - r, y - r, 2 * r, 2.2 * r], b) / (4 * r * r)) * 9, 0));
  const best = cost.indexOf(Math.min(...cost)); if (memo.n >= spots.length || cost[memo.n] > cost[best] + 0.55) memo.n = best; return spots[memo.n];
}
