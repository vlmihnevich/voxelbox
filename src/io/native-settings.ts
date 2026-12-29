import type { Vec3 } from "../model/volume.ts";
import type { RenderSettings, VoxDictionary } from "../model/materials.ts";
import type { ComponentSource, MaterialTable, ComponentBundle } from "./component-settings.ts";
export type NativeProfile = keyof typeof nativeProfiles;
import { materialToVox, settingsToVox } from "../model/materials.ts";
import { cameraAtOrigin, emptyCameraSlot } from "./vox-camera.ts";
import { collectComponents } from "./component-settings.ts";

export const nativeProfiles = {
  render: "render",
  cameras: "camera",
  materials: "mtl",
  notes: "note",
  shaderPresets: "arg",
} as const;
const origin: Vec3 = [0, 0, 0];
const diffuse = { _rough: "0.1", _ior: "0.3", _ri: "1.3", _d: "0.05" };

// Native text files use the same units as VOX, without Voxelbox's private
// fields. Never include paths to the local environment or shader source.
function renderRecords(render: Partial<RenderSettings>) {
  const records = settingsToVox(render);
  for (const record of records) {
    for (const field of Object.keys(record))
      if (field.startsWith("_vb_") || ["_sw", "_aa", "_path"].includes(field)) delete record[field];
    if (record._type === "_lens") record._fov ??= "45";
  }
  return records;
}

function materialRecords(materials: MaterialTable) {
  const records = Object.entries(materials).map(([id, material]) => {
    if (!material) return { _id: id, ...diffuse };
    const { _spec, _vb_flux, _vb_emission, ...record } = materialToVox(material);
    if (record._ri) record._ior = String(Number((Number(record._ri) - 1).toFixed(8)));
    return { _id: id, ...record };
  });
  // Slot 256 is present in full native dumps. It has no editable voxel index.
  if (records.length === 255) records.push({ _id: "256", ...diffuse });
  return records;
}

function exportRecords(key: NativeProfile, checked: ComponentBundle): (VoxDictionary | string[])[] {
  switch (key) {
    case "materials":
      if (checked.materials) return materialRecords(checked.materials);
      break;
    case "render":
      if (checked.render) return renderRecords(checked.render);
      break;
    case "cameras": {
      const value = checked.cameras;
      if (!value) break;
      if (!Object.keys(value).length) throw Error("Выберите хотя бы один ракурс.");
      return Array.from({ length: 10 }, (_, id) => ({
        _id: String(id),
        ...(value[id] ? cameraAtOrigin(value[id], origin) : emptyCameraSlot),
      }));
    }
    case "notes": {
      const value = checked.notes;
      if (!value) break;
      if (value.slice(32).some(Boolean))
        throw Error("В TXT помещаются 32 строки заметок. Для всех строк выберите JSON.");
      return [Array.from({ length: 32 }, (_, i) => value[i] ?? "")];
    }
    case "shaderPresets": {
      const value = checked.shaderPresets;
      if (!value) break;
      if (value.length !== 1 || !value[0].values.length)
        throw Error("Выберите один непустой набор аргументов.");
      return [
        value[0].values.map((number) => {
          const fixed = number.toFixed(6);
          return Number(fixed) === number ? fixed : String(number);
        }),
      ];
    }
  }
  throw Error("Выберите компонент MagicaVoxel.");
}

export function encodeNativeSettings(
  source: ComponentSource,
  key: NativeProfile,
  indices?: readonly number[],
) {
  if (!Object.hasOwn(nativeProfiles, key)) throw Error("Выберите компонент MagicaVoxel.");
  const checked = collectComponents(source, [key], indices);
  const lines: string[] = [];
  for (const record of exportRecords(key, checked)) {
    lines.push(nativeProfiles[key] + " : {");
    for (const [field, value] of Object.entries(record)) {
      if (/['\x00-\x1f\x7f]/.test(value))
        throw Error(
          "Для заметок с апострофами, переносами строк или управляющими знаками выберите JSON.",
        );
      const prefix = Array.isArray(record) ? "" : field + " = ";
      lines.push("    " + prefix + "'" + value + "'");
    }
    lines.push("}");
  }
  return lines.join("\r\n") + "\r\n";
}
