import { bindFileAction } from "./file-commands.ts";
import type { EditorContext } from "./context.ts";
import type { EditorSession } from "../editor/session.ts";
import type { MeshVolume } from "../io/mesh-profile.ts";
import { isProfile, type ProfileSettings } from "./export-profiles.ts";
import { hasKey, errorText } from "../model/values.ts";
import { select, input, button, parent, query, required } from "./controls.ts";

type ExportContext = Pick<
  EditorContext,
  "getProject" | "getSession" | "getVolume" | "download" | "status" | "canvas"
> & { captureImage(): Promise<ImageBitmapSource | undefined> };
type ExportFile = { data: Blob | Uint8Array; suffix: string; mime?: string };
type FileKind = keyof typeof descriptions;
type Scope = "mask" | "current" | "scene" | "selected" | "model";
function selectedScope(): Scope {
  const value = select("export-scope").value;
  if (
    value === "mask" ||
    value === "current" ||
    value === "scene" ||
    value === "selected" ||
    value === "model"
  )
    return value;
  throw Error("Неизвестная область экспорта.");
}
function selectedKind(): FileKind {
  const value = select("export-format").value;
  if (!hasKey(descriptions, value)) throw Error("Выберите формат из списка экспорта.");
  return value;
}
function plane() {
  const value = select("export-plane").value;
  if (
    value === "front" ||
    value === "back" ||
    value === "left" ||
    value === "right" ||
    value === "bottom" ||
    value === "top"
  )
    return value;
  throw Error("Неизвестный ракурс.");
}
import { exportItems, exportVolume } from "../scene/export.ts";
import { mergeBoxes } from "../scene/transform.ts";
import { VoxelVolume } from "../model/volume.ts";
import { exportSlices, zip, jpegSnapshot } from "../io/image-files.ts";
import { $ } from "./controls.ts";
import { filePreferences, rememberFilePreferences } from "./file-preferences.ts";
import { localArchive, safeName } from "./file-local.ts";
import { keys } from "./bindings.ts";
import { profileMenu, profileFields, exportProfiles, encodeProfileOutput } from "./export-profiles.ts";

const template = `
<form>
  <h2 id="export-title">Экспорт модели</h2>
  <label>Формат
    <select id="export-format">
      <optgroup label="Изображения">
        <option value="jpeg">Снимок · JPEG</option>
        <option value="iso" selected>Изометрия · PNG</option>
        <option value="planar">2D-спрайт · PNG</option>
        <option value="slices">Лист срезов · PNG</option>
        <option value="slices-zip">Отдельные срезы · ZIP</option>
      </optgroup>
      <optgroup label="Геометрия">
        <option value="obj">Поверхность · OBJ</option>
        <option value="obj-mtl">OBJ и материалы · ZIP</option>
        <option value="ply">Поверхность · PLY</option>
        <option value="mc">Marching Cubes · PLY</option>
        <option value="cubes">Отдельные кубы · OBJ</option>
        <option value="xyz">Цветные точки · XYZ</option>
      </optgroup>
      <optgroup label="Воксели">
        <option value="qb">Qubicle Binary · QB</option>
        <option value="xraw">Палитра 8 бит · XRAW</option>
        <option value="slab">SLAB6 · VOX</option>
      </optgroup>
    </select>
  </label>
  ${profileMenu}
  <fieldset id="export-jpeg" hidden disabled>
    <label>Качество, %<input id="export-quality" type="number" min="1" max="100" value="92" required></label>
    <label>Прозрачные участки<select id="export-background">
      <option value="white">Белый фон</option><option value="stage">Фон сцены</option><option value="color">Другой цвет</option>
    </select></label>
    <label hidden>Цвет фона<input type="color" id="export-matte" value="#384452"></label>
  </fieldset>
  <label>Область
    <select id="export-scope">
      <option value="current">Текущий вид</option>
      <option value="model">Активная модель</option>
      <option value="mask">Выделенные воксели</option>
      <option value="selected">Выбранные объекты</option>
      <option value="scene">Видимая сцена</option>
    </select>
  </label>
  <label>В локальных координатах<input id="export-local" type="checkbox"></label>
  <label>Ракурс
    <select id="export-plane"><option value="top">Сверху</option><option value="front">Спереди</option>
      <option value="right">Справа</option><option value="left">Слева</option>
      <option value="back">Сзади</option><option value="bottom">Снизу</option></select>
  </label>
  <label>Поворот
    <select id="export-turn"><option value="0">0°</option><option value="1">90°</option>
      <option value="2">180°</option><option value="3">270°</option></select>
  </label>
  <label>Увеличение
    <select id="export-factor"><option value="1">1×</option><option value="2">2×</option>
      <option value="4">4×</option><option value="8">8×</option></select>
  </label>
  ${profileFields}
  <p class="hint" id="export-help"></p>
  <p id="export-problem" role="alert"></p>
  <div class="row">
    <button id="export-cancel" type="button">Отмена</button>
    <button class="primary" id="export-confirm">Скачать</button>
  </div>
</form>`;

