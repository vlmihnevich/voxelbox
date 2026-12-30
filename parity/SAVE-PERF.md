# PERF-08. Saving large VBOX files

On a filled 256³ cube, the maximum interval between timer ticks during autosave dropped from 139.6 to 9.0 ms. The write itself, including completion of the IndexedDB transaction, took 97.9 ms. The snapshot corresponds to the button press. Edits made later remain in the editor with the unsaved changes mark.

## Measurements

December 29, 2026, Apple M5 Pro, macOS arm64, Chromium 153.0.8010.12, Playwright. The [scenario](../test/browser/file-save.bench.mjs) in one tab alternates a direct `encodeWorkspace` call and the new path with a snapshot and a one-off Worker. Each row shows the change from the original result to the new one. Time is in milliseconds. For each metric, the median of three repeats after one warm-up is taken. After each repeat both results are compared byte for byte.

| Operation | Size | VBOX bytes | Synchronous part | Maximum pause | Total time |
| --- | ---: | ---: | ---: | ---: | ---: |
| Encoding | 128³ | 2,798,762 | 17.0 → 0.5 | 17.0 → 5.0 | 17.0 → 23.2 |
| Autosave | 128³ | 2,798,762 | 16.9 → 0.4 | 17.5 → 4.8 | 18.3 → 22.4 |
| Encoding | 256³ | 22,372,183 | 137.2 → 1.8 | 137.2 → 4.6 | 137.2 → 86.1 |
| Autosave | 256³ | 22,372,183 | 134.5 → 1.7 | 139.6 → 9.0 | 145.7 → 97.9 |

The single-layer model is filled with index 1. The synchronous part ends when the Promise is returned. The pause is estimated by the longest interval of a timer with a 4 ms period, taking into account the start and end of the operation. For autosave, the count includes the regular `saveBackup` write up to completion of the transaction. Preparation time of the source scene, the 1250 ms timer wait, the file picker dialog, writing to disk and the library thumbnail are excluded. For a 128³ cube, starting the thread and transferring data increased the total autosave time by 4.1 ms.

## What happens when saving

- The [snapshot](../src/ui/document-save.ts) captures the model and view before the first wait. Metadata, palette and HDR are copied with `structuredClone`. Copy-on-write is used for each layer. The order of models and blocks is preserved, including in sparse layers. Linked objects refer to one model.
- The [volume check](../src/io/volume-budget.ts) accounts for independent layers and stamps before allocating buffers. The limits of 16,384 layers and 262,144 non-empty 8³ blocks are kept. A thread is used when any threshold is reached: 65,536 occupied cells, 1024 blocks, 256 layers, 1024 nodes or 256 KiB of HDR. Small documents are encoded immediately.
- Only two new tables of a non-empty layer go into the transfer list. The [shared exchange code](../src/io/document-transfer.ts) restores the models in the [worker](../src/io/save-worker.ts). Encoding is done by the same `encodeWorkspace`, including validation. The thread returns the finished byte array and terminates. If a Worker cannot be started, the original snapshot is suitable for synchronous writing.
- The [file menu](../src/ui/files.ts) invokes the file picker inside the gesture handler. Packing of large scenes starts after the choice. The editor does not open a file write stream until encoding succeeds. After a successful close, the name, file binding and saved history position are updated. Cancellation or error keeps the previous binding.
- Autosave gets a separate request and session identifier. After encoding completes, the editor checks both values before writing to recovery storage. A new request, a rollback to a clean state or a project change invalidates a stale response. The [library](../src/ui/projects.ts) writes the thumbnail, size and snapshot of one project version into a separate database. The input bytes of a ready VBOX are kept as is when copying.

## Check

```sh
node --test test/file-save.test.js test/document-worker.test.js test/arch05.test.js test/integrity.test.js
node --test --test-concurrency=1 test/browser/file-save.test.js test/browser/qa-project.test.js test/browser/projects.test.js test/browser/document-worker.test.js
npm run build
node --test test/browser/file-save.offline.mjs
node --test test/browser/file-save.bench.mjs
```

27 unit, 12 browser checks and a separate check of the offline HTML passed. The [unit tests](../test/file-save.test.js) cover grid8, xyzi, cells, held frames, linked models, stamps, hidden layers, HDR, history and Worker failure before and after transfer. [Chromium](../test/browser/file-save.test.js) delays the responses of a real module Worker and checks changing the document with the dialog open, cancellation, activation expiry, repeated writing, Undo and Redo, autosaves in reverse order, a session change and permanent deletion of a catalog entry. The system file picker and its errors are simulated, and the presence of an active gesture is checked via `navigator.userActivation.isActive`. The [offline run](../test/browser/file-save.offline.mjs) receives bytes from a Worker with a blob address in the HTML on disk with the network disabled and compares the loaded file.

## Limits

Copying metadata, preparing the blocks of one layer, passing the result to IndexedDB and building the thumbnail occupy the main thread. When packing, the editor yields control between layers after 4 ms of work. Large panoramas and scenes with tens of thousands of nodes may give longer pauses. During a write, the snapshot, transfer buffers and encoding result exist at the same time. VOX formats, image export and catalog work when importing third-party formats were not measured separately.
