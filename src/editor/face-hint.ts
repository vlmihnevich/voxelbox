import type { Bounds, Vec3, Voxel } from "../model/volume.ts";
import type { Layer } from "../model/document.ts";
import type { Selection } from "./mask.ts";
import { visitBrushSelection, visitWrites, type BrushContext } from "./brushes.ts";
import { FaceColumns } from "./face.ts";
import { FaceLayers } from "./face-layers.ts";

export type FaceHint = { faceHover: true; cells: Voxel[]; range?: Bounds };

// Hovering the same connected wall should be independent of its area. Keep
// only the last footprint, never an entire model or a list of old frames.
export function faceHint() {
  let last: {
    key: string;
    face: FaceColumns;
    layer: Layer;
    selection: Selection | null;
    guide: FaceHint;
  } | null = null;
  return (stroke: BrushContext | null) => {
    if (!stroke?.hit) {
      last = null;
      return;
    }
    const { session, brush, normal, tool, color } = stroke;
    const doc = session.doc;
    const key = [
      doc.revision,
      tool,
      color,
      normal.join(),
      brush.depth,
      brush.mask,
      brush.axes.join(),
      brush.mirror.join(),
      brush.sameColor,
      brush.diagonal,
      brush.useFaceColor,
    ].join("/");
    if (
      last?.key === key &&
      last.layer === session.active &&
      last.selection === session.selection &&
      last.face.contains(stroke.hit)
    )
      return last.guide;
    const face = new FaceColumns(stroke);
    const guide: FaceHint = { faceHover: true, cells: [] };
    last = { key, face, layer: session.active, selection: session.selection, guide };
    const copies = 1 << brush.mirror.filter(Boolean).length;
    const estimate = face.columns.length * Math.min(brush.depth, face.limit) * copies;
    if (estimate > 4096 || brush.axes.some(Boolean)) {
      const depth = Math.min(brush.depth, face.limit);
      const range = face.simple
        ? face.envelope(depth).range
        : FaceLayers.hoverRange({ ...stroke, face }, depth);
      if (range) guide.range = range;
    } else {
      const min: Vec3 = [...doc.size],
        max: Vec3 = [-1, -1, -1];
      const visit = tool === "select" ? visitBrushSelection : visitWrites;
      visit({ ...stroke, face }, (x, y, z, c) => {
        const p: Voxel = [x, y, z, c];
        guide.cells.push(p);
        for (let i = 0; i < 3; i++) {
          min[i] = Math.min(min[i], p[i]);
          max[i] = Math.max(max[i], p[i]);
        }
      });
      if (guide.cells.length) guide.range = { min, max };
    }
    return guide;
  };
}
