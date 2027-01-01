import { comma } from './comma';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { arrows } from '../content/Formula';

export const ink = { text: '#17231f', soft: '#4f5f59', line: '#cdd6d2', plus: '#c62f2f', minus: '#2463b5', green: '#0b6b4f', orange: '#d9822b', metal: '#f3e3d2', copper: '#c98f5a', pale: '#e0ece7', yellow: '#f2c230', purple: '#7a3f98', grey: '#9aa8a2' };
interface Style { color?: string; w?: number; dash?: number[]; alpha?: number }
type P2 = [number, number];

/** სახატავი: ანიმაციების საერთო ელემენტები. კოორდინატები 640 ერთეულ სიგანეზეა. */
export class Pen {
  /** ანიმაციის მდგომარეობა კადრებს შორის. */
  store: Record<string, any> = {};
  dt = 0;
  constructor(readonly c: CanvasRenderingContext2D) {}
  /** სიდიდე, რომელიც rate სიჩქარით იზრდება; სახელურის შეცვლისას ნახტომი არ ჩნდება. */
  acc(key: string, rate: number) { return (this.store[key] = (this.store[key] ?? 0) + rate * this.dt); }
  /** მნიშვნელობა მიზანს თანდათან უახლოვდება. */
  ease(key: string, goal: number, speed = 6) { const v = this.store[key] ?? goal; return (this.store[key] = v + (goal - v) * Math.min(1, this.dt * speed)); }
  private set({ color = ink.text, w = 2, dash = [], alpha = 1 }: Style) { const c = this.c; c.strokeStyle = color; c.fillStyle = color; c.lineWidth = w; c.setLineDash(dash); c.globalAlpha = alpha; c.lineCap = 'round'; c.lineJoin = 'round'; }
  curve(pts: P2[], s: Style = {}) { if (pts.length < 2) return; this.set(s); const c = this.c; c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.stroke(); c.globalAlpha = 1; }
  line(x1: number, y1: number, x2: number, y2: number, s: Style = {}) { this.curve([[x1, y1], [x2, y2]], s); }
  shape(pts: P2[], fill: string, alpha = 1) { const c = this.c; c.globalAlpha = alpha; c.fillStyle = fill; c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill(); c.globalAlpha = 1; }
  head(x: number, y: number, angle: number, s: Style = {}, size = 9) { this.set(s); const c = this.c; c.save(); c.translate(x, y); c.rotate(angle); c.beginPath(); c.moveTo(0, 0); c.lineTo(-size, -size * 0.55); c.lineTo(-size, size * 0.55); c.closePath(); c.fill(); c.restore(); c.globalAlpha = 1; }
  arrow(x1: number, y1: number, x2: number, y2: number, s: Style = {}) {
    const L = Math.hypot(x2 - x1, y2 - y1); if (L < 3) return; const a = Math.atan2(y2 - y1, x2 - x1), size = Math.min(L * 0.7, 7 + (s.w ?? 3) * 1.8);
    this.line(x1, y1, x2 - Math.cos(a) * size * 0.8, y2 - Math.sin(a) * size * 0.8, { w: 3, ...s }); this.head(x2, y2, a, s, size);
  }
  text(t: string, x: number, y: number, { size = 17, color = ink.soft, align = 'center' as CanvasTextAlign, bold = false, raw = false } = {}) { if (!raw) t = comma(t); /* raw: ხელსაწყოს ეკრანი, სადაც წერტილი რჩება */ const c = this.c; c.globalAlpha = 1; c.fillStyle = color; c.font = `${bold ? 700 : 450} ${size}px "Noto Sans Georgian Variable", "Segoe UI", Sylfaen, sans-serif`; c.textAlign = align; c.textBaseline = 'middle'; if (!t.includes('\u20d7')) { c.fillText(t, x, y); return; }
    // ვექტორის აღნიშვნა: U+20D7-ის ადგილას წინა ასოს თავზე ისარს ვხატავთ, რადგან შრიფტებში ეს ნიშანი ხშირად არ არის
    const parts = t.split('\u20d7'), clean = parts.join(''), w = c.measureText(clean).width, x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2; c.fillText(clean, x, y); c.strokeStyle = color; c.lineWidth = Math.max(1.3, size / 12); c.setLineDash([]); c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath();
    let sofar = ''; for (const part of parts.slice(0, -1)) { sofar += part; const b = x0 + c.measureText(sofar).width + 1, a = b - c.measureText(sofar.slice(-1)).width, h = y - size * 0.7, k = size * 0.14; c.moveTo(a, h); c.lineTo(b + 1, h); c.moveTo(b + 1 - k, h - k); c.lineTo(b + 1, h); c.lineTo(b + 1 - k, h + k); } c.stroke(); }
  rect(x: number, y: number, w: number, h: number, fill?: string, stroke?: string, r = 6, lw = 2) { const c = this.c; c.globalAlpha = 1; c.setLineDash([]); c.beginPath(); c.roundRect(x, y, w, h, r); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } }
  ball(x: number, y: number, r: number, color: string, sign = '', alpha = 1) { const c = this.c; c.globalAlpha = alpha; c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); if (sign) { c.globalAlpha = alpha; c.strokeStyle = '#fff'; c.lineWidth = Math.max(1.4, r * 0.24); c.setLineDash([]); c.beginPath(); c.moveTo(x - r * 0.5, y); c.lineTo(x + r * 0.5, y); if (sign === '+') { c.moveTo(x, y - r * 0.5); c.lineTo(x, y + r * 0.5); } c.stroke(); } c.globalAlpha = 1; }
  electron(x: number, y: number, r = 6) { this.ball(x, y, r, ink.minus, '-'); }
  ion(x: number, y: number, r = 9) { this.ball(x, y, r, '#e0a878', '+'); }
  hole(x: number, y: number, r = 6.5) { const c = this.c; c.globalAlpha = 1; c.setLineDash([]); c.fillStyle = '#fff'; c.strokeStyle = ink.plus; c.lineWidth = 2.4; c.beginPath(); c.arc(x, y, r - 1, 0, 7); c.fill(); c.stroke(); }
  ring(x: number, y: number, rx: number, ry: number, s: Style = {}, from = 0, to = 7, turn = 0) { this.set(s); const c = this.c; c.beginPath(); c.ellipse(x, y, rx, ry, turn, from, to); c.stroke(); c.globalAlpha = 1; }
  glow(x: number, y: number, r: number, color: string, alpha: number) { if (alpha <= 0.01) return; const c = this.c, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, color); g.addColorStop(1, `${color}00`); c.globalAlpha = Math.min(1, alpha); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.globalAlpha = 1; }
  /** წერტილი ჩაკეტილ ტეხილზე; s სიგრძის ნაწილია. */
  static on(path: P2[], s: number): P2 {
    let L = 0; const d = path.slice(1).map((p, i) => { const q = Math.hypot(p[0] - path[i][0], p[1] - path[i][1]); L += q; return q; }); let left = (((s % 1) + 1) % 1) * L;
    for (let i = 0; i < d.length; i++) { if (left <= d[i]) { const k = left / (d[i] || 1); return [path[i][0] + (path[i + 1][0] - path[i][0]) * k, path[i][1] + (path[i + 1][1] - path[i][1]) * k]; } left -= d[i]; }
    return path[path.length - 1];
  }
}
/**
 * მოძრაობს თუ არა სურათი მოცემულ მდგომარეობაში. ნახაზი ათი წამის განმავლობაში უხილავად იხატება და ხატვის
 * ბრძანებები ერთმანეთს ედრება; პირველივე განსხვავებაზე ვჩერდებით, ამიტომ მოძრავ სურათს შემოწმება თითქმის არაფერი უჯდება.
 */
