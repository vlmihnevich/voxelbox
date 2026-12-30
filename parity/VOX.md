# VOX 150 and 200

[IO-02 ledger](INDEX.md) · [Project structure](SCENE.md) · [Scene codec](../src/io/vox-scene.ts) · [Graph and frames](../src/io/vox-graph.ts) · [Binary chunks](../src/io/vox-binary.ts)

## Exchange profiles

The strict [flat codec](../src/io/vox.ts) stores a single VOX 150 model with a palette. The scene codec reads versions 150 and 200. It exports VOX 200. Each model is from 1 to 256 along each axis, coordinates from 0 to 255. Empty margins are preserved. Index 0 means empty, working colors occupy positions 1–255.

Each model document goes into VOX as one visible composition. Hidden local voxels, overlapped details and the layer stack inside a model are fully preserved only in a `.vbox` project. World layers and groups, including their visibility, are transferred separately. Instances of one model use a shared geometry index. Node and model identifiers are reassigned on import in traversal order.

| Chunks | Interpretation |
|---|---|
| MAIN, PACK, SIZE, XYZI | Lengths are checked against the parent container. Pairs of sizes and voxels define model numbering. Several models without a tree become a shape-change track with a warning. |
| RGBA, IMAP | The first palette entry corresponds to index 1. For IMAP the forward order is applied to the palette and materials, the reverse order to cells. A permutation of 256 entries with zero at the end is supported, with one or four bytes per number. |
| nTRN, nGRP, nSHP | Groups contain references to transforms. A root anonymous container with an identity transform may be omitted. Geometry and position keys are separated. All 48 combinations of rotation and axis mirroring are preserved. |
| LAYR, NOTE | World layers, visibility, label color in `_color`, locking via `_locked` and up to 256 palette labels. |
| META | The frame range is read from `_anim_range`. Keys lie in the range 0–360. For a non-looped track with the first key after frame 0, a zero frame with the base state is written. The service marker `_vb_base` allows removing it on reading back. |
| MATL, MATT, rOBJ | [Material and render conversion](../src/model/materials.ts). MATT and render parameters come with an approximation warning. A used RGBA alpha channel is not supported. |
| rCAM | Up to ten slots in world space. The [camera conversion](../src/io/vox-camera.ts) discards zero placeholders. The orthographic `_frustum` sets half of the height. In perspective mode, `_radius` and `_fov` define the coverage of the working view, and the lens in rOBJ the coverage of the render. |

The additional dictionary fields `_vb_fps`, `_vb_loop` and `_vb_interpolate` preserve the Voxelbox tempo, loop and interpolation. Another editor may ignore them. The independent `_loop` flags in nTRN and nSHP control local repeats of position and shape. External scenes without the interpolation service marker open with linear movement. With stepped animation, a changing position is held by an extra key up to the last frame before the transition. The `_vb_hold` marker removes this key on re-import. Unknown chunks are skipped with a warning. Data with wrong lengths, duplicate coordinates, damaged rotations, cyclic references or duplicate frames does not replace the open document.

