import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { posix } from "node:path";
import { fileURLToPath } from "node:url";

// Ask Node's ESM parser for static dependencies, including side-effect imports
// and re-exports. Strip type-only dependencies just like the browser.
const root = fileURLToPath(new URL("../src/", import.meta.url));
const imports = JSON.parse(
  execFileSync(
    process.execPath,
    [
      "--experimental-vm-modules",
      "--no-warnings",
      "--input-type=module",
      "-e",
      `
    import { SourceTextModule } from "node:vm";
    import { readFileSync, readdirSync } from "node:fs";
    import { transformSync } from "esbuild";
    const graph = {};
    for (const file of readdirSync(".", { recursive: true }).filter((f) => !f.endsWith(".d.ts") && (f.endsWith(".ts") || f.endsWith(".tsx")))) {
      const source=readFileSync(file,"utf8");
      const code=transformSync(source,{loader:file.endsWith(".tsx")?"tsx":"ts",jsx:"automatic",target:"es2022"}).code;
      const mod = new SourceTextModule(code, { identifier: file });
      graph[file.replaceAll("\\\\", "/")] =
        mod.moduleRequests?.map((edge) => edge.specifier) ?? mod.dependencySpecifiers;
    }
    console.log(JSON.stringify(graph));
  `,
    ],
    { cwd: root, encoding: "utf8" },
  ),
);

function edges(file, dynamic = false) {
  const paths = [...imports[file]];
  if (dynamic) {
    const text = readFileSync(posix.join(root, file), "utf8");
    for (const [, name] of text.matchAll(/\bimport\s*\(\s*["']([^"']+)["']/g)) paths.push(name);
  }
  return paths.map((id) => (id.startsWith(".") ? posix.join(posix.dirname(file), id) : id));
}
function eager(entry) {
  const loaded = new Set();
  function visit(file) {
    if (loaded.has(file)) return;
    loaded.add(file);
    if (Object.hasOwn(imports, file)) edges(file).forEach(visit);
  }
  visit(entry);
  return loaded;
}

test("local module imports resolve without cycles, including worker and lazy entry points", () => {
  const done = new Set(),
    active = new Set();
  function walk(file, parents = []) {
    if (done.has(file)) return;
    assert.ok(!active.has(file), "Circular dependency: " + [...parents, file].join(" → "));
    active.add(file);
    for (const dep of edges(file)) {
      if (
        dep.startsWith("../node_modules/") ||
        !dep.match(/^(?:ui|view|editor|io|model|scene|render)\//)
      )
        continue;
      assert.ok(Object.hasOwn(imports, dep), file + " imports a missing module " + dep);
      walk(dep, parents.concat(file));
    }
    active.delete(file);
    done.add(file);
  }
  for (const file of Object.keys(imports)) walk(file);
});

test("model, editor and scene dependencies flow towards the model without DOM or Three.js", () => {
  const allowed = {
    model: ["model"],
    editor: ["editor", "model"],
    scene: ["scene", "editor", "model"],
  };
  for (const file of Object.keys(imports)) {
    const group = file.split("/")[0];
    if (!Object.hasOwn(allowed, group)) continue;
    const source = readFileSync(posix.join(root, file), "utf8").replace(/^\s*\/\/.*$/gm, "");
    assert.doesNotMatch(source, /(?<![\w/])(?:window|document)\s*\.\s*[A-Za-z_$]/, file);
    for (const dep of edges(file, true))
      assert.ok(allowed[group].includes(dep.split("/")[0]), file + " → " + dep);
  }
});

test("the editor entry cannot eagerly load path tracing, worker entry points or heavy import pipelines", () => {
  const loaded = eager("app.ts");
  assert.ok(loaded.has("ui/camera-keys.ts"));
  assert.ok(loaded.has("view/camera-transition.ts"));
  assert.ok(loaded.has("view/viewport.ts"));
  assert.ok(loaded.has("editor/session.ts"));
  for (const file of loaded) {
    assert.ok(!file.startsWith("render/") && file !== "ui/render.ts", "Early trace dependency " + file);
    assert.ok(!file.startsWith("oidn-webgpu"), "Early filter dependency " + file);
    assert.ok(
      !file.endsWith(".tsx") && !/^(?:react|@radix-ui)/.test(file),
      "Early preference UI import " + file,
    );
    assert.ok(!/-worker\.[jt]s$/.test(file), "Worker entry loaded on UI thread " + file);
    assert.doesNotMatch(
      file,
      /^io\/(mesh-read|mesh-voxelize|mesh-isosurface|volume-formats|image-sprites)\.[jt]s$/,
    );
  }
  assert.ok(edges("app.ts", true).includes("ui/render.ts"), "Render mode needs a lazy entry point");
  assert.ok(eager("ui/render.ts").has("render/progressive.ts"));
});

test("file codecs do not depend on UI, raster viewport or path tracing", () => {
  for (const entry of ["io/project.ts", "io/vox.ts", "io/vox-scene.ts", "io/mesh-worker.ts"])
    for (const file of eager(entry)) assert.doesNotMatch(file, /^(ui|view|render)\//);
  // Surface extraction is shared by mesh export and raster drawing.
  for (const file of eager("view/surface.ts"))
    assert.ok(file === "view/surface.ts" || file.startsWith("model/"), file);
});
