import { translate } from "../i18n/locale.ts";
// Same Radix primitives and shadcn slots as the menu bar, anchored to an
// existing inspector button. The parent form owns its DOM and focus order.
import * as Menu from "@radix-ui/react-menu";
import { createRoot } from "react-dom/client";
import { Fragment } from "react";

export type ActionItem = {
  label: string;
  run(): void;
  note?: string;
  aspect?: number;
  separate?: boolean;
};

export function showActions(
  trigger: HTMLButtonElement,
  items: readonly ActionItem[],
  focus: "pointer" | "first" | "last",
  controller: AbortController,
) {
  const host = createRoot(document.createElement("div"));
  const close = () => controller.abort();
  controller.signal.addEventListener("abort", () => host.unmount(), { once: true });
  const restore = () => trigger.focus({ preventScroll: true });
  host.render(
    <Menu.Root open modal={false} onOpenChange={(open) => !open && close()}>
      <Menu.Anchor virtualRef={{ current: trigger }} />
      <Menu.Portal>
        <Menu.Content
          className="action-menu"
          data-slot="menubar-content"
          aria-label={trigger.getAttribute("aria-label") ?? trigger.title}
          align="end"
          sideOffset={5}
          collisionPadding={8}
          loop
          onCloseAutoFocus={(event) => event.preventDefault()}
          onEscapeKeyDown={restore}
          onInteractOutside={(event) => {
            if (event.target instanceof Node && trigger.contains(event.target)) event.preventDefault();
          }}
          onFocus={(event) => {
            if (event.target !== event.currentTarget || focus === "pointer") return;
            const rows = event.currentTarget.querySelectorAll<HTMLElement>('[role="menuitem"]');
            const next = rows[focus === "first" ? 0 : rows.length - 1];
            focus = "pointer";
            queueMicrotask(() => next?.focus());
          }}
          onKeyDown={(event) => {
            if (event.key === "Tab") {
              restore();
              close();
            } else if (/^F\d+$/.test(event.key) || event.ctrlKey || event.metaKey) close();
            else event.stopPropagation();
          }}
        >
          {items.map((item) => (
            <Fragment key={item.label}>
              {item.separate && <Menu.Separator data-slot="menubar-separator" />}
              <Menu.Item
                data-slot="menubar-item"
                textValue={translate(item.label)}
                onSelect={() => {
                  close();
                  restore();
                  item.run();
                }}
              >
                {item.aspect && (
                  <svg aria-hidden="true" width="17" height="17" viewBox="-9 -9 18 18">
                    <rect
                      x={-7 * Math.min(1, item.aspect)}
                      y={-7 * Math.min(1, 1 / item.aspect)}
                      width={14 * Math.min(1, item.aspect)}
                      height={14 * Math.min(1, 1 / item.aspect)}
                      rx="1.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.3"
                    />
                  </svg>
                )}
                {item.label}
                {item.note && <span>{item.note}</span>}
              </Menu.Item>
            </Fragment>
          ))}
        </Menu.Content>
      </Menu.Portal>
    </Menu.Root>,
  );
}
