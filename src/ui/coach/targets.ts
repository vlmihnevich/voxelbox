import type { FileCommand, MenuName } from "../file-commands.ts";
import type { Mode } from "../context.ts";
import { menuCommands } from "./commands.ts";

export type Host = {
  getMode(): Mode;
  setMode(next: Mode): Promise<void>;
  status(message: string): void;
  command(name: FileCommand): boolean;
};
type PointAt = { target: HTMLElement; reason?: string };
const find = (selector: string) => document.querySelector<HTMLElement>(selector);
const field = (id: string) => document.getElementById(id);
const visible = (el: HTMLElement | null): el is HTMLElement =>
  !!el?.getClientRects().length && getComputedStyle(el).visibility !== "hidden";
const nextPaint = () => new Promise<void>((done) => requestAnimationFrame(() => done()));

// Only wait for actually asynchronous UI (Radix, dialogs or mode changes).
// An aborted walkthrough may not activate a pending tab afterwards.
async function until(get: () => HTMLElement | null, signal: AbortSignal) {
  const end = performance.now() + 2200;
  do {
    signal.throwIfAborted();
    const el = get();
    if (visible(el)) return el;
    await nextPaint();
  } while (performance.now() < end);
  return null;
}
export function closeMenu() {
  find("#main-menu button[aria-expanded=true]")?.click();
}
function hidePopup() {
  const popup = find(".popup:not([hidden])");
  if (popup?.id) find('[aria-controls="' + popup.id + '"][aria-expanded=true]')?.click();
}
async function menuTarget(id: string, menu: MenuName, signal: AbortSignal) {
  if (visible(field(id))) return field(id);
  const compact = matchMedia("(max-width:799px)").matches;
  const trigger = field((compact ? "file" : menu) + "-button");
  if (trigger?.getAttribute("aria-expanded") !== "true") trigger?.click();
  if (compact) {
    const category = await until(() => find('#file-menu [data-page="' + menu + '"]'), signal);
    if (category?.getAttribute("aria-pressed") !== "true") category?.click();
  }
  const entry = await until(() => field(id), signal);
  if (entry && !entry.matches("[data-disabled]")) entry.focus({ preventScroll: true });
  return entry;
}

