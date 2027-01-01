/** OLED ეკრანის ხატვა ტილოზე: ყოველი წერტილი ცალკე კვადრატია, მათ შორის კი ბნელი ხაზი რჩება. */
export const inks = [['#eef6ff', '#eef6ff'], ['#6fd3ff', '#6fd3ff'], ['#ffd94a', '#6fd3ff']];
export function drawBits(c: HTMLCanvasElement, bits: Uint8Array | undefined, color = 0, glare = 1) {
  const g = c.getContext('2d')!, k = c.width / 128; g.globalAlpha = 1; g.fillStyle = '#05070a'; g.fillRect(0, 0, c.width, c.height); if (!bits) return;
  g.globalAlpha = 0.45 + 0.55 * glare; for (let y = 0; y < 64; y++) { g.fillStyle = (inks[color] ?? inks[0])[y < 16 ? 0 : 1]; for (let x = 0; x < 128; x++) if (bits[y * 16 + (x >> 3)] & (0x80 >> (x & 7))) g.fillRect(x * k, y * k, k * 0.9, k * 0.9); } g.globalAlpha = 1;
}