The codec is based on the [VOX specification](https://github.com/ephtracy/voxel-model/blob/master/MagicaVoxel-file-format-vox.txt) and the [scene extensions](https://github.com/ephtracy/voxel-model/blob/master/MagicaVoxel-file-format-vox-extension.txt). The order of IMAP permutations, intersection priority and the META range were checked against [ogt_vox](https://github.com/jpaver/opengametools/blob/master/src/ogt_vox.h) and real files. In VOX 150, on intersection the last instance in traversal order wins. For VOX 200 the top instance is listed first. When reading and writing version 200, the list of children of each group is reversed. Node numbers do not affect priority.

## Check of December 28, 2026

The command `node --test test/editor-vox.test.js` checks a linked graph with two shapes, all axis orientations, an offset in the buffer, PACK, IMAP, unknown chunks and damage. For independent samples run `node test/editor-vox-fixtures.mjs /path/to/samples/*.vox`. The source files are kept outside the repository. The sets used are available in [Open Game Tools](https://github.com/jpaver/opengametools/tree/master/demo/vox) and [Vengi](https://github.com/vengi-voxel/vengi/tree/master/data/tests).

| File | Version | Models | Nodes | Voxels |
|---|---:|---:|---:|---:|
| [animation.0.99.7.1](https://github.com/vengi-voxel/vengi/blob/master/data/tests/animation.0.99.7.1.vox) | 200 | 1 | 1 | 9,911 |
| [chr_old](https://github.com/jpaver/opengametools/blob/master/demo/vox/chr_old.vox) | 150 | 1 | 1 | 376 |
| [chr_rain](https://github.com/jpaver/opengametools/blob/master/demo/vox/chr_rain.vox) | 150 | 1 | 1 | 387 |
| [splitobjects](https://github.com/vengi-voxel/vengi/blob/master/data/tests/splitobjects.vox) | 150 | 1 | 1 | 17,208 |
| [test_groups](https://github.com/jpaver/opengametools/blob/master/demo/vox/test_groups.vox) | 150 | 15 | 23 | 1,682 |
| [test_material](https://github.com/vengi-voxel/vengi/blob/master/data/tests/test_material.vox) | 200 | 12 | 12 | 768,000 |
| [test_meta_chunk](https://github.com/jpaver/opengametools/blob/master/demo/vox/test_meta_chunk.vox) | 200 | 1 | 1 | 64,000 |
| [test_multiple_model_scene](https://github.com/jpaver/opengametools/blob/master/demo/vox/test_multiple_model_scene.vox) | 150 | 41 | 104 | 6,053 |
| [test-transform](https://github.com/vengi-voxel/vengi/blob/master/data/tests/test-transform.vox) | 150 | 3 | 28 | 126,806 |
| [vox_glasses](https://github.com/vengi-voxel/vengi/blob/master/data/tests/vox_glasses.vox) | 150 | 1 | 1 | 50 |

Each sample went through import, Project creation, taking a snapshot, export and re-import. Along this path 994,473 voxels, model sizes, palettes, materials, render parameters, cameras, labels, layers, nodes and keys of the already interpreted data matched. An additional synthetic test of a dense 256³ model checked all 16,777,216 cells after re-import. On an M5 Pro with Node 26.3.1, one run took 36 ms for writing and 586 ms for reading 67,110,297 bytes.

All 15 models from the `vox` and `vox/anim` directories of the local [MagicaVoxel 0.99.7.2](https://ephtracy.github.io/) release were additionally checked. All files have a VOX 200 header. Four of them contain animation. On 648,267 voxels the data listed above matched, including 32 labels and label colors. The combined run of the two sets covered 25 files and 1,642,740 voxels. The originals are not included in the project.

### Independent reader

The check `node test/interop/check.mjs --bake /path/to/ogt_vox.h /path/to/samples/*.vox` compares the models and instance positions read in C++ with the Voxelbox data. With the `--bake` option all 25 files, a control flat model and an animated group passed. A regular export and a reader build with `--no-contract` give the same result.

Without these options, on ARM64 the reader showed Z = 19 instead of 20 for `animation.0.99.7.1.vox` at frame 3. The cause reproduces when multiplication and addition are fused in single-precision interpolation. A regular export keeps editable keys and adds [safety positions for fixed axes](ANIM-10.md) if the float32 computation itself produces a shift. When calling `encodeSceneVox(data, { bake: true })`, only the intervals sensitive to this rounding get exact positions on intermediate frames. They are marked `_vb_sample` and removed on reading in Voxelbox.

## Native check of December 29

Two files from the [lighthouse control scene](../out/Harbor.vbox) were opened and resaved in a clean installation of MagicaVoxel 0.99.7.2 Win64. Comparing the source and resulting VOX, all 11 models, 42,459 cells and 1,920 positions across 192 frames came back. The [methodology, results and limits](NATIVE.md) also cover groups, loops, view angles, light parameters and seven generators.

The `_vb_t`, `_vb_r` and `_vb_id` keys preserve the source state outside Voxelbox animation. Position loops are unrolled over the playback interval. On Save As the native program may keep the unrolled keys and drop the Voxelbox fields. Among other things, `_vb_fps` disappears. When transferring animation you can [keep the frame rate via the free note 32](ANIM-09.md). Service data for cell shape or a non-standard halo may also be lost. Keep the working VBOX.
