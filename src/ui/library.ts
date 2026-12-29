import type { EditorContext } from "./context.ts";
import type { worldEditor } from "./world.ts";
import type { VoxelDocument } from "../model/document.ts";
import type { Pattern } from "../scene/graph.ts";
import type { Brush } from "../editor/brushes.ts";
import { errorText } from "../model/values.ts";
import { required, button, input } from "./controls.ts";
type TileState = {
  update(): void;
  snapshot?: VoxelDocument;
  revision?: number;
  version?: number;
  dirty: boolean;
};
type LibraryOptions = EditorContext & { world: ReturnType<typeof worldEditor> };
import { PatternLibrary } from "../scene/library.ts";
import { Objects } from "../scene/objects.ts";
import { thumbnail } from "../view/thumbnail.ts";
import { decodeWorkspace } from "../io/project.ts";
import { decodeSceneVox } from "../io/vox-scene.ts";
import { encodeVox } from "../io/vox.ts";
import { $ } from "./controls.ts";
import { icon } from "./icons.ts";

const template = `<div class="section-heading"><h2>Библиотека штампов</h2>
  <button id="library-close" class="flat" aria-label="Закрыть библиотеку"><i data-icon="close"></i></button></div>
  <div class="lib-create">
    <button id="lib-model">Из модели</button><button id="lib-selection">Из выделения</button>
    <button id="lib-world">Из объектов</button><button id="lib-link">Создать ссылку</button>
    <button id="lib-import"><i data-icon="open"></i>Открыть набор</button>
    <input type="file" id="lib-input" accept=".vox,.vbox" hidden>
  </div>
  <label class="row lib-match"><input id="lib-match" type="checkbox" checked>Подобрать близкие цвета при открытии набора</label>
  <div id="lib-items"></div><p class="hint" id="lib-tip" role="status"></p>
  <div id="lib-actions">
    <div class="row">
      <input type="text" maxlength="120" id="lib-name" aria-label="Имя штампа">
      <button id="lib-export">VOX</button><button id="lib-remove">Удалить</button>
    </div>
    <div class="row segments">
      <button id="lib-use" class="primary">Рисовать</button>
      <button id="lib-stamp-world">Штамп в мире</button>
      <button id="lib-place">Добавить в мир</button>
      <button id="lib-instance">Как ссылку</button>
    </div>
  </div>`;

