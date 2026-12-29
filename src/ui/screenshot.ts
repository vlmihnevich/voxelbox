import type { Mode, RenderPanel, Refresh, EditorContext } from "./context.ts";
type Capture = { mode: Mode; draw: Refresh; render?: RenderPanel; download: EditorContext["download"] };
// Capture this editor only. Clone the visible DOM, materialize live form values
// and canvas pixels, and rasterize with the browser's own SVG layout engine.
function asURL(blob: Blob) {
  return new Promise<string>((resolve, reject: (reason: unknown) => void) => {
    const reader = new FileReader();
    reader.onload = () =>
      typeof reader.result === "string"
        ? resolve(reader.result)
        : reject(Error("Не удалось прочитать снимок."));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function screenshot({ draw, mode, render, download }: Capture) {
  if (mode === "render" && !render) throw Error("Дождитесь инициализации рендера.");
  const width = innerWidth,
    height = innerHeight;
  const view = document.body.cloneNode(true);
  if (!(view instanceof HTMLElement)) throw Error("Не удалось создать копию окна.");
  const nodes = [...document.body.querySelectorAll("*")],
    copies = [...view.querySelectorAll("*")];
  const rendered = mode === "render" && render ? await asURL(await render.snapshot()) : null;
  if (!rendered) draw();
  for (let i = 0; i < nodes.length; i++) {
    const el = nodes[i],
      copy = copies[i];
    if (!copy.parentElement) continue;
    if (el.matches("script,link,dialog:not([open]),[hidden],iframe,img[src^='blob:']")) {
      copy.remove();
      continue;
    }
    if (el instanceof HTMLInputElement) {
      if (el.type === "checkbox") copy.toggleAttribute("checked", el.checked);
      else if (el.type !== "file") copy.setAttribute("value", el.value);
    } else if (el instanceof HTMLTextAreaElement) copy.textContent = el.value;
    else if (el instanceof HTMLOptionElement) copy.toggleAttribute("selected", el.selected);
    else if (el instanceof HTMLCanvasElement) {
      if (!el.clientWidth || !el.clientHeight || (el.id === "viewport" && rendered)) {
        copy.remove();
        continue;
      }
      const img = document.createElement("img");
      img.src = el.id === "render-canvas" && rendered ? rendered : el.toDataURL();
      img.id = el.id;
      img.className = el.className;
      img.style.cssText = el.style.cssText;
      copy.replaceWith(img);
    }
    if (el.scrollTop || el.scrollLeft) {
      // SVG images do not inherit the scroll state of the original subtree.
      for (const c of copy.children)
        if (c instanceof HTMLElement || c instanceof SVGElement)
          c.style.translate = -el.scrollLeft + "px " + -el.scrollTop + "px";
    }
  }
  const box = document.createElement("div");
  box.setAttribute("xmlns", "http://www.w3.org/1999/xhtml");
  const css = document.createElement("style");
  const rules = Array.from(document.styleSheets, (style) =>
    Array.from(style.cssRules, (r) => r.cssText).join("\n"),
  );
  css.textContent =
    rules.join("\n") +
    "\n*{animation:none!important;transition:none!important;scrollbar-width:none!important}";
  box.append(css, view);
  const source =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    width +
    '" height="' +
    height +
    '">' +
    '<foreignObject width="100%" height="100%">' +
    new XMLSerializer().serializeToString(box) +
    "</foreignObject></svg>";
  const image = new Image();
  image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(source);
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw Error("Снимок недоступен.");
  ctx.drawImage(image, 0, 0);
  if (!ctx.getImageData(0, 0, 1, 1).data[3]) throw Error("Браузер не поддерживает снимок интерфейса.");
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw Error("Ошибка записи PNG.");
  download(blob, "Voxelbox-window.png");
}
