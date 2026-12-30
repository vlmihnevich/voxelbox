# World and render inspectors

[DESIGN-03 in the ledger](INDEX.md) · [Workspace](DESIGN.md) · [World](WORLD.md) · [Render](RENDER.md)

In the initial version, with one object selected, the screen simultaneously held the tree, properties, grouping, alignment, the start of boolean operations, the palette and the scene layers. In the new layout the tree and the main object fields occupy one tab. The full palette and layers are opened by the adjacent tabs. The working width of the inspector is 304 px, the minimum on desktop is 264 px.

## World

- On the "Scene" tab, the buttons next to the heading create an object, open the stamp library and the tree menu. In a group row the left arrow collapses nested objects, the right one opens the group for editing. Rows have separate visibility and lock buttons. On a touch screen the lock is always visible.
- Below the tree are entering a model or group, selecting all objects and grouping. Ungrouping appears when groups are selected. Copy, linked instance and delete are at the heading of the selected object.
- With a multiple selection, alignment appears, the name field is hidden, and for different layers the list shows the label "Different layers". In the object name, layer name and coordinate fields, Enter confirms the input and Esc restores the original value.
- "Hierarchy and Clipboard" contains ordering, moving into a group, unlinking and clipboard operations. "Transformation and repetition" contains position and rotation transfer and numeric repeat. In "Boolean operations" you can pin operands and change the base. The number of pinned ones is visible when the section is collapsed.
- Repeat along three axes opens as a separate tool or with the N key. On a phone, the count and interval labels sit next to the axes so that the apply and cancel buttons are visible without scrolling.

## Render

| Tab | Main editing | Additional |
| --- | --- | --- |
| Light | Sun, light strength and direction, sky, HDR | Lighting setups, disk and shadows, surface, fog |
| Optics | Projection, angle, aperture and focus | Aperture blades, orbit and animation |
| Effects | Tone, exposure, contrast, saturation, gamma, vignette and noise filter | Ready-made processing, before and after comparison, glow |
| Frame | Channel, size, background, samples and ray depth | Size presets, path tracing, geometry and lines |

To save the computed frame, press PNG. To capture at a given resolution, choose "Frame", then "Size" → "Custom size". A separate "Photo" button with the resulting resolution appears below the parameters.

The "Material" tab combines the palette and the properties of the current index. A preset sample is highlighted when the parameters of a single material match exactly. For a group of indices, the number of selected colors is shown. At window widths up to 650 px the properties come first. Clicking the swatch at the heading jumps to the colors. On the "Layers" tab for world rendering, the layers of the whole scene are shown.

## Verification

Windows of 1440×900, 1280×720, 390×844 and 320×640 were checked in Chromium. In a 1440×900 window on the original lighthouse with a 304 px panel width, the available 784 px of height is enough for the tree with the main fields, the light page and the palette with a matte material. When the panel is narrowed to 264 px, labels and fields keep their horizontal bounds. In short windows, when opening additional parameters and with complex materials, vertical scrolling remains.

To check long lists, an in-memory copy of `out/Harbor.vbox` was used with 40 nodes, including two groups, 32 layers and long Cyrillic names. On opening, the selected row lands in the visible area of the tree. Also checked were renaming and undo, different layers in one selection, menus, adding a layer, applying and undoing glass, hiding a render layer and restoring visibility. At 320×640 and 390×844 the repeat buttons are accessible in areas 243 and 321 px high respectively. Touch input was checked in Chromium emulation.

The commands for rechecking from the project root with `npm run dev` running save temporary screenshots `/private/tmp/voxelbox-pd-*.png`. In render screenshots the frame may still be accumulating samples.

```sh
npm run inspect -- 1440x900 '#modes [data-mode=world]' capture-pd-scene '#panel-layers' capture-pd-world-layers '#modes [data-mode=render]' wait-800 capture-pd-light '#material-tab' capture-pd-material
npm run inspect -- 320x640 '#modes [data-mode=world]' '[data-world-mode=repeat]' capture-pd-repeat '#array-cancel' '#modes [data-mode=render]' wait-800 '#material-tab' capture-pd-material-small '.rt-index' capture-pd-colors-small
node --test --test-concurrency=1 test/browser/group-links.test.js test/browser/render-panel.test.js
```

The three checks of the last command passed for linked groups, separate unlinking, stopping a capture and re-exporting a photo. The main implementations are in the [tree and properties](../src/ui/world-panel.ts), [tools](../src/ui/world-tools.ts), [menus](../src/ui/world-menus.ts), [render form](../src/ui/render-form.ts), [settings](../src/ui/render-settings.ts), [fields](../src/ui/render-fields.ts) and [render layers](../src/ui/render-layers.ts). Styling is in [world.css](../src/ui/world.css) and [render.css](../render.css).
