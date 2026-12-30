# ANIM-10 · Repeating a shape key and stationary axes

## Object link

On an empty model, execute in F1 one line at a time.

```text
voxel 1 2 3 5
key shape
object link
key shape
voxel 1 2 3 8
log colors
```

Before the fix, assigning a key again replaced the model of the selected instance. In the reproduced example, the shared pair `m2/m2` became `m2/m4`. The history counter rose from 3 to 4, and the last edit left colors 5 and 8. Now the repeat replies "This key already exists", and the last edit gives `8 × 2`. Undo returns `5 × 2`. Calling it again between Undo and Redo keeps the ability to redo.

[Setting a key](../src/scene/animation.ts) checks every selected node before copying the shape. On one frame there can be both already recorded nodes and objects without a key. The former keep their document, the latter get a new key. A common source model for several new targets is copied once. Locking is still checked for the whole set before the project is changed. If there are no changes, `addFrame` returns `false`. The [console](../src/ui/console-scene.ts) and [panel](../src/ui/timeline.ts) use a common check of a filled frame and report the repeat without a false error.

## Position under interpolation

On an 8×8×40 model, enable interpolation, execute `key transform`, then `frame 30` and `object move 10 0 0`. Before the fix, at the start of the interval Z took the values 20, 19, 20. The cause was truncation of the sum of two rounded products. Now [position computation](../src/scene/frames.ts) returns an unchanged coordinate directly. Single-precision calculation is kept for moving axes.

[VOX export](../src/io/vox-graph.ts) also checks the deviation of a stationary axis. On the segment from [0, −30, 30] to [3, −30, 30] over three frames, all three evaluation orders, including the variants with fused multiply-add, give −29 and 29 on the first intermediate frame. Previously, comparing these variants with each other skipped the interval. Now the coordinates [1, −30, 30] and [2, −30, 30] get into the file. The `_vb_sample` mark lets Voxelbox keep the two source keys on reading. Ordinary export adds samples on an interval if a stationary axis changes under ordinary float32 interpolation. The "Precise positions" mode additionally checks joint rounding of multiplication and addition on moving axes.

## Checks

```sh
node --test test/animation-keys.test.js test/{scene,editor-vox,import-scene,project,qa-scene,group-links,integrity,timeline-ops,timeline-commands,world-tools,scene-fit,console-extra}.test.js
node --test --test-concurrency=1 test/browser/animation-keys.test.js test/browser/timeline.test.js test/browser/timeline-commands.test.js
```

- Node passed 102 tests. [Five new checks](../test/animation-keys.test.js) cover repeating after editing a frame created by a stroke, mixed selection, history, reopening VBOX and VOX, as well as coordinates in nTRN chunks before re-reading. 64,620 intermediate positions were checked on intervals lasting from 2 to 360 frames. X motion from −29 to 31 matched the former float32 calculation, Y and Z kept 20 and −30.
- Chromium with SwiftShader passed 10 tests. The [new scenario](../test/browser/animation-keys.test.js) uses F1, the F5 key, the save, undo and redo buttons. In the saved VBOX, two instances still use one document. With a mixed selection, the number of keys on three nodes changed from [1, 1, 0] to [1, 1, 1], and returned to [1, 1, 0] after one undo.
- An [independent C++ reader](../test/interop/check.mjs) in two configurations confirmed positions for each frame on intervals 0–3 and 0–30. With ordinary export, the control model T-Rex-m now keeps height 13 instead of the value 12 on the first frame.
