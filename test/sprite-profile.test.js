import test from "node:test";
import assert from "node:assert/strict";
import { join } from "node:path";
import { profileSprite } from "../src/io/sprite-profile.ts";
import { spriteFixtures, pixels } from "./reference/sprites.mjs";

const controls = spriteFixtures();
function draw(name, kind, options) {
  const project = controls[name];
  return profileSprite(kind, project.models.get("m1").visibleVolume, project.palette, options);
}
const dir = process.env.VOXELBOX_CONTROL_DIR;
if (dir)
  for (const kind of ["iso", "planar"])
    test("native sprite export · " + kind, (t) => {
      let total = 0,
        pixelsTotal = 0;
      for (const name of Object.keys(controls)) {
        if (name === "Shade" && kind === "iso") continue;
        const expected = pixels(join(dir, name + "-" + kind + ".png"));
        const { width, height, data } = draw(name, kind);
        assert.deepEqual([width, height], [expected.width, expected.height]);
        let different = 0;
        for (let i = 0; i < data.length; i += 4) {
          assert.equal(data[i + 3], expected.rgba[i + 3], name + " silhouette");
          if (
            data[i] !== expected.rgba[i] ||
            data[i + 1] !== expected.rgba[i + 1] ||
            data[i + 2] !== expected.rgba[i + 2]
          )
            different++;
        }
        t.diagnostic(name + " " + width + "×" + height + " · " + different + " different pixels");
        total += different;
        pixelsTotal += width * height;
      }
      t.diagnostic(total + " / " + pixelsTotal);
      assert.ok(total <= (kind === "iso" ? 25 : 0));
    });

test("front projection preserves XZ, nearest occupied Y, shadow falloff, outline and clear cells", () => {
  const { data, width, height } = draw("Duo", "planar");
  assert.equal(width, 80);
  assert.equal(height, 112);
  const at = (x, y) => Array.from(data.slice((x + width * y) * 4, (x + width * y + 1) * 4));
  assert.deepEqual(at(32, 64), [34, 213, 255, 255]);
  assert.deepEqual(at(0, 0), [0, 0, 0, 0]);
  const shaded = draw("Wall", "planar"),
    plain = draw("Wall", "planar", { shadow: false });
  const addr = (32 + 31 * 96) * 4;
  assert.equal(plain.data[addr], 160);
  assert.equal(shaded.data[addr], 146);
  const border = draw("Wall", "planar", { outline: true });
  assert.deepEqual([...border.data.slice(0, 4)], [0, 0, 0, 255]);
});

test("isometric views crop empty space, keep coloured faces, rotate the sheet and reject unbounded images", () => {
  const standard = draw("Unit", "iso"),
    trim = draw("Tiny", "iso");
  assert.deepEqual(standard, trim);
  assert.deepEqual([standard.width, standard.height], [68, 17]);
  const single = draw("Duo", "iso", { turn: 2, views: 1 });
  const sheet = draw("Duo", "iso");
  for (let i = 0; i < single.height; i++) {
    const row = (i * sheet.width + 2 * single.width) * 4;
    assert.deepEqual(
      single.data.slice(4 * i * single.width, 4 * (i + 1) * single.width),
      sheet.data.slice(row, row + single.width * 4),
    );
  }
  for (const value of [0, 5, NaN, 1.5]) assert.throws(() => draw("Unit", "iso", { views: value }));
  for (const value of [0, 9, NaN, 1.5]) assert.throws(() => draw("Unit", "iso", { size: value }));
  assert.throws(() => draw("Unit", "planar", { size: 33 }));
  assert.throws(() => draw("Unit", "iso", { height: 25 }));
});
