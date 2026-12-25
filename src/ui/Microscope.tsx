import { useEffect, useRef } from 'react';
import { dropSpeed, VIEW } from '../lab/devices';
import type { Motion } from '../lab/motion';

/** მიკროსკოპის ხედი: წვეთები, სკალა და არჩეული წვეთი. დაჭერით წვეთი აირჩევა. */
export function Microscope({ motion, id, volt, pick }: { motion: React.RefObject<Motion>; id: string; volt: number; pick: (n: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null), u = useRef(volt); u.current = volt; const W = 300, H = Math.round((W * VIEW.h) / VIEW.w);
  useEffect(() => {
    let live = 0; const g = canvas.current!.getContext('2d')!, k = Math.min(2, devicePixelRatio), px = W / VIEW.w; canvas.current!.width = W * k; canvas.current!.height = H * k;
    const draw = () => {
      live = requestAnimationFrame(draw); const o = motion.current?.oil[id]; g.setTransform(k, 0, 0, k, 0, 0); g.fillStyle = '#10181d'; g.fillRect(0, 0, W, H); g.fillStyle = '#1c2a31'; g.beginPath(); g.arc(W / 2, H / 2, W * 0.49, 0, 7); g.fill();
      g.strokeStyle = '#5d7480'; g.fillStyle = '#9fb7c2'; g.font = '11px sans-serif'; for (let i = -3; i <= 3; i++) { const y = H / 2 - i * 0.25 * px; g.lineWidth = i ? 0.7 : 1.2; g.beginPath(); g.moveTo(W * 0.44, y); g.lineTo(W * 0.56, y); g.stroke(); } g.fillText('0.25 mm', W * 0.57, H / 2 - 0.12 * px);
      for (const d of o?.drops ?? []) { const x = W / 2 + d.x * px, y = H / 2 - d.y * px, r = 2 + (d.r * 1e6 - 0.4) * 5, on = d.id === o!.chosen; g.fillStyle = on ? '#ffd76a' : '#e8f3f7'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); if (on) { g.strokeStyle = '#ffd76a'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, 11, 0, 7); g.stroke(); const v = dropSpeed(d, u.current) * 1e6; if (Math.abs(v) > 1) { const s = v > 0 ? -1 : 1, l = Math.min(26, 6 + Math.abs(v) * 0.3); g.beginPath(); g.moveTo(x, y + s * 13); g.lineTo(x, y + s * (13 + l)); g.lineTo(x - 4, y + s * (9 + l)); g.moveTo(x, y + s * (13 + l)); g.lineTo(x + 4, y + s * (9 + l)); g.stroke(); } } }
    }; draw(); return () => cancelAnimationFrame(live);
  }, [id, motion]);
  return <canvas ref={canvas} className="labscope" width={W} height={H} role="img" aria-label="მიკროსკოპის ხედი: ზეთის წვეთები" onPointerDown={(e) => { const b = e.currentTarget.getBoundingClientRect(), px = b.width / VIEW.w, x = (e.clientX - b.left - b.width / 2) / px, y = -(e.clientY - b.top - b.height / 2) / px; let best = 0.22, id0: number | undefined; for (const d of motion.current?.oil[id]?.drops ?? []) { const l = Math.hypot(d.x - x, d.y - y); if (l < best) { best = l; id0 = d.id; } } if (id0 !== undefined) pick(id0); }} />;
}
