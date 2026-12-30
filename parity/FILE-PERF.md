# Opening large VOX and VBOX files · PERF-04

[Log](INDEX.md) · [Architecture](ARCHITECTURE.md) · [VOX exchange](VOX.md)

When opening a dense 256³ model in Chromium, the interval between timer calls on the main thread dropped from 633.3 to 7.7 ms for VOX and from 303.8 to 8.2 ms for VBOX. This makes it possible to use the editor and to cancel reading. The time until the model is ready depends on the format. For VBOX it grew by 15.7 ms in this run.

## Scope of the change

- [Opening a file](../src/ui/files.ts), dropping a single file, restoring from the autosave copy and [opening a library entry](../src/ui/projects.ts) use a [common loader](../src/ui/document-open.ts). For input smaller than 512 KiB the direct codec call is kept. The threshold is chosen by file length, so a very sparse 256³ model may also take the fast path. Batch adding to the catalog, copying within the catalog, sequence import and export were not changed here.
- For input of 512 KiB and more, a one-off [module Worker](../src/io/document-worker.ts) reads an immutable `File` or receives a separate copy of the bytes from IndexedDB. The signature distinguishes MagicaVoxel from SLAB6 with the same extension. [Data preparation](../src/io/document-transfer.ts) uses the regular codecs and preserves VOX warnings, the VBOX view, model and stamp documents, layers, keys, materials, notes and HDR. References to one model remain references to one document.
- The message transfers the buffers of the palette, HDR, chunk keys and cell indices. On the main thread [VoxelVolume](../src/model/volume.ts) checks bounds, duplicates and occupancy, and copies each 8³ chunk into its own array. This lets history retain only specific chunks. There is no repeated JSON or XYZI parsing and no `set` call for every voxel. When restoring large layers, every 1024 chunks, as well as between layers, a 5 ms time budget is checked. After it is exhausted, the continuation is put into the browser's background queue; in the absence of `scheduler.postTask` a timer is used.
- The indicator shows the name and reading stage without a modal window. The "Cancel" button and Esc interrupt processing. On completion or failure the worker is closed. Before replacement, the original project, its revision, history position, active stroke and open dialog are checked. An edit followed by Undo also makes the response stale. The library re-checks the entry revision in a transaction before replacing. The VOX warning and the prompt about saving current work behave as before.
- The [camera](../src/view/camera.ts) and [editor operations](../src/editor/region.ts) use a common bounds calculation. A fully filled volume sets the box at once. Full chunks are counted by their corners, inner ones are skipped, and in the rest the occupied cells are checked. In Chromium, finding the bounds of a solid 256³ took 94.5 ms for the camera and 92.8 ms for the editor. Now both results are below 0.1 ms by the median of five queries after warm-up.

## Parsing and restoring

December 28, 2026, Apple M5 Pro, macOS arm64, Chromium 153.0.8010.12. The [benchmark](../test/browser/document-worker.test.js) alternates the original synchronous method and opening through a Worker on one `File` in one tab. The input is created by the regular codecs from a single-layer cube filled with index 1. The number of restored cells was checked. Time is counted from the start of reading to the creation of `Project`, without input preparation, scene replacement and drawing. Each cell is the median of three repetitions after one warm-up. The pause is measured as the longest interval of a timer with a 4 ms period, including the start and end of the operation. It is an estimate of event loop responsiveness.

| Model     | Input size, bytes | Synchronous, ms | Worker, ms | Synchronous pause, ms | Pause with Worker, ms |
| --------- | ----------------: | --------------: | ---------: | --------------------: | --------------------: |
| 128³ VOX  |         8,390,040 |            79.6 |       74.8 |                  79.6 |                   5.1 |
| 128³ VBOX |         2,798,762 |            46.9 |       56.5 |                  46.9 |                   5.1 |
| 256³ VOX  |        67,110,297 |           633.3 |      523.8 |                 633.3 |                   7.7 |
| 256³ VBOX |        22,372,183 |           303.8 |      319.5 |                 303.8 |                   8.2 |

In another run the pauses with a Worker at 256³ were 8.7 and 10.1 ms. Time depends on machine load, memory allocation and the browser scheduler.

## Opening in the editor

A separate check used the [Chromium launch](../test/browser/launch.js) with hardware WebGL through ANGLE Metal, a 1366 × 768 window, an 861 × 692 canvas. The same cube was passed through `DataTransfer` into `#input`. The same timer ran from the `change` event until the project name changed in the DOM. After the name updated, the central WebGL pixel was read in the next frame. All repetitions gave RGBA 46, 83, 179, 255. The time to pixel includes waiting for the frame and GPU synchronization. The system file picker dialog and monitor latency are excluded.

| Model     | Until name change, ms | Pause until name change, ms | Until pixel read, ms |
| --------- | --------------------: | --------------------------: | -------------------: |
| 128³ VOX  |                  82.8 |                         5.8 |                 90.2 |
| 128³ VBOX |                  58.6 |                         6.2 |                 76.0 |
| 256³ VOX  |                 523.7 |                         9.7 |                543.3 |
| 256³ VBOX |                 321.3 |                        14.2 |                343.0 |

A solid cube is convenient for checking a large number of indices. The first drawing of checkerboard or multilayer scenes and of projects with many objects may take longer. Creating `Project`, binding resources, layer composition and geometry preparation remain on the main thread.

## Memory

Each non-empty chunk takes 512 bytes of indices and 2 bytes of key. For one dense 256³ layer and the palette, 16,843,776 bytes are transferred. An isolated check in Node.js 26.3.1 with `--expose-gc` compared `heapUsed + arrayBuffers` after garbage collection with the initial state, when the file bytes are already in memory. It used `prepareDocument`, `structuredClone` with a transfer list, `restoreDocument` and creation of `Project`.

| Cube | Transfer buffers, MiB | At the last assembly checkpoint, MiB | After assembly, MiB |
| ---- | --------------------: | -----------------------------------: | ------------------: |
| 128³ |                  2.01 |                            4.42–4.53 |           3.18–3.28 |
| 256³ |                 16.06 |                          40.47–40.48 |               25.16 |

During assembly the received array and the ready chunks exist at the same time. The measurement before the last 1024 chunks shows the cost of holding them together. The tab's peak memory additionally depends on the previous scene, temporary JSON strings, the input file, the worker thread, HDR, history and the GPU.

As when adding a scene, the large file handler allows up to 262,144 non-empty chunks and 16,384 local layers including stamps. That is 128 MiB of indices alone in the extreme case. The check is performed after each decoded layer. The file size by itself does not limit the memory needed to parse it.

## How to check

```sh
npm test
node --test --test-concurrency=1 test/browser/document-worker.test.js test/browser/projects.test.js test/browser/qa-project.test.js test/browser/editing.test.js
VOXELBOX_FILE_BENCH=1 node --test --test-name-pattern='dense file benchmark' test/browser/document-worker.test.js
```

Locally 230 unit and 17 browser checks passed. The [transfer tests](../test/document-worker.test.js) check buffer independence, writing and Undo/Redo after opening, sparse edge chunks of 256³, corrupted data, VBOX v1 and v2, VOX warnings and interruption of restoring. Browser scenarios simulate a failure to start the Worker, delay the response of a real worker, change the source project, cancel opening, reuse the autosave copy and check a catalog revision conflict. The placement of the panel with a long name on a 320 × 640 screen was checked separately.
