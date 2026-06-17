import * as React from "react"

import { cn } from "@/shared/lib/utils"
import { Progress as ProgressPrimitive } from "@/shared/primitives/progress"
const Progress = React.forwardRef<
  React.ElementRef<typeof ProgressPrimitive>,
  React.ComponentPropsWithoutRef<typeof ProgressPrimitive>
>(({ className, indicatorClassName, value, ...props }, ref) => (
  <ProgressPrimitive
    ref={ref}
    value={value}
    className={cn(
      "relative h-12 w-full overflow-hidden rounded-full bg-disabled",
      className
    )}
    indicatorClassName={cn("h-full w-full flex-1 rounded-full bg-primary-gradient transition-all", indicatorClassName)}
    {...props}
  />
))
Progress.displayName = "Progress"

export { Progress }
