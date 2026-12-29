import test from "node:test";
import assert from "node:assert/strict";
import { OrbitCamera } from "../src/view/camera.ts";
import { viewpoints } from "../src/view/viewpoints.ts";
import { VoxelDocument } from "../src/model/document.ts";
import { Project } from "../src/scene/project.ts";
import { executeCommands } from "../src/ui/console-commands.ts";
import { cameraAtOrigin } from "../src/io/vox-camera.ts";

function build(profile = "magic") {
  const p = new Project(new VoxelDocument());
  const camera = new OrbitCamera(p.doc.size);
  const ctx = { camera, profile, getSession: () => p.session, getProject: () => p, getColor: () => 1 };
  ctx.views = viewpoints({ ...ctx, isWorld: () => false });
  return {
    p,
    camera,
    run: (line) => executeCommands(ctx, line),
    slot: (n) => cameraAtOrigin(p.doc.cameras[n], [0, 0, 0]),
  };
}

test("camera commands in the MagicaVoxel profile match native rCAM angles, target and height", () => {
  const { p, camera, run, slot } = build();
  run("cam rx -30 | cam ry 65 | cam rz 10 | cam zoom 24 | cam save");
  assert.equal(slot(0)._angle, "-30 295 350");
  assert.equal(slot(0)._frustum, "12");
  assert.equal(
    run("cam rx | set cam_ry | cam rz | cam zoom"),
    "cam rx -30\ncam ry 65\ncam rz 10\ncam zoom 24",
  );
  run("cam rx 25 | cam ry -37 | cam rz 45 | cam zoom 2 | set cam_slot 1 | cam save");
  assert.equal(slot(1)._angle, "25 37 315");
  assert.equal(slot(1)._frustum, "1");
  run(
    "cam rx 0 | cam ry 0 | cam rz 0 | cam x 4 | cam y 3 | cam z 5 | cam zoom 60 | set cam_slot 2 | cam save",
  );
  assert.equal(slot(2)._focus, "4 3 5");
  assert.equal(slot(2)._frustum, "30");
  assert.deepEqual(camera.target, [20, 19, 5]);
  run("cam tx 2 | cam ty 3 | set cam_slot 3 | cam save");
  assert.equal(slot(3)._focus, "4.2 3 5.3");
  run("cam tz 5 | set cam_slot 4 | cam save");
  assert.equal(slot(4)._frustum, "32.5");
  assert.equal(slot(4)._focus, slot(3)._focus);
  const ortho = camera.update(1120, 640);
  assert.ok(Math.abs(ortho.top - 32.5) < 1e-8);
  assert.equal(p.undoStack.length, 5);
});

test("camera pan increments match Win64, are per profile, and publish only on success", () => {
  const { run, slot, camera, p } = build();
  assert.equal(run("cam dx | set cam_dy"), "cam_dx 0.1\ncam_dy 0.1");
  run("cam rx 0 | cam ry 0 | cam rz 0 | cam x 4 | cam y 3 | cam z 5");
  run("set cam_dx 2 | set cam_dy 3 | cam tx 4 | cam ty 5 | cam save");
  assert.equal(slot(0)._focus, "12 3 20");
  const position = camera.snapshot();
  assert.throws(() => run("cam dx 9 | cam tx 4 | cam dy invalid"));
  assert.deepEqual(camera.snapshot(), position);
  assert.equal(run("cam dx | cam dy"), "cam_dx 2\ncam_dy 3");
  assert.equal(run("set cam_dx 0 | set cam_dy 1000"), "cam_dx 0.01\ncam_dy 10");
  assert.equal(p.undoStack.length, 1);
  const other = {
    camera,
    profile: "voxelbox",
    getSession: () => p.session,
    getProject: () => p,
    getColor: () => 1,
  };
  assert.equal(executeCommands(other, "cam dx | cam dy"), "cam_dx 1\ncam_dy 1");
  assert.throws(() => executeCommands(other, "cam dx 0"));
});

test("native perspective keeps its measured radius when FOV changes and pans on rolled axes", () => {
  const { run, slot, camera } = build();
  run(
    "cam perspective | cam x 4.2 | cam y 3 | cam z 5.3 | cam fov 50 | cam zoom 96 | set cam_slot 6 | cam save",
  );
  assert.equal(slot(6)._mode, "pers");
  assert.equal(slot(6)._radius, "96");
  run("cam tz 8 | set cam_slot 7 | cam save");
  assert.equal(slot(7)._radius, "104");
  run("cam rx -29 | cam ry 34 | cam rz 12 | cam tx 10 | cam ty -20 | set cam_slot 8 | cam save");
  assert.equal(slot(8)._angle, "-29 326 348");
  for (const [i, v] of slot(8)._focus.split(" ").map(Number).entries())
    assert.ok(Math.abs(v - [4.07947, 1.8157, 3.40714][i]) < 1e-5);
  run("cam fov 65 | set cam_slot 9 | cam save");
  assert.equal(slot(9)._fov, "65");
  assert.equal(slot(9)._radius, "104");
  assert.equal(run("set cam_zoom"), "cam zoom 104");
  const view = camera.update(600, 700);
  const eye = view.position.toArray();
  assert.ok(Math.abs(Math.hypot(...eye.map((x, i) => x - camera.target[i])) - 104) < 1e-6);
});

