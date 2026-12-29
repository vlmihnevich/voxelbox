import type { VoxelizeOptions } from "./mesh-voxelize.ts";
import { errorText } from "../model/values.ts";
export type MeshRequest =
  | { archive: File }
  | {
      file: File;
      materials?: File;
      textures: File[];
      options: VoxelizeOptions & { useTextures: boolean };
    };
import { parseOBJ, parsePLY } from "./mesh-read.ts";
import { voxelize } from "./mesh-voxelize.ts";
import { decodeTextures } from "./mesh-assets.ts";
import { unpackMesh } from "./mesh-archive.ts";

self.onmessage = async ({ data }: MessageEvent<MeshRequest>) => {
  try {
    if ("archive" in data) {
      self.postMessage({ files: await unpackMesh(data.archive) });
      return;
    }
    const { file, materials, textures, options } = data;
    const mesh = /\.obj$/i.test(file.name)
      ? parseOBJ(
          await file.text(),
          materials ? await materials.text() : "",
          options.useTextures ? await decodeTextures(textures) : null,
          materials?.name,
        )
      : parsePLY(new Uint8Array(await file.arrayBuffer()));
    const result = voxelize(mesh, options);
    self.postMessage(result, { transfer: [result.indices.buffer, result.palette.buffer] });
  } catch (error) {
    self.postMessage({ error: errorText(error) });
  }
};
