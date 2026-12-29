import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { boxes } from "../reference/fixtures.mjs";
import { encodeSceneVox } from "../../src/io/vox-scene.ts";
import { decodeWorkspace } from "../../src/io/project.ts";
import { editor } from "./launch.js";
import { openPanel } from "./panels.js";

// Maps a gesture from the original 610 × 381 editor region to the same
// world points at our actual window size. No hard-coded app screen layout.
async function scene(t) {
  const { page, errors } = await editor(t, { width: 1440, height: 900 });
  t.after(() => assert.deepEqual(errors, []));
  await page.waitForSelector(".layer-row.active");
  await page.evaluate(() => Object.defineProperty(window, "showSaveFilePicker", { value: undefined }));
  await page.click("#help");
  await page.selectOption("#key-profile", "magic");
  await page.keyboard.press("Escape");
  await page.setInputFiles("#input", {
    name: "Boxes.vox",
    mimeType: "application/octet-stream",
    buffer: Buffer.from(encodeSceneVox(boxes())),
  });
  await page.waitForSelector("body[data-mode=world]");
  const key = async (k) => {
    await page.focus("#viewport");
    await page.keyboard.press(k);
  };
  await key("8");
  await page.waitForFunction(
    () => document.querySelector("#message").textContent === "Ракурс восстановлен",
  );
  const { x, y, width, height } = await page.locator("#viewport").boundingBox();
  const screen = (u, v) => [
    x + width / 2 + ((u - 604) * height) / 381,
    y + height / 2 + ((v - 368.5) * height) / 381,
  ];
  const drag = async (a, b, modifiers = []) => {
    await page.mouse.move(...a);
    for (const modifier of modifiers) await page.keyboard.down(modifier);
    await page.mouse.down();
    await page.mouse.move(...b, { steps: 6 });
    await page.mouse.up();
    for (const modifier of modifiers.toReversed()) await page.keyboard.up(modifier);
  };
  const save = async () => {
    const file = page.waitForEvent("download");
    await page.click("#save");
    return decodeWorkspace(await readFile(await (await file).path())).data;
  };
  const command = async (line, fail = false) => {
    await key("F1");
    const input = page.locator("#command-console input");
    await input.fill(line);
    await input.press("Enter");
    await page.waitForFunction(() => !document.querySelector("#command-console form button").disabled);
    const out = page.locator("#command-console [role=log] p").last();
    assert.equal(
      await out.getAttribute("class"),
      fail ? "command-error" : "command-out",
      await out.textContent(),
    );
    const value = await out.textContent();
    await page.keyboard.press("Escape");
    return value;
  };
  const chosen = () => page.locator("#objects .chosen .object-title span").allTextContents();
  return { page, screen, drag, key, save, command, chosen, scale: height / 32 };
}

test("native marquee crosses a neighbour's edge, covers a centre and selects two disjoint objects by layer", async (t) => {
  const { page, screen, drag, key, save, command, chosen } = await scene(t);
  await key("m");
  await drag(screen(382, 301), screen(573, 440));
  assert.deepEqual(await chosen(), ["West"]);
  await command("omove z 4");
  assert.deepEqual(
    (await save()).nodes.map((n) => n.t),
    [
      [-13, 0, 8],
      [0, 0, 4],
      [13, 0, 4],
    ],
  );
  await drag(screen(585, 352), screen(620, 388));
  assert.deepEqual(await chosen(), ["Centre"]);
  await command("omove z 2");
  await openPanel(page, "layers");
  await page.locator("#scene-layer-list .object-title").filter({ hasText: "Sides" }).click();
  await page.click("#select-on-layer");
  assert.deepEqual((await chosen()).sort(), ["East", "West"]);
  await command("omove x 2");
  assert.deepEqual(
    (await save()).nodes.map((n) => n.t),
    [
      [-11, 0, 8],
      [0, 0, 6],
      [15, 0, 4],
    ],
  );
  await page.click("#undo");
  assert.deepEqual(
    (await save()).nodes.map((n) => n.t),
    [
      [-13, 0, 8],
      [0, 0, 6],
      [13, 0, 4],
    ],
  );
});

