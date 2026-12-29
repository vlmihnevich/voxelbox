import type { modifiers } from "./modifiers.ts";
import { arity, int, numeric, requireValue } from "./console-values.ts";

type Inputs = Pick<ReturnType<typeof modifiers>, "shaderInputs">;

export const shaderSettingNames = [...Array.from({ length: 16 }, (_, i) => "xs_arg_" + i), "xs_iter"];

// Use the editor's actual constraints, including the browser's decimal step
// rules. Probing a clone leaves even a partially typed number untouched.
export function shaderNumber(field: HTMLInputElement, key: string, value?: number) {
  const probe = value === undefined ? field : (field.cloneNode() as HTMLInputElement);
  if (value !== undefined) probe.value = String(value);
  const { min, max, step } = field;
  const range = min && max ? " от " + min + " до " + max : "";
  const increment = step && step !== "any" ? ", шаг " + step : "";
  requireValue(
    Number.isFinite(probe.valueAsNumber) && probe.validity.valid,
    key + " · введите число" + range + increment + ".",
  );
  return probe.valueAsNumber;
}

export function shaderSettings({ effects }: { effects?: Inputs }) {
  const fields = effects?.shaderInputs?.();
  const pending = new Map<HTMLInputElement, number>();
  return {
    set([key, ...values]: readonly string[]) {
      arity(values, 0, 1);
      requireValue(fields, "Редактор шейдеров недоступен.");
      const index = shaderSettingNames.indexOf(key);
      requireValue(index >= 0, "Неизвестный параметр шейдера.");
      const passes = key === "xs_iter";
      const field = passes ? fields.iterations : fields.args[index];
      requireValue(field, "У текущего шейдера нет поля " + key + ". Откройте редактор через xs_load.");
      if (values.length) {
        const value = passes ? int(values[0], 1, 64) : numeric(values[0]);
        pending.set(field, shaderNumber(field, key, value));
      }
      return key + " " + (pending.get(field) ?? shaderNumber(field, key));
    },
    publish() {
      let changed: HTMLInputElement | undefined;
      for (const [field, value] of pending) {
        if (field.valueAsNumber === value) continue;
        field.value = String(value);
        changed = field;
      }
      // Mark one draft, once, after every value on the line is in place.
      changed?.dispatchEvent(new Event("input", { bubbles: true }));
    },
  };
}