export function libraryPanel({
  getProject,
  getMode,
  setMode,
  chooseTool,
  brush,
  refresh,
  resetView,
  download,
  status,
  world,
  canvas: viewport,
}: LibraryOptions) {
  const dialog = document.createElement("dialog");
  dialog.id = "library-dialog";
  dialog.setAttribute("aria-label", "Библиотека штампов");
  dialog.innerHTML = template;
  document.body.append(dialog);
  let source: PatternLibrary | undefined,
    index = 0,
    revision = 0,
    rendered: Brush["stamp"] = null,
    selected: Pattern | undefined;
  const previews = new WeakMap<Pattern, HTMLButtonElement>(),
    states = new WeakMap<Element, TileState>();
  function library() {
    if (!source || source.project !== getProject()) {
      source = new PatternLibrary(getProject());
      index = 0;
      selected = undefined;
    }
    return source;
  }
  function current() {
    const lib = library();
    return lib.items[index];
  }
  function use() {
    const item = current();
    if (!item) return;
    const p = getProject();
    if (!p.active.visible || p.active.locked) {
      $("lib-tip").textContent = "Сначала выберите доступную модель в мире.";
      return;
    }
    if (dialog.open) dialog.close();
    p.session.clearSelection();
    brush.shape = "stamp";
    brush.stamp = library().stamp(item);
    brush.stampOrder = p.colorOrder;
    brush.offset = [0, 0, 0];
    selected = item;
    rendered = brush.stamp;
    revision = library().model(item).revision;
    chooseTool("add");
    status("Штамп · " + item.name);
  }
  function step(count: number) {
    const n = library().items.length;
    if (!n) return;
    index = selected ? (index + count + n) % n : 0;
    use();
  }
  function place(linked: boolean) {
    const item = current();
    if (!item) return;
    const ok = library().place(item, new Objects(getProject()), linked);
    if (!ok) {
      $("lib-tip").textContent = "Проверьте доступность текущего слоя.";
      return;
    }
    dialog.close();
    setMode("world");
    resetView();
    refresh();
    status("Добавлен объект · " + item.name);
    return true;
  }
  function dragToWorld(item: Pattern, e: PointerEvent) {
    if (e.button !== 0 || !e.isPrimary) return;
    const events = new AbortController();
    const listen = <K extends keyof WindowEventMap>(name: K, fn: (e: WindowEventMap[K]) => void) =>
      window.addEventListener(name, fn, { signal: events.signal, capture: true });
    let started = false;
    const project = getProject();
    const cancel = () => {
      events.abort();
      if (started) {
        world.cancel();
        refresh();
      }
    };
    listen("pointermove", (ev) => {
      if (
        ev.pointerId !== e.pointerId ||
        started ||
        Math.hypot(e.clientX - ev.clientX, e.clientY - ev.clientY) < 6
      )
        return;
      index = library().items.indexOf(item);
      started = true;
      dialog.close();
      setMode("world");
      world.usePattern(item);
      viewport.focus({ preventScroll: true });
      status("Поместите штамп на грань или на пол · Esc для отмены");
    });
    listen("pointerup", (ev) => {
      if (ev.pointerId !== e.pointerId) return;
      events.abort();
      if (!started) return;
      const rect = viewport.getBoundingClientRect();
      const x = ev.clientX - rect.left,
        y = ev.clientY - rect.top;
      if (
        x < 0 ||
        y < 0 ||
        x >= rect.width ||
        y >= rect.height ||
        getProject() !== project ||
        getMode() !== "world"
      )
        return cancel();
      ev.preventDefault();
      ev.stopPropagation();
      world.tap([x, y], ev);
    });
    listen("pointercancel", cancel);
    listen("blur", (event) => {
      if (event.target === window) cancel();
    });
    listen("keydown", (ev) => {
      if (ev.key === "Escape") cancel();
    });
  }
  function preview(item: Pattern) {
    const doc = library().model(item);
    let tile = previews.get(item);
    if (!tile) {
      tile = document.createElement("button");
      const canvas = document.createElement("canvas"),
        label = document.createElement("span");
      canvas.width = 128;
      canvas.height = 112;
      tile.append(canvas, label);
      let start: { x: number; yaw: number } | undefined,
        yaw = -0.88,
        zoom = 1;
      const update = () => thumbnail(library().model(item), canvas, yaw, zoom);
      canvas.onpointerdown = (e) => {
        start = { x: e.clientX, yaw };
        canvas.setPointerCapture(e.pointerId);
      };
      canvas.onpointermove = (e) => {
        if (!start) return;
        yaw = start.yaw - (e.clientX - start.x) * 0.023;
        update();
      };
      canvas.onlostpointercapture = canvas.onpointerup = () => (start = undefined);
      canvas.onwheel = (e) => {
        e.preventDefault();
        zoom = Math.max(0.3, Math.min(3, zoom * Math.exp(-Math.sign(e.deltaY) * 0.12)));
        update();
      };
      tile.onclick = () => {
        index = library().items.indexOf(item);
        sync();
      };
      tile.ondblclick = () => (getMode() === "world" ? place(false) : use());
      states.set(tile, { update, dirty: true });
      label.textContent = item.name;
      label.onpointerdown = (e) => dragToWorld(item, e);
      label.title = "Потяните название, чтобы разместить в мире";
      tile.title = item.name;
      previews.set(item, tile);
    }
    tile.dataset.uid = String(library().items.indexOf(item));
    const state = required(states.get(tile), "предпросмотр штампа");
    if (
      state.snapshot !== doc ||
      state.revision !== doc.revision ||
      state.version !== getProject().doc.revision
    ) {
      state.snapshot = doc;
      state.revision = doc.revision;
      state.version = getProject().doc.revision;
      state.dirty = true;
    }
    observer.observe(tile);
    return tile;
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const { target, isIntersecting } of entries) {
        const state = states.get(target);
        if (isIntersecting && state?.dirty) {
          state.dirty = false;
          state.update();
        }
      }
    },
    { root: $("lib-items"), rootMargin: "100px" },
  );
  function sync() {
    const item = current(),
      lib = library(),
      p = getProject();
    button("lib-model").disabled = !p.session.doc.visibleVolume.count;
    button("lib-selection").disabled = !p.session.selectionCount;
    button("lib-world").disabled = button("lib-link").disabled = !p.leaves.length;
    $("lib-actions").hidden = !item;
    $("lib-items").hidden = !item;
    if (!item) {
      $("lib-tip").textContent =
        "Добавьте фрагмент, модель или набор из файла VOX или VBOX. Штампы сохраняются вместе с проектом.";
      return;
    }
    button("lib-instance").disabled = !p.state.models.has(item.sourceId ?? "");
    input("lib-name").value = item.name;
    $("lib-tip").textContent =
      lib.model(item).size.join(" × ") +
      (p.state.models.has(item.sourceId ?? "") ? " · Связан с моделью" : "") +
      " · Эскиз вращает, название переносит в мир";
    for (const tile of $("lib-items").querySelectorAll("button"))
      tile.setAttribute("aria-pressed", String(Number(tile.dataset.uid) === index));
  }
  function render() {
    const lib = library();
    index = Math.min(index, Math.max(0, lib.items.length - 1));
    observer.disconnect();
    $("lib-items").replaceChildren(...lib.items.map(preview));
    sync();
  }
  function open() {
    render();
    dialog.showModal();
  }
  for (const [target, id, text] of [
    [$("file-menu"), "patterns", "Библиотека штампов"],
    [$("brush-panel"), "model-library", "Библиотека"],
    [required($("world-panel").firstElementChild), "world-library", "Библиотека штампов"],
  ] as const) {
    const b = document.createElement("button");
    b.id = id;
    b.append(icon("stamp"), text);
    b.onclick = open;
    if (target === $("file-menu")) $("recover").after(b);
    else target.append(b);
  }
  $("library-close").onclick = () => dialog.close();
  const change = (fn: (lib: PatternLibrary) => boolean) => {
    const lib = library(),
      n = lib.items.length;
    if (!fn(lib)) {
      $("lib-tip").textContent = "Нет вокселей или размер набора превышает 256 по оси.";
      return;
    }
    if (lib.items.length > n) index = n;
    render();
    refresh();
    return true;
  };
  const capture = (objects: boolean, linked = false) =>
    change((lib) => (objects ? lib.fromObjects(linked) : lib.fromSelection()));
  $("lib-model").onclick = () => change((lib) => lib.fromModel());
  $("lib-selection").onclick = () => capture(false);
  $("lib-world").onclick = () => capture(true);
  $("lib-link").onclick = () => capture(true, true);
  $("lib-remove").onclick = () => change((lib) => lib.remove(current()));
  input("lib-name").onchange = () => {
    if (library().rename(current(), input("lib-name").value)) {
      render();
      refresh();
    } else sync();
  };
  $("lib-use").onclick = use;
  $("lib-stamp-world").onclick = () => {
    const item = current();
    if (!item) return;
    dialog.close();
    setMode("world");
    world.usePattern(item);
  };
  $("lib-place").onclick = () => place(false);
  $("lib-instance").onclick = () => place(true);
  $("lib-export").onclick = () => {
    const item = current(),
      model = library().model(item);
    download(encodeVox({ volume: model.visibleVolume, palette: model.palette }), item.name + ".vox");
  };
  $("lib-import").onclick = () => $("lib-input").click();
  $("lib-input").onchange = async () => {
    const uploader = input("lib-input");
    const file = uploader.files?.[0];
    uploader.value = "";
    if (!file) return;
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const { data } = file.name.toLowerCase().endsWith(".vox")
        ? decodeSceneVox(bytes)
        : decodeWorkspace(bytes);
      const match = input("lib-match").checked;
      change((lib) => lib.fromPack(data, match));
      if (library().items.length)
        $("lib-tip").textContent = match
          ? "Цвета набора сопоставлены с текущей палитрой."
          : "Сохранены номера цветов из файла.";
    } catch (error) {
      $("lib-tip").textContent = errorText(error);
    }
  };
  return {
    step,
    open,
    capture,
    place,
    update() {
      const lib = library();
      $("model-library").hidden = brush.shape !== "stamp";
      if (!selected) return;
      if (!lib.items.includes(selected)) {
        if (brush.stamp === rendered) brush.stamp = null;
        selected = undefined;
        return;
      }
      if (brush.stamp === rendered && revision !== lib.model(selected).revision) {
        revision = lib.model(selected).revision;
        rendered = brush.stamp = lib.stamp(selected);
        brush.stampOrder = getProject().colorOrder;
      }
    },
  };
}
