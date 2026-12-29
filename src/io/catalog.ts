import { isRecord, isList } from "../model/values.ts";
import { finiteCoordinates } from "../model/camera-data.ts";
import type { Point } from "../model/volume.ts";

// Untrusted values are checked after the IndexedDB request completes.
type CatalogStore = Pick<IDBObjectStore, "add" | "put" | "delete"> & {
  get(id: number): IDBRequest<unknown>;
  getAll(): IDBRequest<unknown[]>;
};
type Listing = {
  id: number | string;
  name: string;
  length: number;
  date: number;
  opened?: number;
  trashed?: number;
};
export type CatalogEntry = Listing & {
  id: number;
  opened: number;
  trashed: number;
  revision: number;
  size?: Point;
  models?: number;
  previous?: { date: number; length: number };
};
export type CatalogAction = "opened" | "rename" | "restore" | "trash" | "purge";
export type CatalogSnapshot = { bytes: Uint8Array; preview: string; size?: Point; models?: number };

function isEntry(data: unknown): data is CatalogEntry {
  return (
    isRecord(data) &&
    typeof data.name === "string" &&
    (data.size === undefined || finiteCoordinates(data.size)) &&
    (data.models === undefined || Number.isFinite(data.models)) &&
    [data.id, data.opened, data.trashed, data.revision, data.length, data.date].every(
      Number.isFinite,
    ) &&
    (data.previous === undefined ||
      (isRecord(data.previous) &&
        Number.isFinite(data.previous.date) &&
        Number.isFinite(data.previous.length)))
  );
}

async function readEntries(store: CatalogStore) {
  const rows: unknown = await request<unknown[]>(store.getAll());
  if (!isList(rows) || !rows.every(isEntry)) throw Error("Повреждены записи библиотеки.");
  return rows;
}

// Metadata, preview images and workspace bytes live in separate stores.
// Listing a library does not deserialize any documents or images. A negative
// workspace key holds the preceding version of the corresponding positive id.
const normalize = (value: string) => value.normalize("NFC").trim().toLocaleLowerCase("ru");
const order = new Intl.Collator("ru", { numeric: true, sensitivity: "base" });

export function uniqueName(
  name: string,
  entries: readonly { name: string; trashed?: number; id?: string | number }[],
  ignoreId?: number,
) {
  name = name.trim();
  if (!name) throw new Error("Введите название проекта.");
  const taken = new Set(
    entries
      .filter((it) => !it.trashed && (ignoreId === undefined || it.id !== ignoreId))
      .map((it) => normalize(it.name)),
  );
  let result = name;
  for (let n = 2; taken.has(normalize(result)); n++) result = name + " (" + n + ")";
  return result;
}

export function filterEntries<T extends Listing>(
  entries: readonly T[],
  tab: string,
  query = "",
  sort = "date",
) {
  const needle = normalize(query);
  const items = entries.filter(
    (it) =>
      Boolean(it.trashed) === (tab === "trash") &&
      (tab !== "recent" || it.opened) &&
      normalize(it.name).includes(needle),
  );
  const date = (it: T) => (tab === "trash" ? it.trashed : tab === "recent" ? it.opened : it.date);
  return items.sort(
    (a, b) =>
      (sort === "name" ? order.compare(a.name, b.name) : sort === "size" ? b.length - a.length : 0) ||
      (date(b) ?? 0) - (date(a) ?? 0) ||
      Number(b.id) - Number(a.id),
  );
}

function request<T>(req: IDBRequest<T>) {
  return new Promise<T>((resolve, reject: (error: unknown) => void) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

let connection: Promise<IDBDatabase> | undefined;
async function open() {
  if (!globalThis.indexedDB) throw new Error("Библиотека недоступна. Сохраните проект в файл.");
  const req = indexedDB.open("voxelbox.catalog", 1);
  req.onupgradeneeded = () => {
    req.result.createObjectStore("entries", { keyPath: "id", autoIncrement: true });
    req.result.createObjectStore("workspaces");
    req.result.createObjectStore("previews");
  };
  const db = await request(req);
  db.onversionchange = () => {
    db.close();
    connection = undefined;
  };
  return db;
}

async function transaction<T>(
  mode: IDBTransactionMode,
  run: (entries: CatalogStore, workspaces: CatalogStore, previews: CatalogStore) => Promise<T>,
) {
  const db = await (connection ??= open().catch((error: unknown) => {
    connection = undefined;
    throw error;
  }));
  const tx = db.transaction(["entries", "workspaces", "previews"], mode);
  const done = new Promise<void>((resolve, reject: (error: unknown) => void) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error("Не удалось завершить операцию."));
  });
  try {
    const result = await run(
      tx.objectStore("entries"),
      tx.objectStore("workspaces"),
      tx.objectStore("previews"),
    );
    await done;
    return result;
  } catch (error) {
    try {
      tx.abort();
    } catch {
      /* A failed request may already have aborted it. */
    }
    await done.catch(() => {});
    throw error;
  }
}

