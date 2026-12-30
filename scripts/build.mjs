import { manualMedia, manualPlugin } from "./manual.mjs";
import { build } from "esbuild";
import { copyFile, readFile, mkdir, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { base, css, editorAssets, safe } from "./editor-assets.mjs";
import { eventsFrom, replay } from "../parity/ledger.js";
import { writeGallery } from "./gesture-gallery.mjs";
import { projectPairs } from "../test/reference/paired-report.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
process.chdir(root);
const read = (path) => readFile(path, "utf8");
const save = (name, data) => writeFile("out/" + name, data);
await mkdir("out", { recursive: true });

const {
  html: template,
  styles: paths,
  assets,
  notices,
  entry,
} = await editorAssets(manualPlugin({ portable: true }));
const styles = await Promise.all(paths.map(css));
const html = template
  .replace("</head>", () => "<style>" + styles.join("\n") + "</style>\n</head>")
  .replace(
    entry,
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
await mkdir("out/media", { recursive: true });
for (const file of await manualMedia()) await copyFile("docs/media/" + file, "out/media/" + file);
// A file:// image can be displayed, but its pixels cannot be read back from
// canvas. Only the interactive 360° viewer needs this local script.
const panorama = await readFile("out/media/panorama.webp", "base64");
await save(
  "media/panorama.js",
  `document.currentScript.dataset.src="data:image/webp;base64,${panorama}";\n`,
);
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
