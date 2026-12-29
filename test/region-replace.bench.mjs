// Cost of full-grid replacement and both filter neighbourhoods at 256³.
import { VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { EditorSession } from "../src/editor/session.ts";
import { modifySpace, primitive } from "../src/editor/patterns.ts";
import { applyFilter } from "../src/editor/filters.ts";

const size = [256, 256, 256],
  length = 256 ** 3;
function time(label, run) {
  const start = performance.now();
  run();
  console.log(label + "\t" + Math.round(performance.now() - start) + " ms");
}
const inputs = {
  sparse: Uint8Array.from({ length }, (_, i) => (Math.imul(i, 2654435761) >>> 24 < 40 ? 3 : 0)),
  dense: new Uint8Array(length).fill(3),
};
for (const [name, source] of Object.entries(inputs))
  for (const action of ["dilate", "erode"])
    for (const neighbors of [6, 26])
      for (const iterations of [1, 32])
        time([name, action, neighbors, "×" + iterations].join(" "), () =>
          applyFilter({ source, size, mask: null }, { action, color: 7, iterations, neighbors }),
        );
for (const replace of [false, true]) {
  const s = new EditorSession(new VoxelDocument(new VoxelVolume(size)));
  const label = replace ? "replace " : "add ";
  time(label + "full, empty", () => modifySpace(s, "full", 5, replace));
  time(label + "full, occupied", () => modifySpace(s, "full", 6, replace));
  time(label + "cone, occupied", () => primitive(s, "cone", 7, replace));
  time(label + "undo", () => s.undo());
}
