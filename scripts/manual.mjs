// Only trusted, tracked Russian-language articles are compiled. Reject raw
// markup and unexpected links instead of parsing user input in the browser.
import { readFile, readdir } from "node:fs/promises";
import { marked, Renderer } from "marked";
const groups = [
  ["Первые шаги", "start", "first-model", "camera"],
  ["Моделирование", "brushes", "extrude", "layers", "palette", "selection", "transform"],
  ["Мир и анимация", "world", "worlds", "animation"],
  ["Рендер", "materials", "lighting", "render", "video"],
  [
    "Уроки рендера",
    "orbit",
    "monochrome",
    "waterfall",
    "viaduct",
    "airship",
    "trains",
    "studio",
    "night",
    "shadows",
    "macro",
    "alpha",
    "panorama",
    "relief",
    "denoise",
  ],
  ["Проекты и обмен", "projects", "exchange"],
  ["Инструменты", "effects", "console"],
  ["Справка", "shortcuts", "troubleshooting"],
];
const root = new URL("../docs/", import.meta.url);
export async function readChapters(strict = true) {
  const files = await readdir(new URL("ru/", root));
  const pages = groups.flatMap(([, ...slugs]) => slugs);
  const articles = [];
  const links = new Set();
  for (const [section, ...slugs] of groups)
    for (const slug of slugs) {
      const file = slug + ".md";
      if (!strict && !files.includes(file)) continue;
      const source = await readFile(new URL("ru/" + file, root), "utf8");
      const [line, ...rest] = source.trim().split("\n");
      if (!/^# [^#]/.test(line)) throw Error("No title in " + file);
      const title = line.slice(2).trim();
      const parts = rest.join("\n").trim().split(/^## /m);
      const lead = parts.shift().trim();
      const paragraphs = [];
      function sectionHtml(text) {
        const tokens = marked.lexer(text);
        marked.walkTokens(tokens, (t) => {
          if (t.type === "html" || t.type === "image") throw Error("Unexpected markup in " + file);
          if (t.type === "link") {
            if (/^#ui-[A-Za-z0-9-]+$/.test(t.href)) return;
            if (!/^[a-z0-9-]+\.md$/.test(t.href))
              throw Error("Expected a local .md link in " + file + ": " + t.href);
            links.add(t.href);
          }
        });
        const renderer = new Renderer();
        const link = renderer.link.bind(renderer);
        renderer.link = (token) => {
          if (!token.href.startsWith("#ui-")) return link(token);
          return (
            '<button type="button" data-doc-command="' +
            token.href.slice(4) +
            '">' +
            renderer.parser.parseInline(token.tokens) +
            "</button>"
          );
        };
        const code = renderer.code.bind(renderer);
        renderer.code = (token) =>
          '<div class="manual-command"><button type="button" data-copy-code>Копировать</button>' +
          code(token) +
          "</div>";
        return marked.parser(tokens, { renderer });
      }
      for (const [i, part] of parts.entries()) {
        const [heading, ...lines] = part.split("\n");
        const html = sectionHtml(lines.join("\n"));
        paragraphs.push({
          title: heading.trim(),
          id: "part-" + (i + 1),
          html,
          text: html
            .replace(/<[^>]*>/g, " ")
            .replace(/\s+/g, " ")
            .trim(),
        });
      }
      if (!paragraphs.length) throw Error("Missing sections in " + file);
      articles.push({
        slug,
        section,
        title,
        lead: sectionHtml(lead),
        paragraphs,
        minutes: Math.max(1, Math.ceil(source.split(/\s+/).length / 140)),
        recipe: section === "Уроки рендера",
      });
    }
  if (strict) {
    for (const link of [...links, ...files.filter((f) => f.endsWith(".md"))])
      if (!pages.includes(link.slice(0, -3))) throw Error("Article missing from handbook: " + link);
  }
  return articles;
}
export function manualPlugin({ portable = false, publish } = {}) {
  // Development serves files from the origin. On a static host, keep
  // links relative to the project directory and copy only linked assets.
  function link(file) {
    if (!publish) return "/" + file;
    publish.add(file);
    return "./" + file;
  }
  return {
    name: "manual",
    setup(build) {
      build.onResolve({ filter: /^voxelbox:manual$/ }, () => ({
        path: "articles",
        namespace: "handbook",
      }));
      build.onLoad({ filter: /.*/, namespace: "handbook" }, async () => {
        const chapters = await readChapters(portable || Boolean(publish));
        const media = {};
        // Full-resolution files are optional for a source checkout. The
        // single-file editor uses only the smaller embedded recordings.
        const originals = {};
        if (!portable) {
          const files = await readdir(new URL("../out/tutorials/", root), {
            withFileTypes: true,
          }).catch((error) => {
            if (error.code === "ENOENT") return [];
            throw error;
          });
          const names = new Set(files.filter((item) => item.isFile()).map((item) => item.name));
          for (const { slug, recipe } of chapters) {
            if (!recipe) continue;
            const types = ["mp4", "webm", "vbox"];
            if (types.every((ext) => names.has(slug + "." + ext))) {
              const stem = "out/tutorials/" + slug;
              for (const ext of types) publish?.add(stem + "." + ext);
              originals[slug] = (publish ? "./" : "/") + stem;
            }
          }
        }
        for (const file of await readdir(new URL("media/", root))) {
          if (!/^[a-z0-9-]+\.(webp|mp4|webm)$/.test(file)) continue;
          const mime = file.endsWith(".webp")
            ? "image/webp"
            : file.endsWith(".mp4")
              ? "video/mp4"
              : "video/webm";
          media[file] = portable
            ? "data:" +
              mime +
              ";base64," +
              (await readFile(new URL("media/" + file, root))).toString("base64")
            : link("docs/media/" + file);
        }
        const layout = await readFile(new URL("../src/ui/manual/manual.css", import.meta.url), "utf8");
        return {
          contents:
            "export const chapters=" +
            JSON.stringify(chapters) +
            ";export const media=" +
            JSON.stringify(media) +
            ";export const originals=" +
            JSON.stringify(originals) +
            ";export const layout=" +
            JSON.stringify(layout),
          loader: "js",
        };
      });
    },
  };
}
