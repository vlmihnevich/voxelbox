# IO-12. Geometry of MagicaVoxel profiles

The original Unit and Duo volumes were checked, along with ten exports from MagicaVoxel 0.99.7.2 Win64. Unit has one occupied cell. Duo has four cells of three colors, two neighbors share a color. Both models measure 5×6×7. The control files are stored separately from the project.

| Profile | Axes, scale | Unit, vertices and faces | Duo, vertices and faces |
| --- | --- | --- | --- |
| OBJ | XZ−Y, 0.1 | 24 and 12 triangles | 52 and 32 triangles |
| PLY | XYZ, 0.1 | 24 and 6 quads | 72 and 18 quads |
| MC | XYZ, 0.1 | 24 and 8 triangles | 168 and 56 triangles |
| Cube | XYZ, 0.1 | 8 and 6 quads | 32 and 24 quads |
| Point | XYZ, 1 | 1 point | 4 points |

## Contract

The [initial values](../src/io/mesh-profile.ts) correspond to the `io_obj`, `io_ply`, `io_mc`, `io_cube` and `io_point` sections in `config/config.txt` of the distribution. The [encoder](../src/io/mesh-write.ts) accepts `encodeMeshProfile(kind, volume, palette, opts)`. The volume and palette are read-only. The result is asynchronous and contains a `data` Blob and, for OBJ, an additional `materials` Blob. Preparing PNG and ZIP belongs to the exchange level. The old calls `encodeSurface`, `encodeMarching` and `encodeXYZ` kept their formats.

- In model coordinates, `origin` is added to a point. By default it is minus the integer half of the size along X and Y, zero along Z. Then scaling is applied and, when XZ−Y is chosen, rotation into `[x,z,-y]` coordinates. For example, in Unit the point of cell (1, 2, 3) with the default Point settings gets coordinates (−1, −1, 3). The `cw` flag changes the face winding order. OBJ normals keep the outward direction.
- [OBJ](../src/io/mesh-obj.ts) merges neighboring rectangles by palette index and takes into account vertices of adjoining patches on long edges. With `merge=false`, one open side gives two triangles. Internal sides are discarded in both cases. For a color with index i, UV `[(i−0.5)/256, 0.5]` on a 256×1 strip is used. The shared palette material references model.png, the geometry references model.mtl. The Voxelbox initial comment tells the importer the axes and scale.
- PLY with quads keeps a separate side for each visible voxel. Cube outputs six sides for each cell, including adjacent ones. The `margin` gap is split equally between neighbors, the initial value is 0.1. At the boundary value of 1, the cube vertices meet at the center. Point outputs colored PLY vertices without a face section. The point offset `offset` is set on each axis from 0 to 1, zero by default.
- [Marching Cubes](../src/io/mesh-color-mc.ts) uses the existing isosurface table, cyclically permuting axes to choose diagonals. The vertex index is taken from the occupied cell on the intersected edge. On flat areas, neighboring triangles are merged first. A color change cuts an edge in half, then the areas of each color get separate triangles. The model size is limited to 256 on each axis.

## Checks and boundaries

The [test](../test/mesh-profile.test.js) independently reads the exported lines and compares sets of oriented faces with Win64. A different element order, a cyclic shift of the face start and a different name of the OBJ set are allowed. For OBJ, coordinates are compared rounded to 10⁻⁶, UVs by hitting the center of the same pixel, and normals and material are compared too. For PLY, numeric coordinates and RGB are compared. All ten comparisons passed. A check of all 255 non-empty 2×2×2 masks with different indices confirms a pairwise balance of directed edges, a positive oriented volume and a non-zero area of each MC triangle.

```sh
VOXELBOX_CONTROL_DIR=/private/tmp/voxelbox-controls node --test test/mesh-profile.test.js test/exchange.test.js test/editor-architecture.test.js
```

As of December 29, 2026, 20 of 20 checks passed. Without the environment variable, only two tests with external data are skipped. The directory needs Unit.vox, Duo.vox, SampleUnit and Duo-obj with the OBJ and MTL extensions, as well as PLY for each scene with the suffixes -ply, -cube, -pcl, -mc.

The comparison is limited to two control models with default settings. The layout of more complex polygons and ambiguous MC cases may differ from Win64. Comparison of PNG, archive packaging and world transforms is not part of this test. The limits apply: up to 150 thousand cells for separate cubes, up to a million input OBJ rectangles and up to 180 MiB of text separately for vertices and faces.
