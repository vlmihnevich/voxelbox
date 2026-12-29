// Compare only the supplied properties. Unchanged structural edits must not enter history.
export function differs<T extends object>(current: T, patch: Partial<T>) {
  for (const key in patch) if (Object.hasOwn(patch, key) && current[key] !== patch[key]) return true;
  return false;
}

// Required links have already been checked when the scene was loaded or committed.
export function lookup<K extends string | number, T>(table: ReadonlyMap<K, T>, id: K): T {
  const value = table.get(id);
  if (value === undefined) throw Error("Нарушена ссылка сцены: " + id);
  return value;
}
