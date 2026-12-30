# RT-12 and RT-14 · Sparse packing in render

## Enabling and undo

In render open "Frame" → "Ray tracing" → "Sparse packing". In the F1 console the command `set pt_sv 1` enables forced packing, `set pt_sv 0` returns automatic choice, `set pt_sv ^` toggles the checkbox, `set pt_sv` shows its value. Values outside the allowed set, for example 2, are rejected.

By default, for sizes up to 256 cells on each axis, render stores a dense grid. For more extended worlds the sparse atlas is enabled automatically even with the checkbox off. So the command without arguments reports the user's choice, while the actual storage method also depends on the scene size.

The checkbox is saved in the VBOX project as `render.sparseVolume`. The default value is omitted. Changing the checkbox creates one settings history step and does not change voxels. Repeating the command with the same value keeps the history. Undo and redo work. No additional field is written to the VOX format.

## Implementation and limits

- [Scene packing](../src/render/scene.ts) and [atlas shape](../src/render/atlas.ts) are shared by the interactive render and [photo](../src/render/photo.ts). VoxelVolume data is assembled in one pass straight into the final array using the known number of occupied chunks. The chunk size is 8 × 8 × 8. The R32UI address table references chunks starting from one. Zero means empty space.
- [Marching Cubes and "Clay" modes](../src/render/isosurface.ts) have an additional sample along each axis and a second channel for the corner mask. Render determines the needed chunks, including neighbors at the boundaries, and then fills them directly in RG8UI. Fully interior chunks are excluded from ray traversal. The triangle table is shared with [surface export](../src/io/mesh-isosurface.ts). If the additional sample does not fit into a dense texture, render automatically switches to the atlas.
- [Progressive](../src/render/progressive.ts) reloads textures when the layout changes. The tracing inputs remain equivalent, so samples made before the switch are kept. Camera, geometry, materials and lighting reset accumulation as usual.
- Each atlas plane holds 128 chunks. For small models with up to 128 chunks only the needed number of rows is allocated. With several planes the last one is padded to full. On dense or tiny scenes forced packing may need more memory because of the address table, rounding to chunks and plane padding. Large worlds are subject to the RT-14 budgets described below.

## Measurements

The [memory check](../test/render-sparse.test.js) counts the bytes of the two arrays `cells` and `blocks` for a 128³ scene with five voxels in four chunks. This is the size of the transferred grid data, without materials, the light table, frame buffers and driver overhead.

| Storage | Cells, bytes | Table, bytes | Total, bytes |
|---|---:|---:|---:|
| Dense grid | 2,097,152 | 4,096 | 2,101,248 |
| Forced atlas | 2,048 | 16,384 | 18,432 |

The [browser check](../test/browser/render-sparse.test.js) passed on Chromium with SwiftShader and with hardware ANGLE Metal on Apple M5 Pro. On a 19 × 18 × 16 scene, 105 × 80 frames and ray-surface intersections were compared. Cubes, spheres, cylinders, bricks, Marching Cubes and "Clay" gave identical RGBA and pick coordinates in both modes.

On the starting project with a 164 × 109 frame size and three samples, the actual loading of R8UI and R32UI, both F1 commands, switching in the panel and undo were checked. The counter was not reset. After a forced restart of the computation the PNGs matched byte for byte. Photos matched too. The hardware run additionally confirmed that PNGs match after OIDN. Restoring the setting from VBOX, an empty atlas, a partial grid edge, several atlas planes, emitters, corner masks and mandatory packing at a scene length of 257 were checked.

```sh
node --test test/render-sparse.test.js test/editor-architecture.test.js
node --test test/browser/render-sparse.test.js
VOXELBOX_METAL=1 node --test test/browser/render-sparse.test.js
```

## RT-14 · Distant groups in one frame

