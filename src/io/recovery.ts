import { isRecord, isList } from "../model/values.ts";

export type Backup = { id: string; name: string; date: number; bytes: Uint8Array };
function isBackup(value: unknown): value is Backup {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    typeof value.date === "number" &&
    value.bytes instanceof Uint8Array
  );
}
// A completed IndexedDB transaction is the persistence boundary. Recovery
// snapshots are local to this browser, separate from an explicit project save.
function requestValue<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject: (error: unknown) => void) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
let database: IDBDatabase | undefined;
type BackupStore = Pick<IDBObjectStore, "transaction" | "put" | "delete" | "getAllKeys"> & {
  getAll(): IDBRequest<unknown[]>;
};
async function store(mode: IDBTransactionMode): Promise<BackupStore> {
  if (!database) {
    const req = indexedDB.open("voxelbox.recovery", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("projects", { keyPath: "id" });
    const db = await requestValue(req);
    database = db;
    db.onversionchange = () => {
      db.close();
      if (db === database) database = undefined;
    };
  }
  const tx = database.transaction("projects", mode);
  return tx.objectStore("projects");
}
export async function saveBackup(backup: Backup) {
  const projects = await store("readwrite"),
    tx = projects.transaction;
  const complete = new Promise<void>((resolve, reject: (error: unknown) => void) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error("Запись копии прервана."));
  });
  projects.put(backup);
  const read = projects.getAllKeys();
  read.onsuccess = () => {
    // Keys start with creation time. Keep at most six distinct editing sessions.
    for (const id of read.result.slice(0, -6)) projects.delete(id);
  };
  await complete;
}
export async function backups() {
  const projects = await store("readonly");
  const all: unknown = await requestValue<unknown[]>(projects.getAll());
  const valid = isList(all) ? all.filter(isBackup) : [];
  // One damaged record must not hide the intact copies next to it.
  if (!valid.length && (!isList(all) || all.length)) throw Error("Повреждены данные резервной копии.");
  return valid.sort((a, b) => b.date - a.date);
}
