import { markExample } from "./i18n/examples.ts";
import { locale, translate } from "./i18n/locale.ts";
import { bindFileAction } from "./file-commands.ts";
import type { WorkspaceView } from "../io/project.ts";
import type { DocumentFormat } from "../io/document-transfer.ts";
import type { EncodeWorkspace } from "./document-save.ts";
import type { EditorContext } from "./context.ts";
import type { HistoryEntry } from "../editor/history.ts";
import { errorText, isRecord } from "../model/values.ts";
import { resources } from "../io/component-settings.ts";
import { button, input } from "./controls.ts";

type FileContext = Pick<EditorContext, "getProject" | "getSession" | "refresh" | "status"> & {
  replace(project: Project, view: WorkspaceView): void;
  getView(): WorkspaceView;
  capturePNG(): Promise<Blob | undefined>;
  importFiles(files: File[]): Promise<boolean>;
  importSprites(files: File[]): Promise<boolean>;
};
type ReadStored = () => Uint8Array | Promise<Uint8Array>;
type BeforeReplace = () => unknown;
type OpenOptions = {
  guard?: () => void;
  beforeReplace?: BeforeReplace;
  builtIn?: boolean;
  link?: string;
};
function aborted(error: unknown) {
  return isRecord(error) && error.name === "AbortError";
}
import { captureWorkspace } from "./document-save.ts";
import { encodeVox } from "../io/vox.ts";
import { encodeProfile, profileScene } from "../io/component-profile.ts";
import { filePreferences, resourceSettings } from "./file-preferences.ts";
import { VoxelDocument } from "../model/document.ts";
import { VoxelVolume } from "../model/volume.ts";
import { artistPalette } from "../model/palette.ts";
import type { Lesson } from "./manual/request.ts";
import { chooseExample } from "./example-gallery.ts";
import { exampleHref, rememberExample } from "./example-link.ts";
import { Project } from "../scene/project.ts";
import { saveBackup, backups } from "../io/recovery.ts";
import { askSize, promptDialog } from "./dialogs.ts";
import { $ } from "./controls.ts";
import { download } from "./download.ts";
import { readDocument } from "./document-open.ts";

const extension = (name: string) => name.toLowerCase().split(".").pop();
const basename = (name: string) => name.replace(/\.[^.]+$/u, "");
const newId = () => Date.now() + "-" + Math.random().toString(36).slice(2);

async function write(encode: EncodeWorkspace, filename: string, handle: FileSystemFileHandle | null) {
  // Request the picker in the initiating gesture. Cancellation leaves the
  // snapshot unused, and no writable is opened until encoding succeeds.
  let target = handle;
  if (!target) {
    if (!window.showSaveFilePicker || window.top !== window.self) {
      download(await encode(), filename);
      return { name: filename, handle: null };
    }
    target = await window.showSaveFilePicker({
      suggestedName: filename,
      types: [
        {
          description: translate("Проект Voxelbox"),
          accept: { "application/octet-stream": [".vbox"] },
        },
      ],
    });
  }
  const bytes = await encode();
  const stream = await target.createWritable();
  try {
    await stream.write(bytes);
    await stream.close();
  } catch (error) {
    try {
      await stream.abort();
    } catch {
      /* The browser may already have aborted. */
    }
    throw error;
  }
  return { name: target.name, handle: target };
}

