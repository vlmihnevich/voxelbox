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
export const cover = (slug: string) =>
  picture(slug) ??
  picture(
    {
      "first-model": "desk-done",
      brushes: "beacon",
      exchange: "example-gallery",
      layers: "shipyard",
      transform: "shipyard",
      world: "harbor",
      worlds: "highlands",
      animation: "shipyard",
      lighting: "shadows",
    }[slug] ?? slug,
  );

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

const plain = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
const fold = (s: string) => s.toLocaleLowerCase("ru").replaceAll("ё", "е");
const index = chapters.flatMap((page) =>
  [
    { section: "", heading: page.title, body: plain(page.lead) },
    ...page.paragraphs.map(({ id, title, text }) => ({ section: id, heading: title, body: text })),
  ].map((part) => ({
    ...part,
    page,
    haystack: fold([page.title, page.slug, page.section, part.heading, part.body].join(" ")),
  })),
);
export function search(query: string) {
  const tokens = fold(query).trim().split(/\s+/);
  const seen = new Set<string>();
  return index
    .filter((item) => tokens.every((word) => item.haystack.includes(word)))
    .map((item) => ({
      ...item,
      score: tokens.reduce(
        (n, word) =>
          n +
          (fold(item.heading).includes(word) ? 5 : 0) +
          (fold(item.page.title).includes(word) ? 3 : 0) +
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
