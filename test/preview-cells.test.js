import assert from "node:assert/strict";
import test from "node:test";
import { previewCells, previewShell } from "../src/view/preview-cells.ts";
import { dab, newBrush } from "../src/editor/brushes.ts";

function ball(radius) {
  const cells = [];
  dab([40, 40, 40], { ...newBrush(), tip: "round", radius }, (x, y, z) => cells.push([x, y, z, 1]));
  const range = { min: Array(3).fill(40 - radius), max: Array(3).fill(40 + radius) };
  return { cells, range };
}
const top = (cells) => cells.reduce((n, c) => Math.max(n, c[2]), 0);

test("large previews keep the whole surface and drop only the hidden interior", () => {
  const small = ball(5);
  assert.equal(previewShell(small.cells, small.range), small.cells);
  for (const radius of [12, 31]) {
    const { cells, range } = ball(radius);
    const all = new Set(cells.map(String));
    const shell = new Set(previewShell(cells, range).map(String));
    assert.ok(shell.size > 0 && shell.size < cells.length / 2);
    assert.equal(top(previewShell(cells, range)), 40 + radius);
    for (const [x, y, z, c] of cells) {
      const open = [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ].some(([i, j, k]) =>
        [-1, 1].some((s) => !all.has(String([x + s * i, y + s * j, z + s * k, c]))),
      );
      assert.equal(shell.has(String([x, y, z, c])), open);
    }
  }
});
test("an oversized preview falls back to its frame instead of showing a part", () => {
  const cells = Array(previewCells + 1).fill([0, 0, 0, 1]);
  assert.deepEqual(previewShell(cells, { min: [0, 0, 0], max: [0, 0, 0] }), []);
});
