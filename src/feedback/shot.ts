/** WebGL-ის სურათი დახატვისთანავე ქრება, ამიტომ სცენა ამ ფუნქციით თავიდან იხატება და სურათს მაშინვე გვაძლევს. */
export type Snap = HTMLCanvasElement & { snap?: () => void };
const picture = (c: Snap) => { try { if (!c.snap) return c.toDataURL('image/png'); c.snap(); return c.toDataURL('image/jpeg', 0.85); } catch { return ''; } };
const load = (src: string, wait = 6000) => new Promise<HTMLImageElement>((ok, no) => { const m = new Image(); setTimeout(() => no(new Error('დრო ამოიწურა')), wait); m.onload = () => ok(m); m.onerror = () => no(new Error('სურათი ვერ გაიხსნა')); m.src = src; });
/** სურათს აპატარავებს, რომ სუსტ ინტერნეტშიც გაიგზავნოს. */
export function shrink(m: CanvasImageSource, w: number, h: number, max = 1500): string { const k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); const g = c.getContext('2d')!; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(m, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', 0.72); }
export async function fromFile(f: Blob): Promise<string> { const url = URL.createObjectURL(f); try { const m = await load(url, 20000); return shrink(m, m.naturalWidth, m.naturalHeight); } finally { URL.revokeObjectURL(url); } }

/** გვერდის სურათი ისე, როგორც მომხმარებელი ხედავს. თუ ბრაუზერი ამას არ უშვებს, მხოლოდ 3D სცენას ვიღებთ. */
export async function shoot(): Promise<string | undefined> {
  const W = innerWidth, H = innerHeight, live = [...document.querySelectorAll('canvas')] as Snap[], seen = live.map((c) => { const r = c.getBoundingClientRect(); return r.bottom > 0 && r.top < H && r.width > 0 ? picture(c) : ''; });
  try {
    const body = document.body.cloneNode(true) as HTMLElement; for (const o of body.querySelectorAll('script,style,.fbk')) o.remove();
    body.querySelectorAll('canvas').forEach((c, i) => { const m = document.createElement('img'), r = live[i].getBoundingClientRect(); for (const a of c.attributes) if (a.name !== 'width' && a.name !== 'height') m.setAttribute(a.name, a.value); m.setAttribute('style', `${c.getAttribute('style') ?? ''};width:${live[i].offsetWidth || r.width}px;height:${live[i].offsetHeight || r.height}px`); if (seen[i]) m.src = seen[i]; c.replaceWith(m); });
    const from = document.body.querySelectorAll<HTMLElement>('input,textarea,select'), to = body.querySelectorAll<HTMLElement>('input,textarea,select'); let k = 0;
    for (const a of from) { if (a.closest('.fbk')) continue; const b = to[k++]; if (!b) break; if (a instanceof HTMLTextAreaElement) b.textContent = a.value; else if (a instanceof HTMLInputElement) { if (a.type === 'password') b.setAttribute('value', ''); else b.setAttribute('value', a.value); if (a.checked) b.setAttribute('checked', ''); else b.removeAttribute('checked'); } else if (a instanceof HTMLSelectElement) (b as HTMLSelectElement).options[a.selectedIndex]?.setAttribute('selected', ''); }
    const css = [...document.styleSheets].map((s) => { try { return [...s.cssRules].map((r) => r.cssText).join('\n'); } catch { return ''; } }).join('\n').replaceAll(']]>', ''), xml = new XMLSerializer(); body.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml'); body.setAttribute('style', `margin:0;width:${document.documentElement.clientWidth}px;transform:translateY(${-scrollY}px)`);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><style><![CDATA[${css}]]></style><foreignObject width="${W}" height="${Math.max(H, document.body.scrollHeight)}">${xml.serializeToString(body)}</foreignObject></svg>`;
    const m = await load(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`); if ('decode' in m) await m.decode().catch(() => {}); return shrink(m, W, H);
  } catch { const best = live.map((c, i) => ({ c, i })).filter(({ i }) => seen[i]).sort((a, b) => b.c.width * b.c.height - a.c.width * a.c.height)[0]; if (!best) return undefined; try { const m = await load(seen[best.i]); return shrink(m, m.naturalWidth, m.naturalHeight); } catch { return undefined; } }
}
