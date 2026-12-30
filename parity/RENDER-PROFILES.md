# RT-13 · MagicaVoxel light, optics and effects

December 29, 2026. `config/ui/r_cam.ui`, `r_light.ui` and `r_display.ui` from the 0.99.7.2 Win64 distribution were checked. Lead captured three control TXT files, one VOX and a series of images in a running MagicaVoxel. Render checked them locally. The source models, images, panorama paths and third-party programs were not added to the project.

## What the artist gets

In F1 you can run one line and undo all the changes in one step.

```
set pt_gamma 5 | set pt_bloom 1 | set pt_bloom_mix 0.6 | set pt_bloom_asp 0.25 | set pt_bloom_thr 25 | set pt_fog_et 5
```

A command without a value reads the setting. The "Light" tab lets you choose sky and HDR, keeping the loaded panorama in the project. On the "Effects" tab, turning the glow off keeps its strength. Changing the halo uses the already accumulated samples. An invalid value at the end of the line cancels the whole line.

| Field or action | Observation and implementation |
|---|---|
| Gamma | The panel, `pt_gamma`, TXT and VOX accept 5. The Voxelbox lower bound of 0.5 is kept. In the MagicaVoxel configuration the minimum is 1. In the MagicaVoxel key profile, the `set pt_gamma` command with a number selects a power-law conversion of input and output colors. In sRGB mode, gamma changes the output. |
| Exposure | In the original, `pt_expo 0` gives `_expo=0.1`, and 1000 gives 30. The MagicaVoxel profile clamps the multiplier to the same range. In the base profile, 0 remains an error. The project stores exposure stops, the ACES coefficient is 0.6. |
| Halo threshold, size and proportions | `pt_bloom_thr` and `_threshold` accept 0–100. `_aspect` keeps the original 0–1 fraction. The control values 0.25 and 1 were written unchanged. The bundled room.vox stores 0.41. For the Voxelbox kernel, a linear approximation was adopted for width, `1 + 3 × _aspect`, with radius in pixels `1 + 63 × _scale`. The panel shows the width multiplier and radius. The halo stretching was checked; whether the shape and brightness of the kernel match the original was not measured. |
| Fog | `pt_fog_et`, TXT and VOX use density 0–5000. The panel has a quick slider up to 10 and numeric input up to 5000. The project and shader store the extinction coefficient per voxel, `_d / 1000`. Old Voxelbox VOX files with `_vb_limit` and a halo block without `_aspect` already contained this coefficient. |
| Light source | `pt_env 0` selects a plain sky, 1 the atmosphere, 2 a panorama. In "Auto" mode an old VBOX with a panorama still uses it. With HDR explicitly selected but no file, the environment contribution is zero and the panel offers to load an image. `pt_ibl_name` only reads the name. `pt_ibl_rot` uses degrees; `_angle` and the old `_rot` in fractions of a turn are supported. A positive `pt_isun` turns the sun back on after zero intensity. |
| Lens | In a standalone TXT, `_proj=0` with `_fov` selects perspective with the given angle, which may replace a previously active orthographic projection. Without an angle the link to the camera is kept. On scene import, the "VOX Camera" mode keeps the orthographic extent from rCAM, and for perspective reads a separate lens angle from rOBJ. [Control coordinates](NATIVE.md). The Voxelbox limits for perspective and stereographic are 179° and 359°. |

## Fog measurement

> Below is the RT-13 density calibration stage. RT-15 added sky and extinction computation on subsequent path segments. [New measurements on finished frames](NATIVE.md) include a matte surface and background.

The Flat plane, camera from above, center at a distance of 99 voxels, black fog. On an emissive surface, the mean channel value was measured in the central 31 × 31 pixel square of Win64 screenshots. The prediction is computed as `82 × exp(−99 × _d / 1000)`.

| Density | Win64 | Prediction |
|---:|---:|---:|
| 0 | 82 | 82 |
| 5 | 50.09 | 49.98 |
| 20 | 12.06 | 11.32 |
| 100 | 0.64 | 0.004 |

In WebGL at a distance of 99 voxels, the test checks 82 and 50 with a tolerance of one level. The measurement confirms the scale of direct emission extinction. For a matte plane with a white sky, Win64 showed a transition from 204 at zero density to black already at 0.001. In Voxelbox, fog models extinction on the primary segment and single scattering. Sky light on secondary segments and the result in dense fog may differ noticeably.

## Saving and limitations

- The control `RT13Control.txt` and `RT13Max.txt` gave `_mode=2`, rotations of 120° and 270°, densities 5 and 1000, thresholds 1.6 and 100. In the first file, with Bloom turned off, `_mix=0.6` remained. These TXT files have no separate enable flag and no fixed focus depth value.
- After `set pt_prim sphr | set pt_cell 0.75 | set pt_sv 1 | set pt_bloom 0`, `_cell=0.75` remained in `RT13Shapes.txt` and in the rOBJ of `RT13Shapes.vox`. These control files have no fields for shape, Sparse or Bloom enable. In exchange between Voxelbox instances, VOX keeps the shape in `_vb_prim`, Bloom off in `_vb_bloom`, width below 1 in `_vb_aspect`. Resaving by a third-party editor may remove these fields.
- TXT keeps the supported native fields. Before downloading, the dialog warns about the loss of shape and glow-off, and the conversion of a narrow halo into a round one. Component JSON transfers the settings in full. To save settings together with the HDR bytes, a VBOX is needed. The [Sparse](SPARSE.md) parameter is saved in VBOX, without a VOX extension. The path from TXT or VOX is not opened.
- [Unit conversion](../src/model/vox-units.ts) is shared by the [model](../src/model/materials.ts) and the [console](../src/ui/console-settings.ts). Input values are validated in [TXT reading](../src/io/native-settings-read.ts). HDR state and its undo are in the [environment command](../src/render/environment.ts). Real [WebGL](../src/render/gpu.ts) pixels and the field computation for [tiled photo](../src/render/photo.ts) were checked.

## Reproducing the checks

53 Node tests and 15 Chromium browser scenarios with SwiftShader passed. Among other things, they check saving and undo, rejection of the whole line on error, reading old files, the warning about TXT limitations at 390 px width, brightness at gamma 5, changing the halo width, HDR lighting and switching to a plain sky. The two Chromium sets were run separately.

```sh
node --test test/{render-profile,native-settings,render,render-environment,console-extra,render-state,components,render-sparse}.test.js
node --test --test-concurrency=1 test/browser/{render-profile,native-settings,render-environment}.test.js
node --test test/browser/render.test.js
```

Re-importing after writing three control TXT files gave identical normalized settings. A check via [editor-vox-fixtures](../test/editor-vox-fixtures.mjs) showed matching render parameters on all 11 top-level VOX files of the bundled `vox` folder and on `RT13Shapes.vox`. This is a data exchange check. For other scenes, comparing images with the original remains a separate task.
