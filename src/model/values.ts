// Boundary checks preserve unknown inputs until their structure is verified.
export const parseJson: (text: string) => unknown = JSON.parse;
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
export function isList(value: unknown): value is unknown[] {
  return Array.isArray(value);
}
export function hasKey<T extends object>(record: T, key: PropertyKey): key is keyof T {
  return Object.hasOwn(record, key);
}
export function errorText(reason: unknown): string {
  return reason instanceof Error ? reason.message : String(reason);
}
