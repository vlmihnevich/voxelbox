import { manualPlugin } from "./manual.mjs";
import { build, transform } from "esbuild";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, relative, resolve, sep } from "node:path";
import { eventsFrom, replay } from "../parity/ledger.js";
import { writeGallery } from "./gesture-gallery.mjs";
import { projectPairs } from "../test/reference/paired-report.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
process.chdir(root);
const read = (path) => readFile(path, "utf8");
const save = (name, data) => writeFile("out/" + name, data);
const safe = (value) => JSON.stringify(value).replaceAll("<", "\\u003c");
const base = {
  bundle: true,
  format: "esm",
  target: "es2022",
  write: false,
  platform: "browser",
  minify: true,
  legalComments: "inline",
  charset: "utf8",
};
await mkdir("out", { recursive: true });

// An offline build has no server or external requests. Keep heavy modules and
// workers separate so they are parsed and executed only on first use.
const assets = new Map();
const sources = new Set(["src/start.ts"]);
const plugin = {
  name: "voxelbox-offline",
  setup(builder) {
    builder.onLoad({ filter: /\.ts$/ }, async ({ path }) => {
      if (!path.startsWith(resolve("src") + sep)) return;
      const key = (part) => {
        const name = relative(root, resolve(dirname(path), part))
          .split(sep)
          .join("/");
        if (name.startsWith("..")) throw Error("Asset outside the project");
        sources.add(name);
        return "globalThis.voxelboxResource(" + JSON.stringify(name) + ")";
      };
      // Type queries such as typeof import("./panel.ts") are not runtime
      // assets. Erase them before discovering worker URLs and lazy imports.
      const { code } = await transform(await read(path), {
        sourcefile: path,
        loader: "ts",
        target: base.target,
        format: "esm",
      });
      const contents = code
        // Unlike module workers, self-contained classic workers can bootstrap
        // from local blob URLs in browsers with opaque file origins.
        .replace(
          /new Worker\(\s*(new URL\([^)]+\))\s*,\s*\{\s*type:\s*["']module["']\s*,?\s*\}\s*,?\s*\)/g,
          "new Worker($1)",
        )
        .replace(
          /new URL\(\s*["']([^"']+)["']\s*,\s*import\.meta\.url\s*,?\s*\)/g,
          (_, s) => "new URL(" + key(s) + ")",
        )
        .replace(/\bimport\(\s*["'](\.[^"']+)["']\s*,?\s*\)/g, (_, s) => "import(" + key(s) + ")");
      return { contents, loader: "js", resolveDir: dirname(path) };
    });
  },
};
async function css(path) {
  let source = await read(path);
  // WOFF2 resources are included in the standalone edition as well.
  const resources = new Set();
  source.replace(/url\(\s*["']?([^"'()]+?\.(?:woff2|png|webp))["']?\s*\)/g, (match, url) => {
    resources.add(url);
    return match;
  });
  for (const url of resources) {
    const file = resolve(dirname(path), url);
    if (!file.startsWith(resolve("src/ui") + sep)) throw Error("Unexpected asset path " + url);
    const bytes = await readFile(file);
    const mime = url.endsWith(".woff2")
      ? "font/woff2"
      : url.endsWith(".webp")
        ? "image/webp"
        : "image/png";
    source = source.replaceAll(url, "data:" + mime + ";base64," + bytes.toString("base64"));
  }
  return (await transform(source, { loader: "css", minify: true })).code;
}
for (const name of sources) {
  if (name.endsWith(".css")) assets.set(name, await css(name));
  else if (name.endsWith(".tza")) assets.set(name, (await readFile(name)).toString("base64"));
  else {
    const result = await build({
      ...base,
      format: name.endsWith("-worker.ts") ? "iife" : "esm",
      entryPoints: [name],
      plugins: [plugin, manualPlugin(true)],
    });
    assets.set(name, result.outputFiles[0].text);
  }
}
const notices = await Promise.all(
  [
    "node_modules/three/LICENSE",
    "scripts/licenses/fflate.txt",
    "scripts/licenses/earcut.txt",
    "node_modules/oidn-webgpu/LICENSE",
    "node_modules/@petamoriken/float16/LICENSE",
    "scripts/licenses/oidn-weights.txt",
    "scripts/licenses/shadcn.txt",
    "scripts/licenses/appearance.txt",
    "node_modules/react-router/LICENSE.md",
    "node_modules/@remix-run/route-pattern/LICENSE",
    "node_modules/cookie-es/LICENSE",
    "scripts/licenses/video.txt",
    "node_modules/mediabunny/LICENSE",
    "src/ui/fonts/OFL.txt",
  ].map(read),
);
let html = await read("index.html");
const styles = await Promise.all(
  [...html.matchAll(/<link\s+rel="stylesheet"\s+href="([^"]+)"\s*\/?>/g)].map((m) => css(m[1])),
);
html = html
  .replace(/^[ \t]*<script type="importmap">[\s\S]*?<\/script>\n?/m, "")
  .replace(/^[ \t]*<link\s+rel="stylesheet"[^>]+>\n?/gm, "")
  .replace("</head>", () => "<style>" + styles.join("\n") + "</style>\n</head>")
  .replace(
    /<script type="module" src="\.\/src\/editor-entry\.ts"><\/script>/,
    () => `
    <!-- Third-party notices
${notices.join("\n").replaceAll("--", "—")}
    -->
    <script type="module">
      const data=${safe(Object.fromEntries([...assets.keys()].sort().map((name) => [name, assets.get(name)])))};
      const urls=new Map();
      globalThis.voxelboxResource=name=>{
        if(!Object.hasOwn(data,name))throw new Error("Missing resource: "+name);
        if(!urls.has(name)){
          const weights=name.endsWith(".tza");
          const type=weights?"application/octet-stream":name.endsWith(".css")?"text/css":"text/javascript";
          const value=weights?(Uint8Array.fromBase64?Uint8Array.fromBase64(data[name]):Uint8Array.from(atob(data[name]),c=>c.charCodeAt(0))):data[name];
          urls.set(name,URL.createObjectURL(new Blob([value],{type})));
        }
        return urls.get(name);
      };
      await import(voxelboxResource("src/start.ts"));
    </script>`,
  );
if (!html.includes("await import(voxelboxResource(") || !assets.has("src/ui/render.ts"))
  throw Error("Unable to locate the editor or the isolated renderer");
await save("Voxelbox.html", html);

// The portable timeline is a snapshot. The live version reads INDEX.md.
// Keep absolute URLs and source links out of the embedded snapshot.
const markdown = await read("parity/INDEX.md");
const history = eventsFrom(markdown);
replay(history);
const chart = await build({ ...base, entryPoints: ["parity/flow.js"] });
const historyStyle = await css("parity/flow.css");
const report = (await read("parity/index.html"))
  .replace("</head>", () => "<!-- " + notices.at(-1).replaceAll("--", "—") + " -->\n</head>")
  .replace(
    /<link\s+rel="stylesheet"\s+href="\.\/flow\.css"\s*\/?>/,
    () => "<style>" + historyStyle + "</style>",
  )
  .replace('href="../"', 'href="Voxelbox.html"')
  .replace(
    /<nav>[\s\S]*?<button id="export"/,
    '<nav><button id="reload" hidden></button><button id="export"',
  )
  .replace(
    '<script type="module" src="./flow.js"></script>',
    () =>
      '<script type="module">globalThis.voxelboxHistory=' +
      safe(history) +
      ";" +
      chart.outputFiles[0].text.replace(/<\/script/gi, "<\\/script") +
      "</script>",
  );
await save("History.html", report);
const measurements = await readFile("parity/measurements.zip");
const verification = await readFile("parity/verification.zip");
const baseline = projectPairs(measurements);
const current = projectPairs(verification, { verified: true });
const panel = await build({ ...base, entryPoints: ["parity/actions.js"] });
const controlsCSS = await css("parity/actions.css");
const actions = (await read("scripts/actions.html"))
  .replace(
    "<!-- styles -->",
    () =>
      "<style>" +
      controlsCSS +
      "</style>\n<!-- " +
      [notices[1], notices.at(-1)]
        .join("\n")
        .replace(/[ \t]+$/gm, "")
        .replaceAll("--", "—") +
      " -->",
  )
  .replace("ZIP_BYTES", () => verification.toString("base64"))
  .replace("ORIGINAL_DATA", () => measurements.toString("base64"))
  .replace("AUDIT_DATA", () => safe({ ...baseline, current: current.rows }))
  .replace(
    "<!-- application -->",
    () =>
      '<script type="module">' +
      panel.outputFiles[0].text.replace(/<\/script/gi, "<\\/script") +
      "</script>",
  );
await save("Actions.html", actions);
console.log("Actions.html", Buffer.byteLength(actions), "bytes");
const pictures = [
  "Harbor-MagicaVoxel.png",
  "Harbor-Voxelbox.png",
  "Harbor-Resaved.vox",
  "Perspective-MagicaVoxel.png",
  "Perspective-Voxelbox.png",
  ...["Flat", "Metal", "Glass", "Emit", "Optics", "Glazing", "Glazing256"].flatMap((id) => [
    id + "-MagicaVoxel.png",
    id + "-Voxelbox.png",
    ...(id === "Glazing256" ? [] : [id + "Saved.vox"]),
  ]),
];
const controls = await Promise.all(
  pictures.map(async (name) => {
    try {
      return await readFile("out/" + name);
    } catch (error) {
      if (error.code === "ENOENT") return null;
      throw error;
    }
  }),
);
if (controls.every(Boolean)) {
  const comparison = await build({ ...base, entryPoints: ["parity/compare.js"] });
  const styles = await css("parity/compare.css");
  let viewer = (await read("parity/compare.html"))
    .replace('<link rel="stylesheet" href="./compare.css">', () => "<style>" + styles + "</style>")
    .replace("</head>", () => "<!-- " + notices.at(-1).replaceAll("--", "—") + " -->\n</head>")
    .replace('href="../"', 'href="Voxelbox.html"')
    .replace(
      '<script type="module" src="./compare.js"></script>',
      () => '<script type="module">' + comparison.outputFiles[0].text + "</script>",
    );
  pictures.forEach((name, i) => {
    const type = name.endsWith(".png") ? "image/png" : "application/octet-stream";
    viewer = viewer.replace(
      "../out/" + name,
      () => "data:" + type + ";base64," + controls[i].toString("base64"),
    );
  });
  await save("Comparison.html", viewer);
  console.log("Comparison.html", Buffer.byteLength(viewer), "bytes");
}
console.log("Voxelbox.html", Buffer.byteLength(html), "bytes,", assets.size, "resources");
console.log("History.html", history.length, "events");
await writeGallery();
