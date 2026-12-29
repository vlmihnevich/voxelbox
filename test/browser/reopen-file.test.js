import { test } from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument } from "../../src/model/document.ts";
import { encodeProject } from "../../src/io/project.ts";
import { editor } from "./launch.js";

// Reopen in exactly the same browser task. The old close event is queued
// by HTMLDialogElement and arrives after the second read has already begun.
test("delayed close cannot clear the next file or stop a newly opened import worker", async (t) => {
  const { page, errors } = await editor(t);
  t.after(() => assert.deepEqual(errors, []));
  await page.waitForSelector(".layer-row.active");
  const source = new VoxelDocument();
  source.layers[0].volume.set(3, 1, 4, 28);
  const bytes = Array.from(encodeProject(source));
  for (const [button, dialog, input] of [
    ["import-scene", "import-scene-dialog", "scene-file"],
    ["component-open", "components", "component-file"],
    ["recover-models", "recover-models-dialog", "recover-models-file"],
  ]) {
    for (const interrupted of [false, true]) {
      const second = await page.evaluate(
        async ({ button, dialog, input, bytes, interrupted }) => {
          const { runFileAction } = await import("/src/ui/file-commands.ts");
          const $ = (name) => document.getElementById(name);
          const box = $(dialog),
            field = $(input);
          function pick(name, values) {
            const transfer = new DataTransfer();
            transfer.items.add(
              new File([Uint8Array.from(values)], name, { type: "application/octet-stream" }),
            );
            field.files = transfer.files;
            field.dispatchEvent(new Event("change", { bubbles: true }));
          }
          const open = () => {
            if (!runFileAction(button)) throw Error("Missing import action " + button);
            if (dialog === "components") $("component-import").click();
          };
          open();
          const queued = new Promise((resolve) =>
            box.addEventListener("close", resolve, { once: true }),
          );
          if (interrupted) pick("Bad.vbox", [1, 2, 3]);
          box.querySelector("[data-cancel]").click();
          open();
          pick("Second.vbox", bytes);
          await queued;
          return { open: box.open, name: field.parentElement.querySelector("span").textContent };
        },
        { button, dialog, input, bytes, interrupted },
      );
      assert.deepEqual(second, { open: true, name: "Second.vbox" }, dialog);
      const modal = page.locator("#" + dialog);
      await page.waitForFunction((id) => {
        const box = document.getElementById(id);
        return !box.querySelector("fieldset").disabled;
      }, dialog);
      assert.equal(await modal.locator("[role=alert]").textContent(), "", dialog);
      if (dialog === "import-scene-dialog") {
        assert.ok(await page.isVisible("#scene-options"));
        assert.equal(await page.inputValue("#scene-name"), "Second");
      }
      assert.ok(await modal.locator("[type=submit]").isEnabled(), dialog);
      await modal.locator("[data-cancel]").click();
      assert.equal(await page.textContent("#dirty"), "");
    }
  }
});
