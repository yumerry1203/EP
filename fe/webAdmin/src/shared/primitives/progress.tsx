import * as ProgressPrimitive from "@radix-ui/react-progress"
import * as React from "react"
interface ProgressProps extends React.ComponentPropsWithoutRef<typeof ProgressPrimitive.Root> {
  indicatorClassName?: string
}

const Progress = React.forwardRef<
  React.ElementRef<typeof ProgressPrimitive.Root>,
  ProgressProps
>(({ className, indicatorClassName, value, ...props }, ref) => (
  <ProgressPrimitive.Root ref={ref} data-slot="progress" value={value} className={className} {...props}>
    <ProgressPrimitive.Indicator
      data-slot="progress-indicator"
      className={indicatorClassName}
      style={{ transform: `translateX(-${100 - (value ?? 0)}%)` }}
    />
  </ProgressPrimitive.Root>
))
Progress.displayName = "Progress"

export { Progress }
