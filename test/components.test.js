import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { VoxelDocument, layer } from "../src/model/document.ts";
import { VoxelVolume } from "../src/model/volume.ts";
import { defaultPalette } from "../src/model/palette.ts";
import { initialData, objectNode } from "../src/scene/graph.ts";
import { Project } from "../src/scene/project.ts";
import { Mask } from "../src/editor/mask.ts";
import { encodeColors } from "../src/editor/colors.ts";
import { shaderArguments } from "../src/editor/filters-shader.ts";
import { propertyChange } from "../src/editor/history.ts";
import { blocks, Writer } from "../src/io/vox-binary.ts";
import { encodeWorkspace } from "../src/io/project.ts";
import { decodeSceneVox } from "../src/io/vox-scene.ts";
import {
  collectComponents,
  componentCommand,
  encodeComponents,
  matches,
  presets,
  readSettings,
  resources,
} from "../src/io/component-settings.ts";
import { profileScene, encodeProfile } from "../src/io/component-profile.ts";
import { extractComponents, recoverComponents } from "../src/io/component-read.ts";
import { packScene, unpackScene } from "../src/io/component-transfer.ts";

function scene() {
  const a = new VoxelDocument(new VoxelVolume([9, 8, 4]));
  a.visibleVolume.set(2, 4, 2, 4);
  a.visibleVolume.set(3, 4, 2, 9);
  a.visibleVolume.set(5, 4, 2, 255);
  a.palette[4] = 0xd6df00;
  a.palette[9] = a.palette[255] = 0x123456;
  a.materials = { 4: { type: "emit", emission: 5 }, 255: { type: "emit", emission: 2 } };
  a.render = { samples: 10, ground: false, exposure: 2 };
  a.notes = ["начало", "", "последняя"];
  a.cameras = {
    3: {
      target: [2, 3, 4],
      zoom: 1,
      projection: "ortho",
      pitch: 0,
      yaw: 0,
      roll: 0,
      fov: 42,
      extent: 10,
    },
  };
  const data = initialData(a);
  data.models.set("m2", new VoxelDocument(new VoxelVolume([3, 1, 1])));
  data.models.get("m2").visibleVolume.set(0, 0, 0, 11);
  data.models.set("m3", new VoxelDocument(new VoxelVolume([9, 11, 4])));
  data.nodes = [
    objectNode("g", null, 0, "Сборка", [10, -1, 0]),
    objectNode("u", "m1", 0, "Деталь", [0, 0, 2], "g"),
    objectNode("v", "m3", 0, "Сосед", [13, 0, 0], "g"),
    objectNode("w", "m1", 0, "Ссылка", [0, 0, 10]),
  ];
  data.nodes[0].r = [2, -1, 3];
  data.nodes[0].keys = [
    { frame: 0, t: [10, -1, 0], r: [2, -1, 3] },
    { frame: 7, t: [10, -1, 0], r: [2, -1, 3] },
  ];
  data.timeline.interpolate = true;
  data.nodes[1].shapes = [{ frame: 5, model: "m2" }];
  data.nodes[2].visible = false;
  return data;
}
const shaderPresets = [{ name: "Волны", labels: ["Частота"], values: [3.5], iterations: 7 }];
const encode = (obj) => new TextEncoder().encode(JSON.stringify(obj));