export function moves(draw: Scene['draw'], v: Record<string, number>): boolean {
  let log = ''; const write = (x: unknown) => { log += typeof x === 'number' ? `${Math.round(x * 50)};` : typeof x === 'string' ? `${x};` : ''; };
  const ctx = new Proxy({} as CanvasRenderingContext2D, {
    get: (_, k) => (k === 'measureText' ? (s: string) => ({ width: s.length * 8 }) : k === 'createRadialGradient' || k === 'createLinearGradient' ? (...a: unknown[]) => { a.forEach(write); return { addColorStop: (...b: unknown[]) => b.forEach(write) }; } : (...a: unknown[]) => { log += `${String(k)}:`; a.flat().forEach(write); }),
    set: (_, k, x) => { log += `${String(k)}=`; write(x); return true; },
  });
  const pen = new Pen(ctx), shot = (t: number) => { log = ''; draw(pen, t, v); return log; };
  pen.dt = 0; let t = 1.2; const first = shot(t); for (let i = 0; i < 40; i++) { pen.dt = 0.25; t += 0.25; if (shot(t) !== first) return true; } return false;
}
/** განმეორებადი „შემთხვევითი“ რიცხვი 0-დან 1-მდე. */
export const rnd = (n: number) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

type Values = Record<string, number>;
export interface Knob { key: string; label: string; min: number; max: number; def: number; step?: number; show?: (v: number) => string; /** ჩამონათვალი ღილაკებად; მნიშვნელობა ნომერია. */ options?: string[] }
export interface Scene {
  h: number; label: string; knobs?: Knob[];
  draw(p: Pen, t: number, v: Values): void;
  /** განმარტება, რომელიც სახელურის მდგომარეობას მიჰყვება. */
  note?: ReactNode | ((v: Values) => ReactNode);
  /** ურთიერთდამოკიდებული სახელურები: key სახელურის შეცვლის შემდეგ დანარჩენებს აზუსტებს. */
  link?: (next: Values, key: string) => Values;
  /** უძრავი ნახაზი: კადრები საერთოდ არ იხატება. სხვა ნახაზებზე გაჩერების ღილაკი მხოლოდ მოძრაობისას ჩანს. */
  still?: boolean;
}

