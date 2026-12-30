import { test } from "node:test";
import assert from "node:assert/strict";
import { names, setNames, translateNames, withSourceNames } from "../src/model/names.ts";
import { VoxelDocument } from "../src/model/document.ts";
import { EditorSession } from "../src/editor/session.ts";
import { Project } from "../src/scene/project.ts";
import { translator } from "../src/ui/i18n/messages.ts";
import { languages } from "../src/ui/i18n/locale.ts";

test("new layers, groups and copies are named in the active language and stay project data", async (t) => {
  const source = names();
  t.after(() => setNames(source));
  const russian = /[а-яё]/i;
  for (const lang of Object.keys(languages)) {
    if (lang === "ru") continue;
    const { default: catalog } = await import("../src/ui/i18n/" + lang + ".ts");
    translateNames(translator(catalog));
    for (const [key, value] of Object.entries(names())) {
      assert.ok(value.trim() && !russian.test(value), lang + " / " + key);
      assert.equal(
        /^ [·—] \S/.test(value),
        /^(copy|layerCopy|link|result)$/.test(key),
        lang + " / " + key,
      );
    }
  }
  const { default: english } = await import("../src/ui/i18n/en.ts");
  translateNames(translator(english));
  const session = new EditorSession(new VoxelDocument());
  session.addLayer();
  session.addLayer(true);
  assert.deepEqual(
    session.doc.layers.map((l) => l.name),
    ["Layer 1", "Layer 2", "Layer 2 — copy"],
  );
  const project = new Project(new VoxelDocument(), "Маяк");
  assert.equal(project.state.layers[0].name, "Layer 1");
  // Only the suffix is ours. The rest is the user's name.
  setNames(source);
  assert.equal(project.state.layers[0].name, "Layer 1");
  assert.equal(new VoxelDocument().layers[0].name, "Слой 1");
  translateNames(translator(english));
  assert.equal(
    withSourceNames(() => new VoxelDocument().layers[0].name),
    "Слой 1",
  );
  assert.equal(new VoxelDocument().layers[0].name, "Layer 1");
});
