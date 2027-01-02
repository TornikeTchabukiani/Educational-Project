import { Figure, ink } from '../ui/Figure';

const dec = (x: number) => x.toFixed(1).replace('.', ',').replace('-', '−'), rad = (d: number) => (d * Math.PI) / 180;
/** მაჯის ადგილი სანტიმეტრებში: მანძილი ღერძიდან და სიმაღლე მაგიდიდან. */
export const wrist = (a: number, b: number) => { const f = a + b - 180; return { f, r: 8 * (Math.cos(rad(a)) + Math.cos(rad(f))), h: 8 + 8 * (Math.sin(rad(a)) + Math.sin(rad(f))) }; };
export const ArmFig = () => <Figure h={330} label="მაჯის ადგილი ორი კუთხიდან" still knobs={[{ key: 'a', label: 'მხარი, α', min: 0, max: 120, def: 60, step: 5, show: (x) => `${x}°` }, { key: 'b', label: 'იდაყვი, β', min: 40, max: 180, def: 100, step: 5, show: (x) => `${x}°` }]}
  note={(v) => { const q = wrist(v.a, v.b); return `წინამხარი ჰორიზონტთან ${dec(q.f).replace(',0', '')}° კუთხეს ქმნის. მაჯა ღერძიდან ${dec(q.r)} სმ-ზეა, მაგიდიდან კი ${dec(q.h)} სმ სიმაღლეზე${q.h < 0 ? '. ასეთი პოზა შეუძლებელია: მაგიდა უშლის ხელს' : ''}.`; }}
  draw={(p, _, v) => {
    const K = 13, x0 = 210, y0 = 296, X = (r: number) => x0 + r * K, Y = (h: number) => y0 - h * K, q = wrist(v.a, v.b), E = [8 * Math.cos(rad(v.a)), 8 + 8 * Math.sin(rad(v.a))], orange = '#ef8a24';
    p.line(40, y0, 610, y0, { color: '#a87a52', w: 5 }); p.rect(x0 - 34, y0 - 26, 68, 24, '#2b3138', undefined, 5); p.rect(x0 - 15, Y(8), 30, 8 * K - 26, orange, undefined, 4);
    p.line(X(0), Y(8), X(0) + 78, Y(8), { color: ink.soft, w: 1.5, dash: [5, 5] }); p.line(X(E[0]), Y(E[1]), X(E[0]) + 70, Y(E[1]), { color: ink.soft, w: 1.5, dash: [5, 5] }); p.ring(X(0), Y(8), 46, 46, { color: ink.minus, w: 2 }, -rad(v.a), 0); p.text('α', X(0) + 60 * Math.cos(rad(v.a / 2)), Y(8) - 60 * Math.sin(rad(v.a / 2)), { size: 17, bold: true, color: ink.minus }); if (Math.abs(q.f) > 4) { p.ring(X(E[0]), Y(E[1]), 38, 38, { color: ink.green, w: 2 }, Math.min(0, -rad(q.f)), Math.max(0, -rad(q.f))); p.text('φ', X(E[0]) + 82, Y(E[1]) + (q.f < 0 ? 11 : -11), { size: 17, bold: true, color: ink.green }); }
    p.line(X(0), Y(8), X(E[0]), Y(E[1]), { color: orange, w: 17 }); p.line(X(E[0]), Y(E[1]), X(q.r), Y(q.h), { color: '#f5a552', w: 14 }); for (const [r, h] of [[0, 8], E, [q.r, q.h]]) p.ball(X(r), Y(h), 7, '#2a63c8');
    p.line(X(q.r), Y(q.h), X(q.r), y0, { color: ink.plus, w: 1.8, dash: [6, 5] }); p.text(`h = ${dec(q.h)} სმ`, X(q.r) + 10, (Y(q.h) + y0) / 2, { size: 15, align: 'left', bold: true, color: ink.plus }); p.line(X(0), y0 + 14, X(q.r), y0 + 14, { color: ink.text, w: 2 }); p.text(`r = ${dec(q.r)} სმ`, X(q.r / 2), y0 + 27, { size: 15, bold: true, color: ink.text });
  }} />;
