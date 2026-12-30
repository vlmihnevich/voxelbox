// Commands are registered by the feature that owns the operation. Hotkeys
// and F1 can run them while the optional menu UI is not even loaded.
export const menuNames = { file: "Файл", import: "Импорт", export: "Экспорт", view: "Вид" };
export type MenuName = keyof typeof menuNames;

type Choice = readonly [id: string, label: string, shortcut?: string, hint?: string];
export const menus = {
  file: [
    [
      ["new", "Новый проект…", "Mod P"],
      ["open", "Открыть…", "Mod O"],
      ["projects", "Библиотека проектов…"],
    ],
    [
      ["file-save", "Сохранить", "Mod S"],
      ["save-as", "Сохранить как…", "Mod Shift S"],
    ],
    [
      ["recover", "Резервные копии…"],
      ["recover-models", "Восстановить из файла…"],
    ],
    [["demo", "Примеры…"]],
  ],
  import: [
    [
      ["import-scene", "Добавить сцену…", "", "Вставить объекты из другого проекта VOX или VBOX"],
      ["import-obj", "Модель или объём…", "", "OBJ с MTL и PNG, PLY, QB, XRAW, SLAB6 или XYZ"],
      ["import-image", "Изображение…", "", "Спрайт, карта высот, стопка срезов или ZIP с PNG"],
      ["frame-import", "Кадры анимации…"],
    ],
    [["component-open", "Компоненты проекта…", "", "Палитра, материалы, камера и настройки рендера"]],
  ],
  export: [
    [
      ["export", "Модель VOX", "", "Видимые слои текущей модели в одном объёме VOX 150"],
      ["export-scene", "Сцена VOX", "", "Объекты, слои и анимация в VOX 200"],
      ["vox-profile", "Настроить VOX…"],
    ],
    [
      ["export-obj", "Сетка OBJ"],
      ["export-ply", "Сетка PLY"],
    ],
    [
      ["export-png", "Изображение PNG", "6"],
      ["export-jpeg-file", "Изображение JPEG…", "Shift 6"],
      ["export-video", "Видео и анимация…"],
      ["capture-window", "Снимок окна PNG", "Mod 6"],
      ["export-slices", "Лист срезов PNG"],
    ],
    [
      ["component-save", "Компоненты проекта…", "", "Палитра, материалы, камера и настройки рендера"],
      ["export-more", "Другие форматы…", "", "QB, XRAW, спрайты, сетки и область экспорта"],
    ],
  ],
  view: [
    [
      ["file-timeline", "Шкала времени"],
      ["patterns", "Библиотека штампов…"],
      ["console-toggle", "Консоль", "F1"],
    ],
    [
      ["file-appearance", "Оформление…"],
      ["file-reset", "Сбросить вид и панели", "F12"],
    ],
    [
      ["file-manual", "Руководство…"],
      [
        "inspect-control",
        "Что это?",
        "Shift F1",
        "Выберите элемент интерфейса или нажмите Shift F1 над ним",
      ],
      ["file-keys", "Сочетания клавиш…", "?"],
    ],
  ],
} as const satisfies Record<MenuName, readonly (readonly Choice[])[]>;
export type MenuEntry = (typeof menus)[MenuName][number][number];
export type FileCommand = MenuEntry[0];
const actions = new Map<FileCommand, () => void>();
export function bindFileAction(id: FileCommand, action: () => void) {
  actions.set(id, action);
}
export function fileActionEnabled(id: FileCommand) {
  return (
    actions.has(id) &&
    !((id === "save-as" || id === "file-save") && document.querySelector("#save:disabled"))
  );
}
export function runFileAction(id: FileCommand) {
  if (!fileActionEnabled(id)) return false;
  actions.get(id)?.();
  return true;
}
