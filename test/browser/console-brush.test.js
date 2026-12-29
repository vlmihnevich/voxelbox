import test from "node:test";
import assert from "node:assert/strict";
import { editor } from "./launch.js";

async function open(t) {
  const { page, errors } = await editor(t);
  t.after(() => assert.deepEqual(errors, []));
  await page.click("#file-button");
  await page.click("#new");
  await page.click("button[value=create]");
  const field = page.locator("#command-console input");
  const hints = page.locator("#command-console .command-hints");
  const last = page.locator("#command-console [role=log] p").last();
  const focus = async () => {
    await page.focus("#viewport");
    await page.keyboard.press("F1");
    await field.waitFor();
  };
  async function run(line, error = false) {
    await field.fill(line);
    await field.press("Enter");
    await page.waitForFunction(() => !document.querySelector("#command-console form button").disabled);
    const output = await last.textContent();
    assert.equal(
      await last.getAttribute("class"),
      error ? "command-error" : "command-out",
      line + " → " + output,
    );
    return output;
  }
  await focus();
  return { page, run, focus, field, hints };
}

test("F1 completes brush values and preserves a quoted prefix and manual edits", async (t) => {
  const { field, hints, page, run } = await open(t);
  const prefix = 'layer name "one | two" | ';
  await field.fill(prefix + "set b_geo ci");
  await field.press("Tab");
  assert.equal(await field.inputValue(), prefix + "set b_geo circle ");
  await field.fill('layer name "one | set b_geo ci');
  assert.equal(await hints.locator("button").count(), 0);
  await field.fill("set b_vox_si");
  await field.press("Tab");
  assert.equal(await field.inputValue(), "set b_vox_size ");
  assert.match(await hints.textContent(), /1–64/);
  await field.fill("set b_type ");
  assert.equal(await hints.locator("button").count(), 10);
  assert.equal(await hints.getByText("resize", { exact: true }).count(), 1);
  await hints.getByText("replace", { exact: true }).click();
  assert.equal(await field.inputValue(), "set b_type replace ");
  await field.fill("set b_type p");
  await field.press("ArrowLeft");
  await page.waitForFunction(() => !document.querySelector("#command-console .command-hints button"));
  assert.equal(await field.inputValue(), "set b_type p");
  await field.fill("/ set b_ty");
  await field.press("Tab");
  assert.equal(await field.inputValue(), "/ set b_type ");
  await field.fill("/ set b_type pi");
  await field.press("Tab");
  assert.equal(await field.inputValue(), "/ set b_type pick ");
  await run("set b_type pick");
  assert.equal(await page.getAttribute("[data-tool=pick]", "aria-pressed"), "true");
  await page.setViewportSize({ width: 390, height: 780 });
  await field.fill("set b_type ");
  assert.ok(await page.locator("#command-console").evaluate((el) => el.scrollWidth <= el.clientWidth));
});

test("F1 and existing controls share brush, mask, diameter and distinct connectivity values", async (t) => {
  const { page, run } = await open(t);
  const pressed = async (selector) =>
    assert.equal(await page.getAttribute(selector, "aria-pressed"), "true", selector);
  await run("set b_mode vox | set b_vox_size 64 | set b_vox_cube 0 | set b_vox_vol 0");
  assert.equal(await page.inputValue("#radius"), "31");
  assert.equal(await page.textContent("#tip-diameter"), "64");
  assert.equal(await page.isChecked("#flatTip"), true);
  await pressed("[data-tip=round]");
  await run("set b_mode geo | set b_geo circle | set b_center_fill 0 | set b_center_even 1");
  await pressed("[data-brush=ellipse]");
  for (const id of ["hollow", "equalSides", "centerShape", "evenShape"])
    assert.ok(await page.isChecked("#" + id), id);
  await run("set b_type remove | set b_region 0");
  await pressed("[data-tool=erase]");
  await pressed("[data-brush=fill]");
  assert.equal(await page.inputValue("#fillScope"), "all");
  await run("set b_type replace | set b_vox_size 65", true);
  await pressed("[data-tool=erase]");
  await run("set b_type asel | set b_region 1 | set b_rsel_col 0 | set b_rsel_4 0");
  await pressed("[data-tool=select]");
  await pressed("[data-select=connected]");
  assert.ok(await page.isChecked("#diagonal"));
  await run("set b_type paint | set b_mode face | set b_face_pal 0");
  await pressed("[data-tool=paint]");
  await pressed("[data-brush=face]");
  assert.equal(await page.isChecked("#diagonal"), false);
  assert.equal(await page.isChecked("#useFaceColor"), true);
  await page.locator("#same-color").uncheck();
  assert.equal(await run("set b_face_col | set b_rsel_4"), "b_face_col 0\nb_rsel_4 0");
  await run("set b_type msel | set b_msel msel_rect");
  await pressed("[data-select=marquee]");
  assert.equal(await page.textContent("#dirty"), "");
});

test("xform opens a real draft only after validation, Escape cancels and Enter commits once", async (t) => {
  const { page, run, focus, field } = await open(t);
  await run("set b_wrap_space_x 8 | set b_type xform", true);
  assert.equal(await run("set b_wrap_space_x"), "b_wrap_space_x 0");
  await run("voxel 2 2 2 7");
  await run("set b_type resize");
  assert.equal(await field.isVisible(), false);
  assert.equal(await page.inputValue("#transform-kind"), "resize");
  await page.keyboard.press("Escape");
  await focus();
  await run("set b_xform wrap | set b_wrap_space_x 2 | set b_wrap_space_y 256 | set b_type xform");
  assert.equal(await field.isVisible(), false);
  assert.equal(await page.inputValue("#transform-kind"), "wrap");
  const gaps = page.locator("#transform-spacings input");
  assert.equal(await gaps.nth(0).inputValue(), "2");
  assert.equal(await gaps.nth(1).inputValue(), "256");
  assert.equal(await gaps.nth(1).getAttribute("max"), "256");
  await page.locator("#transform-values input").first().fill("7");
  await page.keyboard.press("Escape");
  await focus();
  assert.equal(await run("log colors"), "7 × 1");
  await run("set b_type xform");
  await page.locator("#transform-values input").first().fill("7");
  await page.keyboard.press("Enter");
  await focus();
  assert.equal(await run("log colors"), "7 × 3");
  await run("undo");
  assert.equal(await run("log colors"), "7 × 1");
  await run("undo");
  assert.equal(await page.textContent("#dirty"), "");
});
