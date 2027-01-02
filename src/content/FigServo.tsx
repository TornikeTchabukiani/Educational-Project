import { angleOf, STALL } from '../engine/servo';
import { Figure, ink, type Pen } from '../ui/Figure';

const dec = (x: number, d: number) => x.toFixed(d).replace('.', ',');
/** სერვოძრავა ზემოდან: კორპუსი, სკალა და ფრთა. */
const dial = (p: Pen, x: number, y: number, deg: number) => {
  for (let d = 0; d <= 180; d += 15) { const a = (d * Math.PI) / 180, big = d % 45 === 0, r = big ? 88 : 94; p.line(x + r * Math.cos(a), y - r * Math.sin(a), x + 101 * Math.cos(a), y - 101 * Math.sin(a), { color: ink.soft, w: big ? 3 : 1.5 }); if (big) p.text(`${d}°`, x + 121 * Math.cos(a), y - 116 * Math.sin(a), { size: 14 }); }
  p.rect(x - 62, y - 18, 84, 36, '#2a63c8', '#1f4f9f', 5, 2); p.ring(x, y, 15, 15, { color: '#1f4f9f', w: 2 }); const a = (deg * Math.PI) / 180; p.line(x, y, x + 76 * Math.cos(a), y - 76 * Math.sin(a), { color: '#aab4b1', w: 15 }); p.line(x, y, x + 76 * Math.cos(a), y - 76 * Math.sin(a), { color: '#f8faf9', w: 11 }); p.ball(x, y, 9, ink.grey);
};
export const ServoFig = () => <Figure h={300} label="იმპულსის ხანგრძლივობა კუთხეს განსაზღვრავს" still knobs={[{ key: 'w', label: 'იმპულსის ხანგრძლივობა', min: 540, max: 2400, def: 1000, step: 20, show: (x) => `${dec(x / 1000, 2)} მწმ` }]}
  note={(v) => `${dec(v.w / 1000, 2)} მილიწამიანი იმპულსი ღერძს დაახლოებით ${Math.round(angleOf(v.w * 1e-6))}°-ზე აბრუნებს. ფეხი დროის მხოლოდ ${dec(v.w / 200, 1)} პროცენტშია მაღალ დონეზე.`}
  draw={(p, _, v) => {
    dial(p, 470, 190, angleOf(v.w * 1e-6)); const X = (ms: number) => 40 + ms * 11.4, w = v.w / 1000, hi = 110, lo = 190;
    p.curve([[X(-1), lo], [X(0), lo], [X(0), hi], [X(w), hi], [X(w), lo], [X(20), lo], [X(20), hi], [X(Math.min(22.4, 20 + w)), hi], ...(w < 2.3 ? [[X(20 + w), lo], [X(22.4), lo]] as [number, number][] : [])], { color: ink.orange, w: 3.5 }); p.text('D9 ფეხი', 34, 56, { size: 15, bold: true, align: 'left', color: ink.text }); p.text('5 V', X(w) + 8, hi, { size: 14, align: 'left' });
    p.line(X(0), 222, X(20), 222, { color: ink.soft, w: 1.5 }); p.head(X(20), 222, 0, { color: ink.soft }); p.head(X(0), 222, Math.PI, { color: ink.soft }); p.text('20 მილიწამი', X(10), 242, { size: 14.5 }); p.text(`${dec(w, 2)} მწმ`, X(w / 2) + 22, 96, { size: 14.5, bold: true, color: ink.orange });
  }} />;

export const TorqueFig = () => <Figure h={300} label="მომენტი მკლავის სიგრძეზეა დამოკიდებული" still knobs={[{ key: 'm', label: 'ტვირთის მასა', min: 10, max: 300, def: 100, step: 10, show: (x) => `${x} გ` }, { key: 'l', label: 'მანძილი ღერძიდან', min: 2, max: 20, def: 10, step: 1, show: (x) => `${x} სმ` }]}
  note={(v) => { const t = (v.m / 1000) * v.l; return `მომენტი ${dec(v.m / 1000, 2)} · ${v.l} = ${dec(t, 2)} კგ·სმ. ${t > STALL ? 'ეს ზღვარზე მეტია: ღერძი ჩერდება და ძრავა ხურდება.' : t > STALL / 2 ? 'ძრავა ტვირთს ასწევს, მაგრამ მარაგი მცირეა.' : 'ძრავა ტვირთს თავისუფლად ასწევს.'}`; }}
  draw={(p, _, v) => {
    const t = (v.m / 1000) * v.l, bad = t > STALL, a = bad ? 0.5 : -0.12, x = 90, y = 130, L = 18 * v.l + 20, ex = x + L * Math.cos(a), ey = y + L * Math.sin(a), s = 14 + 1.6 * Math.sqrt(v.m); p.rect(x - 26, y - 26, 52, 84, '#2a63c8', '#1f4f9f', 6, 2); p.line(x, y, ex, ey, { color: '#aab4b1', w: 15 }); p.line(x, y, ex, ey, { color: '#f8faf9', w: 11 }); p.ball(x, y, 11, ink.grey); p.line(ex, ey, ex, ey + 26, { color: ink.soft, w: 2 }); p.rect(ex - s / 2, ey + 26, s, s, bad ? ink.plus : ink.green, undefined, 3); p.text(`${v.m} გ`, ex + s / 2 + 8, ey + 26 + s / 2, { size: 14.5, align: 'left' });
    const W = (k: number) => 60 + (k / 3) * 500; p.rect(60, 262, 500, 14, '#e4e9e7', undefined, 7); p.rect(60, 262, W(Math.min(3, t)) - 60, 14, bad ? ink.plus : ink.green, undefined, 7); p.line(W(STALL), 252, W(STALL), 284, { color: ink.text, w: 3 }); p.text('ზღვარი 1,8 კგ·სმ', W(STALL), 242, { size: 14.5, bold: true, color: ink.text });
  }} />;
