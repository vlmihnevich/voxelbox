# DESIGN-04. Stable position of tools and layers

December 29, 2026. Implemented following the [UX-08 review](UX-08.md). I checked the working "Model" mode in Chromium on the "Lighthouse" example at 100% interface scale. The full palette tab and expanded settings keep access to precise input and additional commands.

## Result

When moving from voxel to face, then to selection and fragment placement, the top of the list stays in place. The height of the properties depends on the window height and interface scale. The right column is 304 px wide by default, with 16 px margins. Values are measured in CSS px from the top edge of the window.

| Window | Properties | Quick color | Top of list | Usable list height | Rows out of seven |
|---|---:|---:|---:|---:|---:|
| 1024 × 600 | 195 | 112 | 435 | 96 | 3 |
| 1280 × 720 | 219 | 128 | 475 | 176 | 5 |
| 1440 × 900 | 244 | 144 | 516 | 315 | 7 |
| 1600 × 1000 | 244 | 144 | 516 | 415 | 7 |

The 1 px correction for short windows is needed for the bottom border of the list. Before the correction, 95 px fit only two full rows at a minimum height of 32 px. Headings and layer names are set in Golos Text 13 px of different weights. Labels, numeric fields and the model status on desktop use 12 px.

- For the brush, radius and footprint shape take one row. For the face tool, both connectivity settings sit side by side. On a short screen, "More" next to the mirror opens the same parameters as "Brush settings" in a large window.
- On desktop the duplicate color on the tab was removed. The quick row keeps direct input labeled "Index", so the artist can enter a number without switching to the full palette. Clicking HEX still opens the channel editor. On a phone the swatch on the tab stays visible while working with the brush.
- For a selection, the ellipsis button reveals the clipboard and additional actions. "Set position" and "Fill" are visible right away. In compact mode with a volume selection, Z range fields take the place of the sizes. The counter stays on the canvas. Other transforms are available in "Edit".
- The arrows under the scene invoke the same manipulator as J. Absolute positioning shows "Fragment corner", XYZ and sizes. The tab distinguishes "Move", "Duplicate", "Insert". In this mode, discrete transforms are available under the apply and cancel buttons.

## Verification

[Three new scenarios](../test/browser/design04.test.js) check the visibility of the top and bottom edges of buttons before automatic scrolling, that the scene and stack bounds do not change, index input, arrow control and operation on a short phone. At 320 × 640 with touch emulation, the basic brush and palette fit in a 243 px high panel. In addition, 390 × 844 and narrowing the column to 264 px were inspected.

Commands to repeat from the project root

```sh
node --test --test-concurrency=1 test/browser/{design04,touch}.test.js
node --test --test-concurrency=1 test/browser/{artist,editing,workspace}.test.js
node --test --test-concurrency=1 test/browser/{layout,live-shader,extrusion,palette,color-preview,window}.test.js
```

The first command passed 4 of 4, the second 17 of 17. In an early full run during integration, 37 of 41 passed. In three artist tests the layer row never appeared, in one editing test a missing element was accessed. All four were rechecked as part of the second command. The scenarios from the third line passed as part of the early run. These results overlap and cannot be added up.

Implemented in the [markup](../index.html), [styles](../src/ui/workspace.css), [context switching](../src/ui/workspace.ts), [tooltips](../src/ui/docks.ts), [brush parameters](../src/ui/advanced-brush.ts) and [selection actions](../src/ui/selection.ts). The coordinator wired up the manipulator in the entry point and the labels on the canvas bar.

For acceptance, check separately on a physical touch device. At large scale, with groups expanded, when editing a stamp and when a mask is combined with brush settings, vertical scrolling of the properties area is acceptable. The full palette occupies a separate tab, and the list height is calculated separately for it.