test("native camera failure restores framing and pose, default profile retains its own units", () => {
  const { p, run, camera } = build();
  camera.frameEmpty(p.doc.size);
  camera.update(900, 700);
  const original = camera.snapshot();
  assert.throws(() => run("cam x 19 | cam zoom 150 | cam save | cam tz -160"));
  assert.deepEqual(camera.snapshot(), original);
  assert.equal(camera.fitByHeight, false);
  assert.equal(p.dirty, false);
  const own = build("voxelbox");
  own.run("cam rz 90 | cam zoom 1.5 | cam x 7");
  assert.equal(own.camera.roll, Math.PI / 2);
  assert.equal(own.camera.zoom, 1.5);
  assert.equal(own.camera.target[0], 7);
});

test("VOX perspective lens preserves 36° editor framing and uses 45° for the native render", async () => {
  const { settingsFromVox, settingsToVox, defaultSettings } = await import("../src/model/materials.ts");
  const { cameraFromVox } = await import("../src/io/vox-camera.ts");
  const { viewParameters, imageRay } = await import("../src/render/scene.ts");
  const { decodeSceneVox, encodeSceneVox } = await import("../src/io/vox-scene.ts");
  const { flat } = await import("./reference/fixtures.mjs");
  const size = [64, 64, 2],
    data = flat();
  const camera = new OrbitCamera(size);
  const spec = {
    _mode: "pers",
    _fov: "36",
    _angle: "-90 0 0",
    _focus: "0 0 0",
    _radius: "100",
    _frustum: "0.32492",
  };
  assert.ok(camera.load(cameraFromVox(spec, size)));
  const lens = settingsFromVox([{ _type: "_lens", _proj: "0", _fov: "45" }], { sceneLens: true });
  assert.deepEqual(lens, { projection: "vox", fov: 45 });
  assert.deepEqual(settingsFromVox(settingsToVox(lens)), lens);
  const before = camera.snapshot();
  const config = { ...defaultSettings, ...lens };
  const params = () => viewParameters(camera, 960, 800, size, config.projection, config);
  const view = params();
  assert.equal(view.orthographic, false);
  assert.ok(Math.abs(view.distance - 100) < 1e-5);
  const left = (960 - (64 / (2 * 99 * view.frustum[1])) * 800) / 2;
  // Native 960x800 exported PNG has its left edge between x=167 and 168.
  assert.ok(left > 167 && left < 168, String(left));
  const hit = (x) => {
    const ray = imageRay(x, 400, { clientWidth: 960, clientHeight: 800 }, view, 960, 800, "vox");
    const at = (1 - ray.origin[2]) / ray.direction[2];
    return ray.origin[0] + at * ray.direction[0];
  };
  assert.ok(hit(167.5) < 0 && hit(168.5) > 0);
  assert.deepEqual(camera.snapshot(), before);
  camera.projection = "ortho";
  const ortho = params(),
    editor = viewParameters(camera, 960, 800, size, "camera", defaultSettings);
  assert.ok(ortho.orthographic);
  assert.deepEqual(ortho.frustum, editor.frustum);
  data.render = lens;
  data.cameras = { 0: before };
  assert.deepEqual(decodeSceneVox(encodeSceneVox(data)).data.render, lens);
  data.render = { gamma: 2.9 };
  assert.deepEqual(decodeSceneVox(encodeSceneVox(data)).data.render, data.render);
});

test("a world camera beyond the local viewport limit survives direct and transferred VBOX reads", async () => {
  const { VoxelVolume } = await import("../src/model/volume.ts");
  const { initialData } = await import("../src/scene/graph.ts");
  const { encodeWorkspace, decodeWorkspace } = await import("../src/io/project.ts");
  const { prepareDocument, restoreDocument } = await import("../src/io/document-transfer.ts");
  const doc = new VoxelDocument(new VoxelVolume([16, 16, 16]));
  doc.visibleVolume.set(4, 3, 2, 9);
  for (const x of [1010000, -1010000]) {
    const data = initialData(doc);
    data.nodes[0].t = [x, 0, 0];
    const p = new Project(data),
      camera = new OrbitCamera(doc.size);
    const views = viewpoints({ camera, isWorld: () => false, getProject: () => p });
    const original = camera.snapshot(),
      slot = views.snapshot();
    assert.deepEqual(slot.target, [x, 0, -8]);
    assert.equal(camera.load(slot), false);
    assert.equal(views.load(slot), true);
    const bytes = encodeWorkspace({ ...p.doc.snapshot(), cameras: { 0: slot } }, { camera: original });
    const packed = prepareDocument(bytes, "vbox");
    const loaded = await restoreDocument(structuredClone(packed.result, { transfer: packed.transfer }));
    for (const result of [decodeWorkspace(bytes), loaded]) {
      const restored = new Project(result.data);
      const lens = new OrbitCamera(doc.size);
      const collection = viewpoints({ camera: lens, isWorld: () => false, getProject: () => restored });
      assert.deepEqual(restored.doc.cameras[0], slot);
      assert.equal(collection.load(restored.doc.cameras[0]), true);
      assert.deepEqual(lens.snapshot(), original);
      assert.deepEqual(result.view.camera, original);
    }
  }
});
