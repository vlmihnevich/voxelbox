import { test } from "node:test";
import assert from "node:assert/strict";
import { editor } from "./launch.js";

test("opaque raster, slice fallback and picking agree through edits, overlays and context restoration", async (t) => {
  const { page, errors } = await editor(t, { hardware: process.env.VOXELBOX_TEST_HARDWARE === "1" });
  const result = await page.evaluate(async () => {
    const { fixture } = await import("/test/graphics.fixtures.mjs");
    const { Viewport } = await import("/src/view/viewport.ts");
    const { raycast } = await import("/src/model/raycast.ts");
    const { initialData, objectNode, pickObject } = await import("/src/scene/graph.ts");
    const { Project } = await import("/src/scene/project.ts");
    const { VoxelDocument } = await import("/src/model/document.ts");
    const { VoxelVolume } = await import("/src/model/volume.ts");
    const canvas = document.createElement("canvas");
    canvas.style.cssText = "position:fixed;left:0;top:0;width:193px;height:193px";
    document.body.append(canvas);
    const view = new Viewport(canvas),
      gl = view.renderer.getContext();
    Object.assign(view.options, {
      ground: false,
      frame: false,
      grid: false,
      unlit: true,
      ao: false,
      shadow: false,
    });
    const { session, camera } = fixture("checker080"),
      { doc } = session;
    camera.target = [40.5, 40.5, 40.5];
    camera.zoom = 2;
    const pixel = () => {
      const rgba = new Uint8Array(4);
      gl.readPixels(96, 96, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
      if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw Error("WebGL is unavailable");
      return rgba[0] * 65536 + rgba[1] * 256 + rgba[2];
    };
    const draw = () => view.draw(camera, session, null, "paint", 24);
    const center = () => camera.ray(96.5, 96.5, 193, 193);
    const hit = () => {
      const { origin, direction } = center();
      return raycast(doc.visibleVolume, origin, direction);
    };
    const samples = [];
    function check(label, index = hit().index) {
      const actual = pixel(),
        expected = doc.palette[index];
      if (actual !== expected)
        throw Error(label + ": " + actual.toString(16) + " vs " + expected.toString(16));
      samples.push(label);
    }
    for (const side of ["front", "back", "left", "right", "bottom", "top"]) {
      camera.setView(side);
      session.write([[...hit().cell, 39 + samples.length]]);
      draw();
      check(side);
    }
    if (!view.model.slices) throw Error("Checkerboard did not trigger the memory limit");
    session.write([[40, 40, 79, 11]]);
    draw();
    check("new surface");
    session.undo();
    draw();
    check("undo");
    session.selectBox([0, 0, 0], [79, 79, 79]);
    draw();
    const overlay = !!view.guides.highlight.slices && pixel() !== doc.palette[hit().index];
    session.clearSelection();
    draw();
    check("clear highlight");
    // Force restoration while an edit is pending. The entire array texture,
    // including slices unrelated to the edit, must survive the new GL context.
    const lose = gl.getExtension("WEBGL_lose_context");
    if (lose) {
      await new Promise((resolve, reject) => {
        const timeout = setTimeout(() => reject(Error("WebGL restore timeout")), 5000);
        canvas.addEventListener(
          "webglcontextlost",
          () => {
            session.write([[3, 3, 3, 17]]);
            view.model.updateDocument(doc);
            setTimeout(() => lose.restoreContext(), 30);
          },
          { once: true },
        );
        canvas.addEventListener(
          "webglcontextrestored",
          () => {
            clearTimeout(timeout);
            resolve();
          },
          { once: true },
        );
        lose.loseContext();
      });
      check("restore");
    }
    // Coincident faces are selected in graph order. Check both orderings,
    // with one mesh a conventional indexed batch and one a slice stack.
    const data = initialData(doc),
      other = new VoxelDocument(new VoxelVolume(doc.size));
    other.visibleVolume.set(...hit().cell, 77);
    data.models.set("m2", other);
    data.nodes.push(objectNode("n2", "m2", 0, "Second", [0, 0, 40]));
    const scene = new Project(data);
    camera.target = [0.5, 0.5, 40.5];
    for (const order of ["n2", "n1"]) {
      view.drawWorld(camera, scene, { clean: true });
      const pick = pickObject(scene.graph, center());
      if (pick.entry.node.id !== order) throw Error("unexpected pick order");
      check("overlap " + order, pick.index);
      scene.commit({ nodes: [...scene.state.nodes].reverse() });
    }
    view.world.dispose();
    const small = fixture("demo");
    view.draw(small.camera, small.session, null, "paint", 24);
    const clean = !view.model.slices && !view.guides.highlight.slices && view.world.sources.size === 0;
    const first = canvas.toDataURL();
    view.draw(small.camera, small.session, null, "paint", 24);
    const repeat = first === canvas.toDataURL();
    const traced = performance
      .getEntriesByType("resource")
      .some((r) => r.name.includes("/src/render/"));
    return { samples, overlay, clean, repeat, traced, restored: !!lose };
  });
  assert.deepEqual(errors, []);
  assert.ok(result.overlay);
  assert.ok(result.clean);
  assert.ok(result.repeat);
  assert.ok(result.restored);
  assert.ok(result.samples.includes("restore"));
  assert.equal(result.traced, false);
});
