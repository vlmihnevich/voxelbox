// Packed RGB, indexed exactly like the volume. Entry zero means empty.
export function defaultPalette() {
  const colors = [0];
  const levels = [255, 204, 153, 102, 51, 0];
  for (const r of levels)
    for (const g of levels)
      for (const b of levels) {
        if (r || g || b) colors.push((r << 16) | (g << 8) | b);
      }
  const ramp = [238, 221, 187, 170, 136, 119, 85, 68, 34, 17];
  for (const channel of [0x10000, 0x100, 1, 0x10101]) {
    for (const level of ramp) colors.push(level * channel);
  }
  return Uint32Array.from(colors);
}

export function studioPalette() {
  const colors = defaultPalette();
  colors.set(
    [
      0x3361de, 0xef775b, 0xf3c562, 0x569b85, 0x79b7e0, 0x9982be, 0xece7da, 0x34404c, 0x183c97,
      0xb04742, 0xb48a46, 0x336957, 0x487895, 0x655987, 0xb7b5ad, 0x212630,
    ],
    1,
  );
  return colors;
}

export const hex = (rgb: number) => "#" + rgb.toString(16).padStart(6, "0");

// Sixteen artist ramps, ordered by hue and lightness. Index 0 is always empty.
const ramps = [
  [0xfffcf2, 0xe1dacc, 0x9c9b9c, 0x4d505b, 0x131621],
  [0xffe3d2, 0xff9470, 0xe34637, 0xa12326, 0x451d2b],
  [0xffeed6, 0xffb969, 0xe77b35, 0x974521, 0x4a241f],
  [0xfff7dc, 0xffdc7a, 0xf6a627, 0xb66216, 0x663617],
  [0xffffdc, 0xdedb73, 0xa9ad43, 0x727131, 0x373c26],
  [0xe8f6b6, 0xaccd61, 0x65a052, 0x395c39, 0x203328],
  [0xd3f3ca, 0x7bd485, 0x329663, 0x145c45, 0x113331],
  [0xbffbe7, 0x62cfb0, 0x278b82, 0x11565d, 0x122d3e],
  [0xdafafa, 0x67dbe4, 0x239dbe, 0x19558c, 0x12254a],
  [0xe1f3ff, 0x8fc7ee, 0x4e86db, 0x3354a3, 0x18264d],
  [0xe8eaff, 0xabb1fa, 0x6870e3, 0x4a409c, 0x272151],
  [0xf8e9ff, 0xcda1f4, 0x985cda, 0x65338c, 0x301d4b],
  [0xffe2fc, 0xf49dd7, 0xd85aab, 0x9b3679, 0x511d4b],
  [0xffe5ec, 0xfa9db3, 0xee5572, 0xa7304d, 0x591d35],
  [0xffeace, 0xe8b57e, 0xad714a, 0x6f4937, 0x392529],
  [0xf1f5f5, 0xb4c4cc, 0x6e8190, 0x414f5d, 0x202634],
];

export function artistPalette() {
  const palette = new Uint32Array(256);
  for (let i = 1; i <= 255; i++) {
    const ramp = ramps[(i - 1) >> 4],
      t = ((i - 1) % 16) / 4;
    const n = Math.floor(t),
      f = t - n;
    for (const shift of [16, 8, 0]) {
      const a = (ramp[n] >> shift) & 255,
        b = (ramp[n + 1] >> shift) & 255;
      palette[i] |= Math.round(a + (b - a) * f) << shift;
    }
  }
  return palette;
}
