// Use the same modifiers that the editor accepts (Meta on Apple systems).
export const appleKeys =
  typeof navigator !== "undefined" && /Mac|iPad|iPhone|iPod/i.test(navigator.platform);
const symbols = new Map([
  ["Control", "⌃"],
  ["Meta", "⌘"],
  ["Shift", "⇧"],
  ["Alt", "⌥"],
  ["Backspace", "⌫"],
  ["Delete", "⌦"],
  ["Escape", "⎋"],
  ["Enter", "↵"],
  ["Space", "␣"],
]);
function parts(keys: string, apple: boolean) {
  return keys
    .trim()
    .split(/\s+/)
    .map((part) => (part === "Ctrl" || part === "Mod" ? (apple ? "Meta" : "Control") : part));
}
export function shortcutLabel(keys: string, apple = appleKeys) {
  const sequence = parts(keys, apple);
  if (!apple) return sequence.map((s) => (s === "Control" ? "Ctrl" : s)).join("+");
  const order = ["Control", "Alt", "Shift", "Meta"];
  const rank = (s: string) => (order.includes(s) ? order.indexOf(s) : order.length);
  return sequence
    .sort((a, b) => rank(a) - rank(b))
    .map((s) => symbols.get(s) ?? s)
    .join("");
}
export function shortcutAria(keys: string, apple = appleKeys) {
  return parts(keys, apple).join("+");
}
