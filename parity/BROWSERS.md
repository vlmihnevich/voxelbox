# QA-04 · Browser check

Run of December 28, 2026 on macOS 27.0.1, Apple M1, Node.js 26.3.1, Playwright 1.66.1. All browsers ran headless with temporary profiles. The local editor at `http://127.0.0.1:4187/` was checked at 1280 × 800.

| Engine and Playwright build | WebGL 2 | Stroke, layers and mode transitions | Recovery of the working and render canvas | PNG 192 × 128 |
|---|---|---|---|---|
| WebKit 27.2, 2359 | Yes | Passed | Passed | Passed |
| Firefox 162.0.1, 1589, ANGLE Metal | Yes | Passed | Passed | Passed |
| Chromium 153.0.8010.12, 1243, SwiftShader | Yes | Passed | Passed | Passed |

## What the [three-engine test](../test/browserqa.mjs) checks

1. Create an empty project, turn on the top view, add a layer and draw a continuous line. One stroke gives 19 voxels, undo returns zero and redo restores 19. A click on a locked layer leaves 19.
2. Unlock, forcibly lose and restore the context of the working canvas via `WEBGL_lose_context`. The next click gives 20 voxels. Go to "World" and back. Check for the absence of GL errors and requests for modules from `src/render/`.
3. Enter "Render", turn off the floor, choose a transparent background, wait for two samples and download a PNG. Lose and restore the separate render context. Repeat saving right after accumulation ends. In each engine, equality of the decoded RGBA channels before and after recovery is checked. Both frames contain 24,382 fully transparent and 176 fully opaque pixels, plus 18 with intermediate alpha.
4. Return to "Model". The path tracing canvas is hidden, the next click gives 21 voxels. No errors in the console.

In an early run, after render recovery the PNG button restarted accumulation and saved the first sample with 183 opaque pixels. On the first edit after recovery of the working canvas, WebKit also reported deletion of buffers of the old context. After fixes in [Progressive](../src/render/progressive.ts) and [Viewport](../src/view/viewport.ts), both scenarios passed again.

## [Touch controls](../test/browser/touch.test.js)

Chromium, emulation of a mobile screen with DPR 2. The test sends touches to the browser via Playwright and CDP `Input.dispatchTouchEvent`. At 390 × 844, a single tap adds a voxel. Moving a finger rotates the camera without writing to history. In "Draw with your finger" mode, an interrupted stroke leaves no trace, and a completed stroke of 19 voxels is undone in one action. A second finger cancels a started stroke. After spreading the fingers, the same path on screen draws fewer voxels, and the page zoom stays at one.

At 320 × 640, 740 × 390 and 390 × 844, choosing color No. 37, adding a layer, undo and returning to the brush were checked. When switching panels, the working canvas keeps its size and position, and the page needs no scrolling. This is Chromium emulation. Physical devices, mobile versions of Safari and Firefox, mobile GPU performance and recovery after a driver crash were not checked.

## Repeating

For the engine test, run `npm run dev` if the local server is not yet running. The touch test uses its own temporary server of the project's standard browser harness. With the standard Playwright builds installed, the following commands are enough.

```sh
VOXELBOX_ENGINES=webkit,chromium,firefox node --test test/browserqa.mjs
node --test test/browser/touch.test.js
```

For this run, WebKit and Chromium were taken from the local cache. The old Firefox 155.0 build from the cache did not pass page initialization with the current Playwright, so Firefox 162.0.1 was checked. The Playwright installer placed it and the auxiliary FFmpeg in the temporary directory `/private/tmp/voxelbox-qa04-playwright`. The path to Chromium is picked by the [shared launcher](../test/browser/launch.js). The exact commands for this environment are given below.

```sh
PLAYWRIGHT_BROWSERS_PATH=/private/tmp/voxelbox-qa04-playwright node node_modules/playwright/cli.js install firefox
VOXELBOX_ENGINES=webkit,chromium,firefox \
PLAYWRIGHT_WEBKIT_EXECUTABLE_PATH="$HOME/Library/Caches/ms-playwright/webkit-2359/pw_run.sh" \
PLAYWRIGHT_FIREFOX_EXECUTABLE_PATH=/private/tmp/voxelbox-qa04-playwright/firefox-1589/firefox/Nightly.app/Contents/MacOS/firefox \
node --test test/browserqa.mjs
```
