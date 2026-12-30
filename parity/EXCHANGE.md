# Image and geometry exchange

Task IO-03. The actions are available in the "File" menu. Import opens a separate project after conversion. If the current project has been modified, the save dialog handles replacements the same way as when opening VOX. Cancel, a read error and declining the replacement leave the old model open.

## Images

The 6 key saves a clean PNG of the current view. For JPEG press Shift + 6, open "Export → Other formats…" or run `o jpeg` in F1. In JPEG you can choose the quality and a backdrop instead of transparency. On entering render, the size of its output image is used. Verification in [two Chromium scenarios](../test/browser/jpeg.test.js).

- "Image" accepts PNG, JPEG, BMP, WebP, GIF, several slices and a ZIP with PNG. One frame is taken from an animated file.
- "Sprite on XY" puts pixels on the Z = 0 layer. "Sprite on XZ" stands the image vertically at Y = 0. The top row of the image corresponds to the larger value of the second coordinate.
- "Heightmap" builds columns from Z = 0 up to the rounded brightness multiplied by the chosen height. Black gives zero. The RGB channel coefficients are 0.2126, 0.7152 and 0.0722.
- Several images of one size are read by name with numbers taken into account, for example 2.png comes before 10.png. The first file corresponds to Z = 0. For a different order there is the "Reverse Z" checkbox.
- A PNG sheet is read by rows, left to right and top to bottom. The name suffix `-z12-4x3.png` automatically sets 12 slices in 4 columns and 3 rows. Empty elements at the end are not imported. For a third-party sheet the parameters can be set manually.
- Up to 255 opaque RGB colors are kept exactly. When exceeded, a palette of up to 255 shades is built with the weighted median cut method. Index zero is reserved for emptiness. The alpha channel threshold sets a binary cutoff. Partial transparency and individual materials are not written into PNG slices.

## Geometry

In "Model or volume…" you choose the grid size along the largest side and the vertical axis of the source. For OBJ you can select the OBJ, MTL and local PNG textures or choose one ZIP. [How to keep colors and indices](OBJ-IMPORT.md). Vertex RGB takes priority, then a texture with the Kd coefficient, then the material color or the color in the dialog. PLY is read in ASCII and binary format with little-endian and big-endian byte order. A file without polygons is interpreted as a point cloud.

Conversion is performed by a separate Worker. Polygons are triangulated in projection onto the dominant plane. Triangle-cell intersection tests separating axes. Color is interpolated by barycentric coordinates. In "Fill within" mode traversal starts at the grid boundary and marks external emptiness by six neighbors. Closed cavities get the color of the nearest previously encountered surface along X. Leaks are possible in an open shell.

In the Voxelbox profile, export uses the current visible composite in a Z-up coordinate system. The origin coincides with the minimum of the volume. For a model, the merged outer faces calculation is reused. In a large world, individual outer cell faces are output.

| Command | Output |
| --- | --- |
| OBJ surface | Vertices with additional RGB channels from 0 to 1 and quad faces |
| OBJ and materials | ZIP with model.obj and model.mtl for programs that read color via usemtl and Kd |
| PLY surface | ASCII PLY, 8-bit RGB vertices and quad faces |
| XYZ coordinates | X Y Z R G B lines, integer cell coordinates and channels from 0 to 255 |
| Slice sheet | One PNG with transparent emptiness and the layout in the name |
| Individual slices | ZIP with PNGs from z000.png, including empty slices |

## Limits and verification

The size on import is limited to 256 cells on each axis. When downscaling, the raster is read without smoothing. The total size of input files is limited to 100 MiB. For ZIP the declared size of unpacked PNGs is also counted. Slices are available for volumes up to 256³. Mesh import is limited to 1.5 million vertices and about a million triangles. Large text exports may exhaust browser memory. For textures, a local PNG from map_Kd is supported. Arbitrary material properties, animation and the scene graph are not preserved in OBJ or PLY. Voxelization may change thin details.

- `node --test test/exchange.test.js` checks import and export scenarios. Among them are a concave face with negative indices, filling a closed cube, a slice with a black voxel, quantization and both PLY byte orders.
- `node --test test/browser/exchange.test.js` checks opening OBJ with MTL and creating 144 blue cells, reading downloaded OBJ, XYZ and ZIP, re-importing PLY and the two slice formats. A damaged face leaves the previous project open.
- [Dialog and commands](../src/ui/exchange.ts), [images](../src/io/image.ts), [slice packing](../src/io/image-files.ts), [mesh reading](../src/io/mesh-read.ts), [intersection and filling](../src/io/mesh-voxelize.ts), [geometry output](../src/io/mesh-write.ts).

## Additional IO-04 formats

"Export → Other formats…" collects options for exporting images, volumes and geometry. You can limit it to the active model, the selected voxels of the current layer, the selected visible objects with descendants or the whole visible scene. The "In local coordinates" option puts separate files of the selected objects into a ZIP. Rotation and offset of World nodes are then not applied. An ordinary scene export merges the visible instances of the current frame. In the Voxelbox profile coordinates are measured from the minimum of the common grid. The MagicaVoxel profile takes into account the position of the chosen area in the world. Hidden objects are skipped.

