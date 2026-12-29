// Adapted from shadcn/ui new-york-v4 Menubar (MIT, scripts/licenses/shadcn.txt).
// Data slots and Radix behaviour are shared with the registry components.
// The compact styles are supplied locally instead of a Tailwind runtime.
import type { ComponentProps } from "react";
import * as Primitive from "@radix-ui/react-menubar";

export function Menubar(props: ComponentProps<typeof Primitive.Root>) {
  return <Primitive.Root data-slot="menubar" {...props} />;
}
export const MenubarMenu = Primitive.Menu;
export function MenubarTrigger(props: ComponentProps<typeof Primitive.Trigger>) {
  return <Primitive.Trigger data-slot="menubar-trigger" {...props} />;
}
export function MenubarContent({
  align = "start",
  alignOffset = -4,
  sideOffset = 6,
  ...props
}: ComponentProps<typeof Primitive.Content>) {
  return (
    <Primitive.Portal>
      <Primitive.Content
        data-slot="menubar-content"
        align={align}
        alignOffset={alignOffset}
        sideOffset={sideOffset}
        collisionPadding={8}
        {...props}
      />
    </Primitive.Portal>
  );
}
export function MenubarItem(props: ComponentProps<typeof Primitive.Item>) {
  return <Primitive.Item data-slot="menubar-item" data-variant="default" {...props} />;
}
export function MenubarSeparator(props: ComponentProps<typeof Primitive.Separator>) {
  return <Primitive.Separator data-slot="menubar-separator" {...props} />;
}
export function MenubarShortcut(props: ComponentProps<"kbd">) {
  return <kbd data-slot="menubar-shortcut" {...props} />;
}
