import { setNames, type Names } from "../model/names.ts";
import { errorText } from "../model/values.ts";
import type { VoxScene } from "./vox-scene.ts";
import type { PackedScene } from "./component-transfer.ts";
import type { ImportOptions, ImportSource } from "./import-scene-read.ts";
import type { SettingsOptions } from "./native-settings-read.ts";
export type ComponentRequest =
  | { task: "export"; data: PackedScene<VoxScene>; options?: Parameters<typeof encodeProfile>[1] }
  | { task: "insert"; file: File; options: ImportOptions }
  | { task: "recover" | "read"; file: File; options?: SettingsOptions };
export type ComponentMessage = { request: ComponentRequest; names: Names };
export type ComponentReplies = {
  read: Extracted;
  recover: Extracted | { data: PackedScene; warnings: string[] };
  insert: ImportSource;
  export: { bytes: Uint8Array<ArrayBuffer> };
};
export type ComponentError = { error: string };
import { extractComponents, recoverComponents, type Extracted } from "./component-read.ts";
import { encodeProfile } from "./component-profile.ts";
import { packScene, unpackScene } from "./component-transfer.ts";
import { readSceneImport } from "./import-scene-read.ts";

self.onmessage = async ({ data: { request, names } }: MessageEvent<ComponentMessage>) => {
  setNames(names);
  try {
    if (request.task === "export") {
      const { data, options } = request;
      const bytes = encodeProfile(await unpackScene(data), options);
      self.postMessage({ bytes } satisfies ComponentReplies["export"], { transfer: [bytes.buffer] });
      return;
    }
    const { file, task, options } = request;
    const limit = /\.(vox|vbox)$/i.test(file.name) ? 128 : 8;
    if (file.size > limit * 1024 * 1024) throw Error("Размер файла превышает " + limit + " МиБ.");
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (task === "insert") {
      const { transfer, ...result } = await readSceneImport(bytes, options);
      self.postMessage(result satisfies ComponentReplies["insert"], { transfer });
      return;
    }
    if (task === "read") {
      self.postMessage(extractComponents(bytes, options) satisfies ComponentReplies["read"]);
      return;
    }
    const result = recoverComponents(bytes);
    if (!("data" in result)) self.postMessage(result satisfies ComponentReplies["recover"]);
    else {
      const packed = await packScene(result.data);
      self.postMessage(
        { data: packed.data, warnings: result.warnings } satisfies ComponentReplies["recover"],
        { transfer: packed.transfer },
      );
    }
  } catch (error) {
    self.postMessage({
      error: error instanceof SyntaxError ? "Файл JSON повреждён." : errorText(error),
    } satisfies ComponentError);
  }
};
