import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";
import { decodeWorkspace, encodeWorkspace } from "../../src/io/project.ts";
import { beacon, beaconView } from "../../src/model/beacon.ts";
import { VoxelDocument, layer } from "../../src/model/document.ts";
import { VoxelVolume } from "../../src/model/volume.ts";
import { initialData } from "../../src/scene/graph.ts";
import { OrbitCamera } from "../../src/view/camera.ts";

// A 6³ block. Derive the expected result from the final bounds alone. The
// starting block and the new cells have distinct palette indices.
function block(axis, side, depth = 0) {
  const lo = [13, 13, 13],
    hi = [19, 19, 19];
  if (side > 0) hi[axis] += depth;
  if (side < 0) lo[axis] -= depth;
  const cells = [];
  for (let x = lo[0]; x < hi[0]; x++)
    for (let y = lo[1]; y < hi[1]; y++)
      for (let z = lo[2]; z < hi[2]; z++)
        cells.push([x, y, z, [x, y, z].every((n) => n >= 13 && n < 19) ? 1 : 37]);
  return cells;
}

async function workspace(t, viewport) {
  const { page, errors } = await editor(t, viewport);
  t.after(() => assert.deepEqual(errors, []));
  await page.waitForSelector(".layer-row.active");
  await page.evaluate(() => Object.defineProperty(window, "showSaveFilePicker", { value: undefined }));
  return page;
}

async function snapshot(page) {
  const download = page.waitForEvent("download");
  await page.click("#save");
  const { data } = decodeWorkspace(await readFile(await (await download).path()));
  return data.models.get("m1");
}

async function setup(t, { view, size = [32, 32, 32], wall = [] } = {}) {
  const page = await workspace(t);
  const doc = new VoxelDocument(new VoxelVolume(size));
  for (const cell of block()) doc.visibleVolume.set(...cell);
  if (wall.length) {
    const volume = new VoxelVolume(size);
    for (const cell of wall) volume.set(...cell);
    doc.layers.push({ ...layer("Stop", volume), locked: true });
  }
  const camera = new OrbitCamera(size);
  Object.assign(camera, { target: [16, 16, 16], zoom: 1.5 }, view);
  const bytes = encodeWorkspace(initialData(doc), {
    layer: 0,
    color: 37,
    mode: "model",
    camera: camera.snapshot(),
  });
  await page.setInputFiles("#input", {
    name: "face.vbox",
    mimeType: "application/octet-stream",
    buffer: Buffer.from(bytes),
  });
  await page.waitForFunction(() => document.querySelector("#filename").textContent === "face.vbox");
  await page.keyboard.press("g");
  const { x, y, width, height } = await page.locator("#viewport").boundingBox();
  // Project the actual point grabbed on the surface, including its fractional
  // offset. Project endpoints separately so perspective foreshortening applies.
  function face(axis, side) {
    return (depth) => {
      const p = [16.7, 15.25, 16.5];
      p[axis] = (side > 0 ? 19 : 13) + depth * side;
      const [u, v] = camera.screen(p, width, height);
      return [x + u, y + v];
    };
  }
  async function saved(expected) {
    const [active, stop] = (await snapshot(page)).layers;
    assert.equal(active.volume.count, expected.length);
    assert.deepEqual([...active.volume.occupied()].sort(), expected.sort());
    if (wall.length) assert.deepEqual([...stop.volume.occupied()].sort(), [...wall].sort());
  }
  return { page, face, camera, saved };
}

async function begin(page, from) {
  await page.mouse.move(...from);
  await page.mouse.down();
}

async function preview(page, to, delta, volume) {
  await page.mouse.move(...to, { steps: 3 });
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  );
  const info = page.locator("#guide-info");
  assert.ok(await info.isVisible(), "show XYZ while held");
  const numbers = await info.locator("b").allTextContents();
  assert.deepEqual(
    numbers.map((n) => n.replace("−", "-")),
    delta.map((n) => (n > 0 ? "+" : "") + n),
  );
  assert.ok(await page.isVisible("#guide-volume"));
  assert.equal((await page.innerText("#guide-volume")).replace("−", "-"), volume + " вокс.");
  assert.equal(await page.isDisabled("#undo"), true, "preview created an edit");
}

const perspective = { projection: "perspective", yaw: 2.28, pitch: -0.54, roll: 0.43, fov: 74 };
for (const [view, sides] of [
  [{ projection: "ortho" }, [1, -1, 1]],
  [perspective, [-1, 1, -1]],
]) {
  test(`${view.projection}: pulling each exposed face by four cells adds exactly four layers`, async (t) => {
    const { page, face, saved } = await setup(t, { view });
    for (const [axis, side] of sides.entries()) {
      const point = face(axis, side);
      await begin(page, point(0));
      await preview(
        page,
        point(4),
        sides.map((s, i) => (i === axis ? 4 * s : 0)),
        "+144",
      );
      assert.equal(await page.textContent("#count"), "216");
      await page.mouse.up();
      await saved(block(axis, side, 4));
      await page.click("#undo");
      assert.equal(await page.textContent("#count"), "216");
      assert.ok(await page.isDisabled("#undo"));
    }
    await saved(block());
  });
}

