/** ვოლფრამის ძაფი: ნომინალურ ძაბვაზე 2400 K, გახურების დროის მუდმივა დაახლოებით 50 ms. */
export interface Filament { u: number; i: number; ta: number }
export const HOT = 2400;
const TAU = 0.05;
export const filamentR = (e: Filament, T: number) => (e.u / e.i) * (Math.max(T, 100) / HOT) ** 1.2;
/** გამოსხივებული სიმძლავრე, W: ნომინალურ რეჟიმში ის მიღებულს უდრის. */
export const radiated = (e: Filament, T: number) => (e.u * e.i * (T ** 4 - e.ta ** 4)) / (HOT ** 4 - e.ta ** 4);
/** თბოტევადობა, J/K. */
export const heatOf = (e: Filament) => (4 * e.u * e.i * TAU) / HOT;
/** დამყარებული ტემპერატურა მოცემულ ძაბვაზე. */
export function steady(e: Filament, v: number): number { let a = e.ta, b = 20000; for (let k = 0; k < 50; k++) { const T = (a + b) / 2; if ((v * v) / filamentR(e, T) > radiated(e, T)) a = T; else b = T; } return (a + b) / 2; }
/** ტემპერატურა h წამის შემდეგ, თუ ძაბვა მუდმივია. */
export function warmUp(e: Filament, T: number, v: number, h: number): number { const n = Math.min(400, Math.max(1, Math.ceil(h / 2e-4))), d = h / n, c = heatOf(e); let t = T; for (let k = 0; k < n; k++) { const next = t + (((v * v) / filamentR(e, t) - radiated(e, t)) / c) * d; t = Math.max(e.ta, Math.min(next, 6000)); } return t; }
/** SPICE-ში ტემპერატურა ცალკე კვანძის ძაბვაა: 1 V შეესაბამება 1000 K-ს. */
export const spiceFilament = (id: string, a: string, b: string, e: Filament): string[] => { const t = `T${id}`, x = `max(V(${t}),0.1)`, r = `(${e.u / e.i}*pwr(${x}/${HOT / 1000},1.2))`, k = (e.u * e.i) / (HOT ** 4 - e.ta ** 4) * 1e12; return [`B${id} ${a} ${b} I = V(${a},${b})/${r}`, `B${id}_t 0 ${t} I = V(${a},${b})*V(${a},${b})/${r}-${k}*(${x}*${x}*${x}*${x}-${(e.ta / 1000) ** 4})`, `C${id}_t ${t} 0 ${heatOf(e) * 1000} IC=${e.ta / 1000}`, `.nodeset V(${t})=${e.ta / 1000}`]; };
