# RT-11 · Local Open Image Denoise denoising

## How to check

Open render with the F2 key. On the "Frame" tab choose "Full render" or "Clay" and set 3 samples. In "Effects" enable "OIDN denoising". After computation or on pause, wait for the OIDN mark next to the frame state. Compare the source image and the result with the "Before", "After" and "Compare" buttons. Exposure, output gamma and bloom are applied to the same accumulated frame. When the gamma of the MagicaVoxel input profile changes, the tracer recalculates the materials.

PNG saves the source frame in "Before" mode. In the other modes it waits for the filtering result and saves the whole processed frame without the divider. "Take a photo" and animation frame tracing also use the selected algorithm. While the camera moves and during accumulation, the previous fast filter works with its own settings. Individual technical channels ignore OIDN.

Clear the checkbox to return to the previous settings without recalculating lighting. F2 stops the work and releases the model. When returning to render, the current session's choice is kept. The OIDN setting is not written to the project or the edit history. If WebGPU or HDR in WebGL 2 is unavailable, the application shows a hint, clears the checkbox and leaves the previous frame available for saving.

## Data and limits

- [Progressive](../src/render/progressive.ts) starts the dynamic import of [oidn.ts](../src/render/oidn.ts) only on explicit choice. The file [rt_hdr_alb_nrm.tza](../src/render/rt_hdr_alb_nrm.tza) is stored locally. Its SHA-256 is `e586ef2ff48d7fbb7611986405220ed8fc5c13ca79bfc40be4dc742fbf959e1a`. The weights have an [Apache 2.0 license](../scripts/licenses/oidn-weights.txt). The oidn-webgpu 0.7.1 package with an MIT license is used. Frames stay on the device.
- [PathGPU](../src/render/gpu.ts) stores the RGBA32F average in two alternating buffers. The filter reads the last fully ready buffer, removes the alpha premultiplication and passes linear brightness before developing to the network. An additional [shader](../src/render/shaders.ts) pass uses the same camera, shutter, geometry and colors. Albedo and normals are averaged over at most four primary rays and passed in RGBA8. Normals are mapped from the range [−1, 1] to [0, 1].
- The result goes into a separate RGBA16F texture after all parts of the frame are processed. Alpha is always taken from the source accumulation. The comparison divider is drawn for viewing only. The next sample releases the result and continues the previous accumulation.
- Processing runs in parts of up to 768 × 768 pixels with a 96-pixel margin and a common HDR scale. In [photo](../src/render/photo.ts) the working part is up to 576 × 384. The pooling grid is aligned to 16 pixels. This limits the size of temporary arrays and keeps row-by-row PNG writing.
- The abort controller interrupts fetching the weights and the denoise call. A started WebGPU compilation may finish after cancellation. A stale task does not publish an image. A failure during shooting aborts the export so that different algorithms are not mixed in one file.

## Reproduction

```sh
node --test test/oidn-metal.mjs
node --test --test-concurrency=1 test/browser/oidn.test.js test/browser/render*.test.js test/browser/native-light.test.js
node --test test/render*.test.js test/editor-architecture.test.js test/sequence.test.js
```

The [hardware check](../test/oidn-metal.mjs) launches Chromium via Playwright with hardware=true. It requires hardware WebGPU and WebGL 2 and is run separately. The [missing WebGPU check](../test/browser/oidn.test.js) is part of the common suite and additionally checks lazy loading, PNG availability and undo history.

### Measurements on Apple M5 Pro, Chromium, ANGLE Metal

On a scene with three colored steps, soft shadows and indirect lighting the frame size is 196 × 137. The reference continues accumulation from the same 3 up to 256 samples per pixel. RMSE is measured over all RGB channels after developing on a 0–255 scale. A lower value means a smaller deviation from the reference.

| Frame | RMSE |
|---|---:|
| 3 samples without filter | 11.9008 |
| 3 samples with OIDN | 3.6412 |

On this scene the error dropped by 69.4%. The "Before" position returned the original RGB values with no differences. The transparent variant preserved all of the alpha, including 157 pixels with partial coverage. Changing the exposure of the processed image kept access to HDR.

In the interface an 811 × 403 frame was checked. The PNGs saved in "After" and "Compare" modes matched. The first of the two PNGs in the ZIP matched the single PNG. For a photo made of several fragments, the mean absolute difference of the RGBA channels from the PNG was 0.019 out of 255, maximum 3. The result of filtering on parts of different sizes may differ slightly because of GPU rounding.

An additional run checked cancelling the weight fetch with F2, launching after returning, pause and continuation of accumulation, exclusion of the normals channel and "Clay" mode on Marching Cubes. In a separate Chromium context with the network disabled, the local file `out/Voxelbox.html` was opened. The "Lighthouse" scene reached "Done · OIDN" at 164 × 109 and three samples. The file "Lighthouse.png" was received. There were no HTTP or HTTPS requests and no unhandled page exceptions.
