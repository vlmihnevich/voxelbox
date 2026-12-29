import type { MeshOptions, MeshKind, MeshVolume } from "../io/mesh-profile.ts";
import type { SpriteOptions } from "../io/sprite-profile.ts";
import { hasKey } from "../model/values.ts";
import { parent, query, required } from "./controls.ts";

type MeshSettings = Omit<MeshOptions, "origin"> & Partial<Pick<MeshOptions, "origin">>;
export type ProfileSettings = MeshSettings | Required<SpriteOptions>;
export type ProfileKind = MeshKind | "iso" | "planar";
export const isProfile = (name: string): name is ProfileKind => hasKey(descriptions, name);
import { meshDefaults } from "../io/mesh-profile.ts";
import { axisInputs } from "./controls.ts";
import { palettePNG } from "./palette-io.ts";
import { zip } from "../io/image-files.ts";

const descriptions = {
  obj: "OBJ с нормалями, MTL и текстурой палитры 256 × 1 в архиве ZIP.",
  ply: "Внешние грани без склейки. Вершины содержат цвет RGB.",
  mc: "Изоповерхность с разбиением треугольников по цвету. До 256 ячеек по каждой оси.",
  cubes: "Каждая ячейка записывается как отдельный куб в PLY. До 150 тысяч вокселей.",
  xyz: "Цветное облако точек PLY. Смещение внутри ячейки задаётся до умножения на масштаб.",
  iso: "Изометрия по границам занятых вокселей. Ракурсы следуют через 90° слева направо.",
  planar: "Спрайт спереди в плоскости XZ. Ближние воксели перекрывают дальние.",
};
const labels = {
  obj: "OBJ и текстура · ZIP",
  cubes: "Отдельные кубы · PLY",
  xyz: "Цветные точки · PLY",
};
const sprite = (kind: string | undefined): kind is "iso" | "planar" =>
  kind === "iso" || kind === "planar";
export const profileMenu = `
  <label hidden>Профиль
    <select id="export-profile"><option value="local">Voxelbox</option><option value="magic">MagicaVoxel</option></select>
  </label>`;
export const profileFields: string = `
  <fieldset id="export-geometry" hidden disabled>
    <label>Масштаб<input type="number" min="0.000001" step="any" max="1000000" id="export-scale" required></label>
    <label>Вертикальная ось<select id="export-axis"><option value="XYZ">Z вверх · XYZ</option><option value="XZ-Y">Y вверх · XZ−Y</option></select></label>
    <label>Грани по часовой стрелке<input id="export-cw" type="checkbox"></label>
    <label>Объединять грани одного цвета<input id="export-merge" type="checkbox"></label>
    <label>Зазор, доля ячейки<input id="export-margin" type="number" min="0" max="1" step="any" required></label>
    <div id="export-offset" hidden><span>Смещение в ячейке</span><div class="axes"></div></div>
  </fieldset>
  <fieldset id="export-sprite" hidden disabled>
    <label>Размер, пикс.<input type="number" min="1" id="export-pixel" required></label>
    <label>Высота блока, пикс.<input type="number" min="1" max="24" value="4" id="export-rise" required></label>
    <label>Ракурсов на листе<select id="export-views"><option>1</option><option>2</option><option>3</option><option selected>4</option></select></label>
    <label>Контур и блики<input id="export-outline" type="checkbox" checked></label>
    <label>Тени<input id="export-shade" type="checkbox" checked></label>
  </fieldset>`;

