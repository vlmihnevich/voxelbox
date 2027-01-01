import test from "node:test";
import assert from "node:assert/strict";
import { editor } from "./launch.js";
import { openMenu } from "./menubar.js";

test("an example link opens the document, follows the gallery and never drops edits", async (t) => {
  const { page: p, errors } = await editor(t, { hardware: process.env.VOXELBOX_METAL === "1" });
  t.after(() => assert.deepEqual(errors, []));
  p.setDefaultTimeout(30000);
  const root = p.url();
  const hash = () => new URL(p.url()).hash;
  const count = (n) =>
    p.waitForFunction((k) => document.querySelectorAll(".layer-row").length === k, n);
  const opened = (name) =>
    p.waitForFunction(
      (n) =>
        document.getElementById("filename").textContent === n + ".vbox" &&
        !document.querySelector("dialog[open]"),
      name,
    );
  // Cold start in a new tab, with a chosen camera and any letter case.
  await p.goto("about:blank");
  await p.goto(root + "#examples/SHIPYARD?view=2");
  await opened("Орбитальная верфь");
  assert.equal(hash(), "#examples/shipyard?view=2");
  const close = await p.inputValue("#zoom-value");
  // Another link in the same tab.
  await p.evaluate(() => (location.hash = "#examples/shipyard"));
  await p.waitForFunction((z) => document.getElementById("zoom-value").value !== z, close);
  await opened("Орбитальная верфь");
  await count(10);
  // Cancelling the replacement keeps the document and restores its link.
  await p.click("#add-layer");
  await count(11);
  await p.evaluate(() => (location.hash = "#examples/obelisk"));
  await p.click('dialog.vb-dialog button[value="cancel"]');
  await p.waitForFunction(() => location.hash === "#examples/shipyard");
  await count(11);
  // The handbook round trip, including Back, must not reload the scene.
  await p.click("#read-guide");
  await p.waitForSelector("#manual h1");
  await p.goBack();
  await opened("Орбитальная верфь");
  assert.equal(hash(), "#examples/shipyard");
  await count(11);
  await p.click("#undo");
  // Choosing in the gallery makes the address bar shareable.
  await openMenu(p, "file");
  await p.click("#demo");
  await p.click("[data-example=Harbor]");
  await opened("Бухта");
  assert.equal(hash(), "#examples/harbor");
  await p.reload();
  await opened("Бухта");
  // An unknown name offers the catalogue instead of an empty dialog.
  await p.evaluate(() => (location.hash = "#examples/atlantis"));
  await p.waitForSelector("#example-gallery [data-example=Falls]");
  assert.equal(await p.textContent("#example-gallery [role=alert]"), "Такого примера нет.");
  await p.click("[data-example=Falls]");
  await p.waitForFunction(() => location.hash === "#examples/falls");
  // The largest world opens from a link on its third camera.
  await p.evaluate(() => (location.hash = "#examples/canyon?view=3"));
  await opened("Каньон семи песков");
  assert.equal(await p.textContent("#size"), "2048 × 2048 × 1024");
  assert.equal(await p.inputValue("#zoom-value"), "3.1");
  await p.evaluate(() => (location.hash = "#examples/arctic"));
  await opened("Арктика синего льда");
  assert.equal(await p.textContent("#size"), "2048 × 2048 × 1024");
});
