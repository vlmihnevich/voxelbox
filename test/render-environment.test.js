import test from "node:test";
import assert from "node:assert/strict";
import { VoxelDocument } from "../src/model/document.ts";
import { Project } from "../src/scene/project.ts";
import { initialData } from "../src/scene/graph.ts";
import { encodeWorkspace, decodeWorkspace, encodeProject, decodeProject } from "../src/io/project.ts";
import {
  materialFromVox,
  materialToVox,
  settingsFromVox,
  settingsToVox,
  validateEnvironment,
  emissionEnergy,
} from "../src/model/materials.ts";
import { materialTable } from "../src/render/scene.ts";
import { decodeEnvironment, environmentChange } from "../src/render/environment.ts";

function sample(name = "studio.hdr", width = 8, height = 2) {
  const header = new TextEncoder().encode(
    "#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y " + height + " +X " + width + "\n",
  );
  const row = [2, 2, 0, 8, 132, 128, 132, 0, 132, 0, 132, 128, 136, 0, 136, 129];
  return { name, bytes: Uint8Array.from([...header, ...row, ...row]) };
}

test("Radiance scanlines are validated before allocation, including corrupt paths and run lengths", () => {
  const source = sample();
  assert.equal(validateEnvironment(source), source);
  const decoded = decodeEnvironment(source);
  assert.equal(decoded.width, 8);
  assert.equal(decoded.height, 2);
  assert.equal(decoded.data.length, 64);
  assert.equal(decoded.data[0], decoded.data[17]);
  assert.equal(decoded.data[1], 0);
  assert.equal(decoded.data[16], 0);
  assert.ok(decoded.data[0] > 0);
  for (const name of [
    "",
    "../local.hdr",
    "C:\\images\\local.hdr",
    "http://example.org/sky.hdr",
    "bad\nhdr",
  ])
    assert.throws(() => validateEnvironment({ ...source, name }), /имя/);
  for (const n of [1, 5, 10, source.bytes.length - 1])
    assert.throws(() => decodeEnvironment({ ...source, bytes: source.bytes.slice(0, n) }), /HDR/);
  for (const bad of [0, 137, 255]) {
    const malformed = sample();
    malformed.bytes[malformed.bytes.length - 12] = bad;
    assert.throws(() => validateEnvironment(malformed), /строки/);
  }
  assert.throws(() => validateEnvironment(sample("huge.hdr", 8192, 4096)), /Размер/);
  const malformed = sample();
  malformed.bytes = Uint8Array.from([...malformed.bytes, 0]);
  assert.throws(() => validateEnvironment(malformed), /строки/);
});

test("environment is a shared reversible project resource and carries original bytes only", () => {
  const doc = new VoxelDocument();
  const project = new Project(initialData(doc));
  const one = sample(),
    two = sample("blue.hdr");
  const s = project.session;
  s.execute(environmentChange(s.doc, one));
  assert.equal(project.doc.environment, one);
  assert.equal(environmentChange(project.doc, sample()), null);
  assert.equal(s.undoStack.length, 1);
  project.execute(environmentChange(project.doc, two));
  assert.equal(s.doc.environment, two);
  s.undo();
  assert.equal(project.doc.environment, one);
  const encoded = encodeWorkspace(project.doc.snapshot());
  const parsed = JSON.parse(new TextDecoder().decode(encoded));
  assert.deepEqual(Object.keys(parsed.environment).sort(), ["data", "name"]);
  assert.deepEqual(parsed.environment.data, Buffer.from(one.bytes).toString("base64"));
  assert.ok(!JSON.stringify(parsed.models).includes("environment"));
  const reopened = new Project(decodeWorkspace(encoded).data);
  assert.deepEqual(reopened.doc.environment, one);
  assert.equal(reopened.session.doc.environment, reopened.doc.environment);
  assert.deepEqual(decodeProject(encodeProject(doc)).environment, one);
  project.redo();
  assert.equal(s.doc.environment, two);
  project.doc.render = { environmentPower: 1.7, environmentRotation: 92 };
  s.execute(environmentChange(s.doc, null, true));
  assert.equal(project.doc.environment, null);
  assert.deepEqual(project.doc.render, {});
  project.undo();
  assert.equal(project.doc.environment, two);
  assert.deepEqual(s.doc.render, { environmentPower: 1.7, environmentRotation: 92 });
  const broken = { ...parsed, environment: { ...parsed.environment, data: "AA==" } };
  assert.throws(() => decodeWorkspace(new TextEncoder().encode(JSON.stringify(broken))), /HDR/);
  delete parsed.environment;
  assert.equal(
    decodeWorkspace(new TextEncoder().encode(JSON.stringify(parsed))).data.environment,
    null,
  );
});

test("independent emission, source exponent and specular depth survive VOX and reach the GPU table", () => {
  const doc = new VoxelDocument();
  doc.materials[1] = { type: "emit", emission: 0.014, flux: 4, ldr: 0.2 };
  doc.materials[2] = { type: "emit", emission: 140 };
  doc.materials[3] = { type: "emit", emission: 0.014, flux: 3 };
  const table = materialTable(doc);
  assert.equal(table[7], 140);
  assert.equal(table[11], 140);
  assert.equal(table[15], 14);
  for (const m of Object.values(doc.materials)) {
    const copy = materialFromVox(materialToVox(m));
    assert.deepEqual(copy, m);
    assert.equal(emissionEnergy(copy), emissionEnergy(m));
  }
  const fields = {
    bounces: 19,
    specularDepth: 3,
    diffuseDepth: 2,
    scatterDepth: 1,
    environmentRotation: 270,
    environmentPower: 3,
    skyPower: 0.43,
  };
  const dicts = settingsToVox(fields);
  assert.equal(dicts.find((d) => d._type === "_bounce")._specular, "3");
  assert.deepEqual(settingsFromVox(dicts), fields);
});

test("one transparent material retains its individual medium and inactive source settings", () => {
  const doc = new VoxelDocument();
  doc.palette[1] = doc.palette[2] = 0xccaa88;
  doc.materials[1] = {
    type: "glass",
    transmission: 0.9,
    ior: 1.33,
    density: 0.4,
    medium: "emit",
    emission: 0.3,
    flux: 2,
  };
  doc.materials[2] = { type: "metal", metalness: 0.7, roughness: 0.35 };
  const before = materialTable(doc);
  assert.equal(before[7], 30);
  assert.equal(before[11], 0);
  assert.ok(before[(256 + 1) * 4 + 2] > 0.89);
  assert.equal(before[(256 + 2) * 4 + 2], 0);
  doc.materials[1].medium = "absorb";
  const after = materialTable(decodeProject(encodeProject(doc)));
  assert.equal(after[7], 0);
  assert.equal(after[11], 0);
  assert.deepEqual(after.slice(258 * 4, 259 * 4), before.slice(258 * 4, 259 * 4));
});
