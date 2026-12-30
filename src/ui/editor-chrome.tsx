import { translate } from "./i18n/locale.ts";
import { LanguageSelect } from "./i18n/language-select.tsx";
import { Fragment, useState, useSyncExternalStore, useRef } from "react";
import { createRoot } from "react-dom/client";
import { createPortal, flushSync } from "react-dom";
export { showActions } from "./shadcn/action-menu.tsx";
import type { Appearance, MenuFocus } from "./appearance.ts";
import { $, required } from "./controls.ts";
import { menus, menuNames, type MenuName, type FileCommand, type MenuEntry } from "./file-commands.ts";
import { appleKeys, shortcutAria, shortcutLabel } from "./shortcut-label.ts";
import {
  Menubar,
  MenubarMenu,
  MenubarTrigger,
  MenubarContent,
  MenubarItem,
  MenubarSeparator,
  MenubarShortcut,
} from "./shadcn/menubar.tsx";
import {
  Popover,
  PopoverTrigger,
  PopoverClose,
  PopoverContent,
  PopoverTitle,
  RadioGroup,
  RadioGroupItem,
  Separator,
} from "./shadcn/preferences.tsx";

type Header = {
  initial: MenuName | "theme";
  initialFocus: MenuFocus;
  settings: Appearance;
  change: (value: Appearance) => void;
  enabled: (id: FileCommand) => boolean;
  run: (id: FileCommand) => boolean;
};
const categories = ["file", "import", "export", "view"] as const;
const modes = [
  ["light", "Светлая"],
  ["dark", "Тёмная"],
  ["system", "Система"],
] as const;
const accents = [
  ["teal", "Мятный"],
  ["blue", "Синий"],
  ["violet", "Фиолетовый"],
  ["amber", "Янтарный"],
] as const;
const compactView = matchMedia("(max-width: 799px)");
function subscribe(resize: () => void) {
  compactView.addEventListener("change", resize);
  return () => compactView.removeEventListener("change", resize);
}

function Choice({
  entry,
  disabled,
  select,
}: {
  entry: MenuEntry;
  disabled: boolean;
  select: (id: FileCommand) => void;
}) {
  const [id, label, shortcut, hint] = entry;
  return (
    <MenubarItem
      id={id}
      disabled={disabled}
      textValue={translate(label)}
      title={hint}
      aria-keyshortcuts={shortcut ? shortcutAria(shortcut) : undefined}
      onSelect={() => select(id)}
    >
      <span>{label}</span>
      {shortcut && (
        <MenubarShortcut aria-hidden="true" data-apple={appleKeys}>
          {shortcutLabel(shortcut)}
        </MenubarShortcut>
      )}
    </MenubarItem>
  );
}

