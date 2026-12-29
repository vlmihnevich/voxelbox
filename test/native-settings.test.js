import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { Project } from "../src/scene/project.ts";
import { emissionEnergy, settingsFromVox, settingsToVox } from "../src/model/materials.ts";
import { extractComponents } from "../src/io/component-read.ts";
import { componentCommand, encodeComponents } from "../src/io/component-settings.ts";
import { encodeNativeSettings } from "../src/io/native-settings.ts";

const read = (txt, options) => extractComponents(new TextEncoder().encode(txt), options);
const close = (actual, expected) =>
  assert.ok(Math.abs(actual - expected) < 1e-7, actual + " ≠ " + expected);
const camera =
  "camera : { _id='3' _mode='orth' _focus='-7 1 2' _angle='-20 30 5' _radius='40' _frustum='9' _fov='50' }";
const metal = "mtl : { _id='3' _type='_metal' _metal='0.1' _sp='1.75' _rough='0.3' }";
const plain = "mtl : { _id='6' _rough='0.2' _d='0.5' _ior='0.6' _ri='1.6' }";

test("TXT lights use VOX units and exclude paths and application-only values", () => {
  const render = {
    sunPitch: 40,
    sunYaw: -106,
    sunPower: 3.1,
    sky: "uniform",
    sunColor: 0x881153,
    ground: false,
    skyColor: 0x112233,
    exposure: -2,
    focus: 4,
    samples: 722,
    grid: true,
  };
  const text = encodeNativeSettings({ render }, "render");
  assert.equal(text.match(/render :/g).length, 15);
  assert.doesNotMatch(text, /_vb_|_path|_sw|_aa|samples/);
  assert.match(text, /_angle = '40 344'/);
  const film = settingsToVox(render).find((block) => block._type === "_film");
  assert.ok(text.includes("_expo = '" + film._expo + "'"));
  const { bundle, warnings } = read(
    "\ufeff" + text.replace("_type = '_ibl'", "_type = '_ibl' _path = '../../private.hdr'"),
  );
  assert.ok(warnings.some((s) => s.includes("HDR")));
  assert.ok(!JSON.stringify({ bundle, warnings }).includes("private.hdr"));
  assert.equal(bundle.render.sunPower, 3.1);
  assert.equal(bundle.render.sunColor, 0x881153);
  assert.equal(bundle.render.sunYaw, -106);
  assert.equal(bundle.render.exposure, -2);
  assert.equal(bundle.render.focus, undefined);
  assert.equal(bundle.render.samples, undefined);
  const native = settingsToVox(render).map((block) =>
    Object.fromEntries(Object.entries(block).filter(([field]) => !field.startsWith("_vb_"))),
  );
  assert.deepEqual(bundle.render, { ...settingsFromVox(native), projection: "perspective", fov: 45 });
  assert.deepEqual(read(text.replace(/_fov = '45'/, "")).bundle.render, settingsFromVox(native));
  assert.equal(read(text.replace("_fov = '45'", "_fov = '52'")).bundle.render.fov, 52);
  const brightest = read(encodeNativeSettings({ render: { exposure: 8 } }, "render"));
  assert.equal(brightest.bundle.render.exposure, 8);
});

test("TXT cameras keep world coordinates, framing and occupied slots only", () => {
  const size = [7, 40, 37];
  const first = read(camera, { size }).bundle.cameras[3];
  assert.deepEqual(first.target, [-7, 1, 2]);
  assert.equal(first.fitByHeight, true);
  close(first.zoom, 40 / (0.68 * 18));
  close(first.yaw, -Math.PI / 3);
  close(first.pitch, Math.PI / 9);
  close(first.roll, Math.PI / 36);
  const second = { ...first, projection: "perspective", fov: 55, zoom: 0.75 };
  const text = encodeNativeSettings({ cameras: { 3: first, 8: second } }, "cameras");
  assert.equal(text.match(/camera :/g).length, 10);
  assert.equal(text.match(/_radius = '0'/g).length, 8);
  const { cameras } = read(text, { size }).bundle;
  assert.deepEqual(Object.keys(cameras), ["3", "8"]);
  close(cameras[3].zoom, first.zoom);
  close(cameras[8].zoom, second.zoom);
  assert.equal(cameras[8].projection, "perspective");
  assert.deepEqual(read(encodeComponents({ cameras }, ["cameras"])).bundle.cameras, cameras);
  assert.throws(() => encodeComponents({ cameras: { 3: { ...first, fitByHeight: 1 } } }, ["cameras"]));
  assert.throws(() => encodeNativeSettings({ cameras: {} }, "cameras"));
  assert.throws(() => read(camera.replace("orth", "pers").replace("'40'", "'0'")));
});

