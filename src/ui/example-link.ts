import type { ExampleRequest } from "../io/example-worker.ts";

export type ExampleLink = ExampleRequest & { worldCamera?: number };

// Static hosting has no router, so a shared example lives in the hash:
// #examples/canyon or #examples/canyon?view=3. Slots match "View 1–4".
export function parseExampleLink(hash: string): ExampleLink | undefined {
  const match = /^#examples\/([a-z0-9-]+)\/?(?:\?(.*))?$/i.exec(hash);
  if (!match) return;
  const slot = Number(new URLSearchParams(match[2] ?? "").get("view"));
  return {
    id: match[1].toLowerCase(),
    plan: slot === 2 ? "detail" : "overview",
    ...(slot === 3 || slot === 4 ? { worldCamera: slot - 1 } : {}),
  };
}

export function exampleHref({ id, plan, worldCamera }: ExampleLink) {
  const slot = worldCamera === undefined ? (plan === "detail" ? 2 : 1) : worldCamera + 1;
  return "#examples/" + id.toLowerCase() + (slot > 1 ? "?view=" + slot : "");
}

// The document element is shared by the separately loaded handbook and
// editor bundles. Replacing the entry never fires hashchange or adds Back.
export const currentExample = () => document.documentElement.dataset.exampleLink ?? "";
export function syncExampleLink() {
  const link = currentExample();
  if (link ? location.hash === link : !location.hash.startsWith("#examples")) return;
  history.replaceState(null, "", location.pathname + location.search + link);
}
export function rememberExample(link = "") {
  if (link) document.documentElement.dataset.exampleLink = link;
  else delete document.documentElement.dataset.exampleLink;
  syncExampleLink();
}
