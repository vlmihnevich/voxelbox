import type { Tints } from "./world.ts";
import { hash } from "./noise.ts";

type Bed = readonly [
  thickness: number,
  setback: number,
  kind: "cliff" | "slope",
  tones: readonly number[],
];
export const RIVER_BED = 18;
export const RIVER_LEVEL = 24;
const FLOOR = 36;

// A canyon wall is one curve: how far the rock face stands back from the
// river at every height. The curve is deliberately not monotonic. Soft
// partings recede below hard beds, which gives real overhangs and ledges.
export function strata(c: Tints) {
  const beds: Bed[] = [
    [31, 24, "slope", c.schist],
    [27, 5, "cliff", c.maroon],
    [17, 36, "slope", c.shale],
    [59, 7, "cliff", c.redwall],
    [24, 26, "slope", c.ledges],
    [27, 4, "cliff", c.cream],
    [31, 28, "slope", c.purple],
    [42, 5, "cliff", c.coral],
    [14, 20, "slope", c.pink],
    [31, 4, "cliff", c.white],
    [16, 18, "slope", c.ochre],
    [14, 3, "cliff", c.limestone],
    [22, 24, "slope", c.mauve],
    [62, 7, "cliff", c.vermilion],
    [11, 12, "slope", c.pink],
    [49, 5, "cliff", c.apricot],
    [12, 2, "cliff", c.caprock],
  ];
  const height = FLOOR + beds.reduce((sum, [h]) => sum + h, 0);
  const setback = new Float32Array(height);
  const bedAt = new Uint8Array(height);
  const levels: number[] = [FLOOR];
  for (let z = 0; z < FLOOR; z++)
    setback[z] = z < RIVER_BED ? -1000 : z < 28 ? 19 + (z - RIVER_BED) * 3 : 43 + (z - 28) * 4;
  let z = FLOOR,
    w = 75;
  for (const [i, [h, back, kind]] of beds.entries()) {
    for (let k = 0; k < h; k++) {
      bedAt[z + k] = i;
      let v = w + (back * k) / h;
      if (kind === "slope") {
        // Treads and risers of irregular height within the soft shales.
        const riser = 4 + (i % 3) * 2;
        v = w + (back * (Math.floor(k / riser) * riser + 0.25 * (k % riser))) / h;
      } else if (k < 7) v += 8 - k * 0.5;
      else if (k > h - 6) v -= 3;
      else if (h > 50 && Math.abs(k - Math.floor(h * 0.62)) < 3) v += 5;
      setback[z + k] = v;
    }
    z += h;
    w += back;
    levels.push(z);
  }
  // The distance needed to stand on a given bed, including all partings.
  function capAt(level: number) {
    let max = 0;
    for (let k = RIVER_BED; k < level; k++) max = Math.max(max, setback[k]);
    return Math.ceil(max) + 1;
  }
  const reach = capAt(height);
  // Solid spans for each integer distance. Columns only shift this list.
  const profiles: Int16Array[] = [];
  for (let d = 0; d <= reach; d++) {
    const spans: number[] = [];
    let open = -1;
    for (let k = 0; k <= height; k++) {
      const solid = k < height && setback[k] < d;
      if (solid && open < 0) open = k;
      else if (!solid && open >= 0) {
        spans.push(open, k);
        open = -1;
      }
    }
    profiles.push(Int16Array.from(spans));
  }
  // Two or three voxel laminae share a tone across the whole landscape.
  const lamina = new Uint8Array(height);
  for (let k = 0, tone = 1; k < height; k++) {
    if (hash(k, 5) < 0.4) tone = Math.floor(hash(k, 9) * 2.99) + Number(hash(k, 1) < 0.25);
    lamina[k] = Math.min(3, tone);
  }
  return { beds, levels, height, reach, profiles, capAt, bedAt, lamina };
}
export type Strata = ReturnType<typeof strata>;
