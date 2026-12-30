import { mapVec3, type VoxelVolume, type VoxelWriter, type Vec3, type Point } from "../model/volume.ts";

export type RenderVolume = Pick<VoxelVolume, "size" | "get" | "contains" | "occupied" | "forEach"> & {
  readonly allocatedChunks?: number;
  copyBlocksTo?(target: Uint8Array, offset: (x: number, y: number, z: number) => number): void;
};
// Keep the shader's 256-texel row stride. Each nonempty 8³ block fills
// two rows. Up to 128 blocks fit in a single (possibly short) layer.
export function atlasShape(count: number): Vec3 {
  if (!count) return [1, 1, 1];
  return [256, Math.min(256, count * 2), Math.ceil(count / 128)];
}

export function pageOffset(page: number, x: number, y: number, z: number) {
  return ((page - 1) << 9) + (x & 7) + ((y & 7) << 3) + ((z & 7) << 6);
}

// Limits apply to physical allocations. A nearly empty world can be much
// larger than either texture. Keep the old 32 MiB lookup / 64 MiB data
// budgets, including the second byte used by isosurface corner masks.
const entries = ([w, h, d]: Point) => w * h * d;
const crossings = ([w, h, d]: Point) => w + h + d - 2;
export const maxRaySteps = 8192;
const maxAddresses = 8 * 1024 * 1024;
const layerPages = 128;
const addressLimit = maxAddresses / 512;
const key = (x: number, y: number, z: number, [w, h]: Point) => x + w * (y + h * z);

export function visitVolume(volume: RenderVolume, add: VoxelWriter) {
  if (volume.forEach) volume.forEach(add);
  else for (const voxel of volume.occupied()) add(...voxel);
}

// A surface sample can touch the next brick along any of the three axes.
// Both the 64³ region index and the 8³ brick index use the same rule.
function markPages(
  volume: RenderVolume,
  shift: number,
  surface: boolean,
  visit: (x: number, y: number, z: number) => void,
) {
  if (!surface) {
    visitVolume(volume, (x, y, z) => visit(x >> shift, y >> shift, z >> shift));
    return;
  }
  visitVolume(volume, (x, y, z) => {
    for (let k = z >> shift; k <= (z + 1) >> shift; k++)
      for (let j = y >> shift; j <= (y + 1) >> shift; j++)
        for (let i = x >> shift; i <= (x + 1) >> shift; i++) visit(i, j, k);
  });
}

function leafTable(volume: RenderVolume, size: Point, surface: boolean) {
  // A region addresses 8³ brick numbers. The first part of the same
  // R32UI texture stores the root; occupied regions get one page each.
  const roots = mapVec3(size, (n) => Math.ceil(n / 64));
  const directory = new Uint32Array(entries(roots));
  let pages = Math.ceil(directory.length / 512);
  markPages(volume, 6, surface, (x, y, z) => {
    const at = key(x, y, z, roots);
    if (directory[at]) return;
    if (pages === addressLimit)
      throw new Error("Таблица адресов рендера превышает 32 МиБ. Скройте часть разнесённых объектов.");
    directory[at] = ++pages;
  });
  const tableSize = atlasShape(pages);
  const blocks = new Uint32Array(entries(tableSize));
  blocks.set(directory);
  const index = (x: number, y: number, z: number) => {
    const region = blocks[key(x >> 3, y >> 3, z >> 3, roots)];
    return pageOffset(region, x, y, z);
  };
  return { blocks, roots, tableSize, index, firstLeaf: directory.length };
}

export function gridExtent(size: Point) {
  // Above 8192 the float spacing exceeds the ray origin bias of 0.0008.
  if (size.length !== 3 || size.some((n) => !Number.isInteger(n) || n < 1 || n > 8192))
    throw new Error(
      "Для точного расчёта лучей нужно от 1 до 8192 ячеек по каждой оси. Сблизьте объекты.",
    );
  return Math.max(...size);
}

export function sparseGrid(volume: RenderVolume, surface: boolean, max3D = 1024) {
  const size = mapVec3(volume.size, (n) => n + Number(surface));
  const coarse = mapVec3(size, (n) => Math.ceil(n / 8));
  const hierarchical = Math.max(...coarse) > 256 || entries(coarse) > maxAddresses;
  const { blocks, roots, tableSize, index, firstLeaf } = hierarchical
    ? leafTable(volume, size, surface)
    : {
        blocks: new Uint32Array(entries(coarse)),
        tableSize: coarse,
        roots: undefined,
        index: (x: number, y: number, z: number) => key(x, y, z, coarse),
        firstLeaf: 0,
      };
  const channels = surface ? 2 : 1;
  const devicePages = layerPages * max3D;
  const budgetPages = 131072 / channels;
  function checkCount(count: number) {
    if (count > budgetPages)
      throw new Error("Атлас рендера превышает 64 МиБ. Уменьшите число занятых блоков 8³.");
    if (count > devicePages)
      throw new Error(
        "Атлас превышает предел 3D-текстуры видеокарты (" + max3D + "). Скройте часть объектов.",
      );
  }
  // Local and composed volumes provide exact counts. Other sources and
  // isosurfaces need a marking pass before we can allocate the atlas.
  const allocated = volume.allocatedChunks;
  const direct = !surface && allocated !== undefined && Number.isInteger(allocated);
  let count = 0;
  if (!direct) {
    markPages(volume, 3, surface, (x, y, z) => {
      const at = index(x, y, z);
      if (!blocks[at]) {
        checkCount(++count);
        blocks[at] = count;
      }
    });
  }
  const total = direct ? allocated : count;
  checkCount(total);
  // A line visits at most nx + ny + nz - 2 bricks. Each occupied brick
  // may cost up to 21 additional cell crossings (3 axes × 7 planes).
  const steps = Math.min(crossings(size), crossings(coarse) + 21 * total);
  if (steps > maxRaySteps)
    throw new Error("Путь луча может превысить 8192 шага. Сблизьте объекты или скройте часть сцены.");
  // Preserve the original layer shape for the existing paged world path.
  const fullLayer = !direct && !surface && !hierarchical;
  const atlasSize = atlasShape(fullLayer ? Math.max(layerPages, total) : total);
  const cells = new Uint8Array(entries(atlasSize) * channels);
  function offset(x: number, y: number, z: number) {
    const at = index(x >> 3, y >> 3, z >> 3);
    if (direct && !blocks[at]) blocks[at] = ++count;
    const page = blocks[at];
    return pageOffset(page, x, y, z);
  }
  const grid = {
    size,
    coarse,
    blocks,
    ...(roots && { roots }),
    tableSize,
    cells,
    atlasSize,
    paged: true,
  };
  return { grid, offset, firstLeaf };
}
