import type { VoxelDocument } from "../model/document.ts";
import {
  adjust,
  allIndices,
  copyColors,
  gradient,
  paletteCommand,
  pasteColors,
  sortMap,
  swapMap,
  usedIndices,
  type PaletteChanges,
} from "../editor/colors.ts";
import type { ConsoleContext } from "./console-context.ts";
import { matching, selected, visitOccupied } from "../editor/mask.ts";
import { naturalOrder } from "../editor/indices.ts";
import { defaultPalette, hex } from "../model/palette.ts";
import { arity, index, int, requireValue } from "./console-values.ts";

// For a line containing only shared settings and palette operations, the
// slot order fully describes the effect on voxel indices in every document.
// Compare 256 entries instead of scanning every layer to detect inverse swaps.
export function paletteCheckpoint(doc: VoxelDocument) {
  const { render, cameras, notes } = doc;
  const colors = doc.palette.slice(),
    order = doc.colorOrder ?? naturalOrder;
  const materials = JSON.stringify(doc.materials);
  return () =>
    render === doc.render &&
    cameras === doc.cameras &&
    notes === doc.notes &&
    colors.every(
      (rgb, i) => rgb === doc.palette[i] && order[i] === (doc.colorOrder ?? naturalOrder)[i],
    ) &&
    materials === JSON.stringify(doc.materials);
}

// Match the world status bar. Count instances even when they coincide. Visit
// the visible composition of a shared model once, without flattening the scene.
export function statistics(ctx: ConsoleContext, name: string, args: string[]) {
  const p = ctx.getProject?.(),
    { doc } = ctx.getSession();
  arity(args, 0, 1);
  const world = name === "log" && !!p;
  requireValue(!args.length || args[0] === "colors" || (world && args[0] === "scene"));
  const volumes = new Map<VoxelDocument, number>();
  if (world)
    for (const { doc: model } of p.graph.visible) volumes.set(model, (volumes.get(model) ?? 0) + 1);
  else volumes.set(doc, 1);
  let total = 0;
  const showColors = args[0] === "colors" || (name === "log" && !args.length);
  const counts = new Float64Array(256);
  for (const [model, multiplier] of volumes) {
    const volume = model.visibleVolume;
    total += volume.count * multiplier;
    if (showColors)
      volume.forEach((_x, _y, _z, i) => {
        counts[i] += multiplier;
      });
  }
  const colors =
    Array.from(counts, (n, i) => (n ? i + " × " + n : ""))
      .filter(Boolean)
      .join(", ") || "Пусто";
  if (args[0] === "colors") return colors;
  const size = (world ? p.doc : doc).size.join(" × ");
  const summary =
    size +
    " · вокселей " +
    total +
    " · слоёв " +
    (world ? p.state.layers : doc.layers).length +
    " · моделей " +
    (p?.state.models.size ?? 1) +
    (world ? " · видимых экземпляров " + p.graph.visible.length : "");
  return showColors ? summary + "\n" + colors : summary;
}

