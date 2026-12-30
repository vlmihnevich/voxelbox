import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { API } from "typescript/sync";
import { SyntaxKind as K } from "typescript/ast";
import english from "../src/ui/i18n/en.ts";
import { translator } from "../src/ui/i18n/messages.ts";

// Interface messages are keyed by their Russian source text. Editing a caption
// without its dictionary key would silently leave it untranslated, so read
// every string in the application code and require a complete translation.
const russian = /[а-яё]/i;
// The width label resolves through its control. Search folds these two letters.
const exceptions = new Set(["Ш", "е", "ё"]);
const root = fileURLToPath(new URL("../src/", import.meta.url));
const textual = new Set([
  K.StringLiteral,
  K.NoSubstitutionTemplateLiteral,
  K.TemplateHead,
  K.TemplateMiddle,
  K.TemplateTail,
  K.JsxText,
]);

test("every Russian string in the application code has a translation", () => {
  const t = translator(english);
  const files = readdirSync(root, { recursive: true }).filter(
    (name) => /\.tsx?$/.test(name) && !/^ui[\\/]i18n[\\/]/.test(name),
  );
  const missing = [];
  let checked = 0;
  const api = new API({ cwd: resolve(root, "..") });
  try {
    const first = resolve(root, files[0]);
    const project = api.createSnapshot({ openFiles: [first] }).getDefaultProjectForFile(first);
    for (const name of files) {
      const file = project.program.getSourceFile(resolve(root, name));
      assert.ok(file, name);
      const visit = (node) => {
        if (textual.has(node.kind)) {
          const text = node.text.trim().replace(/\s+/g, " ");
          if (russian.test(text) && !exceptions.has(text)) {
            checked++;
            const line = file.text.slice(0, node.end).split("\n").length;
            if (russian.test(t(text))) missing.push(name + ":" + line + " · " + text + " → " + t(text));
          }
        }
        node.forEachChild(visit);
      };
      visit(file);
    }
  } finally {
    api.close();
  }
  assert.ok(checked > 1000, "The scan must find the interface strings");
  assert.deepEqual(missing, []);
});
