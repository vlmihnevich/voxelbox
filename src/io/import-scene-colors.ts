import type { Project } from "../scene/project.ts";
import type { Objects } from "../scene/objects.ts";
import type { VoxelDocument } from "../model/document.ts";
import type { VoxelWriter } from "../model/volume.ts";
import type { Fragment } from "../editor/region.ts";
import type { Checkpoint } from "./document-transfer.ts";
import type { ImportSource } from "./import-scene-read.ts";
type PaletteSource = Pick<VoxelDocument, "palette" | "materials">;
export type ProtectedItems = {
  indices?: Iterable<number>;
  stamp?: Fragment | null;
  stampOrder?: readonly number[];
  objects?: Objects["clipboard"];
};
export type ColorMode = "extend" | "match";
import { allIndices } from "../editor/colors.ts";
import { indexMap } from "../editor/indices.ts";
import { normalizeMaterials } from "../model/materials.ts";
import { visitVolume } from "./component-transfer.ts";

// A currently invisible cell, a shape held by another frame, a library
// snapshot and even a cut object in the clipboard still own their colors.
export async function reservedColors(
  project: Project,
  { indices = [], stamp, stampOrder, objects }: ProtectedItems = {},
  checkpoint?: Checkpoint,
) {
  const used = new Set(indices);
  for (const id of Object.keys(project.doc.materials)) used.add(+id);
  const mark: VoxelWriter = (_x, _y, _z, i) => used.add(i);
  const scanned = new Set<VoxelDocument>();
  async function scan(model: VoxelDocument, order?: readonly number[]) {
    if (scanned.has(model)) return;
    scanned.add(model);
    const map = indexMap(order, project.colorOrder);
    const fill: VoxelWriter = map ? (_x, _y, _z, i) => used.add(map[i]) : mark;
    for (const { volume } of model.layers) {
      await visitVolume(volume, fill, checkpoint);
      if (checkpoint) await checkpoint();
    }
  }
  for (const doc of project.state.models.values()) await scan(doc);
  for (const item of project.state.patterns) await scan(item.doc);
  if (objects)
    for (const doc of objects.models.values())
      await scan(doc, objects.linked ? project.orderFor(doc) : objects.colorOrder);
  for (const [fragment, order] of [
    [project.clipboard, undefined],
    [stamp, stampOrder],
  ] as const) {
    if (!fragment) continue;
    const map = indexMap(order, project.colorOrder);
    const { cells } = fragment;
    // PackedCells stores the index in the upper byte. Avoid allocating a
    // four-element tuple per cell in large clipboard fragments.
    for (let i = 0; i < cells.length; i++) {
      const color = "data" in cells ? cells.data[i] >>> 24 : cells[i][3];
      used.add(map ? map[color] : color);
      if (checkpoint && !(i % 65536)) await checkpoint();
    }
  }
  return used;
}

const distance = (a: number, b: number) =>
  ((a >> 16) - (b >> 16)) ** 2 +
  (((a >> 8) & 255) - ((b >> 8) & 255)) ** 2 +
  ((a & 255) - (b & 255)) ** 2;

function entries({ palette, materials }: PaletteSource) {
  const normalized = normalizeMaterials(materials);
  return Array.from(palette, (color, i) => {
    const material = normalized[i],
      surface = JSON.stringify(material ?? null);
    return { color, material, surface, key: color + "-" + surface };
  });
}

// Reserve exact matches before assigning free slots. Allocate once per unique
// (RGB, material) pair before spending capacity on duplicate source indices.
export function planSceneColors(
  doc: PaletteSource,
  { data, counts }: Pick<ImportSource, "data" | "counts">,
  reserved: ReadonlySet<number>,
  mode: ColorMode = "extend",
) {
  if (mode !== "match" && mode !== "extend") throw Error("Неизвестный способ согласования палитры.");
  const src = entries(data),
    dst = entries(doc);
  const palette = doc.palette.slice(),
    materials = { ...doc.materials };
  const map = new Uint8Array(256),
    taken = new Set<number>(),
    changed: number[] = [];
  const used = allIndices.filter((i) => counts[i]).sort((a, b) => counts[b] - counts[a] || a - b);
  const groups = new Map<string, { members: number[]; total: number }>();
  for (const i of used) {
    const key = src[i].key;
    let group = groups.get(key);
    if (!group) groups.set(key, (group = { members: [], total: 0 }));
    group.members.push(i);
    group.total += counts[i];
  }
  function assign(i: number, j: number) {
    map[i] = j;
    taken.add(j);
  }
  const free = (i: number) => !reserved.has(i) && !taken.has(i);
  function allocate(i: number) {
    const j = free(i) ? i : (allIndices.find((k) => free(k) && !counts[k]) ?? allIndices.find(free));
    if (!j) return;
    dst[j] = src[i];
    palette[j] = src[i].color;
    const { material } = src[i];
    if (material) materials[j] = material;
    else delete materials[j];
    changed.push(j);
    assign(i, j);
  }
  if (mode === "extend") {
    const ordered = [...groups.values()].sort((a, b) => b.total - a.total);
    const missing: number[] = [];
    for (const { members } of ordered) {
      const key = src[members[0]].key;
      const exact = allIndices.filter((j) => dst[j].key === key);
      if (!exact.length) {
        missing.push(members[0]);
        continue;
      }
      // Share an immutable target when possible, leaving unused exact colors
      // available to satisfy later requests if the palette is almost full.
      const fixed = exact.filter((j) => reserved.has(j));
      const choices = fixed.length ? fixed : exact;
      const j = choices.find((k) => members.includes(k)) ?? choices[0];
      assign(members.includes(j) ? j : members[0], j);
    }
    for (const i of missing) allocate(i);
    for (const i of used)
      if (!map[i]) {
        const available = (j: number) => !taken.has(j) && dst[j].key === src[i].key;
        const j = available(i) ? i : allIndices.find(available);
        if (j) assign(i, j);
        else allocate(i);
      }
  }
  // Nearest RGB. For ties prefer the exact material, the same material
  // family, an unclaimed slot and finally the original index.
  for (const i of used)
    if (!map[i]) {
      let best = allIndices[0],
        score = Infinity;
      for (const j of allIndices) {
        const mismatch =
          src[i].surface === dst[j].surface
            ? 0
            : src[i].material?.type === dst[j].material?.type
              ? 1
              : 2;
        const rank =
          distance(src[i].color, dst[j].color) * 16 +
          mismatch * 4 +
          Number(taken.has(j)) * 2 +
          Number(i !== j);
        if (rank < score) {
          score = rank;
          best = j;
        }
      }
      assign(i, best);
    }
  const rows = used.map((i) => {
    const j = map[i];
    return {
      from: i,
      to: j,
      source: src[i].color,
      target: dst[j].color,
      count: counts[i],
      color: src[i].color !== dst[j].color,
      material: src[i].surface !== dst[j].surface,
    };
  });
  const colors = rows.filter((row) => row.color).length;
  const surfaces = rows.filter((row) => row.material).length;
  const merged = rows.length - taken.size;
  return {
    map,
    palette,
    materials,
    changed,
    rows,
    colors,
    surfaces,
    merged,
    loss: !!(colors || surfaces || merged),
  };
}
