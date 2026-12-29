// Asymmetric local extents, two layers, three unrelated pivots. The second
// fixture deliberately overlaps several cells of different palette indices.
import { VoxelVolume } from "../../src/model/volume.ts";
import { VoxelDocument } from "../../src/model/document.ts";
import { initialData, objectNode, evaluateGraph } from "../../src/scene/graph.ts";
import { transformedCells } from "../../src/scene/transform.ts";

export function scene(overlap = false) {
  const data = initialData(new VoxelDocument());
  data.nodes = [];
  data.models.clear();
  data.layers = [
    { id: 0, name: "South", visible: true, locked: false },
    { id: 1, name: "North", visible: true, locked: false },
  ];
  for (const [i, name] of ["Rust", "Reed", "Sky"].entries()) {
    const size = overlap
      ? [6, 4, 4]
      : [
          [3, 5, 3],
          [6, 4, 5],
          [5, 4, 4],
        ][i];
    const t = overlap
      ? [2 * i, 0, 2]
      : [
          [-6, -1, 5],
          [2, 3, 7],
          [11, 4, 10],
        ][i];
    const volume = new VoxelVolume(size);
    for (let z = 0; z < size[2]; z++)
      for (let y = 0; y < size[1]; y++)
        for (let x = 0; x < size[0]; x++) volume.set(x, y, z, [22, 81, 140][i]);
    const id = "m" + (i + 1);
    data.models.set(id, new VoxelDocument(volume, data.palette));
    data.nodes.push(objectNode("n" + (i + 1), id, i % 2, name, t));
  }
  return data;
}
// Mark only the middle solid as a cutter. Use one Enter per step, so
// object focus, selection and marked operands survive the same transitions.
const mark = ["osel_none", "osel_layer 0", "osel_inv 0", "ooper", "osel_all 0"];
export const worlds = {
  QGroup: {
    create: () => scene(false),
    commands: {
      Base: "",
      Move: "omove x +2",
      Ground: "omove g",
      GroundKey: "@g",
      Turn: "orot z +1",
      Flip: "oflip y",
      AlignLo: "oalign z -1",
      AlignMid: "oalign x 0",
      AlignHi: "oalign z 1",
      Stack: "ogroup",
      Link: "ocopy ref | opaste",
      Copy: "ocopy | opaste",
      Position: "set opos_x 4",
      Hide: "ohide 2",
    },
  },
  QOverlap: {
    create: () => scene(true),
    commands: {
      Base: "",
      Union: "ounion",
      Intersection: "ointer",
      Subtract: "osub",
      Replace: "orep",
      CutMarked: [...mark, "osub"],
      ReplaceMarked: [...mark, "orep"],
    },
  },
};
export function globalCells(data) {
  const graph = evaluateGraph(data, 0),
    cells = new Map(),
    state = [];
  for (const it of graph.items) {
    const { transform, node, visible, doc } = it;
    state.push(
      [
        node.name,
        visible ? node.layer : "hidden",
        transform.t.join(","),
        transform.r.join(","),
        doc.size.join("×"),
      ].join("/"),
    );
  }
  for (const it of graph.visible)
    transformedCells(it.doc.visibleVolume, it.matrix, (x, y, z, c) =>
      cells.set([x, y, z].join(","), c),
    );
  return {
    cells,
    models: data.models.size,
    objects: graph.items.length,
    groups: data.nodes.length - graph.items.length,
    rows: state.sort(),
  };
}
