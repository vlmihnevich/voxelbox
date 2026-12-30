# CLI-10 · Names and playback through F1

One line changes the name of the selected node, the name of the current World layer, the range and the tempo. One Undo is enough to restore all project values. Jumping to a frame is done with a separate line.

```text
set oname "Lighthouse | West" | set lay_name "Port 3" | set a_min 72 | set a_max 84 | set a_speed 24
set a_time 80
set oname | set lay_name | set a_min | set a_max | set a_speed | set a_time
```

Without a value each command shows the current value. F1 offers Tab completion and help of the form `help set a_speed`.

## Contract

| Field | Binding in MagicaVoxel 0.99.7.2, config/ui directory | Voxelbox behavior |
|---|---|---|
| `oname` | editor.ui, line 358, Object Name | One selected tree node, including a group. The write is rejected when the node, an ancestor or a descendant of the group is locked. |
| `lay_name` | editor.ui, line 419, Layer Name | The current World layer by `Project.layerId`, even if the object is on another layer. An unlocked layer is required. |
| `a_min`, `a_max` | editor.ui, lines 403 and 405, Min Frame and Max Frame | Integer frames 0–360 inclusive. Both bounds are checked together at the end of the line. Equal bounds are allowed. |
| `a_time` | upper.ui, line 35, Current Frame | An integer frame 0–360, including outside the playback range. Writing opens the timeline; the cursor and key selection change through the regular `seek`. |
| `a_speed` | editor.ui, line 603, Playback Speed | An integer step 0–31. Preview uses a fractional rate, the project stores whole fps. |

Both name fields in the distribution have `maxLength=64`. F1 takes one argument, trims outer spaces and requires 1 to 64 UTF-16 units without a line break. A name with spaces or separators is put in quotes. The limit applies to input through F1. Longer existing names are read in full.

The [dispatcher](../src/ui/console-commands.ts) opens one project history group. The [handler](../src/ui/console-timeline.ts) changes names through `Objects` in command order and defers writing the timeline until both bounds are checked. Only after the group closes successfully is the cursor clamped to the new range, as in the panel. Therefore changing the range from 0–60 to 72–84 is allowed in any order. Key creation commands in the same line operate on the original frame. Reading `a_time` shows the expected cursor position taking preceding edits into account. A position change through `Project.setFrame` ends the current group, so writing `a_time` cannot be mixed with other commands. Moving the cursor does not add an undo step and is not undone together with a range edit.

## How speed is calculated

The slider has limits and a step, but the configuration does not define a physical rate. Based on the coordinator's measurements on the 192-frame "Bay", an **approximate model** of `60 / (32 − k)` fps was adopted. It corresponds to one animation frame per `32 − k` ticks at 60 Hz. The table shows the observed cursor shift in the native application over an interval and the calculated Voxelbox rate. Equal speed on all machines has not been established.

| k | Shift, frames | Interval, s | Observed, fps | Model, fps |
|---:|---:|---:|---:|---:|
| 0 | 8 | 4.455 | 1.80 | 1.875 |
| 8 | 11 | 4.45 | 2.47 | 2.5 |
| 15 | 15 | 4.444 | 3.38 | 3.529 |
| 20 | 21 | 4.422 | 4.75 | 5 |
| 24 | 31 | 4.431 | 7.00 | 7.5 |
| 27 | 50 | 4.445 | 11.25 | 12 |
| 28 | 65 | 4.426 | 14.69 | 15 |
| 29 | 58 | 3.1365 | 18.49 | 20 |
| 30 | 82 | 3.162 | 25.93 | 30 |
| 31 | 163 | 3.1575 | 51.62 | 60 |

With screenshots of a virtual display on Mesa llvmpipe, up to 52 fps was observed. The cause of the deviation at the upper steps was not checked separately.

The [conversion](../src/ui/console-timeline-speed.ts) keeps a whole rate via `Math.round`. An explicitly set step is bound to the timeline snapshot in a WeakMap after a successful line. This makes it possible to distinguish 0 and 1 with the same 2 fps in VBOX. If only the step changes while the whole rate stays the same, this edit applies in the session and does not create a document history step. The [timeline](../src/ui/timeline.ts) counts transitions by elapsed time with full precision. The label and the F1 reply show up to three digits after the point. The rate field shows the stored integer.

Changes to the bounds and loop in the panel keep the step; changing the rate through the FPS field replaces it. Undo and Redo restore the binding together with the timeline snapshot. After opening a VBOX the whole rate is available. If there is no explicit step in the session, reading `a_speed` picks the closest one by fps, the lower one on a tie, and prints the actual rate without changing the project. For example, for 48 fps the reply is `a_speed 31 · 48 fps`.

## Verification

```sh
node --test test/timeline-commands.test.js test/console*.test.js test/command-capture.test.js test/timeline-ops.test.js
node --test --test-concurrency=1 test/browser/timeline-commands.test.js test/browser/timeline.test.js test/browser/console-actions.test.js test/browser/console-extra.test.js
```

[Node](../test/timeline-commands.test.js) checks VBOX saving, all 32 steps, locks, linked models, a frame with a held shape, a late validation error, the absence of empty steps and preservation for repeat. [Chromium](../test/browser/timeline-commands.test.js) works with F1, the tree and timeline fields, key selection and the Undo/Redo buttons.

The local run passed completely. Node ran 33 tests, including 6 new ones. Chromium with SwiftShader ran 18 tests, including 3 new ones. In the browser, at `a_speed 0`, over 4100 ms of controlled clock the cursor moved from frame 0 to 7. Rounding before playback would have given frame 8. After changing the rate in the form to 30 fps, the console read step 30, and Undo returned the preview to 1.875 fps.
