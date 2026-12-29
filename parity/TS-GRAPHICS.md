# TS-05. Растер и трассировка

Растровый вид читает модель и общие ресурсы проекта. Видимые копии используют общую геометрию. Рендер получает отдельный снимок камеры, объёма и материалов. Отмена HDR сохраняет в истории байты источника. Прерывание фото и сброс фильтра освобождают временные ресурсы. Загрузка OIDN по запросу сохранена.

## Сравнение до и после переноса

Пока соседние исходные JS ещё присутствовали, локальный сервер поочерёдно отдал JS и TS двум страницам Chromium с SwiftShader. Для JS задано окружение `VOXELBOX_JS=1`, для TS — `VOXELBOX_JS=0`. Одинаковая камера смотрела на модель 19 × 18 × 16. Для x от 1 до 17, y от 1 до 16 высота равна 16 при x < 8 и 10 иначе. Индекс ячейки равен 1 + (x + y + z) % 5. Второй материал — стекло с пропусканием 0,65 и IOR 1,42, четвёртый — металл с металличностью 0,85 и шероховатостью 0,17.

Кадр 105 × 80, в растровом виде активна кисть покраски с наведением на (2, 1, 1). Для каждой из шести форм запущены два прохода трассировки с глубиной два и разреженной упаковкой. После отображения кадра считаны RGBA8 через `gl.readPixels`, затем отдельно сверены каналы RGB.

| Кадры | Проверено каналов RGB | Различия | Максимум по каналу |
| --- | ---: | ---: | ---: |
| Растровый вид | 25 200 | 0 | 0 |
| cube, sphere, brick, cylinder, marching, clay | 151 200 | 0 | 0 |

Проверка выбрана для сравнения версий на одном устройстве. Она не оценивает различия между драйверами. Встроенное ПО шумоподавления OIDN на Metal в этот прогон не входило.

## Проверки

- `node scripts/check-types.mjs view/ render/` — 1 980 объявлений без замечаний. В диагностике `npm run typecheck` нет ошибок этих двух каталогов.
- `node --import ./scripts/ts-register.mjs --test test/{graphics,surface,workplane,face-drag,face-perf-solid,projects,world-drag,render,render-environment,render-profile,render-sparse,render-state}.test.js` — 55 из 55. Покрыты жесты, миниатюры, границы тайлов, отмена, фильтрация изменений, HDR и линзы.
- `node --test --test-concurrency=1 test/browser/{graphics,render,render-sparse,large-world}.test.js` — 13 из 13. Пройдены проверки отложенной загрузки, остановки накопления, потери и восстановления WebGL, прозрачного PNG, фото по частям и больших миров.
- SHA-256 от JSON экспортов `render/shaders` одинаков для JS и TS. Значение `44baf766e1b97b996d0433868d1f74eb354e3c27d88cf596e2e1c728caaee292`.

Команда `node --expose-gc --import ./scripts/ts-register.mjs test/graphics.bench.mjs sparse128 world` измеряет подготовку на CPU, без задержки дисплея. После 8 разогревающих событий выполнено по 128 измерений, Apple M5 Pro, Node 26.3.1.

| Сцена | Наведение p95, мс | Вращение p95, мс | Изменение цвета p95, мс | Изменение формы p95, мс |
| --- | ---: | ---: | ---: | ---: |
| sparse128 | 0,0713 | 0,0090 | 0,0981 | 0,0941 |
| world | 0,1788 | 0,0309 | 0,2173 | 0,1974 |

## TS-10. Панели рендера

Форма и экспорт обращаются к типам настроек, прогресса и данных HDR. Шаг истории создаётся только при подтверждении изменений. Черновик принадлежит палитре и выбранному индексу. Настройки съёмки хранятся отдельно по владельцу сессии.

- `node scripts/check-types.mjs ui/render ui/material-scope ui/capture-settings ui/color-strip` — 656 объявлений без замечаний.
- `node --import ./scripts/ts-register.mjs --test test/{colors,command-capture,render-state,render-profile,render-environment,console-extra,console-actions}.test.js` — 36 из 36.
- `node --test --test-concurrency=1 test/browser/{render-panel,render-profile,render-environment,command-capture,material-layout}.test.js` — 8 из 8. В том числе отмена и повторный запуск фото, автоприменение фильтра, локальный HDR с сохранением в VBOX, сравнение консоли и инспектора после отмены.

