import { parseJson, isList, isRecord, errorText } from "../model/values.ts";
export type ShaderProgram = Readonly<{
  name: string;
  code: string;
  args: readonly number[];
  iterations: number;
}>;
type Entries = Map<string, ShaderProgram>;
export type ShaderLibrary = ReturnType<typeof createShaderLibrary>;
// This catalogue never reads a path. Slashes only group explicitly supplied files.
const key = "voxelbox.shaders.v1";
const maxFiles = 128;
const maxBytes = 2 * 1024 * 1024;
const encoder = new TextEncoder();
const id = (name: string) => name.normalize().toLowerCase();
export const builtInShaders = ["wave", "torus", "shift", "highlight", "custom"];

function checkName(value: unknown) {
  const name = typeof value === "string" ? value.normalize().trim() : "";
  if (
    !name ||
    name.length > 128 ||
    /^\d+$/.test(name) ||
    name
      .split("/")
      .some((part) => !/^[\p{L}\p{N}_][\p{L}\p{M}\p{N}_() .-]*$/u.test(part) || /[. ]$/.test(part))
  )
    throw Error(
      "Введите имя или набор/имя до 128 знаков. Начните с буквы, цифры или _. Имя из одних цифр занято числом повторов.",
    );
  return name;
}

function program(value: unknown): ShaderProgram {
  if (!isRecord(value)) throw Error("Нужна запись шейдера.");
  const name = checkName(value.name);
  const { code, args, iterations } = value;
  if (builtInShaders.includes(id(name))) throw Error("Это имя уже занято встроенным шейдером.");
  if (typeof code !== "string" || !code.trim() || code.includes("\0"))
    throw Error("Нужен непустой текст GLSL.");
  if (encoder.encode(code).length > 65536) throw Error("Размер шейдера превышает 64 КиБ.");
  if (
    !isList(args) ||
    args.length > 16 ||
    !args.every((x): x is number => typeof x === "number" && Number.isFinite(x)) ||
    typeof iterations !== "number" ||
    !Number.isInteger(iterations) ||
    iterations < 1 ||
    iterations > 64
  )
    throw Error("Проверьте аргументы и число повторов.");
  return Object.freeze({
    name,
    code: code.replace(/\r\n?/g, "\n"),
    args: Object.freeze([...args]),
    iterations,
  });
}

function insert(entries: Entries, item: ShaderProgram) {
  const k = id(item.name);
  if (entries.has(k)) throw Error("Имя уже занято. Выберите другое имя.");
  if (entries.size >= maxFiles) throw Error("В библиотеке помещается до 128 шейдеров.");
  entries.set(k, item);
}

function read(raw: string | null) {
  const entries = new Map<string, ShaderProgram>();
  if (raw === null) return entries;
  if (raw.length > maxBytes || encoder.encode(raw).length > maxBytes) throw Error();
  const list: unknown = parseJson(raw);
  if (!isList(list) || list.length > maxFiles) throw Error();
  for (const item of list) insert(entries, program(item));
  return entries;
}

async function readFile(file: File) {
  if (file.size > 65536) throw Error("Размер шейдера превышает 64 КиБ.");
  let code: string;
  try {
    code = new TextDecoder("utf-8", { fatal: true }).decode(await file.arrayBuffer());
  } catch {
    throw Error("Не удалось прочитать текст UTF-8.");
  }
  return code;
}

export function createShaderLibrary(
  storage: () => Pick<Storage, "getItem" | "setItem"> = () => window.localStorage,
) {
  let entries = new Map<string, ShaderProgram>(),
    raw: string | null | undefined,
    warning = "";
  try {
    raw = storage().getItem(key);
    entries = read(raw);
  } catch {
    warning =
      raw === undefined
        ? "Хранилище недоступно. Библиотека работает до перезагрузки страницы."
        : "Не удалось прочитать библиотеку. Сохранённые данные не затронуты. Новые записи доступны до перезагрузки страницы.";
  }

  function commit(next: Entries) {
    const data = JSON.stringify([...next.values()]);
    if (encoder.encode(data).length > maxBytes) throw Error("Библиотека превышает 2 МиБ.");
    if (!warning) {
      try {
        const store = storage();
        if (store.getItem(key) !== raw)
          throw Error(
            "Библиотека изменилась в другой вкладке. Скачайте черновики и обновите страницу.",
          );
        store.setItem(key, data);
        raw = data;
      } catch (error) {
        if (isRecord(error) && error.name === "QuotaExceededError")
          throw Error("Не удалось записать библиотеку. Проверьте свободное место или скачайте код.");
        if (!isRecord(error) || error.name !== "SecurityError") throw error;
        warning = "Запись запрещена. Изменения доступны до перезагрузки страницы.";
      }
    }
    entries = next;
  }

  function get(name?: string) {
    return typeof name === "string" ? entries.get(id(name)) : undefined;
  }

  return {
    get,
    get warning() {
      return warning;
    },
    names: () =>
      [...entries.values()].map((item) => item.name).sort((a, b) => a.localeCompare(b, "ru")),
    // Supplying the original record authorizes an explicit rename or update.
    save(value: ShaderProgram, original?: ShaderProgram) {
      const item = program(value);
      const next = new Map(entries);
      if (original && get(original.name) === original) next.delete(id(original.name));
      insert(next, item);
      commit(next);
      return item;
    },
    remove(name: string) {
      const next = new Map(entries);
      if (next.delete(id(name))) commit(next);
    },
    async importFiles(files: readonly File[]) {
      const selected = files.filter((f) => /\.(glsl|txt)$/i.test(f.name));
      if (!selected.length) throw Error("Выберите файлы .txt или .glsl.");
      if (entries.size + selected.length > maxFiles)
        throw Error("В библиотеке помещается до 128 шейдеров.");
      if (selected.reduce((n, f) => n + f.size, 0) > maxBytes) throw Error("Файлы превышают 2 МиБ.");
      const inputs = await Promise.all(
        selected.map(async (file) => {
          try {
            let name = (file.webkitRelativePath || file.name).replace(/\.(glsl|txt)$/i, "");
            if (/^\d+$/.test(name)) name = "_" + name;
            return { base: checkName(name), code: await readFile(file) };
          } catch (error) {
            throw Error(file.name + " · " + errorText(error));
          }
        }),
      );
      const next = new Map(entries);
      let renamed = 0;
      const added = inputs.map(({ base, code }, i) => {
        let name = base;
        for (let suffix = 2; builtInShaders.includes(id(name)) || next.has(id(name)); suffix++)
          name = base + "-" + suffix;
        if (name !== base) renamed++;
        try {
          insert(next, program({ name, code, args: [], iterations: 1 }));
        } catch (error) {
          throw Error(selected[i].name + " · " + errorText(error));
        }
        return name;
      });
      commit(next);
      return { added, renamed, skipped: files.length - selected.length };
    },
  };
}
