// A projection of archived observations. No action is simulated here.
import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { unzipSync } from "three/examples/jsm/libs/fflate.module.js";
import { info, suite, difference } from "./paired-data.mjs";

const sections = {
  QA: "Gestures and links",
  QOdd: "Model · 9 × 7 × 5",
  QEven: "Model · 8 × 8 × 8",
  QGroup: "World · assembly",
  QOverlap: "World · intersection",
};
const labels = {
  Base: "Open and save",
  FlipX: "Flip along X",
  LoopX: "Shift cyclically",
  RotZ: "Rotate around Z",
  RotX: "Rotate around X",
  MirrorX: "Complete the mirror image",
  DiagZ: "Mirror diagonally",
  Angle: "Rotate by 30°",
  Shear: "Shear",
  Scale: "Scale up 2×",
  ScaleX: "Stretch along X",
  Repeat: "Repeat along X and Y",
  Shrink: "Trim empty margins",
  Double: "Double the grid",
  Half: "Scale down by half",
  Dilate: "Dilate the surface",
  Erode: "Erode the outer layer",
  Fill: "Recolor the model",
  Full: "Fill the volume",
  Reverse: "Invert the fill",
  Ellipsoid: "Ellipsoid",
  Pyramid: "Pyramid",
  Cone: "Cone",
  Cylinder: "Cylinder",
  KeyU: "Fill with the U key",
  ClearCone: "Cone after clearing",
  ClearPyramid: "Pyramid after clearing",
  ColorSet: "Set a color",
  ColorShift: "Add red",
  Move: "Move by two cells",
  Ground: "Place on the floor",
  GroundKey: "Lower the assembly with the G key",
  Turn: "Rotate the assembly",
  Flip: "Flip the assembly",
  AlignLo: "Align to bottom",
  AlignMid: "Align centers",
  AlignHi: "Align to top",
  Stack: "Group",
  Link: "Paste links",
  Copy: "Paste copies",
  Position: "Set the assembly X",
  Hide: "Hide objects",
  Union: "Union",
  Intersection: "Intersect",
  Subtract: "Subtract without an operand",
  Replace: "Replace without an operand",
  CutMarked: "Subtract from two bases",
  ReplaceMarked: "Replace the color of two bases",
};
const gaps = {
  "05": "FlipX RotZ RotX MirrorX DiagZ Angle Shear Shrink",
  "06": "Scale ScaleX Repeat Half",
  "07": "Ellipsoid Pyramid Cone Cylinder KeyU Full",
  "08": "Dilate Erode",
  "09": "Ground GroundKey Turn Flip AlignMid Link Copy Position",
  10: "Intersection Subtract Replace CutMarked ReplaceMarked",
  12: "ColorShift ColorSet",
};
const notes = {
  Ground:
    "The left keeps the height difference. On the right the bottom face of every part drops to zero.",
  Position:
    "On the left the X of the whole assembly changes by one. On the right all three centers get X = 4 and the parts overlap.",
  Half: "The grid size is halved in both files. Voxelbox kept one of the thirty original voxels.",
  Scale:
    "MagicaVoxel expands the grid to the required size. Voxelbox rejects the transform and keeps the original shape. To double the whole grid, x2 works in both editors.",
  Full: "MagicaVoxel fills everything with the active color. Voxelbox adds the missing cells and keeps the existing colors.",
  Dilate:
    "In these examples the dilation matches a 26-neighbor rule on the left and a six-neighbor rule on the right.",
  Erode:
    "All cells were removed on the left. The right keeps the central voxel whose neighbors on all six faces are occupied.",
  CutMarked:
    "The middle part acts as the cutter. On the left the cut goes through both bases, on the right through one.",
  ReplaceMarked:
    "The middle part supplies the color. Both bases changed on the left, only one on the right.",
  Intersection:
    "The same cells are occupied, but the color of all 32 cells and the size of the resulting model differ.",
  Subtract:
    "With no marked operand, three objects remain on the left. Voxelbox uses the other objects as operands and creates a single result.",
  Link: "On the left the paste is in place. On the right each copy is offset by two cells along X and Y.",
  Shrink:
    "The local cells match. After trimming, the model center ended up in different places in the scene.",
  ColorSet:
    "Palette entry 79 is checked. The swatch color changed only in MagicaVoxel. The geometry does not change.",
  Cone: "MagicaVoxel builds the primitive in place of the previous shape. Voxelbox adds it to the existing model.",
};
const aliases = {
  GroundKey: "Ground",
  KeyU: "Full",
  Copy: "Link",
  Replace: "Subtract",
  ColorShift: "ColorSet",
  Pyramid: "Cone",
  Cylinder: "Cone",
  Ellipsoid: "Cone",
};
const probes = [
  {
    id: "Esc",
    gap: "01",
    label: "Deletion after Esc",
    command: "By color → Esc → Delete",
    left: "esc",
    right: "replay2/esc",
    note: "Both editors selected 84 of 441. On the left only the selected cells were deleted. On the right Esc cleared the mask and Delete emptied the layer. One undo step restores the geometry.",
  },
  {
    id: "Copies",
    gap: "02",
    label: "Independent copies",
    command: "Ctrl+C → Ctrl+V → layer 1 → I",
    left: "cpdirect",
    right: "cpback",
    folder: "QA-14",
    layer: 0,
    note: "This is the second object, which was not selected for editing. After the exchange it was recolored too. On both sides the last edit was made in MagicaVoxel.",
  },
  {
    id: "Keys",
    gap: "03",
    label: "Shared shape key",
    command: "Frame 1 → Delete → F5",
    left: "oe3",
    right: "rimpedit",
    layer: 0,
    frame: 1,
    note: "This is the second instance at frame 1. After the edit in the original file both became empty. After the exchange Voxelbox had split the shape and the second instance stayed filled.",
  },
  {
    id: "Record",
    gap: "11",
    label: "Recording a shape key",
    command: "F5 → . → F5 → I → save",
    left: "mvan1",
    right: "replay2/edited",
    frame: 1,
    note: "Recorded key 1 is compared. In MagicaVoxel it still holds three colors. In Voxelbox the recolor is already recorded. After one more F5 both keys 1 are single-colored. The editors’ active colors differ.",
  },
  {
    id: "Region",
    gap: "04",
    label: "Initial N mode",
    command: "N → left pedestal → Delete",
    left: "single",
    right: "replay2/region",
    note: "In the default MagicaVoxel profile both areas of the same color are selected. Voxelbox selects the connected area.",
  },
  {
    id: "Drag",
    gap: "04",
    label: "Moving across the edge",
    command: "By color → Ctrl + drag by 5 along X",
    left: "wrap",
    right: "replay2/drag",
    note: "On the left 24 voxels wrapped around the right edge. In Voxelbox the move went out of bounds and the model did not change.",
  },
  {
    id: "Loop",
    gap: "04",
    label: "Cyclic move",
    command: "Ctrl + move → compared with J · Cycle",
    left: "wrap",
    right: "replay2/loop",
    note: "Two different ways to shift by five cells along X. On the right the cycle is limited to the selection bounds, on the left to the full grid width.",
  },
];
function display(state, file) {
  const { cells, rows, size, pose, objects, groups, palette } = state;
  return {
    file,
    size,
    pose,
    objects,
    groups,
    rows,
    colors: Object.fromEntries([...new Set([79, ...cells.values()])].map((n) => [n, palette[n]])),
    points: [...cells].map(([key, index]) => [...key.split(",").map(Number), index]),
  };
}
function buildRow(entries, left, right, meta) {
  const a = info(entries[left], meta.world, meta),
    b = info(entries[right], meta.world, meta);
  const delta = difference(a, b);
  return { ...meta, delta, a: display(a, left), b: display(b, right) };
}
export function projectPairs(zip, { verified = false } = {}) {
  const entries = unzipSync(zip);
  const outcomes = {
    Esc: "84 of 441 cells were deleted. Both editors were left with 357. The undo check restored both the geometry and the original selection.",
    Copies:
      "This is the second object. When the first was recolored in MagicaVoxel, the second kept all its colors both before and after the exchange with Voxelbox.",
    Keys: "Frame 1 of the second instance is empty in both cases. The exchange through Voxelbox preserved the shared shape and the 441 cells of frame 0.",
    Region:
      "The first selection with N covers both patches of color 53. 357 cells remain after deletion.",
    Drag: "Both programs carried 24 voxels across the boundary. On the other side of the grid they kept their Y and Z coordinates.",
    Loop: "Two different gestures are compared here. J → “Cycle” works inside the mask. Wrapping across the edge of the whole model is now done with Ctrl and drag.",
  };
  const rows = probes.map((p) => {
    const path = (s) => (p.folder ?? "QA-13") + "/" + s + ".vox";
    const row = buildRow(entries, path(p.left), path(p.right), { ...p, key: "QA", via: p.layer === 0 });
    if (verified && outcomes[p.id]) row.note = outcomes[p.id];
    return row;
  });
  for (const [id, item] of Object.entries({ ...suite(false).cases, ...suite(true).cases })) {
    const { title, command } = item;
    const action =
      [command]
        .flat()
        .map((s) => (s.startsWith("@") ? s.slice(1).toUpperCase() : s))
        .join(" → ") || "No edits";
    const result = Buffer.from(entries["REF-06/V" + id + ".txt"])
      .toString()
      .trim();
    const row = buildRow(entries, "REF-06/M" + id + ".vox", "REF-06/V" + id + ".vox", {
      ...item,
      id,
      command: action,
      label: labels[title],
      error: result.includes("command-error"),
    });
    assert.ok(row.label, id);
    if (row.delta.same)
      row.note =
        title === "Base"
          ? "Unedited control. Both saved files match in the checked fields."
          : "All checked fields match for this scene.";
    else {
      row.gap = Object.entries(gaps).find(([, s]) => s.split(" ").includes(title))?.[0];
      row.note =
        notes[aliases[title] ?? title] ??
        (row.error
          ? "Voxelbox rejected the command. The shape changed in MagicaVoxel."
          : item.world
            ? "The part placement differs. Compare the object coordinates in the table."
            : "The bounds, placement or colors of the cells changed. The grid shows local coordinates.");
      assert.ok(row.gap, id);
    }
    rows.push(row);
  }
  return { sections, rows };
}
const dimension = (state) => state.size ?? state.objects + " obj. / " + state.groups + " grp.";
function table({ rows }) {
  const results = rows.filter((r) => r.key !== "QA");
  const count = (condition) => results.filter(condition).length;
  const lines = [
    "# REF-06 · Saved files by pair",
    "",
    "[Method and commands](REF-06.md) · [Open the comparison](../out/Actions.html) · [Source VOX files and F1 responses](measurements.zip)",
    "",
    "The link in the first column opens that pair in the viewer. MagicaVoxel data comes first, then Voxelbox. The number of occupied cells is in parentheses. For a scene, unique occupied positions after overlapping are counted. Shape Δ is the number of coordinates occupied on one side only. Index Δ is the number of shared positions with different color numbers. Bounds, position and palette are compared separately.",
    "",
    "The table has " +
      results.length +
      " pairs, including " +
      count((r) => r.title === "Base") +
      " unchanged controls. Differences were found in " +
      count((r) => !r.delta.same) +
      " pairs. “Rejected” means an error message in the Voxelbox F1 console. Identical geometry alone does not establish that links, keys and settings are equal.",
    "",
  ];
  for (const [key, title] of Object.entries(sections).slice(1)) {
    lines.push(
      "## " + title,
      "",
      "| Action | MagicaVoxel | Voxelbox | Shape Δ | Index Δ | Notes | Result |",
      "|---|---|---|---:|---:|---|---|",
    );
    for (const { id, command, a, b, delta: d, error, gap } of results.filter((r) => r.key === key)) {
      const extra = [
        error && "Rejected",
        a.pose !== b.pose && "Center " + a.pose + " → " + b.pose,
        d.palette.length && "Palette " + d.palette.join(","),
        d.metadata && !a.size && "Structure or pose",
      ].filter(Boolean);
      const state = (s) => dimension(s) + " (" + s.points.length + ")";
      lines.push(
        "| [`" +
          command.replaceAll("|", "∣") +
          "`](../out/Actions.html#" +
          id +
          ") | " +
          state(a) +
          " | " +
          state(b) +
          " | " +
          d.shape +
          " | " +
          d.tint +
          " | " +
          (extra.join(" · ") || "—") +
          " | " +
          (d.same ? "Match" : "GAP-" + gap) +
          " |",
      );
    }
    lines.push("");
  }
  return lines.join("\n");
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const data = projectPairs(await readFile(new URL("../../parity/measurements.zip", import.meta.url)));
  const path = new URL("../../parity/REF-06-results.md", import.meta.url);
  if (process.argv[2] === "--write") await writeFile(path, table(data));
  else
    assert.equal(
      await readFile(path, "utf8"),
      table(data),
      "Refresh the measurements table using --write",
    );
  console.log(
    "Verified",
    data.rows.length,
    "pairs including",
    probes.length,
    "gesture and exchange examples",
  );
}
