import { Info } from "lucide-react"
import * as React from "react"

import { cn } from "@/shared/lib/utils"
import {
  Tooltip as TooltipRoot,
  TooltipContent as TooltipContentPrimitive,
  TooltipProvider,
  TooltipTrigger as TooltipTriggerPrimitive,
} from "@/shared/primitives/tooltip"

/** TooltipProvider는 App 레벨에서 한 번만 사용. src/app/providers/index.tsx에 추가됨 */
export { TooltipProvider }

export const Tooltip = React.forwardRef<
  HTMLDivElement,
  React.ComponentProps<typeof TooltipRoot> & { className?: string }
>(({ children, className, ...props }, ref) => {
  const hasCustomTrigger = React.Children.toArray(children).some(
    (child) =>
      React.isValidElement(child) &&
      typeof child.type !== "string" &&
      (child.type as { displayName?: string })?.displayName === "TooltipTrigger"
  )

  return (
    <div ref={ref} className={cn("inline-flex", className)}>
      <TooltipRoot {...props}>
        {!hasCustomTrigger && (
          <TooltipTriggerPrimitive
            className="inline-flex h-[18px] w-[18px] cursor-pointer items-center justify-center rounded-sm text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
            aria-label="추가 정보"
          >
            <Info className="w-[18px] h-[18px]" />
          </TooltipTriggerPrimitive>
        )}
        {children}
      </TooltipRoot>
    </div>
  )
})
Tooltip.displayName = "Tooltip"

export const TooltipTrigger = React.forwardRef<
  React.ElementRef<typeof TooltipTriggerPrimitive>,
  React.ComponentPropsWithoutRef<typeof TooltipTriggerPrimitive>
>(({ ...props }, ref) => (
  <TooltipTriggerPrimitive ref={ref} {...props} />
))
TooltipTrigger.displayName = "TooltipTrigger"

export const TooltipContent = ({
  className,
  sideOffset = 6,
  ...props
}: React.ComponentProps<typeof TooltipContentPrimitive>) => (
  <TooltipContentPrimitive
    sideOffset={sideOffset}
    className={cn(
      "z-dropdown-modal w-fit rounded-md bg-foreground/80 p-4 text-body-4 text-background backdrop-blur-[4px]",
      "animate-in fade-in-0 data-[state=closed]:animate-out data-[state=closed]:fade-out-0",
      className
    )}
    {...props}
  />
)
TooltipContent.displayName = "TooltipContent"
