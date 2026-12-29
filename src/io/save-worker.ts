import type { DocumentPacket } from "./document-transfer.ts";
import { errorText } from "../model/values.ts";
import { restoreDocument } from "./document-transfer.ts";
import { encodeWorkspace } from "./project.ts";

self.onmessage = async ({ data: packet }: MessageEvent<DocumentPacket>) => {
  try {
    const { data, view } = await restoreDocument(packet);
    const bytes = encodeWorkspace(data, view);
    self.postMessage({ bytes }, { transfer: [bytes.buffer] });
  } catch (error) {
    self.postMessage({ error: errorText(error) || "Не удалось сохранить проект." });
  }
};