test("a single import updates only selected shared resources and undoes across models", () => {
  const project = new Project(scene()),
    store = { presets: [] },
    doc = project.doc;
  const palette = doc.palette;
  project.session.execute(propertyChange(palette, 4, 0xfff, []));
  const source = scene();
  source.palette[4] = 0x010203;
  source.palette[9] = 0x606060;
  source.materials = { 9: { type: "emit", emission: 6 } };
  source.notes = ["new"];
  source.cameras = {};
  source.render = { ground: true, samples: 35 };
  source.shaderPresets = shaderPresets;
  const keys = [...resources, "shaderPresets"];
  const bundle = extractComponents(encode(JSON.parse(encodeComponents(source, keys)))).bundle;
  const command = () => componentCommand(project, store, bundle, keys, { indices: [4, 9] });
  assert.ok(project.execute(command()));
  assert.equal(project.undoStack.length, 2);
  assert.equal(project.execute(command()), false);
  assert.strictEqual(doc.palette, palette);
  assert.equal(palette[4], 0x010203);
  assert.equal(palette[255], 0x123456);
  for (const model of project.state.models.values()) {
    assert.strictEqual(model.palette, palette);
    assert.equal(model.materials[4], undefined);
    assert.equal(model.materials[9].emission, 6);
    assert.equal(model.materials[255].emission, 2);
    assert.deepEqual(model.render, { samples: 35 });
    assert.deepEqual(model.notes, ["new"]);
    assert.deepEqual(model.cameras, {});
  }
  assert.deepEqual(store.presets, shaderPresets);
  project.select("v");
  assert.ok(project.session.undo());
  assert.equal(palette[4], 0xfff);
  assert.deepEqual(store.presets, []);
  assert.deepEqual(doc.cameras, scene().cameras);
  project.undo();
  assert.equal(palette[4], 0xd6df00);
  project.redo();
  project.redo();
  assert.equal(palette[4], 0x010203);
  assert.deepEqual(store.presets, shaderPresets);
});

test("partial JSON, material-only RGB matching, ties, relative indices and invalid selection", () => {
  const data = scene(),
    project = new Project(data);
  const file = JSON.parse(encodeComponents(data, ["materials"], [4, 9, 255]));
  assert.equal(file.palette, undefined);
  assert.equal(file.materials[9], null);
  assert.deepEqual(Object.keys(file.reference), ["4", "9", "255"]);
  project.doc.palette[1] = 0xd6df01;
  const action = componentCommand(project, null, readSettings(file), ["materials"], {
    indices: [1, 9, 255],
    nearest: true,
  });
  assert.ok(project.execute(action));
  assert.equal(project.doc.palette[1], 0xd6df01);
  assert.equal(project.doc.materials[1].emission, 5);
  assert.equal(project.doc.materials[9], undefined);
  assert.equal(project.doc.materials[255].emission, 2);
  const fixed = matches(data.palette, file.reference, [16, 33, 64], false);
  assert.deepEqual(
    fixed.map((p) => p.from),
    [4, 9, 255],
  );
  assert.throws(() => matches(data.palette, file.reference, [1, 2], false));
  assert.throws(() => matches(data.palette, file.reference, [0], true));
  const single = collectComponents(data, ["palette"], [9]);
  assert.ok(project.execute(componentCommand(project, null, single, ["palette"], { indices: [1, 2] })));
  assert.equal(project.doc.palette[2], 0x123456);
});

test("strict JSON fields, shader argument limits and no execution or injection", () => {
  const base = { format: "voxelbox-components", version: 1 };
  const bad = [
    {},
    { palette: { 0: "#aaaaaa" } },
    { palette: { 1: "not rgb" } },
    { reference: { 1: "#ffffff" }, materials: { 2: null } },
    { materials: { 1: { type: "emit", emission: 1e5 } }, palette: { 1: "#ffffff" } },
    { render: { samples: 1.5 } },
    { render: { shape: "not-a-shape" } },
    { cameras: { 10: scene().cameras[3] } },
    { cameras: { 0: { ...scene().cameras[3], zoom: -1 } } },
    { notes: ["", 27] },
    { shaderPresets: [...shaderPresets, ...shaderPresets] },
    { shaderPresets: [{ ...shaderPresets[0], code: "alert(1)" }] },
    { shaderPresets: [{ ...shaderPresets[0], values: ["2"] }] },
    { shaderPresets: [{ ...shaderPresets[0], iterations: 65 }] },
    { shaderPresets: [{ ...shaderPresets[0], values: Array(17).fill(1) }] },
    JSON.parse('{"__proto__":{"constructor":"unexpected"}}'),
  ];
  for (const change of bad) assert.throws(() => readSettings({ ...base, ...change }));
  assert.equal(presets([{ ...shaderPresets[0], iterations: 64 }])[0].iterations, 64);
  assert.throws(() => presets([{ ...shaderPresets[0], values: [1e61] }]));
  assert.equal({}.constructor, Object);
  const json = encodeWorkspace(scene(), { shaderPresets });
  const out = extractComponents(json).bundle;
  assert.deepEqual(out.shaderPresets, shaderPresets);
  assert.deepEqual(out.notes, scene().notes);
  assert.equal(out.palette[255], "#123456");
});