function panel(name: string) {
  const button = find('button[data-panel="' + name + '"]');
  if (visible(button) && button.getAttribute("aria-pressed") !== "true") button.click();
}
function expand(el: HTMLElement | null) {
  if (!el) return;
  for (let p = el.parentElement; p; p = p.parentElement) {
    if (p instanceof HTMLDetailsElement) p.open = true;
    if (p.matches(".rt-body[hidden]"))
      p.previousElementSibling?.querySelector<HTMLElement>(".rt-disclosure")?.click();
  }
}
function option(id: string) {
  return find('[data-brush="' + id + '"]') ?? find('[data-tool="' + id + '"]');
}
function revealBrush(id: string) {
  if (find("#brush-panel[hidden]")) option("add")?.click();
  const b = option(id);
  if (b?.getAttribute("aria-pressed") !== "true") b?.click();
}
const aliases: Readonly<Record<string, string>> = {
  fit: "#reset",
  shader: "#fx-open",
  connected: '[data-select="connected"]',
  full: '[data-form="full"]',
  repaint: '[data-form="fill"]',
  previous: "#index",
  next: "#index",
  decrease: "#radius",
  increase: "#radius",
  mirrorX: '[data-mirror="x"]',
  mirrorY: '[data-mirror="y"]',
  mirrorZ: '[data-mirror="z"]',
  "select-paint": '[data-quick="paint"],#selection-actions [data-action="paint"]',
  "select-move": '[data-quick="move"],#manipulate',
  "select-clear": '[data-quick="clear"],#selection-actions [data-action="clear"]',
  "seq-submit": '#sequence-dialog [value="start"]',
  "rt-presets": '.rt-menu-trigger[aria-label="Обработка кадра"]',
  "rt-schemes": '.rt-menu-trigger[aria-label="Световые схемы"]',
  "rt-formats": ".rt-quick-format,.rt-small-format",
};
function element(id: string) {
  if (id.startsWith("mode-")) return find('#modes [data-mode="' + id.slice(5) + '"]');
  if (id.startsWith("rt-tab-")) {
    const n = ["light", "optics", "effects", "frame"].indexOf(id.slice(7));
    return find('.rt-tabs button[aria-controls="rt-page-' + n + '"]');
  }
  if (Object.hasOwn(aliases, id)) {
    const all = [...document.querySelectorAll<HTMLElement>(aliases[id])];
    return all.find(visible) ?? all[0] ?? null;
  }
  if (id.startsWith("select-"))
    return find('#select-tools [data-select="' + id.slice(7) + '"]') ?? field(id);
  return option(id) ?? field(id);
}
function where(target: HTMLElement | null, reason: string): PointAt {
  const fallback = find("dialog[open] h2") ?? field("read-guide") ?? field("file-button");
  return { target: visible(target) ? target : visible(fallback) ? fallback : document.body, reason };
}
function isVideo(id: string) {
  return id.startsWith("seq-");
}
// When a prerequisite is met (e.g. the user chooses a custom size), move
// the pointer to the original field without replaying any editor commands.
export function onRevealed(id: string, point: HTMLElement, show: (el: HTMLElement) => void) {
  const check = () => {
    const target = element(id);
    if (target !== point && visible(target)) {
      stop();
      show(target);
    }
  };
  const observer = new MutationObserver(check);
  const stop = () => {
    observer.disconnect();
    document.removeEventListener("change", check);
  };
  observer.observe(document.body, { subtree: true, attributes: true, attributeFilter: ["hidden"] });
  document.addEventListener("change", check);
  return stop;
}
function select(id: string, value: string) {
  const c = field(id);
  if (c instanceof HTMLSelectElement && c.value !== value) {
    c.value = value;
    c.dispatchEvent(new Event("change", { bubbles: true }));
  }
}
async function video(id: string, host: Host, signal: AbortSignal) {
  const created = !find("#sequence-dialog[open]");
  if (created && field("sequence-dialog")) await nextPaint();
  signal.throwIfAborted();
  if (created) host.command("export-video");
  const dialog = await until(() => find("#sequence-dialog[open]"), signal);
  if (!dialog) return where(field("export-button"), "Откройте «Экспорт → Видео и анимация…».");
  if (created) dialog.dataset.guideOpened = "true";
  const el = element(id);
  // Only adjust the temporary dialog we opened, never a user's existing
  // form, and never submit or start encoding from a help link.
  if (dialog.dataset.guideOpened && !dialog.dataset.guideEdited && !visible(el)) {
    if (["seq-angle", "seq-count", "seq-shutter", "seq-animate", "seq-reverse"].includes(id))
      select("seq-source", "orbit");
    if (id === "seq-start" || id === "seq-end") select("seq-source", "frames");
    if (id === "seq-shutter" || id === "seq-samples") select("seq-engine", "trace");
    if (id === "seq-columns") select("seq-type", "atlas");
  }
  if (visible(el)) return { target: el };
  return where(
    field("seq-source"),
    "Проверьте источник, вид рендера и формат записи. Эта настройка зависит от их сочетания.",
  );
}
function renderTarget(id: string) {
  const target = element(id);
  const material =
    id === "index" ||
    target?.closest(".rt-material") ||
    /^rt-(density|emission|flux|ior|metalness|roughness|transmission|type|all-materials)$/.test(id);
  panel(material || id === "material-tab" ? "palette" : "tools");
  if (id === "rt-formats" && !visible(find(".rt-quick-format"))) element("rt-tab-frame")?.click();
  const page = target?.closest(".rt-page");
  if (page) find('.rt-tabs [aria-controls="' + page.id + '"]')?.click();
  expand(target);
  const result = element(id);
  if (visible(result)) return { target: result };
  const gated: Record<string, string> = {
    "rt-width": "rt-sizeMode",
    "rt-height": "rt-sizeMode",
    "rt-photo": "rt-sizeMode",
    "rt-backgroundColor": "rt-background",
    "rt-focusDistance": "rt-focusLocked",
    "rt-focus": "rt-focusLocked",
    "rt-groundColor": "rt-ground",
    "rt-groundGloss": "rt-ground",
    "rt-groundRoughness": "rt-groundGloss",
    "rt-bloom": "rt-bloomEnabled",
    "rt-threshold": "rt-bloomEnabled",
    "rt-radius": "rt-bloomEnabled",
    "rt-fov": "rt-projection",
    "rt-guided": "rt-denoise",
    "rt-denoise": "rt-oidn",
    "rt-environmentPower": "rt-environmentMode",
    "rt-environmentRotation": "rt-environmentMode",
  };
  const gate = field(gated[id] ?? (material ? "rt-type" : "rt-pass"));
  expand(gate);
  let reason = "Сначала включите параметр, от которого зависит это поле.";
  if (material) reason = "Поле зависит от типа материала. Сначала выберите его в списке.";
  if (gate?.id === "rt-sizeMode")
    reason = "Выберите готовый формат или «Свой размер», чтобы открыть размеры и кнопку «Фото».";
  if (gate?.id === "rt-projection")
    reason = "Выберите проекцию с настраиваемым углом, например «Панорама».";
  if (gate?.id === "rt-background")
    reason = "Выберите «Однотонный» в поле «Фон», чтобы появился образец цвета.";
  if (gate?.id === "rt-environmentMode")
    reason = "Выберите «Панорама HDR» и укажите файл для освещения.";
  if (gate?.id === "rt-groundGloss")
    reason = "Установите «Зеркальность» больше нуля, чтобы появилась шероховатость пола.";
  return where(gate, reason);
}

