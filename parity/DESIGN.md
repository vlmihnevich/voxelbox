# Voxelbox. The artist's workspace

> This is a snapshot at the time of the check. For the current state, open the [scenario matrix](COVERAGE.md), the [final acceptance](QA.md) and the [comparison in MagicaVoxel](NATIVE.md).

Task [DESIGN-01](INDEX.md) of December 28, 2026. This page describes the new layout. [Tool scenarios](UX.md), [color](PALETTE.md), [world](WORLD.md) and [render](RENDER.md) are described separately.

## How the workplace is arranged

In the previous version, five similar rows at the top of the left column took up the space of the brush itself. They were followed by nine tiles, several rows of X, Y, Z and layer commands. At 1440×900 with an inspector height of 820 px, its content occupied 1084 px. Switching modes, pressing a command and changing a property looked almost the same.

Three probes on one camera angle of the lighthouse compared a row of actions inside the inspector, a separate strip in the center of the scene and a vertical strip at the edge of the model. In the next two iterations a continuous row was compared with separate groups, and a variable-width button with fixed targets. As a result, an action has its own place above the scene. The size of neighboring buttons is preserved when the tool changes. To the left of the model you can see what footprint the next stroke will have, on the right are color and target.

| Zone | Artist's action | Feedback |
|---|---|---|
| Top bar | Open a project, switch mode, undo an edit, show the timeline or save | The active mode is underlined. A dot next to the name signals changes. |
| Scene | Choose an action. Change projection or display | A mint fill highlights the active action. On hover and keyboard focus, the name appears with the key of the current profile. |
| Left inspector | Change shape, radius, depth, mask, symmetry | Shapes have 3D icons. During selection or placement, transform commands open. The model size is visible in the collapsed row. |
| Palette | Choose an index, set hue, saturation and brightness, open precise HEX input | Strips connect neighboring shades in a row. The HSV change during dragging is visible on the swatch. Releasing records one command for the selected indices. |
| Layers and objects | Find a part of the model, hide, lock, rename, choose another object | A row shows a thumbnail, name and voxel count. Operations on contents are labeled separately from structural buttons. |
| World | Work with the tree, position and alignment | World actions take the brush's place. The right column shows the scene layers. The stamp library opens in the scene header. |
| Render | Set up light and camera on the left, then assign a material to an index on the right | The material tab has eight rendered samples. The link to color is visible by the index and chip. |

## Rules for future changes

1. Keep a single instance of a control and its accessible name. [Panel placement](../src/ui/docks.ts) moves existing DOM nodes. For the render panel, wait for the module itself to be created. Tab switching and interface scale have no command in the document history.
2. Use the mint accent for active state, focus or confirmation. Axis letters duplicate the color distinction. Regular icons are drawn on a 24 grid, 3D brushes on a 32 grid with a single lighting scheme. Edit the [shared glyph set](../src/ui/icons.ts). Use the local Golos Text for the main labels, and fixed-width digits for values and keys. The [OFL license](../src/ui/fonts/OFL.txt) is stored next to the font.
3. Keep only the parameters of the current action in a form. For a rarely needed command, provide a disclosure and a short state summary. Important actions, such as applying a placement, must be accessible even when the inspector is scrolled. Secondary text in the status bar disappears on click, keeping the original operation message.
4. On desktop, with a window width from 991 px and a scene area from 720×470, actions are above the scene. When space is short, the same buttons return to the inspector. On a phone, the tabs share an area below the view. Switching between them keeps the scene size. Material fields on such a screen are together with the render settings.
5. When tuning the [HSV sliders](../src/ui/color-strip.ts), separate the swatch from writing to the document. For gray you can set the hue before saturation, for black keep the saturation until brightness changes. Check selection of an index group, exact HEX and rollback. For [thumbnails](../src/ui/layer-previews.ts), keep the deferred processing of visible rows without new WebGL contexts.

## Verification and boundaries

For visual verification, run `npm run dev`, then `npm run inspect -- 1440x900 capture-model '#modes [data-mode=world]' capture-world '#modes [data-mode=render]' wait-1200 capture-render`. The scenario saves screenshots to `/private/tmp`. Repeat for 1280×720 and 390×844. To check your own change, compare the same camera angle and the same palette.

Two sets of Chromium integration checks passed. The second repeated the affected scenarios of the first set after refining the tooltips and the world. The numbers cannot be added up as a count of unique tests.

```sh
node --test --test-concurrency=1 test/browser/{layout,workspace,touch,timeline,world-tools,render,palette,window,palette-notes,manipulation}.test.js
node --test --test-concurrency=1 test/browser/{world-tools,touch,workspace,layout,window}.test.js test/editor-browser.mjs
```

- The first set passed 38 of 38 checks, the second 17 of 17. An early check found a miss at the center of an empty scene and the display menu being covered by the palette. After the fixes both scenarios were rechecked.
- Separate runs checked widths from 320 to 1920 px, a long layer name, an empty project, brush, selection, placement, sliders, precise color input, timeline, hiding panels, objects, world and render. For the "Paint" button, P and G are shown in different profiles. Chromium confirmed Golos Text for Cyrillic. At 1024×600 and 1024×650, layer and object commands are visible. At 320×640, the palette and HSV fit in their own 243 px high area.
- Browser emulation of touch input leaves the check of usability on a real phone open. At a large interface scale or with additional sections expanded, vertical scrolling remains. For a layer of more than 65,536 voxels, the thumbnail uses the overall model box to avoid a full traversal of the volume to compute bounds. Presets show an example of lighting. The look of a material in the project depends on its surroundings and index.
