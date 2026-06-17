import * as PopoverPrimitive from "@radix-ui/react-popover"
import * as React from "react"
const Popover = PopoverPrimitive.Root
const PopoverTrigger = PopoverPrimitive.Trigger
const PopoverAnchor = PopoverPrimitive.Anchor

const getPopoverPortalContainer = (): HTMLElement | undefined => {
  if (typeof document === "undefined") return undefined
  const dialogContents = document.querySelectorAll<HTMLElement>("[data-dialog-content]")
  return dialogContents.length > 0 ? dialogContents[dialogContents.length - 1] : undefined
}

const PopoverContent = React.forwardRef<
  React.ElementRef<typeof PopoverPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content>
>(({ className, ...props }, ref) => (
  <PopoverPrimitive.Portal container={getPopoverPortalContainer()}>
    <PopoverPrimitive.Content ref={ref} className={className} {...props} />
  </PopoverPrimitive.Portal>
))
PopoverContent.displayName = PopoverPrimitive.Content.displayName

export { Popover, PopoverAnchor, PopoverContent, PopoverTrigger }