// Delay publishing the UI selection until all commands succeed. A later
// operation on this line still sees the new indices, including permutations.
export function paletteActions(ctx: ConsoleContext) {
  const s = ctx.getSession(),
    p = ctx.getProject?.(),
    { doc } = s;
  let current = ctx.getColor(),
    indices: number[] = ctx.getIndices?.() ?? [current],
    changed = false;
  const documents = () =>
    ctx.getDocuments?.() ??
    (p ? [...p.state.models.values(), ...p.state.patterns.map((item) => item.doc)] : [doc]);
  function choose(list: Iterable<number>, active = current) {
    indices = [...new Set(list)].sort((a, b) => a - b);
    if (!indices.length) indices = [current];
    current = indices.includes(active) ? active : indices[0];
    changed = true;
    return "Индексы · " + indices.join(" ");
  }
  function select([action, ...args]: string[]) {
    if (action === "sel") {
      requireValue(args.length > 0 && args.length <= 255);
      return choose(args.map(index));
    }
    if (action === "flag") {
      arity(args, 0, 1);
      const mode = int(args[0] ?? 0, -1, 1);
      requireValue(s.selection && s.active.visible, "Выделите воксели на видимом слое.");
      const flags = new Set(mode ? indices : []);
      visitOccupied(s.active.volume, s.selection, (_x, _y, _z, i) =>
        mode === -1 ? flags.delete(i) : flags.add(i),
      );
      return choose(flags);
    }
    arity(args, 0);
    switch (action) {
      case "all":
        return choose(allIndices);
      case "none":
        return choose([current]);
      case "inv":
        return choose(allIndices.filter((i) => !indices.includes(i)));
      case "used":
        return choose(usedIndices(documents()));
      case undefined:
        return "Индексы · " + indices.join(" ");
      default:
        throw Error("Выберите all, inv, none, used, flag или sel.");
    }
  }
  function apply(changes: PaletteChanges | null, map?: Uint8Array | null) {
    const action = paletteCommand(doc, documents(), changes, map);
    if (!action) return "Палитра не изменилась";
    requireValue(s.execute(action), "Не удалось изменить палитру.");
    if (map)
      choose(
        indices.map((i) => map[i]),
        map[current],
      );
    return true;
  }
  function adjustSelected(name: "rgb" | "pal_add", args: string[]) {
    const palette = doc.palette.slice();
    if (name === "rgb") {
      arity(args, 3);
      const [red, green, blue] = args.map((n) => int(n, 0, 255));
      const rgb = (red << 16) | (green << 8) | blue;
      for (const i of indices) palette[i] = rgb;
    } else {
      arity(args, 2);
      const axis = args[0].toLowerCase();
      requireValue(/^[rgbhsv]$/.test(axis), "Выберите канал r, g, b, h, s или v.");
      const space = "rgb".includes(axis) ? "rgb" : "hsv";
      const limit = axis === "h" ? 360 : 255;
      const step = int(args[1], -limit, limit);
      // F1 uses byte units for S/V, while the editor works in percent.
      const delta: [number, number, number] = [0, 0, 0];
      delta[space.indexOf(axis)] = axis === "s" || axis === "v" ? (step * 100) / 255 : step;
      for (const i of indices) palette[i] = adjust(palette[i], space, delta);
    }
    return apply({ palette });
  }
  function palette([action, ...args]: string[]) {
    switch (action) {
      case undefined:
        return indices.map((i) => i + " " + hex(doc.palette[i])).join("\n");
      case "mask":
        arity(args, 0);
        requireValue(ctx.togglePaletteFilter, "Фильтр доступен в панели палитры.");
        return ctx.togglePaletteFilter();
      case "sort": {
        arity(args, 0, 1);
        const order = args[0] ?? "-v-sh";
        requireValue(
          /^(?:[+-]?[hsvrgb]){1,6}$/.test(order),
          "Укажите порядок каналов, например -v-sh.",
        );
        return apply(null, sortMap(doc.palette, indices.length > 1 ? indices : allIndices, order));
      }
      case "swap":
      case "set": {
        arity(args, 2);
        const [from, to] = args.map(index);
        return action === "swap"
          ? apply(null, swapMap([from], to - from))
          : apply(pasteColors(doc, [to], copyColors(doc, [from])));
      }
      case "grad": {
        arity(args, 0, 2);
        let range = indices;
        if (args.length) {
          const [a, b] = args.map(index);
          range = allIndices.slice(Math.min(a, b) - 1, Math.max(a, b));
        }
        requireValue(range.length >= 3, "Для градиента выберите три цвета или больше.");
        return apply({ palette: gradient(doc.palette, range) });
      }
      case "fill": {
        arity(args, 0, 1);
        const value = doc.palette[args.length ? index(args[0]) : current];
        return apply({ palette: doc.palette.slice().fill(value, 1) });
      }
      case "bw":
      case "mac":
        arity(args, 0);
        return apply({
          palette:
            action === "mac"
              ? defaultPalette()
              : Uint32Array.from({ length: 256 }, (_, i) => (i ? (256 - i) * 0x10101 : 0)),
        });
      default:
        throw Error("Выберите sort, swap, set, grad, fill, bw, mac или mask.");
    }
  }
  function selectVoxels(args: string[]) {
    arity(args, 0, 1);
    requireValue(s.active.visible, "Слой скрыт.");
    const mode = (["subtract", "replace", "add"] as const)[int(args[0] ?? 0, -1, 1) + 1];
    const colors = new Set(indices);
    s.setSelection(
      matching(s.active.volume, (_x, _y, _z, i) => colors.has(i)),
      mode,
    );
    return "Выбрано вокселей · " + s.selectionCount;
  }
  function random(args: string[]) {
    arity(args, 0, 2);
    let colors = indices;
    if (args.length) {
      const [min, max] = args.map(index);
      colors = allIndices.slice(min - 1, max);
    }
    requireValue(colors.length >= 2, "Выберите два цвета или больше.");
    const mode = ctx.brush?.mask ?? "inside";
    return s.patch((set) =>
      s.active.volume.forEach((x, y, z) => {
        if (s.selection && mode !== "off" && selected(s.selection, x, y, z) !== (mode === "inside"))
          return;
        set(x, y, z, colors[Math.floor(Math.random() * colors.length)]);
      }),
    );
  }
  return {
    adjustSelected,
    palette,
    select,
    selectVoxels,
    random,
    getIndices: () => indices,
    getColor: () => current,
    setColor: (i: number) => choose([i]),
    commit() {
      if (!changed) return;
      if (ctx.chooseIndices) ctx.chooseIndices(indices, current);
      else ctx.setColor(current);
    },
  };
}
