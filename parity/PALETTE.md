# Palette

The palette is shared by all models of a project. Value 0 means emptiness. Colors 1–255 occupy a 16 × 16 grid with the last position empty. Identical RGB values with different indices remain independent. Local correction changes cells and the look of the corresponding voxels. On rearranging, the source color and material follow the index in all models, including hidden layers and frames.

## Working with colors

On desktop, up to 52 quick colors are located below the brush parameters. Input by number is labeled "Index". The "Color" button opens the same full grid as the "Palette" tab. In render the tab is called "Material". Below the grid are three HSV sliders. Drag a slider and look at the scene itself. A temporary palette is passed to the working view or to the render material table. On release, one edit goes into history. Escape before release restores the original color. On the starting lighthouse, index 25 is selected; it colors the tower stripes, the roof and the flag.

In the HEX and group correction window, the preliminary result is also visible in the scene. Leaving with Escape and closing by clicking outside reset the temporary choice. [The check compares pixels](../test/browser/color-preview.test.js) on the canvas before the edit and after canceling, in model, world and the render color pass.

| Action | Result |
|---|---|
| Click or arrows on the palette | One index. Home and End go to the start and end. Keys 1 and 2 choose the neighboring color on the scene. |
| Shift and click | A continuous range of indices from the original color. |
| Ctrl/⌘ and click | Add or exclude an index. One index always remains active. |
| Drag with the mouse | Select a rectangular group. Shift adds, Alt or Shift+Alt subtracts. |
| Ctrl/⌘ and drag | Rearrange the selected colors together with materials, keeping the look of voxels. On overlap, the freed places receive the displaced colors. |
| Ctrl/⌘+Shift and drag | Copy colors and materials to new positions. Voxels at the destination positions get the new look. |
| Click the swatch or code, double-click a cell | Set a color through the system picker or HEX, RGB, HSV. With a group selection, set one color for the whole group. |
| Filter | Hide unused colors. Selected cells remain accessible. All layers and models of the project are checked. |
| Sliders | Relative HSV or RGB correction with result swatches. "Apply" commits one history step. With one index selected, sorting acts on the whole palette, with several, only on the group. |
| Gradient | Three or more indices are needed. Keep the end colors, change the intermediate ones. HSV mode takes the shortest path around the color wheel. |
| Right button or three-dot menu | Select a row, used colors or voxels of the active layer by the selected indices. Copy colors with materials or only HEX. A note belongs to the row of the current index. |
| Material in render | Assign a common material to the selected indices with one command. |

## Exchange

Through the palette menu or by dragging a file onto the grid. "Import into selected cells" takes only the matching positions of a full palette. For a short list, a selection of the same size is needed; values are distributed in ascending order of indices. By default a short palette replaces the initial colors. The file is validated before the document is edited, the limit is 1 MiB.

- Voxelbox JSON writes 255 HEX codes, a sparse object of materials and notes. The interface shows the first 16 notes and keeps the remaining lines from the source VOX. A newly entered note has 256 characters available.
- TXT stores three channels from 0 to 255 per line, separated by spaces. Reading also accepts commas and six-digit HEX codes.
- PNG saves 256 × 1 pixels, the last one transparent. When reading, pixels go row by row. Up to 256 pixels on input. In a full file whose first cell is transparent, it is skipped, otherwise the last one is.
- TXT and PNG change only RGB. Copying and pasting HEX use the system clipboard, which depends on browser permissions. Copying with materials works inside the editor.

## Checks

`node --test test/colors.test.js` checks sorting, HSV, overlapping ranges, rearranging across several models, undo and redo, identical values and invalid files. `node --test test/browser/palette.test.js` reproduces pointer selection, exchange, correction, group recovery, notes, mask, import/export and material editing in path tracing.

The behavior of group selection and the guidelines for gestures are taken from the [MagicaVoxel changelog](https://ephtracy.github.io/mv_main.html) and the [command dictionary](https://raw.githubusercontent.com/ephtracy/voxel-model/master/language/english/dict.txt). The text format with materials is Voxelbox's own format. Compatibility of arbitrary text settings of third-party applications was not checked.

## Additions from the comparison with 0.99.7.2

For a single region there is the "Paint" command under the scene. The "Whole layer" or "2 layers" button under the layer list repaints all occupied cells of the indicated layers. In the MagicaVoxel profile, the I key applies the current index by the mask, or to the whole active layer if there is none. In both cases undo keeps the mask if only the color changed.

The HEX editor gained a hue control and a two-dimensional choice of saturation and brightness. Alt with a click on a cell invokes the screen eyedropper in browsers with EyeDropper, otherwise the system color picker opens. Ctrl/⌘+Alt and drag build a gradient between two cells; when the column is the same, a vertical one.

The palette menu lets you invert the set, select all cells or keep the active one. "Select the selection’s colors" transfers the indices of the selected voxels into the palette. "Select voxels by color" does the reverse. Shift adds, Shift+Alt subtracts. "Random coloring" assigns voxels colors from the selected group, taking the current mask into account. History stores the actual coloring result. The menu has four source palettes and color clearing. The values of the source sets and the JSON format belong to Voxelbox.

## Ready-made sets and materials

In the palette menu choose a set and press "Apply". In F1 the same operation is invoked via `i_pal open 0` … `i_pal open 3`. Four literal names like `i_pal open [[$/palette/pal2.png]]` are also recognized. They denote menu positions. No file system or network access happens.

| Number | Set when the editor opens |
|---|---|
| 0 | Standard VOX palette |
| 1 | Voxelbox's own color rows "Shades" |
| 2 | Grayscale from 255 to 1 |
| 3 | Clay, all non-empty indices have the color #4B4B4B |

If you open a whole PNG palette named `pal0.png`, `pal1.png`, `pal2.png` or `pal3.png`, a row with its name appears in the menu. Until the tab is reloaded, the command with the corresponding number will invoke exactly this copy. This way you can use your own palette or an exact set from a local installation. The standard rows stay in the menu. A partial import does not override the sets. An edit changes RGB in one Undo step. [Check](../test/browser/palette.test.js).

In render, the "All" button or `set pt_mod 1` enables bulk material editing. The ×255 mark stays on the tab while scrolling. Changing the type, pasting, a preset and reset affect all colors, while changing an individual property affects only compatible materials. Turn the mode off by pressing again or with the `set pt_mod 0` command. The selected swatches in the palette are preserved. A new project opens with bulk mode off.
