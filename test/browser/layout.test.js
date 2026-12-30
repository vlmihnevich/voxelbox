import { test } from "node:test";
import assert from "node:assert/strict";
import { editor } from "./launch.js";
import { openPanel } from "./panels.js";
import { readFile } from "node:fs/promises";
import { encodeWorkspace, decodeWorkspace } from "../../src/io/project.ts";

const layout = async (page) =>
  page.evaluate(() =>
    ["#inspector-right", "#viewport", "#tool-rail"].map(
      (id) => document.querySelector(id).getBoundingClientRect().width,
    ),
  );
test("a world render exposes scene layers, including with a locked active object", async (t) => {
  const { page, errors } = await editor(t);
  const { data, view } = decodeWorkspace(
    await readFile(new URL("../../out/Harbor.vbox", import.meta.url)),
  );
  data.nodes.find((n) => n.id === view.id).locked = true;
  data.render = { ...data.render, width: 150, height: 150, samples: 2 };
  await page.setInputFiles("#input", {
    name: "Бухта.vbox",
    mimeType: "application/octet-stream",
    buffer: Buffer.from(encodeWorkspace(data, view)),
  });
  await page.waitForSelector("#objects .object-row");
  const count = () =>
    page.locator("#count").evaluate((node) => Number(node.textContent.replace(/\D/g, "")));
  const original = await count();
  await page.click("#modes [data-mode=render]");
  await openPanel(page, "palette");
  await page.waitForSelector("#rt-type");
  await openPanel(page, "layers");
  assert.ok(await page.isVisible("#render-layers"));
  assert.equal(await page.textContent("#layer-count"), "4");
  assert.equal(await page.locator("#render-layers [data-id]:visible").count(), 4);
  assert.equal(await page.isVisible("#paint-layer"), false);
  assert.equal(await page.isVisible("#add-layer"), false);
  const lamp = page.locator('#render-layers [data-id="1"]');
  await lamp.click();
  assert.equal(await lamp.getAttribute("aria-pressed"), "false");
  assert.equal(original - (await count()), 6533);
  await page.click("#undo");
  assert.equal(await count(), original);
  assert.equal(await lamp.getAttribute("aria-pressed"), "true");
  await page.keyboard.press("F2");
  assert.equal(await page.getAttribute("body", "data-mode"), "world");
  assert.equal(await page.textContent("#dirty"), "");
  assert.deepEqual(errors, []);
});
test("UI increments leave cell picking stable, the right inspector width persists and F12 restores the layout", async (t) => {
  const { page, errors } = await editor(t);
  await page.waitForSelector("#layer-list .layer-row");
  const base = await layout(page);
  await page.keyboard.press("Control+Equal");
  const scaled = await layout(page);
  assert.ok(scaled[0] > base[0] && scaled[1] < base[1]);
  const grip = await page.locator('.panel-grip[data-side="right"]').boundingBox();
  await page.mouse.move(grip.x + 2, grip.y + 70);
  await page.mouse.down();
  await page.mouse.move(grip.x - 51, grip.y + 70, { steps: 3 });
  await page.mouse.up();
  assert.ok((await layout(page))[0] > scaled[0] + 45);
  await page.reload();
  await page.waitForSelector("#layer-list .layer-row");
  assert.ok((await layout(page))[0] > scaled[0] + 45);
  await page.click("#file-button");
  const box = await page.locator("#file-menu").boundingBox();
  assert.ok(box.x >= 0 && box.y >= 0 && box.y + box.height <= 900, JSON.stringify(box));
  await page.click("#new");
  await page.click("button[value=create]");
  const viewport = await page.locator("#viewport").boundingBox();
  await page.mouse.click(viewport.x + viewport.width / 2, viewport.y + viewport.height / 2);
  assert.equal(await page.textContent("#count"), "1");
  await page.keyboard.press("F12");
  assert.deepEqual(await layout(page), base);
  assert.equal(await page.textContent("#count"), "1");
  assert.deepEqual(errors, []);
});
test("a view cube corner snaps to an exact diagonal, the ruler and free camera do not dirty the document", async (t) => {
  const { page, errors } = await editor(t);
  await page.click("#view-settings");
  await page.selectOption("#view-widget", "cube");
  await page.check("#ruler");
  await page.keyboard.press("Escape");
  await page.waitForSelector("#view-cube polygon");
  assert.ok(await page.isVisible("#camera-ruler"));
  await page.locator('#view-cube polygon[data-normal="1,-1,1"]').first().click();
  await page.waitForFunction(() => document.querySelector("#azimuth").value === "-45");
  await page.click("#view-settings");
  assert.equal(await page.inputValue("#azimuth"), "-45");
  assert.equal(await page.inputValue("#pitch"), "35");
  await page.keyboard.press("Escape");
  await page.click("#views");
  await page.click("#free-camera");
  await page.keyboard.down("w");
  await page.waitForTimeout(120);
  await page.keyboard.up("w");
  await page.click("#view-settings");
  assert.notEqual(await page.locator("#camera-target input").first().inputValue(), "36");
  assert.equal(await page.textContent("#dirty"), "");
  assert.deepEqual(errors, []);
});
test("the default camera cube rotates and rolls the view without changing its target or projection", async (t) => {
  const { page, errors } = await editor(t);
  await page.waitForSelector('#view-cube polygon[data-normal="1,-1,1"]');
  assert.ok(await page.isVisible("#camera-cube"));
  await page.locator('#view-cube polygon[data-normal="1,-1,1"]').first().click();
  await page.waitForFunction(() => document.querySelector("#azimuth").value === "-45");
  const values = () =>
    page.evaluate(() => ({
      yaw: Number(document.querySelector("#azimuth").value),
      pitch: Number(document.querySelector("#pitch").value),
      roll: Number(document.querySelector("#roll").value),
      zoom: document.querySelector("#zoom-value").value,
      target: [...document.querySelectorAll("#camera-target input")].map((input) => input.value),
      projection: document.querySelector("#projection").textContent,
    }));
  const start = await values();
  await page.click('[data-direction="right"]');
  await page.waitForFunction(() => document.querySelector("#azimuth").value === "45");
  let next = await values();
  assert.equal(next.yaw, 45);
  assert.equal(next.pitch, start.pitch);
  assert.equal(next.zoom, start.zoom);
  assert.deepEqual(next.target, start.target);
  assert.equal(next.projection, start.projection);
  await page.click('[data-direction="up"]');
  await page.waitForFunction(() => document.querySelector("#pitch").value === "55");
  next = await values();
  assert.equal(next.pitch, 55);
  assert.equal(next.yaw, -135);
  await page.click('[data-direction="roll-right"]');
  await page.waitForFunction(() => document.querySelector("#roll").value === "90");
  assert.equal((await values()).roll, 90);
  await page.click('[data-direction="roll-left"]');
  await page.waitForFunction(() => document.querySelector("#roll").value === "0");
  assert.equal((await values()).roll, 0);
  assert.equal(await page.textContent("#dirty"), "");
  await page.click("#view-settings");
  await page.selectOption("#view-widget", "axes");
  await page.reload();
  assert.equal(await page.inputValue("#view-widget"), "axes");
  assert.ok(await page.isHidden("#camera-cube"));
  assert.deepEqual(errors, []);
});
test("hovering a cube corner or edge highlights every visible part of that direction", async (t) => {
  const { page, errors } = await editor(t);
  await page.waitForSelector('#view-cube polygon[data-normal="1,-1,1"]');
  const check = async (normal, count) => {
    const tiles = page.locator(`#view-cube polygon[data-normal="${normal}"]`);
    assert.equal(await tiles.count(), count);
    for (const index of [0, count - 1]) {
      await tiles.nth(index).hover();
      const highlighted = page.locator("#view-cube polygon.is-hovered");
      assert.equal(await highlighted.count(), count);
      assert.deepEqual(
        await highlighted.evaluateAll((nodes) => nodes.map((node) => node.dataset.normal)),
        Array(count).fill(normal),
      );
    }
  };
  await check("1,-1,1", 3);
  await check("1,-1,0", 2);
  await check("1,0,0", 1);
  const viewport = await page.locator("#viewport").boundingBox();
  await page.mouse.move(viewport.x + viewport.width / 2, viewport.y + viewport.height / 2);
  assert.equal(await page.locator("#view-cube polygon.is-hovered").count(), 0);
  assert.deepEqual(errors, []);
});
test("camera cube transitions animate, yield to new input and respect reduced motion", async (t) => {
  const { page, errors } = await editor(t);
  await page.waitForSelector("#view-cube polygon");
  // Sample the transition at deterministic frame times. Under software
  // rendering a real-time delay can elapse before the first animation frame.
  const now = Date.now();
  await page.clock.install({ time: new Date(now) });
  await page.clock.pauseAt(new Date(now + 5000));
  const cube = () => page.locator("#view-cube").innerHTML();
  const before = await cube();
  await page.click('[data-direction="right"]');
  await page.clock.runFor(144);
  const during = await cube();
  assert.notEqual(during, before);
  await page.clock.runFor(400);
  const after = await cube();
  assert.notEqual(after, during);
  await page.click('[data-direction="left"]');
  await page.clock.runFor(128);
  await page.keyboard.press("Escape");
  await page.clock.runFor(80);
  const stopped = await cube();
  assert.notEqual(stopped, after);
  await page.clock.runFor(400);
  assert.equal(await cube(), stopped);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.click('[data-direction="roll-right"]');
  await page.clock.runFor(32);
  const reduced = await cube();
  assert.notEqual(reduced, stopped);
  await page.clock.runFor(400);
  assert.equal(await cube(), reduced);
  assert.deepEqual(errors, []);
});
test("dragging the camera cube follows the screen axes at both poles and after roll", async (t) => {
  const { page, errors } = await editor(t);
  await page.waitForSelector("#view-cube polygon");
  const selectView = async (name) => {
    await page.click("#views");
    await page.click(`button[data-view="${name}"]`);
  };
  const dragHorizontally = async (dx) => {
    const box = await page.locator("#view-cube").boundingBox();
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + dx, y, { steps: 8 });
    await page.mouse.up();
    await page.click("#view-settings");
    const pitch = Number(await page.inputValue("#pitch"));
    await page.keyboard.press("Escape");
    return pitch;
  };
  await selectView("top");
  assert.ok((await dragHorizontally(45)) < 80);
  await selectView("bottom");
  assert.ok((await dragHorizontally(-45)) > -80);
  await selectView("front");
  await page.click('[data-direction="roll-right"]');
  await page.waitForFunction(() => document.querySelector("#roll").value === "90");
  assert.ok(Math.abs(await dragHorizontally(45)) > 10);
  const free = await page.evaluate(async () => {
    const { OrbitCamera } = await import("/src/view/camera.ts");
    const { orbitOnScreen } = await import("/src/view/camera-transition.ts");
    const ordinary = new OrbitCamera([24, 24, 24]);
    const cube = new OrbitCamera([24, 24, 24]);
    ordinary.orbit(100, 0);
    orbitOnScreen(cube, 100, 0);
    const camera = new OrbitCamera([24, 24, 24]);
    camera.projection = "free";
    camera.setView("top");
    camera.projection = "free";
    const before = camera.update(640, 480).position.clone();
    orbitOnScreen(camera, 40, 20);
    const after = camera.update(640, 480).position;
    return {
      eyeMovement: before.distanceTo(after),
      pitch: camera.pitch,
      ordinary: ordinary.snapshot(),
      cube: cube.snapshot(),
    };
  });
  assert.ok(free.eyeMovement < 1e-7);
  assert.ok(free.pitch < Math.PI / 2 - 0.1);
  assert.deepEqual(free.cube, free.ordinary);
  assert.equal(await page.textContent("#dirty"), "");
  assert.deepEqual(errors, []);
});
test("slots remain writable under a world lock, and shared material changes do not key a held shape", async (t) => {
  const { page, errors } = await editor(t);
  await page.click("#modes [data-mode=world]");
  const lock = page.locator("#objects .object-row button:last-child").first();
  await lock.click();
  await page.keyboard.press("7");
  assert.match(await page.textContent("#message"), /Ракурс сохранён/);
  await page.keyboard.press("8");
  assert.match(await page.textContent("#message"), /Ракурс восстановлен/);
  await lock.click();
  await page.click("#modes [data-mode=model]");
  await page.keyboard.press("F5");
  await page.keyboard.press("Period");
  await page.waitForSelector("#held-frame");
  await page.click("#modes [data-mode=render]");
  await openPanel(page, "palette");
  await page.selectOption("#rt-type", "metal");
  await page.click("#modes [data-mode=model]");
  assert.ok(await page.isVisible("#held-frame"));
  assert.equal(await page.locator("#frame-marks .frame-mark").count(), 1);
  assert.deepEqual(errors, []);
});
test("the object inspector edits another model without leaving the model workspace", async (t) => {
  const { page, errors } = await editor(t);
  await page.click("#objects-tab");
  assert.ok(await page.isVisible("#model-objects"));
  await page.click("#model-tree-add");
  await page.click('dialog button[value="create"]');
  assert.equal(await page.getAttribute("body", "data-mode"), "model");
  assert.equal(await page.textContent("#model-object-count"), "2");
  assert.equal(await page.textContent("#count"), "0");
  await page.fill("#model-object-name", "Маркер");
  await page.press("#model-object-name", "Enter");
  await page.getByRole("button", { name: "Маяк", exact: true }).click();
  assert.equal((await page.textContent("#count")).replace(/\D/g, ""), "40129");
  await page.getByRole("button", { name: "Маркер", exact: true }).click();
  assert.equal(await page.textContent("#count"), "0");
  await page.click("#model-tree-remove");
  assert.equal(await page.textContent("#model-object-count"), "1");
  await page.click("#undo");
  assert.equal(await page.textContent("#model-object-count"), "2");
  await page.click("#layers-tab");
  assert.ok(await page.isHidden("#model-objects"));
  assert.deepEqual(errors, []);
});
test("the render toolbar controls the active renderer without changing raster guides", async (t) => {
  const { page, errors } = await editor(t, { width: 1250, height: 810 });
  await page.waitForSelector("#grid");
  const rasterGrid = await page.getAttribute("#grid", "aria-pressed");
  await page.click("#modes [data-mode=render]");
  await openPanel(page, "palette");
  await page.waitForSelector("#rt-type");
  assert.equal(await page.getAttribute("#grid", "aria-pressed"), "false");
  await openPanel(page, "tools");
  await page.click("#grid");
  assert.ok(await page.isChecked("#rt-grid"));
  await page.click("#edges");
  assert.ok(await page.isChecked("#rt-edges"));
  await page.click("#display");
  assert.ok(await page.isHidden("#wire"));
  await page.click("#shadow");
  assert.equal(await page.isChecked("#rt-shadows"), false);
  await page.keyboard.press("Escape");
  await page.click("#modes [data-mode=model]");
  assert.equal(await page.getAttribute("#grid", "aria-pressed"), rasterGrid);
  assert.equal(await page.getAttribute("#edges", "aria-pressed"), "false");
  assert.deepEqual(errors, []);
});

