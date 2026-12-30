import { names } from "../model/names.ts";
import { abortReason } from "./controls.ts";
import type {
  ComponentRequest,
  ComponentMessage,
  ComponentReplies,
  ComponentError,
} from "../io/component-worker.ts";
import type { Project } from "../scene/project.ts";
import { query } from "./controls.ts";
import { errorText } from "../model/values.ts";

export type RecoveryReply = ComponentReplies["recover"];
type Process = <T extends ComponentRequest>(
  request: T,
  transfer?: Transferable[],
) => Promise<ComponentReplies[T["task"]]>;
type Task = (actions: {
  process: Process;
  guard: () => void;
  checkpoint: () => Promise<void>;
}) => Promise<void>;

// One worker per operation. Closing the modal cancels parsing, encoding or
// unpacking without allowing a late result to modify a different project.
export function componentJob(dialog: HTMLDialogElement, getProject: () => Project) {
  const fieldset = query<HTMLFieldSetElement>(dialog, "fieldset");
  const submit = query<HTMLButtonElement>(dialog, "[type=submit]");
  const notice = query(dialog, "[role=alert]");
  let pending: AbortController | undefined;
  function cancel() {
    pending?.abort();
    pending = undefined;
    fieldset.disabled = false;
  }
  dialog.addEventListener("voxelbox-dialog-open", cancel);
  dialog.addEventListener("close", () => {
    if (!dialog.open) cancel();
  });
  dialog.addEventListener("cancel", cancel);
  return async (message: string, action: Task) => {
    cancel();
    const project = getProject(),
      before = project.current;
    const controller = (pending = new AbortController());
    const { signal } = controller;
    let last = performance.now();
    fieldset.disabled = submit.disabled = true;
    notice.textContent = "";
    const state = query(dialog, "[role=status]");
    state.textContent = message;
    function guard() {
      signal.throwIfAborted();
      if (!dialog.open || getProject() !== project || project.current !== before)
        throw Error("Проект изменился. Повторите операцию.");
    }
    async function checkpoint() {
      guard();
      if (performance.now() - last < 7) return;
      if (globalThis.scheduler?.yield) await globalThis.scheduler.yield();
      else await new Promise((resolve) => setTimeout(resolve, 0));
      last = performance.now();
      guard();
    }
    async function process<T extends ComponentRequest>(request: T, transfer: Transferable[] = []) {
      guard();
      const worker = new Worker(new URL("../io/component-worker.ts", import.meta.url), {
        type: "module",
      });
      const reply = new Promise<ComponentReplies[T["task"]]>(
        (resolve, reject: (reason: unknown) => void) => {
          worker.onmessage = ({ data }: MessageEvent<ComponentReplies[T["task"]] | ComponentError>) =>
            "error" in data ? reject(Error(data.error)) : resolve(data);
          worker.onerror = (event) => reject(Error(event.message || "Не удалось прочитать данные."));
          signal.addEventListener("abort", () => reject(abortReason(signal)), { once: true });
          worker.postMessage({ request, names: names() } satisfies ComponentMessage, transfer);
        },
      );
      try {
        const data = await reply;
        guard();
        return data;
      } finally {
        worker.terminate();
      }
    }
    try {
      await action({ process, checkpoint, guard });
    } catch (error) {
      if (!signal.aborted) notice.textContent = errorText(error);
    } finally {
      if (pending === controller) {
        pending = undefined;
        fieldset.disabled = submit.disabled = false;
        state.textContent = "";
      }
    }
  };
}
