import type { VoxelDocument } from "../model/document.ts";
import type { RenderPanelOptions } from "./render.ts";
import type { RenderPreset } from "./render-presets.ts";
import type { ControlValue } from "../render/controls.ts";
import {
  defaultSettings,
  normalizeMaterial,
  normalizeMaterials,
  normalizeSettings,
  type Material,
  type RenderSettings,
} from "../model/materials.ts";
import { supportsProperty } from "./material-scope.ts";

type Resources = Pick<VoxelDocument, "render" | "materials">;
type Draft = { palette: Uint32Array; index: number } & Partial<Resources>;
export type MaterialProperty = Exclude<keyof Material, "type">;

// The document owns committed values. A drag only overlays one resource
// for the currently selected palette index until the change event.
export function renderState(
  {
    getSession,
    getIndex,
    getIndices,
    refresh,
  }: Pick<RenderPanelOptions, "getSession" | "getIndex" | "getIndices" | "refresh">,
  redraw: (preview: boolean) => void,
) {
  let draft: Draft | undefined;

  function inputs(doc: Pick<VoxelDocument, "palette" | "render" | "materials">, index: number) {
    if (draft?.palette !== doc.palette || draft?.index !== index) draft = undefined;
    return {
      settings: draft?.render ?? doc.render,
      materials: draft?.materials ?? doc.materials,
    };
  }

  function currentMaterial() {
    return normalizeMaterial(getSession().doc.materials?.[getIndex()]);
  }

  function commit<K extends keyof Resources>(key: K, next: Resources[K], preview = false) {
    const session = getSession(),
      doc: Pick<VoxelDocument, "palette" | "render" | "materials"> = session.doc;
    if (preview) {
      draft = { palette: doc.palette, index: getIndex(), [key]: next };
      redraw(true);
      return;
    }
    draft = undefined;
    const before = doc[key];
    if (JSON.stringify(before ?? {}) !== JSON.stringify(next)) {
      session.execute({
        shared: true,
        chunks: [],
        redo() {
          doc[key] = next;
        },
        undo() {
          doc[key] = before;
        },
      });
      refresh();
    }
    redraw(false);
  }

  function changeSettings(changes: Partial<RenderSettings>, preview = false) {
    commit("render", normalizeSettings({ ...getSession().doc.render, ...changes }), preview);
  }

  function applyPreset(preset: RenderPreset) {
    const current = { ...defaultSettings, ...getSession().doc.render };
    const changes = typeof preset === "function" ? preset(current) : preset;
    commit("render", normalizeSettings({ ...current, ...changes }));
  }

  function changeMaterial(value: Material, preview = false) {
    const materials = { ...getSession().doc.materials };
    for (const index of getIndices?.() ?? [getIndex()]) materials[index] = value;
    commit("materials", normalizeMaterials(materials), preview);
  }

  function changeProperty(key: MaterialProperty, value: ControlValue, preview = false) {
    // Every preview starts from the last committed record for each index.
    // A metal and a glass may share roughness but not transmission or IOR.
    const materials = { ...getSession().doc.materials };
    for (const index of getIndices?.() ?? [getIndex()]) {
      const m = normalizeMaterial(materials[index]);
      if (!supportsProperty(m, key)) continue;
      const next = { ...m, [key]: value };
      if (key === "medium" && value === "emit" && !m.emission) next.emission = 6;
      materials[index] = normalizeMaterial(next);
    }
    commit("materials", materials, preview);
  }
  return {
    inputs,
    currentMaterial,
    applyPreset,
    changeSettings,
    changeMaterial,
    changeProperty,
    cancel() {
      draft = undefined;
    },
  };
}
