# Render panel · ARCH-04

The [editor](../src/app.ts) loads [renderPanel](../src/ui/render.ts) on first entry into the mode. The instance ties together the camera, the current session, the form and [Progressive](../src/render/progressive.ts). To call it outside the editor, your own canvas and panel root are needed. The scene inspector [render-layers](../src/ui/render-layers.ts) is loaded separately and does not depend on path tracing.

- The [form](../src/ui/render-form.ts) displays state and binds actions. [Fields](../src/ui/render-fields.ts), [tabs](../src/ui/render-settings.ts) and [presets](../src/ui/render-presets.ts) do not access the session or GPU. The [material](../src/ui/render-material.ts) and image parameters are updated from separate data sets. Dragging the light leaves the sample grid in place. Moving the materials block between columns keeps the elements themselves and their handlers.
- [Light](../src/ui/render-lighting.ts) creates the sky and panorama fields once each. The [sphere](../src/ui/sun-direction.ts) and the GPU use the shared `sunVector` function from [scene.ts](../src/render/scene.ts). Sphere normals are computed on creation. Its drawing is triggered when angles or color change. Moving sets both draft coordinates at once. Releasing writes one command, interruption discards the draft.
- The scroll area is below the computation panel. A tab remembers its offset only within the current window. The [action menu](../src/ui/action-menu.ts) opens a [Radix Menu](../src/ui/shadcn/action-menu.tsx) through the same on-demand module as the editor's top bar. Closing the menu removes the handlers. The state of sections and tabs is not part of the project.
- [Edits](../src/ui/render-state.ts) keep a draft for the current palette and index. The `change` event writes one shared command with `chunks: []` when data changes. Changing the index or project, or leaving the mode, removes the preview. Both the swatch and the path tracer get the temporary palette from `draw(palette)`.
- [HDR](../src/ui/render-environment.ts) passes the source bytes to the document. The decoded image is held by Progressive. Before applying a read result, the request generation, project palette and original panorama are checked.
- [Point picking](../src/ui/render-picking.ts) serves `pick`, `cellAt` and `focus`. [Export](../src/ui/render-export.ts) distinguishes a snapshot of the current frame, batch capture and photo shooting. The photo computation code is loaded when shooting starts.

`stop()` interrupts accumulation, capture and photo, discards the draft and invalidates pending HDR reads. `draw()` resumes work. `dispose()` additionally removes global handlers, releases GPU resources and clears the root.

## Checking

From the project root, run `npm test`, then `node --test --test-concurrency=1 test/browser/{render,render-environment,render-panel,color-preview,layout,qa-world,window}.test.js`. The [state test](../test/render-state.test.js) simulates undo and a late HDR read without a DOM. The [standalone panel](../test/browser/render-panel.test.js) checks on-demand loading, stopping when a photo is opened and repeated PNG capture.
