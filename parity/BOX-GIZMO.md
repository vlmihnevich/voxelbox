# UX-11 · Adjusting a box before applying

In "Model" choose **Box (B)** and enable **"Edit bounds"** next to "Shell only". Drag out a box on the grid or a face. After release the result is visible, while the model counter, project history and save data stay as before. By default the checkbox is cleared, and an ordinary drag still changes the model immediately.

| Action | Result |
|---|---|
| Drag an **arrow** inside one of the six handles | Shifts the whole box along the axis, the size is preserved. |
| Drag an **outer square** | Moves only the chosen face. The opposite one stays in place. |
| Drag a square with **Shift** | Both faces move by the same amount in opposite directions. The "Both ways" checkbox keeps this mode. |
| Change **"Size"** or **"Start"** | Exact lengths or coordinates of the lower corner of the box. Values are integers, coordinates count from zero. Exact input beyond the model bounds blocks applying. |
| Choose **"Growth +Z"**, "Growth −X" or another direction | Defines the direction of tapering toward the apex and the side of growth along the given axis when entering numbers. For example, "Growth −X" keeps the edge with the larger X when X is increased. |
| Rotate the view with RMB | The viewpoint changes, the box keeps its position in the model. In a view along an axis its handles spread apart along a free direction on screen. |
| **Ctrl+Z** / **Ctrl+Y** or the undo and redo buttons | Transitions between box states. Losing capture restores the state before the current gesture. |
| **Enter** or **"Done"** | One project change. Undo after applying restores the original indices. |
| **Esc**, clearing the checkbox or switching the tool | The draft closes without applying the box. Changing the layer, object or frame does not apply the old gesture either. |

The brush works with adding, erasing and painting. The initial shape takes depth, center, parity and equal sides into account. When the box is edited, the specified dimensions are used. Color, shell, taper, mask mode, axes and mirrors can be changed before applying. Local history stores position, size, direction and symmetric mode. The parameters of the brush itself remain shared.

For **"Select → Brush → Box"** the result takes occupied cells and mirrored copies into account. For **"Select → Volume"** a drag with the same checkbox sets a rectangular selection, including empty cells. Two separate corner clicks keep the previous behavior. Confirming a selection does not change geometry and does not add a project command.

## Check on a small project

1. Create a 32³ model with a top view. In F1 run `set b_mode box | set b_gizmo 1`. Close the console with Esc. Set depth 3 and drag from (10, 11) to (14, 14). The initial box has size 5 × 4 × 3.
2. Move the X arrow 2 to the right, then drag the left X square 2 to the left. The size becomes 7 × 4 × 3. With Shift raise the top Y square by 2. The size becomes 7 × 8 × 3, the start (10, 9, 0).
3. In F1 run `cmd undo_brush`, then `cmd redo_brush`. Both commands work with the same draft. While the console is open, Enter outside it returns focus to the command field. Close the console.
4. Set the Z size to 5 and press Enter. 280 voxels appear in the project. One undo returns the empty model. After redo and saving to VBOX, check cells (10, 9, 0), (16, 16, 4) and the empty (17, 16, 4).

## Implementation and limits of the comparison

The [MagicaVoxel 0.99.5.1 changelog](https://ephtracy.github.io/mv_main.html) describes an editable rectangular brush. Development used Win64 screenshots taken by the coordinator for [UX-11](INDEX.md). They show six sides, arrows and outer squares. Voxelbox adopted explicit confirmation. An ordinary switch to another tool does not write the pending box. The behavior of all versions and viewpoints of the original was not checked.

The [gesture editor](../src/ui/editing.ts) locks the target on press. The [draft](../src/editor/box-draft.ts) is built in a separate layer through `previewLayer`. Small and tapering shapes go through the same functions as an ordinary stroke. For large rectangles the [row-based calculation](../src/editor/box-rows.ts) merges intersecting mirrors and accounts for the mask, occupancy and drag along axes. When creating a shell, faces are computed before clipping by the grid. Changes are written through the existing session journal. The [screen handles](../src/ui/box-handles.ts) use [projection](../src/view/projected-motion.ts) at the chosen face and the [common J panel](../src/ui/manipulation.ts).

- [Core tests](../test/box-draft.test.js) compare the ordinary brush and the preliminary calculation over all cells, including a 35 × 33 × 31 model with mirror intersection at the center, a mask and a shell. Stale targets, all six directions and color restoration were checked.
- [Chromium tests](../test/browser/box-gizmo.test.js) open the real editor. They check F1 commands and focus, the ordinary brush without the flag, top history, VBOX reading, undo and switching tool or frame. In perspective, a +Z move from 7 to 23 with loss of capture returns 7. On 1280×720, 390×844 and 320×640 windows it was checked that the centers of all 12 targets fall on the canvas. 1440×900 frames were additionally reviewed. A physical tablet was not checked.
- In Node, for an empty 64³ model with three mirrors, full depth and X width from 54 to 64, updates of the temporary layer through ordinary traversal and through rows were compared. After 5 warm-up steps over 40 samples, median and p95 were 92.78 and 99.60 ms for traversal, 0.12 and 0.46 ms for rows. For rows at 256³ and width from 246 to 256, 5.98 and 8.55 ms were obtained. Mesh build time and drawing are not included.
- At 1440×900 in Chromium with software WebGL 2, 40 `pointermove` events per action were measured. The time from capture to bubbling at the window for resizing along Z gave a median of 0.1 and p95 of 0.2 ms. For hover and camera rotation the median is below the 0.1 ms timer resolution, p95 is 0.1 ms. Full input latency and the next WebGL frame were not measured.

In the joint run 43 Node checks and 32 Chromium scenarios passed, including 8 and 6 new ones respectively.

```sh
node --test test/box-draft.test.js test/brushes.test.js test/editor-architecture.test.js test/console-brush.test.js test/manipulation.test.js test/rotation.test.js test/wrap-crop.test.js
node --test --test-concurrency=1 test/browser/box-gizmo.test.js test/browser/rotation.test.js test/browser/wrap-crop.test.js test/browser/manipulation.test.js test/browser/editing.test.js test/browser/qa-gestures.test.js test/browser/console-brush.test.js
```
