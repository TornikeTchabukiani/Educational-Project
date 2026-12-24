import { mkdirSync, writeFileSync } from 'node:fs';
import { it } from 'vitest';
import { circuits } from '../src/content/circuits';
import { toKicad } from '../src/kicad/export';

/** განაახლებს examples/kicad-ს: ეს პროექტები KiCad-ში პირდაპირ იხსნება. */
it('წერს KiCad-ის მაგალითებს', () => {
  for (const [id, folder] of [['delay', 'delay-led'], ['blinker', 'blinker']] as const) {
    const dir = new URL(`../examples/kicad/${folder}/`, import.meta.url);
    mkdirSync(dir, { recursive: true });
    for (const [f, text] of Object.entries(toKicad(circuits[id], folder))) writeFileSync(new URL(f, dir), text);
  }
});
