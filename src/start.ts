// Keep direct handbook URLs usable before WebGL has been initialized.
// A reader opened from the editor sits above the same canvas and journal.
import type { EditorAction } from "./ui/manual/request.ts";
import { isPortable, manualHref } from "./ui/manual/request.ts";
import { helpAtFocus, watchIntent } from "./ui/coach/context.ts";
import { currentKeys } from "./ui/coach/commands.ts";
import { isRecord } from "./model/values.ts";
import { applyAppearance } from "./ui/appearance.ts";
import { installLanguages } from "./ui/i18n/index.ts";
import { currentExample } from "./ui/example-link.ts";

const portable = isPortable();
watchIntent();
const originalTitle = document.title;
installLanguages();
const handbook = document.createElement("dialog");
handbook.id = "manual";
handbook.setAttribute("aria-label", "Руководство Voxelbox");
document.body.append(handbook);
const entry = portable ? location.pathname + location.search : "/";
let unmount: (() => void) | undefined;
let session: Promise<typeof import("./app.ts")> | undefined;
let pending = false;
let bookmark = manualHref();
let scrollPosition = 0;

function reading() {
  const path = portable ? location.hash.slice(1) : location.pathname;
  return /^\/docs(?:[/?#]|$)/.test(path);
}
function launch(action: EditorAction = "editor") {
  if (reading()) {
    bookmark = portable ? location.hash : location.pathname + location.search;
    scrollPosition = document.getElementById("manual-scroll")?.scrollTop ?? 0;
    history.pushState(null, "", entry + currentExample());
  }
  unmount?.();
  unmount = undefined;
  if (handbook.open) handbook.close();
  document.title = originalTitle;
  session ??= import("./app.ts");
  if (action !== "editor") void session.then((editor) => editor.lessonAction(action));
}
async function syncRoute(restore = 0, control = "", fallback = "") {
  if (!reading()) return launch();
  if (handbook.open || pending) return;
  pending = true;
  if (!session) applyAppearance();
  handbook.textContent = "Открываем руководство…";
  handbook.showModal();
  try {
    const { mountManual, helpRoute } = await import("./ui/manual/index.tsx");
    const editor = session ? await session : undefined;
    if (reading() && handbook.open) {
      const path = control ? helpRoute(control, fallback) : "";
      if (path) {
        const dest = new URL(path, location.href);
        const here = new URL(portable ? bookmark.slice(1) : bookmark, location.href);
        if (dest.pathname === here.pathname) {
          for (const key of ["format", "container", "fps", "seconds", "view", "scene"]) {
            const value = here.searchParams.get(key);
            if (value) dest.searchParams.set(key, value);
          }
        }
        history.replaceState(null, "", (portable ? "#" : "") + dest.pathname + dest.search);
        restore = 0;
      }
      handbook.replaceChildren();
      unmount = mountManual(handbook, {
        portable,
        launch,
        restore,
        hints: editor?.currentKeys() ?? currentKeys(),
      });
    }
  } catch (error) {
    console.error(error);
    handbook.textContent = "Не удалось загрузить руководство. ";
    const back = document.createElement("button");
    back.textContent = "Вернуться в редактор";
    back.onclick = () => launch();
    handbook.append(back);
  } finally {
    pending = false;
  }
}
function openManual(recipes = false, control = "", fallback = "", returning = false) {
  if (handbook.open || (!control && !returning && document.querySelector("dialog[open]"))) return;
  window.dispatchEvent(new Event("voxelbox-coach-close"));
  history.pushState(null, "", recipes ? manualHref("recipes") : bookmark);
  void syncRoute(recipes ? 0 : scrollPosition, control, fallback);
}
handbook.oncancel = (event) => {
  event.preventDefault();
  launch();
};
document.getElementById("read-guide")?.addEventListener("click", () => openManual());
window.addEventListener("voxelbox-manual", () => openManual());
window.addEventListener("voxelbox-recipes", () => openManual(true));
window.addEventListener("voxelbox-coach-return", (e) => {
  if (e instanceof CustomEvent) {
    const request: CustomEvent<unknown> = e;
    if (typeof request.detail === "string" && request.detail) {
      const url = new URL(portable ? bookmark.slice(1) : bookmark, location.href);
      url.searchParams.delete("section");
      url.searchParams.set("control", request.detail);
      bookmark = (portable ? "#" : "") + url.pathname + url.search;
      scrollPosition = 0;
    }
  }
  openManual(false, "", "", true);
});
window.addEventListener("voxelbox-help", (event) => {
  if (!(event instanceof CustomEvent)) return;
  const signal: CustomEvent<unknown> = event;
  if (typeof signal.detail === "string") openManual(false, signal.detail);
  if (
    isRecord(signal.detail) &&
    typeof signal.detail.id === "string" &&
    typeof signal.detail.fallback === "string"
  )
    openManual(false, signal.detail.id, signal.detail.fallback);
});
window.addEventListener("popstate", () => void syncRoute());
window.addEventListener("hashchange", () => void syncRoute());
window.addEventListener(
  "keydown",
  (event) => {
    if (
      event.code === "F1" &&
      event.shiftKey &&
      !event.altKey &&
      !event.ctrlKey &&
      !event.metaKey &&
      !handbook.open
    ) {
      event.preventDefault();
      event.stopImmediatePropagation();
      const { id, fallback } = helpAtFocus();
      openManual(false, id, fallback);
    }
  },
  true,
);
void syncRoute();
