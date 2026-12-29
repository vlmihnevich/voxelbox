// shadcn/ui Popover, Radio Group and Separator, adapted from new-york-v4.
// MIT, see scripts/licenses/shadcn.txt. Styling lives in appearance.css.
import type { ComponentProps } from "react";
import * as Floating from "@radix-ui/react-popover";
import * as Radio from "@radix-ui/react-radio-group";
import * as Divider from "@radix-ui/react-separator";

export const Popover = Floating.Root;
export const PopoverClose = Floating.Close;
export function PopoverTrigger(props: ComponentProps<typeof Floating.Trigger>) {
  return <Floating.Trigger data-slot="popover-trigger" {...props} />;
}
export function PopoverContent({
  align = "center",
  sideOffset = 4,
  ...props
}: ComponentProps<typeof Floating.Content>) {
  return (
    <Floating.Portal>
      <Floating.Content data-slot="popover-content" align={align} sideOffset={sideOffset} {...props} />
    </Floating.Portal>
  );
}
export function PopoverTitle(props: ComponentProps<"h2">) {
  return <h2 data-slot="popover-title" {...props} />;
}
export function RadioGroup(props: ComponentProps<typeof Radio.Root>) {
  return <Radio.Root data-slot="radio-group" {...props} />;
}
export function RadioGroupItem({ children, ...props }: ComponentProps<typeof Radio.Item>) {
  return (
    <Radio.Item data-slot="radio-group-item" {...props}>
      {children}
      <Radio.Indicator data-slot="radio-group-indicator">
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="m3 8 3.3 3.2L13 4.7" />
        </svg>
      </Radio.Indicator>
    </Radio.Item>
  );
}
export function Separator({
  orientation = "horizontal",
  decorative = true,
  ...props
}: ComponentProps<typeof Divider.Root>) {
  return (
    <Divider.Root data-slot="separator" decorative={decorative} orientation={orientation} {...props} />
  );
}
