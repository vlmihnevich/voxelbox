import type { KeyRows } from "./keymap.ts";
import type { EditorContext } from "./context.ts";
import { isRecord } from "../model/values.ts";
type PaletteActions = Pick<EditorContext, "getSession" | "getColor"> & {
  previewColor(color: number | null): void;
};
import { keymap } from "./keymap.ts";
import { hex } from "../model/palette.ts";
import { toHSV, fromHSV } from "../editor/colors.ts";
import { $, axisInputs, setAxes, query, input, eventElement } from "./controls.ts";

const shortcuts: KeyRows = {
  "Работа мышью": [
    ["Вращение", "ПКМ"],
    ["Сдвиг", "СКМ"],
    ["Масштаб", "Колесо"],
    ["Вращение", "X + ЛКМ"],
    ["Сдвиг", "Пробел + ЛКМ"],
    ["Масштаб", "Z + ЛКМ"],
    ["Взять цвет", "Alt + ЛКМ"],
    ["Радиус", "Ctrl Alt + ЛКМ"],
    ["Перемещение", "Ctrl + ЛКМ"],
    ["Слой вне выделения", "Alt Shift + ЛКМ"],
    ["Выбрать слои", "Ctrl + ЛКМ"],
    ["Диапазон слоёв", "Shift + ЛКМ"],
  ],
  "Вид и режимы": [
    ["Консоль", "F1"],
    ["Рендер", "F2"],
    ["Модель / мир на сцене", "Tab"],
    ["Снимок", "6"],
    ["Снимок JPEG", "Shift 6"],
    ["Снимок окна", "Ctrl 6"],
    ["Записать / взять вид", "7 / 8"],
    ["Модель в мире", "Двойной щелчок"],
    ["Справка", "?"],
  ],
  Выделение: [
    ["Манипулятор", "J"],
    ["Поворот на 5° / 15°", "Shift / Shift Alt"],
    ["Сдвиг по X и Y", "← ↑ → ↓"],
    ["Сдвиг по Z", "PgUp / PgDn"],
    ["Вырезать", "Ctrl X"],
    ["Копировать", "Ctrl C"],
    ["Вставить", "Ctrl V"],
    ["Применить", "Enter"],
    ["Отмена / снять", "Esc"],
    ["Удалить", "Del"],
    ["Выделить слой", "Ctrl A"],
    ["Инвертировать", "Ctrl I"],
  ],
  "Файл и история": [
    ["Новый проект", "Ctrl P"],
    ["Копия в библиотеку", "Ctrl Shift P"],
    ["Открыть", "Ctrl O"],
    ["Сохранить", "Ctrl S"],
    ["Сохранить как", "Ctrl Shift S"],
    ["Отменить", "Ctrl Z"],
    ["Повторить", "Ctrl Shift Z"],
  ],
  "Штамп и маски": [
    ["Повернуть по Z", "− / ="],
    ["Повернуть по X / Y", "9 / 0"],
    ["Сбросить сдвиг", "Home"],
    ["Дополнить маску", "Shift + ЛКМ"],
    ["Вычесть из маски", "Alt + ЛКМ"],
    ["Только один слой", "Alt + глаз"],
  ],
  Палитра: [
    ["Диапазон", "Shift + ЛКМ"],
    ["Группа", "Протянуть"],
    ["Обмен", "Ctrl + тянуть"],
    ["Копия", "Ctrl Shift + тянуть"],
    ["Градиент", "Ctrl Alt + тянуть"],
  ],
  Мир: [
    ["Группа", "Ctrl R"],
    ["Разгруппировать", "Ctrl Shift R"],
    ["Отвязать", "Ctrl T"],
    ["Скрыть / показать", "Ctrl H"],
    ["Показать все", "Ctrl Shift H"],
    ["На пол", "G"],
    ["Рамка / повтор / штамп", "M / N / P"],
    ["Двусторонний повтор", "Shift"],
    ["Штамп в мире", "Ctrl Alt + ЛКМ"],
    ["Отвязать группу", "Ctrl Shift T"],
  ],
  Отображение: [
    ["Сетка", "Ctrl G"],
    ["Рёбра", "Ctrl E"],
    ["Границы", "Ctrl F"],
    ["Масштаб интерфейса", "Ctrl − / ="],
    ["Сброс панелей", "F12"],
    ["Пол", "Ctrl U"],
    ["Каркас", "Ctrl M"],
    ["Фоновые объекты", "Ctrl B"],
  ],
  "Шкала времени": [
    ["Пуск / пауза", "Shift + Пробел"],
    ["Добавить ключ", "K"],
    ["Кадр назад / вперёд", ", / ."],
    ["Ключ назад / вперёд", "Ctrl , / ."],
    ["Первый / последний", "Ctrl Shift , / ."],
    ["Копия ключа", "Ctrl Shift + тянуть"],
    ["Записать / удалить", "F5 / F6"],
  ],
};
function shortcutSheet() {
  const dialog = $("hotkeys", "dialog");
  keymap(dialog, shortcuts);
  $("help").onclick = () => dialog.showModal();
  query(dialog, "[data-close]").onclick = () => dialog.close();
  dialog.addEventListener("click", (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      dialog.close();
  });
  return dialog;
}

