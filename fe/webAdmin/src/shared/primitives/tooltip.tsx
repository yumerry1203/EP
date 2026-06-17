import * as TooltipPrimitive from "@radix-ui/react-tooltip"
import * as React from "react"
const TooltipProvider = TooltipPrimitive.Provider

const Tooltip = ({
  children,
  className: _className,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Root> & { className?: string }) => (
  <TooltipPrimitive.Root data-slot="tooltip" {...props}>
    {children}
  </TooltipPrimitive.Root>
)
Tooltip.displayName = "Tooltip"

const TooltipTrigger = React.forwardRef<
  React.ElementRef<typeof TooltipPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TooltipPrimitive.Trigger>
>(({ ...props }, ref) => (
  <TooltipPrimitive.Trigger ref={ref} data-slot="tooltip-trigger" {...props} />
))
TooltipTrigger.displayName = "TooltipTrigger"

const TooltipContent = ({
  className,
  ...props
}: React.ComponentProps<typeof TooltipPrimitive.Content>) => (
  <TooltipPrimitive.Portal>
    <TooltipPrimitive.Content data-slot="tooltip-content" className={className} {...props} />
  </TooltipPrimitive.Portal>
)
TooltipContent.displayName = "TooltipContent"

export { Tooltip, TooltipContent, TooltipProvider,TooltipTrigger }
