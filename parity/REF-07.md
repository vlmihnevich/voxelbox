# REF-07 · Checking the render tolerance on different materials

**Initial check before the fixes.** [Current values and details of the fix](GAP-13.md). The PNG links and the offline viewer open the updated results. The original set can be restored from commit `1f3d17f`.

[Open the three glasses](../out/Comparison.html#glazing256) · [Matte scene](../out/Comparison.html#flat) · [Mixed materials](../out/Comparison.html#optics) · [Task list](GAPS.md)

**On seven of the nine pairs the mean deviation is below 5%.** On the scene with three blocks of colored glass the deviation is **8.39%** at 64 samples and **8.09%** at 256. Both excesses belong to the same geometry with the same materials. GAP-13 is open.

## What was compared

December 29, 2026, Voxelbox `34731ab` in Chromium with Metal and [MagicaVoxel 0.99.7.2 Win64](https://github.com/ephtracy/ephtracy.github.io/releases/tag/0.99.7) in an isolated Wine with Mesa llvmpipe. For the two Harbor camera angles the already captured [control pairs](NATIVE.md) were used, and the metrics were recalculated. For the remaining seven pairs, 14 new PNGs were captured.

Within each pair the camera angle, the 960×800 size, the geometry and the palette are identical. All results were taken after accumulation, without external correction or denoising. In the original application the 6 key was used, in Voxelbox the standard PNG save in render mode. The raster working view is not part of this comparison.

For each pair the mean of the absolute differences of all R, G and B values in the source PNGs is computed. The result is divided by 255 and converted to percent. A 5% tolerance means no more than 12.75 levels per channel on average over the frame. Individual pixels may have a higher error. For the 95th percentile, the absolute differences of the three channels are first averaged within each pixel.

| Frame | Samples | Mean, 0–255 | 95th percentile | Deviation | Open scene |
|---|---:|---:|---:|---:|---|
| [Harbor, orthographic](../out/Comparison.html#ortho) | 64 | 1.812 | 8.00 | 0.71% | [VOX](../out/Harbor-Resaved.vox) |
| [Harbor, perspective 26°](../out/Comparison.html#perspective) | 64 | 1.661 | 7.33 | 0.65% | [VOX](../out/Harbor-Resaved.vox) |
| [All three matte](../out/Comparison.html#flat) | 64 | 2.335 | 7.67 | 0.92% | [VOX](../out/FlatSaved.vox) |
| [Metal on the left](../out/Comparison.html#metal) | 64 | 4.368 | 18.33 | 1.71% | [VOX](../out/MetalSaved.vox) |
| [Glass in the center](../out/Comparison.html#glass) | 64 | 8.368 | 50.00 | 3.28% | [VOX](../out/GlassSaved.vox) |
| [Emission on the right](../out/Comparison.html#emit) | 64 | 6.857 | 25.67 | 2.69% | [VOX](../out/EmitSaved.vox) |
| [Metal, glass, emission](../out/Comparison.html#optics) | 64 | 11.662 | 34.00 | 4.57% | [VOX](../out/OpticsSaved.vox) |
| [Three glasses](../out/Comparison.html#glazing) | 64 | 21.383 | 94.00 | **8.39%** | [VOX](../out/GlazingSaved.vox) |
| [Three glasses, repeat](../out/Comparison.html#glazing256) | 256 | 20.619 | 91.67 | **8.09%** | [same VOX](../out/GlazingSaved.vox) |

## What the additional scene shows

The six variants have the same 8,928 occupied cells, indices and palette in a 48×32×22 grid. Three chamfered blocks stand on a checkered floor. Behind them is a striped wall. The placement and contrast of the stripes help to see refraction and the tinting of transmitted light. The camera is orthographic, center (0,0,8), vertical extent 33 cells. The metal block has roughness 0.18. For glass, IOR 1.52, density 0.08 and zero roughness were chosen. The lamp has energy 3.

First the matte scene and the scene with all three materials were captured. Then properties were changed for only one block at a time. The largest deviation among these three checks came from glass. For the next check, all three blocks were assigned glass while keeping different colors. The mean channel value in Voxelbox exceeds the original by 20.11 levels at 64 samples and by 19.96 at 256. The files can be opened directly: [original 256](../out/Glazing256-MagicaVoxel.png) and [Voxelbox 256](../out/Glazing256-Voxelbox.png).

The change from 64 to 256 samples within one engine is 1.36% in the original and 0.96% in Voxelbox. Between the engines at 256 samples it is still 8.09%. Computational noise by itself does not explain the discrepancy. To isolate the cause, plates of different thickness are needed, with separate control of absorption, refraction, direct light and material parameters after reading VOX. No conclusion about a specific formula of the original editor can be drawn from these frames.

## Reproduction

The [experiment code](../test/reference/paired-light.mjs) generates the variants and takes the control screenshots. To recalculate without launching the editors, Node.js, the project dependencies and FFmpeg are enough.

```sh
node test/reference/paired-light.mjs measure out
```

For a new capture on the [rig](NATIVE.md), prepare the MVZIP variable, the Docker image, the local examples and Chromium with hardware WebGL2. Before running `native`, check that the original 1200×600 window is open with a visible console line. The default position on Xvfb is (4,23). A new directory is used for saving. The script waits for the accumulation indicator to fill completely and stops with an error if progress is unavailable.

```sh
d=$(mktemp -d)
probe=test/reference/paired-light.mjs
box=test/reference/box.mjs
export VOXELBOX_REFERENCE_SLOT=world
node "$probe" fixtures "$d"
node "$box" start "$MVZIP"
node "$box" put "$d/Flat.vox" Flat.vox
node "$box" open Flat
node "$box" status
node "$probe" native "$d"
node "$probe" native "$d" Glazing256
node "$box" stop
unset VOXELBOX_REFERENCE_SLOT
node "$probe" web "$d"
node "$probe" web "$d" Glazing256
node "$probe" measure "$d" Flat Metal Glass Emit Optics Glazing Glazing256
```

To recapture only the Voxelbox side in a new directory, the corresponding `*Saved.vox` files from `out` are needed. In the very first pair of samples and the mixed variant, progress was checked from screenshots by hand; the additionally checked variants and the 256 repeat are automated. All six inputs for the second editor were saved by MagicaVoxel itself.
