import * as RadioGroupPrimitive from "@radix-ui/react-radio-group"
import * as React from "react"

/** Raw Radix radio group primitive. radio-card 등 저수준 사용 */
export { RadioGroupPrimitive }

const RadioGroup = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root>
>(({ className, ...props }, ref) => (
  <RadioGroupPrimitive.Root ref={ref} className={className} {...props} />
))
RadioGroup.displayName = RadioGroupPrimitive.Root.displayName ?? "RadioGroup"

const RadioGroupItem = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item>
>(({ className, children, ...props }, ref) => (
  <RadioGroupPrimitive.Item ref={ref} className={className} {...props}>
    {children ?? <RadioGroupPrimitive.Indicator className="flex items-center justify-center" />}
  </RadioGroupPrimitive.Item>
))
RadioGroupItem.displayName = RadioGroupPrimitive.Item.displayName ?? "RadioGroupItem"

const RadioGroupIndicator = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Indicator>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Indicator>
>(({ className, ...props }, ref) => (
  <RadioGroupPrimitive.Indicator ref={ref} className={className} {...props} />
))
RadioGroupIndicator.displayName = "RadioGroupIndicator"

export { RadioGroup, RadioGroupIndicator,RadioGroupItem }