// Check and modify in one write transaction. A stale tab must never overwrite
// a newer save, restore an obsolete name, or purge a project that was restored.
async function current(entries: CatalogStore, item: CatalogEntry) {
  const entry: unknown = await request<unknown>(entries.get(item.id));
  if (!isEntry(entry) || entry.revision !== item.revision)
    throw new Error("Запись изменилась в другом окне. Обновите список проектов.");
  return entry;
}
async function bytesAt(store: CatalogStore, id: number) {
  const bytes: unknown = await request<unknown>(store.get(id));
  if (!(bytes instanceof Uint8Array)) throw new Error("Данные проекта не найдены.");
  return bytes;
}
function identical(a: Uint8Array, b: Uint8Array) {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}

export const listProjects = () => transaction("readonly", readEntries);
export const readPreview = (id: number) =>
  transaction("readonly", async (_, __, previews) => {
    const value: unknown = await request<unknown>(previews.get(id));
    if (typeof value !== "string") throw Error("Нет предпросмотра.");
    return value;
  });
export const readProject = (item: CatalogEntry, previous = false) =>
  transaction("readonly", async (entries, workspaces) => {
    const entry = await current(entries, item);
    return bytesAt(workspaces, previous ? -entry.id : entry.id);
  });

export function saveProject(
  name: string,
  { bytes, preview, size, models }: CatalogSnapshot,
  replace?: CatalogEntry,
) {
  return transaction("readwrite", async (entries, workspaces, previews) => {
    if (!(bytes instanceof Uint8Array) || !bytes.length) throw new Error("Нет данных для записи.");
    const info = {
      ...(size && { size }),
      ...(models !== undefined && { models }),
      length: bytes.length,
      date: Date.now(),
    };
    let item: CatalogEntry;
    if (replace) {
      const old = await current(entries, replace);
      if (old.trashed) throw new Error("Сначала восстановите проект из корзины.");
      const previous = await bytesAt(workspaces, old.id);
      if (identical(previous, bytes)) return old;
      workspaces.put(previous, -old.id);
      item = {
        ...old,
        ...info,
        revision: old.revision + 1,
        previous: { date: old.date, length: old.length },
      };
      // Metadata belongs to this revision, including saves without a preview size.
      if (!size) delete item.size;
      if (models === undefined) delete item.models;
      entries.put(item);
    } else {
      name = uniqueName(name, await readEntries(entries));
      const created = { name, ...info, opened: 0, trashed: 0, revision: 1 };
      const id = await request(entries.add(created));
      if (typeof id !== "number") throw Error("Некорректный номер проекта.");
      item = { ...created, id };
    }
    workspaces.put(bytes, item.id);
    previews.put(preview, item.id);
    return item;
  });
}

export function changeProject(
  item: CatalogEntry,
  action: Exclude<CatalogAction, "purge">,
  name?: string,
): Promise<CatalogEntry>;
export function changeProject(
  item: CatalogEntry,
  action: CatalogAction,
  name?: string,
): Promise<CatalogEntry | null>;
export function changeProject(item: CatalogEntry, action: CatalogAction, name = "") {
  return transaction("readwrite", async (entries, workspaces, previews) => {
    const entry = await current(entries, item);
    if (action === "purge" && entry.trashed) {
      entries.delete(entry.id);
      workspaces.delete(entry.id);
      workspaces.delete(-entry.id);
      previews.delete(entry.id);
      return null;
    }
    if (action === "trash" && !entry.trashed) entry.trashed = Date.now();
    else if (action === "restore" && entry.trashed) {
      entry.name = uniqueName(entry.name, await readEntries(entries));
      entry.trashed = 0;
    } else if (action === "rename" && !entry.trashed) {
      const next = uniqueName(name, await readEntries(entries), entry.id);
      if (next !== name.trim()) throw new Error("Такое название уже занято.");
      if (next === entry.name) return entry;
      entry.name = next;
    } else if (action === "opened" && !entry.trashed) entry.opened = Date.now();
    else throw new Error("Действие недоступно для этого проекта.");
    if (action !== "opened") entry.revision++;
    entries.put(entry);
    return entry;
  });
}
