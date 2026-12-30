import { build, transform } from "esbuild";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { dirname, relative, resolve, sep } from "node:path";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (path) => readFile(path, "utf8");
export const safe = (value) => JSON.stringify(value).replaceAll("<", "\\u003c");
export const base = {
  bundle: true,
  format: "esm",
  target: "es2022",
  write: false,
  platform: "browser",
  minify: true,
  legalComments: "inline",
  charset: "utf8",
};

export async function css(path) {
  let source = await read(path);
  // WOFF2 resources are included in the standalone edition as well.
  const resources = new Set();
  source.replace(/url\(\s*["']?([^"'()]+?\.(?:woff2|png|webp|svg))["']?\s*\)/g, (match, url) => {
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
        : url.endsWith(".svg")
          ? "image/svg+xml"
          : "image/png";
    source = source.replaceAll(url, "data:" + mime + ";base64," + bytes.toString("base64"));
  }
  return (await transform(source, { loader: "css", minify: true })).code;
}

// Both distributions share worker isolation, lazy modules and license notices.
// The caller decides whether to embed the resources or serve them as files.
export async function editorAssets(manual) {
  const assets = new Map();
  const sources = new Set(["src/start.ts"]);
  const plugin = {
    name: "voxelbox-resources",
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
  for (const name of sources) {
    if (name.endsWith(".css")) assets.set(name, await css(name));
    else if (name.endsWith(".tza")) assets.set(name, (await readFile(name)).toString("base64"));
    else {
      const result = await build({
        ...base,
        format: name.endsWith("-worker.ts") ? "iife" : "esm",
        entryPoints: [name],
        plugins: [plugin, manual],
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
      "scripts/licenses/flag-icons.txt",
      "node_modules/react-router/LICENSE.md",
      "node_modules/@remix-run/route-pattern/LICENSE",
      "node_modules/cookie-es/LICENSE",
      "scripts/licenses/video.txt",
      "node_modules/mediabunny/LICENSE",
      "src/ui/fonts/OFL.txt",
    ].map(read),
  );
  if (!assets.has("src/ui/render.ts")) throw Error("Missing renderer");
  let html = await read("index.html");
  const styles = Array.from(
    html.matchAll(/<link\s+rel="stylesheet"\s+href="([^"]+)"\s*\/?>/g),
    (m) => m[1],
  );
  html = html
    .replace(/^[ \t]*<script type="importmap">[\s\S]*?<\/script>\n?/m, "")
    .replace(/^[ \t]*<link\s+rel="stylesheet"[^>]+>\n?/gm, "");
  const entry = /<script type="module" src="\.\/src\/editor-entry\.ts"><\/script>/;
  if (!entry.test(html) || !styles.length) throw Error("Unable to locate editor entry or styles");
  return { html, styles, assets, notices, entry };
}
