import { Check, Minus } from "lucide-react"
import * as React from "react"

import { cn } from "@/shared/lib/utils"
import { Checkbox as CheckboxPrimitive, CheckboxIndicator } from "@/shared/primitives/checkbox"
import { checkboxVariants } from "@/shared/ui/styles/checkbox.variants"
const Checkbox = React.forwardRef<
  React.ElementRef<typeof CheckboxPrimitive>,
  React.ComponentPropsWithoutRef<typeof CheckboxPrimitive>
>(({ className, checked, onKeyDown, ...props }, ref) => (
  <CheckboxPrimitive
    ref={ref}
    className={cn(checkboxVariants(), className)}
    checked={checked}
    onKeyDown={(e) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        e.currentTarget.click()
      }
      onKeyDown?.(e)
    }}
    {...props}
  >
    <CheckboxIndicator className="grid place-content-center text-current transition-none">
      {checked === "indeterminate" ? (
        <Minus className="h-3.5 w-3.5" strokeWidth={2.5} />
      ) : (
        <Check className="h-3.5 w-3.5" />
      )}
    </CheckboxIndicator>
  </CheckboxPrimitive>
))
Checkbox.displayName = "Checkbox"

export { Checkbox }
