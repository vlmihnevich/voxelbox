# CLI-07 · Pause, filter and frame export

[Ledger](INDEX.md) · [F1 console](COMMANDS.md) · [Session settings](../src/ui/capture-settings.ts) · [Export](../src/ui/sequence.ts)

Parameters are read with the `set name` command. Flags accept `0`, `1`, `on`, `off` and `^`. The settings apply to the open project until it is closed and do not go into the file or the edit history. They can be set before the first entry into render.

| Command | Result |
| --- | --- |
| `set pt_auto 0` | Stop accumulation. A change of camera or lighting updates the frame with a single sample. `set pt_auto 1` resumes the computation. The pause and restart buttons and `task stop` are synchronized with F1. |
| `set filter_auto 0` | Turn off automatic denoising in the preview, in photos and in a path-traced sequence. The strength of the built-in filter is kept. The switch is in "Effects". |
| `set pt_spin_frames 60` | From 1 to 3600 whole orbit frames. Default 36. |
| `set pt_spin_angle 180` | Rotation from 0 to 360°. For a full turn (the default) the last frame does not duplicate the first. |
| `set pt_spin_blur 0.25` | Fraction of the rotation per frame, from 0 to 1. Here 25% corresponds to a 90° shutter. Default 0. Blur is available in path tracing. |
| `set pt_anim_f0 6` and `set pt_anim_f1 12` | First and last frames, inclusive. The commands accept integers from 0 to 120. The Voxelbox form keeps the extended timeline up to 360. Until first changed, the bounds follow the timeline. |

## Example

```text
set pt_spin_frames 24 | set pt_spin_angle 180 | set pt_spin_blur 0.5
task spin
set pt_anim_f0 80 | set pt_anim_f1 90
task anim
```

Each task opens a confirmation form. A successful export remembers the corrected values of the visible parameters. On cancel the previous values remain. Both bounds can be moved in any order within one line. If the start ends up later than the end, or any command is invalid, the whole line is rejected before the parameters are published.

Both automatic modes are on initially. With the auto filter on, render uses the selected denoiser. OIDN on WebGPU has to be enabled explicitly with the checkbox or the `denoise exec intel_oidn` command. The auto filter does not request the OIDN model by itself. With automation off, `denoise exec` or "After" apply the filter to the current view, and `denoise save` requests a processed PNG. Changing the camera angle starts a new computation with the original automation mode.

## Comparison and checks

Names and ranges were checked against `config/ui/upper.ui` and `config/ui/r_image.ui` of MagicaVoxel 0.99.7.2 Win64. The coordinator checked in the original that 0.25 is displayed as 25%. Out of range, Voxelbox rejects the command with a hint, whereas the original clamps the value. Visual identity of the blur and the filter with the original was not measured.

- `node --test test/command-capture.test.js` checks reading and bounds, project isolation, redo preservation and rollback of erroneous lines.
- `node --test test/browser/command-capture.test.js` checks pause, resume, a real ZIP with and without blur, the difference between PNG and photo in the two filter states and the absence of OIDN requests.
- `VOXELBOX_METAL=1 node --test --test-concurrency=1 test/browser/command-capture.test.js test/oidn-metal.mjs` additionally checks real WebGPU, OIDN on pause and completion, a single read of the weights and saving unprocessed frames with the auto filter off.

The final run on December 29, 2026 passed 38 Node checks for the console and render, 5 Chromium scenarios with SwiftShader and 5 with Metal. The check on an Apple M5 Pro included comparing OIDN with a reference at 256 samples per pixel. The RMS RGB error dropped from 11.90 to 3.64. On the source frame and the photo after filtering, the per-channel difference did not exceed 3 out of 255. The built-in filter and OIDN scenarios were checked in separate tabs. In the original combined scenario Chromium did not deliver the eleventh download in a row.
