import { icon, type IconName } from "../icons.ts";

type IndicatorOptions = {
  target: HTMLElement;
  title: string;
  description: string;
  shortcut?: string;
  position: number;
  total: number;
  onStep(delta: number): void;
  onReturn(): void;
  onClose(): void;
};

function part(name: string, text = "") {
  const node = document.createElement("div");
  node.className = "coach-" + name;
  node.textContent = text;
  return node;
}

function control(name: string, glyph: IconName, label: string, run: () => void) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.action = name;
  button.setAttribute("aria-label", label);
  button.append(icon(glyph));
  button.onclick = run;
  return button;
}

function card(options: IndicatorOptions) {
  const { position, total, shortcut, onStep } = options;
  const tip = part("tip");
  tip.setAttribute("role", "region");
  tip.setAttribute("aria-labelledby", "coach-title");
  const heading = part("heading");
  const title = part("title", options.title);
  title.id = "coach-title";
  heading.append(title);
  if (shortcut) {
    const key = document.createElement("kbd");
    key.textContent = shortcut;
    heading.append(key);
  }
  heading.append(control("close", "close", "Закрыть подсказку", options.onClose));

  const description = part("description", options.description);
  description.id = "coach-description";
  description.setAttribute("role", "status");
  const actions = part("actions");
  const back = control("return", "book", "К уроку", options.onReturn);
  back.append("К уроку");
  actions.append(back);
  if (total > 1) {
    const previous = control("prev", "prev", "Предыдущий шаг", () => onStep(-1));
    const next = control("next", "next", "Следующий шаг", () => onStep(1));
    previous.disabled = position <= 1;
    next.disabled = position >= total;
    actions.append(previous, part("count", position + " из " + total), next);
  }
  tip.append(heading, description, actions);
  return tip;
}

const clamp = (value: number, from: number, to: number) => Math.max(from, Math.min(to, value));
const px = (value: number) => value + "px";

// All geometry below is local to the fixed top layer. Ancestor CSS zoom can
// differ from the viewport scale, e.g. a popup in the resized inspector.
function place(
  target: HTMLElement,
  layer: HTMLElement,
  ring: HTMLElement,
  tip: HTMLElement,
  clips: HTMLElement[],
) {
  const viewport = window.visualViewport;
  const bounds = layer.getBoundingClientRect();
  const zoom = bounds.width / layer.offsetWidth || 1;
  const x = ((viewport?.offsetLeft ?? 0) - bounds.left) / zoom;
  const y = ((viewport?.offsetTop ?? 0) - bounds.top) / zoom;
  const width = (viewport?.width ?? innerWidth) / zoom;
  const height = (viewport?.height ?? innerHeight) / zoom;
  // A numeric value, its slider and their shared label are a single
  // setting. Leave the label readable while pointing at the actual field.
  const region = target.closest(".rt-field, #view-camera-pane label") ?? target;
  const rect = region.getBoundingClientRect();
  let x1 = x,
    x2 = x + width,
    y1 = y,
    y2 = y + height;
  for (const parent of clips) {
    // The tool rail can be reparented below the viewport on resize.
    if (!parent.contains(target)) continue;
    const clip = parent.getBoundingClientRect();
    x1 = Math.max(x1, (clip.left - bounds.left) / zoom);
    x2 = Math.min(x2, (clip.right - bounds.left) / zoom);
    y1 = Math.max(y1, (clip.top - bounds.top) / zoom);
    y2 = Math.min(y2, (clip.bottom - bounds.top) / zoom);
  }
  const left = clamp((rect.left - bounds.left) / zoom, x1, x2);
  const right = clamp((rect.right - bounds.left) / zoom, x1, x2);
  const top = clamp((rect.top - bounds.top) / zoom, y1, y2);
  const bottom = clamp((rect.bottom - bounds.top) / zoom, y1, y2);
  const label = target.closest("label");
  const caption = label ? clamp((rect.top - label.getBoundingClientRect().top) / zoom, 0, 28) : 0;
  const owner = layer.parentElement;
  const panel = owner && owner !== document.body ? owner.getBoundingClientRect() : null;
  ring.hidden = left >= right || top >= bottom;
  ring.style.left = px(left - 2);
  ring.style.top = px(top - 2);
  ring.style.width = px(right - left + 4);
  ring.style.height = px(bottom - top + 4);

  const margin = 10;
  const gap = 16;
  const spaceLeft = left - x - margin - gap;
  const spaceRight = x + width - right - margin - gap;
  const spaceAbove = top - caption - y - margin - gap;
  const spaceBelow = y + height - bottom - margin - gap;
  const cx = (left + right) / 2;
  const cy = (top + bottom) / 2;
  // Point outwards from a dialog so the rest of an axis row stays usable.
  const preferLeft =
    panel && Math.min(spaceLeft, spaceRight) >= 244
      ? cx < (panel.left + panel.width / 2 - bounds.left) / zoom
      : spaceLeft > spaceRight;
  const horizontal = preferLeft ? spaceLeft : spaceRight;
  const vertical = Math.max(spaceAbove, spaceBelow);
  // Open inward from the side docks, vertically from the toolbars. A broad
  // target such as the viewport can still have a usable, narrower side dock.
  const beside =
    (horizontal >= 164 && vertical < 160) ||
    (horizontal >= 244 && top > y + 40 && bottom < y + height - 30);
  const side = beside ? (preferLeft ? "left" : "right") : spaceAbove > spaceBelow ? "above" : "below";
  const w = Math.min(302, beside ? horizontal : width - margin * 2);
  tip.dataset.side = side;
  tip.style.width = px(w);
  tip.style.maxHeight = px(Math.max(94, beside ? height - margin * 2 : vertical));
  const h = tip.offsetHeight;
  // Leave the panel's own border and short axis labels unobstructed.
  const edge =
    panel && beside
      ? clamp((preferLeft ? rect.left - panel.left : panel.right - rect.right) / zoom - 5, 0, 28)
      : 0;
  const tx = clamp(
    beside ? (preferLeft ? left - gap - edge - w : right + gap + edge) : cx - w / 2,
    x + margin,
    x + width - w - margin,
  );
  const anchor = panel
    ? Math.min(cy - 18, Math.max((panel.top - bounds.top) / zoom, cy - h / 2))
    : cy - h / 2;
  const ty = clamp(
    beside ? anchor : side === "above" ? top - caption - gap - h : bottom + gap,
    y + margin,
    y + height - h - margin,
  );
  tip.style.left = px(tx);
  tip.style.top = px(ty);
  tip.style.setProperty("--pin", px(beside ? clamp(cy - ty, 17, h - 17) : clamp(cx - tx, 17, w - 17)));
}

