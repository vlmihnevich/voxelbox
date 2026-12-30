# Scene and exchange

## Exchange boundary between modules

`encodeSceneVox(data)` → Uint8Array and `decodeSceneVox(bytes)` → {data,warnings:string[]} live in src/io/vox-scene.ts. The decoder also accepts flat files. The original strict encodeVox / decodeVox keep their contracts. World structures reach the codec as a single snapshot. It contains no editor class or interface elements. Losing properties requires warnings. Damage requires an error before the document is replaced.

```js
const data = {
  palette: Uint32Array.from(/* 256 indices including zero */[]),
  materials: {}, render: {}, cameras: {}, notes: [], // notes — up to 256 lines, cameras — object {0:snapshot,...}
  environment: null, // or validated bytes of a local HDR and the file name
  patterns: [], // library entries with a model and an optional sourceId reference
  layers: [{id:0, name:"Layer 1", visible:true, locked:false}],
  models: new Map([["m1", voxelDocument]]), // a VoxelDocument per model with its own grid ≤256³
  nodes: [{
    id:"n1", parent:null, name:"Object 1", layer:0, visible:true, locked:false,
    model:"m1", // null for a group, groupRef links group definitions
    t:[0,0,16], r:[1,2,3],
    keys:[], // {frame:integer, t:[x,y,z], r:[a,b,c]}
    shapes:[], // {frame:integer, model:"m1"}
  }],
  timeline: {start:0, end:60, fps:12, loop:true, interpolate:false}
}
```

- A layer has an integer id ≥ 0. Object and model references are strings. The scene root is notional and is not in nodes. All top-level elements have parent=null. If a VOX root node stores a meaningful transform, a group can be introduced. The order of objects determines overlap, the upper ones are displayed last.
- The rotation in r gives three signed numbers of source axes, one per row of the transform. For example, [2,-1,3] maps (x,y,z) to (y,-x,z). Mirroring is allowed. The vector t is an integer position relative to the parent. The rotation center of geometry in local coordinates is floor(size/2). The transform acts on cell centers. On mirroring, the coordinate of the left edge of cell x becomes −x−1. By default a new model stands in the world with the offset [0,0,floor(sizeZ/2)]. For cameras, exchange uses world coordinates without shift, origin=[0,0,0].
- Materials, palette, render parameters, notes and camera slots are at the project level. In each model document they are available through shared references. For VOX we write one visible composition per model. Separate stacks inside models are fully preserved in .vbox. World layers are independent of these stacks.
- Empty keys and shapes arrays mean a static object. When keys exist, the base state applies before the first key. The keys themselves hold full values. One entity cannot have two keys of one type with the same frame. A reference from shapes points to an editable model in models. The frame exchange range is 0–360. The limits of a particular codec are reported on import.
