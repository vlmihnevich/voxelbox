# GAP-07 and GAP-08 · Volume replacement and diagonal neighbors

[Remaining work](GAPS.md) · [Original measurements](REF-06.md) · [Pair table](REF-06-results.md)

Behavior depends on the keyboard profile. In the MagicaVoxel profile the operations replace the contents of the region, as in the original. In the Voxelbox profile they still fill in empty places.

| Action | MagicaVoxel profile | Voxelbox profile |
|---|---|---|
| Key U, `full` | The whole region gets the current color | Empty cells are filled, existing colors stay |
| `prim elli`, `prim cyli`, `prim pyra`, `prim cone` | Only the new shape remains in the region | The shape is added into empty cells |
| `dil`, `ero`, `dilate N`, `erode N` | 26 neighbors, including edges and corners | 6 face neighbors |

The region is the selection, or without one the whole grid of the active layer. Cells outside the mask and other layers do not change. The operation is undone in one step. If the result matches the model or the layer is locked, no step is added to history.

Filters use the selected mask mode. It is applied after each iteration. Space beyond the grid edge is considered empty, so erosion also removes the outermost cells. New cells get the current color, existing ones keep theirs. `shell`, `smooth` and `clean` are unchanged.

## Implementation

- [patterns.ts](../src/editor/patterns.ts): the `replace` parameter of `modifySpace` and `primitive`, off by default. The profile is chosen by [F1](../src/ui/console-model.ts) and the [U key](../src/ui/shortcuts.ts).
- [filters.ts](../src/editor/filters.ts): the `neighbors` parameter, 6 or 26, default 6. The 3×3×3 neighborhood is computed in three passes along the axes. [Message validation](../src/editor/filter-messages.ts) rejects other values. In the editor the computation runs in the same worker as before.

## Verification

The [test](../test/region-replace.test.js) runs commands on the original QOdd and QEven from the [archive](measurements.zip) and compares size, coordinates and indices with the MagicaVoxel files. All 22 cases matched: `full`, U, four primitives, `dil`, `ero`, `fill`, the cone and the pyramid after clearing. For U the same operation is called here through `full`. Pressing the key itself requires a browser.

It also checks the marquee and a mask with a hole, layers, locking, Undo and Redo, and a repeat with no changes. Both neighbor kinds were verified against direct counting on five grids, including 1×1×1, with and without a mask, for one and three iterations.

[Benchmark](../test/region-replace.bench.mjs) in Node at 256³, one run:

| Operation | Time |
|---|---:|
| 26 neighbors, one iteration | 104–167 ms |
| 6 neighbors, one iteration | 66–107 ms |
| 26 neighbors, 32 iterations | 3.1–4.8 s |
| 6 neighbors, 32 iterations | 2.2–2.7 s |
| Replacing an occupied grid via `full` | 316 ms |
| Replacing an occupied grid with a cone | 194 ms |

The worker limit is 15 s. Fill and primitives run in the main thread, as before.

```sh
node --import ./scripts/ts-register.mjs --test test/region-replace.test.js
node --import ./scripts/ts-register.mjs --test test/region-replace.bench.mjs
```

## Verification after integration

- All commands from the archive set were repeated in Chromium, including QOddKeyU and QEvenKeyU.
- The [button test](../test/browser/magic-volume.test.js) opens one scene, chooses "Cone", "Fill" and "Build up" from the panel in each profile, downloads VOX and compares all coordinates and colors. F1 commands and the buttons use the same profile choice.
- The original was recorded without a selection and for a single iteration. Behavior with a mask and with several iterations was accepted by analogy.
- The differences between profiles are described in the [command list](COMMANDS.md).
