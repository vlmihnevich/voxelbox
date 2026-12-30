import { gallery, type ExamplePlan, type WorldScale } from "../scene/examples.ts";
import { errorText } from "../model/values.ts";
import { packDocument, type DocumentPacket } from "./document-transfer.ts";

export type ExampleItem = { id: string; name: string; scale?: WorldScale };
export type ExampleRequest = { id: string; plan: ExamplePlan };
export type ExampleReply =
  { items: ExampleItem[] } | { name: string; result: DocumentPacket } | { error: string };

// A gallery only needs labels and previously rendered covers. Build the
// chosen scene once, then transfer its sparse chunks to the actual editor.
const send = (reply: ExampleReply, transfer: ArrayBuffer[] = []) =>
  self.postMessage(reply, { transfer });
send({ items: gallery.map(({ create, ...item }) => item) });
self.onmessage = ({ data }: MessageEvent<ExampleRequest>) => {
  try {
    const item = gallery.find(({ id }) => id === data.id);
    if (!item) throw Error("Такого примера нет.");
    const { result, transfer } = packDocument(item.create(data.plan));
    send({ name: item.name, result }, transfer);
  } catch (error) {
    send({ error: errorText(error) || "Не удалось создать пример." });
  }
};
