import { locale, translate } from "./i18n/locale.ts";
import { bindFileAction } from "./file-commands.ts";
import type { EditorContext } from "./context.ts";
import type { fileActions } from "./files.ts";
import { hasKey } from "../model/values.ts";
import {
  changeProject,
  filterEntries,
  listProjects,
  readPreview,
  readProject,
  saveProject,
  uniqueName,
  type CatalogEntry,
  type CatalogSnapshot,
} from "../io/catalog.ts";
import { backups, type Backup } from "../io/recovery.ts";
import { decodeWorkspace, type WorkspaceView } from "../io/project.ts";
import { captureWorkspace } from "./document-save.ts";
import { decodeSceneVox, encodeSceneVox } from "../io/vox-scene.ts";
import { VoxelDocument } from "../model/document.ts";
import { VoxelVolume, type Vec3 } from "../model/volume.ts";
import { artistPalette } from "../model/palette.ts";
import { Project } from "../scene/project.ts";
import { projectPixels } from "../view/project-preview.ts";
import {
  $,
  axisInputs,
  setAxes,
  press,
  required,
  query as find,
  input,
  button as getButton,
  select as getSelect,
  eventElement,
} from "./controls.ts";
import { promptDialog } from "./dialogs.ts";
import { icon } from "./icons.ts";

type Item = CatalogEntry | (Backup & { length: number; preview?: string });
type Tab = keyof typeof tips;
type ProjectOptions = Pick<EditorContext, "getProject" | "download" | "status"> & {
  files: Pick<ReturnType<typeof fileActions>, "openStored">;
  getView(): WorkspaceView;
};

const template = `
  <div class="pr-head">
    <h2 id="pr-title">Проекты</h2><span>В этом браузере</span>
    <div class="pr-tools">
      <button id="pr-new"><i data-icon="new"></i>Новый</button>
      <button id="pr-import" title="Добавить файлы VOX и VBOX в библиотеку"><i data-icon="open"></i>Импорт</button>
      <input id="pr-input" type="file" multiple accept=".vox,.vbox" hidden>
      <button id="pr-save" class="primary"><i data-icon="save"></i>Сохранить текущий</button>
    </div>
    <button id="pr-close" class="flat" aria-label="Закрыть проекты"><i data-icon="close"></i></button>
  </div>
  <div class="pr-filters">
    <div class="pr-tabs" role="group" aria-label="Разделы">
      <button data-page="all" autofocus>Все</button><button data-page="recent">Недавние</button>
      <button data-page="backup">Автокопии</button><button data-page="trash">Корзина</button>
    </div>
    <input type="search" id="pr-query" placeholder="Найти проект" aria-label="Найти проект">
    <select id="pr-sort" aria-label="Сортировка">
      <option value="date">По дате</option><option value="name">По названию</option><option value="size">По размеру</option>
    </select>
    <button id="pr-refresh" class="flat" aria-label="Обновить список" title="Обновить список"><i data-icon="rotate"></i></button>
  </div>
  <div id="pr-content">
    <div id="pr-items" role="listbox" aria-label="Список проектов"></div>
    <div id="pr-empty" hidden><div></div><strong></strong><p></p></div>
  </div>
  <div id="pr-selection" hidden>
    <div class="pr-meta">
      <strong id="pr-name"></strong>
      <button id="pr-rename" class="flat" aria-label="Переименовать" title="Переименовать (F2)"><i data-icon="save-as"></i></button>
      <span id="pr-info"></span>
    </div>
    <div class="pr-actions">
      <button id="pr-open" class="primary">Открыть</button>
      <button id="pr-copy" title="Дублировать сохранённый проект"><i data-icon="copy"></i>Дублировать</button>
      <button id="pr-update" title="Заменить выбранный проект снимком из редактора">Заменить…</button>
      <button id="pr-previous"><i data-icon="history"></i>Прошлая версия</button>
      <button id="pr-keep">В библиотеку</button>
      <button id="pr-restore" class="primary">Восстановить</button>
      <div class="pr-export">
        <button id="pr-vbox" aria-label="Скачать VBOX" title="Скачать весь проект VBOX"><i data-icon="export"></i>VBOX</button>
        <button id="pr-vox" aria-label="Скачать VOX" title="Скачать сцену VOX 200 с объединёнными слоями моделей">VOX</button>
      </div>
      <button id="pr-trash" class="flat" aria-label="В корзину" title="В корзину (Delete)"><i data-icon="trash"></i></button>
      <button id="pr-purge">Удалить навсегда…</button>
    </div>
  </div>
  <div class="pr-status">
    <span id="pr-message" role="status"></span>
    <button id="pr-stop" hidden>Остановить</button>
    <div class="pr-pages">
      <button id="pr-back" class="flat" aria-label="Предыдущая страница" hidden><i data-icon="prev"></i></button>
      <span id="pr-count"></span>
      <button id="pr-next" class="flat" aria-label="Следующая страница" hidden><i data-icon="next"></i></button>
    </div>
  </div>`;