## TS-13. Палитра

Редактор хранит отдельно выделение и временную палитру. Жест и отмена действуют на видимые изменения, подтверждение передаёт одну команду истории. Импорт перепроверяет текущую сессию и ревизию. Экспорт палитры для текстуры OBJ принимает объект с полем `palette`.

- `node scripts/check-types.mjs ui/palette ui/quick-colors ui/color-adjust` — 409 объявлений без замечаний.
- `node --import ./scripts/ts-register.mjs --test test/colors.test.js test/mesh-profile.test.js` — 9 пройдены, 2 внешних эталона Win64 пропущены набором тестов.
- `node --test --test-concurrency=1 test/browser/{palette,palette-notes,color-preview,scene-recolor,export-profiles}.test.js` — 14 из 14. Проверены отмена жеста, групповые материалы, градиенты, заметки, временная окраска и экспорт текстуры OBJ.

## TS-14. Каталог и анимация

Записи библиотеки и автокопии различаются по наличию байтов. Миниатюры связаны с DOM через WeakMap. Ключи движения и модели, границы диапазона и перетаскивание на шкале имеют отдельные типы. При экспорте запоминаются исходные режим, кадр и камера.

- `node scripts/check-types.mjs ui/projects ui/sequence ui/timeline` — 620 объявлений без замечаний.
- `node --import ./scripts/ts-register.mjs --test test/{project,projects,animation-keys,animation-rate,timeline-commands,timeline-ops,sequence}.test.js` — 29 из 29.
- `node --test --test-concurrency=1 test/browser/{timeline,timeline-commands,animation-keys,animation-rate}.test.js` — 12 из 12. Проверены отмена черновика, дробная скорость, групповые правки, ключи, импорт листов и последовательностей VOX.
- Первая проверка одновременной записи из двух вкладок обнаружила несовместимость валидации IndexedDB. Запись без `size` и `models` ранее считалась допустимой. В `src/io/catalog.ts` восстановлена проверка этих полей только при наличии. В панели для таких проектов остаются название, размер файла и дата.
- После исправления повторный запуск `node --test --test-concurrency=1 test/browser/{projects,qa-project,scene}.test.js` прошёл 10 из 10. В том числе восстановление после неудачной записи IndexedDB, устаревшая вкладка, сохранение изменений при отмене, ZIP и лист кадров PNG.

## Сводка проверок миграции

Во всех четырёх группах проверено 3 673 объявления. Прошло 57 разных браузерных сценариев Chromium с SwiftShader. Числа модульных проверок отдельных групп пересекаются. Запуски с `ts-register.mjs` относятся к этапу сосуществования TS и JS. Финальную приёмку после удаления JS проводит QA.

## TS-19. Проверка строгих необязательных полей

После перехода на явные импорты TS включены `exactOptionalPropertyTypes`, `noUnusedLocals` и `noUnusedParameters`. Для геометрии и экземпляров Three.js используются предикаты типов, кэш тайлов создаёт типизированные коллекции, к шейдеру привязываются конкретные параметры материала. Внутреннее состояние захвата кадра и OIDN допускает явный сброс. При снятии фиксации фокусировки прежняя глубина заменяется значением схемы и удаляется при нормализации.

- `npm run typecheck` прошла. Отдельно `node scripts/check-types.mjs view/ render/ ui/render ui/material-scope ui/capture-settings ui/color-strip ui/palette ui/quick-colors ui/color-adjust ui/projects ui/sequence ui/timeline` проверила 3 683 объявления и 15 070 выражений без замечаний.
- `node --import ./scripts/ts-register.mjs --test test/{graphics,surface,workplane,face-drag,face-perf-solid,projects,world-drag,render,render-environment,render-profile,render-sparse,render-state,colors,command-capture,console-extra,console-actions,project,animation-keys,animation-rate,timeline-commands,timeline-ops,sequence}.test.js` — 105 из 105.
- Дополнительная проверка в Node подтвердила снятие фиксации фокуса с undo и redo, отмену захвата с сигналом и без него, отсутствие необязательных полей прогресса до инициализации GPU, одноуровневый атлас и применение палитры в двух вариантах шейдера Three.js.
- Эти проверки выполнялись без запуска браузера. Результаты Chromium в предыдущих разделах относятся к более ранней сборке.
