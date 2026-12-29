import { normalizeMaterial, normalizeMaterials, type Material } from "../model/materials.ts";
import type { ConsoleContext, Execution, Owner } from "./console-context.ts";
import { paletteCommand, rowNotes } from "../editor/colors.ts";
import { arity, requireValue } from "./console-values.ts";

// In the app the render inspector and F1 share one clipboard. A headless
// editor can omit the inspector and still keep a private clipboard.
const local = new WeakMap<ConsoleContext, Material>();
export function resourceActions(ctx: ConsoleContext, owner: Owner) {
  const { doc } = owner;
  let copied: Material | undefined;
  function run(
    execution: Execution,
    name: "note" | "mtl_copy" | "mtl_reset" | "mtl_paste",
    args: string[],
  ) {
    if (name === "note") {
      arity(args, 1);
      requireValue(args[0] === "clear", "note clear");
      if (!doc.notes?.some(Boolean)) return "Заметки уже пусты";
      return owner.execute(paletteCommand(doc, [], { notes: rowNotes(doc).fill("") }));
    }
    arity(args, 0);
    // Material changes from earlier set commands must precede a copy or paste.
    execution.settings.flushMaterials();
    if (name === "mtl_copy") {
      copied = normalizeMaterial(doc.materials?.[execution.getColor()]);
      return "Материал скопирован";
    }
    const value: Material | undefined =
      name === "mtl_reset"
        ? { type: "diffuse" }
        : (copied ?? ctx.materialClipboard?.value ?? local.get(ctx));
    requireValue(value, "Сначала скопируйте материал.");
    const materials = { ...doc.materials };
    for (const index of execution.settings.materialIndices()) materials[index] = value;
    const change = paletteCommand(doc, [], { materials: normalizeMaterials(materials) });
    return change ? owner.execute(change) : "Материалы не изменились";
  }
  return {
    run,
    commit() {
      if (!copied) return;
      if (ctx.materialClipboard) {
        ctx.materialClipboard.value = copied;
        ctx.materialClipboard.onCopy?.();
      } else local.set(ctx, copied);
    },
  };
}