test("perpendicular, reverse, returned and canceled face drags leave no edit or default layer", async (t) => {
  const { page, face, saved } = await setup(t);
  const point = face(0, 1);
  const [x, y] = point(0),
    [u, v] = point(4);
  await page.fill("#depth", "3");
  for (const target of [[x - (v - y), y + (u - x)], point(-4), point(0)]) {
    await begin(page, point(0));
    await preview(page, point(4), [4, 0, 0], "+144");
    await preview(page, target, [0, 0, 0], "0");
    await page.mouse.up();
    assert.ok(await page.isDisabled("#undo"));
    assert.equal(await page.textContent("#dirty"), "");
  }
  await begin(page, point(0));
  await preview(page, point(4), [4, 0, 0], "+144");
  await page.keyboard.press("Escape");
  await page.mouse.move(...point(5));
  await page.mouse.up();
  assert.ok(await page.isDisabled("#undo"));
  await saved(block());
  assert.equal(await page.inputValue("#depth"), "3");
  await page.mouse.click(...point(0));
  await saved(block(0, 1, 3));
});

test("erase follows the inward normal of a negative face and stops at the far edge", async (t) => {
  const { page, face, saved } = await setup(t);
  const point = face(1, -1);
  await page.keyboard.press("e");
  await begin(page, point(0));
  await preview(page, point(4), [0, 0, 0], "0");
  await preview(page, point(-9), [0, 6, 0], "-216");
  await preview(page, point(-4), [0, 4, 0], "-144");
  await page.mouse.up();
  await saved(block(1, -1, -4));
});

test("face-on bottom view uses screen up to add and down to erase, with signed Z", async (t) => {
  const { page, face, camera, saved } = await setup(t, {
    view: { yaw: -Math.PI / 2, pitch: -Math.PI / 2 },
  });
  const [x, y] = face(2, -1)(0);
  await begin(page, [x, y]);
  await preview(page, [x, y - 4 * camera.scale], [0, 0, -4], "+144");
  await page.mouse.up();
  await saved(block(2, -1, 4));
  await page.click("#undo");
  await page.keyboard.press("e");
  await begin(page, [x, y]);
  await preview(page, [x, y + 3 * camera.scale], [0, 0, 3], "-108");
  await page.mouse.up();
  await saved(block(2, -1, -3));
});

test("a drag is capped by the model boundary and the live value matches the saved depth", async (t) => {
  const { page, face, saved } = await setup(t, { size: [32, 32, 21] });
  const point = face(2, 1);
  await begin(page, point(0));
  await preview(page, point(7), [0, 0, 2], "+72");
  await page.mouse.up();
  await saved(block(2, 1, 2));
});

test("a wall on another layer limits the depth without changing the wall", async (t) => {
  const wall = block()
    .filter(([x]) => x === 18)
    .map(([, y, z]) => [21, y, z, 9]);
  const { page, face, saved } = await setup(t, { wall, view: { yaw: -1.18 } });
  const point = face(0, 1);
  await begin(page, point(0));
  await preview(page, point(7), [2, 0, 0], "+72");
  await page.mouse.up();
  await saved(block(0, 1, 2));
});

test("returning a face selection to the start preserves the previous mask", async (t) => {
  const { page, face, saved } = await setup(t);
  await page.keyboard.press("m");
  await page.click('[data-select="brush"]');
  await page.mouse.click(...face(2, 1)(0));
  assert.match(await page.textContent("#region-info"), /36 вокс/);
  const point = face(0, 1);
  await begin(page, point(0));
  await preview(page, point(-2), [-2, 0, 0], "72");
  await preview(page, point(0), [0, 0, 0], "0");
  await page.mouse.up();
  assert.match(await page.textContent("#region-info"), /36 вокс/);
  await page.keyboard.press("Delete");
  await saved(block(2, 1, -1));
});

test("pulling the lighthouse flag shows the live change, clears at zero and saves only eight cells", async (t) => {
  const page = await workspace(t, { width: 1280, height: 720 });
  const expected = beacon();
  const camera = Object.assign(new OrbitCamera(expected.size), beaconView());
  await page.click('[data-brush="face"]');
  const { x, y, width, height } = await page.locator("#viewport").boundingBox();
  const point = (d) => {
    const [u, v] = camera.screen([31 + d, 40.5, 64.5], width, height);
    return [x + u, y + v];
  };
  await begin(page, point(0));
  await preview(page, point(4), [4, 0, 0], "+8");
  await preview(page, point(0), [0, 0, 0], "0");
  await preview(page, point(4), [4, 0, 0], "+8");
  await page.mouse.up();
  await page.waitForSelector("#guide-info", { state: "hidden" });
  const model = await snapshot(page);
  const flag = expected.layers.at(-1).volume;
  for (let i = 31; i < 35; i++) for (const z of [64, 65]) flag.set(i, 40, z, 25);
  assert.equal(model.layers.length, expected.layers.length);
  for (const [i, item] of expected.layers.entries())
    assert.deepEqual([...model.layers[i].volume.occupied()], [...item.volume.occupied()]);
});

test("including the click layer adds one to a four-cell pull on +X", async (t) => {
  const { page, face, saved } = await setup(t);
  assert.equal(await page.inputValue("#depth"), "1");
  await page.click("#brush-more > summary");
  const option = page.getByRole("checkbox", { name: "Включать слой клика" });
  assert.equal(await option.isChecked(), false);
  await option.check();
  const point = face(0, 1);
  await begin(page, point(0));
  await preview(page, point(4), [5, 0, 0], "+180");
  assert.equal(await page.textContent("#count"), "216");
  await page.mouse.up();
  assert.equal(await page.textContent("#count"), "396");
  await saved(block(0, 1, 5));
  await page.click("#undo");
  assert.ok(await page.isDisabled("#undo"));
  await saved(block());
});
