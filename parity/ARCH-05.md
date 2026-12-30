# ARCH-05 · Integrity and cost of editing

[Work ledger](INDEX.md) · [Project regressions](../test/arch05.test.js) · [Face measurement](../test/arch05-face.test.js)

Independent check of December 29, 2026 on Node.js 26.3.1. The results as of discovery and the first recheck are recorded here. Final acceptance of the fixes is tracked in the ledger.

## Risks

| Priority | Check on a real model | Cause and acceptance criterion |
|---|---|---|
| P1 · IO-10 | The editor wrote 2,755,050 bytes of VBOX after 14 doublings of a layer set and adding one more. The open handler rejected all 16,385 layers. The same boundary arises with eight fully occupied 256³ block grids when one block is added. | [Writing](../src/io/project.ts) and [reading](../src/io/document-transfer.ts) now use [common limits](../src/io/volume-budget.ts). The exact limit, a linked placement, an additional stamp and layer duplicates were checked. Both new checks pass. The error must occur before opening the write stream and clearing the unsaved-changes flag. |
| P1 · CLI-05 | After two edits and Undo, each of the four lines below returned a byte-for-byte identical VBOX, created an Undo step and destroyed Redo. | The [console](../src/ui/console-commands.ts) passed composite commands to the [history](../src/editor/history.ts) without checking the final state of the structure. The comparison must keep meaningful edits of cells and settings when sizes or position return. VBOX serialization is used only in the test. |
| P2 · held frame | In an 8³ model, execute separately `voxel 0 0 0 1`, `key shape`, `frame 2`, `sel all`. On an error in `color 3 #abcdef | voxel 1 1 1 1 | voxel 99 99 99 1`, the selection was lost. | After fixing the `discardDraft` lookup and revision synchronization in [Project](../src/scene/project.ts), both error checks with color and swap pass. Separately, a selection reset on `pal swap 1 2 | pal swap 2 1` without creating a key was reproduced. A composite change of shared resources must keep the current draft and selection. |

Check each line separately on an 8³ model with one voxel and redo available.

```text
object move 1 0 0 | object move -1 0 0
object link | object delete
layer new temp | layer delete
size 10 10 10 | size 8 8 8
```

## P1 · Delay during extrusion

`ARCH05_BENCH=1 node --test test/arch05-face.test.js`. Floor Z = 0, extrusion along +Z. After warm-up at half height, the next three steps of [FaceDraft.measure](../src/editor/extrusion.ts) were measured. Medians in milliseconds are given, without GPU, view mesh building and final application.

| Grid | No restrictions | Mirror X | Rectangular mask of the whole model |
|---|---:|---:|---:|
| 64³ | 8.28 | 16.64 | 10.43 |
| 128³ | 0.55 | 126.95 | 61.03 |
| 256³ | 1.87 | 977.48 | 428.49 |

On 64³, temporary geometry is built. For large simple faces, the editor computes bounds from column heights. With a mirror or mask, after the grid was disabled, each step still traversed millions of cells. For large gestures, it is worth first handling a rectangular mask and coinciding reflections by columns. Approximate bounds must not be presented as the exact number of changed cells. Hovering again over the same face already uses a cache, 1000 requests took 0.47–0.67 ms.

## Check of module boundaries

The command `node --test test/editor-architecture.test.js test/face-drag.test.js test/navigation.test.js test/document-worker.test.js test/integrity.test.js` passed 25 checks. No violations of the scene → editor → model dependency direction and no early loading of path tracing were found. The checks are limited to modules and models. The position of hints on the canvas and the behavior of the browser dialog were not checked by this run.
