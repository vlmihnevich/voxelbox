// A projection of archived observations. No action is simulated here.
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { unzipSync } from "three/examples/jsm/libs/fflate.module.js";
import { info, suite, difference } from "./paired-data.mjs";

const sections = {
  QA: "Жесты и связи",
  QOdd: "Модель · 9 × 7 × 5",
  QEven: "Модель · 8 × 8 × 8",
  QGroup: "Мир · сборка",
  QOverlap: "Мир · пересечение",
};
const labels = {
  Base: "Открыть и сохранить",
  FlipX: "Отразить по X",
  LoopX: "Сдвинуть циклически",
  RotZ: "Повернуть вокруг Z",
  RotX: "Повернуть вокруг X",
  MirrorX: "Достроить отражение",
  DiagZ: "Отразить по диагонали",
  Angle: "Повернуть на 30°",
  Shear: "Сдвинуть с наклоном",
  Scale: "Увеличить вдвое",
  ScaleX: "Растянуть по X",
  Repeat: "Повторить по X и Y",
  Shrink: "Обрезать пустые поля",
  Double: "Удвоить сетку",
  Half: "Уменьшить вдвое",
  Dilate: "Нарастить поверхность",
  Erode: "Снять внешний слой",
  Fill: "Перекрасить модель",
  Full: "Заполнить объём",
  Reverse: "Обратить заполнение",
  Ellipsoid: "Эллипсоид",
  Pyramid: "Пирамида",
  Cone: "Конус",
  Cylinder: "Цилиндр",
  KeyU: "Заполнить клавишей U",
  ClearCone: "Конус после очистки",
  ClearPyramid: "Пирамида после очистки",
  ColorSet: "Задать цвет",
  ColorShift: "Прибавить красный",
  Move: "Сдвинуть на две ячейки",
  Ground: "Поставить на пол",
  GroundKey: "Опустить сборку клавишей G",
  Turn: "Повернуть сборку",
  Flip: "Отразить сборку",
  AlignLo: "Выровнять по низу",
  AlignMid: "Совместить центры",
  AlignHi: "Выровнять по верху",
  Stack: "Сгруппировать",
  Link: "Вставить ссылки",
  Copy: "Вставить копии",
  Position: "Задать X сборки",
  Hide: "Скрыть объекты",
  Union: "Объединить",
  Intersection: "Пересечь",
  Subtract: "Вычесть без операнда",
  Replace: "Заменить без операнда",
  CutMarked: "Вычесть из двух основ",
  ReplaceMarked: "Заменить цвет двух основ",
};
const gaps = {
  "05": "FlipX RotZ RotX MirrorX DiagZ Angle Shear Shrink",
  "06": "Scale ScaleX Repeat Half",
  "07": "Ellipsoid Pyramid Cone Cylinder KeyU Full",
  "08": "Dilate Erode",
  "09": "Ground GroundKey Turn Flip AlignMid Link Copy Position",
  10: "Intersection Subtract Replace CutMarked ReplaceMarked",
  12: "ColorShift ColorSet",
};
const notes = {
  Ground: "Слева сохраняется перепад высот. Справа нижняя грань каждой детали опускается до нуля.",
  Position:
    "Слева у всей сборки меняется X на единицу. Справа все три центра получают X = 4 и детали накладываются.",
  Half: "В обоих файлах размер сетки уменьшен вдвое. В Voxelbox из тридцати исходных вокселей сохранился один.",
  Scale:
    "MagicaVoxel расширяет сетку до нужного размера. Voxelbox отклоняет преобразование и оставляет исходную форму. Для удвоения всей сетки в обоих редакторах работает x2.",
  Full: "MagicaVoxel заполняет всё активным цветом. Voxelbox добавляет недостающие ячейки и сохраняет прежнюю окраску.",
  Dilate:
    "Наращивание в этих примерах совпадает с расчётом по 26 соседям слева и по шести соседям справа.",
  Erode:
    "Слева сняты все ячейки. Справа сохранился центральный воксель, у которого заняты соседи по всем шести граням.",
  CutMarked: "Средняя деталь служит резцом. Слева вырез проходит через обе основы, справа через одну.",
  ReplaceMarked: "Средняя деталь задаёт цвет. Слева изменились обе основы, справа только одна.",
  Intersection: "Общие ячейки совпали, цвет всех 32 ячеек и размер итоговой модели различаются.",
  Subtract:
    "Без отмеченного операнда слева сохранились три объекта. Voxelbox использует остальные объекты как операнды и создаёт один результат.",
  Link: "Слева вставка на месте. Справа каждая копия сдвинута на две ячейки по X и Y.",
  Shrink: "Локальные ячейки совпадают. В сцене центр модели после обрезки оказался в разных местах.",
  ColorSet:
    "Проверяется ячейка палитры 79. Цвет образца изменился только в MagicaVoxel. Геометрия не меняется.",
  Cone: "MagicaVoxel строит примитив вместо прежней формы. Voxelbox добавляет его к имеющейся модели.",
};
const aliases = {
  GroundKey: "Ground",
  KeyU: "Full",
  Copy: "Link",
  Replace: "Subtract",
  ColorShift: "ColorSet",
  Pyramid: "Cone",
  Cylinder: "Cone",
  Ellipsoid: "Cone",
};
const probes = [
  {
    id: "Esc",
    gap: "01",
    label: "Удаление после Esc",
    command: "По цвету → Esc → Delete",
    left: "esc",
    right: "replay2/esc",
    note: "В обоих редакторах выбрано 84 из 441. Слева удалены только выбранные ячейки. Справа Esc снял маску и Delete очистил слой. Один шаг отмены возвращает геометрию.",
  },
  {
    id: "Copies",
    gap: "02",
    label: "Независимые копии",
    command: "Ctrl+C → Ctrl+V → слой 1 → I",
    left: "cpdirect",
    right: "cpback",
    folder: "QA-14",
    layer: 0,
    note: "Показан второй объект, который не выбирали для правки. После обмена он тоже перекрасился. Слева и справа последнюю правку выполняли в MagicaVoxel.",
  },
  {
    id: "Keys",
    gap: "03",
    label: "Общий ключ формы",
    command: "Кадр 1 → Delete → F5",
    left: "oe3",
    right: "rimpedit",
    layer: 0,
    frame: 1,
    note: "Показан второй экземпляр на кадре 1. После правки в исходном файле очистились оба. После обмена Voxelbox разделил форму и второй экземпляр остался заполненным.",
  },
  {
    id: "Record",
    gap: "11",
    label: "Запись ключа формы",
    command: "F5 → . → F5 → I → сохранить",
    left: "mvan1",
    right: "replay2/edited",
    frame: 1,
    note: "Сравнивается записанный ключ 1. В MagicaVoxel он ещё хранит три цвета. В Voxelbox уже записана перекраска. После дополнительного F5 оба ключа 1 одноцветные. Активные краски редакторов различаются.",
  },
  {
    id: "Region",
    gap: "04",
    label: "Начальный режим N",
    command: "N → левая тумба → Delete",
    left: "single",
    right: "replay2/region",
    note: "В исходном профиле MagicaVoxel выбираются обе области одного цвета. В Voxelbox выбирается связная область.",
  },
  {
    id: "Drag",
    gap: "04",
    label: "Перенос через край",
    command: "По цвету → Ctrl + перетаскивание на 5 по X",
    left: "wrap",
    right: "replay2/drag",
    note: "Слева 24 вокселя перешли через правый край. В Voxelbox перенос вышел за границы и модель не изменилась.",
  },
  {
    id: "Loop",
    gap: "04",
    label: "Циклический перенос",
    command: "Ctrl + перенос → сравнение с J · Цикл",
    left: "wrap",
    right: "replay2/loop",
    note: "Два разных способа сдвига по X на пять ячеек. Справа цикл ограничен габаритами выделения, слева — всей шириной сетки.",
  },
];
function display(state, file) {
  const { cells, rows, size, pose, objects, groups, palette } = state;
  return {
    file,
    size,
    pose,
    objects,
    groups,
    rows,
    colors: Object.fromEntries([...new Set([79, ...cells.values()])].map((n) => [n, palette[n]])),
    points: [...cells].map(([key, index]) => [...key.split(",").map(Number), index]),
  };
}
function buildRow(entries, left, right, meta) {
  const a = info(entries[left], meta.world, meta),
    b = info(entries[right], meta.world, meta);
  const delta = difference(a, b);
  return { ...meta, delta, a: display(a, left), b: display(b, right) };
}
export function projectPairs(zip, { verified = false } = {}) {
  const entries = unzipSync(zip);
  const outcomes = {
    Esc: "Из 441 ячейки удалены 84. В обоих редакторах осталось 357. Проверка отмены вернула и геометрию, и исходное выделение.",
    Copies:
      "Показан второй объект. При перекраске первого в MagicaVoxel второй сохранил все свои цвета и до, и после обмена с Voxelbox.",
    Keys: "Кадр 1 второго экземпляра пуст в обоих случаях. Обмен через Voxelbox сохранил общую форму и 441 ячейку кадра 0.",
    Region:
      "При первом выборе через N затронуты оба участка цвета 53. После удаления осталось 357 ячеек.",
    Drag: "Обе программы перенесли через границу 24 вокселя. На другой стороне сетки они сохранили свои координаты по Y и Z.",
    Loop: "Здесь сравниваются два разных жеста. J → «Цикл» работает внутри маски. Для перехода через край всей модели теперь используется Ctrl и перетаскивание.",
  };
  const rows = probes.map((p) => {
    const path = (s) => (p.folder ?? "QA-13") + "/" + s + ".vox";
    const row = buildRow(entries, path(p.left), path(p.right), { ...p, key: "QA", via: p.layer === 0 });
    if (verified && outcomes[p.id]) row.note = outcomes[p.id];
    return row;
  });
  for (const [id, item] of Object.entries({ ...suite(false).cases, ...suite(true).cases })) {
    const { title, command } = item;
    const action =
      [command]
        .flat()
        .map((s) => (s.startsWith("@") ? s.slice(1).toUpperCase() : s))
        .join(" → ") || "Без правок";
    const result = Buffer.from(entries["REF-06/V" + id + ".txt"])
      .toString()
      .trim();
    const row = buildRow(entries, "REF-06/M" + id + ".vox", "REF-06/V" + id + ".vox", {
      ...item,
      id,
      command: action,
      label: labels[title],
      error: result.includes("command-error"),
    });
    assert.ok(row.label, id);
    if (row.delta.same)
      row.note =
        title === "Base"
          ? "Контроль без правок. Оба сохранения совпали по проверяемым полям."
          : "Для этой сцены совпали все проверяемые поля.";
    else {
      row.gap = Object.entries(gaps).find(([, s]) => s.split(" ").includes(title))?.[0];
      row.note =
        notes[aliases[title] ?? title] ??
        (row.error
          ? "Voxelbox отклонил команду. В MagicaVoxel форма изменилась."
          : item.world
            ? "Расположение деталей отличается. Сравните координаты объектов в таблице."
            : "Изменились габариты, расположение или окраска ячеек. Сетка показывает локальные координаты.");
      assert.ok(row.gap, id);
    }
    rows.push(row);
  }
  return { sections, rows };
}
const dimension = (state) => state.size ?? state.objects + " об. / " + state.groups + " гр.";
function table({ rows }) {
  const results = rows.filter((r) => r.key !== "QA");
  const count = (condition) => results.filter(condition).length;
  const lines = [
    "# REF-06 · Сохранения по парам",
    "",
    "[Методика и команды](REF-06.md) · [Открыть сравнение](../out/Actions.html) · [Исходные VOX и ответы F1](measurements.zip)",
    "",
    "Ссылка в первом столбце открывает эту пару в просмотре. Сначала идут данные MagicaVoxel, затем Voxelbox. В скобках число занятых ячеек. Для сцены учитываются уникальные занятые позиции после наложения. Δ формы — число координат, занятых лишь с одной стороны. Δ индекса — число общих позиций с разными номерами цвета. Отдельно сравниваются габариты, положение и палитра.",
    "",
    "В таблице " +
      results.length +
      " пар, из них " +
      count((r) => r.title === "Base") +
      " контроля без изменений. Различия найдены в " +
      count((r) => !r.delta.same) +
      " парах. Отказ означает сообщение об ошибке в F1 Voxelbox. Одинаковая геометрия сама по себе не устанавливает равенство связей, ключей и настроек.",
    "",
  ];
  for (const [key, title] of Object.entries(sections).slice(1)) {
    lines.push(
      "## " + title,
      "",
      "| Действие | MagicaVoxel | Voxelbox | Δ формы | Δ индекса | Дополнительно | Итог |",
      "|---|---|---|---:|---:|---|---|",
    );
    for (const { id, command, a, b, delta: d, error, gap } of results.filter((r) => r.key === key)) {
      const extra = [
        error && "Отказ",
        a.pose !== b.pose && "Центр " + a.pose + " → " + b.pose,
        d.palette.length && "Палитра " + d.palette.join(","),
        d.metadata && !a.size && "Структура или поза",
      ].filter(Boolean);
      const state = (s) => dimension(s) + " (" + s.points.length + ")";
      lines.push(
        "| [`" +
          command.replaceAll("|", "∣") +
          "`](../out/Actions.html#" +
          id +
          ") | " +
          state(a) +
          " | " +
          state(b) +
          " | " +
          d.shape +
          " | " +
          d.tint +
          " | " +
          (extra.join(" · ") || "—") +
          " | " +
          (d.same ? "Совпало" : "GAP-" + gap) +
          " |",
      );
    }
    lines.push("");
  }
  return lines.join("\n");
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const data = projectPairs(await readFile(new URL("../../parity/measurements.zip", import.meta.url)));
  const path = new URL("../../parity/REF-06-results.md", import.meta.url);
  if (process.argv[2] === "--write") await writeFile(path, table(data));
  else
    assert.equal(
      await readFile(path, "utf8"),
      table(data),
      "Refresh the measurements table using --write",
    );
  console.log(
    "Verified",
    data.rows.length,
    "pairs including",
    probes.length,
    "gesture and exchange examples",
  );
}