| Option | Capabilities and limits |
| --- | --- |
| Isometric · PNG | Rasterization of outer faces into an integer 2:1 projection with a depth buffer. Four viewpoints, transparent background, upscaling without blur. |
| 2D sprite · PNG | Six axis views picking the nearest occupied cell. Color without lighting. |
| Marching Cubes · PLY | Triangles at level 0.5 and vertex colors. The same edge table as in render is used. |
| Individual cubes · OBJ | One object with six quads is written per voxel. Limit of 150,000 voxels. |
| Qubicle Binary | Import of RGBA and BGRA, both orientations, plain and run-length compressed slices. Matrices become layers with relative offsets. Export creates one uncompressed 1.1 matrix with a vertical Y axis. Alpha or the visibility mask is used as the occupancy flag. |
| XRAW | Reading RGBA8 with 8 or 16 bit indices and direct RGBA8 without a palette. Colors with more than 255 used values are reduced to a palette. Export with eight-bit indices, 256 RGBA entries and zero for emptiness. |
| SLAB6 | A separate binary format with the .vox extension. Detected by the absence of the MagicaVoxel signature and an exact size match. VGA palette, 6 bits per channel, index 255 means emptiness. The written file gets the .slab.vox suffix. |
| XYZ | Reading and writing integer coordinates and RGB. One point per line. On opening, the origin is moved to the minimum of the set. Import of up to a million points. |

QB, XRAW, SLAB6 and XYZ are subject to the 256³ model limit, including after merging separate matrices. Empty margins around points are not restored when opening XYZ. The additional formats do not contain the source history, animation, light and all material properties.

### Checks

- `node --test test/exchange.test.js` now contains 10 tests. Checks of length and RLE errors, colors and orientation, isosurface triangle winding, depth buffer and group descendant selection were updated.
- `node test/exchange-fixtures.mjs` requires network access and reads independent files into memory. [vengi samples](https://github.com/vengi-voxel/vengi/tree/master/data/tests) and [XRAW samples](https://github.com/chaojian-zhang/InfiniteVoxelWork/tree/main/examples) are used. Five QB with 1 to 17 matrices, one SLAB6 and two XRAW were checked. After exporting the merged model and reopening, sizes, positions and resulting RGB matched. For the pair chr_knight.qb and slab6_vox_test.vox the positions of 2612 voxels matched. These checks do not include launching external editors.
- `node --test test/browser/exchange.test.js` uses the real dialog, downloads and re-upload. Window sizes 1360 × 840, 390 × 760 and 320 × 640 were reviewed without horizontal overflow.
- The formats were checked against the [QB description and links to the Minddesk specification](https://fileformats.org/3d/modelling/qb/), the [SLAB6 description](https://github.com/vuolen/slab6-mirror/blob/master/slab6.txt), the [XRAW description](https://github.com/chaojian-zhang/InfiniteVoxelWork/blob/main/docs/FileFormats.md) and the [vengi reader](https://github.com/vengi-voxel/vengi/blob/master/src/modules/voxelformat/private/magicavoxel/XRawFormat.cpp).
- [Areas](../src/scene/export.ts), [export dialog](../src/ui/exchange-export.ts), [volume codecs](../src/io/volume-formats.ts), [sprites](../src/io/image-sprites.ts), [isosurface](../src/io/mesh-isosurface.ts).

## MagicaVoxel profile

Export → Other formats… lets you choose a profile for the format. In F1 `o obj`, `o ply`, `o mc`, `o pcl`, `o cube`, `o iso` and `o 2d` open the MagicaVoxel profile right away. In the ordinary menu the Voxelbox profile remains. For a local model, the origin of the compatible profile is in the middle of the base, rounded to a whole cell. For a merged scene and selected objects, coordinates take the position in the world into account. Separate ZIP files in local coordinates do without the object's offset and rotation.

| Option | Suggested setting |
|---|---|
| OBJ | Scale 0.1, Y up, XZ−Y. ZIP with model.obj, model.mtl and model.png. Vertices and normals, triangles and color by UV. Merging neighboring areas of one color can be disabled. |
| PLY | Scale 0.1, Z up. Outer quads with RGB. |
| MC | Scale 0.1, Z up. Triangle surface split along color boundaries. |
| Cubes | PLY, eight vertices and six faces per cell. Scale 0.1. Gap of 0.1 on both sides in total. |
| Color points | PLY with an offset within the cell. Initial scale 1, offset vector zero. |
| Isometric | PNG from four viewpoints in 90° steps. The occupied volume is cropped to its bounds. The initial viewpoint, number of views from 1 to 4, size 1–8, height 1–24, outline and highlights are configurable. |
| 2D | PNG in the XZ plane over the whole grid. Nearest surface, size 1–32, 16 pixels by default. Shadow and outline can be enabled separately. |

Scale, axis transformation and winding order are available for meshes. The [comparison of five variants in Win64](MESH.md) checks color and oriented faces. The [material boundary in OBJ](OBJ-IMPORT.md) was checked with archives from both editors. [Browser tests](../test/browser/export-profiles.test.js) read the actually saved files, check the scale fields, widths from 320 to 1280 and rejection of invalid input.

### Sprite control

The [set of small scenes](../test/reference/sprites.mjs) includes individual voxels, neighbors, a plate with depth differences and stepped shapes. In 14 isometric sheets all 357,776 pixels matched, in 15 front PNGs all 472,320. On the control lighthouse all 1,216,512 pixels matched for the front view. On a 1988 × 517 isometric image, RGB differed in 93 of 1,027,796 pixels. Outline and transparency matched. The number of differing sprite pixels and the mean RGB deviation in [render](NATIVE.md) are measured separately.

To repeat, create the input models with `node test/reference/sprites.mjs /temporary/directory` in an empty folder. In MagicaVoxel with the distribution settings, export the corresponding files `Name-iso.png` and `Name-planar.png` for all models except Shade. Shade needs only planar. The command `VOXELBOX_CONTROL_DIR=/temporary/directory node --test test/sprite-profile.test.js test/sprite-outline.test.js` reads the native results through FFmpeg. The comparison with the lighthouse was done separately.