export function indicate(options: IndicatorOptions): () => void {
  const { target } = options;
  const layer = part("indicator");
  layer.id = "coach-indicator";
  const ring = part("outline");
  ring.setAttribute("aria-hidden", "true");
  if (getComputedStyle(target).borderRadius === "50%") ring.style.borderRadius = "50%";
  const tip = card(options);
  layer.append(ring, tip);

  // Remain inside the popup's focus / outside-click boundary, including a
  // modal dialog's inert subtree. Manual popovers escape clipping and never
  // dismiss the owner's menu when opening.
  const host =
    target.closest(
      'dialog[open], .popup, [data-slot="menubar-content"], [data-slot="popover-content"], [role="menu"]',
    ) ?? document.body;
  layer.popover = "manual";
  host.append(layer);
  layer.showPopover?.();
  const description = "coach-description";
  target.setAttribute(
    "aria-describedby",
    [target.getAttribute("aria-describedby"), description].filter(Boolean).join(" "),
  );
  // The lesson controls are not commands of the containing menu or form.
  layer.addEventListener("click", (event) => event.stopPropagation());
  layer.addEventListener("mousedown", (event) => {
    if (event.target instanceof Element && event.target.closest("button")) event.preventDefault();
  });
  layer.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") event.stopPropagation();
  });

  let frame = 0;
  const clips: HTMLElement[] = [];
  const update = () => {
    frame = 0;
    if (target.isConnected && layer.isConnected) place(target, layer, ring, tip, clips);
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  const resize = new ResizeObserver(schedule);
  const moves = new MutationObserver(schedule);
  resize.observe(tip);
  let fixed = false;
  for (let node: HTMLElement | null = target; node; node = node.parentElement) {
    if (!fixed) {
      const css = getComputedStyle(node);
      if (node !== target && css.overflow !== "visible") clips.push(node);
      fixed = css.position === "fixed";
    }
    resize.observe(node);
    moves.observe(node, {
      attributes: true,
      attributeFilter: ["class", "style", "open", "hidden", "data-panel", "data-mode"],
      childList: true,
    });
  }
  const events = new AbortController();
  const { signal } = events;
  window.addEventListener("resize", schedule, { signal });
  window.addEventListener("toggle", schedule, { capture: true, signal });
  window.addEventListener("scroll", schedule, { capture: true, passive: true, signal });
  window.visualViewport?.addEventListener("resize", schedule, { signal });
  window.visualViewport?.addEventListener("scroll", schedule, { signal });
  update();
  return () => {
    events.abort();
    resize.disconnect();
    moves.disconnect();
    cancelAnimationFrame(frame);
    const ids = target
      .getAttribute("aria-describedby")
      ?.split(/\s+/)
      .filter((id) => id && id !== description);
    if (ids?.length) target.setAttribute("aria-describedby", ids.join(" "));
    else target.removeAttribute("aria-describedby");
    layer.remove();
  };
}