export function exportProfiles(ref: (key: string) => HTMLElement) {
  function input(key: string) {
    const control = ref(key);
    if (!(control instanceof HTMLInputElement)) throw Error("Ожидалось поле " + key);
    return control;
  }
  function select(key: string) {
    const control = ref(key);
    if (!(control instanceof HTMLSelectElement)) throw Error("Ожидался список " + key);
    return control;
  }
  function group(key: string) {
    const control = ref(key);
    if (!(control instanceof HTMLFieldSetElement)) throw Error("Ожидалась группа " + key);
    return control;
  }
  const offsets = axisInputs(query(ref("offset"), ".axes"), "Смещение", 0, 1);
  for (const input of offsets) {
    input.step = "any";
    input.required = true;
  }
  const profile = select("profile");
  const options = Array.from(
    select("format").options,
    (option) => [option, option.textContent] as const,
  );
  const saved = new Map<ProfileKind, ProfileSettings>();
  let editing: ProfileKind | undefined;
  function visible(key: string, active: boolean) {
    const control = key === "profile" || key === "views" ? select(key) : input(key);
    control.disabled = parent(control).hidden = !active;
  }
  function read(): ProfileSettings | undefined {
    if (!editing) return undefined;
    if (sprite(editing))
      return {
        size: input("pixel").valueAsNumber,
        height: input("rise").valueAsNumber,
        views: Number(select("views").value),
        turn: Number(select("turn").value),
        outline: input("outline").checked,
        shadow: input("shade").checked,
      };
    return {
      scale: input("scale").valueAsNumber,
      axis: select("axis").value === "XYZ" ? "XYZ" : "XZ-Y",
      cw: input("cw").checked,
      margin: input("margin").valueAsNumber,
      merge: input("merge").checked,
      offset: [offsets[0].valueAsNumber, offsets[1].valueAsNumber, offsets[2].valueAsNumber],
    };
  }
  function load(kind: ProfileKind) {
    const previous = saved.get(kind);
    if (sprite(kind)) {
      const iso = kind === "iso";
      const data =
        previous && "size" in previous
          ? previous
          : { size: iso ? 2 : 16, height: 4, views: 4, outline: iso, shadow: true };
      input("pixel").max = iso ? "8" : "32";
      input("pixel").valueAsNumber = data.size;
      input("rise").valueAsNumber = data.height;
      select("views").value = String(data.views);
      input("shade").checked = data.shadow;
      input("outline").checked = data.outline;
      required(parent(input("outline")).firstChild).textContent = iso ? "Контур и блики" : "Контур";
      visible("shade", !iso);
      visible("rise", iso);
      visible("views", iso);
    } else {
      const data = previous && "scale" in previous ? previous : meshDefaults(kind);
      input("scale").valueAsNumber = data.scale;
      select("axis").value = data.axis;
      input("cw").checked = data.cw;
      input("merge").checked = data.merge;
      input("margin").valueAsNumber = data.margin;
      visible("cw", kind !== "xyz");
      visible("merge", kind === "obj");
      visible("margin", kind === "cubes");
      ref("offset").hidden = kind !== "xyz";
      for (const [i, input] of offsets.entries()) {
        input.disabled = kind !== "xyz";
        input.valueAsNumber = data.offset[i];
      }
    }
  }
  function sync(kind: string) {
    visible("profile", Object.hasOwn(descriptions, kind));
    const selected =
      !profile.disabled && profile.value === "magic" && isProfile(kind) ? kind : undefined;
    if (editing !== selected) {
      if (editing) saved.set(editing, required(read()));
      editing = selected;
      if (editing) load(editing);
    }
    for (const [option, label] of options) {
      const next =
        profile.value === "magic" && hasKey(labels, option.value) ? labels[option.value] : label;
      if (option.textContent !== next) option.textContent = next;
    }
    group("geometry").hidden = group("geometry").disabled = !editing || sprite(editing);
    group("sprite").hidden = group("sprite").disabled = !sprite(editing);
    return editing && descriptions[editing];
  }
  return { sync, read };
}

export async function encodeProfileOutput(
  kind: ProfileKind,
  volume: MeshVolume,
  palette: Uint32Array,
  options: ProfileSettings,
) {
  if (sprite(kind)) {
    if (!("size" in options)) throw Error("Ожидались настройки спрайта.");
    const { profileSprite } = await import("../io/sprite-profile.ts");
    const { spritePNG } = await import("../io/image-sprites.ts");
    const data = await spritePNG(profileSprite(kind, volume, palette, options));
    return { data, suffix: "-" + kind + ".png", mime: "image/png" };
  }
  if (!("scale" in options)) throw Error("Ожидались настройки сетки.");
  const { encodeMeshProfile } = await import("../io/mesh-write.ts");
  const { data, materials } = await encodeMeshProfile(kind, volume, palette, options);
  if (kind !== "obj") {
    const suffix = { ply: ".ply", xyz: "-points.ply", cubes: "-cubes.ply", mc: "-mc.ply" }[kind];
    return { data, suffix };
  }
  const files = {
    "model.obj": new Uint8Array(await data.arrayBuffer()),
    "model.mtl": new Uint8Array(await required(materials, "материалы OBJ").arrayBuffer()),
    "model.png": await palettePNG({ palette }),
  };
  return { data: await zip(files), suffix: "-obj.zip", mime: "application/zip" };
}