const descriptions = {
  jpeg: "Текущий вид без направляющих и интерфейса. В рендере сохранится рассчитанный кадр. JPEG заменяет прозрачность фоном.",
  iso: "Изометрия 2:1 с затенением граней. Фон прозрачный.",
  planar: "Один пиксель на ячейку. Цвет берётся с ближайшей видимой поверхности.",
  slices: "Срезы по Z на одном листе. Размер сетки входит в имя файла.",
  "slices-zip": "PNG по возрастанию Z в одном архиве. Включены пустые срезы.",
  obj: "Четырёхугольные грани с RGB в вершинах.",
  "obj-mtl": "Модель и библиотека материалов Kd в одном архиве.",
  ply: "Полигональная поверхность и 8-битный цвет вершин.",
  mc: "Треугольная изоповерхность с цветом вершин. До 256 ячеек по каждой оси.",
  cubes: "Отдельный объект на каждую ячейку, включая внутренние грани. До 150 тысяч вокселей.",
  xyz: "Шесть целых чисел в строке. Координаты X Y Z и цвет R G B.",
  qb: "Одна матрица Qubicle Binary 1.1 без сжатия. Вертикальная ось Y.",
  xraw: "Восьмибитные индексы палитры и 256 цветов RGBA.",
  slab: "Направление Z сверху вниз. По 6 бит на канал цвета. Формат SLAB6 отличается от MagicaVoxel VOX.",
};

async function encode(
  kind: Exclude<FileKind, "jpeg">,
  volume: MeshVolume,
  palette: Uint32Array,
  name: string,
  profile?: ProfileSettings,
): Promise<ExportFile> {
  if (!volume.count) throw new Error("Область не содержит видимых вокселей.");
  if (profile && isProfile(kind)) return encodeProfileOutput(kind, volume, palette, profile);
  if (kind === "slices" || kind === "slices-zip")
    return exportSlices(volume, palette, kind === "slices-zip");
  if (kind === "iso" || kind === "planar") {
    const { isoSprite, planarSprite, spritePNG } = await import("../io/image-sprites.ts");
    const sprite =
      kind === "iso"
        ? isoSprite(volume, palette, Number(select("export-turn").value))
        : planarSprite(volume, palette, plane());
    const data = await spritePNG(sprite, Number(select("export-factor").value));
    return { data, suffix: "-" + kind + ".png", mime: "image/png" };
  }
  if (kind === "xraw" || kind === "qb" || kind === "slab") {
    const { encodeXRaw, encodeQB, encodeSlab } = await import("../io/volume-formats.ts");
    const data = { qb: encodeQB, xraw: encodeXRaw, slab: encodeSlab }[kind](volume, palette, name);
    return { data, suffix: kind === "slab" ? ".slab.vox" : "." + kind };
  }
  const { encodeSurface, encodeMarching, encodeXYZ } = await import("../io/mesh-write.ts");
  if (kind === "xyz") return { data: encodeXYZ(volume, palette), suffix: ".xyz" };
  if (kind === "mc") return { data: await encodeMarching(volume, palette), suffix: "-mc.ply" };
  if (kind === "obj-mtl") {
    const { data, materials } = encodeSurface(volume, palette, "obj", "model.mtl");
    const files = {
      "model.obj": new Uint8Array(await data.arrayBuffer()),
      "model.mtl": new Uint8Array(await required(materials, "материалы OBJ").arrayBuffer()),
    };
    return { data: await zip(files), suffix: "-obj.zip", mime: "application/zip" };
  }
  return {
    data: encodeSurface(volume, palette, kind).data,
    suffix: kind === "cubes" ? "-cubes.obj" : "." + kind,
  };
}

function maskVolume(session: EditorSession) {
  const part = session.fragment();
  if (!part) throw new Error("Сначала выделите воксели активного слоя.");
  const volume = new VoxelVolume(part.size);
  for (const cell of part.cells) volume.set(...cell);
  return volume;
}

