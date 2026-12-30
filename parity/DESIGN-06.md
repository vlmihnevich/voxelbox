# DESIGN-06. What the artist sees when the brush refuses

December 29, 2026. An independent evaluation of working screens and gestures. Before reading [DESIGN-04](DESIGN-04.md) and [UX](UX.md), the reviewer looked at "Model", "World", "Render", "Material", the [extrusion](../out/gestures/index.html) frames, box editing and the narrow material panel. The scenarios were repeated in a separate Chromium profile on a local version of the editor.

## What to keep

At 1280 × 720 the canvas takes 924 × 648 px. Between the 52 px tool strip and the 304 px inspector there is room to work directly on the model. The 16 px inner margin gives the right panel a common edge. On V → G → M the quick color and the five visible layers stay in place. The full palette gets its own height, as provided for in DESIGN-04. In "World" an amber outline distinguishes an object from the mint selection of the model. During extrusion the direction is visible at the cursor and the exact result above the scene.

## P1. The refusal got lost as the mouse moved

On "Lighthouse" at 1280 × 720 and 100% scale, press G and drag from (498, 289) to (548, 315). The red stripe belongs to "Lighthouse tower", the active layer is "Light and gallery". Outside the stripe the dashed outline disappeared. At the bottom the advice to select a layer and "LMB Add" remained at the same time.

In UX-12 the reason takes the place of the measurements above the scene for 1.8 s. The active layer is visible at the bottom. For a mouse the Shift + Alt + click combination is given, for touch, the layer list. With a lock or a hidden layer, the name of the protected layer is shown. A new gesture, Esc and a change of target remove the message. Ordinary hovering keeps the previous dashed outline. Repeat with "Lighthouse tower" selected and drag to (550, 315). The result is X +11, 99 voxels are added. Undo returns 40,129. The refusal itself does not change the layer or the history.

## P2. Three layout recommendations

- With "All" enabled at 320 × 640, scrolling to the palette hid the toggle. Keep ×255 on the "Material" tab while bulk editing is in effect. Otherwise one selected swatch looks like the only target.
- At 1280 × 720, a 545 px wide box panel had about 4 px left on the right before the camera controls. Allow 12 px on both sides, and when width is short, move the panel below the buttons. Keep the choice of top or bottom edge based on the box position.
- Keep Golos Text. Use 13 px for headings and layer names, 12 px for labels and numbers, 11 px for auxiliary data. Weights 400, 500 and 600 will distinguish a label, an action and a heading without extra lines.

The P2 remarks refer to the state at the time of the first review. The coordinator handles their implementation and verification separately.

## UX-12 verification

The [refusal scenarios](../test/browser/refusal.test.js) check layer selection, locking, undo, the next gesture and the hint on touch. The changes are limited to [gesture handling](../src/ui/editing.ts), [measurements](../src/ui/workspace.ts) and [styles](../style.css). Touch input is checked in Chromium emulation.

```sh
node --test --test-concurrency=1 test/browser/{refusal,targets,extrusion,touch}.test.js
```

All 19 checks passed, including four new scenarios. The formatting check of the changed files also passed.

## Layout acceptance

All three P2 recommendations made it into the working version. The tab keeps ×255 until bulk mode is turned off, including while scrolling. When the canvas width is below 952 px, the top box panel is placed below the camera controls. The main labels and headings use a scale of 11, 12 and 13 px with weights 400, 500 and 600. In a 1024 × 600 window the volume selection checkbox was moved next to the method label. This left both edit buttons above the palette. The [click-without-scrolling check](../test/browser/design04.test.js) and [six inspector window sizes](../test/browser/material-layout.test.js) verify actual accessibility.