test("TXT materials use actual IDs and explicit diffuse resets without changing RGB", () => {
  const project = new Project(new VoxelDocument(new VoxelVolume([7, 2, 5])));
  const { doc } = project;
  doc.materials = { 9: { type: "emit", emission: 2 } };
  const palette = doc.palette.slice();
  const { bundle } = read(plain + metal + plain.replace("'6'", "'256'"));
  assert.deepEqual(Object.keys(bundle), ["materials"]);
  assert.deepEqual(Object.keys(bundle.materials), ["3", "6"]);
  assert.equal(bundle.materials[6], null);
  const change = (indices, nearest = false) =>
    componentCommand(project, null, bundle, ["materials"], { indices, nearest });
  assert.throws(() => change([1], true));
  assert.throws(() => change([1]));
  assert.equal(project.undoStack.length, 0);
  project.execute(change([2, 9]));
  assert.deepEqual(doc.materials, {
    2: { type: "metal", metalness: 0.1, specular: 0.75, roughness: 0.3 },
  });
  assert.equal(project.execute(change([2, 9])), false);
  assert.deepEqual(doc.palette, palette);
  project.undo();
  assert.deepEqual(doc.materials, { 9: { type: "emit", emission: 2 } });
  assert.deepEqual(doc.palette, palette);
  const source = {
    palette,
    materials: {
      3: { type: "glass", transmission: 0.23, ior: 1.42 },
      4: { type: "media", medium: "scatter", density: 0.3 },
      5: { type: "blend", medium: "sss", phase: -0.3 },
      6: { type: "emit", emission: 37 },
    },
  };
  const all = encodeNativeSettings(source, "materials");
  assert.equal(all.match(/mtl :/g).length, 256);
  assert.doesNotMatch(all, /_vb_|_spec = /);
  const { materials } = read(all).bundle;
  assert.equal(Object.keys(materials).length, 255);
  assert.equal(materials[3].ior, 1.42);
  assert.equal(materials[4].medium, "scatter");
  assert.equal(materials[5].medium, "sss");
  close(emissionEnergy(materials[6]), 37);
  const clipped = encodeNativeSettings(source, "materials", [3, 6]);
  assert.deepEqual(Object.keys(read(clipped).bundle.materials), ["3", "6"]);
});

test("TXT notes preserve literal data, internal blanks and reject unrepresentable content", () => {
  const notes = ["  naïve ☀  ", "", "Заголовок : { }", "<script>throw 1</script>"];
  const text = encodeNativeSettings({ notes }, "notes");
  assert.equal(text.split("\r\n").length, 35);
  assert.deepEqual(read(text).bundle, { notes });
  assert.deepEqual(read(encodeNativeSettings({ notes: [] }, "notes")).bundle, { notes: [] });
  for (const bad of [["don't"], ["a\nb"], ["a\u0000b"], Array(33).fill("a")])
    assert.throws(() => encodeNativeSettings({ notes: bad }, "notes"));
});

test("TXT args have no executable fields, labels or repeats and can persist in JSON", () => {
  const values = [0, 9.5, -1e-8, 3];
  const shaderPresets = [{ name: "Wave", labels: ["a", "b", "c", "d"], iterations: 17, values }];
  const text = encodeNativeSettings({ shaderPresets }, "shaderPresets");
  assert.doesNotMatch(text, /Wave|17|iterations|name/);
  const { bundle } = read(text, { name: "Test" });
  assert.deepEqual(bundle.shaderPresets, [
    { name: "Test", labels: ["", "", "", ""], iterations: 1, values },
  ]);
  assert.deepEqual(read(encodeComponents(bundle, ["shaderPresets"])).bundle, bundle);
  assert.throws(() => encodeNativeSettings({ shaderPresets: [] }, "shaderPresets"));
  assert.throws(() =>
    encodeNativeSettings(
      { shaderPresets: [...shaderPresets, { ...shaderPresets[0], name: "two" }] },
      "shaderPresets",
    ),
  );
});

test("reject malformed native files entirely including duplicates, mixed profiles and trailing code", () => {
  for (const source of [
    metal + metal,
    metal + plain + "junk",
    metal + camera,
    metal.replace("0.1", "1.01"),
    metal.replace("'3'", "'0'"),
    metal.replace("'3'", "'257'"),
    metal.replace("_metal'", "_false'"),
    plain.replace("_ri", "_ior"),
    plain.replace("_ri", "__proto__"),
    "mtl : { _id='1' }",
    "mtl : { _id='1' _type='_emit' _emit='Infinity' }",
    camera + camera,
    camera.replace("'3'", "'10'"),
    camera.replace("orth", "oops"),
    camera.replace("-7 1 2", "1 2"),
    camera.replace("-20 30 5", "-20 30 5 1"),
    camera.replace("40", "-1"),
    "render:{ _type='_bg' _color='0 -1 0' }",
    "render:{ _type='_bg' _color='0 1.5 0' }",
    "render:{ _type='_film' }",
    "render:{ _type='_unknown' }",
    "render:{ _type='_bg' _color='1 2 3' _vb_depth='8' }",
    "arg : { '1e999' }",
    "arg : { '1e42' }",
    "arg : { '0x12' }",
    "arg : { '1x' }",
    "arg : { '' }",
    "arg : { name='x' }",
    "arg:{'1'}arg:{'2'}",
    "arg:{" + "'1' ".repeat(17) + "}",
    "note:{ " + "'a' ".repeat(33) + "}",
    "note:{'" + "a".repeat(4097) + "'}",
    "note:{'hi'",
    "note:{'x'}; run()",
    "note:{ 'a\nb' }",
    "note:{ 'a' } // comment",
    "note:{'x'}note:{'b'}",
    "note: {" + " ".repeat(1024 * 1024) + "'a'}",
  ])
    assert.throws(() => read(source), source.slice(0, 120));
});