export function exportDialog({
  getProject,
  getVolume,
  getSession,
  download,
  status,
  captureImage,
  canvas,
}: ExportContext) {
  const dialog = document.createElement("dialog");
  dialog.id = "exchange-export";
  dialog.setAttribute("aria-labelledby", "export-title");
  dialog.innerHTML = template;
  document.body.append(dialog);
  const ref = (key: string) => $("export-" + key);
  const profiles = exportProfiles(ref);
  function sync() {
    const kind = selectedKind();
    const detailProfile = profiles.sync(kind);
    const scope = selectedScope();
    const photo = kind === "jpeg";
    $("export-jpeg", "fieldset").disabled = $("export-jpeg", "fieldset").hidden = !photo;
    parent(input("export-matte")).hidden = select("export-background").value !== "color";
    parent(ref("scope")).hidden = photo;
    parent(ref("plane")).hidden = kind !== "planar" || !!detailProfile;
    parent(ref("turn")).hidden = kind !== "iso";
    parent(ref("factor")).hidden = !!detailProfile || (kind !== "iso" && kind !== "planar");
    parent(input("export-local")).hidden = photo || !["selected", "scene"].includes(scope);
    const individual = !parent(input("export-local")).hidden && input("export-local").checked;
    const detail = individual
      ? " ZIP с отдельными видимыми объектами текущего кадра без связей, анимации, поворота и смещения."
      : "";
    ref("help").textContent = (detailProfile ?? descriptions[kind]) + detail;
    button("export-confirm").textContent =
      individual || (detailProfile && kind === "obj") || kind === "obj-mtl" || kind === "slices-zip"
        ? "Скачать ZIP"
        : "Скачать";
    ref("problem").textContent = "";
  }
  async function save(
    kind: FileKind,
    scope: Scope,
    local: boolean,
    active = () => true,
    profile?: ProfileSettings,
  ) {
    const name = safeName($("filename").textContent.replace(/\.[^.]+$/, "")) || "Voxelbox";
    const palette = getSession().doc.palette;
    if (kind === "jpeg") {
      const choice = select("export-background").value;
      const style = getComputedStyle(parent(canvas));
      const stage =
        style.backgroundColor === "rgba(0, 0, 0, 0)"
          ? style.getPropertyValue("--stage").trim()
          : style.backgroundColor;
      const matte =
        choice === "color" ? input("export-matte").value : choice === "stage" ? stage : "#ffffff";
      const quality = input("export-quality").valueAsNumber;
      const image = await jpegSnapshot(required(await captureImage(), "изображение"), quality, matte);
      if (!active()) return;
      download(image, name + ".jpg", "image/jpeg");
      status("Снимок JPEG подготовлен");
      return;
    }
    if (local && ["selected", "scene"].includes(scope)) {
      const archive = await localArchive(getProject(), scope, (item, label) => {
        if (!active()) throw Error("Экспорт отменён.");
        return encode(kind, item.doc.visibleVolume, palette, label, profile);
      });
      if (!active()) return;
      download(archive, name + "-local.zip", "application/zip");
    } else {
      const volume =
        scope === "current"
          ? getVolume()
          : scope === "mask"
            ? maskVolume(getSession())
            : exportVolume(getProject(), scope);
      if (profile && "scale" in profile) {
        const project = getProject();
        if (scope === "selected")
          profile.origin = required(mergeBoxes(exportItems(project, true).map((item) => item.box))).min;
        else if (
          scope === "scene" ||
          (scope === "current" && volume !== project.session.doc.visibleVolume)
        )
          profile.origin = project.graph.box.min;
      }
      const { data, suffix, mime } = await encode(kind, volume, palette, name, profile);
      if (!active()) return;
      download(data, name + suffix, mime);
    }
    status("Файл подготовлен для скачивания");
  }
  function defaults(): [Scope, boolean] {
    const { export_sel, export_local } = filePreferences(getProject());
    const scope = export_sel ? "selected" : export_local ? "scene" : "current";
    return [scope, export_local];
  }
  const form = query<HTMLFormElement>(dialog, "form");
  // A cancelled encode may finish after this same dialog has been reopened.
  // Its result no longer owns the download, preferences or form controls.
  let opening = 0;
  form.onchange = sync;
  form.onsubmit = async (event) => {
    event.preventDefault();
    const project = getProject(),
      request = opening;
    const active = () => dialog.open && opening === request && project === getProject();
    button("export-confirm").disabled = true;
    try {
      const kind = selectedKind(),
        scope = selectedScope();
      const local = input("export-local").checked;
      await save(kind, scope, local, active, profiles.read());
      if (!active()) return;
      if (kind !== "jpeg" && ["scene", "selected"].includes(scope))
        rememberFilePreferences(project, { export_sel: scope === "selected", export_local: local });
      dialog.close();
    } catch (error) {
      if (active()) ref("problem").textContent = errorText(error);
    } finally {
      if (request === opening) button("export-confirm").disabled = false;
    }
  };
  ref("cancel").onclick = () => dialog.close();
  function openExport(kind?: string) {
    select("export-profile").value = kind || keys.profile === "magic" ? "magic" : "local";
    if (kind != null) {
      if (!Object.hasOwn(descriptions, kind)) throw Error("Выберите формат из списка экспорта.");
      select("export-format").value = kind;
    }
    opening++;
    button("export-confirm").disabled = false;
    [select("export-scope").value, input("export-local").checked] = defaults();
    sync();
    dialog.showModal();
    return true;
  }
  bindFileAction("export-more", () => openExport());
  bindFileAction("export-jpeg-file", () => openExport("jpeg"));
  for (const kind of ["obj", "ply", "slices"] as const)
    bindFileAction(`export-${kind}`, () =>
      save(kind, ...defaults()).catch((error: unknown) => status(errorText(error))),
    );
  return openExport;
}
