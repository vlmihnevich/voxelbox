# Importing OBJ with palette and textures

[IO-14 in the ledger](INDEX.md) · [VOX format](VOX.md) · [Project components](COMPONENTS.md)

## How to open a model

1. In the menu "Import → Model or volume…", select OBJ, MTL and PNG together. A single ZIP with these files also works. The set can be dragged into the window. File order is arbitrary.
2. Check the names in the "Model voxelization" dialog. Leave "PNG textures (UV)" enabled. If a PNG is missing or the map format is not supported, you can disable this item and use vertex RGB or the `Kd` color from the MTL. For a MagicaVoxel palette this color is usually white.
3. For a MagicaVoxel palette, the Y-up axis and a step of 0.1 units per cell are suggested. For a ZIP created by the MagicaVoxel profile in Voxelbox, the axis and step are taken from the comment at the start of the OBJ. An empty "Long side" field with the "Auto" hint restores the size by the step, limited to 256 cells. You can specify your own axis and a length from 1 to 256. For ordinary meshes the initial settings are Z up and 64 cells.
4. Press "Open model". Read errors and cancel keep the open project. If there are unsaved changes, the usual confirmation prompt applies before replacing it.

To carry over the original empty margins around an object, internal colors, layers and links, use the original project. OBJ stores the surface. During voxelization the bounds are determined by vertices, so coordinates in the model are counted from the new box. "Fill within" paints closed cavities with surface colors.

## How color is determined

- In OBJ, references to `vt` are kept for each face corner, including negative indices. When concave faces are triangulated, each triangle vertex gets the coordinates of its own corner. On different sides of a seam, one position can correspond to two colors.
- Vertex color has priority. For faces without RGB, `usemtl`, `map_Kd` and the local PNG are used. If a material has `Kd`, its channels are multiplied by the texture channels. Without a map, `Kd` or the color chosen in the dialog is used.
- For a 256 × 1 palette, the first pixel corresponds to index 1, pixel 254 to index 255. With a white or missing `Kd` and the same reference to the pixel center in all corners of each face, indices are preserved, including several identical RGB values. On flat faces that coincide with a cell boundary, the normal determines the inner side. Touching a neighboring cell with an edge does not recolor it.
- For ordinary textures, coordinates are interpolated across the triangle, the UV origin is at the bottom left. The nearest pixel is taken, going outside the 0–1 range is clamped to the edge. Alpha below 128 is skipped. If there are more than 255 distinct colors, the common palette reduction is used.

## Limitations

One MTL library and up to 16 PNG textures can be attached to one OBJ model. `map_Kd` with a file name without options is supported. The program looks for files in the supplied set by the last component of the name, case-insensitively. If there are textures with the same name in different folders, import stops. The program does not load files by links and does not open paths from the model. Absolute paths, moves to parent folders, links and archives with several OBJ files are rejected.

| Resource | Limit |
| --- | --- |
| Selected files, ZIP and total size of unpacked model files | 100 MiB each |
| ZIP | Ordinary single-disk ZIP without encryption, STORE or Deflate, UTF-8 names. Up to 4096 entries and 4 MiB of central directory |
| MTL | 4 MiB |
| PNG | 32 MiB per file, no more than 4096 pixels on each axis. 8,388,608 pixels in total, up to 32 MiB for the resulting RGBA arrays. Decoding additionally uses a temporary raster image and canvas |
| Geometry | Up to 1.5 million positions, UVs and normals of each kind, 65,536 corners per face, 1 million triangles and a grid no larger than 256³ |

The [dialog](../src/ui/exchange.ts) passes to a [worker](../src/io/mesh-worker.ts) the [ZIP](../src/io/mesh-archive.ts) check, [texture](../src/io/mesh-assets.ts) decoding, [face parsing](../src/io/mesh-read.ts) and [voxelization](../src/io/mesh-voxelize.ts). For extracted files, the name, bounds, unpacked size and CRC32 are verified. Archives without OBJ are passed to the former PNG slice import.

## Check of December 29, 2026

- `node --test test/obj-import.test.js` checks [six synthetic scenarios](../test/obj-import.test.js), including negative indices, seams, transparency, both axes, both winding directions, face merging, damaged ZIPs and memory limits.
- `node --test --test-concurrency=1 test/browser/exchange.test.js test/browser/obj-import.test.js` checks the former OBJ with RGB and Kd, PLY, slices, the new ZIP export through the menu and reopening at a window width of 320 pixels, an ordinary 2 × 2 map, the absence of requests for a link from MTL and refusal on errors. In a ZIP of the MagicaVoxel profile, all 255 colors are preserved, including identical RGB values with indices 1 and 255, with the Z axis, scale 0.25 and clockwise winding.
- With the `VOXELBOX_CONTROL_DIR` variable, the [browser test](../test/browser/obj-import.test.js) additionally compares two of our models exported in MagicaVoxel 0.99.7.2 Win64 under Wine. The folder needs `Unit.vox`, `Duo.vox` and OBJ, MTL, PNG triples named `SampleUnit` and `Duo-obj`. The originals are not added to the repository. Separate files and a Deflate ZIP were checked. In the downloaded VBOX files, coordinates relative to the occupied box, indices and RGB of all five cells matched. For Unit, a 1 × 1 × 1 grid with one cell was obtained. For Duo, 2 × 2 × 2 with four cells of three colors #A09280, #22D5FF and #FC435D.
