import { artistPalette, defaultPalette, hex, studioPalette } from "../model/palette.ts";
import { hasKey } from "../model/values.ts";
import { $, select } from "./controls.ts";

const stock = {
  artist: artistPalette,
  basic: defaultPalette,
  studio: studioPalette,
  gray: () => Uint32Array.from({ length: 256 }, (_, i) => (i ? (256 - i) * 0x10101 : 0)),
  clay: () => new Uint32Array(256).fill(0x4b4b4b, 1),
  clear: () => new Uint32Array(256).fill(0xffffff, 1),
};
const slots = ["basic", "artist", "gray", "clay"] as const;
export type PalettePosition = (typeof slots)[number];

// The native paths are literal aliases. No filesystem access is involved.
export function paletteSlot(name: string) {
  return slots.find((_, i) => name === String(i) || name === "[[$/palette/pal" + i + ".png]]");
}

export function palettePresets(apply: (colors: Uint32Array) => void) {
  const menu = select("pal-preset");
  const imported = new Map<string, Uint32Array>();
  function chosen() {
    const key = menu.value;
    return hasKey(stock, key) ? stock[key]() : imported.get(key)?.slice();
  }
  function preview() {
    const palette = chosen();
    const ctx = $("pal-preset-preview", "canvas").getContext("2d");
    if (!ctx || !palette) return;
    for (let i = 1; i < palette.length; i++) {
      ctx.fillStyle = hex(palette[i]);
      ctx.fillRect((i - 1) % 16, (i - 1) >> 4, 1, 1);
    }
  }
  $("pal-presets").addEventListener("panelopen", preview);
  menu.addEventListener("input", preview);
  function use() {
    const palette = chosen();
    if (palette) apply(palette);
  }
  function recall(key: PalettePosition) {
    const name = "pal" + slots.indexOf(key);
    menu.value = imported.has(name) ? name : key;
    use();
    return menu.selectedOptions[0].text;
  }
  // Preserve the built-ins alongside full PNG imports explicitly chosen by
  // the artist. The four 1 KiB copies live only for the current browser tab.
  function remember(filename: string, palette: Uint32Array) {
    const match = /^pal([0-3])\.png$/i.exec(filename);
    if (!match) return;
    const key = "pal" + match[1];
    if (!imported.has(key)) menu.add(new Option(match[1] + " · " + filename, key));
    imported.set(key, palette.slice());
    menu.value = key;
  }
  return { use, recall, remember };
}