test("control drag snaps to a model face, the next linked copy snaps to the first, Undo restores all", async (t) => {
  const { page, screen, drag, key, save } = await scene(t);
  await page.mouse.click(...screen(433, 388));
  await drag(screen(426, 395), screen(604, 368), ["Control"]);
  let data = await save();
  assert.deepEqual(
    data.nodes.map((n) => n.t),
    [
      [-1, -8, 3],
      [0, 0, 4],
      [13, 0, 4],
    ],
  );
  await page.mouse.click(...screen(789, 398));
  await drag(screen(776, 392), screen(616, 343), ["Control", "Shift"]);
  data = await save();
  assert.deepEqual(data.nodes[3].t, [0, -16, 5]);
  assert.equal(data.models.size, 3);
  assert.equal(data.nodes[3].model, data.nodes[2].model);
  await key("Control+z");
  await key("Control+z");
  assert.ok(await page.isDisabled("#undo"));
  assert.deepEqual(
    (await save()).nodes.map((n) => n.t),
    [
      [-13, 0, 4],
      [0, 0, 4],
      [13, 0, 4],
    ],
  );
});

test("Shift with an axis respects the reference switch and keeps the original visible during duplication", async (t) => {
  const { page, scale, drag, save, command, screen } = await scene(t);
  await page.mouse.click(...screen(430, 392));
  async function copy() {
    // Slot recall and a selection change both schedule a redraw. The ring
    // may still have the previous camera's coordinates until that frame.
    await page.waitForFunction(
      ([west, center]) => {
        const box = document
          .querySelectorAll("#world-gizmo .world-axes g circle")[2]
          .getBoundingClientRect();
        return (
          box.width > 0 &&
          Math.abs(box.x + box.width / 2 - west) < 1 &&
          Math.abs(box.y + box.height / 2 - (center - 91)) < 1
        );
      },
      screen(604 - (13 * 381) / 32, 368.5),
    );
    const z = page.locator("#world-gizmo .world-axes g").nth(2).locator("circle");
    const box = await z.boundingBox();
    const point = [box.x + box.width / 2, box.y + box.height / 2];
    await drag(point, [point[0], point[1] - scale * 6], ["Shift"]);
    return save();
  }
  const linked = await copy();
  assert.equal(linked.nodes.length, 4);
  assert.deepEqual(linked.nodes[3].t, [-13, 0, 10]);
  assert.equal(linked.nodes[3].model, linked.nodes[0].model);
  await page.click("#undo");
  await command("set b_drag_ref 0 | set b_switch_obj 0");
  assert.ok(await page.isDisabled("#undo"));
  const own = await copy();
  assert.equal(own.models.size, 4);
  assert.notEqual(own.nodes[3].model, own.nodes[0].model);
  await page.mouse.dblclick(...screen(609, 379));
  assert.equal(await page.getAttribute("body", "data-mode"), "world");
  await page.click("#view-settings");
  await page.click("#view-controls-tab");
  await page.click("#interaction-options summary");
  assert.ok(!(await page.isChecked("#drag-reference")));
  await page.check("#switch-object");
  await page.keyboard.press("Escape");
  await page.mouse.dblclick(...screen(609, 379));
  await page.waitForSelector("body[data-mode=model]");
});

test("world spacing and view preferences are transient, validated and reflected by the inspector", async (t) => {
  const { page, command } = await scene(t);
  await command("set b_obj_wrap_space_x 3 | set b_obj_wrap_space_z 256 | set rm_b_ao 0");
  await command("set b_obj_wrap_space_x 7 | set rm_b_ao 1 | set b_obj_wrap_space_y -1", true);
  assert.equal(
    await command("set b_obj_wrap_space_x | set rm_b_ao"),
    "b_obj_wrap_space_x 3\nrm_b_ao 0",
  );
  await command("set b_obj wrap");
  assert.deepEqual(
    await page.locator("#array-gap input").evaluateAll((fields) => fields.map((i) => i.valueAsNumber)),
    [3, 0, 256],
  );
  await command("set b_obj_wrap_space_y 5");
  assert.deepEqual(
    await page.locator("#array-gap input").evaluateAll((fields) => fields.map((i) => i.valueAsNumber)),
    [3, 5, 256],
  );
  await page.click("#array-cancel");
  assert.ok(await page.isDisabled("#undo"));
});
