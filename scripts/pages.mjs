// GitHub Pages has no redirects or app server. Deploy a static, relocatable
// directory; the hash router and every asset URL stay inside the same project.
import { createHash } from "node:crypto";
import { copyFile, mkdir, rm, writeFile } from "node:fs/promises";
import { basename, dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";
import { base, editorAssets, safe } from "./editor-assets.mjs";
import { manualPlugin } from "./manual.mjs";

const root = fileURLToPath(new URL("../", import.meta.url));
process.chdir(root);
const site = resolve("dist/pages");
const assetDir = join(site, "assets");
const publish = new Set();
const { html, entry, styles, assets, notices } = await editorAssets(manualPlugin({ publish }));
await rm(site, { recursive: true, force: true });
await mkdir(assetDir, { recursive: true });

// Let the browser fetch fonts and example covers only when it uses them.
const style = await build({
  ...base,
  stdin: {
    contents: styles.map((path) => "@import " + JSON.stringify(path) + ";").join("\n"),
    loader: "css",
    resolveDir: root,
  },
  loader: { ".woff2": "file", ".png": "file", ".webp": "file", ".svg": "file" },
  entryNames: "editor-[hash]",
  assetNames: "[name]-[hash]",
  outdir: assetDir,
  write: true,
  metafile: true,
});
const css = Object.keys(style.metafile.outputs).find((name) => name.endsWith(".css"));
if (!css) throw Error("Missing editor stylesheet");

const urls = {};
for (const [source, value] of assets) {
  const suffix = extname(source);
  const data = suffix === ".tza" ? Buffer.from(value, "base64") : value;
  const key = createHash("sha256").update(data).digest("hex").slice(0, 16);
  const ext = [".ts", ".tsx"].includes(suffix) ? ".js" : suffix;
  const filename = basename(source, suffix) + "-" + key + ext;
  await writeFile(join(assetDir, filename), data);
  urls[source] = "./assets/" + filename;
}
// Only include media selected by the manual. Never publish the checkout,
// node_modules, test fixtures, or the other generated archives as a website.
for (const path of publish) {
  const dest = join(site, path);
  await mkdir(dirname(dest), { recursive: true });
  await copyFile(path, dest);
}
// Share the editor mark with the browser tab. A project site must not
// request a favicon from the account's root.
const logo = html.match(/<svg class="logo"[\s\S]*?<\/svg>/)?.[0];
if (!logo) throw Error("Missing editor logo");
const icon = logo.replace('class="logo"', 'xmlns="http://www.w3.org/2000/svg"');
const template = html
  .replace("<html ", "<html data-hash-router ")
  .replace(
    "</head>",
    () => `    <link rel="icon" href="data:image/svg+xml,${encodeURIComponent(icon)}" />
    <link rel="stylesheet" href="./assets/${basename(css)}" />
    <link rel="modulepreload" href="${urls["src/start.ts"]}" />
    <meta name="description" content="Build and animate voxel scenes, render with path tracing, and export images and video in your browser." />
  </head>`,
  )
  .replace(
    entry,
    () => `<!-- Third-party notices in ./third-party-notices.txt -->
    <script type="module">
      const files = ${safe(urls)};
      globalThis.voxelboxResource = name => {
        if (!Object.hasOwn(files, name)) throw Error("Missing resource: " + name);
        return new URL(files[name], document.baseURI).href;
      };
      await import(voxelboxResource("src/start.ts"));
    </script>`,
  );
await writeFile(join(site, "index.html"), template);
await writeFile(join(site, "third-party-notices.txt"), notices.join("\n"));
console.log(
  "dist/pages",
  Buffer.byteLength(template),
  "bytes in index.html,",
  assets.size,
  "modules and assets,",
  publish.size,
  "media files",
);
