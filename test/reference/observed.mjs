// Raw observer shared by QA-13, QA-14 and the archive verifier. It does not
// import the application, its scene graph, transformation code or VOX codec.
// Only read flat MAIN children used in this experiment.
export function observe(bytes) {
  const b = Buffer.from(bytes);
  if (b.toString("ascii", 0, 4) !== "VOX " || b.readUInt32LE(16) + 20 !== b.length)
    throw Error("Expected a complete VOX with an empty MAIN payload");
  const sizes = [],
    points = [],
    groups = [],
    poses = [],
    palette = [],
    models = [],
    transforms = [],
    shapes = [],
    hidden = [];
  for (let a = 20; a < b.length;) {
    const h = b.toString("ascii", a, a + 4),
      len = b.readUInt32LE(a + 4);
    const d = b.subarray(a + 12, a + 12 + len);
    a += 12 + len;
    let p = 0;
    const i = () => {
      p += 4;
      return d.readInt32LE(p - 4);
    };
    const s = () => {
      const size = i();
      p += size;
      return d.toString("utf8", p - size, p);
    };
    const list = (fn) => {
      const count = i();
      if (count < 0 || count > d.length / 4) throw Error("Invalid count");
      return Array.from({ length: count }, fn);
    };
    const dict = () => Object.fromEntries(list(() => [s(), s()]));
    if (h === "SIZE") sizes.push([i(), i(), i()]);
    if (h === "RGBA") {
      for (let k = 1; k <= 255; k++) palette[k] = d.readUIntBE(4 * (k - 1), 3);
    }
    if (h === "nGRP") {
      const id = i();
      dict();
      groups.push({ id, children: list(i) });
    }
    if (h === "XYZI") {
      const cells = [];
      points.push(cells);
      const n = i(),
        colors = {},
        xs = new Set();
      if (4 * n + 4 !== d.length) throw Error("Invalid XYZI");
      for (let j = 0; j < n; j++, p += 4) {
        const color = d[p + 3];
        cells.push([d[p], d[p + 1], d[p + 2], color]);
        colors[color] = (colors[color] ?? 0) + 1;
        if (color === 53) xs.add(d[p]);
      }
      models.push({ n, colors, x53: [...xs].sort((a, b) => a - b) });
    }
    if (h === "nTRN") {
      const id = i();
      const attr = dict();
      const child = i();
      i();
      const layer = i(),
        frames = list(dict);
      poses.push({ id, child, layer, frames, attr });
      if (layer >= 0) transforms.push({ id, child, layer, frames });
    }
    if (h === "nSHP")
      shapes.push({ id: i(), attributes: dict(), keys: list(() => ({ model: i(), ...dict() })) });
    if (h === "LAYR") {
      const id = i();
      if (dict()._hidden === "1") hidden.push(id);
    }
  }
  return { models, transforms, shapes, hidden, sizes, points, groups, poses, palette };
}

// Deliberately limited to the small, static reference scenes in REF-06.
// Walk the serialized graph in file order and transform the centres of
// cells. The first visible object at a position wins in these VOX 200 files.
export function staticView(bytes, world) {
  const { points, poses, groups, shapes, sizes, hidden, palette } = observe(bytes);
  const groupById = new Map(groups.map((g) => [g.id, g.children]));
  const trn = new Map(poses.map((p) => [p.id, p]));
  const geometry = new Map(shapes.map((s) => [s.id, s.keys]));
  const cells = new Map(),
    rows = [];
  let size, pose;
  function visit(node, parent, depth) {
    const tr = trn.get(node);
    if (!tr || depth > 4 || tr.frames.length !== 1) throw Error("Unexpected recording");
    const frame = tr.frames[0];
    const move = (frame._t ?? "0 0 0").split(" ").map(Number);
    const code = Number(frame._r ?? 4),
      x = code & 3,
      y = (code >> 2) & 3;
    const axes = [x, y, 3 - x - y];
    function place(coordinates) {
      return parent(
        axes.map((axis, i) => move[i] + ((code >> (i + 4)) & 1 ? -1 : 1) * coordinates[axis]),
      );
    }
    const children = groupById.get(tr.child);
    if (children) {
      for (const child of children) visit(child, place, depth + 1);
      return;
    }
    const keys = geometry.get(tr.child);
    if (keys.length !== 1) throw Error("Expected a static shape");
    const id = keys[0].model;
    const visible = tr.attr._hidden !== "1" && !hidden.includes(tr.layer);
    size = sizes[id].join("×");
    pose = place([0, 0, 0]).join();
    const orientation = place([1, 2, 3])
      .map((v, i) => v - place([0, 0, 0])[i])
      .join();
    rows.push([visible ? tr.layer : "hidden", pose, orientation, size].join("/"));
    if (world && !visible) return;
    for (const p of points[id]) {
      const xyz = p.slice(0, 3);
      const key = world
        ? place(xyz.map((n, i) => n + 0.5 - Math.floor(sizes[id][i] / 2)))
            .map(Math.floor)
            .join()
        : xyz.join();
      if (!cells.has(key)) cells.set(key, p[3]);
    }
  }
  visit(0, (p) => p, 0);
  return { cells, rows: rows.sort(), palette, size, pose, groups: groups.length - 1 };
}
