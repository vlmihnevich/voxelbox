# Adding a scene or object

[IO-06 in the ledger](INDEX.md) · [Scene](SCENE.md) · [Components](COMPONENTS.md) · [VOX](VOX.md)

## The artist's actions

1. Choose an available world layer. For a nested insert, enter the needed group. In the menu "Import → Add scene…", choose a VOX or VBOX. The file can also be dragged straight into the dialog.
2. Choose the contents and give the new group a name. Objects with the same name are distinguished by ordinal numbers. Hidden ones are marked in the list.
3. Check the number of objects and models, visibility, keys and the way colors are transferred. Expand "Index Matching" to see colors before and after, the number of occupied cells and material changes. If there are losses, confirm them with a separate checkbox.
4. By default the group keeps its original world position even inside a rotated or animated parent. If objects intersect, you can set an integer offset along X, Y and Z in advance. A checkbox for extending the timeline appears if the source range goes beyond the current one.
5. Press "Add group". The world view opens with the group selected. The name and save location of the current project are kept. One Ctrl/⌘ Z action removes the insert and restores the palette, materials, range and previous object selection. Ctrl/⌘ Shift Z redoes it.

| Contents | What is included |
| --- | --- |
| The entire stage | The object tree, world layers and models, including shared geometry of linked instances, all frame shapes and local layers |
| Animated Object | One object, its parent chain, the layers used by these nodes, the base model, motion and shape keys with all model references |
| Model on frame | The current shape of the selected object on the given project frame. Placement, local layers and the visibility of the parent chain are kept. A single snapshot without animation is transferred |

The original visibility and locks of groups, objects, world and model layers are kept. A closed, hidden or locked target does not become available automatically. The insert adds its own world layers with new numbers. Existing layers are not merged with them by name. Cameras, render, notes, shader sets and the stamp library stay with the current project. To transfer settings separately there is the ["Components"](COMPONENTS.md) command.

## Color matching

- **Occupying Free Slots.** First, exact pairs of RGB and normalized material are searched for. Free positions are taken for the remaining pairs. Priority goes to frequently occurring combinations. Separate indices with identical parameters are preserved where possible after all distinct combinations are placed. If there is not enough room, the nearest colors are chosen for the remaining indices.
- **Nearest Project Colors.** The palette and materials of the current project are kept unchanged. For each source index, the sum of squared RGB channel differences is minimized. On a tie, exact material match, its type, use of the position by another index and the source number are taken into account.
- When extending the palette, the following are protected: occupied cells of all layers and shapes, including hidden ones, selected indices, materials, stamp models, the current stamp and the voxel and object clipboards. Color swaps are taken into account for clipboard data. Index zero is reserved for empty space.
- Hue change, loss of material properties and merging of indices are shown separately. Any of these losses, or a VOX warning about material approximation, requires confirmation. The cell count in the table is counted once for each imported model across all its local layers. References to a shared model do not increase the counter.

## Implementation and limits

The [dialog](../src/ui/import-scene.ts) uses [common exchange elements](../src/ui/component-dialog.ts). [Reading](../src/io/import-scene-read.ts) is done through a [Worker](../src/io/component-worker.ts). The VOX 150/200 and VBOX 1/2 decoders check the integrity of the source scene. They accept an optional `checkVolume` handler to stop at a layer boundary when the limit is exceeded. This condition applies when adding a scene. For a partially damaged file there is separate [recovery](COMPONENTS.md).

The [search for available indices](../src/io/import-scene-colors.ts) scans existing models in parts. [Transfer](../src/io/component-transfer.ts) uses dense or sparse buffers. Index replacement happens when new volumes are created. Source data and already opened models are not rewritten. Before the check and immediately before writing, the project state, parent, layer, frame and nesting depth are verified. Cancel closes the worker, and during volume assembly interrupts the work at a checkpoint. [Adding](../src/io/import-scene.ts) calls [Project.commit](../src/scene/project.ts) with an additional palette command. Both parts go through as one entry of the shared history. Importing on a held frame does not create an extra model or shape key.

Frame numbers, local loops and all explicitly set source keys are kept. Tempo, repeat state and interpolation are set by the open project. If interpolation differs, intermediate keys are added so that integer positions on frames 0–360 match. [moveToParent](../src/scene/world-tools.ts) is responsible for transforming the new group into the coordinates of an animated parent. The given offset is added in the world. Changing FPS changes the duration in seconds. There is no automatic time recalculation.

Reading is limited to 128 MiB per file. The source scene is checked in full before individual objects are chosen. It may contain up to 4096 nodes, models and world layers in each category, 16,384 local layers and 262,144 occupied 8³ blocks together with decoded stamps. After interpolation is recalculated, up to 262,144 keys are allowed. 192 MiB is allotted to geometry buffers. The resulting depth of the parent chain is up to 128. The block limit is checked after each successive volume, the maximum cost of one such volume depends on the density of the input data and the browser implementation.

## Checks of December 28, 2026

- `npm test` — 167 of 167 in the common build at the time of the check. The [module scenarios](../test/import-scene.test.js) include changing interpolation both ways, nested loops, hidden layers, palette swapping after an insert, a full palette, a draft between keys, refusal when the target changes, exceeding the depth and early stop of reading.
- `VOXELBOX_REFERENCE_09972=/path/to/distribution node --test test/import-scene.test.js test/components.test.js` — 23 of 23. Adding all 15 VOX 0.99.7.2 examples in sequence into one project transferred 44 models. For 648,267 cells, coordinates and new indices by the color map were checked. Placements, model choice and visibility on all 361 frames of each file were compared with ordinary VOX reading in Voxelbox. After 15 undos the original VBOX matched byte for byte. Win64 was not launched and no comparison with MagicaVoxel rendering was done. The distribution files are not included in the project.
- `node --test --test-concurrency=1 test/browser/import-scene.test.js test/browser/components.test.js` — nine Chromium scenarios. [Scene adding](../test/browser/import-scene.test.js) checks the downloaded project, shared references, file name, redo and undo, an unavailable layer, a damaged VOX, loss confirmation and choosing one hidden object among same-named ones. Widths of 320 and 390 pixels were checked.
- In a separate standalone build from `scripts/build.mjs`, in Chromium with the network disabled, one shape was chosen from a project with two instances. The counter of the demo scene changed from 40,129 to 40,132 and returned to 40,129 after undo. No HTTP or HTTPS requests were recorded.
