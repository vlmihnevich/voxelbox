import type { Axis, Vec3 } from "../model/volume.ts";

export function requireValue(ok: unknown, reason = "Проверьте аргументы команды."): asserts ok {
  if (!ok) throw new Error(reason);
}
export function numeric(arg: string, min = -1048576, max = 1048576) {
  const n = Number(arg);
  requireValue(
    /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(arg) &&
      Number.isFinite(n) &&
      n >= min &&
      n <= max,
    "Ожидалось число от " + min + " до " + max + ".",
  );
  return n;
}
export function int(arg: string, min?: number, max?: number) {
  const n = numeric(arg, min, max);
  requireValue(Number.isInteger(n), "Ожидалось целое число.");
  return n;
}
export const index = (v: string) => int(v, 1, 255);
export function axis(v: string | undefined): Axis {
  switch (v?.toLowerCase()) {
    case "x":
      return 0;
    case "y":
      return 1;
    case "z":
      return 2;
    default:
      throw Error("Укажите ось X, Y или Z.");
  }
}
export function arity(args: readonly unknown[], ...allowed: number[]) {
  requireValue(allowed.includes(args.length));
}
export function vec(args: readonly string[], min?: number, max?: number): Vec3 {
  arity(args, 3);
  return [int(args[0], min, max), int(args[1], min, max), int(args[2], min, max)];
}
export function displacement(args: readonly string[]): Vec3 {
  if (args.length === 3) return vec(args);
  arity(args, 2);
  const delta: Vec3 = [0, 0, 0];
  delta[axis(args[0])] = int(args[1]);
  return delta;
}
