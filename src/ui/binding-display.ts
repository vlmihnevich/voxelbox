import { keys, type Binding } from "./bindings.ts";
const symbols: Record<string, string> = {
  Minus: "−",
  Equal: "=",
  BracketLeft: "[",
  BracketRight: "]",
  Backslash: "\\",
  Semicolon: ";",
  Quote: "'",
  Backquote: "`",
};
export const codeLabel = (code: string) => symbols[code] ?? code.replace(/^(Key|Digit)/, "");
export const aliases: Partial<Record<Binding, string>> = {
  add: "KeyT",
  erase: "KeyR",
  stamp: "Digit4",
};
export function binding(action: Binding) {
  const code = keys.get(action);
  const labels = code ? [codeLabel(code)] : [];
  if (keys.profile === "voxelbox" && aliases[action] && !keys.match(aliases[action]))
    labels.push(codeLabel(aliases[action]));
  if (action === "fit") labels.push("5");
  return labels.join(" / ");
}
