# TS-15. Independent check after moving to TypeScript

The check refers to the start of the review, event 1043. The findings were passed to Lead for fixing and a rerun. Node was run, without browsers. 25 tests passed in five existing sets.

```sh
node --import ./scripts/ts-register.mjs --test --test-concurrency=1 test/document-worker.test.js test/editor-filter-messages.test.js test/file-save.test.js test/components.test.js test/project.test.js
```

## P1. A file with a saved camera angle of a distant model stopped opening

In [project.ts](../src/io/project.ts), the slot check applied the coordinate limit of the local camera to world coordinates. For an allowed model position `[1010000, 0, 0]`, a slot with target `[1010000, 0, -8]` resulted. When loaded through [viewpoints](../src/view/viewpoints.ts), this is a correct local target `[8, 8, 0]`. The old JS decoder read the same bytes, the new one rejected the whole project. The shape check of a saved camera angle should be separated from the limits of the current view.

Reproduction from the root via `node --import ./scripts/ts-register.mjs --input-type=module`. After the fix, Lead repeated the check before handing off to QA. Both decoders read the file and returned the same slot coordinates.

```js
import { VoxelDocument } from "./src/model/document.ts";
import { VoxelVolume } from "./src/model/volume.ts";
import { initialData, evaluateGraph } from "./src/scene/graph.ts";
import { encodeWorkspace, decodeWorkspace } from "./src/io/project.ts";
import { OrbitCamera } from "./src/view/camera.ts";
import { viewpoints } from "./src/view/viewpoints.ts";
const scene = initialData(new VoxelDocument(new VoxelVolume([16, 16, 16])));
scene.nodes[0].t = [1010000, 0, 0];
const camera = new OrbitCamera([16, 16, 16]);
const graph = evaluateGraph(scene);
const views = viewpoints({
  camera,
  isWorld: () => false,
  getProject: () => ({ activeId: "n1", active: graph.items[0], graph }),
});
scene.cameras[0] = views.snapshot();
console.log(views.load(scene.cameras[0]), camera.target);
console.log(decodeWorkspace(encodeWorkspace(scene)).data.cameras[0].target);
```

## P2. JSON validation let fields of an incompatible type through

Into version 2 JSON I substituted `layers[0].color = {toString: 1}` and `patterns = [{name: "stamp", sourceId: null, model: models[0]}]`. Both the direct path and `prepareDocument → structuredClone(result, {transfer}) → restoreDocument` left an object instead of a number and null instead of an optional string. The `layer.color.toString(16)` call from [render-layers.ts](../src/ui/render-layers.ts) failed with a TypeError. This bug was present in JS too. The check in [graph.ts](../src/scene/graph.ts) must guarantee an integer RGB from 0 to 0xffffff for a given color. Old empty stamp references can be converted to undefined in the decoder.

## P2. The declaration check misses expression types

I independently traversed, through the TypeScript API, 66,026 nodes of field and index access, calls, constructors, await, ternary and binary expressions and non-null assertions. I checked `TypeFlags.Any` and, separately, the type strings for nested collections.

- `Array.isArray` gave elements of type `any` in coordinate and size checks in model/volume, model/camera-data, scene/transform, io/mesh-profile and in io/animation-rate. The existing `isList` is suitable.
- `instanceof THREE.Mesh` and `THREE.Line` in view/viewport left geometry and material without a concrete type. In ui/components, counting materials via `Object.values(value ?? {})` hit the overload with `any[]`. Five empty `new Map()` had implicit `any` parameters before being assigned to typed fields.
- Results of JSON.parse and reads from IndexedDB arrived as unknown. In browser APIs, including WebGL and postMessage, the standard library itself contains any. Application declarations are checked separately from these signatures. I found no double casts through unknown and no non-null assertion operators in the checked files.

## P3. Component transfer boundary

In [component-transfer.ts](../src/io/component-transfer.ts), packing processes models and copies the other fields. With `scene.patterns = [{name: "stamp", doc: new VoxelDocument()}]`, after `packScene → structuredClone(data, {transfer}) → unpackScene` the model keeps the VoxelDocument class, while the stamp document becomes a plain object. validateScene rejects the result. Current calls for components already exclude stamps. It is enough to explicitly exclude patterns from the returned package and its type. For full projects there is a separate [document-transfer.ts](../src/io/document-transfer.ts).

The filters check input and output through [filter-messages.ts](../src/editor/filter-messages.ts). In the other internal workers, the `MessageEvent<T>` annotation states the receiver's expectation, while the `self.postMessage` call by itself does not check it against the sender. To reconcile them, a shared response type and `satisfies` at the send site are enough. I found no discrepancies in actually sent fields on regular paths.

## Repeat acceptance

After the audit, reading of the world camera, the layer RGB check, normalization of old stamp references and typing of data crossing Worker boundaries were fixed. Component packing excludes stamps. The VBOX format keeps them with geometry. [Reading regressions](../test/workspace-validation.test.js) and the [remote camera](../test/native-camera.test.js) check both decoders. The [whole tree check](../scripts/check-types.mjs) now also traverses expressions and the types of created collections. [Final scheme](TYPESCRIPT.md).
