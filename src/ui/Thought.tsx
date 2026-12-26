import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';

/** ღრუბლის ფორმა: მართკუთხედის კიდეს ამობურცული რკალები მიუყვება. */
function cloud(w: number, h: number): string {
  const r = Math.min(26, h / 2.4), a = w / 2 - 13, b = h / 2 - 13, pts: [number, number][] = [], n = 360;
  // მომრგვალებული მართკუთხედის წერტილები თანაბარი ბიჯით
  const at = (t: number): [number, number] => { const c = Math.cos(t), s = Math.sin(t), p = 0.42; return [w / 2 + a * Math.sign(c) * Math.abs(c) ** p, h / 2 + b * Math.sign(s) * Math.abs(s) ** p]; };
  const fine = Array.from({ length: n + 1 }, (_, i) => at((i / n) * 2 * Math.PI)); let total = 0; const run = fine.map((p, i) => (i ? (total += Math.hypot(p[0] - fine[i - 1][0], p[1] - fine[i - 1][1])) : 0)), k = Math.max(9, Math.round(total / (r * 1.75)));
  for (let i = 0, j = 0; i < k; i++) { const want = ((i + 0.12 * Math.sin(i * 2.4)) / k) * total; while (j < n && run[j] < want) j++; pts.push(fine[j]); }
  return `${pts.map(([x, y], i) => { const [u, v] = pts[(i + 1) % k], q = Math.hypot(u - x, v - y) * 0.58; return `${i ? '' : `M${x.toFixed(1)} ${y.toFixed(1)}`}A${q.toFixed(1)} ${q.toFixed(1)} 0 0 1 ${u.toFixed(1)} ${v.toFixed(1)}`; }).join('')}Z`;
}

export interface ThoughtBox { box: RefObject<HTMLDivElement | null>; dots: RefObject<HTMLDivElement | null> }
/** ლაბორატორიის აზრი: ღრუბელი, რომელიც სცენის შესაბამის ადგილას ჩნდება. ადგილს ყოველ კადრში Lab ირჩევს (hover). */
export function Thought({ id, tone, children, small, toggle, box, dots }: ThoughtBox & { id: string; tone: 'hello' | 'why' | 'step' | 'note'; children: ReactNode; /** აკეცილი აზრი. */ small: boolean; toggle: () => void }) {
  const [size, setSize] = useState<[number, number]>([260, 110]), body = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { const el = body.current!; const look = () => setSize((s) => (s[0] === el.offsetWidth && s[1] === el.offsetHeight ? s : [el.offsetWidth, el.offsetHeight])); look(); const ro = new ResizeObserver(look); ro.observe(el); return () => ro.disconnect(); }, [id, small]);
  return (
    <>
      <div className="thoughtdots" ref={dots} aria-hidden="true"><i /><i /><i /></div>
      <div className="thought" data-tone={tone} ref={box}><div className="thoughtpop" key={`${id}${small}`}>
        <svg width={size[0]} height={size[1]} aria-hidden="true"><path d={cloud(size[0], size[1])} /></svg>
        <div className={small ? 'thoughtbody small' : 'thoughtbody'} ref={body} role="status">
          {small ? <button aria-label="აზრის ჩვენება" title="აზრის ჩვენება" onClick={toggle}>• • •</button> : <>{children}<button className="x" aria-label="აზრის დამალვა" title="დამალვა" onClick={toggle}>×</button></>}
        </div>
      </div></div>
    </>
  );
}