test("quick colours and the full palette keep one selection across tabs and viewport changes", async (t) => {
  const { page, errors } = await editor(t);
  const quick = page.locator("#quick-swatches button:visible");
  await quick.first().click();
  await quick.nth(1).click({ modifiers: ["Control"] });
  const chosen = await page
    .locator('#quick-swatches [aria-pressed="true"]')
    .evaluateAll((nodes) => nodes.map((node) => node.dataset.index));
  assert.equal(chosen.length, 2);
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
  ]) {
    await page.setViewportSize({ width, height });
    const stage = page.locator("#viewport");
    const before = await stage.boundingBox();
    await openPanel(page, "palette");
    const palette = page.locator('#swatches [aria-pressed="true"]:visible');
    assert.deepEqual(await palette.evaluateAll((nodes) => nodes.map((node) => node.value)), chosen);
    await openPanel(page, "edit");
    await page.click("#dimension-toggle");
    assert.ok(await page.isVisible("#resize"));
    await page.click("#dimension-toggle");
    await page.click("#transform-toggle");
    assert.ok(await page.isVisible("#transform-axes"));
    await page.click("#transform-toggle");
    await page.click("#fx-filters > summary");
    assert.ok(await page.isVisible("#fx-filter"));
    await page.click("#fx-filters > summary");
    assert.deepEqual(await stage.boundingBox(), before);
    await openPanel(page, "tools");
    assert.ok(await page.isVisible('[data-brush="face"]'));
    assert.equal(await page.textContent("#dirty"), "");
    assert.ok(await page.isDisabled("#undo"));
  }
  assert.deepEqual(errors, []);
});