export function fileActions({
  getProject,
  getSession,
  replace,
  getView,
  refresh,
  status,
  capturePNG,
  importFiles,
  importSprites,
}: FileContext) {
  markExample(getProject());
  // Only a new project or a bundled example has a localizable suggestion.
  // Once opened from disk, named or saved, a filename is user data.
  let nameSource = "Маяк.vbox",
    localized = true,
    handle: FileSystemFileHandle | null = null,
    saving = false,
    loading = false;
  let timer: ReturnType<typeof setTimeout> | undefined,
    queued: { entry: HistoryEntry } | undefined,
    sessionId = newId();
  const capture = (project: Project) => captureWorkspace(project.doc.snapshot(), getView());
  const filename = () => (localized ? translate(basename(nameSource)) + ".vbox" : nameSource);

  function failure(error: unknown) {
    if (!aborted(error)) status(errorText(error) || "Не удалось обработать файл.");
    return false;
  }
  async function save(as = false) {
    if (saving) return false;
    const project = getProject();
    project.journal.endStroke();
    const entry = project.current;
    saving = true;
    button("save").disabled = true;
    try {
      const file = await write(capture(project), filename(), as ? null : handle);
      if (project !== getProject()) return false;
      nameSource = file.name;
      localized = false;
      handle = file.handle;
      project.saved = entry;
      status(handle ? "Проект сохранён" : "Проект передан браузеру для скачивания");
      return !project.dirty;
    } catch (e) {
      return failure(e);
    } finally {
      saving = false;
      refresh();
    }
  }
  async function canReplace(guard?: () => void) {
    if (saving) {
      status("Дождитесь завершения сохранения.");
      return false;
    }
    if (!getProject().dirty) return true;
    const decision = await promptDialog(
      "Сохранить проект?",
      filename() + " содержит несохранённые изменения.",
      [
        ["save", "Сохранить", "primary"],
        ["discard", "Не сохранять"],
        ["cancel", "Отмена"],
      ],
    );
    guard?.();
    return decision === "discard" || (decision === "save" && (await save()));
  }
  async function openProject(
    project: Project,
    name: string,
    view: WorkspaceView = {},
    warnings: readonly string[] = [],
    recovered = false,
    { guard, beforeReplace, builtIn = false, link }: OpenOptions = {},
  ) {
    if (warnings.length) {
      const ok = await promptDialog(
        "Импорт копии VOX",
        warnings.join("\n") + "\n\nИсходный файл сохранится без изменений.",
        [
          ["open", "Открыть копию", "primary"],
          ["cancel", "Отмена"],
        ],
      );
      if (!ok) return false;
    }
    guard?.();
    if (!(await canReplace(guard))) return false;
    guard?.();
    if (beforeReplace) {
      await beforeReplace();
      guard?.();
    }
    clearTimeout(timer);
    sessionId = newId();
    queued = undefined;
    handle = null;
    nameSource = name;
    localized = builtIn;
    if (builtIn) markExample(project);
    replace(project, view);
    rememberExample(link);
    if (recovered) project.saved = Symbol();
    refresh();
    status(recovered ? "Восстановлена копия. Сохраните её в файл." : "Открыт " + filename());
    return true;
  }
  async function openDocument(
    doc: VoxelDocument,
    name = translate("Модель") + ".vbox",
    builtIn = false,
  ) {
    try {
      return await openProject(
        new Project(doc, builtIn ? translate(basename(name)) : basename(name)),
        basename(name) + ".vbox",
        {},
        [],
        false,
        { builtIn },
      );
    } catch (e) {
      return failure(e);
    }
  }
  function replacementGuard() {
    const owner = getProject(),
      revision = owner.doc.revision,
      entry = owner.current,
      host = document.querySelector("dialog[open]");
    // Even an edit followed by Undo invalidates the original request.
    // Never apply an old discard decision to a different document.
    return function guard() {
      if (
        owner !== getProject() ||
        owner.doc.revision !== revision ||
        owner.current !== entry ||
        owner.journal.strokeOwner ||
        document.querySelector("dialog[open]") !== host
      )
        throw Error("Проект изменился. Повторите открытие.");
    };
  }
  async function loadDocument(
    read: ReadStored | (() => File),
    format: DocumentFormat,
    name: string,
    recovered = false,
    beforeReplace?: BeforeReplace,
  ) {
    const guard = replacementGuard();
    const source = await read();
    guard();
    const result = await readDocument(
      source,
      format,
      guard,
      source instanceof Uint8Array ? name : source.name,
    );
    guard();
    if ("slab" in result) {
      if (source instanceof Uint8Array) throw Error("Нужен файл SLAB6.");
      return importFiles([source]);
    }
    return openProject(new Project(result.data), name, result.view, result.warnings, recovered, {
      guard,
      ...(beforeReplace && { beforeReplace }),
    });
  }
  async function openStored(
    read: ReadStored,
    name: string,
    recovered = false,
    beforeReplace?: BeforeReplace,
  ) {
    if (loading) return false;
    loading = true;
    try {
      return await loadDocument(read, "vbox", name, recovered, beforeReplace);
    } catch (error) {
      if (aborted(error)) return false;
      throw error;
    } finally {
      loading = false;
    }
  }
  async function openFiles(list: ArrayLike<File>) {
    const files = Array.from(list);
    if (!files.length || loading) return false;
    loading = true;
    try {
      const file = files[0],
        ext = extension(file.name);
      if (files.length > 1 && files.every((f) => /\.(png|webp|jpe?g|vox|vbox)$/i.test(f.name))) {
        const images = files.every((f) => /\.(png|webp|jpe?g)$/i.test(f.name));
        const choice = await promptDialog(
          "Импорт набора",
          "Файлов · " + files.length + ". Порядок определяется именами.",
          [
            ["frames", "Кадры анимации", "primary"],
            ...(images ? ([["slices", "Срезы по Z"]] as const) : []),
            ["cancel", "Отмена"],
          ],
        );
        if (!choice) return false;
        return choice === "frames" ? await importSprites(files) : await importFiles(files);
      }
      if ((ext !== "vox" && ext !== "vbox") || files.length > 1) return await importFiles(files);
      const name = ext === "vox" ? basename(file.name) + ".vbox" : file.name;
      return await loadDocument(() => file, ext, name);
    } catch (e) {
      if (aborted(e)) status("Открытие отменено.");
      return failure(e);
    } finally {
      loading = false;
    }
  }
  async function recover() {
    try {
      const entries = await backups();
      if (!entries.length) {
        status("В этом браузере пока нет резервных копий.");
        return;
      }
      const source = await promptDialog(
        "Восстановить проект",
        "Локальные копии хранятся в этом браузере.",
        [
          ["restore", "Восстановить", "primary"],
          ["cancel", "Отмена"],
        ],
        (form) => {
          const select = document.createElement("select");
          select.style.width = "100%";
          select.setAttribute("aria-label", "Резервная копия");
          entries.forEach(({ date, name }, i) =>
            select.append(
              new Option(name + " · " + new Date(date).toLocaleString(locale()), String(i)),
            ),
          );
          form.append(select);
          return () => entries[+select.value];
        },
      );
      if (!source) return;
      return await openStored(
        () => source.bytes,
        basename(source.name) + translate(" — копия") + ".vbox",
        true,
      );
    } catch (e) {
      return failure(e);
    }
  }
  function scheduleBackup() {
    const p = getProject();
    if (!p.dirty) {
      clearTimeout(timer);
      queued = undefined;
      return;
    }
    if (p.current === queued?.entry || p.journal.strokeOwner) return;
    const id = sessionId;
    const request = { entry: p.current };
    queued = request;
    clearTimeout(timer);
    timer = setTimeout(async () => {
      if (request !== queued || id !== sessionId) return;
      if (p.journal.strokeOwner) {
        queued = undefined;
        return;
      }
      try {
        const encode = capture(p);
        const backup = { id, name: filename(), date: Date.now(), bytes: await encode() };
        // An edit, including Undo back to the same entry, can start a new
        // request while an older worker is still encoding this session.
        if (request === queued && id === sessionId) await saveBackup(backup);
      } catch (e) {
        if (request !== queued || id !== sessionId) return;
        queued = undefined;
        status("Не удалось записать резервную копию. " + errorText(e));
      }
    }, 1250);
  }

  bindFileAction("new", async () => {
    const size = await askSize();
    if (size)
      await openDocument(
        new VoxelDocument(new VoxelVolume(size), artistPalette()),
        "Без названия.vbox",
        true,
      );
  });
  async function openExample(lesson?: Lesson) {
    const guard = replacementGuard();
    try {
      const sample = await chooseExample(lesson);
      if (!sample) return false;
      if (lesson?.worldCamera !== undefined && sample.view.mode === "world") {
        const camera = sample.data.cameras[lesson.worldCamera];
        if (camera) sample.view.camera = camera;
      }
      if (lesson?.recipe) {
        const { applyLesson } = await import("./manual/lessons.ts");
        applyLesson(sample, lesson.recipe, lesson.movie?.size);
      }
      guard();
      return await openProject(
        new Project(sample.data),
        sample.name + ".vbox",
        sample.view,
        [],
        false,
        {
          guard,
          builtIn: true,
          // A lesson changes the render setup, so a plain link to the
          // example would not bring the reader back to the same scene.
          ...(!lesson?.recipe &&
            !lesson?.tour && {
              link: exampleHref({
                id: sample.id,
                plan: sample.plan,
                ...(lesson?.worldCamera !== undefined && { worldCamera: lesson.worldCamera }),
              }),
            }),
        },
      );
    } catch (error) {
      return failure(error);
    }
  }
  bindFileAction("demo", () => openExample());
  bindFileAction("recover", recover);
  input("input").accept =
    ".vox,.vbox,.qb,.xraw,.slab,.xyz,.obj,.ply,.mtl,.png,.jpg,.jpeg,.webp,.bmp,.gif,.zip";
  input("input").multiple = true;
  bindFileAction("open", () => input("input").click());
  input("input").onchange = () => {
    const field = input("input");
    const files = Array.from(field.files ?? []);
    field.value = "";
    openFiles(files);
  };
  button("save").onclick = () => save();
  bindFileAction("save-as", () => save(true));
  bindFileAction("export", () => {
    try {
      const { doc } = getSession();
      download(
        encodeVox({ volume: doc.visibleVolume, palette: doc.palette }),
        basename(filename()) + ".vox",
      );
      status("Видимые слои текущей модели экспортированы в VOX 150");
    } catch (e) {
      failure(e);
    }
  });
  bindFileAction("export-scene", () => {
    try {
      const project = getProject();
      const preferences = filePreferences(project);
      const keys = resources.filter((key) => preferences[resourceSettings[key]]);
      const scene = profileScene(project, "scene", keys);
      download(
        encodeProfile(scene.data, { palette: preferences.save_pal }),
        basename(filename()) + "-scene.vox",
      );
      status(
        keys.length === Object.keys(resourceSettings).length
          ? "Сцена VOX 200 сохранена. Внутри моделей объединены видимые слои."
          : "Сцена VOX 200 сохранена с ограничениями из «Настроить VOX».",
      );
    } catch (e) {
      failure(e);
    }
  });
  bindFileAction("export-png", async () => {
    try {
      const blob = await capturePNG();
      if (blob) download(blob, basename(filename()) + ".png");
    } catch (e) {
      failure(e);
    }
  });
  window.addEventListener("dragover", (e) => {
    if (e.dataTransfer?.types.includes("Files")) e.preventDefault();
  });
  window.addEventListener("drop", (e) => {
    if (!e.defaultPrevented && e.dataTransfer?.files.length) {
      e.preventDefault();
      openFiles(e.dataTransfer.files);
    }
  });
  window.addEventListener("beforeunload", (e) => {
    if (getProject().dirty) {
      e.preventDefault();
      const legacy: { returnValue: string } = e;
      legacy.returnValue = "";
    }
  });
  return {
    openDocument,
    openExample,
    openProject,
    openStored,
    openFiles,
    save,
    // Only change the suggested download name. An earlier file handle must
    // never be reused for a project the user has given a different name.
    suggestName(value?: string) {
      if (value != null) {
        if (saving || loading) throw Error("Дождитесь завершения операции с файлом.");
        const name = value
          .trim()
          .replace(/\.vbox$/i, "")
          .trim();
        if (!name || name.length > 96 || /^[.]+$/.test(name) || /[\\/:*?"<>|\u0000-\u001f]/.test(name))
          throw Error("Укажите имя файла без пути, до 96 знаков.");
        if (localized || nameSource !== name + ".vbox") {
          nameSource = name + ".vbox";
          localized = false;
          handle = null;
          refresh();
        }
      }
      return filename();
    },
    render() {
      const name = filename();
      $("filename").textContent = name;
      $("filename").title = name;
      button("save").disabled = saving;

      scheduleBackup();
    },
  };
}
