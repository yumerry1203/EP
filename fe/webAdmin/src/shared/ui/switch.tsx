import * as React from "react"

import { cn } from "@/shared/lib/utils"
import type { SwitchProps as SwitchPrimitiveProps } from "@/shared/primitives/switch"
import { Switch as SwitchPrimitive, SwitchThumb } from "@/shared/primitives/switch"
export type SwitchProps = SwitchPrimitiveProps & {
  /**
   * 라벨이 있으면 스위치 + 라벨을 `flex items-center gap-3`로 묶어 렌더합니다.
   * 꺼짐일 때 라벨에 `text-gray-1`, 켜짐일 때 기본 본문 색이 적용됩니다.
   */
  label?: React.ReactNode
  /** 라벨 typography 등 (기본 `text-body-4`) */
  labelClassName?: string
  /** 스위치+라벨 래퍼 className */
  containerClassName?: string
}

const Switch = React.forwardRef<
  React.ElementRef<typeof SwitchPrimitive>,
  SwitchProps
>(
  (
    {
      className,
      label,
      labelClassName,
      containerClassName,
      id,
      ...props
    },
    ref,
  ) => {
    const generatedId = React.useId()
    const switchId = id ?? `switch-${generatedId.replace(/:/g, "")}`
    const { checked, disabled } = props

    const switchNode = (
      <SwitchPrimitive
        ref={ref}
        id={switchId}
        className={cn(
          "relative inline-flex h-[24px] w-[44px] shrink-0 cursor-pointer items-center rounded-full border-0 transition-colors",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
          "disabled:cursor-not-allowed disabled:opacity-50",
          "data-[state=checked]:bg-primary data-[state=unchecked]:bg-disabled-background",
          className,
        )}
        {...props}
      >
        <SwitchThumb className="pointer-events-none block h-5 w-5 rounded-full bg-white shadow-md ring-0 transition-transform data-[state=checked]:translate-x-[22px] data-[state=unchecked]:translate-x-[3px]" />
      </SwitchPrimitive>
    )

    const hasLabel = label != null && label !== ""

    if (!hasLabel) {
      return switchNode
    }

    return (
      <div
        className={cn("flex items-center gap-3", containerClassName)}
      >
        {switchNode}
        <label
          htmlFor={switchId}
          className={cn(
            "cursor-pointer select-none",
            labelClassName ?? "text-body-4",
            checked !== true && !disabled && "text-gray-1",
            disabled && "cursor-not-allowed opacity-60",
          )}
        >
          {label}
        </label>
      </div>
    )
  },
)
Switch.displayName = "Switch"

export { Switch }
