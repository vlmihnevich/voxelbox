// New layers and objects are named in the interface language. The name becomes
// project data, so a later language change does not rewrite it. The interface
// and file workers supply translations; the core only knows the source words.
const source = {
  layer: "Слой",
  model: "Модель",
  object: "Объект",
  group: "Группа",
  matrix: "Матрица",
  fragment: "Фрагмент",
  animation: "Анимация",
  import: "Импорт",
  copy: " · копия",
  layerCopy: " — копия",
  link: " · ссылка",
  result: " · результат",
};
export type Names = Readonly<Record<keyof typeof source, string>>;
let current: Names = source;

export const names = () => current;
export function setNames(next: Names) {
  current = next;
}
export function translateNames(translate: (text: string) => string) {
  setNames({
    layer: translate(source.layer),
    model: translate(source.model),
    object: translate(source.object),
    group: translate(source.group),
    matrix: translate(source.matrix),
    fragment: translate(source.fragment),
    animation: translate(source.animation),
    import: translate(source.import),
    copy: translate(source.copy),
    layerCopy: translate(source.layerCopy),
    link: translate(source.link),
    result: translate(source.result),
  });
}
// A copy or result starts with the name shown to the user. Records of bundled
// examples keep a source name, which only the interface can recognize.
type Named = { readonly name: string };
let read = (record: Named) => record.name;
export const shownName = (record: Named) => read(record);
export function setNameReader(reader: typeof read) {
  read = reader;
}
// Bundled examples keep source names. Their labels follow the language.
export function withSourceNames<T>(create: () => T) {
  const previous = current;
  current = source;
  try {
    return create();
  } finally {
    current = previous;
  }
}