test("existing Voxelbox palette JSON and text imports remain readable", () => {
  const original = scene();
  const json = new TextEncoder().encode(encodeColors(original));
  const { bundle } = extractComponents(json);
  assert.equal(bundle.materials[4].emission, 5);
  assert.equal(bundle.notes[0], "начало");
  assert.equal(bundle.palette[255], "#123456");
  const text = extractComponents(new TextEncoder().encode("#ff00ff\n0 45 80\n"));
  assert.deepEqual(text.bundle.palette, { 1: "#ff00ff", 2: "#002d50" });
  const custom = new Project(scene());
  custom.doc.materials[4] = { type: "metal" };
  const preset = collectComponents(custom.doc, ["materials"]);
  assert.equal(componentCommand(custom, null, preset, ["materials"]), null);
});

async function roundTrip(p, scope, options, keys) {
  const { data, clip } = profileScene(p, scope, keys);
  const packed = await packScene(data, { visible: true, clip });
  const bytes = encodeProfile(await unpackScene(packed.data), options);
  return { bytes, data: decodeSceneVox(bytes).data };
}

test("selected VOX retains ancestor keys, all shape references, links and no unselected sibling", async () => {
  const project = new Project(scene());
  project.select("u");
  project.select("w", "add");
  const { data, bytes } = await roundTrip(project, "selected", { bake: true });
  assert.deepEqual(
    data.nodes.map((n) => n.name),
    ["Сборка", "Деталь", "Ссылка"],
  );
  assert.equal(data.models.size, 2);
  const copy = new Project(data);
  for (const frame of [0, 3, 5, 7]) {
    project.setFrame(frame);
    copy.setFrame(frame);
    assert.deepEqual(copy.active.matrix, project.graph.byId.get("u").matrix);
    assert.equal(copy.active.doc.visibleVolume.count, frame < 5 ? 3 : 1);
  }
  assert.equal(data.nodes[1].model, data.nodes[2].model);
  assert.deepEqual(data.notes, scene().notes);
  const result = extractComponents(bytes);
  assert.deepEqual(result.bundle.cameras[3].target, [2, 3, 4]);
  assert.equal(result.bundle.materials[255].emission, 2);
  assert.equal(result.bundle.render.exposure, 2);
  assert.match(result.warnings.join(" "), /приближ/);
  project.select("g");
  assert.equal((await roundTrip(project, "selected")).data.nodes.filter((n) => !n.visible).length, 1);
  project.selection.clear();
  assert.throws(() => profileScene(project, "selected"), /Выберите/);
});

test("VOX profile omits actual resource chunks and can add precision samples", async () => {
  const original = scene();
  original.nodes[0].keys[0].t = [30, 0, 0];
  original.nodes[0].keys[1].t = [2, 0, 0];
  const p = new Project(original);
  const omitted = await roundTrip(p, "scene", { palette: false }, []);
  const tags = [...blocks(omitted.bytes)].map(([tag]) => tag);
  for (const tag of ["RGBA", "MATL", "rOBJ", "rCAM", "NOTE"]) assert.ok(!tags.includes(tag));
  assert.deepEqual(omitted.data.palette, defaultPalette());
  assert.deepEqual(omitted.data.nodes, (await roundTrip(p, "scene", { bake: true })).data.nodes);
  const baked = await roundTrip(p, "scene", { bake: true, palette: false }, ["notes", "cameras"]);
  assert.deepEqual(baked.data.notes, original.notes);
  assert.deepEqual(baked.data.cameras[3].target, [2, 3, 4]);
  assert.ok(!Buffer.from(omitted.bytes).includes("_vb_sample"));
  assert.ok(Buffer.from(baked.bytes).includes("_vb_sample"));
});

