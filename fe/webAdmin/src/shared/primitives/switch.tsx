import * as SwitchPrimitive from "@radix-ui/react-switch"
import * as React from "react"
const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>
>(({ className, children, ...props }, ref) => (
  <SwitchPrimitive.Root ref={ref} data-slot="switch" className={className} {...props}>
    {children ?? <SwitchPrimitive.Thumb data-slot="switch-thumb" />}
  </SwitchPrimitive.Root>
))
Switch.displayName = "Switch"

const SwitchThumb = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitive.Thumb>,
  React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Thumb>
>(({ className, ...props }, ref) => (
  <SwitchPrimitive.Thumb ref={ref} data-slot="switch-thumb" className={className} {...props} />
))
SwitchThumb.displayName = "SwitchThumb"

export type SwitchProps = React.ComponentPropsWithoutRef<typeof SwitchPrimitive.Root>
export { Switch, SwitchThumb }