export function Figure({ h, label, knobs = [], draw, note, link, still }: Scene) {
  const canvas = useRef<HTMLCanvasElement>(null), [v, set] = useState<Values>(() => Object.fromEntries(knobs.map((k) => [k.key, k.def]))), [run, setRun] = useState(() => !still && !matchMedia('(prefers-reduced-motion: reduce)').matches);
  const live = useRef({ v, run, draw }), pen = useRef<{ pen: Pen; t: number }>(undefined), paint = useRef<(dt: number) => void>(undefined); live.current = { v, run, draw };
  useEffect(() => {
    const el = canvas.current!, c = el.getContext('2d'); if (!c) return;
    const s = (pen.current ??= { pen: new Pen(c), t: 1.2 }); let id = 0, last = 0, seen = true;
    paint.current = (dt) => {
      const w = el.clientWidth, k = Math.min(2, devicePixelRatio || 1); if (!w) return;
      const W = Math.round(w * k), H = Math.round(((w * h) / 640) * k); if (el.width !== W || el.height !== H) { el.width = W; el.height = H; }
      s.t += dt; s.pen.dt = dt; c.setTransform(W / 640, 0, 0, W / 640, 0, 0); c.clearRect(0, 0, 640, h); live.current.draw(s.pen, s.t, live.current.v);
    };
    const loop = (now: number) => { if (live.current.run && seen) paint.current!(Math.min(0.05, (now - (last || now)) / 1000)); last = now; id = requestAnimationFrame(loop); };
    const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) paint.current!(0); }), ro = new ResizeObserver(() => paint.current!(0)); io.observe(el); ro.observe(el);
    void document.fonts?.ready.then(() => paint.current?.(0)); if (!still) id = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(id); io.disconnect(); ro.disconnect(); paint.current = undefined; };
  }, [h, still]);
  useEffect(() => { if (!run) paint.current?.(0.35); }, [v, run]);
  // გაჩერების ღილაკი მხოლოდ მოძრავ სურათს სჭირდება; თუ სხვა რეჟიმში სურათი მოძრაობს, ღილაკის ადგილი თავისუფალი რჩება
  const alive = useMemo(() => !still && moves(draw, v), [still, draw, v]), room = useRef(alive); room.current ||= alive;
  const put = (key: string, x: number) => set((q) => { const n = { ...q, [key]: x }; return link ? link(n, key) : n; });
  const text = typeof note === 'function' ? note(v) : note;
  return (
    <figure className="figure">
      <canvas ref={canvas} style={{ aspectRatio: `640 / ${h}`, maxWidth: `calc(62vh * ${(640 / h).toFixed(3)})` }} role="img" aria-label={label} />
      {(alive || knobs.length > 0) && <div className="knobrow">
        {knobs.map((k) => k.options ? <div key={k.key} className="field"><span>{k.label}</span><div className="chips" role="group" aria-label={k.label}>{k.options.map((o, i) => <button key={o} aria-pressed={v[k.key] === i} onClick={() => put(k.key, i)}>{comma(o)}</button>)}</div></div>
          : <label key={k.key} className="field range"><span>{k.label} <b>{comma(k.show ? k.show(v[k.key]) : v[k.key])}</b></span><input type="range" min={k.min} max={k.max} step={k.step ?? (k.max - k.min) / 100} value={v[k.key]} onChange={(e) => put(k.key, +e.target.value)} /></label>)}
        {(alive || (room.current && knobs.length > 0)) && <button className="play" style={alive ? undefined : { visibility: 'hidden' }} onClick={() => setRun(!run)}>{run ? '❚❚ გაჩერება' : '▶ გაშვება'}</button>}
      </div>}
      {text && <figcaption>{typeof text === 'string' ? arrows(comma(text)) : text}</figcaption>}
    </figure>
  );
}