test("the view cube stays over the camera controls at the top right, even on a short canvas", async (t) => {
  const { page, errors } = await editor(t, { firstRun: true });
  await page.waitForSelector("#view-cube polygon");
  for (const [width, height] of [
    [1440, 900],
    [1024, 720],
    [760, 510],
    [390, 844],
    [320, 568],
    [550, 365],
  ]) {
    await page.setViewportSize({ width, height });
    const geometry = await page.evaluate(() => {
      const box = (selector) => document.querySelector(selector).getBoundingClientRect().toJSON();
      return {
        stage: box(".stage"),
        cube: box("#camera-cube"),
        controls: box(".camera-projection"),
        bar: box(".stage-top > .view-group"),
        label: box("#view-label"),
      };
    });
    const { stage, cube, controls, bar, label } = geometry;
    const msg = width + " " + JSON.stringify(geometry);
    assert.ok(cube.width > 0 && cube.top >= stage.top && cube.top - stage.top < 19, msg);
    assert.ok(cube.right <= stage.right && stage.right - controls.right < 18, msg);
    assert.ok(
      bar.right <= controls.left && cube.bottom <= controls.top && controls.bottom <= stage.bottom + 1,
      msg,
    );
    assert.ok(Math.abs(cube.left + cube.right - (controls.left + controls.right)) < 2, msg);
    assert.ok(label.width > 0 && label.height > 0, msg);
    for (const id of ["view-settings", "projection", "views"])
      assert.ok(await page.locator(".camera-projection #" + id).isVisible(), id);
    await page.click("#views");
    const menu = await page.locator("#view-menu").boundingBox();
    assert.ok(
      menu.x >= 0 &&
        menu.x + menu.width <= width + 1 &&
        menu.y >= 0 &&
        menu.y + menu.height <= height + 1,
      msg,
    );
    await page.click('[data-view="bottom"]');
    await page.click("#views");
    await page.click('[data-view="iso"]');
  }
  assert.deepEqual(errors, []);
});
