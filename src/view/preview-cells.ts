import type { Bounds, Voxel } from "../model/volume.ts";

// More visited cells than this are represented by their frame alone.
export const previewCells = 140000;
// Instances the GPU mesh may grow to.
export const previewInstances = 65536;
const plain = 4096;

// Large shapes only need their surface. The hidden interior would otherwise
// use up the instance budget and cut the preview off at an arbitrary height.
export function previewShell(cells: Voxel[], { min, max }: Bounds): Voxel[] {
  if (cells.length <= plain) return cells;
  if (cells.length > previewCells) return [];
  // One empty cell on every side keeps neighbour lookups inside the grid.
  const w = max[0] - min[0] + 3,
    wh = w * (max[1] - min[1] + 3);
  const filled = new Uint8Array(wh * (max[2] - min[2] + 3));
  const at = ([x, y, z]: Voxel) => x - min[0] + 1 + (y - min[1] + 1) * w + (z - min[2] + 1) * wh;
  for (const cell of cells) filled[at(cell)] = 1;
  const shell = cells.filter((cell) => {
    const i = at(cell);
    return !(
      filled[i - 1] &&
      filled[i + 1] &&
      filled[i - w] &&
      filled[i + w] &&
      filled[i - wh] &&
      filled[i + wh]
    );
  });
  return shell.length > previewInstances ? [] : shell;
}
