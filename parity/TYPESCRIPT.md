# TypeScript in Voxelbox

The whole application, including the editor, decoders, workers and both display systems, is built from TypeScript. `src/` contains 227 TS modules, three TSX modules and two declaration files. A module has a single source. A JavaScript copy of the camera no longer has to be updated after an edit. Task history and build scripts, test scenarios and control readers live outside `src/`. Their original way of running is kept.

[Compiler options](../tsconfig.json) · [Type check](../scripts/check-types.mjs) · [Independent review](TS-REVIEW.md) · [Graphics runs](TS-GRAPHICS.md) · [Index](INDEX.md)

The menu bar and styling use typed TSX components on Radix. During development the server builds them on request, and the offline HTML keeps this module separate until first opened. The dependency graph check covers both extensions. No second JavaScript source has been added to the application.

## What the build checks

```sh
npm run typecheck
npm test
npm run test:e2e
npm run build
npm run test:offline
```

- `strict` turns on checks for missing values and forbids implicit parameter types. Additionally enabled are `exactOptionalPropertyTypes`, `noImplicitOverride`, `noImplicitReturns`, `noUnusedParameters`, `noUnusedLocals`, `noFallthroughCasesInSwitch`, `verbatimModuleSyntax` and `erasableSyntaxOnly`. Dependency declaration files are checked too.
- After tsc, a check through the compiler API runs. It walks the `src/**/*.ts` and `src/**/*.tsx` files and rejects an explicit `any` type, a double cast through `unknown` and disabled diagnostics. It separately checks the inferred types of declarations and expressions, including indexing, property access, created collections and results of async calls. This catches unset parameters on `new Map()` or an unbounded decoder result. GLSL source text and the `step="any"` string keep their meaning. The [negative tests](../test/typescript.test.js) use a separate temporary project.
- For quick diagnostics there is `node scripts/check-types.mjs scene/ editor/`. Acceptance uses the whole project. The [dependency check](../test/editor-architecture.test.js) analyzes executable imports after types are stripped, including worker modules. The working view must not load the path tracer, the OIDN filter or heavy converters.
- `npm run dev` converts TS into ES modules via esbuild on read. The [offline build](../scripts/build.mjs) removes annotations before parsing URLs and dynamic imports. So `typeof import(...)` stays a type query and does not activate the graphics module. When run from disk, resources and workers are available from the file itself.
- On Node.js with native TypeScript support, the direct commands from the reports work. For an older environment with `module.register` support, `--import ./scripts/ts-register.mjs` can be added to individual Node commands. The npm commands do this automatically. The path with built-in TS reading turned off was separately checked on 14 scenarios.

## Reproducible build

The [source archive](../out/Voxelbox-source.zip) contains the code, configuration, checks and Markdown with the ledger. It does not include installed dependencies or the output folder. Extract it, go into the `voxelbox` folder and run `npm ci`, `npm run build`, `npm test`. For development use `npm run dev`. `npm run source` recreates the archive. To deliver a complete package with videos and images, the project working directory with demos is used.

On a clean install with 17 packages from the lock file, 22 resources of the offline application and the history were reproduced. The order of resource output is fixed, and the calendar time for ZIP is taken from the latest event. Byte-level equality of files and all 389 tests with external samples were checked. A full `npm run typecheck` covered 18,263 declarations and 71,946 expressions.

## Data boundaries

| Area | Representation and check |
|---|---|
| [Coordinates](../src/model/volume.ts) | `Point` is a read-only triple. `Vec3` is a mutable triple. `Vec2` stores the pointer position. Two screen coordinates cannot accidentally become a position in space. |
| [Scene graph](../src/scene/graph.ts) | A model has a document and a matrix. A group contains descendants. The choice of a concrete type is checked before access to geometry. |
| [World gesture](../src/ui/world.ts) | A started action has a `kind` tag. Box, move, repeat and stamp have their own data. The panel cannot apply the offset of an unknown gesture. |
| [History](../src/editor/history.ts) | If a property was initially absent, Undo removes it. If it existed with an empty value, Undo restores it. A command without a list of blocks updates all geometry. An empty list means the geometry did not change. |
| [Workspace](../src/io/project.ts) | The incoming JSON record has type `unknown`. Fields, sizes, references, animation clock and layer color are checked first. An old empty stamp reference is read as an independent model. |
| [Camera](../src/model/camera-data.ts) | The position in a world slot and the allowed position of the current camera are checked separately. A change of coordinate system may return a distant object into the local range. |
| [Workers](../src/io/document-transfer.ts) | Geometry is passed in typed arrays. For components only the required part of the scene is passed. For a full project, the documents of the stamp library are returned. |
| [Interface](../src/ui/controls.ts) | A required element is checked for existence and, if needed, for the expected HTML tag. The absence of a not-yet-opened panel is allowed. |
| [Graphics](../src/webgl-queries.ts) | WebGL responses left undefined by the standard library are accepted as `unknown`, then checked according to the purpose of the query. The cache starts from typed collections. |

Where the absence of a value reflects an action, it was kept. A ray may miss a model, a group may have no parent, and the user may cancel a dialog. The ledger needs to distinguish the absence of a command from a result that cancels a whole stroke. Field names and the public API for such cases are compatible with saved documents.

## Migration check

The team first compared individual modules with the source JavaScript, then moved all imports, including worker URLs, to explicit `.ts` extensions. Development went by tasks TS-01…19. Historical events from before the language switch keep the file names as of the event.

- In the [camera check](../test/native-camera.test.js), a model slot at positions ±1,010,000 is restored through direct reading and passing buffers to a worker.
- The [format checks](../test/workspace-validation.test.js) set up a wrong layer color, an outdated empty reference, a missing library and the difference between a component package and a project.
- Loading of old catalog entries without sizes and model count was fixed separately. The [browser scenarios](../test/browser/projects.test.js) also check concurrent changes and rollback of a failed write.
- In a comparison of the source and translated versions on one test scene, 176,400 RGB components of the working view and six path-traced shapes matched. The results and limits of the measurement are described in the [graphics report](TS-GRAPHICS.md). The comparison with the original MagicaVoxel editor has its own [5% tolerance](NATIVE.md).