type Box = [x: number, y: number, w: number, h: number];
const over = (a: Box, b: Box) => Math.max(0, Math.min(a[0] + a[2], b[0] + b[2]) - Math.max(a[0], b[0])) * Math.max(0, Math.min(a[1] + a[3], b[1] + b[3]) - Math.max(a[1], b[1]));
/** ღრუბელს იმ ადგილას სვამს, სადაც ის ყველაზე ნაკლებ საგანსა და ბარათს ფარავს; პატარა წრეები საგნისკენ მიემართება. */
export function hover(el: HTMLElement, dots: HTMLElement | null, [ax, ay]: [number, number], [W, H]: [number, number], points: [number, number, number][], boxes: Box[], memo: { id: string; n: number; x?: number; y?: number }, id: string) {
  const w = el.offsetWidth, h = el.offsetHeight, fit = (x: number, y: number): [number, number] => [Math.max(10, Math.min(W - w - 10, x)), Math.max(10, Math.min(H - h - 10, y))], g = 46;
  const spots = [fit(ax - w - g, ay - h - g), fit(ax + g, ay - h - g), fit(ax - w / 2, ay - h - g * 1.5), fit(ax - w - g * 1.4, ay - h / 2), fit(ax + g * 1.4, ay - h / 2), fit(ax - w - g, ay + g), fit(ax + g, ay + g), fit(ax - w / 2, ay + g * 1.6), fit(0, 0), fit(W, 0), fit(0, H), fit(W, H), fit((W - w) / 2, 0), fit((W - w) / 2, H)];
  const cost = spots.map(([x, y], n) => n * 0.05 + Math.hypot(Math.max(x - ax, 0, ax - x - w), Math.max(y - ay, 0, ay - y - h)) / 260 + points.reduce((a, [px, py, c]) => a + (px > x - 8 && px < x + w + 8 && py > y - 8 && py < y + h + 8 ? c : 0), 0) + boxes.reduce((a, b) => a + (over([x, y, w, h], b) / (w * h)) * 9, 0));
  const best = cost.indexOf(Math.min(...cost)); if (memo.id !== id || cost[memo.n] > cost[best] + 0.9) { memo.id = id; memo.n = best; if (memo.x === undefined) [memo.x, memo.y] = spots[best]; }
  const [tx, ty] = spots[memo.n]; memo.x! += (tx - memo.x!) * 0.18; memo.y! += (ty - memo.y!) * 0.18; if (Math.hypot(tx - memo.x!, ty - memo.y!) < 0.5) { memo.x = tx; memo.y = ty; } const x = memo.x!, y = memo.y!; el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;
  if (!dots) return; const cx = Math.max(x + 30, Math.min(x + w - 30, ax)), cy = Math.max(y + 8, Math.min(y + h - 8, ay)), gap = Math.hypot(ax - cx, ay - cy), show = gap > 26, ux = (ax - cx) / (gap || 1), uy = (ay - cy) / (gap || 1), far = Math.min(gap - 6, 120);
  [...dots.children].forEach((d, i) => { const s = [15, 10, 6][i], k = [0.2, 0.56, 0.9][i] * far + 6; (d as HTMLElement).style.cssText = `width:${s}px;height:${s}px;opacity:${show ? 1 : 0};transform:translate(${(cx + ux * k - s / 2).toFixed(1)}px,${(cy + uy * k - s / 2).toFixed(1)}px)`; });
}

const day = () => { const h = new Date().getHours(); return h < 5 ? 'გამარჯობა, ღამის მკვლევარო!' : h < 12 ? 'დილა მშვიდობისა!' : h < 18 ? 'გამარჯობა!' : 'საღამო მშვიდობისა!'; };
const pick = (list: string[]) => list[Math.floor(Math.random() * list.length)];
/** მისალმებები: ლაბორატორია თავად ფიქრობს და ხუმრობს. */
export const greetings = {
  empty: () => `${day()} ${pick(['ელექტრონების თვლა ვცადე და ავირიე. მოდით, რამე უფრო საინტერესო გავაკეთოთ!', 'მაგიდა სუფთაა, იდეები კი უამრავი მაქვს. საიდან დავიწყოთ?', 'სწორედ თქვენზე ვფიქრობდი. დღეს რა აღმოვაჩინოთ?', 'ჩემს ატომებს თქვენი მოსვლა გაუხარდათ. რომელ ცდას ჩავატარებთ?'])}`,
  ask: () => `${day()} ${pick(['ერთი კითხვა მოსვენებას არ მაძლევს:', 'ამაზე მთელი დღეა ვფიქრობ:', 'თქვენს მოლოდინში საინტერესო კითხვა გამიჩნდა:'])}`,
  back: () => `${day()} ${pick(['კარგია, რომ დაბრუნდით. მაგიდა ისე დაგახვედრეთ, როგორც დატოვეთ.', 'უთქვენოდ აქ არაფერი შეცვლილა, მუხტებიც კი შევინახე. გავაგრძელოთ!'])}`,
};
