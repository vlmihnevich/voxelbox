import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { editor } from "./launch.js";

test("standalone Render loads photo on demand, stops an in-flight photo and can shoot again", async (t) => {
  const { page, errors } = await editor(t);
  // Resource Timing drops requests once its buffer fills. Observe late
  // module loads directly and include what the initial navigation loaded.
  const resources = new Set();
  page.on("response", (r) => {
    if (r.ok()) resources.add(new URL(r.url()).pathname);
  });
  for (const path of await page.evaluate(() =>
    performance.getEntriesByType("resource").map((r) => new URL(r.name).pathname),
  ))
    resources.add(path);
  await page.click('#modes [data-mode="world"]');
  const eager = [...resources].filter(
    (path) => path.startsWith("/src/ui/render-") && path !== "/src/ui/render-layers.ts",
  );
  assert.deepEqual(eager, []);
  const instance = await page.evaluateHandle(async () => {
    const { renderPanel } = await import("/src/ui/render.ts");
    const { VoxelDocument } = await import("/src/model/document.ts");
    const { OrbitCamera } = await import("/src/view/camera.ts");
    const doc = new VoxelDocument();
    doc.render = { sizeMode: "custom", width: 64, height: 32, samples: 1 };
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:fixed;width:64px;height:32px";
    document.body.append(canvas);
    const root = document.createElement("aside");
    const messages = [];
    const panel = renderPanel({
      canvas,
      root,
      camera: new OrbitCamera(doc.size),
      getSession: () => ({ doc }),
      getIndex: () => 1,
      refresh() {},
      status: (text) => messages.push(text),
    });
    panel.draw();
    return { panel, root, messages };
  });
  const photo = "/src/render/photo.ts";
  assert.ok(!resources.has(photo));
  const dialog = page.locator("dialog.rt-photo-status");
  const downloads = [];
  page.on("download", (item) => downloads.push(item));
  await instance.evaluate(({ panel, root }) => {
    root.querySelector("#rt-photo").click();
    panel.stop();
  });
  await dialog.waitFor({ state: "detached" });
  assert.ok(resources.has(photo));
  assert.deepEqual(await instance.evaluate(({ messages }) => messages), ["Съёмка отменена"]);
  assert.equal(downloads.length, 0);

  const pending = page.waitForEvent("download");
  await instance.evaluate(({ panel, root }) => {
    panel.draw();
    root.querySelector("#rt-photo").click();
  });
  const png = await readFile(await (await pending).path());
  assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [64, 32]);
  await dialog.waitFor({ state: "detached" });
  assert.equal(
    await instance.evaluate(({ panel, root }) => {
      panel.dispose();
      return root.childElementCount;
    }),
    0,
  );
  assert.deepEqual(errors, []);
});
