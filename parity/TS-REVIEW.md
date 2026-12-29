# TS-15. Независимая проверка после перехода на TypeScript

Проверка относится к началу ревью, событие 1043. Замечания переданы Lead для исправления и повторного прогона. Запускал Node, без браузеров. В пяти существующих наборах прошли 25 тестов.

```sh
node --import ./scripts/ts-register.mjs --test --test-concurrency=1 test/document-worker.test.js test/editor-filter-messages.test.js test/file-save.test.js test/components.test.js test/project.test.js
```

## P1. Файл с сохранённым ракурсом дальней модели перестал открываться

В [project.ts](../src/io/project.ts) проверка слота применяла предел координат локальной камеры к мировым координатам. Для допустимого положения модели `[1010000, 0, 0]` получился слот с целью `[1010000, 0, -8]`. При загрузке через [viewpoints](../src/view/viewpoints.ts) это корректная локальная цель `[8, 8, 0]`. Старый декодер JS прочитал те же байты, новый отклонил весь проект. Проверку формы сохранённого ракурса стоит отделить от ограничений текущего вида.

Воспроизведение из корня через `node --import ./scripts/ts-register.mjs --input-type=module`. После исправления Lead повторил проверку перед передачей QA. Оба декодера прочитали файл и вернули одинаковые координаты слота.

```js
import { VoxelDocument } from "./src/model/document.ts";
import { VoxelVolume } from "./src/model/volume.ts";
import { initialData, evaluateGraph } from "./src/scene/graph.ts";
import { encodeWorkspace, decodeWorkspace } from "./src/io/project.ts";
import { OrbitCamera } from "./src/view/camera.ts";
import { viewpoints } from "./src/view/viewpoints.ts";
const scene = initialData(new VoxelDocument(new VoxelVolume([16, 16, 16])));
scene.nodes[0].t = [1010000, 0, 0];
const camera = new OrbitCamera([16, 16, 16]);
const graph = evaluateGraph(scene);
const views = viewpoints({
  camera,
  isWorld: () => false,
  getProject: () => ({ activeId: "n1", active: graph.items[0], graph }),
});
scene.cameras[0] = views.snapshot();
console.log(views.load(scene.cameras[0]), camera.target);
console.log(decodeWorkspace(encodeWorkspace(scene)).data.cameras[0].target);
```

## P2. Проверка JSON пропускала поля с несовместимым типом

В JSON версии 2 подставил `layers[0].color = {toString: 1}` и `patterns = [{name: "stamp", sourceId: null, model: models[0]}]`. И прямой путь, и `prepareDocument → structuredClone(result, {transfer}) → restoreDocument` оставили объект вместо числа и null вместо необязательной строки. Вызов `layer.color.toString(16)` из [render-layers.ts](../src/ui/render-layers.ts) упал с TypeError. Эта ошибка присутствовала и в JS. Проверка в [graph.ts](../src/scene/graph.ts) должна гарантировать целый RGB от 0 до 0xffffff для заданного цвета. Старые пустые ссылки на штамп можно привести к undefined в декодере.

## P2. Проверка объявлений пропускает типы выражений

Независимо обошёл через TypeScript API 66 026 узлов доступа к полям и индексам, вызовов, конструкторов, await, тернарных и бинарных выражений и утверждений ненулевого значения. Проверил `TypeFlags.Any` и отдельно строки типов для вложенных коллекций.

- `Array.isArray` давал элементы типа `any` в проверках координат и размеров в model/volume, model/camera-data, scene/transform, io/mesh-profile и в io/animation-rate. Подходит имеющийся `isList`.
- `instanceof THREE.Mesh` и `THREE.Line` в view/viewport оставляли geometry и material без конкретного типа. В ui/components подсчёт материалов через `Object.values(value ?? {})` попадал в перегрузку с `any[]`. Пять пустых `new Map()` имели неявные параметры `any` до присваивания типизированным полям.
- Результаты JSON.parse и чтения из IndexedDB поступали в unknown. У браузерных API, включая WebGL и postMessage, стандартная библиотека сама содержит any. Объявления приложения проверяются отдельно от этих сигнатур. Двойных приведений через unknown и операторов утверждения ненулевого значения в проверенных файлах не обнаружил.

## P3. Граница передачи компонентов

В [component-transfer.ts](../src/io/component-transfer.ts) упаковка обрабатывает models и копирует остальные поля. При `scene.patterns = [{name: "stamp", doc: new VoxelDocument()}]` после `packScene → structuredClone(data, {transfer}) → unpackScene` модель сохраняет класс VoxelDocument, а документ штампа становится обычным объектом. validateScene отклоняет результат. Текущие вызовы для компонентов уже исключают штампы. Достаточно явно исключить patterns из возвращаемого пакета и его типа. Для полных проектов есть отдельный [document-transfer.ts](../src/io/document-transfer.ts).

Фильтры проверяют вход и выход через [filter-messages.ts](../src/editor/filter-messages.ts). В остальных внутренних worker аннотация `MessageEvent<T>` задаёт ожидание получателя, а вызов `self.postMessage` сам по себе не сверяет его с отправителем. Для согласования хватит общего типа ответа и `satisfies` в месте отправки. Расхождений реально отправляемых полей на штатных путях не обнаружил.

## Повторная приёмка

После аудита исправлены чтение мировой камеры, проверка RGB слоя, нормализация старых ссылок на штампы и типизация данных, пересекающих границы Worker. Упаковка компонентов исключает штампы. Формат VBOX сохраняет их с геометрией. [Регрессии чтения](../test/workspace-validation.test.js) и [удалённая камера](../test/native-camera.test.js) проверяют оба декодера. [Проверка всего дерева](../scripts/check-types.mjs) теперь обходит также выражения и типы создаваемых коллекций. [Окончательная схема](TYPESCRIPT.md).