test("cropped masks use the active layer, its local camera offset and sparse transfer", async () => {
  const p = new Project(scene()),
    s = p.session;
  const mask = new Mask(s.doc.size);
  mask.add(2, 4, 2);
  mask.add(5, 4, 2);
  assert.throws(() => profileScene(p, "mask"));
  s.setSelection(mask.selection());
  const local = (await roundTrip(p, "model")).data;
  const cropped = (await roundTrip(p, "mask")).data;
  assert.deepEqual(cropped.nodes[0].r, [1, 2, 3]);
  assert.deepEqual(cropped.models.get("m1").size, [4, 1, 1]);
  assert.deepEqual(
    [...cropped.models.get("m1").visibleVolume.occupied()],
    [
      [0, 0, 0, 4],
      [3, 0, 0, 255],
    ],
  );
  assert.deepEqual(
    cropped.cameras[3].target,
    local.cameras[3].target.map((n, i) => n - [0, 0, 2][i]),
  );
  assert.equal(s.doc.visibleVolume.count, 3);
  s.setSelection({ min: [0, 0, 0], max: [1, 1, 1] });
  await assert.rejects(roundTrip(p, "mask"), /нет вокселей/);
});

test("recovery drops broken model and graph, respects IMAP and stops before a truncated block", () => {
  const writer = new Writer();
  writer.chunk("SIZE", 4, 4, 1);
  writer.chunk("XYZI", 2, Uint8Array.of(0, 0, 0, 4, 0, 0, 0, 5));
  writer.chunk("SIZE", 2, 1, 1);
  writer.chunk("XYZI", 1, Uint8Array.of(1, 0, 0, 2));
  writer.chunk("nSHP", 99);
  const rgba = new Uint8Array(1024);
  rgba.set([105, 45, 240, 255], 4);
  writer.chunk("RGBA", rgba);
  const imap = Uint8Array.from({ length: 256 }, (_, i) => i + 1);
  [imap[0], imap[1]] = [2, 1];
  writer.chunk("IMAP", imap);
  writer.chunk("NOTE", 1, "truncated");
  const bytes = writer.finish();
  assert.throws(() => decodeSceneVox(bytes));
  assert.equal(extractComponents(bytes).bundle.palette[1], "#692df0");
  const { data, warnings } = recoverComponents(bytes.subarray(0, bytes.length - 1));
  assert.equal(data.palette[1], 0x692df0);
  assert.equal(data.models.size, 1);
  assert.equal(data.models.get("m1").visibleVolume.get(1, 0, 0), 1);
  assert.match(warnings.join(" "), /MAIN/);
  assert.match(warnings.join(" "), /пропущено повреждённых моделей/i);
  assert.match(warnings.join(" "), /остановлено/);
  const broken = new Writer();
  broken.chunk("SIZE", 257, 1, 1);
  broken.chunk("XYZI", 0);
  assert.throws(() => recoverComponents(broken.finish()), /Нет целых/);
  broken.chunk("RGBA", rgba);
  assert.equal(recoverComponents(broken.finish()).bundle.palette[2], "#692df0");
});

test("workspace recovery retains complete layers including locks and ignores corrupt graph and settings", async () => {
  const data = scene(),
    doc = data.models.get("m1");
  doc.layers.push({ ...layer("hidden", doc.visibleVolume.clone()), locked: true, visible: false });
  const input = JSON.parse(new TextDecoder().decode(encodeWorkspace(data)));
  input.models[0].layers.unshift({ ...input.models[0].layers[0], cells: [[10, 0, 0, 1]] });
  input.models[1].layers[0].cells.push([0, 0, 0, 33]);
  input.nodes = null;
  input.palette = [];
  const result = recoverComponents(encode(input));
  assert.equal(result.data.models.size, 2);
  assert.deepEqual(result.data.palette, defaultPalette());
  assert.match(result.warnings.join(" "), /слоёв · 2/);
  assert.deepEqual(result.data.materials, {});
  const packed = await packScene(result.data);
  const restored = new Project(await unpackScene(packed.data));
  const model = restored.active.doc;
  assert.equal(model.layers.length, 2);
  assert.equal(model.layers[1].visible, false);
  assert.equal(model.layers[1].locked, true);
  assert.equal(model.layers[1].volume.count, 3);
  assert.notDeepEqual(restored.graph.items[0].box, restored.graph.items[1].box);
  assert.throws(() => recoverComponents(encode({ format: "voxelbox", version: 2 })));
});

