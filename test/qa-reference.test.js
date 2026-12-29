import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { decodeSceneVox } from "../src/io/vox-scene.ts";
import { decodeWorkspace, encodeWorkspace } from "../src/io/project.ts";
import { Project } from "../src/scene/project.ts";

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
      const { data } = decodeSceneVox(readFileSync(join(dir, name)));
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
      models += data.models.size;
      for (const [id, doc] of data.models) {
        const v = after.models.get(id).visibleVolume;
        assert.deepEqual(v.size, doc.size, name + " · " + id);
        assert.equal(v.count, doc.visibleVolume.count, name + " · " + id);
        doc.visibleVolume.forEach((x, y, z, index) => assert.equal(v.get(x, y, z), index));
        cells += v.count;
      }
    }
    t.diagnostic(`${files.length} files, ${models} models, ${cells} cells`);
    assert.equal(models, 44);
    assert.equal(cells, 648267);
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
