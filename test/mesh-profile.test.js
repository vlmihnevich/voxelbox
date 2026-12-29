import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { VoxelVolume } from "../src/model/volume.ts";
import { encodeMeshProfile } from "../src/io/mesh-write.ts";
import { meshDefaults } from "../src/io/mesh-profile.ts";
import { decodeSceneVox } from "../src/io/vox-scene.ts";
import { colorTriangles } from "../src/io/mesh-color-mc.ts";

const round = (n) => Math.round(n * 1e6) / 1e6 || 0;
const diff = (p, q) => p.map((n, i) => n - q[i]);
const cross = ([a, b, c], [u, v, w]) => [b * w - c * v, c * u - a * w, a * v - b * u];
const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const normal = (a, b, c) => cross(diff(b, a), diff(c, a));
const palette = new Uint32Array(256);
palette[1] = 0x3478ef;
palette[255] = 0x123456;

function obj(text, cw = false) {
  const points = [],
    normals = [],
    uv = [],
    faces = [];
  for (const row of text.trim().split(/\r?\n/)) {
    const [op, ...fields] = row.trim().split(/\s+/);
    if (op === "v") points.push(fields.map(Number).map(round));
    if (op === "vn") normals.push(fields.map(Number));
    if (op === "vt") uv.push(fields.map(Number));
    if (op !== "f") continue;
    assert.equal(fields.length, 3);
    const refs = fields.map((token) => token.split("/").map(Number));
    const vertices = refs.map(([v, t, n]) => {
      assert.deepEqual([t, n], refs[0].slice(1));
      return points[v - 1];
    });
    const [u, v] = uv[refs[0][1] - 1],
      direction = normals[refs[0][2] - 1];
    assert.equal(v, 0.5);
    assert.ok(u > 0 && u < 1 && Math.abs(((u * 256) % 1) - 0.5) < 0.0002);
    const value = normal(...vertices);
    assert.ok(dot(value, direction) * (cw ? -1 : 1) > 0);
    assert.ok(Math.hypot(...cross(value, direction)) < 1e-9);
    faces.push(vertices.map((p) => [...p, Math.floor(u * 256) + 1, ...direction]));
  }
  return { points, faces };
}

function ply(text) {
  const [header, body] = text.trim().split(/end_header\s+/);
  assert.match(header, /^ply\r?\nformat ascii 1.0/);
  const count = Number(header.match(/element vertex (\d+)/)[1]);
  const lines = body.split(/\r?\n/).map((row) => row.trim().split(/\s+/).map(Number));
  const points = lines.slice(0, count);
  for (const p of points) assert.equal(p.length, 6);
  const faces = lines.slice(count).map(([n, ...ids]) => {
    assert.equal(ids.length, n);
    return ids.map((id) => points[id]);
  });
  assert.equal(faces.length, Number(header.match(/element face (\d+)/)?.[1] ?? 0));
  if (!faces.length) assert.doesNotMatch(header, /element face/);
  return { points, faces };
}

// Independent of element order, but every face retains winding, position,
// texture slot or RGB. Rotations of a polygon are the same oriented face.
function canonical({ points, faces }) {
  const loop = (vertices) =>
    vertices.map((_, i) => vertices.slice(i).concat(vertices.slice(0, i)).join(" ")).sort()[0];
  return { points: points.map((p) => p.join(" ")).sort(), faces: faces.map(loop).sort() };
}

async function write(kind, volume, opts) {
  const { data } = await encodeMeshProfile(kind, volume, palette, opts);
  return kind === "obj" ? obj(await data.text(), opts?.cw) : ply(await data.text());
}

