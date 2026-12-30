import { translate } from "../i18n/locale.ts";
import { hasKey, errorText } from "../../model/values.ts";
import { bindingLabels } from "../bindings.ts";
import { button, input, query } from "../controls.ts";
import { menuCommands, type Tour } from "./commands.ts";
import { closeMenu, locate, onRevealed, type Host } from "./targets.ts";
import { indicate } from "./indicator.ts";
import { shortcutLabel } from "../shortcut-label.ts";

export function showKeys(id: string, label: string) {
  const dialog = document.querySelector<HTMLDialogElement>("#hotkeys");
  if (!dialog || document.querySelector("dialog[open]:not(#hotkeys)")) return;
  if (!dialog.open) button("help").click();
  dialog.dataset.fromGuide = "true";
  query(button("keys-guide"), "span").textContent = "К уроку";
  const binding = hasKey(bindingLabels, id);
  button(binding ? "keys-edit" : "keys-help").click();
  const search = input("key-search");
  const name = menuCommands.get(id)?.name.replace(/…$/, "");
  const row = [...dialog.querySelectorAll<HTMLElement>("#key-list [data-guide]")].find(
    (el) => el.dataset.guide === (id === "select-move" ? "manipulate" : id),
  );
  search.value = translate(binding ? bindingLabels[id] : (name ?? row?.textContent ?? label));
  search.dispatchEvent(new Event("input"));
  if (
    !document.querySelector(
      "#key-list:not([hidden]) p:not([hidden]),#binding-list:not([hidden]) p:not([hidden])",
    )
  ) {
    search.value = menuCommands.get(id)?.combo.replace("Mod", "Ctrl") ?? label;
    search.dispatchEvent(new Event("input"));
  }
  search.focus();
  search.select();
}
function tip(tour: Tour, step: Tour["steps"][number]) {
  if (!tour.practice) return step.description;
  if (tour.chapter === "extrude" && step.id === "depth")
    return "Потяните за правый торец флага по стрелке. Дождитесь ΔX +4 и прибавки 8 вокселей, затем отпустите кнопку.";
  if (tour.chapter === "start" && step.id === "diagonal")
    return "Оставьте этот флажок выключенным. Щёлкните по красному флагу. Выделятся 8 вокселей.";
  if (tour.chapter !== "monochrome" && tour.chapter !== "waterfall") return step.description;
  const mono = tour.chapter === "monochrome";
  const notes: Record<string, string> = {
    "camera-target": mono
      ? "Ось вращения проходит через док. Проверьте центр камеры X 111, Y 86, Z 106."
      : "Центр X 122, Y 107, Z 84 находится между стволом и водопадом. Это точка вращения камеры.",
    azimuth: mono
      ? "Начинаем с −112°. В верхней части кадра должен оставаться виден весь челнок."
      : "Начинаем с −82°. Проверьте, что крыша находится слева, а водопад справа.",
    "zoom-value": mono
      ? "При масштабе 1,12 в кадре помещаются весь док и стрела крана."
      : "Масштаб 1,95 приближает главный объект к границе вертикального кадра.",
    "rt-sizeMode": mono
      ? "Квадрат 1080 × 1080. Проверьте, что все углы верфи помещаются в кадр."
      : "Вертикальный кадр 1080 × 1920. Проверьте верх и низ кадра.",
    "rt-pass": "Используйте «Полный рендер», чтобы сохранить освещение и отражения.",
    "rt-presets": "Здесь находится «Монохром». Мы уже применили его к копии верфи.",
    "rt-saturation": mono
      ? "Насыщенность равна нулю. Цвета самой модели можно увидеть, если вернуть значение 1."
      : "Значение 1,04 подчёркивает фиолетовую крышу. Если отвлекает трава, попробуйте 0,95.",
    "rt-video": "Откройте окно видео. Параметры пятисекундной дуги подготовлены вместе со сценой.",
    "seq-source": "Выбран облёт камеры с трассировкой путей. Для видео выберите MP4 или WebM.",
    "seq-fps": "120 кадров при частоте 24 кадра/с дают ровно 5 секунд.",
    "seq-angle": mono
      ? "Дуга 48° приведёт камеру от −112° к −64°. Оставьте обратное движение выключенным."
      : "Дуга 28° с включённым обратным движением приведёт камеру от −82° к −110°.",
    "seq-shutter": "При 90° размытие охватывает четверть шага камеры. Для резкого кадра задайте 0°.",
    "seq-submit":
      "Проверьте длительность и формат. Нажмите «Экспортировать», когда будете готовы к записи.",
  };
  return notes[step.id] ?? step.description;
}

