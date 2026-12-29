import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument } from "../src/model/document.ts";
import {
  defaultSettings,
  settingsFromVox,
  settingsToVox,
  usesEnvironment,
} from "../src/model/materials.ts";
import { fogFromVox } from "../src/model/vox-units.ts";
import { Project } from "../src/scene/project.ts";
import { OrbitCamera } from "../src/view/camera.ts";
import { executeCommands } from "../src/ui/console-commands.ts";
import { encodeNativeSettings } from "../src/io/native-settings.ts";
import { readNativeSettings } from "../src/io/native-settings-read.ts";
import { encodeSceneVox, decodeSceneVox } from "../src/io/vox-scene.ts";
import { encodeWorkspace, decodeWorkspace } from "../src/io/project.ts";
import { environmentChange } from "../src/render/environment.ts";
import { pathKey } from "../src/render/scene.ts";

const read = (text) => readNativeSettings(text).bundle.render;
const txt = (render) => encodeNativeSettings({ render }, "render");
const block = (records, type) => records.find((d) => d._type === type);
const commands = (p, profile = "magic") => {
  const ctx = {
    profile,
    camera: new OrbitCamera(p.doc.size),
    getSession: () => p.session,
    getProject: () => p,
    getColor: () => 1,
    getIndices: () => [1],
  };
  return (line) => executeCommands(ctx, line);
};

// Parameters from the two controlled 0.99.7.2 render TXT exports. No paths
// are resolved, even for a file that explicitly selects IBL.
const controls = `
  render:{ _type='_env' _mode='2' }
  render:{ _type='_ibl' _path='../../private.hdr' _i='1' _angle='0 120' }
  render:{ _type='_fog_uni' _d='5' _k='217 230 252' _g='0' }
  render:{ _type='_film' _expo='0.1' _vig='0.18' _aces='1' _gam='2.2' }
  render:{ _type='_bloom' _mix='0.6' _scale='0.142857' _aspect='0.25' _threshold='1.6' }`;

test("render TXT reads MagicaVoxel density, film, aspect and both IBL rotation formats", () => {
  const result = readNativeSettings(controls);
  assert.doesNotMatch(JSON.stringify(result), /private\.hdr/);
  const render = result.bundle.render;
  assert.equal(render.environmentMode, "ibl");
  assert.equal(render.environmentRotation, 120);
  assert.equal(render.fog, fogFromVox(5));
  assert.equal(render.bloomAspect, 1.75);
  assert.equal(render.bloom, 0.6);
  assert.equal(render.threshold, 1.6);
  assert.equal(render.colorProfile, "power");
  const text = txt(render);
  assert.match(text, /_aspect = '0.25'/);
  assert.match(text, /_d = '5'/);
  assert.match(text, /_mode = '2'/);
  assert.doesNotMatch(text, /_path|_vb_/);
  assert.equal(read(controls.replace("_angle='0 120'", "_rot='0.75'")).environmentRotation, 270);
  const old = read(controls.replace("_aspect='0.25'", ""));
  assert.equal(old.bloomAspect, undefined);
  assert.match(txt(old), /_aspect = '0'/);
  for (const threshold of [25, 100]) {
    const high = read(
      controls
        .replace("'1.6'", "'" + threshold + "'")
        .replace("'2.2'", "'5'")
        .replace("'0.25'", "'1'")
        .replace("_d='5'", "_d='1000'"),
    );
    assert.equal(high.gamma, 5);
    assert.equal(high.threshold, threshold);
    assert.equal(high.fog, fogFromVox(1000));
    assert.equal(high.bloomAspect, 4);
    assert.match(txt(high), /_aspect = '1'/);
    assert.equal(read(txt(high)).threshold, threshold);
  }
  for (const invalid of [
    controls.replace("'2.2'", "'5.01'"),
    controls.replace("'1.6'", "'101'"),
    controls.replace("'0.25'", "'1.01'"),
    controls.replace("'0.25'", "'-0.1'"),
    controls.replace("_d='5'", "_d='5001'"),
    controls.replace("_angle", "_rot='0.5' _angle"),
    controls.replace("_angle='0 120'", ""),
  ])
    assert.throws(() => read(invalid));
});

test("native console units, range handling and undo share the same project as the inspector", () => {
  const p = new Project(new VoxelDocument());
  const run = commands(p);
  run(
    "set pt_gamma 5 | set pt_bloom_thr 100 | set pt_bloom_asp 0.25 | set pt_bloom_sca .5 | set pt_bloom_mix .6 | set pt_bloom 0 | set pt_fog_et 5 | set pt_env 2 | set pt_sv 1",
  );
  assert.equal(p.undoStack.length, 1);
  const saved = p.doc.render;
  assert.equal(saved.colorProfile, "power");
  assert.equal(saved.gamma, 5);
  assert.equal(saved.threshold, 100);
  assert.equal(saved.bloom, 0.6);
  assert.equal(saved.bloomEnabled, false);
  assert.equal(saved.sparseVolume, true);
  assert.equal(saved.fog, fogFromVox(5));
  assert.equal(
    run("set pt_fog_et | set pt_env | set pt_bloom_asp | set pt_bloom_sca | set pt_bloom"),
    "pt_fog_et 5\npt_env 2\npt_bloom_asp 0.25\npt_bloom_sca 0.5\npt_bloom 0",
  );
  run("set pt_bloom ^ | set pt_bloom ^ | set pt_fog_et 5");
  for (const bad of [
    "pt_env 3",
    "pt_bloom_thr 101",
    "pt_gamma 6",
    "pt_bloom_asp -1",
    "pt_fog_et 5001",
    "pt_ibl_name file.hdr",
  ])
    assert.throws(() => run("set pt_fog_et 99 | set " + bad));
  assert.equal(p.undoStack.length, 1);
  assert.deepEqual(p.doc.render, saved);
  run("undo");
  assert.deepEqual(p.doc.render, {});
  run("redo");
  assert.deepEqual(p.doc.render, saved);
  assert.deepEqual(decodeWorkspace(encodeWorkspace(p.doc.snapshot())).data.render, saved);
  run("set pt_expo 0");
  assert.equal(run("set pt_expo"), "pt_expo 0.1");
  run("set pt_expo 1000 | set pt_aces 0");
  assert.equal(run("set pt_expo"), "pt_expo 30");
  assert.throws(() => commands(p, "voxelbox")("set pt_expo 0"));
  run("set pt_isun 0");
  assert.equal(p.doc.render.sun, false);
  run("set pt_isun 1");
  assert.equal(run("set pt_isun"), "pt_isun 1");
  assert.equal(p.doc.render.sun, undefined);
});

