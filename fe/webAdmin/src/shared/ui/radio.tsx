import { Circle } from "lucide-react"
import * as React from "react"

import { cn } from "@/shared/lib/utils"
import {
  RadioGroup as RadioGroupPrimitive,
  RadioGroupIndicator,
  RadioGroupItem as RadioGroupItemPrimitive,
} from "@/shared/primitives/radio"
import { radioItemVariants } from "@/shared/ui/styles/radio.variants"
export const RadioGroup = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive>
>(({ className, ...props }, ref) => (
  <RadioGroupPrimitive ref={ref} className={className} {...props} />
))
RadioGroup.displayName = "RadioGroup"

export const RadioGroupItem = React.forwardRef<
  React.ElementRef<typeof RadioGroupItemPrimitive>,
  React.ComponentPropsWithoutRef<typeof RadioGroupItemPrimitive>
>(({ className, ...props }, ref) => (
  <RadioGroupItemPrimitive
    ref={ref}
    className={cn(radioItemVariants(), className)}
    {...props}
  >
    <RadioGroupIndicator className="flex items-center justify-center">
      <Circle className="h-2.5 w-2.5 fill-current text-current" />
    </RadioGroupIndicator>
  </RadioGroupItemPrimitive>
))
RadioGroupItem.displayName = "RadioGroupItem"
