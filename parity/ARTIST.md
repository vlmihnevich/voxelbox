# QA-06. Checking the artist's workplace

> This is a snapshot as of the time of the check. For the current state, open the [scenario matrix](COVERAGE.md), the [final acceptance](QA.md) and the [MagicaVoxel comparison](NATIVE.md).

December 28, 2026. The [layout](DESIGN.md) and actions with the canvas, layers, objects and render were checked in an isolated Chromium 153.0.8010.12 on macOS. The reproducible set is run from the project root.

```sh
node --test --test-concurrency=1 test/browser/artist.test.js test/browser/layout.test.js
```

11 of 11 checks passed together in 54.55 s, including five new [artist scenarios](../test/browser/artist.test.js). In one intermediate run, the initial layers panel did not appear within 8 s. The cause is not established. The failure did not recur in the next two runs.

## Which bugs could be reproduced

**The most serious bug affected a neighboring object.** In the demo, on the "Objects" tab, create two more models. Select the second with Shift, then switch from the world to "Model" with the top button. Only "Model 2" was highlighted in the list. The trash button deleted both new models, copying added both. Now the command applies to the highlighted model. In the check, "Model 3" and "Lighthouse" remain after deletion, after copying the number of objects grows from three to four. Ctrl+Z returns the original set and order.

| Scenario | Before the fix | Result of the repeat check |
|---|---|---|
| At 1024×600 and 1024×650, open "Layers" and "Objects" | The create and delete buttons ended up under the bottom bar | Commands are accessible without scrolling. Button bounds were checked before Playwright auto-scroll |
| On the "Objects" tab, click the water by the boat with Shift+Alt. Open layers and press the lock | The selected layer ended up outside the list on opening and after a warning appeared | The "Water" row and the lock are visible in both states |
| Undo creating a model | The status bar kept the name of the deleted model | On undo, the name of the current object is shown |
| Lock the lighthouse in the world, switch to render and open layers | Model editing commands looked available but did not work | Scene layers are visible. Hiding and undo change the counter from 40,129 to 0 and back |
| Render → Frame → Samples → 4 → Enter → F2 | Focus in the numeric field prevented returning | The model is open again, focus on the canvas, the setting is undone in one step |

## Control scenarios

- In an empty 32³ grid, a stroke takes eight cells. After undo the document is clean. On a new "Light" layer, a 5×3 block gives 23 voxels in total. The selection captures only the 15 voxels of this layer. After Esc in a copy preview, one undo removes the block. When switching objects, contents and the active layer are kept.
- On the lighthouse, dragging the X axis with Shift creates a linked instance. After adding one voxel, the world counter grew from 80,258 to 80,260. On pause the sample count was kept, after resume it grew. F2 returned the world with X = 78. A 320×240 PNG with the "Metal" material and four samples was checked separately.
- Frames from 1024×600 to 1920×1080 were reviewed, the render tabs were additionally checked at 850×665. When the interface scale is increased to 125% at 1024×600, some actions require scrolling.

## Responsiveness

In a separate run on an Apple M5 Pro with ANGLE Metal, the window size was 1366×768, the canvas 861×692. On the lighthouse, the time from a pointer event on the canvas to reading a WebGL pixel in the next frame after drawing was measured. Each action had four warm-ups and 20 measurements. The median and p95 were 2.3 and 2.6 ms for hover, 2.3 and 2.5 ms for rotation, 19.8 and 21.0 ms for brush release. Each click changed the counter from 40,129 to 40,130, then an undo was performed. OS and monitor latencies were not measured.

The automated tests use SwiftShader. This check covers the listed scenarios and does not establish a full match with MagicaVoxel.
