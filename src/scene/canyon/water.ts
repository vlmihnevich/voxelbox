import { hash } from "./noise.ts";
import type { Terrain } from "./terrain.ts";
import type { Desert } from "./world.ts";

// Pour a ribbon over the actual rock. It lies on each ledge and drops
// down each face until it meets the river, so no gap can open behind it.
export function falls({ canvas, c }: Desert, land: Terrain) {
  const out = canvas("falls", "Водопад и песчаные реки", "Водопады и осыпи");
  type Pour = { from: [number, number]; to: [number, number]; width: number; tones: readonly number[] };
  function pour({ from: [x, y], to, width, tones }: Pour) {
    const dx = to[0] - x,
      dy = to[1] - y,
      length = Math.hypot(dx, dy);
    for (let j = -width; j <= width; j += 0.5) {
      let last = -1;
      const frayed = width - Math.abs(j) < 3;
      for (let i = 0; i <= length; i += 0.5) {
        const u = x + (dx * i - dy * j) / length,
          v = y + (dy * i + dx * j) / length;
        if (!land.inside(Math.round(u), Math.round(v)) || land.wet(u, v)) break;
        const h = land.ground(u, v);
        const top = Math.max(h + 1, last);
        for (let z = h; z < top; z++) {
          if (frayed && hash(Math.round(j), z >> 3, 5) < 0.4) continue;
          const strand = hash(Math.round(j * 1.4), z >> 4, 3);
          out.put(u, v, z, tones[Math.floor(strand * tones.length)]);
        }
        last = h;
      }
    }
  }
  const spray = [c.river[3], c.river[4], c.foam, c.foam];
  pour({ from: [610, 1480], to: [700, 1330], width: 17, tones: spray });
  pour({ from: [560, 1390], to: [690, 1320], width: 6, tones: spray });
  pour({ from: [650, 850], to: [1040, 850], width: 8, tones: c.sands[0] });
  pour({ from: [720, 1010], to: [960, 1000], width: 5, tones: c.sands[5] });
  out.finish();
}
