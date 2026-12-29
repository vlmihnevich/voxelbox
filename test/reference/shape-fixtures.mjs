import { readFileSync } from "node:fs";
import { unzipSync } from "three/examples/jsm/libs/fflate.module.js";
import { observe } from "./observed.mjs";

// Read only the original recordings. Never use an export from the codec
// under test as the oracle for model identity or layer membership.
const samples = unzipSync(readFileSync(new URL("../../parity/measurements.zip", import.meta.url)), {
  filter: ({ name }) => /^QA-1[34]\/[^/]+\.vox$/.test(name),
});

export function fixture(name) {
  return Buffer.from(samples[name + ".vox"]);
}

export function placements(bytes) {
  const { shapes, transforms, points } = observe(bytes);
  return transforms
    .sort((a, b) => b.layer - a.layer)
    .map(({ layer, child }) => {
      const { keys } = shapes.find((s) => s.id === child);
      return {
        layer,
        child,
        frames: keys.map(({ model, _f }) => ({
          frame: _f === undefined ? null : Number(_f),
          cells: points[model].map((cell) => cell.join(",")).sort(),
        })),
      };
    });
}

export function sceneContents(bytes) {
  const rows = placements(bytes);
  return {
    linked: rows[0].child === rows[1].child,
    objects: rows.map(({ layer, frames }) => ({ layer, frames })),
  };
}