const tips = {
  all: "Библиотека хранит копии в браузере. Для переноса скачайте VBOX.",
  recent: "Здесь собраны последние открытые проекты библиотеки.",
  backup: "Шесть последних сеансов с изменениями. Перенесите нужные копии в библиотеку.",
  trash: "Проекты в корзине можно восстановить или удалить навсегда.",
};
const empty = {
  all: ["Добавьте первый проект", "Сохраните текущий проект или перетащите сюда файлы VOX и VBOX."],
  recent: ["Нет недавних проектов", "Откройте проект из библиотеки, чтобы он появился здесь."],
  backup: [
    "Автокопий пока нет",
    "После редактирования браузер автоматически записывает копию проекта.",
  ],
  trash: ["Корзина пуста", "Здесь появятся удалённые из библиотеки проекты."],
};
const dates: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
};
const shortDates: Intl.DateTimeFormatOptions = {
  day: "2-digit",
  month: "2-digit",
  year: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
};
const pageSize = 60;
const nameOf = (filename: string) =>
  filename.replace(/\.(vbox|vox)$/i, "").trim() || translate("Без названия");
const fileName = (name: string) => name.replace(/[\\/:*?"<>|\x00-\x1f]/g, "_");
const sizeOf = (n: number) =>
  n < 1048576 ? Math.ceil(n / 1024) + " КБ" : (n / 1048576).toFixed(1) + " МБ";
const errorText = (e: unknown) =>
  e instanceof Error && e.name === "QuotaExceededError"
    ? "В браузере недостаточно места. Скачайте проект в файл."
    : e instanceof Error && e.name === "SecurityError"
      ? "Браузер запретил локальное хранилище. Сохраните проект в файл."
      : (e instanceof Error && e.message) || "Операция не выполнена.";

function askName(title: string, message: string, value: string, create = false) {
  return promptDialog(
    title,
    message,
    [
      ["ok", create ? "Создать" : "Сохранить", "primary"],
      ["cancel", "Отмена"],
    ],
    (form) => {
      const field = document.createElement("input");
      field.setAttribute("aria-label", "Название проекта");
      field.required = true;
      field.pattern = ".*\\S.*";
      field.style.width = "100%";
      field.value = value;
      field.onfocus = () => field.select();
      form.append(field);
      let fields: HTMLInputElement[] | undefined;
      if (create) {
        const axes = document.createElement("div");
        axes.className = "axes";
        axes.style.marginTop = "10px";
        fields = axisInputs(axes, "Размер", 1, 256);
        fields.forEach((input) => (input.required = true));
        setAxes(fields, [32, 32, 32]);
        form.append(axes);
      }
      return (): { name: string; size?: Vec3 } => {
        const name = field.value.trim();
        if (!fields) return { name };
        return {
          name,
          size: [fields[0].valueAsNumber, fields[1].valueAsNumber, fields[2].valueAsNumber],
        };
      };
    },
  );
}

function preview(project: Project) {
  const pixels = projectPixels(project);
  if (!pixels) return "";
  const canvas = document.createElement("canvas");
  canvas.width = pixels.width;
  canvas.height = pixels.height;
  required(canvas.getContext("2d"), "контекст 2D").putImageData(
    new ImageData(pixels.data, pixels.width, pixels.height),
    0,
    0,
  );
  return canvas.toDataURL();
}
async function snapshot(
  project: Project,
  view: WorkspaceView = {},
  bytes?: Uint8Array,
): Promise<CatalogSnapshot> {
  // Preview, dimensions and the captured workspace belong to the same edit.
  const encode = bytes ? () => bytes : captureWorkspace(project.doc.snapshot(), view);
  return {
    preview: preview(project),
    size: project.doc.size,
    models: project.state.models.size,
    bytes: await encode(),
  };
}
function decode(bytes: Uint8Array) {
  const { data, view } = decodeWorkspace(bytes);
  const project = new Project(data);
  project.setFrame(view.frame);
  return { project, view };
}
async function importFile(file: File) {
  if (!/\.(vbox|vox)$/i.test(file.name)) throw new Error("Выберите VOX или VBOX.");
  const bytes = new Uint8Array(await file.arrayBuffer());
  const name = nameOf(file.name);
  if (/\.vbox$/i.test(file.name)) {
    const { project, view } = decode(bytes);
    return saveProject(name, await snapshot(project, view, bytes));
  }
  const { data, warnings } = decodeSceneVox(bytes);
  if (
    warnings.length &&
    !(await promptDialog("Импорт VOX", file.name + "\n" + warnings.join("\n"), [
      ["import", "Добавить копию", "primary"],
      ["cancel", "Пропустить"],
    ]))
  )
    return null;
  return saveProject(
    name,
    await snapshot(new Project(data), { mode: data.nodes.length > 1 ? "world" : "model" }),
  );
}

function picture(url: string) {
  if (!url) return icon("box");
  const image = new Image();
  image.alt = "";
  image.src = url;
  return image;
}

export function projects({ files, getProject, getView, download, status }: ProjectOptions) {
  const dialog = document.createElement("dialog");
  dialog.id = "projects-dialog";
  dialog.setAttribute("aria-labelledby", "pr-title");
  dialog.innerHTML = template;
  for (const el of dialog.querySelectorAll<HTMLElement>("[data-icon]"))
    el.replaceWith(icon(required(el.dataset.icon)));
  document.body.append(dialog);

  const query = input("pr-query"),
    sort = getSelect("pr-sort"),
    grid = $("pr-items"),
    emptyState = $("pr-empty");
  const tabs = [...dialog.querySelectorAll<HTMLButtonElement>("[data-page]")];
  const cards = new WeakMap<HTMLButtonElement, Item>();
  let tab: Tab = "all",
    entries: Item[] = [],
    visible: Item[] = [],
    selected: Item | undefined,
    activeTile: HTMLButtonElement | undefined,
    busy = false,
    lastId: number | undefined,
    emptyPreview: string | undefined,
    offset = 0,
    stopImport = false;
  const currentName = () => nameOf($("filename").textContent);
  const fromEditor = () => snapshot(getProject(), getView());
  const active = () => tab === "all" || tab === "recent";
  const dateOf = (item: Item) =>
    "bytes" in item
      ? item.date
      : tab === "trash"
        ? item.trashed
        : tab === "recent"
          ? item.opened
          : item.date;
  const read = (item: Item) => ("bytes" in item ? item.bytes : readProject(item));
  function message(text = tips[tab], error = false) {
    const line = $("pr-message");
    line.textContent = text;
    line.title = text;
    line.classList.toggle("error", error);
    if (!dialog.open) status(text);
  }
  async function run<T>(action: () => Promise<T>) {
    if (busy) return;
    busy = true;
    dialog.setAttribute("aria-busy", "true");
    try {
      return await action();
    } catch (error) {
      message(errorText(error), true);
      return undefined;
    } finally {
      busy = false;
      dialog.removeAttribute("aria-busy");
      $("pr-stop").hidden = true;
    }
  }

  function select(index: number, focus = false) {
    if (activeTile) {
      activeTile.tabIndex = -1;
      activeTile.setAttribute("aria-selected", "false");
    }
    selected = visible[index];
    const tile = grid.children[index - offset];
    activeTile = tile instanceof HTMLButtonElement ? tile : undefined;
    $("pr-selection").hidden = !selected;
    if (!selected || !activeTile) return;
    activeTile.tabIndex = 0;
    activeTile.setAttribute("aria-selected", "true");
    if (focus) activeTile.focus();
    const item = "bytes" in selected ? undefined : selected;
    if (active() && item) lastId = item.id;
    $("pr-name").textContent = $("pr-name").title = selected.name;
    $("pr-info").textContent = [
      item?.size?.join(" × "),
      item?.models && item.models > 1 ? "Моделей " + item.models : "",
      sizeOf(selected.length),
      new Date(dateOf(selected)).toLocaleString(locale(), dates),
    ]
      .filter(Boolean)
      .join(" · ");
    for (const id of ["rename", "copy", "update", "trash"]) $("pr-" + id).hidden = !active();
    $("pr-open").hidden = tab === "trash";
    $("pr-open").textContent = tab === "backup" ? "Открыть копию" : "Открыть";
    $("pr-keep").hidden = tab !== "backup";
    $("pr-restore").hidden = $("pr-purge").hidden = tab !== "trash";
    $("pr-previous").hidden = !active() || !item?.previous;
    if (item?.previous)
      $("pr-previous").title =
        "Создать отдельный проект из версии от " +
        new Date(item.previous.date).toLocaleString(locale(), dates);
  }

  // The recovery store predates catalog thumbnails. Decode its six snapshots
  // on demand and retain the resulting previews only while this tab is open.
  const observer = new IntersectionObserver(
    (changes) => {
      for (const { target, isIntersecting } of changes)
        if (isIntersecting) {
          observer.unobserve(target);
          if (target instanceof HTMLButtonElement) void showPreview(target);
        }
    },
    { root: $("pr-content"), rootMargin: "100px" },
  );
  async function showPreview(tile: HTMLButtonElement) {
    const item = cards.get(tile);
    if (!item || !grid.contains(tile)) return;
    const pic = find(tile, "span");
    try {
      const url =
        "bytes" in item
          ? (item.preview ??= preview(decode(item.bytes).project))
          : await readPreview(item.id);
      if (grid.contains(tile)) pic.replaceChildren(picture(url));
    } catch {
      pic.replaceChildren(icon("image"));
      tile.title += " · Нет предпросмотра";
    }
  }
  function tile(item: Item) {
    const el = document.createElement("button");
    el.tabIndex = -1;
    cards.set(el, item);
    el.title = item.name;
    el.setAttribute("role", "option");
    el.setAttribute("aria-selected", "false");
    const pic = document.createElement("span"),
      label = document.createElement("strong"),
      time = document.createElement("small");
    label.textContent = item.name;
    time.textContent = new Date(dateOf(item)).toLocaleString(locale(), shortDates);
    el.append(pic, label, time);
    observer.observe(el);
    return el;
  }
  function showPage(index: number, focus = false) {
    observer.disconnect();
    offset = Math.floor(index / pageSize) * pageSize;
    const page = visible.slice(offset, offset + pageSize);
    grid.replaceChildren(...page.map(tile));
    select(index, focus);
    $("pr-back").hidden = $("pr-next").hidden = visible.length <= pageSize;
    getButton("pr-back").disabled = !offset;
    getButton("pr-next").disabled = offset + pageSize >= visible.length;
    $("pr-count").textContent =
      visible.length <= pageSize
        ? "Всего " + visible.length
        : offset + 1 + "–" + (offset + page.length) + " / " + visible.length;
    $("pr-content").scrollTop = 0;
    activeTile?.scrollIntoView({ block: "nearest" });
  }
  function render(id: Item["id"] | undefined = selected?.id) {
    if (!dialog.open) return;
    visible = filterEntries(entries, tab, query.value, sort.value);
    showPage(
      Math.max(
        0,
        visible.findIndex((it) => it.id === id),
      ),
    );
    emptyState.hidden = !!visible.length;
    if (!visible.length) {
      const search = query.value.trim();
      const [title, description] = search
        ? ["Ничего не найдено", "Измените запрос или очистите поиск."]
        : empty[tab];
      find(emptyState, "div").replaceChildren(
        tab === "all" && !search
          ? picture((emptyPreview ??= preview(getProject())))
          : icon(tab === "trash" ? "trash" : "history"),
      );
      find(emptyState, "strong").textContent = title;
      find(emptyState, "p").textContent = description;
    }
    for (const b of tabs) press(b, b.dataset.page === tab);
  }
  async function load(next: Tab = tab, id: Item["id"] | undefined = selected?.id) {
    const items =
      next === "backup"
        ? (await backups()).map((item) => ({
            ...item,
            name: nameOf(item.name),
            length: item.bytes.length,
          }))
        : await listProjects();
    if (!dialog.open) return;
    if (tab !== next) query.value = "";
    tab = next;
    entries = items;
    render(id);
    message();
  }
  async function reveal(item: CatalogEntry, text: string) {
    query.value = "";
    await load("all", item.id);
    message(text + " · " + item.name);
  }
  function show() {
    if (dialog.open || busy) return;
    query.value = "";
    dialog.showModal();
    message("Загрузка проектов…");
    run(() => load("all", lastId));
  }
  function duplicate() {
    return run(async () => {
      const item = await saveProject(currentName() + translate(" — копия"), await fromEditor());
      lastId = item.id;
      if (dialog.open) await reveal(item, "Создана копия");
      else status("Копия в библиотеке · " + item.name);
      return item;
    });
  }
  async function open(item: Item) {
    const recovered = "bytes" in item;
    const name = fileName(item.name) + (recovered ? translate(" — копия") : "") + ".vbox";
    // The catalog revision can change in another tab during decoding or
    // confirmation. Check it again before replacing the current document.
    const opened = await files.openStored(
      () => read(item),
      name,
      recovered,
      recovered ? undefined : () => changeProject(item, "opened"),
    );
    if (!opened) {
      message("Открытие отменено. Текущий проект остался в редакторе.");
      return;
    }
    dialog.close();
  }
  async function save(create: boolean) {
    const initial = uniqueName(create ? "Без названия" : currentName(), await listProjects());
    const result = await askName(
      create ? "Новый проект" : "Сохранить в библиотеку",
      create
        ? "Название и размер сетки по осям от 1 до 256. Новый проект появится в библиотеке."
        : "Создайте отдельную копию проекта «" +
            currentName() +
            "». Файл на диске останется без изменений.",
      initial,
      create,
    );
    if (!result) return;
    const data = create
      ? snapshot(
          new Project(new VoxelDocument(new VoxelVolume(result.size), artistPalette()), result.name),
        )
      : fromEditor();
    await reveal(
      await saveProject(result.name, await data),
      create ? "Проект создан" : "Сохранено в библиотеке",
    );
  }
  async function importFiles(list: readonly File[]) {
    let count = 0,
      last: CatalogEntry | undefined;
    const errors: string[] = [];
    stopImport = false;
    $("pr-stop").hidden = list.length < 2;
    for (const [i, file] of list.entries()) {
      if (stopImport) break;
      message("Импорт " + (i + 1) + " / " + list.length + " · " + file.name);
      try {
        const item = await importFile(file);
        if (item) {
          count++;
          last = item;
        }
      } catch (error) {
        errors.push(file.name + " · " + errorText(error));
      }
    }
    if (last) {
      query.value = "";
      await load("all", last.id);
    }
    message(
      (stopImport ? "Импорт остановлен. " : "") +
        "Добавлено " +
        count +
        " из " +
        list.length +
        (errors.length ? " · " + errors.join(" · ") : ""),
      !!errors.length,
    );
  }
  async function update(item: CatalogEntry) {
    const ok = await promptDialog(
      "Заменить проект в библиотеке?",
      "Вместо «" +
        item.name +
        "» будет записан проект «" +
        currentName() +
        "». Сохранится только одна предыдущая версия.",
      [
        ["cancel", "Отмена"],
        ["replace", "Заменить", "primary"],
      ],
    );
    if (!ok) return;
    const saved = await saveProject(item.name, await fromEditor(), item);
    if (saved.revision === item.revision) message("Изменений нет. Предыдущая версия сохранена.");
    else await reveal(saved, "Проект обновлён");
  }
  async function rename(item: CatalogEntry) {
    const result = await askName("Переименовать проект", "Новое название в библиотеке", item.name);
    if (!result || result.name === item.name) return;
    await reveal(await changeProject(item, "rename", result.name), "Проект переименован");
  }
  async function copy(item: Item, previous = false) {
    const bytes = previous && !("bytes" in item) ? await readProject(item, true) : await read(item);
    const { project, view } = decode(bytes);
    const name = item.name + translate(previous ? " — предыдущая версия" : " — копия");
    await reveal(await saveProject(name, await snapshot(project, view, bytes)), "Создана копия");
  }
  async function remove(item: CatalogEntry) {
    const purge = tab === "trash";
    if (
      purge &&
      !(await promptDialog(
        "Удалить навсегда?",
        "«" +
          item.name +
          "» и его предыдущая версия будут удалены из браузера. Отменить это действие нельзя.",
        [
          ["cancel", "Отмена"],
          ["delete", "Удалить навсегда"],
        ],
      ))
    )
      return;
    const next = visible[visible.indexOf(item) + 1] ?? visible[visible.indexOf(item) - 1];
    await changeProject(item, purge ? "purge" : "trash");
    await load(tab, next?.id);
    message((purge ? "Удалено навсегда" : "Перемещено в корзину") + " · " + item.name);
    activeTile?.focus();
  }
  async function exportProject(item: Item, vox: boolean) {
    const bytes = await read(item);
    download(
      vox ? encodeSceneVox(decodeWorkspace(bytes).data) : bytes,
      fileName(item.name) + (vox ? ".vox" : ".vbox"),
    );
    message(
      vox
        ? "Сцена VOX 200 передана браузеру. Видимые слои моделей объединены."
        : "Проект VBOX передан браузеру.",
    );
  }

  bindFileAction("projects", show);
  $("pr-close").onclick = () => {
    if (!busy) dialog.close();
  };
  dialog.oncancel = (e) => {
    if (busy) {
      stopImport = true;
      e.preventDefault();
    }
  };
  dialog.onclose = () => {
    if (dialog.open) return;
    observer.disconnect();
    entries = visible = [];
    selected = activeTile = emptyPreview = undefined;
    grid.replaceChildren();
    emptyState.hidden = $("pr-selection").hidden = true;
    $("file-button").focus({ preventScroll: true });
  };
  for (const b of tabs)
    b.onclick = () => {
      const page = b.dataset.page;
      if (page && hasKey(tips, page)) void run(() => load(page, lastId));
    };
  $("pr-refresh").onclick = () => run(() => load());
  $("pr-stop").onclick = () => {
    stopImport = true;
  };
  $("pr-next").onclick = () => {
    if (!busy) showPage(offset + pageSize, true);
  };
  $("pr-back").onclick = () => {
    if (!busy) showPage(offset - pageSize, true);
  };
  query.oninput = sort.onchange = () => {
    render();
    message();
  };
  $("pr-import").onclick = () => {
    if (!busy) $("pr-input").click();
  };
  const picker = input("pr-input");
  picker.onchange = () => {
    const list = Array.from(picker.files ?? []);
    picker.value = "";
    if (list.length) run(() => importFiles(list));
  };
  dialog.ondragover = (e) => {
    if (!e.dataTransfer?.types.includes("Files")) return;
    e.preventDefault();
    dialog.classList.add("drag");
  };
  dialog.ondragleave = (e) => {
    if (!(e.relatedTarget instanceof Node) || !dialog.contains(e.relatedTarget))
      dialog.classList.remove("drag");
  };
  dialog.ondrop = (e) => {
    e.preventDefault();
    dialog.classList.remove("drag");
    const list = Array.from(e.dataTransfer?.files ?? []);
    if (list.length) run(() => importFiles(list));
  };
  $("pr-new").onclick = () => run(() => save(true));
  $("pr-save").onclick = () => run(() => save(false));
  const stored = (action: (item: CatalogEntry) => Promise<void>) => (item: Item) => {
    if ("bytes" in item) throw Error("Операция доступна только для проекта библиотеки.");
    return action(item);
  };
  const actions = {
    open,
    update: stored(update),
    rename: stored(rename),
    copy,
    previous: (item: Item) => copy(item, true),
    keep: copy,
    trash: stored(remove),
    purge: stored(remove),
    restore: stored(async (item) => reveal(await changeProject(item, "restore"), "Восстановлено")),
    vbox: (item: Item) => exportProject(item, false),
    vox: (item: Item) => exportProject(item, true),
  };
  for (const [id, action] of Object.entries(actions))
    $("pr-" + id).onclick = () => {
      const item = selected;
      if (item) void run(() => action(item));
    };

  grid.onclick = (e) => {
    const tile = eventElement(e).closest("button");
    const item = tile && cards.get(tile);
    if (item && !busy) select(visible.indexOf(item));
  };
  grid.ondblclick = (e) => {
    if (tab !== "trash" && eventElement(e).closest("button")) $("pr-open").click();
  };
  dialog.onkeydown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.code === "KeyF") {
      e.preventDefault();
      query.select();
      return;
    }
    if (busy || !selected) return;
    if (e.target === query && (e.key === "Enter" || e.key === "ArrowDown")) {
      e.preventDefault();
      activeTile?.focus();
      return;
    }
    if (!(e.target instanceof Node) || !grid.contains(e.target)) return;
    const index = visible.indexOf(selected),
      cols = getComputedStyle(grid).gridTemplateColumns.split(" ").length;
    const step = {
      ArrowUp: -cols,
      ArrowDown: cols,
      ArrowLeft: -1,
      ArrowRight: 1,
      Home: -index,
      End: visible.length,
    };
    if (hasKey(step, e.key)) {
      const next = Math.max(0, Math.min(visible.length - 1, index + step[e.key]));
      if (next < offset || next >= offset + pageSize) showPage(next, true);
      else select(next, true);
    } else if (e.key === "Enter" && tab !== "trash") $("pr-open").click();
    else if (e.key === "Delete" && active()) $("pr-trash").click();
    else if (e.key === "F2" && active()) $("pr-rename").click();
    else return;
    e.preventDefault();
  };
  return { show, duplicate, render };
}
