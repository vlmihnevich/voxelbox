import type { Project } from "./project.ts";
import type { SceneEntry } from "./graph.ts";
export type ExportScope = "model" | "local" | "scene" | "selected";
import { mergeBoxes } from "./transform.ts";
import { flatten } from "./volume.ts";

// Preserve graph order, skip hidden ancestors and include each leaf once,
// even when both it and its parent are in the current selection.
export function exportItems(project: Project, selected = false) {
  return project.graph.visible.filter((entry) => {
    if (!selected) return true;
    for (let item: SceneEntry | null = entry; item; item = item.parent)
      if (project.selection.has(item.node.id)) return true;
    return false;
  });
}

export function exportVolume(project: Project, scope: ExportScope = "scene") {
  if (scope === "model" || scope === "local") return project.session.doc.visibleVolume;
  if (scope === "scene") return project.doc.visibleVolume;
  if (scope !== "selected") throw new Error("Неизвестная область экспорта.");
  const visible = exportItems(project, true);
  const box = mergeBoxes(visible.map((item) => item.box));
  if (!box) throw new Error("Выберите видимые объекты сцены.");
  return flatten(visible, box);
}
