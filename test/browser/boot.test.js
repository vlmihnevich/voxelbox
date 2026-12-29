import { test } from "node:test";
import assert from "node:assert/strict";
import { editor } from "./launch.js";
test("WebGL2 viewport starts with an editable model", async (t) => {
  const { page, errors } = await editor(t);
  await page.waitForFunction(() => document.querySelector("#count")?.textContent.length);
  assert.deepEqual(errors, []);
  assert.ok(
    await page
      .locator("canvas")
      .first()
      .evaluate((el) => !!el.getContext("webgl2")),
  );
});
