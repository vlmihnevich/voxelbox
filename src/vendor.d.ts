// Workers resolve these relative URLs directly, without the page's import map.
declare module "*/three/examples/jsm/libs/fflate.module.js" {
  export * from "three/examples/jsm/libs/fflate.module.js";
}
declare module "*/three/src/extras/lib/earcut.js" {
  export default function earcut(
    data: readonly number[],
    holeIndices?: readonly number[],
    dimension?: number,
  ): number[];
}