function colorEditor({ getSession, getColor, previewColor }: PaletteActions, close: () => void) {
  const form = $("color-menu", "form"),
    code = input("hex-field");
  const plane = $("color-plane"),
    hue = input("color-hue");
  const fields = axisInputs(query(form, ".axes"), "Канал", 0, 255, "RGB");
  const hsv = axisInputs($("hsv-fields"), "Канал", 0, 100, "HSV");
  hsv[0].max = "360";
  const value = () => parseInt(code.value.replace("#", ""), 16);
  function sync(source?: "open" | HTMLInputElement[]) {
    const rgb = value();
    if (!code.validity.valid) return previewColor(null);
    if (source !== fields) setAxes(fields, [rgb >> 16, (rgb >> 8) & 255, rgb & 255]);
    if (source !== hsv) setAxes(hsv, toHSV(rgb).map(Math.round));
    code.style.borderLeft = "18px solid " + hex(rgb);
    const [h, s, v] = hsv.map((field) => field.valueAsNumber);
    hue.value = String(h);
    plane.style.backgroundColor = "hsl(" + h + " 100% 50%)";
    query(plane, ":scope > :first-child").style.left = s + "%";
    query(plane, ":scope > :first-child").style.top = 100 - v + "%";
    if (source !== "open") previewColor(rgb);
  }
  function point(event: PointerEvent) {
    const area = plane.getBoundingClientRect();
    const percent = (x: number) => Math.round(100 * Math.min(1, Math.max(0, x)));
    hsv[1].valueAsNumber = percent((event.clientX - area.x) / area.width);
    hsv[2].valueAsNumber = percent(1 - (event.clientY - area.y) / area.height);
    hsv[1].dispatchEvent(new Event("input"));
  }
  plane.onpointerdown = (e) => {
    if (e.button !== 0) return;
    plane.setPointerCapture(e.pointerId);
    point(e);
  };
  plane.onpointermove = (e) => {
    if (plane.hasPointerCapture(e.pointerId)) point(e);
  };
  hue.oninput = () => {
    hsv[0].value = hue.value;
    hsv[0].dispatchEvent(new Event("input"));
  };
  $("screen-color").hidden = !window.EyeDropper;
  $("screen-color").onclick = async () => {
    try {
      if (!window.EyeDropper) return;
      const result = await new window.EyeDropper().open();
      code.value = result.sRGBHex;
      sync();
    } catch (err) {
      if (!isRecord(err) || err.name !== "AbortError")
        $("message").textContent = "Пипетка недоступна в этом браузере";
    }
  };
  code.oninput = () => sync();
  for (const source of [fields, hsv])
    for (const field of source) {
      field.required = true;
      field.oninput = () => {
        if (!source.every((f) => f.validity.valid)) return;
        code.value = hex(
          source === fields
            ? fields.reduce((rgb, f) => rgb * 256 + f.valueAsNumber, 0)
            : fromHSV([hsv[0].valueAsNumber, hsv[1].valueAsNumber, hsv[2].valueAsNumber]),
        );
        sync(source);
      };
    }
  form.onsubmit = (e) => {
    e.preventDefault();
    input("color").value = hex(value());
    input("color").dispatchEvent(new Event("change"));
    close();
  };
  form.addEventListener("panelclose", () => previewColor(null));
  return () => {
    code.value = hex(getSession().doc.palette[getColor()]);
    sync("open");
    if (matchMedia("(pointer:fine)").matches) code.select();
  };
}