test("IBL can be deselected without dropping HDR bytes, then restored after saving and undo", () => {
  const p = new Project(new VoxelDocument());
  const run = commands(p);
  const image = {
    name: "green.hdr",
    bytes: new Uint8Array([
      ...new TextEncoder().encode("#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y 1 +X 1\n"),
      0,
      128,
      0,
      129,
    ]),
  };
  assert.equal(usesEnvironment(defaultSettings, image), true);
  p.execute(environmentChange(p.doc, image));
  assert.equal(run("set pt_env | set pt_ibl_name"), "pt_env 2\npt_ibl_name green.hdr");
  run("set pt_env 1 | set pt_ibl_rot 120");
  assert.equal(p.doc.environment, image);
  assert.equal(usesEnvironment(p.doc.render, image), false);
  const copy = new Project(decodeWorkspace(encodeWorkspace(p.doc.snapshot())).data);
  assert.deepEqual(copy.doc.environment, image);
  assert.equal(commands(copy)("set pt_env"), "pt_env 1");
  run("set pt_env 2");
  assert.equal(usesEnvironment(p.doc.render, image), true);
  assert.equal(p.doc.render.sky, "atmosphere");
  assert.equal(run("set pt_ibl_rot"), "pt_ibl_rot 120");
  p.undo();
  assert.equal(run("set pt_env"), "pt_env 1");
  p.undo();
  p.undo();
  assert.equal(p.doc.environment, null);
  assert.deepEqual(p.doc.render, {});
});

test("rOBJ preserves independent bloom toggle, legacy narrow stretch and linked scene camera", () => {
  const p = new Project(new VoxelDocument());
  p.session.doc.visibleVolume.set(1, 1, 1, 1);
  const run = commands(p);
  run(
    "set pt_env 1 | set pt_env 2 | set pt_bloom_mix 0.6 | set pt_bloom 0 | set pt_bloom_asp 0.41 | set pt_bloom_thr 25 | set pt_gamma 5 | set pt_fog_et 5000",
  );
  const render = p.doc.render;
  const native = settingsToVox(render);
  assert.equal(block(native, "_bloom")._aspect, "0.41");
  assert.equal(block(native, "_fog_uni")._d, "5000");
  assert.equal(block(native, "_env")._mode, "2");
  assert.deepEqual(settingsFromVox(native), render);
  assert.deepEqual(decodeSceneVox(encodeSceneVox(p.doc.snapshot())).data.render, render);
  assert.equal(read(txt(render)).bloom, 0.6);
  assert.equal(read(txt(render)).bloomEnabled, undefined);
  assert.deepEqual(settingsFromVox(settingsToVox({ bloomAspect: 0.5 })), { bloomAspect: 0.5 });
  assert.deepEqual(settingsFromVox([{ _type: "_lens", _proj: "0", _fov: "52" }]), {});
  const key = (values) => pathKey({ ...defaultSettings, ...values }, {}, 64, 64);
  assert.equal(key(render), key({ ...render, bloomEnabled: true, bloomAspect: 4, threshold: 100 }));
  assert.notEqual(key(render), key({ ...render, environmentMode: "sky" }));
});

test("private rOBJ shape survives all six modes without inventing a native TXT property", () => {
  for (const shape of ["sphere", "cylinder", "brick", "marching", "clay", "cube"]) {
    const render = { shape, cellSize: 0.75, bloomAspect: 0.4 };
    const profile = settingsToVox(render);
    const restored = { ...defaultSettings, ...settingsFromVox(profile) };
    assert.equal(restored.shape, shape);
    assert.equal(restored.cellSize, 0.75);
    assert.equal(restored.bloomAspect, 0.4);
    assert.doesNotMatch(txt(render), /_vb_|_prim|_shape/);
    assert.equal(read(txt(render)).cellSize, 0.75);
  }
  assert.deepEqual(settingsFromVox([{ _type: "_setting", _vb_prim: "unrecognized" }]), {});
  const old = [
    { _type: "_bounce", _vb_limit: "8" },
    { _type: "_bloom", _mix: "0" },
    { _type: "_fog_uni", _d: "0.001" },
  ];
  assert.equal(settingsFromVox(old).fog, 0.001);
  assert.equal(settingsFromVox(old.slice(1)).fog, fogFromVox(0.001));
});
