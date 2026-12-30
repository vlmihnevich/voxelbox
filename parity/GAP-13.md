# GAP-13 · Glass in the path tracer

[Compare the three glass blocks](../out/Comparison.html#glazing) · [Repeat at 256 samples](../out/Comparison.html#glazing256) · [Initial check](REF-07.md) · [Repeat measurement](verification.zip)

For three glass objects on the same scene, the mean absolute difference fell **from 8.39% to 2.51%** at 64 samples and **from 8.09% to 1.67%** at 256. Light absorption and the reading of scene parameters were changed. The images were shot again in Chromium with Metal. The control PNGs from MagicaVoxel 0.99.7.2 Win64 stayed the same.

## Why the brightness differed

In a row of eight plates, the thickness is in turn 0, 1, 2, 4, 6, 8, 12 and 16 voxels. Colors run from black to white, including gray and two colored swatches. White uniform environment, sunlight and floor off. A straight orthographic camera excludes a change of angle. Samples were shot at gamma 1 and 2.2, and separately at a refractive index of 1.52.

At gamma 1 on the gray swatch #808080 and density 0.08, the original gives the row **204, 193, 183, 164, 147, 131, 105, 84**. The measured values correspond to transmission of the linear color raised to the power of the optical thickness. For a black channel at positive thickness, transmission is zero. At zero density, color does not attenuate the ray. The computation is used [on the direct path to the source](../src/render/light.ts) and [inside the material](../src/render/shaders.ts). Fog and scattering remain separate models.

With a unit refractive index, the native file contains neither `_ri` nor `_ior`. The previous code substituted 1.5. In the source application, TR-Shadow is also off for the control scene. The flag is not written by a regular Save As. When [importing a native scene](../src/model/materials.ts), the measured state is used, and Voxelbox's own export keeps the choice via `_vb_tr`. The setting is available in "Light → Disk and shadows". The new setting is not forced on already saved VBOX projects.

After the absorption fix alone, 5.51% remained at 64 samples. For verification, the shadow transmission mode was changed separately. After reconciling the import, a repeat render of the source files, now without manual changes, gave the following values.

| Scene | Before | Now |
|---|---:|---:|
| [Bay, orthographic](../out/Comparison.html#ortho) | 0.71% | 0.71% |
| [Bay, perspective](../out/Comparison.html#perspective) | 0.65% | 0.65% |
| [Matte material](../out/Comparison.html#flat) | 0.92% | 0.92% |
| [Metal](../out/Comparison.html#metal) | 1.71% | 1.71% |
| [Glass in the center](../out/Comparison.html#glass) | 3.28% | 1.53% |
| [Glow](../out/Comparison.html#emit) | 2.69% | 2.69% |
| [Mixed materials](../out/Comparison.html#optics) | 4.57% | 4.03% |
| [Three glass blocks, 64](../out/Comparison.html#glazing) | 8.39% | 2.51% |
| [Three glass blocks, 256](../out/Comparison.html#glazing256) | 8.09% | 1.67% |

The 5% tolerance refers to the mean absolute difference of the three RGB channels over the whole frame, divided by 255. Individual pixels differ more. The result describes only the measured scenes. The view in editing mode remains raster.

## Reproduction

```sh
node test/reference/paired-light.mjs measure out
node --test test/browser/native-light.test.js
```

The [bench script](../test/reference/paired-light.mjs) takes the names Tint, TintGamma and TintBend after the directory for the fixtures, native and web actions. The Glass folder of the [archive](verification.zip) holds three small VOX files saved by MagicaVoxel itself. In the [browser check](../test/browser/native-light.test.js), the maximum allowed difference of samples for direct passage through the plates equals one level per channel. Zero channels in software WebGL pass this check too.
