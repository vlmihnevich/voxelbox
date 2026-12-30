# DESIGN-12. Right inspector

[Open the editor](http://127.0.0.1:4187/) · [Light in the "Bay" scene](../out/Renderer.png) · [Glowing material](../out/Materials.png) · [Help](RENDER.md) · [Architecture](RENDER-ARCH.md)

**December 29, 2026.** In a 1280 × 720 window the user sees the settings of the sun, environment, floor and fog, as well as progress and frame saving. On the "Material" tab at the same height the palette, eight swatches and the three main properties of glass are visible.

[![Light, optics, effects, frame and glass on the "Lighthouse" project](../out/Inspector.png)](../out/Inspector.png)

Each column was captured separately in Chromium at 100% interface scale. The column width is 304 px. For glass the material type is selected, the other columns show the original "Lighthouse" settings. The snapshot can be repeated with the `npm run capture -- --ui` command.

## Where the space went

In the original version `b3279b2` the computation area took 150 px including the border. The preset menu, additional fields and reset competed for space with the working settings. On the material tab the three HSV sliders stayed open while working with ready swatches. A type change added properties above the swatches and pushed them beyond the edge of the window.

Now the top area takes 132 px at 1280 × 720 and 89 px at 1024 × 600. The row switching between render, material and layers is measured separately. Below is the height of content beyond the bottom boundary, in CSS pixels. Zero means the whole tab is visible without scrolling. Both the panel itself and the nested settings area are counted.

| Tab | Before, 1024 × 600 | Before, 1280 × 720 | Before, 1440 × 900 | After, all three windows |
|---|---:|---:|---:|---:|
| Light | 330 | 210 | 30 | 0 |
| Optics | 163 | 43 | 0 | 0 |
| Effects | 373 | 253 | 73 | 0 |
| Frame | 181 | 61 | 0 | 0 |

For glass at 1280 × 720, 153 px remained outside the window, at 1440 × 900, 57 px. After the changes the overflow on both sizes is zero. When switching between materials, the swatch grid keeps its position.

## Everyday actions

- The [render](../src/ui/render-settings.ts) keeps its four familiar tabs. The computation state, progress and PNG saving are visible at the top. Settings are grouped by objects of work. Presets open from the heading of the corresponding section. A collapsed section shows the current mode, value or toggle state. Each tab remembers its scroll position.
- In [material](../src/ui/render-material.ts) all 255 cells are still available in the original order. On a desktop screen the color, HEX, index and eight labeled swatches are visible. Switching between types keeps the swatch position. "Palette" collapses the grid, and the HSV button shows the channels independently. Both commands apply only on the material tab.
- For glass, transparency, roughness and refraction come first. In "Medium" the mode is chosen first. Then the properties that depend on it are visible. The heading shows the mode even when collapsed.
- A warning about acting on a group of colors or on all 255 colors is placed above the swatches. While scrolling through properties, the material type, change scope and commands remain available. On a phone, tapping the swatch next to the type returns to the palette.
- In [World](../src/ui/world.css) spacing and dividers distinguish the hierarchy, clipboard and selection. [On expanding](../src/ui/docks.ts), the lower section becomes visible with focus kept on its heading. If the section is above the area, scrolling starts from the heading. In the model, the previous places of the brush, quick colors and layer stack are kept.

## Verification

The [render tests](../test/browser/render-inspector.test.js) check all 87 fields against the schema, check the four tabs in 264 and 304 px wide panels, menu focus and cancellation on slow loading. Dragging is checked with Escape, undo, redo and leaving via F2. Opening "Frame → Geometry and lines", switching to light and returning to the previous row is repeated. In the touch check at 320 × 568 and 812 × 375, scrolling the lower part of the panel keeps the scene in the window.

The [material and world tests](../test/browser/material-inspector.test.js) check that the eight swatches do not move and have different thumbnails, type and medium changes, independence of the palette and HSV between modes, the scope of a group change, the keyboard on a short screen and the accessibility of the first and last cells on a phone.

```sh
node --import ./scripts/ts-register.mjs --test --test-concurrency=1 test/browser/render-inspector.test.js test/browser/material-inspector.test.js test/browser/material-layout.test.js test/browser/color-preview.test.js test/browser/palette.test.js
```

At small heights, when additional parameters are expanded, or when working with a group of colors or a complex material, vertical scrolling is acceptable. Touches were checked in Chromium with device emulation.

## Art review

The sun direction sphere gives a visual idea of the lit side before the computation finishes. To the left of azimuth and elevation it takes two rows. Numeric fields remain for precise input. In a manual check, dragging changed the azimuth from −124° to −34° and the elevation from 48° to 17°. One press of Ctrl+Z restored both original angles. With focus on the sphere, the up arrow changed the elevation from 48° to 49°.

After the first check, the clipped "Continue" label and section spacing were fixed. On re-inspection, all four initial render tabs fit without scrolling in a 1024 × 600 window with a 304 px panel and in a 1280 × 720 window with a 264 px panel. On a phone the main panel moves below the scene. At 320 × 640, after going through the color swatch, both outermost palette cells were visible.

In the joint run 13 of 13 scenarios passed. After adding the collapsed group summary, the wait for the next frame was refined for the group selection check. A repeat run of the two files material-inspector and material-layout passed 5 of 5. These checks overlap.