function CommandBar({ initial, initialFocus, enabled, run }: Header) {
  const compact = useSyncExternalStore(subscribe, () => compactView.matches);
  const [open, setOpen] = useState<string>(initial === "theme" ? "" : initial);
  const [topic, setTopic] = useState<MenuName>("file");
  const focus = useRef<MenuFocus>(initial === "theme" ? "pointer" : initialFocus);
  function select(id: FileCommand) {
    if (!enabled(id)) return;
    // Native file pickers require the original trusted event. Dismiss the
    // portal synchronously and preserve the focus target of modal dialogs.
    const trigger = document.getElementById((compact ? "file" : open) + "-button");
    flushSync(() => {
      setOpen("");
      setTopic("file");
    });
    trigger?.focus({ preventScroll: true });
    run(id);
  }
  function choose(next: MenuName) {
    setTopic(next);
    const panel = $("file-menu");
    panel.scrollTop = 0;
    panel.focus({ preventScroll: true });
  }
  return (
    <Menubar
      aria-label="Главное меню"
      loop
      value={open}
      onValueChange={(value) => {
        if (value === "") setTopic("file");
        setOpen(value);
      }}
    >
      {(compact ? (["file"] as const) : categories).map((name) => {
        const current = compact ? topic : name;
        const trigger = name + "-button",
          panel = name === "view" ? "workspace-menu" : name + "-menu";
        return (
          <MenubarMenu value={name} key={name}>
            <MenubarTrigger
              type="button"
              id={trigger}
              aria-controls={panel}
              aria-label={menuNames[name]}
              onKeyDown={(e) => {
                if (e.key === "ArrowUp") {
                  e.preventDefault();
                  focus.current = "last";
                  setOpen(name);
                }
              }}
              onPointerDown={(e) => {
                focus.current = "pointer";
                if (e.button === 0 && open === name) {
                  e.preventDefault();
                  setOpen("");
                  setTopic("file");
                }
              }}
              onClick={(e) => {
                if (e.detail === 0) {
                  setOpen(open === name ? "" : name);
                  setTopic("file");
                }
              }}
            >
              {compact ? (
                <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M3 6h18M3 12h18M3 18h18" />
                </svg>
              ) : (
                menuNames[name]
              )}
            </MenubarTrigger>
            <MenubarContent
              id={panel}
              aria-labelledby={trigger}
              loop
              data-compact={compact}
              data-active-menu={current}
              onFocus={(event) => {
                if (event.target !== event.currentTarget || focus.current === "pointer") return;
                const items = event.currentTarget.querySelectorAll<HTMLElement>(
                  '[role="menuitem"]:not([data-disabled])',
                );
                const item = items[focus.current === "last" ? items.length - 1 : 0];
                focus.current = "pointer";
                queueMicrotask(() => item?.focus());
              }}
              onKeyDown={(event) => {
                if (!compact && (event.key === "ArrowLeft" || event.key === "ArrowRight"))
                  focus.current = "first";
                if (compact && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
                  event.preventDefault();
                  const index = categories.indexOf(current) + (event.key === "ArrowRight" ? 1 : -1);
                  choose(categories[(index + categories.length) % categories.length]);
                }
                if (event.metaKey || event.ctrlKey || event.key === "F1" || event.key === "F12")
                  setOpen("");
                else event.stopPropagation();
              }}
              onCloseAutoFocus={(event) => {
                if (
                  document.querySelector("dialog[open]") ||
                  document.activeElement?.closest("#command-console,[data-slot=popover-content]")
                )
                  event.preventDefault();
              }}
            >
              {compact && (
                <div className="menu-pages" role="group" aria-label="Раздел меню">
                  {categories.map((key) => (
                    <button
                      key={key}
                      type="button"
                      data-page={key}
                      aria-pressed={current === key}
                      onClick={() => choose(key)}
                    >
                      {menuNames[key]}
                    </button>
                  ))}
                </div>
              )}
              {menus[current].map((group, index) => (
                <Fragment key={group[0][0]}>
                  {!!index && <MenubarSeparator />}
                  {group.map((entry) => (
                    <Choice
                      key={entry[0]}
                      entry={entry}
                      disabled={!enabled(entry[0])}
                      select={select}
                    />
                  ))}
                </Fragment>
              ))}
            </MenubarContent>
          </MenubarMenu>
        );
      })}
    </Menubar>
  );
}

function ThemePicker({ initial, settings, change }: Header) {
  const [selection, setSelection] = useState(settings);
  function update(next: Appearance) {
    setSelection(next);
    change(next);
  }
  return (
    <Popover defaultOpen={initial === "theme"}>
      <PopoverTrigger
        type="button"
        id="theme-toggle"
        className="flat"
        aria-controls="appearance"
        aria-label="Оформление"
        title="Оформление"
      >
        <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="5" />
          <path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4" />
        </svg>
      </PopoverTrigger>
      <PopoverContent
        id="appearance"
        aria-labelledby="theme-title"
        align="end"
        sideOffset={7}
        collisionPadding={8}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <div data-slot="popover-header">
          <PopoverTitle id="theme-title">Оформление</PopoverTitle>
          <PopoverClose type="button" data-slot="button" data-variant="ghost" aria-label="Закрыть">
            <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M6 6l12 12M6 18 18 6" />
            </svg>
          </PopoverClose>
        </div>
        <RadioGroup
          className="appearance-modes"
          aria-label="Тема"
          orientation="horizontal"
          value={selection.scheme}
          onValueChange={(next) => {
            const option = modes.find(([id]) => id === next);
            if (option) update({ ...selection, scheme: option[0] });
          }}
        >
          {modes.map(([id, label]) => (
            <RadioGroupItem key={id} value={id}>
              <span className="theme-swatch" aria-hidden="true" data-mode={id} />
              {label}
            </RadioGroupItem>
          ))}
        </RadioGroup>
        <Separator />
        <div className="accent-heading">
          <span>Акцент</span>
          <span>{accents.find(([id]) => id === selection.accent)?.[1]}</span>
        </div>
        <RadioGroup
          className="appearance-accents"
          aria-label="Акцент"
          orientation="horizontal"
          value={selection.accent}
          onValueChange={(next) => {
            const option = accents.find(([id]) => id === next);
            if (option) update({ ...selection, accent: option[0] });
          }}
        >
          {accents.map(([id, label]) => (
            <RadioGroupItem key={id} value={id} aria-label={label} title={label} />
          ))}
        </RadioGroup>
        <Separator />
        <LanguageSelect />
      </PopoverContent>
    </Popover>
  );
}
export function mountChrome(props: Header) {
  const area = required(document.getElementById("appearance-control"));
  area.replaceChildren();
  const root = createRoot($("main-menu"));
  flushSync(() =>
    root.render(
      <>
        <CommandBar {...props} />
        {createPortal(<ThemePicker {...props} />, area)}
      </>,
    ),
  );
}
