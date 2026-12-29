import type { Project } from "../scene/project.ts";
import type { ModelEntry } from "../scene/graph.ts";
type LocalFile = { data: Uint8Array | Blob; suffix: string };
import { exportItems } from "../scene/export.ts";
import { zip } from "../io/image-files.ts";

export const safeName = (value: string) =>
  value.replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").slice(0, 100);

// Files follow graph order. The prefix keeps even duplicate object names
// distinct and prevents a bare dot or drive letter from becoming a path.
export async function localArchive(
  project: Project,
  scope: string,
  encode: (item: ModelEntry, label: string) => LocalFile | Promise<LocalFile>,
) {
  const items = exportItems(project, scope === "selected");
  const files: Record<string, Uint8Array> = {};
  let total = 0;
  for (const [i, item] of items.entries()) {
    if (!item.doc.visibleVolume.count) continue;
    const label = safeName(item.node.name);
    const { data, suffix } = await encode(item, label);
    const bytes = data instanceof Blob ? new Uint8Array(await data.arrayBuffer()) : data;
    total += bytes.length;
    if (total > 256 * 1024 * 1024)
      throw new Error("Архив больше 256 МиБ. Экспортируйте объекты частями.");
    files[String(i + 1).padStart(3, "0") + "-" + label + suffix] = bytes;
  }
  if (!total) throw new Error("Нет видимых объектов с вокселями.");
  return zip(files);
}
