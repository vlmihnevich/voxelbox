import { locale, translate, type Locale } from "../i18n/locale.ts";
import { useLocation, useSearchParams, type Path } from "react-router";
import { chapters, media, type Chapter } from "voxelbox:manual";
import { recipeModel } from "./lessons.ts";
import type { EditorAction } from "./request.ts";

// Only the path is needed. History state can come from an unrelated page.
export const useManualLocation: () => Path = useLocation;
// Keep these choices in links and in the return bookmark. Replacing the
// current URL lets Back return to the previous article in one keystroke.
export function useChoices() {
  const [params, write] = useSearchParams();
  function choose(key: string, value: string) {
    const next = new URLSearchParams(params);
    next.set(key, value);
    write(next, { replace: true });
  }
  return { params, choose };
}
export type Launch = (action?: EditorAction) => void;
export const contents = new Map(chapters.map((ch) => [ch.slug, ch]));
export const groups = [...new Set(chapters.map((ch) => ch.section))].map((name) => ({
  name,
  pages: chapters.filter((ch) => ch.section === name),
}));
export const pathTo = (ch: Chapter) => "/docs/" + (ch.recipe ? "recipes/" : "") + ch.slug;
export const picture = (name: string) => media[name + ".webp"];
export function cover(slug: string, lang: Locale = "ru") {
  const name = picture(slug)
    ? slug
    : ({
        "first-model": "desk-done",
        brushes: "beacon",
        exchange: "example-gallery",
        layers: "shipyard",
        transform: "shipyard",
        world: "harbor",
        worlds: "highlands",
        animation: "shipyard",
        lighting: "shadows",
      }[slug] ?? slug);
  return (lang !== "ru" && picture(name + "-" + lang.toLowerCase())) || picture(name);
}

export function lesson(slug: string): { label: string; action: EditorAction } | undefined {
  const preset = recipeModel(slug);
  if (preset) return { label: "Открыть с настройками", action: preset };
  if (slug === "first-model") return { label: "Создать проект", action: "new" };
  if (slug === "shortcuts") return { label: "Открыть сочетания", action: "keys" };
  if (slug === "exchange") return { label: "Открыть галерею", action: "examples" };
  if (slug === "effects" || slug === "console") return { label: "Создать проект", action: "new" };
  const id: Readonly<Record<string, string>> = {
    start: "Beacon",
    extrude: "Beacon",
    camera: "Citadel",
    brushes: "Beacon",
    selection: "Beacon",
    lighting: "Guardian",
    render: "Beacon",
    layers: "Shipyard",
    palette: "Beacon",
    world: "Harbor",
    materials: "Beacon",
    animation: "Shipyard",
    transform: "Shipyard",
  };
  if (id[slug])
    return {
      label: "Открыть пример",
      action: {
        id: id[slug],
        plan: ["start", "extrude", "materials", "brushes", "selection"].includes(slug)
          ? "detail"
          : "overview",
      },
    };
  return undefined;
}

// Index the same text runs as the reader. The original command examples
// are also searchable, including quoted identifiers in console snippets.
const plain = (html: string) =>
  html
    .split(/(<[^>]+>)/g)
    .map((part, i, parts) => {
      if (i % 2) return "";
      const id = parts[i - 1]?.match(/data-doc-command="([\w-]+)"/)?.[1];
      return translate(part, id);
    })
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
const fold = (s: string) => s.toLocaleLowerCase(locale()).replaceAll("ё", "е");
function buildIndex() {
  return chapters.flatMap((page) => {
    const title = fold(translate(page.title));
    const group = translate(page.section);
    return [
      { section: "", heading: page.title, html: page.lead },
      ...page.paragraphs.map(({ id, title, html }) => ({ section: id, heading: title, html })),
    ].map(({ section, heading, html }) => {
      const label = fold(translate(heading));
      return {
        page,
        section,
        heading,
        title,
        label,
        haystack: fold(
          [
            title,
            page.slug,
            group,
            label,
            plain(html),
            ...Array.from(html.matchAll(/<pre[^>]*>([\s\S]*?)<\/pre>/g), (m) =>
              m[1].replace(/<[^>]+>/g, " "),
            ),
          ].join(" "),
        ),
      };
    });
  });
}
let indexedLocale = "";
let index: ReturnType<typeof buildIndex> = [];
export function search(query: string) {
  if (indexedLocale !== locale()) {
    index = buildIndex();
    indexedLocale = locale();
  }
  const tokens = fold(query).trim().split(/\s+/);
  const seen = new Set<string>();
  return index
    .filter((item) => tokens.every((word) => item.haystack.includes(word)))
    .map((item) => ({
      ...item,
      score: tokens.reduce(
        (n, word) =>
          n +
          (item.label.includes(word) ? 5 : 0) +
          (item.title.includes(word) ? 3 : 0) +
          (item.page.slug.includes(word) ? 1 : 0),
        0,
      ),
    }))
    .sort((a, b) => b.score - a.score)
    .filter(({ page }) => {
      if (seen.has(page.slug)) return false;
      seen.add(page.slug);
      return true;
    });
}
