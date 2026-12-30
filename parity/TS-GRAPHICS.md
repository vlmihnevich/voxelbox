# TS-05. Raster and path tracing

The raster view reads the model and shared project resources. Visible copies use shared geometry. The render receives a separate snapshot of camera, volume and materials. Undoing an HDR keeps the source bytes in history. Interrupting a photo and resetting a filter release temporary resources. Loading OIDN on demand is kept.

## Before and after comparison of the port

While the neighboring source JS files were still present, a local server served JS and TS in turn to two Chromium pages with SwiftShader. The environment `VOXELBOX_JS=1` was set for JS, `VOXELBOX_JS=0` for TS. The same camera looked at a 19 × 18 × 16 model. For x from 1 to 17 and y from 1 to 16, the height is 16 when x < 8 and 10 otherwise. The cell index is 1 + (x + y + z) % 5. The second material is glass with transmission 0.65 and IOR 1.42, the fourth is metal with metalness 0.85 and roughness 0.17.

The frame is 105 × 80, in the raster view the paint brush is active with hover at (2, 1, 1). For each of the six shapes, two path-tracing passes with depth two and sparse packing were run. After the frame was displayed, RGBA8 was read through `gl.readPixels`, then the RGB channels were compared separately.

| Frames | RGB channels checked | Differences | Maximum per channel |
| --- | ---: | ---: | ---: |
| Raster view | 25,200 | 0 | 0 |
| cube, sphere, brick, cylinder, marching, clay | 151,200 | 0 | 0 |

The check was chosen to compare versions on one device. It does not assess differences between drivers. The OIDN denoising software on Metal was not part of this run.

## Checks

- `node scripts/check-types.mjs view/ render/` — 1,980 declarations with no findings. The `npm run typecheck` diagnostics contain no errors from these two directories.
- `node --import ./scripts/ts-register.mjs --test test/{graphics,surface,workplane,face-drag,face-perf-solid,projects,world-drag,render,render-environment,render-profile,render-sparse,render-state}.test.js` — 55 of 55. Gestures, thumbnails, tile boundaries, undo, change filtering, HDR and lenses are covered.
- `node --test --test-concurrency=1 test/browser/{graphics,render,render-sparse,large-world}.test.js` — 13 of 13. Passed checks of lazy loading, stopping accumulation, WebGL loss and restoration, transparent PNG, tiled photo and large worlds.
- SHA-256 of the JSON of `render/shaders` exports is the same for JS and TS. The value is `44baf766e1b97b996d0433868d1f74eb354e3c27d88cf596e2e1c728caaee292`.

The command `node --expose-gc --import ./scripts/ts-register.mjs test/graphics.bench.mjs sparse128 world` measures CPU preparation, without display latency. After 8 warm-up events, 128 measurements each were taken, Apple M5 Pro, Node 26.3.1.

| Scene | Hover p95, ms | Rotation p95, ms | Color change p95, ms | Shape change p95, ms |
| --- | ---: | ---: | ---: | ---: |
| sparse128 | 0.0713 | 0.0090 | 0.0981 | 0.0941 |
| world | 0.1788 | 0.0309 | 0.2173 | 0.1974 |

## TS-10. Render panels

The form and export use types of settings, progress and HDR data. A history step is created only when changes are confirmed. The draft belongs to the palette and the selected index. Capture settings are stored separately by session owner.

- `node scripts/check-types.mjs ui/render ui/material-scope ui/capture-settings ui/color-strip` — 656 declarations with no findings.
- `node --import ./scripts/ts-register.mjs --test test/{colors,command-capture,render-state,render-profile,render-environment,console-extra,console-actions}.test.js` — 36 of 36.
- `node --test --test-concurrency=1 test/browser/{render-panel,render-profile,render-environment,command-capture,material-layout}.test.js` — 8 of 8. Including canceling and restarting a photo, auto-applying the filter, local HDR with saving to VBOX, comparing console and inspector after undo.

## TS-13. Palette

The editor keeps the selection and the temporary palette separately. The gesture and cancel act on visible changes, confirmation passes one command to history. Import rechecks the current session and revision. Palette export for an OBJ texture accepts an object with a `palette` field.

- `node scripts/check-types.mjs ui/palette ui/quick-colors ui/color-adjust` — 409 declarations with no findings.
- `node --import ./scripts/ts-register.mjs --test test/colors.test.js test/mesh-profile.test.js` — 9 passed, 2 external Win64 references skipped by the test set.
- `node --test --test-concurrency=1 test/browser/{palette,palette-notes,color-preview,scene-recolor,export-profiles}.test.js` — 14 of 14. Checked: gesture cancel, group materials, gradients, notes, temporary coloring and OBJ texture export.

## TS-14. Catalog and animation

Library and autosave records are distinguished by the presence of bytes. Thumbnails are linked to the DOM through a WeakMap. Motion and model keys, range bounds and dragging on the timeline have separate types. On export, the original mode, frame and camera are remembered.

- `node scripts/check-types.mjs ui/projects ui/sequence ui/timeline` — 620 declarations with no findings.
- `node --import ./scripts/ts-register.mjs --test test/{project,projects,animation-keys,animation-rate,timeline-commands,timeline-ops,sequence}.test.js` — 29 of 29.
- `node --test --test-concurrency=1 test/browser/{timeline,timeline-commands,animation-keys,animation-rate}.test.js` — 12 of 12. Checked: canceling a draft, fractional speed, group edits, keys, import of sheets and VOX sequences.
- The first check of simultaneous writes from two tabs found an incompatibility in IndexedDB validation. A record without `size` and `models` was previously considered valid. In `src/io/catalog.ts`, checking these fields only when present was restored. In the panel, such projects keep the name, file size and date.
- After the fix, a rerun of `node --test --test-concurrency=1 test/browser/{projects,qa-project,scene}.test.js` passed 10 of 10. Including recovery after a failed IndexedDB write, a stale tab, keeping changes on cancel, ZIP and PNG frame sheet.

## Summary of migration checks

3,673 declarations were checked in all four groups. 57 different Chromium browser scenarios with SwiftShader passed. The numbers of module checks of the individual groups overlap. The runs with `ts-register.mjs` belong to the stage when TS and JS coexisted. Final acceptance after removing JS is carried out by QA.

## TS-19. Check of strict optional fields

After moving to explicit TS imports, `exactOptionalPropertyTypes`, `noUnusedLocals` and `noUnusedParameters` were enabled. Type predicates are used for Three.js geometry and instances, the tile cache creates typed collections, concrete material parameters are bound to the shader. The internal state of frame capture and OIDN allows explicit reset. When focus lock is released, the former depth is replaced with the schema value and removed during normalization.

- `npm run typecheck` passed. Separately, `node scripts/check-types.mjs view/ render/ ui/render ui/material-scope ui/capture-settings ui/color-strip ui/palette ui/quick-colors ui/color-adjust ui/projects ui/sequence ui/timeline` checked 3,683 declarations and 15,070 expressions with no findings.
- `node --import ./scripts/ts-register.mjs --test test/{graphics,surface,workplane,face-drag,face-perf-solid,projects,world-drag,render,render-environment,render-profile,render-sparse,render-state,colors,command-capture,console-extra,console-actions,project,animation-keys,animation-rate,timeline-commands,timeline-ops,sequence}.test.js` — 105 of 105.
- An additional check in Node confirmed releasing focus lock with undo and redo, canceling capture with and without a signal, the absence of optional progress fields before GPU initialization, a single-level atlas and palette application in the two Three.js shader variants.
- These checks were run without launching a browser. The Chromium results in the previous sections refer to an earlier build.
