import { VoxelDocument } from "../../src/model/document.ts";
import { VoxelVolume } from "../../src/model/volume.ts";
import { initialData, evaluateGraph } from "../../src/scene/graph.ts";
import { decodeSceneVox } from "../../src/io/vox-scene.ts";
import { globalCells, worlds } from "./paired-scenes.mjs";
function seed(size) {
  const v = new VoxelVolume(size);
  for (let x = 1; x <= 3; x++)
    for (let y = 1; y <= 3; y++) for (let z = 1; z <= 3; z++) v.set(x, y, z, x === 2 ? 23 : 54);
  v.set(1, 1, 3, 0);
  v.set(4, 1, 1, 6);
  v.set(5, 1, 1, 6);
  v.set(6, 5, 2, 142);
  v.set(2, 4, 3, 117);
  return initialData(new VoxelDocument(v), "Seed");
}
export function suite(world) {
  const inputs = world
    ? Object.fromEntries(Object.entries(worlds).map(([id, c]) => [id, c.create]))
    : { QOdd: () => seed([9, 7, 5]), QEven: () => seed([8, 8, 8]) };
  const commands = {
    Base: "",
    FlipX: "flip x",
    LoopX: "loop x +1",
    RotZ: "rot90 z",
    RotX: "rot90 x",
    MirrorX: "mir x",
    DiagZ: "dia z",
    Angle: "rot z 30",
    Shear: "shear z 0.2 0.2",
    Scale: "scale xyz 2",
    ScaleX: "scale x 2",
    Repeat: "repeat xy 2",
    Shrink: "shrink",
    Double: "x2",
    Half: "xh",
    Dilate: "dil",
    Erode: "ero",
    Fill: "fill",
    Full: "full",
    Reverse: "rev",
    Ellipsoid: "prim elli",
    Pyramid: "prim pyra",
    Cone: "prim cone",
    Cylinder: "prim cyli",
    KeyU: "@u",
    ClearCone: ["zero", "prim cone"],
    ClearPyramid: ["zero", "prim pyra"],
    ColorShift: "pal_add r 20",
    ColorSet: "rgb 100 120 50",
  };
  const cases = Object.fromEntries(
    Object.keys(inputs).flatMap((key) =>
      Object.entries(world ? worlds[key].commands : commands).map(([title, command]) => [
        key + title,
        { key, command, title, world },
      ]),
    ),
  );
  return { inputs, cases };
}
export function info(bytes, world, { frame = 0, layer } = {}) {
  const { data } = decodeSceneVox(bytes);
  const palette = data.palette;
  if (world) return { ...globalCells(data), palette };
  const graph = evaluateGraph(data, frame);
  const model =
      layer === undefined ? graph.items[0] : graph.items.find((it) => it.node.layer === layer),
    volume = model.doc.visibleVolume;
  const cells = new Map(),
    counts = {};
  volume.forEach((x, y, z, index) => {
    cells.set([x, y, z].join(), index);
    counts[index] = (counts[index] ?? 0) + 1;
  });
  return {
    palette,
    cells,
    counts,
    count: cells.size,
    size: volume.size.join("×"),
    pose: model.transform.t.join(),
    layers: graph.items.map((it) => it.node.layer),
    items: graph.items.length,
  };
}

export function difference(a, b) {
  let shape = 0,
    tint = 0;
  for (const k of new Set([...a.cells.keys(), ...b.cells.keys()])) {
    if (!a.cells.has(k) || !b.cells.has(k)) shape++;
    else if (a.cells.get(k) !== b.cells.get(k)) tint++;
  }
  const palette = [];
  for (let k = 1; k <= 255; k++) if (a.palette[k] !== b.palette[k]) palette.push(k);
  const placement = (scene) =>
    scene.rows
      ?.map((row) => row.slice(row.indexOf("/")))
      .sort()
      .join(" ");
  const metadata =
    a.size !== b.size ||
    a.pose !== b.pose ||
    a.groups !== b.groups ||
    a.objects !== b.objects ||
    placement(a) !== placement(b);
  return { shape, tint, palette, metadata, same: !shape && !tint && !metadata && !palette.length };
}