For worlds in which at least one axis of the ordinary address table is longer than 256 chunks, or the table would need more than 32 MiB, the [packer](../src/render/atlas.ts) builds an additional level. Each 64³ region covers 8 × 8 × 8 chunks. One root table entry takes four bytes. Detailed chunk addresses are allocated only for occupied regions. The root and child pages are placed in one R32UI texture. At region boundaries all eight Marching Cubes corners are taken into account.

[Ray traversal](../src/render/intersection.ts) skips an empty region entirely. Inside an occupied region stepping by chunks and then by cells is kept. On a long ray the distance to the next plane is computed from the integer coordinate. This limits the accumulated error over thousands of intersections.

With three voxels at the world origin, at point (63, 63, 63) and at the opposite corner, the following array sizes were obtained. The table gives bytes. The memory of the source scene, the temporary root, material textures and frame buffers is counted separately.

| World | Cube addresses | Cube cells | Marching Cubes addresses | Marching Cubes cells |
|---|---:|---:|---:|---:|
| 2049³ | 149,504 | 1,536 | 163,840 | 10,240 |
| 8192³ | 8,650,752 | 1,536 | 8,650,752 | 17,408 |

### Allowed sizes

- The extent of the visible scene is checked after translation into the local grid. Up to 8192 cells are allowed on each axis. At large coordinates the float32 number step exceeds the 0.0008 offset used for the secondary ray origin. A service sample is added for isosurfaces. The bounds of one editable model and the mesh export limits stay the same.
- Before the cell array is allocated, the maximum traversal length is estimated. In a grid of size X, Y, Z a ray visits up to X + Y + Z − 2 cells. The same estimate applies to the chunk grid, and each occupied chunk may add up to 21 intersections of inner planes. The smaller of the two estimates is used. When the result exceeds 8192, the computation is rejected. This is a conservative bound that may exclude a scene even with short rays in the current view. The shader keeps three additional steps for boundary rounding.
- Up to 32 MiB is allocated for addresses, up to 64 MiB for the atlas. The maximum is 131,072 R8UI chunks for analytic shapes or 65,536 RG8UI chunks for isosurfaces. The limit also depends on the current context's `MAX_3D_TEXTURE_SIZE`. At a value of 256, up to 32,768 chunks are available, since each slice fits 128. Both textures are checked. On an error or lack of memory render reports the reason. The user can hide some objects or bring them closer.
- The root table is temporarily assembled separately, up to 129³ Uint32 numbers. The size of the final arrays depends on the number of regions and chunks. Preparing large worlds uses additional passes over the occupied voxels. The whole world grid is not created in dense form.

### RT-14 verification

The [CPU test](../test/large-world.test.js) checks corner samples up to 8192³, various texture limits, address budget, atlas volume and traversal length errors. A 257-deep atlas is rejected with a device limit of 256 and accepted at 512.

The [browser test](../test/browser/large-world.test.js) runs on Chromium with software SwiftShader and with hardware ANGLE Metal. In an 8192 × 4097 × 2049 world, eight rays were cast for each of six shapes, along axes and diagonals in both directions. A separate ray passes along an 8000-cell corridor with occupied chunks. On Apple M5 Pro the maximum difference in distance to the cube surface from CPU traversal was 0.000093 cells.

To check the path on devices with small textures, the test substitutes the `MAX_3D_TEXTURE_SIZE` value from 2048 to 256 in both WebGL2 contexts. In each project two instances of one 3³ model are placed on opposite sides of the origin. The camera is aimed at the far instance. At 257³ Marching Cubes was checked, at 2049³ cubes, Marching Cubes and "Clay" were checked. A 1537 × 55 frame in the "Color" channel after two samples is compared with an isolated 17³ fragment and with a photo taken in three parts. All RGBA matched. The picked cells correspond to the fragment offset, and the material indices match the displayed colors. After a rejection at size 8193, rendering of the next allowed scene recovered.

```sh
node --test test/large-world.test.js
node --test test/browser/large-world.test.js
VOXELBOX_METAL=1 node --test test/browser/large-world.test.js
```
