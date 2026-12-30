import { names } from "../model/names.ts";
import { abortReason } from "./controls.ts";
import type { DocumentPacket, DocumentFormat, DecodedDocument } from "../io/document-transfer.ts";
import { query } from "./controls.ts";
type Packet = DocumentPacket | { slab: true };
type Reply = { parsing: true } | { error: string } | { result: Packet };
type Source = Uint8Array | File;
import { decodeDocument, restoreDocument } from "../io/document-transfer.ts";

function progress(name: string, controller: AbortController) {
  const host = document.querySelector("dialog[open]") ?? document.body;
  const panel = document.createElement("div");
  panel.id = "document-progress";
  panel.className = "popup";
  panel.style.cssText = "left:50%;transform:translateX(-50%);bottom:42px;width:340px;padding:12px";
  panel.innerHTML = `
    <div class="row" style="justify-content:space-between">
      <div style="min-width:0">
        <h2 role="status">Чтение файла…</h2>
        <p style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--muted-foreground)"></p>
      </div>
      <button type="button" title="Отменить открытие (Esc)">Отмена</button>
    </div>
    <progress aria-label="Открытие проекта" style="width:100%;margin-top:8px"></progress>`;
  query(panel, "p").textContent = name;
  query(panel, "button").onclick = () => controller.abort();
  host.append(panel);
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape" || (document.querySelector("dialog[open]") ?? document.body) !== host)
        return;
      event.preventDefault();
      event.stopPropagation();
      controller.abort();
    },
    { capture: true, signal: controller.signal },
  );
  return panel;
}

async function parse(
  source: Source,
  format: DocumentFormat,
  signal: AbortSignal,
  heading: HTMLElement,
) {
  const worker = new Worker(new URL("../io/document-worker.ts", import.meta.url), { type: "module" });
  try {
    return await new Promise<Packet>((resolve, reject: (error: unknown) => void) => {
      signal.addEventListener("abort", () => reject(abortReason(signal)), { once: true });
      worker.onmessage = ({ data }: MessageEvent<Reply>) => {
        if ("parsing" in data) heading.textContent = "Проверка данных " + format.toUpperCase() + "…";
        else if ("error" in data) reject(Error(data.error));
        else resolve(data.result);
      };
      worker.onerror = worker.onmessageerror = (event: Event) => {
        event.preventDefault();
        reject(Error((event instanceof ErrorEvent && event.message) || "Не удалось прочитать проект."));
      };
      // File is immutable. Backups and catalog entries must remain readable
      // after cancellation, even if the input is a view into a larger buffer.
      if (source instanceof Uint8Array) {
        const bytes = new Uint8Array(source);
        worker.postMessage({ source: bytes, format, names: names() }, [bytes.buffer]);
      } else worker.postMessage({ source, format, names: names() });
    });
  } finally {
    worker.terminate();
  }
}

// A chain of microtasks can still block paint and input. Allow cancellation
// while rebuilding large imported files and procedural examples alike.
export function restoreCheckpoint(signal: AbortSignal, guard: () => void = () => {}) {
  let last = performance.now();
  return async () => {
    signal.throwIfAborted();
    if (performance.now() - last < 5) return;
    const scheduler:
      | {
          postTask(
            callback: () => void,
            options: { priority: "background"; signal: AbortSignal },
          ): Promise<unknown>;
        }
      | undefined = globalThis.scheduler;
    if (scheduler?.postTask) await scheduler.postTask(guard, { priority: "background", signal });
    else {
      await new Promise((resolve) => setTimeout(resolve, 0));
      signal.throwIfAborted();
      guard();
    }
    last = performance.now();
  };
}

export async function readDocument(
  source: Source,
  format: DocumentFormat,
  guard: () => void = () => {},
  name = source instanceof Uint8Array ? "" : source.name,
): Promise<DecodedDocument> {
  if ((source instanceof Uint8Array ? source.byteLength : source.size) < 512 * 1024) {
    const bytes = source instanceof Uint8Array ? source : new Uint8Array(await source.arrayBuffer());
    guard();
    return decodeDocument(bytes, format);
  }
  const controller = new AbortController();
  const panel = progress(name, controller);
  const heading = query(panel, "h2");
  function check() {
    controller.signal.throwIfAborted();
    guard();
  }
  try {
    const result = await parse(source, format, controller.signal, heading);
    check();
    heading.textContent = "Сборка моделей…";
    const restored = await restoreDocument(result, restoreCheckpoint(controller.signal, check));
    check();
    return restored;
  } finally {
    controller.abort();
    panel.remove();
  }
}
