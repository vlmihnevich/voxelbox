import type { DocumentFormat } from "./document-transfer.ts";
import { errorText } from "../model/values.ts";
import { prepareDocument } from "./document-transfer.ts";

self.onmessage = async ({
  data: { source, format },
}: MessageEvent<{ source: Uint8Array | Blob; format: DocumentFormat }>) => {
  try {
    const bytes = source instanceof Uint8Array ? source : new Uint8Array(await source.arrayBuffer());
    self.postMessage({ parsing: true });
    const { result, transfer } = prepareDocument(bytes, format);
    self.postMessage({ result }, { transfer });
  } catch (error) {
    self.postMessage({ error: errorText(error) || "Не удалось прочитать проект." });
  }
};