export function menus(options: PaletteActions) {
  let active: { current: HTMLElement; trigger: HTMLButtonElement } | undefined;
  const dialog = shortcutSheet();
  function close(restore = true) {
    if (!active) return;
    const { current, trigger } = active;
    current.hidden = true;
    current.dispatchEvent(new Event("panelclose"));
    trigger.setAttribute("aria-expanded", "false");
    if (restore) trigger.focus({ preventScroll: true });
    active = undefined;
  }
  const editColor = colorEditor(options, close);
  function position() {
    if (!active) return;
    const { current, trigger } = active;
    const box = trigger.getBoundingClientRect();
    const { width: w, height: h } = current.getBoundingClientRect();
    const zoom = w / Math.max(1, current.offsetWidth);
    // Viewport menus align to the inner edge of their own toolbar. This
    // keeps them out from under the palette on compact desktop layouts.
    const views = trigger.closest(".view-group");
    const left = views
      ? views.matches(":first-child")
        ? views.getBoundingClientRect().left
        : views.getBoundingClientRect().right - w
      : box.left + w + 8 < innerWidth
        ? box.left
        : box.right - w;
    const top =
      box.bottom + h + 12 > innerHeight && box.top > h + 12 ? box.top - h - 5 : box.bottom + 5;
    current.style.top = Math.max(8, Math.min(innerHeight - h - 8, top)) / zoom + "px";
    current.style.left = Math.max(8, Math.min(innerWidth - w - 8, left)) / zoom + "px";
  }
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (
        active &&
        e.target instanceof Node &&
        !active.current.contains(e.target) &&
        !active.trigger.contains(e.target)
      )
        close(false);
    },
    true,
  );
  document.addEventListener("focusin", (e) => {
    if (
      active &&
      e.target instanceof Node &&
      !active.current.contains(e.target) &&
      !active.trigger.contains(e.target)
    )
      close(false);
  });
  window.addEventListener("resize", position);
  for (const button of document.querySelectorAll<HTMLButtonElement>(
    "button[aria-expanded][aria-controls]",
  )) {
    const popup = document.getElementById(button.getAttribute("aria-controls") ?? "");
    if (!popup?.classList.contains("popup")) continue;
    button.addEventListener("click", () => {
      const wasOpen = active?.current === popup;
      close(false);
      if (wasOpen) return;
      active = { current: popup, trigger: button };
      if (popup === $("file-menu"))
        $("file-name-mobile").textContent =
          $("filename").textContent + ($("dirty").textContent ? " · Изменён" : "");
      popup.hidden = false;
      button.setAttribute("aria-expanded", "true");
      popup.dispatchEvent(new Event("panelopen"));
      position();
      if (popup === $("color-menu")) editColor();
      else
        popup
          .querySelector<HTMLElement>("button:enabled, input, select")
          ?.focus({ preventScroll: true });
    });
    popup.addEventListener("click", (e) => {
      const action = eventElement(e).closest("button");
      if (!action) return;
      if (
        (popup.classList.contains("menu") && popup !== $("display-menu")) ||
        action.hasAttribute("data-close")
      )
        close();
      if (action.dataset.click) $(action.dataset.click).click();
    });
  }
  window.addEventListener(
    "keydown",
    (e) => {
      const current = active?.current;
      if (!(e.target instanceof Element)) return;
      if (dialog.open) {
        e.stopPropagation();
        return;
      }
      if (current && e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        current.dispatchEvent(new Event("panelcancel"));
        close();
        return;
      }
      if (current === $("file-menu") && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        const column = e.target.closest(".file-column");
        if (!column) return;
        const at = [...column.querySelectorAll("button:enabled")].indexOf(e.target);
        const other = e.key === "ArrowLeft" ? column.previousElementSibling : column.nextElementSibling;
        const choices = other?.querySelectorAll<HTMLButtonElement>("button:enabled");
        if (choices?.length) choices[Math.max(0, Math.min(at, choices.length - 1))].focus();
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (
        current?.classList.contains("menu") &&
        ["ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)
      ) {
        const items = [...current.querySelectorAll<HTMLButtonElement>("button:enabled")];
        const next =
          items.findIndex((b) => b === document.activeElement) + (e.key === "ArrowUp" ? -1 : 1);
        items[
          e.key === "Home"
            ? 0
            : e.key === "End"
              ? items.length - 1
              : (items.length + next) % items.length
        ]?.focus();
        e.preventDefault();
        e.stopPropagation();
        return;
      }
      if (e.key === "?" && !e.target.closest("input,select,textarea,[contenteditable]")) {
        e.preventDefault();
        e.stopPropagation();
        close();
        dialog.showModal();
      }
    },
    true,
  );
}
