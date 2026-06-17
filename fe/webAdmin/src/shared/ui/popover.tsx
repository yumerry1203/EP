import * as React from "react"

import { cn } from "@/shared/lib/utils"
import {
  Popover,
  PopoverAnchor,
  PopoverContent as PopoverContentPrimitive,
  PopoverTrigger,
} from "@/shared/primitives/popover"
export { Popover, PopoverAnchor, PopoverTrigger }

export const PopoverContent = React.forwardRef<
  React.ElementRef<typeof PopoverContentPrimitive>,
  React.ComponentPropsWithoutRef<typeof PopoverContentPrimitive>
>(({ className, align = "center", sideOffset = 8, ...props }, ref) => (
  <PopoverContentPrimitive
    ref={ref}
    align={align}
    sideOffset={sideOffset}
    className={cn(
      "z-dropdown-modal rounded-lg bg-background text-foreground shadow-lg",
      "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
      "data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2",
      className
    )}
    {...props}
  />
))
PopoverContent.displayName = "PopoverContent"