test("profile defaults, arbitrary origins, proper Y-up rotation, winding and scale", async () => {
  const volume = new VoxelVolume([5, 6, 7]);
  volume.set(1, 2, 3, 255);
  assert.deepEqual((await write("xyz", volume)).points, [[-1, -1, 3, 18, 52, 86]]);
  assert.deepEqual(
    (await write("xyz", volume, { scale: 2, origin: [1, 2, -3], axis: "XZ-Y", offset: [1, 0.5, 0.25] }))
      .points,
    [[6, 0.5, -9, 18, 52, 86]],
  );
  const settings = meshDefaults("xyz");
  settings.offset[0] = 1;
  assert.deepEqual(meshDefaults("xyz").offset, [0, 0, 0]);
  for (const kind of ["obj", "ply", "cubes", "mc"])
    for (const cw of [false, true]) {
      const { points, faces } = await write(kind, volume, {
        axis: "XZ-Y",
        cw,
        scale: 2,
        origin: [-1, -2, -3],
        margin: 0.2,
      });
      const size = { obj: [24, 12], ply: [24, 6], cubes: [8, 6], mc: [24, 8] }[kind];
      assert.deepEqual([points.length, faces.length], size);
      const center = [1, 1, -1];
      for (const face of faces) {
        const [a, b, c] = face.map((p) => p.slice(0, 3));
        assert.ok(dot(normal(a, b, c), diff(a, center)) * (cw ? -1 : 1) > 0);
        if (kind === "obj") assert.equal(face[0][3], 255);
        else for (const p of face) assert.deepEqual(p.slice(3), [18, 52, 86]);
      }
      if (kind === "cubes") assert.deepEqual(points[0].slice(0, 3), [0.2, 0.2, -0.2]);
    }
  const { data } = await encodeMeshProfile("obj", volume, palette);
  assert.match(await data.text(), /^# Voxelbox axis=XZ-Y scale=0\.1\n/);
  assert.deepEqual([...volume.occupied()], [[1, 2, 3, 255]]);
});

test("OBJ merges across tiles, respects palette seams and omits buried faces", async () => {
  const volume = new VoxelVolume([17, 1, 1]);
  for (let x = 0; x < 17; x++) volume.set(x, 0, 0, 1);
  assert.equal((await write("obj", volume)).faces.length, 12);
  assert.equal((await write("obj", volume, { merge: false })).faces.length, 140);
  assert.equal((await write("ply", volume)).faces.length, 70);
  volume.set(16, 0, 0, 255);
  assert.equal((await write("obj", volume)).faces.length, 20);
  assert.equal((await write("cubes", volume)).faces.length, 102);
});

test("all 255 nonempty MC cell masks are closed, outward and nondegenerate at color boundaries", () => {
  for (let mask = 1; mask <= 255; mask++) {
    const volume = new VoxelVolume([2, 2, 2]);
    for (let i = 0; i < 8; i++) if (mask & (1 << i)) volume.set(i & 1, (i >> 1) & 1, i >> 2, i + 1);
    const edges = new Map();
    let signed = 0;
    colorTriangles(volume, (a, b, c, color) => {
      assert.ok(mask & (1 << (color - 1)));
      const n = normal(a, b, c);
      assert.ok(Math.hypot(...n) > 0);
      signed += dot(n, a);
      for (const [p, q] of [
        [a, b],
        [b, c],
        [c, a],
      ]) {
        const key = [String(p), String(q)].sort().join("|");
        edges.set(key, (edges.get(key) ?? 0) + (String(p) < String(q) ? 1 : -1));
      }
    });
    assert.ok(signed > 0);
    assert.ok(
      [...edges.values()].every((n) => n === 0),
      "mask " + mask,
    );
  }
});

test("invalid options and empty meshes are refused before download", async () => {
  const v = new VoxelVolume([1, 1, 1]);
  await assert.rejects(encodeMeshProfile("obj", v, palette));
  v.set(0, 0, 0, 1);
  await assert.rejects(encodeMeshProfile("__proto__", v, palette));
  for (const opts of [
    { scale: 0 },
    { scale: Infinity },
    { axis: "YXZ" },
    { offset: [0, 0, 1.1] },
    { origin: [1, 2, NaN] },
    { margin: -0.1 },
    { cw: "1" },
    { merge: 1 },
  ])
    await assert.rejects(encodeMeshProfile("obj", v, palette, opts));
});

const controls = process.env.VOXELBOX_CONTROL_DIR;
for (const name of ["Unit", "Duo"])
  test(
    "Win64 control " + name + " matches oriented faces, materials and colors",
    { skip: !controls },
    async () => {
      const read = (file, format = "utf8") => readFile(join(controls, file), format);
      const { data } = decodeSceneVox(await read(name + ".vox", null));
      const volume = data.models.get("m1").visibleVolume;
      for (const [kind, suffix] of [
        ["ply", "ply"],
        ["cubes", "cube"],
        ["xyz", "pcl"],
        ["mc", "mc"],
        ["obj", "obj"],
      ]) {
        const result = await encodeMeshProfile(kind, volume, data.palette);
        const text = await result.data.text();
        if (kind === "obj") {
          const base = name === "Unit" ? "SampleUnit" : "Duo-obj";
          assert.match(text, /mtllib model.mtl\nusemtl palette/);
          const material = (await read(base + ".mtl"))
            .replace(/\r/g, "")
            .replace(/^#.*\n/, "")
            .trim()
            .replace(base + ".png", "model.png");
          assert.equal((await result.materials.text()).trim(), material);
          assert.deepEqual(canonical(obj(text)), canonical(obj(await read(base + ".obj"))), kind);
        } else
          assert.deepEqual(
            canonical(ply(text)),
            canonical(ply(await read(name + "-" + suffix + ".ply"))),
            kind,
          );
      }
    },
  );
