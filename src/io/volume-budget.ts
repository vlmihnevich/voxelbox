import type { VoxelVolume } from "../model/volume.ts";
import type { VoxelDocument } from "../model/document.ts";
import type { Pattern } from "../scene/graph.ts";

export type CheckVolume = (volume: VoxelVolume) => void;
type Usage = { blocks: number; cells: number; layers: number };
// A layer is unpacked independently even if its storage was shared with a
// duplicate or a held frame in the editor. Account for the decoded footprint,
// including stamps, before allowing a file to replace an existing project.
function account(size: Usage, volume: VoxelVolume) {
  size.blocks += volume.allocatedChunks;
  size.cells += volume.count;
  if (++size.layers > 16384 || size.blocks > 262144)
    throw Error(
      "Слишком большой объём моделей. Один проект поддерживает до 16 384 слоёв и 262 144 непустых блоков 8³. Разделите проект на части.",
    );
}

export function volumeBudget(): CheckVolume {
  const size = { blocks: 0, cells: 0, layers: 0 };
  return (volume) => account(size, volume);
}

export function checkWorkspaceSize(models: Iterable<VoxelDocument>, patterns: readonly Pattern[] = []) {
  const size = { blocks: 0, cells: 0, layers: 0 };
  for (const model of models) for (const layer of model.layers) account(size, layer.volume);
  for (const { doc } of patterns) for (const layer of doc.layers) account(size, layer.volume);
  return size;
}