export async function guide(tour: Tour, host: Host) {
  window.dispatchEvent(new Event("voxelbox-coach-close"));
  const controller = new AbortController();
  const { signal } = controller;
  let index = tour.index;
  let dispose = () => {};
  let serial = 0;
  function close() {
    controller.abort();
    dispose();
  }
  function back() {
    close();
    closeMenu();
    const dialog = document.querySelector<HTMLDialogElement>("dialog[open][data-guide-opened]");
    if (dialog && !dialog.dataset.guideEdited) dialog.close("cancel");
    window.dispatchEvent(
      new CustomEvent("voxelbox-coach-return", { detail: tour.practice ? tour.steps[index].id : "" }),
    );
  }
  function watch(target: HTMLElement) {
    const resize = new ResizeObserver(() => {
      if (!target.isConnected || !target.getClientRects().length) close();
    });
    resize.observe(target);
    return () => resize.disconnect();
  }
  async function show(revealed?: HTMLElement) {
    const step = tour.steps[index];
    if (signal.aborted || !step) return;
    const round = ++serial;
    dispose();
    try {
      const result = revealed
        ? { target: revealed, reason: "" }
        : await locate(step.id, tour.chapter, host, signal);
      if (signal.aborted || round !== serial) return;
      const { target } = result;
      target.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
      await new Promise<void>((r) => requestAnimationFrame(() => r()));
      if (signal.aborted || round !== serial || !target.isConnected) return;
      target.dataset.guideTarget = step.id;
      const remove = indicate({
        target,
        title: step.title,
        description: result.reason || tip(tour, step),
        shortcut: step.shortcut,
        position: index + 1,
        total: tour.steps.length,
        onStep(delta) {
          index += delta;
          void show();
        },
        onReturn: back,
        onClose: close,
      });
      for (const key of ["next", "prev"]) {
        const arrow = document.querySelector<HTMLButtonElement>(
          '#coach-indicator [data-action="' + key + '"]',
        );
        if (arrow)
          arrow.title =
            (arrow.getAttribute("aria-label") ?? "") +
            " · " +
            shortcutLabel(key === "next" ? "Mod Enter" : "Mod Shift Enter");
      }
      const end = watch(target);
      const ready = result.reason ? onRevealed(step.id, target, (el) => void show(el)) : undefined;
      dispose = () => {
        ready?.();
        end();
        delete target.dataset.guideTarget;
        remove();
      };
    } catch (error) {
      if (!signal.aborted) host.status(errorText(error));
      close();
    }
  }
  window.addEventListener("voxelbox-coach-close", close, { signal });
  window.addEventListener("popstate", close, { signal });
  document.addEventListener(
    "click",
    (e) => {
      if (!(e.target instanceof Element)) return;
      const id = e.target.closest<HTMLElement>("[data-guide-target]")?.dataset.guideTarget;
      if (id === "seq-submit") {
        close();
        return;
      }
      if (
        (id === "rt-video" || id === "export-video") &&
        tour.steps[index + 1]?.id.startsWith("seq-")
      ) {
        const i = index;
        requestAnimationFrame(() => {
          const dialog = document.querySelector<HTMLDialogElement>("#sequence-dialog[open]");
          if (i !== index || signal.aborted || !dialog) return;
          dialog.dataset.guideOpened = "true";
          index++;
          void show();
        });
      }
    },
    { capture: true, signal },
  );
  document.addEventListener(
    "input",
    (e) => {
      if (e.isTrusted && e.target instanceof HTMLElement) {
        const dialog = e.target.closest<HTMLDialogElement>("dialog[data-guide-opened]");
        if (dialog) dialog.dataset.guideEdited = "true";
      }
    },
    { capture: true, signal },
  );
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        const next = index + (e.shiftKey ? -1 : 1);
        if (tour.steps[next]) {
          index = next;
          void show();
        }
        return;
      }
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        close();
      }
    },
    { capture: true, signal },
  );
  await show();
}
