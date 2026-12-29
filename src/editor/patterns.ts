import { mapVec3, VoxelVolume } from "../model/volume.ts";
import type { EditorSession } from "./session.ts";
import { selected, visitOccupied, visitSelection, type Selection } from "./mask.ts";
import { extent, visitFragment, boxCommand, type Fragment } from "./region.ts";

function domain(s: EditorSession): Selection {
  return s.selection ?? { min: [0, 0, 0], max: mapVec3(s.doc.size, (n) => n - 1) };
}

// Full adds to holes by default. Replacing also recolours the occupied cells.
export function modifySpace(
  s: EditorSession,
  action: "rev" | "zero" | "full" | "fill",
  color: number,
  replace = false,
) {
  if (!s.editable) return false;
  const box = domain(s),
    volume = s.active.volume;
  if (action === "rev")
    return s.patch((set) =>
      visitSelection(box, (x, y, z) => set(x, y, z, volume.get(x, y, z) ? 0 : color)),
    );
  if (action === "full" && replace)
    return s.patch((set) => visitSelection(box, (x, y, z) => set(x, y, z, color)));
  return s.execute(boxCommand(volume, box, action === "zero" ? 0 : color, action !== "full"));
}

// Keep existing cells on either side of the mirror, copying only into holes.
export function mirror(s: EditorSession, axis: number) {
  const box = domain(s),
    volume = s.active.volume;
  const sum = box.min[axis] + box.max[axis];
  return s.patch((set) =>
    visitOccupied(volume, box, (x, y, z, index) => {
      if (axis === 0) x = sum - x;
      if (axis === 1) y = sum - y;
      if (axis === 2) z = sum - z;
      if (!volume.get(x, y, z) && (!box.mask || selected(box, x, y, z))) set(x, y, z, index);
    }),
  );
}

// Add the shape to holes, or replace the contents of the region with it.
export function primitive(
  s: EditorSession,
  kind: "elli" | "cyl" | "pyra" | "cone",
  color: number,
  replace = false,
) {
  const box = domain(s),
    volume = s.active.volume;
  const [a, b, c] = box.min,
    [w, h, d] = extent(box);
  return s.patch((set) =>
    visitSelection(box, (x, y, z) => {
      const u = (2 * (x - a) + 1 - w) / w,
        v = (2 * (y - b) + 1 - h) / h;
      const t = (z - c + 0.5) / d;
      const r = kind === "pyra" || kind === "cone" ? 1 - t : 1;
      const inside =
        kind === "pyra"
          ? Math.max(Math.abs(u), Math.abs(v)) <= r
          : u * u + v * v + (kind === "elli" ? (2 * t - 1) ** 2 : 0) <= r * r;
      if (replace) set(x, y, z, inside ? color : 0);
      else if (inside && !volume.get(x, y, z)) set(x, y, z, color);
    }),
  );
}

// Repeat the copied volume in local selection coordinates. For a fractal,
// require an occupied sample at every successive scale of the pattern.
export function pattern(s: EditorSession, action: "mask" | "tex" | "fractal", stamp: Fragment | null) {
  if (!s.editable || !stamp) return false;
  const tile = new VoxelVolume(stamp.size);
  visitFragment(stamp, (x, y, z, c) => tile.set(x, y, z, c));
  const [w, h, d] = tile.size,
    box = domain(s),
    [a, b, c] = box.min;
  function sample(x: number, y: number, z: number) {
    let value = tile.get(x % w, y % h, z % d);
    if (action !== "fractal") return value;
    while (value && ((x >= w && w > 1) || (y >= h && h > 1) || (z >= d && d > 1))) {
      x = w > 1 ? Math.floor(x / w) : 0;
      y = h > 1 ? Math.floor(y / h) : 0;
      z = d > 1 ? Math.floor(z / d) : 0;
      if (!tile.get(x % w, y % h, z % d)) value = 0;
    }
    return value;
  }
  return s.patch((set) => {
    if (action === "fractal") {
      visitSelection(box, (x, y, z) => {
        const index = sample(x - a, y - b, z - c);
        if (index) set(x, y, z, index);
      });
    } else
      visitOccupied(s.active.volume, box, (x, y, z) => {
        const index = sample(x - a, y - b, z - c);
        if (action === "mask" && !index) set(x, y, z, 0);
        if (action === "tex" && index) set(x, y, z, index);
      });
  });
}
