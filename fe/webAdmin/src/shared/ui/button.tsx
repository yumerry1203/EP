import { Slot } from "@radix-ui/react-slot"
import { type VariantProps } from "class-variance-authority"
import * as React from "react"

import { cn } from "@/shared/lib/utils"

import { buttonVariants } from "./styles/button.variants"
export interface ButtonProps
  extends React.ComponentPropsWithoutRef<"button">,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
  pressed?: boolean
}

const ButtonBase = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      asChild = false,
      disabled,
      pressed,
      role,
      type,
      ...props
    },
    ref
  ) => {
    const Comp = asChild ? Slot : "button"

    // variant나 size가 명시되지 않으면 완전 커스텀 모드
    const isCustomMode = variant === undefined && size === undefined
    const isDisabled = disabled ?? false

    return (
      <Comp
        ref={ref}
        type={!asChild ? type ?? "button" : undefined}
        disabled={!asChild ? isDisabled : undefined}
        aria-disabled={asChild && isDisabled ? true : undefined}
        role={role}
        aria-pressed={pressed !== undefined ? pressed : undefined}
        className={
          isCustomMode
            ? className
            : cn(buttonVariants({ variant, size, className }))
        }
        {...props}
      />
    )
  }
)
ButtonBase.displayName = "Button"

export const Button = React.memo(ButtonBase)
Button.displayName = "Button"
