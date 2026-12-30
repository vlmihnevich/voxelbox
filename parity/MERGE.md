# EDIT-02 · Merging layers while keeping the visible composition

[Ledger](INDEX.md) · [Model](../src/editor/layers.ts) · [Layer panel](../src/ui/layers.ts) · [F1 command](../src/ui/console-model.ts)

The "Merge layers" button and the `layer merge` command use one algorithm. A single selected layer is merged with the neighbor below. For a group, gaps in the stack are allowed. All layers taking part in the merge must be visible and editable.

The result keeps, in each cell, the topmost occupied index of the selected layers. The new name is taken from the bottom selected layer. The content, lock state, visibility and relative order of the other layers are preserved.

## How the position is chosen

The initial target is the place of the top selected layer. If the selected layers are adjacent, the merge takes that place right away. With gaps, only the range from the bottom to the top selected layer is considered.

In each occupied cell of the result, only the topmost visible voxel of the other layers matters. Voxels above the whole range cover the cell regardless of the insertion place. Matching indices do not constrain the order either. With different indices, the original composition sets a constraint.

- If the selection result was visible before the merge, the new layer must be placed above the competing one.
- If another layer was visible, the new one must be placed below it.

The algorithm intersects these constraints and chooses the highest allowed position. Indices are compared, because identical RGB may denote different materials. An empty range means a conflict. The user gets an explanation in the panel or F1. The stack, mask, history, save flag and redo branch stay as they were. A successful merge is undone in one step.

The check runs on the command. Redrawing only involves checking button availability and whether the warning is still current. The temporary bit mask of occupied intersections requires up to 2 MiB at 256³. Checking only the current visible composition means that later hiding or showing of other layers may reveal a different overlap sequence. Undo returns the original split.

## Repeating the check

On an empty 8³ model, set the following line via F1

```
voxel 2 2 2 1 | layer new B | voxel 2 2 2 2 | layer lock | layer new C | voxel 4 4 4 3 | layer toggle 1
```

Run `layer merge`. The merged layer ends up below B. At point (2,2,2) index 2 is visible. After undo, three layers are restored. To check the refusal, add the command `voxel 4 4 4 2` before `layer lock`. Now B must lie both above and below the merged layer. The merge is rejected.

- `node --test test/editor-merge.test.js` passed 5 checks. In 250 reproducible combinations the result matched an independent enumeration of all insertion places. Hidden and locked layers, identical RGB, top overlaps, undo and rollback of a failed F1 batch were checked.
- `node --test test/browser/layer-merge.test.js` passed 2 Chromium scenarios. The button, F1, warning, selection, Undo, Redo and the content of the downloaded VBOX were checked.
