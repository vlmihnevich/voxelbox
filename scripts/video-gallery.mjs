// A folder of the six original movies can also be viewed without a server.
// Keep their links relative so moving the folder preserves every download.
import { readFile, writeFile, stat, rename } from "node:fs/promises";
import { movies, ratio, runtime, dimensions } from "../src/model/movie-recipes.ts";
import { flags, languages } from "../src/ui/i18n/locale.ts";
import { readChapters } from "./manual.mjs";

const root = new URL("../out/tutorials/", import.meta.url);
const read = (file, encoding = "utf8") => readFile(new URL("../" + file, import.meta.url), encoding);
const labels = (await readChapters()).filter((c) => Object.hasOwn(movies, c.slug));
const i18n = {};
for (const [lang, name] of Object.entries(languages)) {
  const catalog = lang === "ru" ? {} : (await import("../src/ui/i18n/" + lang + ".ts")).default;
  const local = (value) => catalog[value] ?? value;
  i18n[lang] = {
    name: flags[lang] + " " + name,
    title: local("Видеопримеры"),
    guide: local("Рендер и видео"),
    names: Object.fromEntries(labels.map((page) => [page.slug, local(page.title)])),
  };
}
const icon =
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M3 16v5h18v-5"/></svg>';
const items = [];
for (const { slug } of labels) {
  const shot = movies[slug];
  const { width, height } = dimensions(shot);
  const links = [];
  for (const ext of ["MP4", "WebM", "VBOX"]) {
    const file = slug + "." + ext.toLowerCase();
    const bytes = (await stat(new URL(file, root))).size;
    if (bytes < 1024) throw Error("Missing file " + file);
    links.push(
      '<a download href="' +
        file +
        '" title="' +
        file +
        " · " +
        (bytes / 1048576).toFixed(1) +
        ' MB">' +
        icon +
        ext +
        "</a>",
    );
  }
  const image = await read("docs/media/" + slug + ".webp", "base64");
  const poster = "data:image/webp;base64," + image;
  items.push(`<article id="${slug}"><figure>
  <video controls playsinline preload="none" hidden><source src="${slug}.mp4" type="video/mp4"><source src="${slug}.webm" type="video/webm"></video>
  <button type="button"><img src="${poster}" alt=""><span class="play"><svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M3 1.5v17L18 10Z"/></svg></span></button>
  </figure><h2><a href="../Voxelbox.html#/docs/recipes/${slug}"></a></h2>
  <div class="info">${ratio(shot)} · ${width} × ${height} · ${shot.fps} fps · ${runtime(shot)}</div>
  <nav>${links.join("")}</nav></article>`);
}
const logo = (await read("index.html")).match(/<svg class="logo"[\s\S]*?<\/svg>/)?.[0];
const license = (await read("src/ui/fonts/OFL.txt")).replace(/[ \t]+$/gm, "");
const html = (await read("scripts/videos.html"))
  .replace("<!--voxel-symbol-->", () => logo ?? "")
  .replace("<!--movies-->", () => items.join("\n"))
  .replace("LANGUAGE_DATA", () => JSON.stringify(i18n).replaceAll("<", "\\u003c"))
  .replace("GOLOS-LATIN", await read("src/ui/fonts/golos-text-latin.woff2", "base64"))
  .replace("GOLOS-CYRILLIC", await read("src/ui/fonts/golos-text-cyrillic.woff2", "base64"))
  .replace("</head>", () => "<!-- " + license.replaceAll("--", "—") + " -->\n</head>");
await writeFile(new URL("index.html.tmp", root), html);
await rename(new URL("index.html.tmp", root), new URL("index.html", root));
console.log(
  "out/tutorials/index.html",
  items.length,
  "movies and",
  Object.keys(i18n).length,
  "locales",
);