export async function locate(
  id: string,
  chapter: string,
  host: Host,
  signal: AbortSignal,
): Promise<PointAt> {
  signal.throwIfAborted();
  // Only trusted identifiers compiled into a chapter can reach this point.
  if (!/^[A-Za-z0-9-]+$/.test(id)) throw Error("Неизвестная команда.");
  const open = document.querySelector<HTMLDialogElement>("dialog[open]");
  if (open && open.contains(element(id)) && visible(element(id)))
    return { target: element(id) ?? open };
  if (open && !(open.id === "sequence-dialog" && isVideo(id))) {
    if (
      open.dataset.guideOpened &&
      !open.dataset.guideEdited &&
      !(id.startsWith("pr-") || id.startsWith("lib-") || id.startsWith("fx-"))
    )
      open.close("cancel");
    else if (!open.contains(element(id)))
      return where(
        open.querySelector<HTMLElement>("h2"),
        "Закройте текущее окно, чтобы перейти к другой команде.",
      );
  }
  const command = menuCommands.get(id);
  if (command) {
    hidePopup();
    const target = await menuTarget(id, command.menu, signal);
    return target
      ? { target }
      : where(field("file-button"), "Войдите в меню и выберите указанный раздел.");
  }
  closeMenu();
  if (isVideo(id)) return video(id, host, signal);
  const rt =
    id.startsWith("rt-") || (["material-tab", "index"].includes(id) && chapter === "materials");
  if (rt) {
    hidePopup();
    if (host.getMode() !== "render") await host.setMode("render");
    // The first draw synchronizes conditional fields (size, lens, material)
    // with the actual project on the next animation frame.
    await nextPaint();
    signal.throwIfAborted();
    return renderTarget(id);
  }
  if (id === "key-profile" || id === "keys-edit" || id === "keys-reset") {
    if (!open) host.command("file-keys");
    if (id === "keys-reset") field("keys-edit")?.click();
    const dialog = field("hotkeys");
    if (dialog && !open) dialog.dataset.guideOpened = "true";
    const target = field(id);
    if (target) return { target };
  }
  if (id.startsWith("pr-") || id.startsWith("lib-")) {
    const lib = id.startsWith("lib-");
    if (!open) host.command(lib ? "patterns" : "projects");
    const dialog = await until(() => find("dialog[open]"), signal);
    if (dialog && !open) dialog.dataset.guideOpened = "true";
    const el = element(id);
    if (visible(el)) return { target: el };
    return where(
      field(lib ? "lib-model" : "pr-save"),
      lib
        ? "Сначала создайте штамп или откройте набор."
        : "Сначала выберите сохранённую версию проекта.",
    );
  }
  let target = element(id);
  if (target?.closest("#view-options")) {
    if (!visible(field("view-options"))) field("view-settings")?.click();
    const tab = target.closest("[role=tabpanel]");
    if (tab) find('button[aria-controls="' + tab.id + '"]')?.click();
    expand(target);
    if (visible(target)) return { target };
    return where(field("view-camera-tab"), "Настройки камеры зависят от активной проекции.");
  }
  hidePopup();
  if (id === "free-camera") field("views")?.click();
  if (id === "frame" && !visible(field(id))) field("display")?.click();
  if (id.startsWith("frame-")) {
    if (!visible(field("timeline"))) host.command("file-timeline");
    if (target?.closest("#frame-settings") && !visible(target)) field("frame-config")?.click();
    if (target?.closest("#frame-inspector") && !visible(target)) field("frame-edit")?.click();
  }
  if (id === "timeline-toggle" && !visible(target)) {
    const item = await menuTarget("file-timeline", "view", signal);
    if (item) return { target: item };
  }
  if (
    visible(target) &&
    !target.closest(
      "#world-panel,#inspector,#transforms,#palette,#layers,#material-panel,#selection-strip,#transform-axes",
    )
  )
    return { target };
  const world =
    !!target?.closest("#world-panel,#world-layers,#world-operations") ||
    (chapter === "world" && id !== "add-layer") ||
    id === "enter-model";
  if (world || (id === "panel-layers" && chapter === "worlds")) {
    if (host.getMode() !== "world") await host.setMode("world");
    signal.throwIfAborted();
    panel(target?.closest("#world-layers") || id === "paint-world-layer" ? "layers" : "tools");
    if (id.startsWith("array-")) find("[data-world-mode=repeat]")?.click();
    if (id === "stamp-source") find("[data-world-mode=stamp]")?.click();
  } else {
    if (host.getMode() !== "model") await host.setMode("model");
    signal.throwIfAborted();
    if (
      id === "shader" ||
      id === "full" ||
      id === "repaint" ||
      id.startsWith("fx-") ||
      target?.closest("#edit-actions,#dimensions,#transforms,#volume-tools")
    ) {
      panel("edit");
      if ((id === "full" || id === "repaint") && field("transform-axes")?.hidden)
        field("transform-toggle")?.click();
      if (target?.closest("#fx-dialog") && !open) {
        field("fx-open")?.click();
        const d = field("fx-dialog");
        if (d?.matches("[open]")) d.dataset.guideOpened = "true";
      }
    } else if (
      id.startsWith("pal-") ||
      target?.closest("#palette,#color-menu") ||
      id === "index" ||
      id === "color-code"
    ) {
      panel("palette");
      if (target?.closest("#pal-adjust")) field("pal-tune")?.click();
      if (
        target?.closest("#pal-menu") ||
        ["pal-notes-button", "pal-files-button", "pal-export", "pal-format", "pal-flag"].includes(id)
      )
        field("pal-more")?.click();
      if ((id === "pal-export" || id === "pal-format") && !visible(target))
        field("pal-files-button")?.click();
      if (id === "hex-field") field("color-code")?.click();
    } else if (target?.closest("#layers,#stack-tabs,#layer-menu") || id === "select-layer") {
      if (visible(field("panel-layers"))) panel("layers");
      field("layers-tab")?.click();
      if (target?.closest("#layer-menu") && !visible(target)) field("layer-more")?.click();
    } else {
      panel("tools");
      if (
        target?.closest("#select-tools") ||
        id === "connected" ||
        ["select-clear", "select-move", "select-paint"].includes(id)
      )
        option("select")?.click();
      if (target?.matches("[data-brush]") && !visible(target)) option("add")?.click();
      if (
        ["same-color", "diagonal", "depth", "useFaceColor", "faceFirst"].includes(id) &&
        !visible(target)
      ) {
        if (chapter === "selection" || chapter === "start") {
          option("select")?.click();
          element("connected")?.click();
        } else revealBrush("face");
      }
      const form = target?.closest<HTMLElement>("[data-extra]")?.dataset.extra?.split(" ")[0];
      if (form && !visible(target)) revealBrush(form);
      else if (["box-direction", "gizmo", "hollow"].includes(id) && !visible(target))
        revealBrush("box");
      else if (["radius", "increase", "decrease"].includes(id) && !visible(target))
        revealBrush("voxel");
      else if (id === "stamp-source") revealBrush("stamp");
    }
  }
  target = element(id);
  if (target instanceof HTMLDetailsElement) target = target.querySelector("summary");
  expand(target);
  if (visible(target)) return { target };
  if (id === "panel-layers" && visible(field("layers-tab")))
    return { target: field("layers-tab") ?? document.body };
  if (id === "ungroup")
    return where(
      field("objects"),
      "Выберите группу в списке объектов. На месте кнопки группировки появится «Разгруппировать».",
    );
  if (id === "box-direction")
    return where(
      field("gizmo"),
      "Включите «Править рамку» и начните рисовать блок. Направление задаётся на рамке.",
    );
  if (id === "fx-mask" || id === "z0" || id === "z1") {
    panel("tools");
    option("select")?.click();
    return where(
      element("select-box"),
      id === "fx-mask"
        ? "Сначала создайте выделение. В «Правке» появится маска."
        : "Выделите объём по двум углам. У прямоугольного выделения можно менять границы по Z.",
    );
  }
  if (id === "shader-apply") {
    panel("edit");
    expand(field("fx-open"));
    return where(
      field("fx-open"),
      "Откройте шейдер и выберите предварительный просмотр. Кнопка «Готово» появится на холсте.",
    );
  }
  if (id.startsWith("transform-") || id === "manipulate" || id === "mask" || id.startsWith("select-")) {
    return where(
      option("select"),
      "Выделите несколько вокселей. Команда появится при работе с выделением.",
    );
  }
  if (id.startsWith("pal-")) return where(field("pal-more"), "Откройте нужный раздел в меню палитры.");
  if (id.startsWith("key"))
    return where(field("help"), "Откройте «Сочетания клавиш» и перейдите в «Назначения».");
  if (id === "touch-draw")
    return where(field("viewport"), "Рисование пальцем доступно на сенсорном экране.");
  if (id === "stamp-source")
    return where(
      find("[data-world-mode=stamp]"),
      "Добавьте образец через «Вид → Библиотека штампов…». Список появится после выбора образца.",
    );
  return where(
    find("#modes [aria-pressed=true]"),
    "Проверьте режим и выделение. Эта команда доступна только в подходящем контексте.",
  );
}
