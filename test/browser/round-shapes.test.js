import assert from "node:assert/strict";
import test from "node:test";
import { editor } from "./launch.js";

const number = async (page) => Number((await page.textContent("#count")).replace(/\D/g, ""));

// MagicaVoxel has no cylinder brush: a circle is extruded with Face.
test("a disc drawn from its center becomes a cylinder with Face, a round tip places a ball", async (t) => {
  const { page, errors } = await editor(t);
  t.after(() => assert.deepEqual(errors, []));
  await page.click("#file-button");
  await page.click("#new");
  await page.click('.vb-dialog button[value="create"]');
  const drag = async (from, to) => {
    await page.mouse.move(...from);
    await page.mouse.down();
    await page.mouse.move(...to, { steps: 8 });
    await page.mouse.up();
  };
  assert.equal(await page.locator('[data-brush="sphere"], [data-brush="cylinder"]').count(), 0);

  await page.click('[data-brush="box"]');
  await page.fill("#depth", "5");
  await page.click('[data-brush="ellipse"]');
  assert.ok(await page.isHidden("#depth"));
  await page.click("#brush-more summary");
  assert.ok(await page.isChecked("#centerShape"));
  assert.equal(await page.locator("#equalSides").count(), 0);
  // Shift is read live: pressing or releasing it redraws without pointer motion.
  const extent = async () =>
    (await page.textContent("#guide-info")).match(/\d+/g).map(Number).slice(0, 2);
  const settle = () =>
    page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    );
  await page.mouse.move(600, 620);
  await page.mouse.down();
  await page.mouse.move(660, 660, { steps: 8 });
  await settle();
  const free = await extent();
  assert.notEqual(free[0], free[1]);
  await page.keyboard.down("Shift");
  await settle();
  const circle = await extent();
  assert.deepEqual(circle, [Math.max(...free), Math.max(...free)]);
  await page.keyboard.up("Shift");
  await settle();
  assert.deepEqual(await extent(), free);
  await page.keyboard.down("Shift");
  await page.mouse.up();
  await page.keyboard.up("Shift");
  const disc = await number(page);
  assert.ok(disc > 20, "disc " + disc);

  await page.click('[data-brush="face"]');
  await drag([600, 612], [600, 520]);
  const cylinder = await number(page);
  assert.ok(cylinder >= disc * 3 && cylinder % disc === 0, disc + " → " + cylinder);

  await page.click('[data-brush="box"]');
  assert.equal(await page.inputValue("#depth"), "5");
  assert.equal(await page.isChecked("#centerShape"), false);

  await page.click("#undo");
  await page.click("#undo");
  assert.equal(await number(page), 0);
  await page.click('[data-brush="voxel"]');
  await page.click('[data-tip="round"]');
  await page.fill("#radius", "14");
  await page.mouse.click(600, 620);
  assert.ok((await number(page)) > 4096);
});

test("Shift that starts an added selection constrains it only after a new press", async (t) => {
  const { page, errors } = await editor(t);
  t.after(() => assert.deepEqual(errors, []));
  await page.click("#file-button");
  await page.click("#new");
  await page.click('.vb-dialog button[value="create"]');
  await page.click('[data-brush="box"]');
  await page.mouse.move(420, 640);
  await page.mouse.down();
  await page.mouse.move(790, 610, { steps: 8 });
  await page.mouse.up();
  await page.click('[data-tool="select"]');
  await page.click('[data-select="brush"]');
  await page.click('[data-brush="ellipse"]');
  const extent = async () => {
    await page.evaluate(
      () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
    );
    return (await page.textContent("#guide-info")).match(/\d+/g).map(Number).slice(0, 2);
  };
  await page.mouse.move(600, 610);
  await page.keyboard.down("Shift");
  await page.mouse.down();
  await page.mouse.move(640, 635, { steps: 6 });
  const free = await extent();
  assert.notEqual(free[0], free[1]);
  await page.keyboard.up("Shift");
  await page.keyboard.down("Shift");
  const equal = await extent();
  assert.equal(equal[0], equal[1]);
  await page.mouse.up();
  await page.keyboard.up("Shift");
});
