import * as CheckboxPrimitive from "@radix-ui/react-checkbox"
import * as React from "react"
const Checkbox = React.forwardRef<
  React.ElementRef<typeof CheckboxPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root>
>(({ className, children, ...props }, ref) => (
  <CheckboxPrimitive.Root ref={ref} data-slot="checkbox" className={className} {...props}>
    {children ?? (
      <CheckboxPrimitive.Indicator data-slot="checkbox-indicator" className="grid place-content-center">
        {props.checked === "indeterminate" ? (
          <span className="h-2 w-2 rounded-sm bg-current" />
        ) : null}
      </CheckboxPrimitive.Indicator>
    )}
  </CheckboxPrimitive.Root>
))
Checkbox.displayName = "Checkbox"

const CheckboxIndicator = React.forwardRef<
  React.ElementRef<typeof CheckboxPrimitive.Indicator>,
  React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Indicator>
>(({ className, ...props }, ref) => (
  <CheckboxPrimitive.Indicator
    ref={ref}
    data-slot="checkbox-indicator"
    className={className}
    {...props}
  />
))
CheckboxIndicator.displayName = "CheckboxIndicator"

export { Checkbox, CheckboxIndicator }