test("interrupted workspace keeps only finished records and never treats a string as a model", () => {
  const data = scene();
  data.models.get("m1").layers[0].name = 'even \"}]} in a name remains text';
  data.models.get("m2").layers[0].name = 'ignored }], \"models\":[{}] Я';
  const full = Buffer.from(encodeWorkspace(data));
  const stop = full.indexOf("Я");
  assert.ok(stop > 0);
  const partial = full.subarray(0, stop + 1);
  const { data: copy, warnings } = recoverComponents(partial);
  assert.deepEqual(copy.palette, data.palette);
  assert.equal(copy.models.size, 1);
  assert.equal(copy.models.get("m1").visibleVolume.count, 3);
  assert.match(warnings.join(" "), /завершённые записи/);
  assert.throws(() => extractComponents(partial));
  assert.throws(() =>
    recoverComponents(Buffer.from('{"format":"voxelbox","version":2,"models":[{"layers":[')),
  );
});

test("dense transfer yields during packing and hydration, independent of live data", async () => {
  const v = new VoxelVolume([128, 128, 20]);
  for (let z = 0; z < 20; z++)
    for (let x = 0; x < 128; x++) for (let y = 0; y < 128; y++) v.set(x, y, z, 1 + z);
  const data = initialData(new VoxelDocument(v));
  let ticks = 0;
  const checkpoint = () => ticks++;
  const packed = await packScene(data, { checkpoint });
  const copy = await unpackScene(packed.data, checkpoint);
  assert.ok(ticks >= 10);
  assert.equal(copy.models.get("m1").visibleVolume.get(127, 127, 19), 20);
  assert.equal(copy.models.get("m1").visibleVolume.count, 128 * 128 * 20);
  assert.equal(packed.transfer[0].byteLength, 128 * 128 * 20);
});

const reference = process.env.VOXELBOX_REFERENCE_09972;
if (reference && existsSync(reference + "/shader"))
  test("external shader argument metadata round-trips without code", () => {
    const root = reference + "/shader/";
    const files = readdirSync(root).filter((name) => name.endsWith(".txt"));
    const shaderPresets = files.map((name) => {
      const fields = shaderArguments(readFileSync(root + name, "utf8"));
      return {
        name,
        labels: fields.map((f) => f.label),
        values: fields.map((f) => f.value),
        iterations: 64,
      };
    });
    assert.equal(shaderPresets.length, 7);
    assert.ok(shaderPresets.some((p) => p.labels.length > 1));
    const output = encodeComponents({ shaderPresets }, ["shaderPresets"]);
    assert.deepEqual(readSettings(JSON.parse(output)), { shaderPresets });
    assert.ok(!output.includes("float map"));
  });

if (reference)
  test("external VOX recovery and component extraction preserve all indexed geometry and settings", () => {
    const root = reference + "/vox/";
    const files = readdirSync(root, { recursive: true }).filter((f) => /\.vox$/i.test(f));
    let count = 0,
      models = 0;
    for (const file of files) {
      const bytes = readFileSync(root + file);
      const { data } = decodeSceneVox(bytes);
      const recovered = recoverComponents(bytes).data;
      assert.deepEqual(recovered.palette, data.palette);
      assert.equal(recovered.models.size, data.models.size);
      for (const [id, model] of data.models) {
        const copy = recovered.models.get(id);
        assert.deepEqual(copy.size, model.size);
        assert.equal(copy.visibleVolume.count, model.visibleVolume.count);
        model.visibleVolume.forEach((x, y, z, i) => assert.equal(copy.visibleVolume.get(x, y, z), i));
        count += model.visibleVolume.count;
        models++;
      }
      const { bundle } = extractComponents(bytes);
      assert.deepEqual(bundle, collectComponents(data, Object.keys(bundle)));
    }
    assert.deepEqual([files.length, models, count], [15, 44, 648267]);
  });
