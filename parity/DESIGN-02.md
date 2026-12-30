# DESIGN-02. One inspector for three modes

December 29, 2026. [Task history](INDEX.md) · [Previous layout](DESIGN.md) · [Test scenarios](../test/browser/layout.test.js)

## Choosing the layout

Both trials used the starting lighthouse model at the same view angle. The prototypes ran in Chromium with live buttons and canvas. Their temporary styles and DOM rearrangements are not part of the application.

| Window | Original scene area | A. Actions on the left, properties on the right | B. Actions at the bottom, parameters above the scene |
|---|---|---|---|
| 1440 × 900 | 907 × 824 | 1084 × 828 | 1136 × 784 |
| 1280 × 720 | 806 × 649 | 924 × 648 | 976 × 604 |
| 390 × 844 | 390 × 403 | 390 × 409 | 390 × 409 |

Sizes are given for the prototypes, in rounded CSS pixels. In variant B at 1280 × 720, the bottom panel overlapped the island. In selection mode the same area is needed for commands over the fragment. A permanent grid of 255 colors occupied the upper part of the inspector. Variant A kept the vertical space and direct access to shape, model colors and the active layer. In the final version at 390 × 844, with a 44 px switcher height, the scene area is about 390 × 408.

## Where to find commands

| Action | Path |
|---|---|
| Change the tool | On the left choose add, eraser, brush, eyedropper or selection. Hover and focus show the name and the key of the active profile. On a narrow screen this row is inside the tool tab. |
| Change the shape | On the right in the first tab, choose one of nine signs. The current shape is visible next to the action name. In "Face" mode the depth of a single click is set. In "Brush settings" you can enable adding a click layer when dragging. |
| Pick a color quickly | Click a swatch under "Color". Ctrl or ⌘ adds an index to the group and removes it. Shift sets a range of indices of the source palette. A double click opens precise input. |
| Pick a range with a rectangle, rearrange cells or adjust HSV | Open "Palette" at the top, click "Color" or the swatch at the bottom of the left bar. The active index and the selected group are shared by both views. |
| Rename, raise, lower or isolate a layer | Double-click the name or open the "…" menu at the bottom of the list. Enter saves the name, Esc cancels input. On a touch device the lock button is always visible. With a mouse an open lock appears on hover and focus. A closed lock is always visible. |
| Apply a move | Enter X, Y and Z on the right, then click "Apply" or Enter. Esc cancels the placement. On a narrow screen, in hidden-panels mode and on another tab, buttons at the bottom edge of the scene are available. |
| Rotate, resize, apply a filter or shader | Open "Edit". Changing position and bounds on the scene is also available from the left bar. With a selection, transforms appear on the tool tab. |
| Change the scene and light | In "World" choose "Scene", "Palette" or "Layers". In "Render", "Render", "Material" and "Layers" open. |

## Grid and state

- From 991 px, 52 px are reserved on the left for tools. The default right panel width is 304 px, minimum 264 px. Its edge responds to dragging and keyboard arrows, a double click or Home resets the width. Zoom and width are stored separately from the document. In render mode the scene also takes the space of the left bar.
- The window header is 48 px high, tabs 44 px, the status bar 24 px. The base panel padding is 16 px. Setting controls are aligned to a 4 px step, numeric fields of the brush and light are 56 px wide. The local Golos Text with tabular figures is used. Body text is 12 px, section headings 13 px.
- [Panel placement](../src/ui/docks.ts) moves the working buttons, keeping their handlers. The [switcher](../src/ui/workspace.ts) returns to the tool tab when the mode or shape changes or a placement starts. Changing the tab does not affect the camera or history. On a phone the panel takes 38% of the window height. Long sections scroll.
- [Quick colors](../src/ui/quick-colors.ts) contain up to 52 indices. When a model is first opened, up to 384 occupied blocks are scanned. After that the list is extended with selected indices. This is a working selection that may include recently used colors and is not required to cover all colors of an imported scene. An empty model gets a starting row and swatches of different hues. When height is short, the current color and the full palette button remain.
- The [layer list](../src/ui/layers.ts) fits the height to whole rows on resize and shows the scroll position. Layer buttons stay under the list. At large zoom on a low screen, extra vertical scrolling of the inspector is possible.
- While dragging a face, the measurement shows three offsets and the number of voxels. When the scene area is up to 595 px wide, the indicator temporarily takes the place of the camera buttons. After release the buttons return to their places.

## How to recheck

With the local server running, the main states can be reproduced. The inspection command saves snapshots to the system temporary directory.

```sh
npm run inspect -- 1440x900 capture-model '#select-layer' capture-selection '[data-quick=move]' capture-move key-Escape key-Escape 'button[data-panel=edit]' capture-edit
npm run inspect -- 1280x720 '[data-brush=face]' capture-face 'button[data-panel=palette]' capture-palette
npm run inspect -- 390x844 capture-mobile 'button[data-panel=layers]' capture-mobile-layers
node --test --test-concurrency=1 test/browser/artist.test.js test/browser/layout.test.js test/browser/workspace.test.js test/browser/touch.test.js
```

In the profile run of Chromium, 17 of 17 scenarios passed. After refining the scrolling, three affected scenarios for face parameters, color group and placement were additionally passed. In a separate check, dragging the lighthouse flag by 4 cells along X showed +8 voxels, zeros along Y and Z. Undo kept the history stack empty. Sizes from 320 × 640 to 1920 × 1080 were checked, including 1024 × 600 and 1280 × 720. At 1024 × 600, 390 × 844 and 320 × 640, the "Include clicked layer" toggle is visible right after expanding the parameters. In render mode, changing the sun strength from 1.8 to 4.46 is visible before the slider is released. One undo after release returns 1.8.

Touch gestures were checked by Chromium emulation. A check on a physical phone was not part of this run.
