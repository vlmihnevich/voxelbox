import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { decodeSceneVox, encodeSceneVox } from "../src/io/vox-scene.ts";
import { blocks } from "../src/io/vox-binary.ts";
import { decodeWorkspace, encodeWorkspace } from "../src/io/project.ts";
import { Project } from "../src/scene/project.ts";
import { observe } from "./reference/observed.mjs";

// Check the physical records independently of the number of placements
// and keys. room.vox stores the original indices in a 256-byte IMAP.
function verifyGeometry(bytes, data, name) {
  const { points, sizes, shapes } = observe(bytes);
  const map = [...blocks(bytes)].find(([tag]) => tag === "IMAP")?.[1].data;
  if (map) assert.equal(map.length, 256);
  assert.equal(points.length, data.models.size, name);
  points.forEach((cells, i) => {
    const volume = data.models.get("m" + (i + 1)).visibleVolume;
    assert.deepEqual(sizes[i], volume.size, name);
    assert.equal(cells.length, volume.count, name);
    for (const [x, y, z, raw] of cells) {
      const index = volume.get(x, y, z);
      assert.equal(map ? map[index - 1] : index, raw, name);
    }
  });
  return shapes.map(({ id, keys, attributes }) => ({ id, keys, loop: attributes._loop }));
}

// Optional acceptance run on a local, unmodified reference distribution.
// The repository contains no third-party models or application resources.
const root = process.env.VOXELBOX_REFERENCE_09972;
if (root)
  test("0.99.7.2 example projects preserve decoded scene data through .vbox", (t) => {
    const dir = join(root, "vox");
    const files = readdirSync(dir, { recursive: true })
      .filter((name) => name.endsWith(".vox"))
      .sort();
    assert.equal(files.length, 15);
    let models = 0,
      cells = 0;
    for (const name of files) {
      const bytes = readFileSync(join(dir, name));
      const { data } = decodeSceneVox(bytes);
      const tracks = verifyGeometry(bytes, data, name);
      const project = new Project(data);
      const saved = encodeWorkspace(project.doc.snapshot());
      const after = decodeWorkspace(saved).data;
      for (const field of [
        "palette",
        "layers",
        "nodes",
        "timeline",
        "notes",
        "cameras",
        "render",
        "materials",
      ])
        assert.deepEqual(after[field], data[field], name + " · " + field);
      assert.equal(after.models.size, data.models.size, name);
      const exported = encodeSceneVox(after);
      assert.deepEqual(verifyGeometry(exported, after, name), tracks, name);
      const reopened = decodeSceneVox(exported).data;
      for (const field of ["nodes", "timeline", "layers", "palette", "notes"])
        assert.deepEqual(reopened[field], data[field], name + " · VOX · " + field);
      assert.equal(reopened.models.size, data.models.size, name);
      models += data.models.size;
      for (const [id, doc] of data.models) {
        const v = after.models.get(id).visibleVolume;
        assert.deepEqual(v.size, doc.size, name + " · " + id);
        assert.equal(v.count, doc.visibleVolume.count, name + " · " + id);
        doc.visibleVolume.forEach((x, y, z, index) => assert.equal(v.get(x, y, z), index));
        assert.ok(v.sameCells(reopened.models.get(id).visibleVolume), name + " · VOX · " + id);
        cells += v.count;
      }
    }
    t.diagnostic(`${files.length} files, ${models} models, ${cells} cells`);
    assert.equal(models, 44);
    assert.equal(cells, 648267);
  });

if (root)
  test("Gomez keeps 24 editable keys in 12 XYZI records until the first change", () => {
    const { data } = decodeSceneVox(readFileSync(join(root, "vox", "anim", "Gomez.vox")));
    const p = new Project(decodeWorkspace(encodeWorkspace(data)).data);
    const before = p.state;
    const source = encodeSceneVox(p.doc.snapshot());
    assert.equal(before.models.size, 12);
    assert.equal(p.active.node.shapes.length, 24);
    for (let frame = 0; frame < 24; frame++) {
      p.setFrame(frame);
      assert.equal(p.heldFrame, false);
      const original = p.active.doc;
      const [x, y, z, color] = original.visibleVolume.occupied().next().value;
      assert.equal(p.session.write([[x, y, z, color]]), false);
      assert.equal(p.state, before);
      assert.ok(p.session.write([[x, y, z, 0]]));
      assert.equal(p.active.doc.visibleVolume.get(x, y, z), 0);
      assert.equal(p.state.models.size, 13);
      const exported = encodeSceneVox(p.doc.snapshot());
      const { models, shapes } = observe(exported);
      assert.equal(models.length, 13);
      assert.equal(shapes[0].keys.length, 24);
      assert.equal(shapes[0].keys[frame].model, 12);
      p.setFrame(23 - frame);
      assert.equal(p.active.doc, original);
      assert.equal(p.active.doc.visibleVolume.get(x, y, z), color);
      assert.ok(p.undo());
      assert.equal(p.state, before);
      assert.deepEqual(encodeSceneVox(p.doc.snapshot()), source);
      assert.ok(p.redo());
      assert.deepEqual(encodeSceneVox(p.doc.snapshot()), exported);
      assert.ok(p.undo());
    }
  });

if (root)
  test("0.99.7.2 panel settings and command verbs are covered by the F1 catalogue", async (t) => {
    const { commands, commandOptions } = await import("../src/ui/console-commands.ts");
    const config = join(root, "config");
    const dir = join(config, "ui");
    const files = readdirSync(dir).filter((f) => f.endsWith(".ui"));
    const names = new Set(),
      fields = [];
    const active = (file) => readFileSync(file, "utf8").replace(/\/\/.*$/gm, "");
    function collect(text, pattern) {
      for (const match of text.matchAll(pattern))
        for (const part of match[1].split("|")) {
          const first = part.trim().split(/\s+/)[0];
          if (first) names.add(first);
        }
    }
    let withBindings = 0;
    for (const file of files) {
      const text = active(join(dir, file)),
        start = fields.length;
      for (const match of text.matchAll(/bind\s*=\s*\[\[([^\]]+)/g))
        for (const value of match[1].matchAll(/=\s*'([^']+)'/g)) fields.push(value[1]);
      if (start !== fields.length) withBindings++;
      collect(text, /on(?:Click\d*|Enter|Resize)\s*=\s*'([^']+)'/g);
    }
    // Movement identifiers preceding "global" are input states, not commands.
    collect(active(join(config, "hotkey.txt")).split(/global\s*:/)[1], /^\s*'([^']+)'\s*:\s*\{/gm);
    const unique = new Set(fields);
    assert.deepEqual(
      [files.length, withBindings, fields.length, unique.size, names.size],
      [19, 16, 226, 192, 108],
    );
    assert.equal(commandOptions.set.length, new Set(commandOptions.set).size);
    assert.deepEqual(
      [...unique].filter((key) => !commandOptions.set.includes(key)),
      [],
    );
    assert.deepEqual(
      [...names].filter((key) => !Object.hasOwn(commands, key)),
      [],
    );
    t.diagnostic("Configuration coverage only. Interactive tests verify behaviour separately.");
  });
